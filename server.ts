import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_PDF_BYTES = 15 * 1024 * 1024;
const ALLOWED_COUNTS = new Set([5, 8, 10, 15]);
const ALLOWED_DIFFICULTIES = new Set(['foundational', 'intermediate', 'mastery']);
const ALLOWED_FORMATS = new Set(['multiple_choice', 'true_false', 'short_answer', 'mixed']);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Audio transcription requires v1beta (SDK 3.0+ defaults to v1).
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const MAX_AUDIO_BYTES = 8 * 1024 * 1024;
const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
  'audio/wav',
  'audio/x-wav',
  'audio/mpeg',
  'audio/mp3',
  'audio/aac',
  'audio/x-m4a',
  'audio/m4a',
  'audio/flac',
]);

function extractApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('api key')) {
    return {
      status: 403,
      message: 'API key is missing or invalid. Please check your key in the Settings > Secrets panel.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'The quiz generator hit a temporary rate limit. Please wait a moment and try again.',
    };
  }
  if (lower.includes('too large') || lower.includes('payload') || lower.includes('token')) {
    return {
      status: 400,
      message: 'This PDF is too large or dense to process in one pass. Try uploading a single chapter.',
    };
  }
  return {
    status: 502,
    message: raw.length > 0 && raw.length < 240 ? raw : 'Failed to reach the quiz generator. Please try again.',
  };
}

function parseJsonResponse<T>(rawText: string | undefined): T {
  const cleaned = (rawText ?? '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  if (!cleaned) {
    throw new Error('The model returned an empty response. Please try again.');
  }
  return JSON.parse(cleaned) as T;
}

function isLikelyPdfBase64(base64: string): boolean {
  try {
    const headerBuf = Buffer.from(base64.slice(0, 32), 'base64');
    return headerBuf.subarray(0, 5).toString('latin1') === '%PDF-';
  } catch {
    return false;
  }
}

