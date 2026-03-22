export interface Subject {
  id: string;
  name: string;
  icon: string;
  questionsCount: number;
  color: string;
}

export interface Question {
  id: string;
  subjectId: string;
  content: string;
  type: 'multiple-choice' | 'true-false';
  options?: string[];
  correctAnswer: string | number;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface Session {
  id: string;
  subjectId: string;
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  timeSpent: number;
  date: string;
}

export interface AppData {
  subjects: Subject[];
  questions: Question[];
  sessions: Session[];
  progress: {
    totalAttempts: number;
    averageScore: number;
    streakDays: number;
    weakTopics: string[];
  };
  settings: {
    theme: 'light' | 'dark';
    soundEnabled: boolean;
    autoSave: boolean;
    apiKey: string;
    selectedModel: string;
  };
}

export const INITIAL_DATA: AppData = {
  subjects: [
    { id: 'math', name: 'Toán học', icon: 'Calculator', questionsCount: 5, color: 'bg-blue-500' },
    { id: 'literature', name: 'Ngữ văn', icon: 'BookOpen', questionsCount: 5, color: 'bg-orange-500' },
    { id: 'english', name: 'Tiếng Anh', icon: 'Languages', questionsCount: 5, color: 'bg-purple-500' },
    { id: 'science', name: 'Khoa học', icon: 'FlaskConical', questionsCount: 5, color: 'bg-green-500' },
  ],
  questions: [
    {
      id: 'q1',
      subjectId: 'math',
      content: 'Kết quả của phép tính 25 x 4 là bao nhiêu?',
      type: 'multiple-choice',
      options: ['80', '90', '100', '110'],
      correctAnswer: '100',
      explanation: '25 nhân 4 bằng 100.',
      difficulty: 'easy'
    },
    {
      id: 'q1_2',
      subjectId: 'math',
      content: 'Hình vuông có cạnh 5cm thì diện tích là bao nhiêu?',
      type: 'multiple-choice',
      options: ['20cm²', '25cm²', '30cm²', '15cm²'],
      correctAnswer: '25cm²',
      explanation: 'Diện tích hình vuông = cạnh x cạnh = 5 x 5 = 25.',
      difficulty: 'easy'
    },
    {
      id: 'q2',
      subjectId: 'literature',
      content: 'Ai là tác giả của tác phẩm "Lão Hạc"?',
      type: 'multiple-choice',
      options: ['Nam Cao', 'Ngô Tất Tố', 'Thạch Lam', 'Tô Hoài'],
      correctAnswer: 'Nam Cao',
      explanation: 'Tác phẩm Lão Hạc được viết bởi nhà văn Nam Cao.',
      difficulty: 'medium'
    },
    {
      id: 'q2_2',
      subjectId: 'literature',
      content: 'Trong bài thơ "Đoàn thuyền đánh cá", tác giả Huy Cận đã so sánh mặt trời với cái gì?',
      type: 'multiple-choice',
      options: ['Hòn lửa', 'Quả cầu vàng', 'Mâm lễ', 'Chiếc gương'],
      correctAnswer: 'Hòn lửa',
      explanation: 'Câu thơ: "Mặt trời xuống biển như hòn lửa".',
      difficulty: 'medium'
    },
    {
      id: 'q3',
      subjectId: 'english',
      content: 'What is the past tense of "go"?',
      type: 'multiple-choice',
      options: ['goed', 'went', 'gone', 'going'],
      correctAnswer: 'went',
      explanation: 'The past tense of "go" is "went".',
      difficulty: 'easy'
    },
    {
      id: 'q3_2',
      subjectId: 'english',
      content: 'Which word is a synonym of "happy"?',
      type: 'multiple-choice',
      options: ['Sad', 'Angry', 'Joyful', 'Tired'],
      correctAnswer: 'Joyful',
      explanation: '"Joyful" means the same as "happy".',
      difficulty: 'easy'
    },
    {
      id: 'q4',
      subjectId: 'science',
      content: 'Nước sôi ở bao nhiêu độ C (ở điều kiện tiêu chuẩn)?',
      type: 'multiple-choice',
      options: ['90°C', '100°C', '110°C', '120°C'],
      correctAnswer: '100°C',
      explanation: 'Ở điều kiện tiêu chuẩn, nước tinh khiết sôi ở 100 độ C.',
      difficulty: 'easy'
    }
  ],
  sessions: [],
  progress: {
    totalAttempts: 0,
    averageScore: 0,
    streakDays: 0,
    weakTopics: []
  },
  settings: {
    theme: 'light',
    soundEnabled: true,
    autoSave: true,
    apiKey: '',
    selectedModel: 'gemini-2.5-flash'
  }
};
