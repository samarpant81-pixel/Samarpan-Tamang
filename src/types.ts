export type ActiveView = 'dashboard' | 'homework' | 'notes' | 'quiz';

export type SubjectName = 'Mathematics' | 'Science' | 'English' | 'Social Science';

export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard';

export interface HomeworkStep {
  stepNumber: number;
  title: string;
  explanation: string;
  workOrExample: string;
}

export interface HomeworkSolution {
  id: string;
  createdAt: string;
  subject: SubjectName;
  questionInput: string;
  hasImage: boolean;
  detectedSubject: string;
  problemRestated: string;
  keyConcept: string;
  steps: HomeworkStep[];
  finalAnswer: string;
  simpleSummary: string;
}

export interface NoteDefinition {
  term: string;
  definition: string;
  example: string;
}

export interface NoteSection {
  heading: string;
  summary: string;
  bulletPoints: string[];
}

export interface StudyNotes {
  id: string;
  createdAt: string;
  title: string;
  classLevel: string;
  subject: string;
  chapter: string;
  chapterSummary: string;
  importantDefinitions: NoteDefinition[];
  structuredNotes: NoteSection[];
  quickRevisionPoints: string[];
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizData {
  quizTitle: string;
  subject: string;
  chapter: string;
  difficulty: DifficultyLevel;
  questions: QuizQuestion[];
}

export interface QuizAttempt {
  id: string;
  createdAt: string;
  quizTitle: string;
  subject: string;
  chapter: string;
  difficulty: DifficultyLevel;
  score: number;
  total: number;
  percentage: number;
}

export interface ActivityItem {
  id: string;
  type: 'homework' | 'notes' | 'quiz';
  title: string;
  subject: string;
  detail: string;
  createdAt: string;
  refId?: string;
}

export interface SubjectStats {
  subject: SubjectName;
  homeworkCount: number;
  notesCount: number;
  quizCount: number;
  averageScore: number | null;
  progressPercent: number;
}