interface GeneratedQuestionRaw {
  type: 'multiple_choice' | 'true_false' | 'short_answer';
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

interface GeneratedQuizRaw {
  title: string;
  summary: string;
  questions: GeneratedQuestionRaw[];
}

function normalizeQuestion(q: GeneratedQuestionRaw, idx: number) {
  const base = {
    id: `gen-q-${Date.now()}-${idx}`,
    prompt: String(q.prompt ?? '').trim(),
    explanation: String(q.explanation ?? '').trim(),
    sourceExcerpt: String(q.sourceExcerpt ?? '').trim(),
    pageRef: q.pageRef ? String(q.pageRef).trim() : undefined,
    topic: String(q.topic ?? 'Core Concept').trim() || 'Core Concept',
  };

  if (q.type === 'true_false') {
    return {
      ...base,
      type: 'true_false' as const,
      correctBoolean: Boolean(q.correctBoolean),
    };
  }

  if (q.type === 'short_answer') {
    return {
      ...base,
      type: 'short_answer' as const,
      referenceAnswer: String(q.referenceAnswer ?? q.explanation ?? '').trim(),
      keyPoints: Array.isArray(q.keyPoints)
        ? q.keyPoints.map((k) => String(k).trim()).filter(Boolean).slice(0, 5)
        : [],
    };
  }

  const options = Array.isArray(q.options)
    ? q.options.map((opt) => String(opt).trim()).filter(Boolean).slice(0, 4)
    : [];
  const rawIdx = typeof q.correctAnswerIndex === 'number' ? Math.floor(q.correctAnswerIndex) : 0;
  const correctAnswerIndex = Math.max(0, Math.min(rawIdx, Math.max(0, options.length - 1)));

  return {
    ...base,
    type: 'multiple_choice' as const,
    options: options.length >= 2 ? options : ['Option A', 'Option B', 'Option C', 'Option D'],
    correctAnswerIndex,
  };
}

function buildDifficultyGuidance(difficulty: string): string {
  if (difficulty === 'foundational') {
    return 'Focus on clear core definitions, main claims, and direct comprehension from the chapter. Avoid obscure footnotes.';
  }
  if (difficulty === 'mastery') {
    return 'Focus on deep synthesis, cause-and-effect reasoning, subtle distinctions, edge cases, and applying the chapter concepts to realistic scenarios.';
  }
  return 'Balance core comprehension with conceptual reasoning, mechanisms, and comparisons between key ideas in the chapter.';
}

function buildFormatGuidance(format: string, count: number): string {
  if (format === 'multiple_choice') {
    return `Generate exactly ${count} questions, ALL with type "multiple_choice" and 4 plausible, distinct options (no "all of the above" or throwaway distractors). Vary which index (0-3) is correct.`;
  }
  if (format === 'true_false') {
    return `Generate exactly ${count} questions, ALL with type "true_false". Make roughly half true and half false. False statements should test real misconceptions from the text rather than trivial word swaps.`;
  }
  if (format === 'short_answer') {
    return `Generate exactly ${count} questions, ALL with type "short_answer". Each must include a concise referenceAnswer and 2 to 4 crisp keyPoints required for full credit.`;
  }
  const mcCount = Math.max(1, Math.round(count * 0.55));
  const tfCount = Math.max(1, Math.round(count * 0.25));
  const saCount = Math.max(1, count - mcCount - tfCount);
  return `Generate exactly ${count} mixed questions: about ${mcCount} "multiple_choice" (4 distinct options, varied correctAnswerIndex), ${tfCount} "true_false", and ${saCount} "short_answer" (with referenceAnswer and 2-4 keyPoints).`;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/generate-quiz', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(403).json({
        error: 'GEMINI_API_KEY is not configured. Please add it in the Settings > Secrets panel.',
      });
      return;
    }

    const body = req.body ?? {};
    const titleInput = typeof body.title === 'string' ? body.title.trim().slice(0, 140) : '';
    const pdfBase64Raw = typeof body.pdfBase64 === 'string' ? body.pdfBase64.trim() : '';
    const textContent = typeof body.textContent === 'string' ? body.textContent.trim() : '';
    const questionCount = ALLOWED_COUNTS.has(Number(body.questionCount)) ? Number(body.questionCount) : 8;
    const difficulty = ALLOWED_DIFFICULTIES.has(String(body.difficulty)) ? String(body.difficulty) : 'intermediate';
    const format = ALLOWED_FORMATS.has(String(body.format)) ? String(body.format) : 'mixed';
    const sourceFileName =
      typeof body.sourceFileName === 'string' ? body.sourceFileName.trim().slice(0, 180) : undefined;
    const language = body.language === 'ar' ? 'ar' : 'en';
    const langInstruction =
      language === 'ar'
        ? 'Write ALL quiz titles, summaries, questions, multiple-choice options, referenceAnswers, keyPoints, topics, and explanations in clear, natural Arabic. Keep sourceExcerpt as a short quote in the original language of the document.'
        : 'Write ALL quiz fields in clear, natural English.';

    if (!pdfBase64Raw && !textContent) {
      res.status(400).json({ error: 'Please upload a PDF file or paste chapter text.' });
      return;
    }

    let inputBlocks: Array<
      | { type: 'document'; mime_type: string; data: string }
      | { type: 'text'; text: string }
    >;

    if (pdfBase64Raw) {
      const cleanedBase64 = pdfBase64Raw.replace(/^data:application\/pdf;base64,/i, '').replace(/\s+/g, '');
      const estimatedBytes = Math.floor((cleanedBase64.length * 3) / 4);
      if (estimatedBytes <= 0 || estimatedBytes > MAX_PDF_BYTES) {
        res.status(400).json({ error: 'PDF must be non-empty and under 15 MB.' });
        return;
      }
      if (!isLikelyPdfBase64(cleanedBase64)) {
        res.status(400).json({ error: 'The uploaded file does not appear to be a valid PDF document.' });
        return;
      }
      inputBlocks = [
        {
          type: 'document',
          mime_type: 'application/pdf',
          data: cleanedBase64,
        },
        {
          type: 'text',
          text: [
            `Create a rigorous study quiz grounded strictly in this uploaded chapter PDF.`,
            titleInput ? `Chapter title hint: "${titleInput}".` : 'Infer a concise, natural chapter title from the document.',
            buildFormatGuidance(format, questionCount),
            buildDifficultyGuidance(difficulty),
            'Every question must include a short verbatim sourceExcerpt (1-2 sentences) from the chapter that proves the answer, a pageRef such as "Page 3" (best effort from the PDF pages), a concise topic label (2-4 words), and a clear explanation.',
          ].join('\n\n'),
        },
      ];
    } else {
      if (textContent.length < 120) {
        res.status(400).json({ error: 'Please paste at least 120 characters of chapter text.' });
        return;
      }
      const truncatedText = textContent.slice(0, 120_000);
      inputBlocks = [
        {
          type: 'text',
          text: [
            `Create a rigorous study quiz grounded strictly in the following chapter text.`,
            titleInput ? `Chapter title hint: "${titleInput}".` : 'Infer a concise, natural chapter title from the text.',
            buildFormatGuidance(format, questionCount),
            buildDifficultyGuidance(difficulty),
            'Every question must include a short verbatim sourceExcerpt (1-2 sentences) from the text that proves the answer, a concise topic label (2-4 words), and a clear explanation.',
            '--- CHAPTER TEXT ---',
            truncatedText,
          ].join('\n\n'),
        },
      ];
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          `You are an expert academic tutor designing active-recall chapter quizzes. Rely strictly on facts, definitions, and arguments present in the supplied chapter document or text. Do not invent outside facts. Ensure multiple-choice distractors are plausible and clearly wrong based on the chapter. Spread questions across the entire chapter from beginning to end. ${langInstruction}`,
        input: inputBlocks,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string', description: 'Concise chapter title.' },
              summary: {
                type: 'string',
                description: 'One or two sentence overview of what this chapter covers.',
              },
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    type: {
                      type: 'string',
                      enum: ['multiple_choice', 'true_false', 'short_answer'],
                    },
                    prompt: { type: 'string' },
                    options: {
                      type: 'array',
                      items: { type: 'string' },
                      description: 'Exactly 4 distinct options for multiple_choice.',
                    },
                    correctAnswerIndex: {
                      type: 'integer',
                      description: '0-based index of the correct option for multiple_choice.',
                    },
                    correctBoolean: {
                      type: 'boolean',
                      description: 'Correct boolean for true_false.',
                    },
                    referenceAnswer: {
                      type: 'string',
                      description: 'Concise model answer for short_answer.',
                    },
                    keyPoints: {
                      type: 'array',
                      items: { type: 'string' },
                      description: '2 to 4 key points for grading short_answer.',
                    },
                    explanation: {
                      type: 'string',
                      description: 'Clear 1-3 sentence explanation of why the answer is right.',
                    },
                    sourceExcerpt: {
                      type: 'string',
                      description: 'Short verbatim quote from the chapter supporting the answer.',
                    },
                    pageRef: {
                      type: 'string',
                      description: 'Optional page or section reference, e.g. "Page 4" or "Section 2.1".',
                    },
                    topic: {
                      type: 'string',
                      description: 'Short 2-4 word topic or concept label.',
                    },
                  },
                  required: ['type', 'prompt', 'explanation', 'sourceExcerpt', 'topic'],
                },
              },
            },
            required: ['title', 'summary', 'questions'],
          },
        },
      });

      const parsed = parseJsonResponse<GeneratedQuizRaw>(interaction.output_text);
      if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
        res.status(502).json({
          error: 'Could not extract quiz questions from this document. Make sure the PDF contains readable chapter text.',
        });
        return;
      }

      const questions = parsed.questions
        .slice(0, questionCount)
        .map((q, idx) => normalizeQuestion(q, idx))
        .filter((q) => q.prompt.length > 0);

      res.json({
        id: `quiz-${Date.now()}`,
        title: titleInput || parsed.title?.trim() || 'Chapter Quiz',
        sourceType: pdfBase64Raw ? 'pdf' : 'text',
        sourceFileName,
        summary: parsed.summary?.trim() || 'Quiz generated directly from your chapter.',
        difficulty,
        format,
        questions,
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      const { status, message } = extractApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/grade-short-answer', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(403).json({
        error: 'GEMINI_API_KEY is not configured. Please check Settings > Secrets.',
      });
      return;
    }

    const { prompt, referenceAnswer, keyPoints, sourceExcerpt, userAnswer, language } = req.body ?? {};
    const answerStr = typeof userAnswer === 'string' ? userAnswer.trim().slice(0, 2000) : '';
    const feedbackLang =
      language === 'ar' ? 'Write feedback, keyPointsHit, and keyPointsMissed in Arabic.' : 'Write feedback in English.';
    if (!answerStr) {
      res.status(400).json({ error: 'Please write an answer before checking.' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          `You are a fair, encouraging tutor grading a student short-answer response strictly against the reference answer, key points, and source excerpt. Reward conceptual accuracy even when worded differently. Return concise, constructive feedback. ${feedbackLang}`,
        input: [
          `Question: ${String(prompt ?? '').slice(0, 800)}`,
          `Reference answer: ${String(referenceAnswer ?? '').slice(0, 1000)}`,
          `Key points: ${Array.isArray(keyPoints) ? keyPoints.join('; ') : ''}`,
          `Source excerpt: ${String(sourceExcerpt ?? '').slice(0, 1000)}`,
          `Student response: ${answerStr}`,
        ].join('\n\n'),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              isCorrect: {
                type: 'boolean',
                description: 'True if score >= 60 and core idea is accurate.',
              },
              score: { type: 'integer', description: 'Score from 0 to 100.' },
              feedback: { type: 'string', description: 'Concise 1-2 sentence grading feedback.' },
              keyPointsHit: { type: 'array', items: { type: 'string' } },
              keyPointsMissed: { type: 'array', items: { type: 'string' } },
            },
            required: ['isCorrect', 'score', 'feedback', 'keyPointsHit', 'keyPointsMissed'],
          },
        },
      });

      const parsed = parseJsonResponse<{
        isCorrect: boolean;
        score: number;
        feedback: string;
        keyPointsHit: string[];
        keyPointsMissed: string[];
      }>(interaction.output_text);

      res.json({
        isCorrect: Boolean(parsed.isCorrect),
        score: Math.max(0, Math.min(100, Math.round(Number(parsed.score) || 0))),
        feedback: String(parsed.feedback ?? '').trim(),
        keyPointsHit: Array.isArray(parsed.keyPointsHit) ? parsed.keyPointsHit : [],
        keyPointsMissed: Array.isArray(parsed.keyPointsMissed) ? parsed.keyPointsMissed : [],
      });
    } catch (err) {
      const { status, message } = extractApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/explain-deeper', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(403).json({
        error: 'GEMINI_API_KEY is not configured. Please check Settings > Secrets.',
      });
      return;
    }

    const { prompt, correctAnswer, explanation, sourceExcerpt, language } = req.body ?? {};
    const explainLang =
      language === 'ar' ? 'Respond in clear, natural Arabic.' : 'Respond in clear, natural English.';
    if (!prompt) {
      res.status(400).json({ error: 'Question context is required.' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          `You are a patient tutor giving a brief, memorable deeper explanation of a chapter concept. Use plain language, one concrete analogy or example, and keep your response to 3-5 sentences total. ${explainLang}`,
        input: [
          `Question: ${String(prompt).slice(0, 800)}`,
          `Correct answer: ${String(correctAnswer ?? '').slice(0, 600)}`,
          `Brief explanation: ${String(explanation ?? '').slice(0, 800)}`,
          `Chapter excerpt: ${String(sourceExcerpt ?? '').slice(0, 1000)}`,
          'Help the student intuitively understand why this is true and how to remember it.',
        ].join('\n\n'),
      });

      const text = interaction.output_text?.trim();
      if (!text) {
        res.status(502).json({ error: 'No explanation was returned. Please try again.' });
        return;
      }
      res.json({ explanation: text });
    } catch (err) {
      const { status, message } = extractApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/transcribe-answer', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(403).json({
        error: 'GEMINI_API_KEY is not configured. Please check Settings > Secrets.',
      });
      return;
    }

    const { audioBase64, mimeType, language } = req.body ?? {};
    if (typeof audioBase64 !== 'string' || !audioBase64.trim()) {
      res.status(400).json({ error: 'Audio recording data is required.' });
      return;
    }

    const cleanedBase64 = audioBase64
      .replace(/^data:audio\/[^;]+;base64,/i, '')
      .replace(/\s+/g, '');
    const estimatedBytes = Math.floor((cleanedBase64.length * 3) / 4);
    if (estimatedBytes <= 0 || estimatedBytes > MAX_AUDIO_BYTES) {
      res.status(400).json({ error: 'Audio recording must be non-empty and under 8 MB.' });
      return;
    }

    const baseMime = String(mimeType ?? 'audio/webm')
      .split(';')[0]
      .trim()
      .toLowerCase();
    const safeMime = ALLOWED_AUDIO_MIME_TYPES.has(baseMime) ? baseMime : 'audio/webm';
    const langHint = language === 'ar' ? 'Arabic (may include Iraqi or MSA dialect or English scientific terms)' : 'English';

    try {
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: cleanedBase64,
            mime_type: safeMime,
          },
          {
            type: 'text',
            text: `Transcribe this short spoken student quiz answer accurately. Expected language: ${langHint}. Return ONLY the spoken transcript text with no quotes, labels, or extra commentary. If no speech is audible, return an empty string.`,
          },
        ],
        store: false,
      });

      const transcript = (interaction.output_text ?? '').trim();
      res.json({ transcript });
    } catch (err) {
      const { status, message } = extractApiError(err);
      res.status(status).json({ error: message });
    }
  });

  const distDir = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ChapterCheck server running at http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
