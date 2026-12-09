import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CheckSquare,
  Download,
  History,
  Loader2,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { DifficultyLevel, QuizAttempt, QuizData } from '../types';
import { downloadTextFile } from '../utils/storage';

interface QuizGeneratorViewProps {
  quizHistory: QuizAttempt[];
  onQuizCompleted: (attempt: QuizAttempt) => void;
}

const DIFFICULTIES: DifficultyLevel[] = ['Easy', 'Medium', 'Hard'];
const SUBJECT_OPTIONS = ['Mathematics', 'Science', 'English', 'Social Science'];
const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

const QUIZ_PRESETS = [
  { subject: 'Science', chapter: 'Human Circulatory System', difficulty: 'Medium' as DifficultyLevel },
  { subject: 'Mathematics', chapter: 'Linear Equations & Slope', difficulty: 'Easy' as DifficultyLevel },
  { subject: 'Social Science', chapter: 'World War II Key Events', difficulty: 'Hard' as DifficultyLevel },
];

export const QuizGeneratorView: React.FC<QuizGeneratorViewProps> = ({
  quizHistory,
  onQuizCompleted,
}) => {
  const [subject, setSubject] = useState('Science');
  const [chapter, setChapter] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Medium');
  const [questionCount, setQuestionCount] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeQuiz, setActiveQuiz] = useState<QuizData | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const handleGenerateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!subject.trim() || !chapter.trim()) {
      setError('Please enter a subject and chapter or topic to generate a quiz.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: subject.trim(),
          chapter: chapter.trim(),
          difficulty,
          questionCount,
        }),
      });

      const payload = (await response.json()) as Partial<QuizData> & {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload.error || 'Failed to generate quiz.');
      }

      if (!Array.isArray(payload.questions) || payload.questions.length === 0) {
        throw new Error('The AI did not return any quiz questions. Please try again.');
      }

      setActiveQuiz({
        quizTitle: payload.quizTitle || `${subject.trim()}: ${chapter.trim()}`,
        subject: payload.subject || subject.trim(),
        chapter: payload.chapter || chapter.trim(),
        difficulty: (payload.difficulty as DifficultyLevel) || difficulty,
        questions: payload.questions,
      });
      setAnswers({});
      setSubmitted(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred while creating your quiz.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = (questionId: number, optionIndex: number) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleSubmitQuiz = () => {
    if (!activeQuiz) return;

    const total = activeQuiz.questions.length;
    const score = activeQuiz.questions.reduce((acc, q) => {
      return acc + (answers[q.id] === q.correctIndex ? 1 : 0);
    }, 0);
    const percentage = Math.round((score / total) * 100);

    setSubmitted(true);

    onQuizCompleted({
      id: `quiz_${Date.now()}`,
      createdAt: new Date().toISOString(),
      quizTitle: activeQuiz.quizTitle,
      subject: activeQuiz.subject,
      chapter: activeQuiz.chapter,
      difficulty: activeQuiz.difficulty,
      score,
      total,
      percentage,
    });
  };

  const handleDownloadQuiz = () => {
    if (!activeQuiz) return;
    const total = activeQuiz.questions.length;
    const score = activeQuiz.questions.reduce(
      (acc, q) => acc + (answers[q.id] === q.correctIndex ? 1 : 0),
      0
    );
    const pct = Math.round((score / total) * 100);
    const lines = [
      `STUDYBUDDY AI — QUIZ REVIEW`,
      `${activeQuiz.quizTitle}`,
      `${activeQuiz.subject} · ${activeQuiz.chapter} · ${activeQuiz.difficulty}`,
      `Score: ${score}/${total} (${pct}%)`,
      '',
      ...activeQuiz.questions.flatMap((q, idx) => {
        const chosen = answers[q.id];
        const yourAns =
          chosen !== undefined
            ? `${OPTION_LETTERS[chosen]}. ${q.options[chosen]}`
            : 'Not answered';
        const rightAns = `${OPTION_LETTERS[q.correctIndex]}. ${q.options[q.correctIndex]}`;
        return [
          `Q${idx + 1}. ${q.question}`,
          `Your Answer: ${yourAns}`,
          `Correct Answer: ${rightAns}`,
          `Explanation: ${q.explanation}`,
          '',
        ];
      }),
    ];
    downloadTextFile(`quiz-${activeQuiz.subject}-${activeQuiz.chapter}`, lines.join('\n'));
  };

  const answeredCount = activeQuiz
    ? activeQuiz.questions.filter((q) => answers[q.id] !== undefined).length
    : 0;

  const computedScore = activeQuiz
    ? activeQuiz.questions.reduce(
        (acc, q) => acc + (answers[q.id] === q.correctIndex ? 1 : 0),
        0
      )
    : 0;

  const computedPct =
    activeQuiz && activeQuiz.questions.length > 0
      ? Math.round((computedScore / activeQuiz.questions.length) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F1E46] sm:text-3xl dark:text-white">
          AI Quiz Generator
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Build custom multiple-choice practice tests, submit your answers for instant grading, and review explanations.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Quiz Setup & History */}
        <div className="space-y-6 xl:col-span-4">
          <form
            onSubmit={handleGenerateQuiz}
            className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 dark:border-slate-800 dark:bg-[#0F172A]"
          >
            <div>
              <label
                htmlFor="quiz-subject"
                className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                Subject
              </label>
              <input
                id="quiz-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Select or type a subject"
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SUBJECT_OPTIONS.map((subj) => (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => setSubject(subj)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      subject === subj
                        ? 'bg-[#0F1E46] text-white dark:bg-violet-600'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {subj}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="quiz-chapter"
                className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                Chapter or Topic
              </label>
              <input
                id="quiz-chapter"
                type="text"
                value={chapter}
                onChange={(e) => setChapter(e.target.value)}
                placeholder="e.g., Photosynthesis, Trigonometry, Romeo & Juliet"
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            {/* Difficulty */}
            <div>
              <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
                Difficulty
              </span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {DIFFICULTIES.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setDifficulty(lvl)}
                    className={`min-h-[40px] rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                      difficulty === lvl
                        ? 'bg-[#0F1E46] text-white dark:bg-violet-600'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* Number of Questions */}
            <div>
              <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
                Number of Questions
              </span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {[5, 8, 10].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setQuestionCount(count)}
                    className={`min-h-[40px] rounded-xl px-3 py-2 text-xs font-semibold tabular-nums transition-colors ${
                      questionCount === count
                        ? 'bg-[#0F1E46] text-white dark:bg-violet-600'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    {count} Questions
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Presets */}
            <div className="space-y-1.5 pt-1">
              <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                Quick quiz topics:
              </span>
              <div className="flex flex-wrap gap-2">
                {QUIZ_PRESETS.map((preset) => (
                  <button
                    key={preset.chapter}
                    type="button"
                    onClick={() => {
                      setSubject(preset.subject);
                      setChapter(preset.chapter);
                      setDifficulty(preset.difficulty);
                    }}
                    className="rounded-lg border border-slate-200 px-2.5 py-1 text-left text-xs text-slate-600 transition-colors hover:border-violet-400 hover:text-[#0F1E46] dark:border-slate-700 dark:text-slate-300 dark:hover:text-white"
                  >
                    {preset.subject}: {preset.chapter}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Building Quiz...</span>
                </>
              ) : (
                <>
                  <CheckSquare className="h-4 w-4" />
                  <span>Generate Practice Quiz</span>
                </>
              )}
            </button>
          </form>

          {/* Past Quiz Attempts */}
          {quizHistory.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0F172A]">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <History className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                <h2 className="font-display text-sm font-bold text-[#0F1E46] dark:text-white">
                  Recent Scores
                </h2>
              </div>
              <ul className="mt-3 max-h-56 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                {quizHistory.slice(0, 8).map((attempt) => (
                  <li
                    key={attempt.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {attempt.chapter}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {attempt.subject} · {attempt.difficulty}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-semibold text-[#0F1E46] tabular-nums dark:text-violet-300">
                      {attempt.score}/{attempt.total} ({attempt.percentage}%)
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Active Quiz Area */}
        <div className="xl:col-span-8">
          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 space-y-6 dark:border-slate-800 dark:bg-[#0F172A]">
              <div className="flex items-center gap-3 text-sm font-medium text-[#0F1E46] dark:text-violet-300">
                <Loader2 className="h-5 w-5 animate-spin text-violet-600" />
                <span>Preparing {questionCount} {difficulty.toLowerCase()} practice questions...</span>
              </div>
              <div className="space-y-4">
                <div className="h-24 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
                <div className="h-24 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
                <div className="h-24 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
              </div>
            </div>
          ) : activeQuiz ? (
            <div className="space-y-5">
              {/* Quiz Header + Score Banner */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0F172A]">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-violet-700 dark:text-violet-400">
                      {activeQuiz.subject} · {activeQuiz.chapter} · {activeQuiz.difficulty}
                    </p>
                    <h2 className="mt-1 font-display text-xl font-bold text-[#0F1E46] dark:text-white">
                      {activeQuiz.quizTitle}
                    </h2>
                  </div>

                  {!submitted ? (
                    <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums dark:text-slate-300">
                      {answeredCount} of {activeQuiz.questions.length} answered
                    </span>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleDownloadQuiz}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAnswers({});
                          setSubmitted(false);
                        }}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Retake Quiz</span>
                      </button>
                    </div>
                  )}
                </div>

                {submitted && (
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-violet-200 bg-violet-50/70 p-4 dark:border-violet-900/60 dark:bg-violet-950/30">
                    <div>
                      <p className="text-xs font-medium text-violet-700 dark:text-violet-300">
                        Quiz Result
                      </p>
                      <p className="mt-1 font-display text-2xl font-bold text-[#0F1E46] tabular-nums dark:text-white">
                        {computedScore} / {activeQuiz.questions.length} Correct ({computedPct}%)
                      </p>
                    </div>
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      {computedPct >= 80
                        ? 'Strong mastery of this chapter.'
                        : computedPct >= 60
                          ? 'Good progress. Review the explanations below to lock in key concepts.'
                          : 'Keep practicing. Read each explanation carefully and try again.'}
                    </p>
                  </div>
                )}
              </div>

              {/* Questions */}
              <div className="space-y-4">
                {activeQuiz.questions.map((q, qIdx) => {
                  const chosen = answers[q.id];
                  const isCorrect = chosen === q.correctIndex;

                  return (
                    <div
                      key={q.id}
                      className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-[#0F172A]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-display text-base font-bold leading-snug text-[#0F1E46] dark:text-white">
                          <span className="mr-2 font-mono text-sm text-violet-600 tabular-nums dark:text-violet-400">
                            Q{qIdx + 1}.
                          </span>
                          {q.question}
                        </h3>

                        {submitted && (
                          <span
                            className={`inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold ${
                              isCorrect
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-red-700 dark:text-red-400'
                            }`}
                          >
                            {isCorrect ? (
                              <>
                                <CheckCircle2 className="h-4 w-4" />
                                <span>Correct</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="h-4 w-4" />
                                <span>Incorrect</span>
                              </>
                            )}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {q.options.map((opt, optIdx) => {
                          const isSelected = chosen === optIdx;
                          const isRightOption = q.correctIndex === optIdx;

                          let styleClass =
                            'border-slate-200 bg-slate-50 text-slate-800 hover:border-violet-400 hover:bg-violet-50/40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-violet-600';

                          if (!submitted && isSelected) {
                            styleClass =
                              'border-violet-600 bg-violet-50 text-[#0F1E46] ring-1 ring-violet-600 dark:border-violet-500 dark:bg-violet-950/50 dark:text-white';
                          } else if (submitted && isRightOption) {
                            styleClass =
                              'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-100';
                          } else if (submitted && isSelected && !isRightOption) {
                            styleClass =
                              'border-red-400 bg-red-50 text-red-950 dark:border-red-700 dark:bg-red-950/40 dark:text-red-100';
                          }

                          return (
                            <button
                              key={optIdx}
                              type="button"
                              disabled={submitted}
                              onClick={() => handleSelectOption(q.id, optIdx)}
                              className={`flex min-h-[48px] items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 ${styleClass}`}
                            >
                              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-current/20 text-xs font-bold">
                                {OPTION_LETTERS[optIdx] ?? optIdx + 1}
                              </span>
                              <span className="flex-1 leading-snug">{opt}</span>
                            </button>
                          );
                        })}
                      </div>

                      {submitted && (
                        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
                          <span className="font-semibold text-[#0F1E46] dark:text-white">
                            Explanation:{' '}
                          </span>
                          {q.explanation}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {!submitted && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0F172A]">
                  <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    {answeredCount === activeQuiz.questions.length
                      ? 'All questions answered. Ready to grade.'
                      : `Answer ${activeQuiz.questions.length - answeredCount} more question(s) or submit now.`}
                  </p>
                  <button
                    type="button"
                    onClick={handleSubmitQuiz}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0F1E46] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#172C66] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 dark:bg-violet-600 dark:hover:bg-violet-500"
                  >
                    <span>Submit & Grade Quiz</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#0F172A]">
              <h2 className="font-display text-lg font-bold text-[#0F1E46] dark:text-white">
                Practice Exam Mode
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                Choose a subject, chapter, and difficulty level on the left to generate a custom multiple-choice quiz with instant scoring and answer explanations.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
