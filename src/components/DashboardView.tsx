import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  CheckSquare,
  Clock,
  GraduationCap,
  TrendingUp,
} from 'lucide-react';
import type {
  ActiveView,
  ActivityItem,
  HomeworkSolution,
  QuizAttempt,
  StudyNotes,
  SubjectStats,
} from '../types';
import { formatRelativeTime } from '../utils/storage';

interface DashboardViewProps {
  onNavigate: (view: ActiveView) => void;
  onOpenSolution: (solutionId: string) => void;
  onOpenNote: (noteId: string) => void;
  activities: ActivityItem[];
  subjectStats: SubjectStats[];
  solutions: HomeworkSolution[];
  notes: StudyNotes[];
  quizzes: QuizAttempt[];
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onOpenSolution,
  onOpenNote,
  activities,
  subjectStats,
  solutions,
  notes,
  quizzes,
}) => {
  const [heroImgError, setHeroImgError] = useState(false);

  const avgQuizScore =
    quizzes.length > 0
      ? Math.round(
          quizzes.reduce((sum, q) => sum + q.percentage, 0) / quizzes.length
        )
      : null;

  const handleActivityClick = (item: ActivityItem) => {
    if (item.type === 'homework' && item.refId) {
      onOpenSolution(item.refId);
    } else if (item.type === 'notes' && item.refId) {
      onOpenNote(item.refId);
    } else {
      onNavigate(item.type);
    }
  };

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="overflow-hidden rounded-2xl border border-[#1E2E5C] bg-[#0F1E46] text-white dark:border-slate-800 dark:bg-[#0D1633]">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7 lg:p-10">
            <div className="space-y-4">
              <p className="text-sm font-medium text-violet-200">
                STUDYBUDDY AI Workspace
              </p>
              <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[2.75rem] lg:leading-[1.15] [text-wrap:balance]">
                Study Smarter. Learn Faster.
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">
                Your personal AI-powered learning companion.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('homework')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 whitespace-nowrap shrink-0"
              >
                <span>Solve Homework</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('notes')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white whitespace-nowrap shrink-0"
              >
                <span>Create Study Notes</span>
              </button>
            </div>
          </div>

          <div className="relative min-h-[220px] lg:col-span-5 lg:min-h-full">
            {!heroImgError ? (
              <>
                <img
                  src="/src/assets/images/studybuddy_hero_visual_1796803868754.jpg"
                  alt="Geometric study tools, open textbook, and violet glass prism"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  className="h-full w-full object-cover lg:h-full"
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F1E46]/70 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#0F1E46]/70 lg:via-transparent"
                  aria-hidden="true"
                />
              </>
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#172B66] to-violet-900 p-8">
                <GraduationCap className="h-20 w-20 text-violet-200/80" />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Quick Overview Metrics Row */}
      <section aria-label="Study Summary" className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0F172A]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Problems Solved
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-[#0F1E46] tabular-nums dark:text-white">
            {solutions.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0F172A]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Notes Created
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-[#0F1E46] tabular-nums dark:text-white">
            {notes.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0F172A]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Quizzes Completed
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-[#0F1E46] tabular-nums dark:text-white">
            {quizzes.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0F172A]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Avg. Quiz Score
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-violet-700 tabular-nums dark:text-violet-400">
            {avgQuizScore !== null ? `${avgQuizScore}%` : '—'}
          </p>
        </div>
      </section>

      {/* Three Core Learning Tools */}
      <section aria-labelledby="tools-heading" className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2
            id="tools-heading"
            className="font-display text-xl font-bold text-[#0F1E46] dark:text-white"
          >
            Learning Tools
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Choose a workspace to begin
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {/* Tool 1: Homework Solver */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 transition-colors duration-150 hover:border-violet-300 dark:border-slate-800 dark:bg-[#0F172A] dark:hover:border-violet-700">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
                <Calculator className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-lg font-bold text-[#0F1E46] dark:text-white">
                AI Homework Solver
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Type a question or upload a photo of your worksheet to get clear step-by-step explanations in simple English.
              </p>
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                Math · Science · English · Social Science
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('homework')}
              className="mt-6 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F1E46] px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#172C66] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 dark:bg-violet-600 dark:hover:bg-violet-500"
            >
              <span>Open Solver</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Tool 2: Notes Generator */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 transition-colors duration-150 hover:border-violet-300 dark:border-slate-800 dark:bg-[#0F172A] dark:hover:border-violet-700">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-[#0F1E46] dark:bg-indigo-950/70 dark:text-indigo-300">
                <BookOpen className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-lg font-bold text-[#0F1E46] dark:text-white">
                AI Notes Generator
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Enter your class, subject, and chapter to generate organized summaries, key definitions, and quick revision points.
              </p>
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                Summaries · Key Terms · Revision Sheets
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('notes')}
              className="mt-6 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F1E46] px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#172C66] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 dark:bg-violet-600 dark:hover:bg-violet-500"
            >
              <span>Generate Notes</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Tool 3: Quiz Generator */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 transition-colors duration-150 hover:border-violet-300 dark:border-slate-800 dark:bg-[#0F172A] dark:hover:border-violet-700">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
                <CheckSquare className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-lg font-bold text-[#0F1E46] dark:text-white">
                AI Quiz Generator
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Practice exam-style multiple-choice questions by difficulty level with automatic grading and detailed answer reviews.
              </p>
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                Easy · Medium · Hard · Auto-Graded
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className="mt-6 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F1E46] px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#172C66] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 dark:bg-violet-600 dark:hover:bg-violet-500"
            >
              <span>Start a Quiz</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Study Progress & Recent Activities */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Study Progress */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#0F172A]">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <TrendingUp className="h-5 w-5 text-violet-600 dark:text-violet-400" />
              <h2 className="font-display text-lg font-bold text-[#0F1E46] dark:text-white">
                Study Progress
              </h2>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              By subject
            </span>
          </div>

          <div className="mt-5 space-y-5">
            {subjectStats.map((stat) => (
              <div key={stat.subject} className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {stat.subject}
                  </span>
                  <div className="flex items-center gap-3 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    <span>{stat.homeworkCount} solved</span>
                    <span aria-hidden="true">·</span>
                    <span>{stat.notesCount} notes</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {stat.averageScore !== null
                        ? `${stat.averageScore}% quiz avg`
                        : `${stat.quizCount} quizzes`}
                    </span>
                    <span className="font-semibold text-[#0F1E46] dark:text-violet-300">
                      {stat.progressPercent}%
                    </span>
                  </div>
                </div>
                <div
                  className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                  role="progressbar"
                  aria-valuenow={stat.progressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${stat.subject} study progress`}
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#0F1E46] to-violet-600 transition-all duration-300 dark:from-violet-500 dark:to-indigo-400"
                    style={{ width: `${stat.progressPercent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activities */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-[#0F172A]">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <Clock className="h-5 w-5 text-violet-600 dark:text-violet-400" />
              <h2 className="font-display text-lg font-bold text-[#0F1E46] dark:text-white">
                Recent Activities
              </h2>
            </div>
            <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {activities.length} total
            </span>
          </div>

          {activities.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                No study sessions recorded yet
              </p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Solve a homework problem, generate chapter notes, or complete a quiz to see your study timeline here.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('quiz')}
                className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-[#0F1E46] transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <span>Try a Quick Quiz</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {activities.slice(0, 6).map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleActivityClick(item)}
                    className="flex w-full items-start justify-between gap-3 rounded-xl px-2 py-3 text-left transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 dark:hover:bg-slate-800/60"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                        {item.type === 'homework'
                          ? 'Homework'
                          : item.type === 'notes'
                            ? 'Study Notes'
                            : 'Quiz'}
                        {' · '}
                        {item.subject}
                        {item.detail ? ` · ${item.detail}` : ''}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs text-slate-400 tabular-nums dark:text-slate-500">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
};
