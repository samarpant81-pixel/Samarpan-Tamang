import type {
  ActivityItem,
  HomeworkSolution,
  QuizAttempt,
  StudyNotes,
  SubjectName,
  SubjectStats,
} from '../types';

const KEYS = {
  theme: 'studybuddy_theme',
  solutions: 'studybuddy_solutions',
  notes: 'studybuddy_notes',
  quizzes: 'studybuddy_quizzes',
  activities: 'studybuddy_activities',
} as const;

const SUBJECTS: SubjectName[] = [
  'Mathematics',
  'Science',
  'English',
  'Social Science',
];

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const stored = localStorage.getItem(KEYS.theme);
    if (stored === 'dark' || stored === 'light') return stored;
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
    return 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(KEYS.theme, theme);
  } catch {
    // Ignore
  }
}

export function loadSolutions(): HomeworkSolution[] {
  return safeRead<HomeworkSolution[]>(KEYS.solutions, []);
}

export function saveSolution(solution: HomeworkSolution): HomeworkSolution[] {
  const existing = loadSolutions();
  const updated = [solution, ...existing].slice(0, 25);
  safeWrite(KEYS.solutions, updated);
  return updated;
}

export function loadNotes(): StudyNotes[] {
  return safeRead<StudyNotes[]>(KEYS.notes, []);
}

export function saveNote(note: StudyNotes): StudyNotes[] {
  const existing = loadNotes();
  const updated = [note, ...existing].slice(0, 25);
  safeWrite(KEYS.notes, updated);
  return updated;
}

export function loadQuizAttempts(): QuizAttempt[] {
  return safeRead<QuizAttempt[]>(KEYS.quizzes, []);
}

export function saveQuizAttempt(attempt: QuizAttempt): QuizAttempt[] {
  const existing = loadQuizAttempts();
  const updated = [attempt, ...existing].slice(0, 30);
  safeWrite(KEYS.quizzes, updated);
  return updated;
}

export function loadActivities(): ActivityItem[] {
  return safeRead<ActivityItem[]>(KEYS.activities, []);
}

export function addActivity(item: ActivityItem): ActivityItem[] {
  const existing = loadActivities();
  const updated = [item, ...existing].slice(0, 30);
  safeWrite(KEYS.activities, updated);
  return updated;
}

function normalizeSubject(subject: string): SubjectName {
  const lower = subject.toLowerCase();
  if (lower.includes('math') || lower.includes('algebra') || lower.includes('calc') || lower.includes('geom')) {
    return 'Mathematics';
  }
  if (
    lower.includes('sci') ||
    lower.includes('phys') ||
    lower.includes('chem') ||
    lower.includes('bio')
  ) {
    return 'Science';
  }
  if (lower.includes('eng') || lower.includes('lit') || lower.includes('gram')) {
    return 'English';
  }
  return 'Social Science';
}

export function computeSubjectProgress(
  solutions: HomeworkSolution[],
  notes: StudyNotes[],
  quizzes: QuizAttempt[]
): SubjectStats[] {
  return SUBJECTS.map((subject) => {
    const hwCount = solutions.filter((s) => normalizeSubject(s.subject) === subject).length;
    const notesCount = notes.filter((n) => normalizeSubject(n.subject) === subject).length;
    const matchingQuizzes = quizzes.filter((q) => normalizeSubject(q.subject) === subject);
    const quizCount = matchingQuizzes.length;

    const averageScore =
      quizCount > 0
        ? Math.round(
            matchingQuizzes.reduce((acc, q) => acc + q.percentage, 0) / quizCount
          )
        : null;

    // Progress milestones: each completed study action builds mastery up to 100%
    const rawPoints = hwCount * 15 + notesCount * 20 + quizCount * 25;
    const progressPercent = Math.min(100, rawPoints);

    return {
      subject,
      homeworkCount: hwCount,
      notesCount,
      quizCount,
      averageScore,
      progressPercent,
    };
  });
}

export function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(isoDate).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function downloadTextFile(filename: string, content: string): void {
  const safeName = filename
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeName || 'studybuddy-export'}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

