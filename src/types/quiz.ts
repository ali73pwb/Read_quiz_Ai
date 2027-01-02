export type AppLanguage = 'ar' | 'en';

export type Difficulty = 'foundational' | 'intermediate' | 'mastery';

export type QuestionFormat = 'multiple_choice' | 'true_false' | 'short_answer' | 'mixed';

export type QuestionType = 'multiple_choice' | 'true_false' | 'short_answer';

export type StudyMode = 'instant' | 'exam';

export type AnswerDisplayMode = 'text' | 'voice';

export type AppView = 'home' | 'quiz' | 'results' | 'library';

export interface QuizQuestion {
  id: string;
  type: QuestionType;
  prompt: string;
  options?: string[];
  correctAnswerIndex?: number;
  correctBoolean?: boolean;
  referenceAnswer?: string;
  keyPoints?: string[];
  explanation: string;
  sourceExcerpt: string;
  pageRef?: string;
  topic: string;
}

export interface QuizConfig {
  questionCount: 5 | 8 | 10 | 15;
  difficulty: Difficulty;
  format: QuestionFormat;
  studyMode: StudyMode;
  answerDisplayMode?: AnswerDisplayMode;
}

export interface QuizSet {
  id: string;
  title: string;
  sourceType: 'pdf' | 'text' | 'sample';
  sourceFileName?: string;
  summary: string;
  difficulty: Difficulty;
  format: QuestionFormat;
  studyMode: StudyMode;
  answerDisplayMode?: AnswerDisplayMode;
  questions: QuizQuestion[];
  createdAt: string;
}

export interface ShortAnswerGrade {
  isCorrect: boolean;
  score: number; // 0 to 100
  feedback: string;
  keyPointsHit: string[];
  keyPointsMissed: string[];
}

export interface UserAnswer {
  questionId: string;
  selectedOptionIndex?: number;
  selectedBoolean?: boolean;
  shortAnswerText?: string;
  shortAnswerGrade?: ShortAnswerGrade;
  isChecked: boolean;
  isCorrect: boolean;
  isBookmarked?: boolean;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  title: string;
  sourceType: 'pdf' | 'text' | 'sample';
  sourceFileName?: string;
  difficulty: Difficulty;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  skippedCount: number;
  percentage: number;
  completedAt: string;
  durationSeconds: number;
  answers: Record<string, UserAnswer>;
  quiz: QuizSet;
}

export interface TopicStat {
  topic: string;
  correct: number;
  total: number;
  percentage: number;
}

export interface LibrarySummary {
  chaptersCount: number;
  totalAnswered: number;
  averageAccuracy: number;
}
