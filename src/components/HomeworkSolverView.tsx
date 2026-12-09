import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  History,
  ImagePlus,
  Loader2,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import type { HomeworkSolution, SubjectName } from '../types';
import { downloadTextFile } from '../utils/storage';

interface HomeworkSolverViewProps {
  solutions: HomeworkSolution[];
  selectedSolutionId: string | null;
  onSelectSolutionId: (id: string | null) => void;
  onSolutionCreated: (solution: HomeworkSolution) => void;
}

const SUBJECTS: SubjectName[] = [
  'Mathematics',
  'Science',
  'English',
  'Social Science',
];

const SAMPLE_PROMPTS: Record<SubjectName, string> = {
  Mathematics: 'Solve the quadratic equation 2x^2 - 7x + 3 = 0 and check both roots.',
  Science:
    'Explain why ice floats on liquid water and how hydrogen bonding causes this property.',
  English:
    'Analyze the difference between a metaphor and a simile using two clear examples from literature.',
  'Social Science':
    'Explain the main economic and social causes of the Industrial Revolution in 18th-century Britain.',
};

async function readAndOptimizeImage(
  file: File
): Promise<{ base64: string; mimeType: string; previewUrl: string }> {
  const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
  if (!allowed.includes(file.type.toLowerCase())) {
    throw new Error('Please upload a PNG, JPG, or WebP image file.');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Image is too large. Please choose an image under 12 MB.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxDim = 1600;
        let { width, height } = img;
        if (width <= maxDim && height <= maxDim && file.size <= 2 * 1024 * 1024) {
          const base64 = dataUrl.split(',')[1] ?? '';
          resolve({
            base64,
            mimeType: file.type === 'image/jpg' ? 'image/jpeg' : file.type,
            previewUrl: dataUrl,
          });
          return;
        }
        const scale = Math.min(maxDim / width, maxDim / height, 1);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          const base64 = dataUrl.split(',')[1] ?? '';
          resolve({ base64, mimeType: file.type, previewUrl: dataUrl });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const optimizedUrl = canvas.toDataURL(outMime, 0.88);
        resolve({
          base64: optimizedUrl.split(',')[1] ?? '',
          mimeType: outMime,
          previewUrl: optimizedUrl,
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const HomeworkSolverView: React.FC<HomeworkSolverViewProps> = ({
  solutions,
  selectedSolutionId,
  onSelectSolutionId,
  onSolutionCreated,
}) => {
  const [subject, setSubject] = useState<SubjectName>('Mathematics');
  const [question, setQuestion] = useState('');
  const [imageData, setImageData] = useState<{
    base64: string;
    mimeType: string;
    previewUrl: string;
    fileName: string;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeSolution =
    solutions.find((s) => s.id === selectedSolutionId) ?? solutions[0] ?? null;

  useEffect(() => {
    if (copied) {
      const timer = setTimeout(() => setCopied(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [copied]);

  const handleFileSelected = async (file: File | null) => {
    if (!file) return;
    setError(null);
    try {
      const result = await readAndOptimizeImage(file);
      setImageData({ ...result, fileName: file.name });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process image.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!question.trim() && !imageData) {
      setError('Please type your question or upload an image of your problem.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/solve-homework', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          question: question.trim(),
          imageBase64: imageData?.base64,
          imageMimeType: imageData?.mimeType,
        }),
      });

      const payload = (await response.json()) as Partial<HomeworkSolution> & {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload.error || 'Failed to solve homework question.');
      }

      const newSolution: HomeworkSolution = {
        id: `hw_${Date.now()}`,
        createdAt: new Date().toISOString(),
        subject,
        questionInput: question.trim() || `Image upload (${imageData?.fileName ?? 'problem'})`,
        hasImage: Boolean(imageData),
        detectedSubject: payload.detectedSubject || subject,
        problemRestated: payload.problemRestated || question.trim(),
        keyConcept: payload.keyConcept || '',
        steps: Array.isArray(payload.steps) ? payload.steps : [],
        finalAnswer: payload.finalAnswer || '',
        simpleSummary: payload.simpleSummary || '',
      };

      onSolutionCreated(newSolution);
      onSelectSolutionId(newSolution.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred while solving your question.'
      );
    } finally {
      setLoading(false);
    }
  };

  const formatSolutionText = (sol: HomeworkSolution): string =>
    [
      `STUDYBUDDY AI — HOMEWORK SOLUTION`,
      `Subject: ${sol.detectedSubject}`,
      `Problem: ${sol.problemRestated}`,
      `Key Concept: ${sol.keyConcept}`,
      '',
      ...sol.steps.map(
        (step) =>
          `Step ${step.stepNumber}: ${step.title}\n${step.explanation}\nWork: ${step.workOrExample}`
      ),
      '',
      `Final Answer: ${sol.finalAnswer}`,
      `In Simple Words: ${sol.simpleSummary}`,
    ].join('\n');

  const handleCopySolution = async () => {
    if (!activeSolution) return;
    try {
      await navigator.clipboard.writeText(formatSolutionText(activeSolution));
      setCopied(true);
    } catch {
      // Ignore clipboard permission restrictions
    }
  };

  const handleDownloadSolution = () => {
    if (!activeSolution) return;
    downloadTextFile(
      `homework-${activeSolution.subject}-${activeSolution.keyConcept}`,
      formatSolutionText(activeSolution)
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F1E46] sm:text-3xl dark:text-white">
            AI Homework Solver
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Enter a question or upload a photo to get a clear, step-by-step explanation in simple English.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Input Form */}
        <div className="xl:col-span-5 space-y-6">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 dark:border-slate-800 dark:bg-[#0F172A]"
          >
            {/* Subject Selector */}
            <div>
              <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
                Subject
              </label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {SUBJECTS.map((subj) => {
                  const active = subject === subj;
                  return (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => setSubject(subj)}
                      className={`min-h-[42px] rounded-xl px-3 py-2 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 whitespace-nowrap ${
                        active
                          ? 'bg-[#0F1E46] text-white dark:bg-violet-600'
                          : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      {subj}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Text Input */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="homework-question"
                  className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
                >
                  Your Question
                </label>
                <button
                  type="button"
                  onClick={() => setQuestion(SAMPLE_PROMPTS[subject])}
                  className="text-xs font-medium text-violet-700 hover:underline dark:text-violet-400"
                >
                  Use sample question
                </button>
              </div>
              <textarea
                id="homework-question"
                rows={4}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={`Type or paste your ${subject} problem here...`}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
              />
            </div>

            {/* Image Upload */}
            <div>
              <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
                Upload Problem Photo (Optional)
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => handleFileSelected(e.target.files?.[0] ?? null)}
              />

              {imageData ? (
                <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={imageData.previewUrl}
                      alt="Uploaded homework preview"
                      className="h-14 w-14 shrink-0 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                        {imageData.fileName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Ready to analyze
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setImageData(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    aria-label="Remove uploaded image"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    handleFileSelected(e.dataTransfer.files?.[0] ?? null);
                  }}
                  className={`mt-2 flex flex-col items-center justify-center rounded-xl border border-dashed px-4 py-6 text-center transition-colors ${
                    isDragging
                      ? 'border-violet-600 bg-violet-50/70 dark:bg-violet-950/30'
                      : 'border-slate-300 bg-slate-50 hover:border-violet-400 dark:border-slate-700 dark:bg-slate-900/60'
                  }`}
                >
                  <ImagePlus className="h-6 w-6 text-violet-600 dark:text-violet-400" />
                  <p className="mt-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                    Drag and drop an image, or{' '}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="font-semibold text-violet-700 underline underline-offset-2 hover:text-violet-600 dark:text-violet-400"
                    >
                      browse files
                    </button>
                  </p>
                  <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                    PNG, JPG, or WebP up to 12 MB
                  </p>
                </div>
              )}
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

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={loading}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Solving Step by Step...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    <span>Solve Question</span>
                  </>
                )}
              </button>
              {(question || imageData) && !loading && (
                <button
                  type="button"
                  onClick={() => {
                    setQuestion('');
                    setImageData(null);
                    setError(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  aria-label="Clear form"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 px-3.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </form>

          {/* Saved History List */}
          {solutions.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0F172A]">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <History className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                <h2 className="font-display text-sm font-bold text-[#0F1E46] dark:text-white">
                  Solved History
                </h2>
              </div>
              <ul className="mt-3 max-h-60 space-y-1.5 overflow-y-auto">
                {solutions.map((item) => {
                  const isSelected = activeSolution?.id === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onSelectSolutionId(item.id)}
                        className={`w-full rounded-xl px-3 py-2.5 text-left transition-colors ${
                          isSelected
                            ? 'bg-violet-50 text-[#0F1E46] dark:bg-violet-950/50 dark:text-white'
                            : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <p className="truncate text-xs font-semibold">
                          {item.problemRestated || item.questionInput}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
                          {item.subject} · {item.steps.length} steps
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {/* Right: Step-by-Step Solution Output */}
        <div className="xl:col-span-7">
          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 space-y-6 dark:border-slate-800 dark:bg-[#0F172A]">
              <div className="flex items-center gap-3 text-sm font-medium text-[#0F1E46] dark:text-violet-300">
                <Loader2 className="h-5 w-5 animate-spin text-violet-600" />
                <span>Breaking down your problem into simple steps...</span>
              </div>
              <div className="space-y-4">
                <div className="h-5 w-2/3 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
                <div className="h-20 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
                <div className="h-24 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
                <div className="h-24 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
              </div>
            </div>
          ) : activeSolution ? (
            <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 dark:border-slate-800 dark:bg-[#0F172A]">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5 dark:border-slate-800">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <p className="text-xs font-medium text-violet-700 dark:text-violet-400">
                    {activeSolution.detectedSubject} · Key Concept: {activeSolution.keyConcept}
                  </p>
                  <h2 className="font-display text-lg font-bold leading-snug text-[#0F1E46] sm:text-xl dark:text-white">
                    {activeSolution.problemRestated}
                  </h2>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopySolution}
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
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
                    onClick={handleDownloadSolution}
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download</span>
                  </button>
                </div>
              </div>

              {/* Steps */}
              <div className="space-y-4">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  Step-by-Step Solution
                </h3>
                <ol className="space-y-4">
                  {activeSolution.steps.map((step) => (
                    <li
                      key={step.stepNumber}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900/60"
                    >
                      <div className="flex items-baseline gap-3">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0F1E46] text-xs font-bold text-white tabular-nums dark:bg-violet-600">
                          {step.stepNumber}
                        </span>
                        <h4 className="font-display text-sm font-bold text-[#0F1E46] dark:text-white">
                          {step.title}
                        </h4>
                      </div>
                      <p className="mt-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                        {step.explanation}
                      </p>
                      {step.workOrExample && (
                        <div className="mt-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-xs leading-relaxed text-[#0F1E46] dark:border-slate-700 dark:bg-slate-950 dark:text-violet-200">
                          {step.workOrExample}
                        </div>
                      )}
                    </li>
                  ))}
                </ol>
              </div>

              {/* Final Answer */}
              <div className="rounded-xl border border-violet-200 bg-violet-50/60 p-5 dark:border-violet-900/60 dark:bg-violet-950/30">
                <p className="text-xs font-semibold text-violet-700 dark:text-violet-300">
                  Final Answer
                </p>
                <p className="mt-1.5 font-display text-base font-bold text-[#0F1E46] sm:text-lg dark:text-white">
                  {activeSolution.finalAnswer}
                </p>
                {activeSolution.simpleSummary && (
                  <p className="mt-3 border-t border-violet-200/70 pt-3 text-sm leading-relaxed text-slate-700 dark:border-violet-800/50 dark:text-slate-300">
                    <span className="font-semibold text-[#0F1E46] dark:text-white">
                      In simple words:{' '}
                    </span>
                    {activeSolution.simpleSummary}
                  </p>
                )}
              </div>
            </article>
          ) : (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#0F172A]">
              <h2 className="font-display text-lg font-bold text-[#0F1E46] dark:text-white">
                Ready for Your Question
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                Select a subject on the left, enter your question or upload a photo of a problem, and StudyBuddy AI will walk you through every step in plain English.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
