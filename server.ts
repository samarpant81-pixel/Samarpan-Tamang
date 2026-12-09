import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

const ALLOWED_SUBJECTS = new Set([
  'Mathematics',
  'Science',
  'English',
  'Social Science',
]);

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(operation: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      const message = error instanceof Error ? error.message : String(error);
      const isTransient =
        message.includes('503') ||
        message.includes('500') ||
        message.includes('UNAVAILABLE') ||
        message.includes('ETIMEDOUT') ||
        message.includes('ECONNRESET');

      if (!isTransient || attempt === maxAttempts) {
        throw error;
      }
      const delayMs = Math.min(800 * Math.pow(2, attempt - 1), 3200);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

function formatGeminiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);

  if (raw === 'MISSING_API_KEY') {
    return {
      status: 500,
      message:
        'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403')) {
    return {
      status: 403,
      message:
        'Your Gemini API key appears invalid or lacks permission. Please verify it in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'AI request rate limit reached. Please wait a few seconds and try again.',
    };
  }
  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return {
      status: 502,
      message: 'The configured AI model is currently unavailable. Please try again shortly.',
    };
  }

  return {
    status: 500,
    message: 'Unable to complete the AI request right now. Please try again.',
  };
}

function parseJsonResponse<T>(rawText: string | undefined): T {
  if (!rawText) {
    throw new Error('Empty response from Gemini API');
  }
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '');
  return JSON.parse(cleaned) as T;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/solve-homework', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        subject?: string;
        question?: string;
        imageBase64?: string;
        imageMimeType?: string;
      };

      const subject =
        body.subject && ALLOWED_SUBJECTS.has(body.subject)
          ? body.subject
          : 'Mathematics';
      const question = typeof body.question === 'string' ? body.question.trim() : '';
      const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
      const imageMimeType =
        typeof body.imageMimeType === 'string' ? body.imageMimeType.toLowerCase() : '';

      if (!question && !imageBase64) {
        res.status(400).json({
          error: 'Please enter a homework question or upload an image of your problem.',
        });
        return;
      }

      if (question.length > 4000) {
        res.status(400).json({
          error: 'Question text is too long. Please keep it under 4,000 characters.',
        });
        return;
      }

      if (imageBase64 && !ALLOWED_IMAGE_MIME_TYPES.has(imageMimeType)) {
        res.status(400).json({
          error: 'Unsupported image format. Please upload a PNG, JPG, or WebP image.',
        });
        return;
      }

      const ai = createGeminiClient();

      const parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      > = [];

      if (imageBase64) {
        const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');
        parts.push({
          inlineData: {
            mimeType: imageMimeType === 'image/jpg' ? 'image/jpeg' : imageMimeType,
            data: cleanBase64,
          },
        });
      }

      const promptText = [
        `Subject selected by student: ${subject}.`,
        question
          ? `Student question: ${question}`
          : 'The student uploaded an image of their homework problem. Read the problem carefully from the image and solve it completely.',
        'Break down the solution into clear numbered steps using simple, everyday English so a school or college student can easily follow along.',
        'Show exact working, intermediate calculations, or text evidence in each step without skipping leaps.',
      ].join('\n\n');

      parts.push({ text: promptText });

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: { parts },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
            systemInstruction:
              'You are StudyBuddy AI, a patient, encouraging tutor specializing in Mathematics, Science, English, and Social Science. Always explain solutions step by step in simple, clear English without unnecessary jargon. Avoid raw markdown asterisks inside JSON strings—write clean readable prose and standard math notation (such as x^2, sqrt(x), /, =).',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                detectedSubject: {
                  type: Type.STRING,
                  description: 'The academic subject of the problem.',
                },
                problemRestated: {
                  type: Type.STRING,
                  description: 'A clear, concise restatement of the student problem.',
                },
                keyConcept: {
                  type: Type.STRING,
                  description: 'The main rule, formula, or concept used to solve this problem.',
                },
                steps: {
                  type: Type.ARRAY,
                  description: 'Ordered step-by-step walkthrough.',
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      stepNumber: { type: Type.INTEGER },
                      title: { type: Type.STRING },
                      explanation: {
                        type: Type.STRING,
                        description: 'Plain-English explanation of what we are doing and why.',
                      },
                      workOrExample: {
                        type: Type.STRING,
                        description: 'The concrete calculation, equation, or textual evidence for this step.',
                      },
                    },
                    required: ['stepNumber', 'title', 'explanation', 'workOrExample'],
                  },
                },
                finalAnswer: {
                  type: Type.STRING,
                  description: 'The clear, direct final answer.',
                },
                simpleSummary: {
                  type: Type.STRING,
                  description: 'A 1-2 sentence takeaway in super simple English summarizing how to remember this.',
                },
              },
              required: [
                'detectedSubject',
                'problemRestated',
                'keyConcept',
                'steps',
                'finalAnswer',
                'simpleSummary',
              ],
            },
          },
        })
      );

      const parsed = parseJsonResponse<Record<string, unknown>>(response.text);
      res.json(parsed);
    } catch (error) {
      console.error('Homework solver error:', error);
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/generate-notes', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        classLevel?: string;
        subject?: string;
        chapter?: string;
        focusArea?: string;
      };

      const classLevel = typeof body.classLevel === 'string' ? body.classLevel.trim() : '';
      const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
      const chapter = typeof body.chapter === 'string' ? body.chapter.trim() : '';
      const focusArea = typeof body.focusArea === 'string' ? body.focusArea.trim() : '';

      if (!classLevel || !subject || !chapter) {
        res.status(400).json({
          error: 'Please enter your class/grade, subject, and chapter name.',
        });
        return;
      }

      if (classLevel.length > 80 || subject.length > 80 || chapter.length > 180) {
        res.status(400).json({
          error: 'One or more inputs exceed the allowed length.',
        });
        return;
      }

      const ai = createGeminiClient();

      const promptText = [
        `Create comprehensive, exam-ready study notes for:`,
        `Class / Level: ${classLevel}`,
        `Subject: ${subject}`,
        `Chapter / Topic: ${chapter}`,
        focusArea ? `Specific student focus: ${focusArea}` : '',
        'Include: (1) a clear chapter summary tailored to this grade level, (2) 4 to 6 important definitions with simple examples, (3) 3 to 5 organized topic sections with clear headings and concise bullet points, and (4) 4 to 6 quick revision tips for exams.',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: promptText,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            systemInstruction:
              'You are StudyBuddy AI, an expert academic curriculum writer. Write structured, easy-to-revise study notes tailored accurately to the student class level. Use plain, clear English without markdown asterisks inside JSON strings.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                classLevel: { type: Type.STRING },
                subject: { type: Type.STRING },
                chapter: { type: Type.STRING },
                chapterSummary: {
                  type: Type.STRING,
                  description: 'A clear 2-3 sentence overview summarizing the chapter.',
                },
                importantDefinitions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      term: { type: Type.STRING },
                      definition: { type: Type.STRING },
                      example: { type: Type.STRING },
                    },
                    required: ['term', 'definition', 'example'],
                  },
                },
                structuredNotes: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      heading: { type: Type.STRING },
                      summary: { type: Type.STRING },
                      bulletPoints: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                    },
                    required: ['heading', 'summary', 'bulletPoints'],
                  },
                },
                quickRevisionPoints: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: [
                'title',
                'classLevel',
                'subject',
                'chapter',
                'chapterSummary',
                'importantDefinitions',
                'structuredNotes',
                'quickRevisionPoints',
              ],
            },
          },
        })
      );

      const parsed = parseJsonResponse<Record<string, unknown>>(response.text);
      res.json(parsed);
    } catch (error) {
      console.error('Notes generator error:', error);
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/generate-quiz', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        subject?: string;
        chapter?: string;
        difficulty?: string;
        questionCount?: number;
      };

      const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
      const chapter = typeof body.chapter === 'string' ? body.chapter.trim() : '';
      const difficulty =
        body.difficulty === 'Easy' || body.difficulty === 'Medium' || body.difficulty === 'Hard'
          ? body.difficulty
          : 'Medium';
      const rawCount = Number(body.questionCount) || 5;
      const questionCount = Math.min(Math.max(rawCount, 3), 10);

      if (!subject || !chapter) {
        res.status(400).json({
          error: 'Please select a subject and enter a chapter or topic.',
        });
        return;
      }

      const ai = createGeminiClient();

      const promptText = [
        `Generate a ${difficulty} difficulty multiple-choice practice quiz with exactly ${questionCount} questions.`,
        `Subject: ${subject}`,
        `Chapter / Topic: ${chapter}`,
        'Each question must have exactly 4 distinct answer choices (options array length 4), a 0-based correctIndex (0, 1, 2, or 3), and a clear, helpful explanation of why the correct option is right and why common distractors are wrong.',
        'Vary the position of correctIndex across questions so answers are not predictable.',
      ].join('\n');

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: promptText,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            systemInstruction:
              'You are StudyBuddy AI, an academic assessment specialist. Create accurate, unambiguous multiple-choice questions calibrated to the requested difficulty level. Never use markdown asterisks inside JSON strings.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                quizTitle: { type: Type.STRING },
                subject: { type: Type.STRING },
                chapter: { type: Type.STRING },
                difficulty: { type: Type.STRING },
                questions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.INTEGER },
                      question: { type: Type.STRING },
                      options: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      correctIndex: {
                        type: Type.INTEGER,
                        description: 'Zero-based index (0 to 3) of the correct option.',
                      },
                      explanation: { type: Type.STRING },
                    },
                    required: ['id', 'question', 'options', 'correctIndex', 'explanation'],
                  },
                },
              },
              required: ['quizTitle', 'subject', 'chapter', 'difficulty', 'questions'],
            },
          },
        })
      );

      const parsed = parseJsonResponse<Record<string, unknown>>(response.text);
      res.json(parsed);
    } catch (error) {
      console.error('Quiz generator error:', error);
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: { server: httpServer },
        hmr: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`STUDYBUDDY AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
