export interface Question {
  id: string;
  text: string;
  options: string[]; // 4 choices
  correctOption: number; // 0 to 3
  timeLimit: number; // in seconds
  points: number; // maximum points
}

export interface Quiz {
  id: string;
  title: string;
  description: string;
  questions: Question[];
  createdAt: number;
}

export interface Player {
  id: string;
  name: string;
  avatar: string;
  score: number;
  streak: number;
  lastAnswerCorrect: boolean | null;
  lastAnswerTime: number | null;
  answers: {
    [questionId: string]: {
      selectedOption: number;
      isCorrect: boolean;
      timeTaken: number;
      pointsEarned: number;
    };
  };
}

export interface QuizSession {
  id: string; // PIN code
  quizId: string;
  quizTitle: string;
  status: 'lobby' | 'question' | 'show-answer' | 'scoreboard' | 'podium';
  activeQuestionIndex: number;
  questionActive: boolean; // accepting player inputs
  timerLeft: number;
  totalQuestions: number;
  totalPlayers: number;
  quiz?: Quiz;
}
