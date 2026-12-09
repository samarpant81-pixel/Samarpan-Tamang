import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { HomeworkSolverView } from './components/HomeworkSolverView';
import { NotesGeneratorView } from './components/NotesGeneratorView';
import { QuizGeneratorView } from './components/QuizGeneratorView';
import type {
  ActiveView,
  ActivityItem,
  HomeworkSolution,
  QuizAttempt,
  StudyNotes,
} from './types';
import {
  addActivity,
  computeSubjectProgress,
  loadActivities,
  loadNotes,
  loadQuizAttempts,
  loadSolutions,
  loadTheme,
  saveNote,
  saveQuizAttempt,
  saveSolution,
  saveTheme,
} from './utils/storage';

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [solutions, setSolutions] = useState<HomeworkSolution[]>(() => loadSolutions());
  const [notes, setNotes] = useState<StudyNotes[]>(() => loadNotes());
  const [quizHistory, setQuizHistory] = useState<QuizAttempt[]>(() =>
    loadQuizAttempts()
  );
  const [activities, setActivities] = useState<ActivityItem[]>(() => loadActivities());
  const [selectedSolutionId, setSelectedSolutionId] = useState<string | null>(null);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  const subjectStats = useMemo(
    () => computeSubjectProgress(solutions, notes, quizHistory),
    [solutions, notes, quizHistory]
  );

  const totalCompleted = solutions.length + notes.length + quizHistory.length;

  const handleSolutionCreated = (solution: HomeworkSolution) => {
    setSolutions(saveSolution(solution));
    setActivities(
      addActivity({
        id: `act_${Date.now()}`,
        type: 'homework',
        title: solution.problemRestated || solution.questionInput,
        subject: solution.subject,
        detail: `${solution.steps.length} steps`,
        createdAt: solution.createdAt,
        refId: solution.id,
      })
    );
  };

  const handleNoteCreated = (note: StudyNotes) => {
    setNotes(saveNote(note));
    setActivities(
      addActivity({
        id: `act_${Date.now()}`,
        type: 'notes',
        title: note.title,
        subject: note.subject,
        detail: note.classLevel,
        createdAt: note.createdAt,
        refId: note.id,
      })
    );
  };

  const handleQuizCompleted = (attempt: QuizAttempt) => {
    setQuizHistory(saveQuizAttempt(attempt));
    setActivities(
      addActivity({
        id: `act_${Date.now()}`,
        type: 'quiz',
        title: attempt.chapter,
        subject: attempt.subject,
        detail: `${attempt.score}/${attempt.total} (${attempt.percentage}%)`,
        createdAt: attempt.createdAt,
      })
    );
  };

  const handleOpenSolution = (solutionId: string) => {
    setSelectedSolutionId(solutionId);
    setActiveView('homework');
  };

  const handleOpenNote = (noteId: string) => {
    setSelectedNoteId(noteId);
    setActiveView('notes');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-150 lg:flex dark:bg-[#070D1D] dark:text-slate-100">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
        totalCompleted={totalCompleted}
      />

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-6xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeView === 'dashboard' && (
                <DashboardView
                  onNavigate={setActiveView}
                  onOpenSolution={handleOpenSolution}
                  onOpenNote={handleOpenNote}
                  activities={activities}
                  subjectStats={subjectStats}
                  solutions={solutions}
                  notes={notes}
                  quizzes={quizHistory}
                />
              )}

              {activeView === 'homework' && (
                <HomeworkSolverView
                  solutions={solutions}
                  selectedSolutionId={selectedSolutionId}
                  onSelectSolutionId={setSelectedSolutionId}
                  onSolutionCreated={handleSolutionCreated}
                />
              )}

              {activeView === 'notes' && (
                <NotesGeneratorView
                  notes={notes}
                  selectedNoteId={selectedNoteId}
                  onSelectNoteId={setSelectedNoteId}
                  onNoteCreated={handleNoteCreated}
                />
              )}

              {activeView === 'quiz' && (
                <QuizGeneratorView
                  quizHistory={quizHistory}
                  onQuizCompleted={handleQuizCompleted}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
