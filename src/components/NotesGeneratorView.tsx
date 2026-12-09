import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  Copy,
  Download,
  History,
  Loader2,
  Printer,
} from 'lucide-react';
import type { StudyNotes } from '../types';
import { downloadTextFile } from '../utils/storage';

interface NotesGeneratorViewProps {
  notes: StudyNotes[];
  selectedNoteId: string | null;
  onSelectNoteId: (id: string | null) => void;
  onNoteCreated: (note: StudyNotes) => void;
}

const PRESETS = [
  {
    classLevel: 'Grade 10',
    subject: 'Science',
    chapter: 'Chemical Reactions and Equations',
    focusArea: 'Types of reactions and balancing equations',
  },
  {
    classLevel: 'Grade 11',
    subject: 'Mathematics',
    chapter: 'Quadratic Equations & Complex Roots',
    focusArea: 'Discriminant rules and factoring shortcuts',
  },
  {
    classLevel: 'Grade 9',
    subject: 'Social Science',
    chapter: 'The French Revolution',
    focusArea: 'Key timelines, causes, and outcomes',
  },
];

const QUICK_CLASSES = ['Grade 8', 'Grade 10', 'Class 12', 'Undergraduate'];

export const NotesGeneratorView: React.FC<NotesGeneratorViewProps> = ({
  notes,
  selectedNoteId,
  onSelectNoteId,
  onNoteCreated,
}) => {
  const [classLevel, setClassLevel] = useState('Grade 10');
  const [subject, setSubject] = useState('Science');
  const [chapter, setChapter] = useState('');
  const [focusArea, setFocusArea] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const activeNote =
    notes.find((n) => n.id === selectedNoteId) ?? notes[0] ?? null;

  useEffect(() => {
    if (copied) {
      const timer = setTimeout(() => setCopied(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [copied]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!classLevel.trim() || !subject.trim() || !chapter.trim()) {
      setError('Please enter your class, subject, and chapter name.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/generate-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classLevel: classLevel.trim(),
          subject: subject.trim(),
          chapter: chapter.trim(),
          focusArea: focusArea.trim(),
        }),
      });

      const payload = (await response.json()) as Partial<StudyNotes> & {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload.error || 'Failed to generate study notes.');
      }

      const newNote: StudyNotes = {
        id: `note_${Date.now()}`,
        createdAt: new Date().toISOString(),
        title: payload.title || chapter.trim(),
        classLevel: payload.classLevel || classLevel.trim(),
        subject: payload.subject || subject.trim(),
        chapter: payload.chapter || chapter.trim(),
        chapterSummary: payload.chapterSummary || '',
        importantDefinitions: Array.isArray(payload.importantDefinitions)
          ? payload.importantDefinitions
          : [],
        structuredNotes: Array.isArray(payload.structuredNotes)
          ? payload.structuredNotes
          : [],
        quickRevisionPoints: Array.isArray(payload.quickRevisionPoints)
          ? payload.quickRevisionPoints
          : [],
      };

      onNoteCreated(newNote);
      onSelectNoteId(newNote.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred while generating notes.'
      );
    } finally {
      setLoading(false);
    }
  };

  const formatNotesText = (note: StudyNotes): string => {
    const lines: string[] = [
      `${note.title}`,
      `${note.classLevel} · ${note.subject} · ${note.chapter}`,
      '',
      'CHAPTER SUMMARY',
      note.chapterSummary,
      '',
      'IMPORTANT DEFINITIONS',
      ...note.importantDefinitions.map(
        (d) => `- ${d.term}: ${d.definition} (Example: ${d.example})`
      ),
      '',
      'STRUCTURED REVISION NOTES',
      ...note.structuredNotes.flatMap((sec) => [
        `\n${sec.heading}`,
        sec.summary,
        ...sec.bulletPoints.map((b) => `  • ${b}`),
      ]),
      '',
      'QUICK REVISION TIPS',
      ...note.quickRevisionPoints.map((tip) => `- ${tip}`),
    ];
    return lines.join('\n');
  };

  const handleCopyNotes = async () => {
    if (!activeNote) return;
    try {
      await navigator.clipboard.writeText(formatNotesText(activeNote));
      setCopied(true);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownloadNotes = () => {
    if (!activeNote) return;
    downloadTextFile(
      `notes-${activeNote.subject}-${activeNote.chapter}`,
      formatNotesText(activeNote)
    );
  };

  return (
    <div className="space-y-6">
      <div className="no-print">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F1E46] sm:text-3xl dark:text-white">
          AI Notes Generator
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Generate structured chapter summaries, important definitions, and exam-ready revision sheets.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Form Column */}
        <div className="no-print space-y-6 xl:col-span-4">
          <form
            onSubmit={handleGenerate}
            className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 dark:border-slate-800 dark:bg-[#0F172A]"
          >
            <div>
              <label
                htmlFor="notes-class"
                className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                Class / Grade Level
              </label>
              <input
                id="notes-class"
                type="text"
                value={classLevel}
                onChange={(e) => setClassLevel(e.target.value)}
                placeholder="e.g., Grade 10, Class 12, Year 1"
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_CLASSES.map((cls) => (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => setClassLevel(cls)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      classLevel === cls
                        ? 'bg-[#0F1E46] text-white dark:bg-violet-600'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {cls}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="notes-subject"
                className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                Subject
              </label>
              <input
                id="notes-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Mathematics, Science, History"
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="notes-chapter"
                className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                Chapter or Topic
              </label>
              <input
                id="notes-chapter"
                type="text"
                value={chapter}
                onChange={(e) => setChapter(e.target.value)}
                placeholder="e.g., Light — Reflection and Refraction"
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="notes-focus"
                className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                Focus Area (Optional)
              </label>
              <input
                id="notes-focus"
                type="text"
                value={focusArea}
                onChange={(e) => setFocusArea(e.target.value)}
                placeholder="e.g., Formulas, exam definitions, key dates"
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            {/* Quick Example Fillers */}
            <div className="space-y-1.5 pt-1">
              <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                Sample chapters:
              </span>
              <div className="flex flex-wrap gap-2">
                {PRESETS.map((preset) => (
                  <button
                    key={preset.chapter}
                    type="button"
                    onClick={() => {
                      setClassLevel(preset.classLevel);
                      setSubject(preset.subject);
                      setChapter(preset.chapter);
                      setFocusArea(preset.focusArea);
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
                  <span>Generating Notes...</span>
                </>
              ) : (
                <>
                  <BookOpen className="h-4 w-4" />
                  <span>Generate Study Notes</span>
                </>
              )}
            </button>
          </form>

          {/* Saved Notes History */}
          {notes.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0F172A]">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <History className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                <h2 className="font-display text-sm font-bold text-[#0F1E46] dark:text-white">
                  Saved Notes Library
                </h2>
              </div>
              <ul className="mt-3 max-h-60 space-y-1.5 overflow-y-auto">
                {notes.map((item) => {
                  const isSelected = activeNote?.id === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onSelectNoteId(item.id)}
                        className={`w-full rounded-xl px-3 py-2.5 text-left transition-colors ${
                          isSelected
                            ? 'bg-violet-50 text-[#0F1E46] dark:bg-violet-950/50 dark:text-white'
                            : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <p className="truncate text-xs font-semibold">{item.title}</p>
                        <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
                          {item.classLevel} · {item.subject}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {/* Notes Preview Column */}
        <div className="xl:col-span-8">
          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 space-y-6 dark:border-slate-800 dark:bg-[#0F172A]">
              <div className="flex items-center gap-3 text-sm font-medium text-[#0F1E46] dark:text-violet-300">
                <Loader2 className="h-5 w-5 animate-spin text-violet-600" />
                <span>Organizing chapter summary, definitions, and bullet notes...</span>
              </div>
              <div className="space-y-4">
                <div className="h-6 w-1/2 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
                <div className="h-24 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="h-28 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
                  <div className="h-28 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
                </div>
                <div className="h-36 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
              </div>
            </div>
          ) : activeNote ? (
            <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-8 dark:border-slate-800 dark:bg-[#0F172A]">
              {/* Notes Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5 dark:border-slate-800">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <p className="text-xs font-medium text-violet-700 dark:text-violet-400">
                    {activeNote.classLevel} · {activeNote.subject} · {activeNote.chapter}
                  </p>
                  <h2 className="font-display text-xl font-bold text-[#0F1E46] sm:text-2xl dark:text-white">
                    {activeNote.title}
                  </h2>
                </div>

                <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyNotes}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadNotes}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Print / PDF</span>
                  </button>
                </div>
              </div>

              {/* Chapter Summary */}
              <section className="space-y-2">
                <h3 className="font-display text-base font-bold text-[#0F1E46] dark:text-white">
                  Chapter Summary
                </h3>
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {activeNote.chapterSummary}
                </p>
              </section>

              {/* Important Definitions */}
              {activeNote.importantDefinitions.length > 0 && (
                <section className="space-y-3">
                  <h3 className="font-display text-base font-bold text-[#0F1E46] dark:text-white">
                    Important Definitions
                  </h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {activeNote.importantDefinitions.map((def, idx) => (
                      <div
                        key={`${def.term}-${idx}`}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60"
                      >
                        <h4 className="font-display text-sm font-bold text-violet-700 dark:text-violet-300">
                          {def.term}
                        </h4>
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                          {def.definition}
                        </p>
                        {def.example && (
                          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                            <span className="font-semibold text-slate-700 dark:text-slate-300">
                              Example:{' '}
                            </span>
                            {def.example}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Organized Sections */}
              {activeNote.structuredNotes.length > 0 && (
                <section className="space-y-5">
                  <h3 className="font-display text-base font-bold text-[#0F1E46] dark:text-white">
                    Detailed Study Notes
                  </h3>
                  <div className="space-y-5">
                    {activeNote.structuredNotes.map((section, idx) => (
                      <div
                        key={`${section.heading}-${idx}`}
                        className="rounded-xl border border-slate-200 p-5 dark:border-slate-800"
                      >
                        <h4 className="font-display text-base font-bold text-[#0F1E46] dark:text-white">
                          {idx + 1}. {section.heading}
                        </h4>
                        {section.summary && (
                          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                            {section.summary}
                          </p>
                        )}
                        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                          {section.bulletPoints.map((bullet, bIdx) => (
                            <li key={bIdx}>{bullet}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Quick Revision Tips */}
              {activeNote.quickRevisionPoints.length > 0 && (
                <section className="rounded-xl border border-violet-200 bg-violet-50/60 p-5 dark:border-violet-900/60 dark:bg-violet-950/30">
                  <h3 className="font-display text-sm font-bold text-[#0F1E46] dark:text-white">
                    Quick Revision Checklist
                  </h3>
                  <ul className="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-200">
                    {activeNote.quickRevisionPoints.map((point, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </article>
          ) : (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#0F172A]">
              <h2 className="font-display text-lg font-bold text-[#0F1E46] dark:text-white">
                Generate Your Chapter Notes
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                Enter your class, subject, and chapter on the left to build organized study notes with definitions, structured headings, and quick exam revision bullets.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
