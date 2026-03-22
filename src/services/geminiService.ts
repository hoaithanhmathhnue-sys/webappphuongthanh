import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

const MODELS = ['gemini-2.5-flash', 'gemini-3-flash-preview', 'gemini-2.5-flash-lite', 'gemini-2.5-pro'];

export async function callGeminiAI(prompt: string, apiKey: string, modelIndex = 0): Promise<string | null> {
  if (!apiKey) return null;
  
  try {
    const ai = new GoogleGenAI({ apiKey });
    const modelName = MODELS[modelIndex];
    
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: modelName,
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        temperature: 0.7,
        maxOutputTokens: 4096,
      },
    });
    
    return response.text || "";
  } catch (error: any) {
    console.error(`Error with model ${MODELS[modelIndex]}:`, error);
    
    // Fallback logic: thử model tiếp theo
    if (modelIndex < MODELS.length - 1) {
      return callGeminiAI(prompt, apiKey, modelIndex + 1);
    }
    
    // Tất cả model đều lỗi → có thể do hết quota
    const isQuotaError = error?.message?.includes('quota') || 
                          error?.message?.includes('429') || 
                          error?.status === 429;
    
    if (isQuotaError) {
      throw new Error('API Key đã hết quota! Bạn có thể lấy API key từ một tài khoản Gmail khác để dán vào sử dụng tiếp, hoặc chờ đến hôm sau để dùng tiếp.');
    }
    
    throw error;
  }
}

export const PROMPTS = {
  EXPLAIN_QUESTION: (content: string) => `Hãy giải thích chi tiết câu hỏi sau đây cho học sinh: "${content}". Hãy giải thích một cách dễ hiểu, sinh động và có ví dụ minh họa nếu cần.`,
  GENERATE_HINT: (content: string) => `Hãy đưa ra một gợi ý nhỏ để giúp học sinh tự tìm ra câu trả lời cho câu hỏi: "${content}". Đừng đưa ra đáp án trực tiếp.`,
  STUDY_ADVICE: (weakTopics: string[]) => `Dựa trên các chủ đề học sinh còn yếu: ${weakTopics.join(', ')}. Hãy đưa ra lời khuyên học tập và lộ trình ôn tập phù hợp.`,
  AI_TUTOR: (message: string) => `Bạn là một trợ lý học tập thông minh cho học sinh của cô Vũ Phương Thanh. Hãy trả lời câu hỏi sau một cách thân thiện và bổ ích: "${message}"`
};

