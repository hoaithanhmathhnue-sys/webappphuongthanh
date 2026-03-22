/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Calculator, 
  BookOpen, 
  Languages, 
  FlaskConical, 
  Settings, 
  LayoutDashboard, 
  GraduationCap, 
  BrainCircuit, 
  History, 
  ChevronRight, 
  CheckCircle2, 
  Timer, 
  Trophy, 
  ArrowLeft, 
  Send, 
  Key, 
  Eye, 
  EyeOff,
  Download,
  Upload,
  Menu,
  Sparkles,
  Search,
  Plus,
  ExternalLink,
  FlaskRound,
  Gamepad2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Marked } from 'marked';
import Swal from 'sweetalert2';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

import { AppData, INITIAL_DATA, Subject, Question, Session } from './types';
import { callGeminiAI, PROMPTS } from './services/geminiService';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const marked = new Marked();

export default function App() {
  // --- State ---
  const [data, setData] = useState<AppData>(() => {
    const saved = localStorage.getItem('phuong_thanh_app_data');
    return saved ? JSON.parse(saved) : INITIAL_DATA;
  });
  
  const [activeTab, setActiveTab] = useState<'home' | 'learn' | 'quiz' | 'dashboard' | 'ai-tutor' | 'settings'>('home');
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [tempApiKey, setTempApiKey] = useState('');
  
  // Quiz State
  const [quizState, setQuizState] = useState<{
    isActive: boolean;
    questions: Question[];
    currentIndex: number;
    answers: (string | number | null)[];
    timeLeft: number;
    showResult: boolean;
  }>({
    isActive: false,
    questions: [],
    currentIndex: 0,
    answers: [],
    timeLeft: 0,
    showResult: false
  });

  // AI Tutor State
  const [aiChat, setAiChat] = useState<{ role: 'user' | 'ai', content: string }[]>([]);
  const [aiInput, setAiInput] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  // --- Effects ---
  useEffect(() => {
    localStorage.setItem('phuong_thanh_app_data', JSON.stringify(data));
  }, [data]);

  // Hiển thị modal bắt buộc nhập API Key khi chưa có key
  useEffect(() => {
    if (!data.settings.apiKey) {
      setShowApiKeyModal(true);
    }
  }, []);

  useEffect(() => {
    let timer: any;
    if (quizState.isActive && quizState.timeLeft > 0 && !quizState.showResult) {
      timer = setInterval(() => {
        setQuizState(prev => ({ ...prev, timeLeft: prev.timeLeft - 1 }));
      }, 1000);
    } else if (quizState.timeLeft === 0 && quizState.isActive && !quizState.showResult) {
      handleFinishQuiz();
    }
    return () => clearInterval(timer);
  }, [quizState.isActive, quizState.timeLeft, quizState.showResult]);

  // --- Handlers ---
  const handleStartQuiz = (subject: Subject) => {
    const subjectQuestions = data.questions.filter(q => q.subjectId === subject.id);
    if (subjectQuestions.length === 0) {
      Swal.fire('Thông báo', 'Hiện chưa có câu hỏi cho môn học này.', 'info');
      return;
    }
    
    setQuizState({
      isActive: true,
      questions: subjectQuestions,
      currentIndex: 0,
      answers: new Array(subjectQuestions.length).fill(null),
      timeLeft: subjectQuestions.length * 60, // 1 minute per question
      showResult: false
    });
    setSelectedSubject(subject);
    setActiveTab('quiz');
  };

  const handleAnswer = (answer: string | number) => {
    const newAnswers = [...quizState.answers];
    newAnswers[quizState.currentIndex] = answer;
    setQuizState(prev => ({ ...prev, answers: newAnswers }));
  };

  const handleNextQuestion = () => {
    if (quizState.currentIndex < quizState.questions.length - 1) {
      setQuizState(prev => ({ ...prev, currentIndex: prev.currentIndex + 1 }));
    } else {
      handleFinishQuiz();
    }
  };

  const handleFinishQuiz = () => {
    const correctAnswers = quizState.answers.filter((ans, idx) => ans === quizState.questions[idx].correctAnswer).length;
    const score = Math.round((correctAnswers / quizState.questions.length) * 100);
    
    const newSession: Session = {
      id: Date.now().toString(),
      subjectId: selectedSubject?.id || '',
      score,
      totalQuestions: quizState.questions.length,
      correctAnswers,
      timeSpent: (quizState.questions.length * 60) - quizState.timeLeft,
      date: new Date().toISOString()
    };

    setData(prev => ({
      ...prev,
      sessions: [newSession, ...prev.sessions],
      progress: {
        ...prev.progress,
        totalAttempts: prev.progress.totalAttempts + 1,
        averageScore: Math.round(((prev.progress.averageScore * prev.progress.totalAttempts) + score) / (prev.progress.totalAttempts + 1))
      }
    }));

    setQuizState(prev => ({ ...prev, showResult: true }));
  };

  const handleSendMessage = async () => {
    if (!aiInput.trim() || !data.settings.apiKey) {
      if (!data.settings.apiKey) Swal.fire('Lỗi', 'Vui lòng cấu hình API Key trong phần cài đặt.', 'error');
      return;
    }

    const userMsg = aiInput;
    setAiChat(prev => [...prev, { role: 'user', content: userMsg }]);
    setAiInput('');
    setIsAiLoading(true);

    try {
      const response = await callGeminiAI(PROMPTS.AI_TUTOR(userMsg), data.settings.apiKey);
      if (response) {
        setAiChat(prev => [...prev, { role: 'ai', content: response }]);
      }
    } catch (error: any) {
      Swal.fire('Lỗi AI', error.message || 'Không thể kết nối với Gemini AI', 'error');
    } finally {
      setIsAiLoading(false);
    }
  };

  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hoc-lieu-so-data-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  };

  const importData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target?.result as string);
        setData(imported);
        Swal.fire('Thành công', 'Dữ liệu đã được nhập thành công!', 'success');
      } catch (err) {
        Swal.fire('Lỗi', 'Tệp không hợp lệ.', 'error');
      }
    };
    reader.readAsText(file);
  };

  // --- Sub-components ---
  const NavItem = ({ tab, icon: Icon, label }: { tab: any, icon: any, label: string }) => (
    <button
      onClick={() => { setActiveTab(tab); setIsSidebarOpen(false); }}
      className={cn(
        "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 w-full text-left",
        activeTab === tab 
          ? "bg-primary text-white shadow-md" 
          : "text-slate-600 hover:bg-slate-100"
      )}
    >
      <Icon size={20} />
      <span className="font-medium">{label}</span>
    </button>
  );

  const SubjectIcon = ({ iconName, size = 24, className = "" }: { iconName: string, size?: number, className?: string }) => {
    switch (iconName) {
      case 'Calculator': return <Calculator size={size} className={className} />;
      case 'BookOpen': return <BookOpen size={size} className={className} />;
      case 'Languages': return <Languages size={size} className={className} />;
      case 'FlaskConical': return <FlaskConical size={size} className={className} />;
      default: return <GraduationCap size={size} className={className} />;
    }
  };

  // --- Render Sections ---
  const renderHome = () => (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="relative overflow-hidden rounded-3xl gradient-primary p-8 text-white shadow-xl">
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl md:text-4xl font-bold mb-4">Chào mừng cô Vũ Phương Thanh!</h1>
          <p className="text-white/90 text-lg mb-6">Hệ sinh thái học liệu số thông minh giúp tối ưu hóa việc giảng dạy và mang lại trải nghiệm học tập tuyệt vời cho học sinh.</p>
          <div className="flex flex-wrap gap-4">
            <button onClick={() => setActiveTab('learn')} className="bg-white text-primary px-6 py-3 rounded-full font-bold hover:bg-opacity-90 transition-all shadow-lg">Bắt đầu học ngay</button>
            <button onClick={() => setActiveTab('ai-tutor')} className="bg-white/20 backdrop-blur-md text-white border border-white/30 px-6 py-3 rounded-full font-bold hover:bg-white/30 transition-all">Hỏi trợ lý AI</button>
          </div>
        </div>
        <div className="absolute top-0 right-0 -mr-16 -mt-16 opacity-10">
          <GraduationCap size={300} />
        </div>
      </div>

      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-800">Môn học & Chủ đề</h2>
          <button className="text-primary font-semibold flex items-center gap-1 hover:underline">Xem tất cả <ChevronRight size={16}/></button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {data.subjects.map((subject) => (
            <motion.div 
              key={subject.id}
              whileHover={{ y: -5 }}
              className="glass-card rounded-2xl p-6 cursor-pointer group"
              onClick={() => { setSelectedSubject(subject); setActiveTab('learn'); }}
            >
              <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center text-white mb-4 shadow-lg transition-transform group-hover:scale-110", subject.color)}>
                <SubjectIcon iconName={subject.icon} size={28} />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-1">{subject.name}</h3>
              <p className="text-slate-500 text-sm">{subject.questionsCount} học liệu & bài tập</p>
              <div className="mt-4 flex items-center justify-between">
                <div className="h-2 flex-1 bg-slate-100 rounded-full overflow-hidden mr-4">
                  <div className="h-full bg-primary" style={{ width: '45%' }}></div>
                </div>
                <span className="text-xs font-bold text-primary">45%</span>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Section: Ứng dụng liên kết */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-800">Ứng dụng liên kết</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <motion.a
            href="https://trolymophongkhoahoc.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            whileHover={{ y: -5 }}
            className="glass-card rounded-2xl p-6 cursor-pointer group block no-underline"
          >
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white mb-4 shadow-lg transition-transform group-hover:scale-110 bg-emerald-500">
              <FlaskRound size={28} />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">Trợ lý Mô phỏng Khoa học Lớp 4-5</h3>
            <p className="text-slate-500 text-sm mb-4">Ứng dụng AI hỗ trợ mô phỏng các thí nghiệm khoa học cho học sinh lớp 4-5.</p>
            <div className="flex items-center gap-2 text-primary font-bold text-sm group-hover:underline">
              <span>Truy cập ngay</span>
              <ExternalLink size={16} />
            </div>
          </motion.a>
          <motion.a
            href="https://trochoigame.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            whileHover={{ y: -5 }}
            className="glass-card rounded-2xl p-6 cursor-pointer group block no-underline"
          >
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white mb-4 shadow-lg transition-transform group-hover:scale-110 bg-amber-500">
              <Gamepad2 size={28} />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">AI Là Triệu Phú Mini</h3>
            <p className="text-slate-500 text-sm mb-4">Trò chơi kiến thức dạng "Ai là triệu phú" được tạo bởi AI, thú vị và bổ ích.</p>
            <div className="flex items-center gap-2 text-primary font-bold text-sm group-hover:underline">
              <span>Truy cập ngay</span>
              <ExternalLink size={16} />
            </div>
          </motion.a>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-2xl font-bold text-slate-800">Hoạt động gần đây</h2>
          <div className="space-y-4">
            {data.sessions.length > 0 ? data.sessions.slice(0, 3).map(session => (
              <div key={session.id} className="bg-white rounded-2xl p-4 flex items-center gap-4 shadow-sm border border-slate-100">
                <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center text-primary">
                  <History size={24} />
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-slate-800">Bài kiểm tra: {data.subjects.find(s => s.id === session.subjectId)?.name}</h4>
                  <p className="text-slate-500 text-sm">{new Date(session.date).toLocaleDateString('vi-VN')} • {session.correctAnswers}/{session.totalQuestions} câu đúng</p>
                </div>
                <div className="text-right">
                  <span className={cn("text-lg font-bold", session.score >= 80 ? "text-success" : session.score >= 50 ? "text-warning" : "text-error")}>
                    {session.score}%
                  </span>
                </div>
              </div>
            )) : (
              <div className="bg-white rounded-2xl p-12 text-center border-2 border-dashed border-slate-200">
                <p className="text-slate-400">Chưa có hoạt động nào. Hãy bắt đầu học nhé!</p>
              </div>
            )}
          </div>
        </div>
        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-slate-800">Tiến độ tổng quan</h2>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center text-orange-500">
                <Trophy size={24} />
              </div>
              <div>
                <p className="text-slate-500 text-sm">Điểm trung bình</p>
                <p className="text-2xl font-bold text-slate-800">{data.progress.averageScore}%</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-500">
                <LayoutDashboard size={24} />
              </div>
              <div>
                <p className="text-slate-500 text-sm">Tổng số bài làm</p>
                <p className="text-2xl font-bold text-slate-800">{data.progress.totalAttempts}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderQuiz = () => {
    if (!quizState.isActive) return null;

    if (quizState.showResult) {
      const currentSession = data.sessions[0];
      return (
        <div className="max-w-2xl mx-auto text-center space-y-8 py-12 animate-in zoom-in duration-500">
          <div className="w-32 h-32 bg-primary/10 rounded-full flex items-center justify-center mx-auto text-primary">
            <Trophy size={64} />
          </div>
          <div>
            <h2 className="text-3xl font-bold text-slate-800 mb-2">Hoàn thành bài kiểm tra!</h2>
            <p className="text-slate-500">Bạn đã làm rất tốt. Hãy xem kết quả chi tiết bên dưới.</p>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <p className="text-slate-500 text-sm mb-1">Điểm số</p>
              <p className="text-3xl font-bold text-primary">{currentSession.score}%</p>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <p className="text-slate-500 text-sm mb-1">Đúng</p>
              <p className="text-3xl font-bold text-success">{currentSession.correctAnswers}/{currentSession.totalQuestions}</p>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <p className="text-slate-500 text-sm mb-1">Thời gian</p>
              <p className="text-3xl font-bold text-slate-800">{Math.floor(currentSession.timeSpent / 60)}p {currentSession.timeSpent % 60}s</p>
            </div>
          </div>
          <div className="flex gap-4 justify-center">
            <button 
              onClick={() => setActiveTab('home')}
              className="bg-slate-100 text-slate-600 px-8 py-3 rounded-full font-bold hover:bg-slate-200 transition-all"
            >
              Về trang chủ
            </button>
            <button 
              onClick={() => handleStartQuiz(selectedSubject!)}
              className="bg-primary text-white px-8 py-3 rounded-full font-bold hover:bg-opacity-90 transition-all shadow-lg"
            >
              Làm lại bài
            </button>
          </div>
        </div>
      );
    }

    const currentQuestion = quizState.questions[quizState.currentIndex];
    const progress = ((quizState.currentIndex + 1) / quizState.questions.length) * 100;

    return (
      <div className="max-w-3xl mx-auto space-y-8 animate-in slide-in-from-right-4 duration-500">
        <div className="flex items-center justify-between">
          <button onClick={() => setQuizState(prev => ({ ...prev, isActive: false }))} className="flex items-center gap-2 text-slate-500 hover:text-slate-800 transition-all">
            <ArrowLeft size={20} />
            <span className="font-medium">Thoát bài làm</span>
          </button>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full shadow-sm border border-slate-100">
              <Timer size={18} className="text-primary" />
              <span className="font-bold text-slate-700">
                {Math.floor(quizState.timeLeft / 60)}:{(quizState.timeLeft % 60).toString().padStart(2, '0')}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex justify-between text-sm font-bold text-slate-500 px-1">
            <span>Câu hỏi {quizState.currentIndex + 1} / {quizState.questions.length}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
            <motion.div 
              className="h-full bg-primary" 
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-8 shadow-md border border-slate-100 space-y-8">
          <h3 className="text-2xl font-bold text-slate-800 leading-relaxed">
            {currentQuestion.content}
          </h3>

          <div className="grid grid-cols-1 gap-4">
            {currentQuestion.options?.map((option, idx) => (
              <button
                key={idx}
                onClick={() => handleAnswer(option)}
                className={cn(
                  "p-5 rounded-2xl text-left border-2 transition-all duration-200 flex items-center justify-between group",
                  quizState.answers[quizState.currentIndex] === option
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-slate-100 hover:border-primary/30 hover:bg-slate-50 text-slate-700"
                )}
              >
                <span className="font-medium text-lg">{option}</span>
                <div className={cn(
                  "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
                  quizState.answers[quizState.currentIndex] === option
                    ? "border-primary bg-primary text-white"
                    : "border-slate-300 group-hover:border-primary/50"
                )}>
                  {quizState.answers[quizState.currentIndex] === option && <CheckCircle2 size={14} />}
                </div>
              </button>
            ))}
          </div>

          <div className="flex justify-end pt-4">
            <button
              onClick={handleNextQuestion}
              disabled={quizState.answers[quizState.currentIndex] === null}
              className="bg-primary text-white px-10 py-4 rounded-full font-bold hover:bg-opacity-90 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {quizState.currentIndex === quizState.questions.length - 1 ? 'Hoàn thành' : 'Tiếp theo'}
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderAITutor = () => (
    <div className="h-[calc(100vh-12rem)] flex flex-col space-y-4 animate-in fade-in duration-500">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Trợ lý AI Thông minh</h2>
          <p className="text-slate-500">Hỏi bất cứ điều gì về bài học hoặc cần giải thích thêm.</p>
        </div>
        <div className="flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full">
          <Sparkles size={18} />
          <span className="text-sm font-bold">Gemini AI Active</span>
        </div>
      </div>

      <div className="flex-1 bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden flex flex-col">
        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
          {aiChat.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-50">
              <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center">
                <BrainCircuit size={40} className="text-slate-400" />
              </div>
              <p className="max-w-xs">Chào bạn! Tôi là trợ lý AI của cô Thanh. Bạn cần giúp đỡ gì hôm nay?</p>
            </div>
          )}
          {aiChat.map((msg, idx) => (
            <div key={idx} className={cn("flex", msg.role === 'user' ? "justify-end" : "justify-start")}>
              <div className={cn(
                "max-w-[80%] p-4 rounded-2xl shadow-sm",
                msg.role === 'user' 
                  ? "bg-primary text-white rounded-tr-none" 
                  : "bg-slate-100 text-slate-800 rounded-tl-none"
              )}>
                <div 
                  className="prose prose-sm max-w-none prose-slate"
                  dangerouslySetInnerHTML={{ __html: marked.parse(msg.content) as string }}
                />
              </div>
            </div>
          ))}
          {isAiLoading && (
            <div className="flex justify-start">
              <div className="bg-slate-100 p-4 rounded-2xl rounded-tl-none flex gap-2">
                <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-.3s]"></div>
                <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-.5s]"></div>
              </div>
            </div>
          )}
        </div>
        <div className="p-4 bg-slate-50 border-t border-slate-100">
          <div className="flex gap-2">
            <input 
              type="text" 
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder="Nhập câu hỏi của bạn tại đây..."
              className="flex-1 bg-white border border-slate-200 rounded-full px-6 py-3 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
            />
            <button 
              onClick={handleSendMessage}
              disabled={isAiLoading || !aiInput.trim()}
              className="bg-primary text-white w-12 h-12 rounded-full flex items-center justify-center hover:bg-opacity-90 transition-all disabled:opacity-50 shadow-md"
            >
              <Send size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const renderSettings = () => {
    const [showKey, setShowKey] = useState(false);
    
    const modelCards = [
      { id: 'gemini-3-flash-preview', name: 'Gemini 3 Flash Preview', desc: 'Nhanh nhất, mới nhất', badge: 'Default' },
      { id: 'gemini-3-pro-preview', name: 'Gemini 3 Pro Preview', desc: 'Thông minh nhất, phù hợp bài phức tạp', badge: 'Pro' },
      { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash', desc: 'Ổn định, tốc độ tốt', badge: '' },
    ];

    return (
      <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <h2 className="text-2xl font-bold text-slate-800">Cài đặt hệ thống</h2>
        
        <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100 space-y-8">
          <div className="space-y-4">
            <label className="flex items-center gap-2 font-bold text-slate-700">
              <Key size={18} className="text-primary" />
              Gemini API Key
            </label>
            <div className="relative">
              <input 
                type={showKey ? "text" : "password"}
                value={data.settings.apiKey}
                onChange={(e) => setData(prev => ({ ...prev, settings: { ...prev.settings, apiKey: e.target.value } }))}
                placeholder="Nhập API Key của bạn..."
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all pr-14"
              />
              <button 
                onClick={() => setShowKey(!showKey)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showKey ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            <p className="text-sm text-slate-500">Lấy API Key miễn phí tại <a href="https://aistudio.google.com/api-keys" target="_blank" className="text-primary hover:underline">Google AI Studio</a>.</p>
          </div>

          <div className="space-y-4">
            <label className="flex items-center gap-2 font-bold text-slate-700">
              <BrainCircuit size={18} className="text-primary" />
              Thiết lập Model AI
            </label>
            <div className="grid grid-cols-1 gap-3">
              {modelCards.map((model) => (
                <button
                  key={model.id}
                  onClick={() => setData(prev => ({ ...prev, settings: { ...prev.settings, selectedModel: model.id } }))}
                  className={cn(
                    "p-4 rounded-2xl text-left border-2 transition-all duration-200 flex items-center justify-between group",
                    data.settings.selectedModel === model.id
                      ? "border-primary bg-primary/5"
                      : "border-slate-100 hover:border-primary/30 hover:bg-slate-50"
                  )}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-800">{model.name}</span>
                      {model.badge && (
                        <span className={cn(
                          "px-2 py-0.5 rounded-full text-xs font-bold",
                          model.badge === 'Default' ? "bg-primary/10 text-primary" : "bg-amber-100 text-amber-700"
                        )}>{model.badge}</span>
                      )}
                    </div>
                    <p className="text-sm text-slate-500 mt-1">{model.desc}</p>
                  </div>
                  <div className={cn(
                    "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
                    data.settings.selectedModel === model.id
                      ? "border-primary bg-primary text-white"
                      : "border-slate-300"
                  )}>
                    {data.settings.selectedModel === model.id && <CheckCircle2 size={14} />}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-8 border-t border-slate-100 flex flex-wrap gap-4">
            <button 
              onClick={exportData}
              className="flex-1 flex items-center justify-center gap-2 bg-slate-100 text-slate-700 px-6 py-4 rounded-2xl font-bold hover:bg-slate-200 transition-all"
            >
              <Download size={20} />
              Xuất dữ liệu
            </button>
            <label className="flex-1 flex items-center justify-center gap-2 bg-slate-100 text-slate-700 px-6 py-4 rounded-2xl font-bold hover:bg-slate-200 transition-all cursor-pointer">
              <Upload size={20} />
              Nhập dữ liệu
              <input type="file" className="hidden" accept=".json" onChange={importData} />
            </label>
          </div>
        </div>

        <div className="bg-orange-50 rounded-3xl p-6 border border-orange-100 flex gap-4">
          <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-orange-500 shadow-sm shrink-0">
            <Sparkles size={24} />
          </div>
          <div>
            <h4 className="font-bold text-orange-800">Mẹo nhỏ</h4>
            <p className="text-orange-700/80 text-sm">Bạn có thể sử dụng Gemini AI để giải thích các câu hỏi khó hoặc tạo thêm học liệu mới một cách nhanh chóng.</p>
          </div>
        </div>
      </div>
    );
  };

  const renderLearn = () => (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-800">Kho học liệu số</h2>
        <div className="relative">
          <input 
            type="text" 
            placeholder="Tìm kiếm bài học..."
            className="bg-white border border-slate-200 rounded-full pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
          />
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {data.subjects.map(subject => (
          <div key={subject.id} className="bg-white rounded-3xl overflow-hidden shadow-sm border border-slate-100 hover:shadow-md transition-all group">
            <div className={cn("h-32 flex items-center justify-center text-white", subject.color)}>
              <SubjectIcon iconName={subject.icon} size={48} className="group-hover:scale-110 transition-transform" />
            </div>
            <div className="p-6 space-y-4">
              <h3 className="text-xl font-bold text-slate-800">{subject.name}</h3>
              <p className="text-slate-500 text-sm line-clamp-2">Khám phá các bài giảng và bài tập tương tác được thiết kế riêng cho môn {subject.name}.</p>
              <div className="flex gap-2">
                <button 
                  onClick={() => handleStartQuiz(subject)}
                  className="flex-1 bg-primary text-white py-3 rounded-xl font-bold hover:bg-opacity-90 transition-all text-sm"
                >
                  Làm bài tập
                </button>
                <button className="w-12 h-12 bg-slate-100 text-slate-600 rounded-xl flex items-center justify-center hover:bg-slate-200 transition-all">
                  <Plus size={20} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderDashboard = () => (
    <div className="space-y-8 animate-in fade-in duration-500">
      <h2 className="text-2xl font-bold text-slate-800">Báo cáo tiến độ</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Tổng bài làm', value: data.progress.totalAttempts, icon: LayoutDashboard, color: 'text-blue-500', bg: 'bg-blue-50' },
          { label: 'Điểm trung bình', value: `${data.progress.averageScore}%`, icon: Trophy, color: 'text-orange-500', bg: 'bg-orange-50' },
          { label: 'Chuỗi ngày học', value: data.progress.streakDays, icon: Sparkles, color: 'text-purple-500', bg: 'bg-purple-50' },
          { label: 'Môn học mạnh', value: 'Toán học', icon: GraduationCap, color: 'text-green-500', bg: 'bg-green-50' },
        ].map((stat, idx) => (
          <div key={idx} className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex items-center gap-4">
            <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center shrink-0", stat.bg, stat.color)}>
              <stat.icon size={24} />
            </div>
            <div>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">{stat.label}</p>
              <p className="text-2xl font-bold text-slate-800">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100">
        <h3 className="text-xl font-bold text-slate-800 mb-6">Lịch sử làm bài chi tiết</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="pb-4 font-bold text-slate-500">Môn học</th>
                <th className="pb-4 font-bold text-slate-500">Ngày làm</th>
                <th className="pb-4 font-bold text-slate-500">Kết quả</th>
                <th className="pb-4 font-bold text-slate-500">Thời gian</th>
                <th className="pb-4 font-bold text-slate-500">Điểm số</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {data.sessions.map(session => (
                <tr key={session.id} className="hover:bg-slate-50 transition-all">
                  <td className="py-4">
                    <div className="flex items-center gap-2">
                      <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center text-white", data.subjects.find(s => s.id === session.subjectId)?.color)}>
                        <SubjectIcon iconName={data.subjects.find(s => s.id === session.subjectId)?.icon || ''} size={16} />
                      </div>
                      <span className="font-bold text-slate-700">{data.subjects.find(s => s.id === session.subjectId)?.name}</span>
                    </div>
                  </td>
                  <td className="py-4 text-slate-500">{new Date(session.date).toLocaleDateString('vi-VN')}</td>
                  <td className="py-4 text-slate-500">{session.correctAnswers}/{session.totalQuestions} đúng</td>
                  <td className="py-4 text-slate-500">{Math.floor(session.timeSpent / 60)}p {session.timeSpent % 60}s</td>
                  <td className="py-4">
                    <span className={cn("px-3 py-1 rounded-full text-xs font-bold", 
                      session.score >= 80 ? "bg-success/10 text-success" : 
                      session.score >= 50 ? "bg-warning/10 text-warning" : 
                      "bg-error/10 text-error"
                    )}>
                      {session.score}%
                    </span>
                  </td>
                </tr>
              ))}
              {data.sessions.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">Chưa có dữ liệu lịch sử.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f8fafc]">
      {/* Sidebar - Desktop */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-slate-200 transform transition-transform duration-300 lg:translate-x-0 lg:static",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="h-full flex flex-col p-6">
          <div className="flex items-center gap-3 mb-10 px-2">
            <div className="w-10 h-10 gradient-primary rounded-xl flex items-center justify-center text-white shadow-lg">
              <GraduationCap size={24} />
            </div>
            <div>
              <h1 className="font-bold text-slate-800 leading-tight">Học liệu số</h1>
              <p className="text-xs text-slate-500 font-medium">Cô Vũ Phương Thanh</p>
            </div>
          </div>

          <nav className="flex-1 space-y-2">
            <NavItem tab="home" icon={LayoutDashboard} label="Trang chủ" />
            <NavItem tab="learn" icon={BookOpen} label="Kho học liệu" />
            <NavItem tab="dashboard" icon={History} label="Tiến độ học tập" />
            <NavItem tab="ai-tutor" icon={BrainCircuit} label="Trợ lý AI" />
            <NavItem tab="settings" icon={Settings} label="Cài đặt" />
          </nav>

          <div className="mt-auto p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <Trophy size={20} />
              </div>
              <div>
                <p className="text-xs text-slate-500 font-bold uppercase">Điểm trung bình</p>
                <p className="text-lg font-bold text-slate-800">{data.progress.averageScore}%</p>
              </div>
            </div>
            <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
              <div className="h-full bg-primary" style={{ width: `${data.progress.averageScore}%` }}></div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-20 bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-40 px-6 flex items-center justify-between">
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="lg:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
          >
            <Menu size={24} />
          </button>

          <div className="flex-1 lg:flex-none lg:w-96 relative hidden md:block">
            <input 
              type="text" 
              placeholder="Tìm kiếm nhanh..."
              className="w-full bg-slate-100 border-none rounded-full pl-10 pr-4 py-2 focus:ring-2 focus:ring-primary/30 transition-all text-sm"
            />
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          </div>

          <div className="flex items-center gap-4">
            <button 
              onClick={() => setActiveTab('settings')}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-full font-bold text-sm transition-all",
                !data.settings.apiKey ? "bg-error/10 text-error animate-pulse" : "bg-slate-100 text-slate-600"
              )}
            >
              <Settings size={16} />
              <Key size={14} />
              {!data.settings.apiKey ? "Cấu hình API Key" : "API Key OK"}
            </button>
            {!data.settings.apiKey && (
              <span className="text-error text-xs font-bold animate-pulse hidden sm:inline">Lấy API key để sử dụng app</span>
            )}
            <div className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center text-white font-bold shadow-md">
              PT
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 p-6 md:p-10 overflow-y-auto custom-scrollbar">
          <AnimatePresence mode="wait">
            {activeTab === 'home' && renderHome()}
            {activeTab === 'learn' && renderLearn()}
            {activeTab === 'quiz' && renderQuiz()}
            {activeTab === 'dashboard' && renderDashboard()}
            {activeTab === 'ai-tutor' && renderAITutor()}
            {activeTab === 'settings' && renderSettings()}
          </AnimatePresence>
        </div>
      </main>

      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        ></div>
      )}

      {/* Modal bắt buộc nhập API Key */}
      {showApiKeyModal && !data.settings.apiKey && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl space-y-6"
          >
            <div className="text-center space-y-3">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                <Key size={32} className="text-primary" />
              </div>
              <h2 className="text-2xl font-bold text-slate-800">Nhập API Key để bắt đầu</h2>
              <p className="text-slate-500 text-sm">Bạn cần có Gemini API Key để sử dụng ứng dụng này. Lấy key miễn phí tại:</p>
              <a 
                href="https://aistudio.google.com/api-keys" 
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-primary font-bold hover:underline text-sm"
              >
                https://aistudio.google.com/api-keys
                <ExternalLink size={14} />
              </a>
            </div>
            <div className="space-y-3">
              <input 
                type="text"
                value={tempApiKey}
                onChange={(e) => setTempApiKey(e.target.value)}
                placeholder="Dán API Key vào đây..."
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
              />
              <button 
                onClick={() => {
                  if (tempApiKey.trim()) {
                    setData(prev => ({ ...prev, settings: { ...prev.settings, apiKey: tempApiKey.trim() } }));
                    setShowApiKeyModal(false);
                    setTempApiKey('');
                    Swal.fire('Thành công!', 'API Key đã được lưu. Bạn có thể bắt đầu sử dụng app.', 'success');
                  }
                }}
                disabled={!tempApiKey.trim()}
                className="w-full bg-primary text-white py-4 rounded-2xl font-bold hover:bg-opacity-90 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Xác nhận và bắt đầu
              </button>
            </div>
            <p className="text-xs text-slate-400 text-center">API Key được lưu trên trình duyệt của bạn, không gửi đến bất kỳ máy chủ nào khác.</p>
          </motion.div>
        </div>
      )}
    </div>
  );
}
