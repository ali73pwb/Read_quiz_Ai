import type {
  Difficulty,
  LibrarySummary,
  QuestionFormat,
  QuizAttempt,
  QuizQuestion,
  ShortAnswerGrade,
  TopicStat,
  UserAnswer,
} from '../types/quiz';

export const MAX_PDF_BYTES = 15 * 1024 * 1024; // 15 MB

export function deriveChapterTitle(filename: string): string {
  const withoutExt = filename.replace(/\.pdf$/i, '').trim();
  const cleaned = withoutExt
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return 'Untitled Chapter';
  return cleaned
    .split(' ')
    .map((word) => {
      if (word.length <= 2 && word === word.toUpperCase()) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb < 10 ? 1 : 0)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

export function validatePdfFile(file: { name: string; type: string; size: number }): string | null {
  const isPdfName = file.name.toLowerCase().endsWith('.pdf');
  const isPdfMime = file.type === 'application/pdf' || file.type === '';
  if (!isPdfName || !isPdfMime) {
    return 'Please select a valid PDF file (.pdf).';
  }
  if (file.size <= 0) {
    return 'This file appears to be empty.';
  }
  if (file.size > MAX_PDF_BYTES) {
    return `PDF is too large (${formatFileSize(file.size)}). Maximum size is 15 MB.`;
  }
  return null;
}

export function validatePastedText(text: string): string | null {
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return 'Paste a chapter excerpt before generating a quiz.';
  }
  if (trimmed.length < 120) {
    return 'Add a bit more text (at least 120 characters) so the quiz can cover real concepts.';
  }
  return null;
}

export function evaluateObjectiveAnswer(
  question: QuizQuestion,
  draft: Partial<UserAnswer>
): boolean {
  if (question.type === 'multiple_choice') {
    return (
      typeof draft.selectedOptionIndex === 'number' &&
      draft.selectedOptionIndex === question.correctAnswerIndex
    );
  }
  if (question.type === 'true_false') {
    return (
      typeof draft.selectedBoolean === 'boolean' &&
      draft.selectedBoolean === question.correctBoolean
    );
  }
  return false;
}

export function hasDraftResponse(question: QuizQuestion, draft?: UserAnswer): boolean {
  if (!draft) return false;
  if (question.type === 'multiple_choice') {
    return typeof draft.selectedOptionIndex === 'number';
  }
  if (question.type === 'true_false') {
    return typeof draft.selectedBoolean === 'boolean';
  }
  if (question.type === 'short_answer') {
    return (draft.shortAnswerText ?? '').trim().length > 0;
  }
  return false;
}

/**
 * Deterministic fallback grader for sample short-answer questions when the user
 * submits a response without hitting the live grading API.
 */
export function scoreShortAnswerLocally(
  question: QuizQuestion,
  responseText: string
): ShortAnswerGrade {
  const normalized = responseText.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
  const tokens = new Set(normalized.split(/\s+/).filter((t) => t.length > 2));
  const keyPoints = question.keyPoints && question.keyPoints.length > 0
    ? question.keyPoints
    : [question.referenceAnswer ?? ''];

  const hit: string[] = [];
  const missed: string[] = [];

  for (const point of keyPoints) {
    const pointWords = point
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 3);

    if (pointWords.length === 0) {
      hit.push(point);
      continue;
    }

    const matchedWords = pointWords.filter((w) => tokens.has(w));
    const ratio = matchedWords.length / pointWords.length;
    if (ratio >= 0.4) {
      hit.push(point);
    } else {
      missed.push(point);
    }
  }

  const total = Math.max(keyPoints.length, 1);
  const score = Math.round((hit.length / total) * 100);
  const isCorrect = score >= 60;

  let feedback = 'Strong answer that covers the core ideas from the chapter.';
  if (!isCorrect && hit.length > 0) {
    feedback = 'You captured part of the idea. Compare your response with the missed points below.';
  } else if (!isCorrect) {
    feedback = 'Review the reference answer and source excerpt to lock in this concept.';
  }

  return {
    isCorrect,
    score,
    feedback,
    keyPointsHit: hit,
    keyPointsMissed: missed,
  };
}

export function calculateQuizResults(
  questions: QuizQuestion[],
  answers: Record<string, UserAnswer>
): {
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  skippedCount: number;
  percentage: number;
  topicStats: TopicStat[];
} {
  let correctCount = 0;
  let incorrectCount = 0;
  let skippedCount = 0;
  const byTopic = new Map<string, { correct: number; total: number }>();

  for (const q of questions) {
    const topicKey = q.topic?.trim() || 'General';
    const current = byTopic.get(topicKey) ?? { correct: 0, total: 0 };
    current.total += 1;

    const ans = answers[q.id];
    if (!hasDraftResponse(q, ans)) {
      skippedCount += 1;
    } else if (ans?.isChecked ? ans.isCorrect : evaluateObjectiveAnswer(q, ans ?? {})) {
      correctCount += 1;
      current.correct += 1;
    } else {
      incorrectCount += 1;
    }

    byTopic.set(topicKey, current);
  }

  const totalQuestions = questions.length;
  const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  const topicStats: TopicStat[] = Array.from(byTopic.entries())
    .map(([topic, { correct, total }]) => ({
      topic,
      correct,
      total,
      percentage: total > 0 ? Math.round((correct / total) * 100) : 0,
    }))
    .sort((a, b) => a.percentage - b.percentage || a.topic.localeCompare(b.topic));

  return {
    totalQuestions,
    correctCount,
    incorrectCount,
    skippedCount,
    percentage,
    topicStats,
  };
}

export function finalizeAnswers(
  questions: QuizQuestion[],
  answers: Record<string, UserAnswer>
): Record<string, UserAnswer> {
  const next: Record<string, UserAnswer> = {};
  for (const q of questions) {
    const existing = answers[q.id];
    if (!existing || !hasDraftResponse(q, existing)) {
      next[q.id] = {
        questionId: q.id,
        isChecked: false,
        isCorrect: false,
        isBookmarked: existing?.isBookmarked ?? false,
      };
      continue;
    }

    if (q.type === 'short_answer') {
      const grade =
        existing.shortAnswerGrade ??
        scoreShortAnswerLocally(q, existing.shortAnswerText ?? '');
      next[q.id] = {
        ...existing,
        shortAnswerGrade: grade,
        isChecked: true,
        isCorrect: grade.isCorrect,
      };
      continue;
    }

    const isCorrect = existing.isChecked
      ? existing.isCorrect
      : evaluateObjectiveAnswer(q, existing);
    next[q.id] = {
      ...existing,
      isChecked: true,
      isCorrect,
    };
  }
  return next;
}

export function getMissedQuestions(
  questions: QuizQuestion[],
  answers: Record<string, UserAnswer>
): QuizQuestion[] {
  return questions.filter((q) => {
    const ans = answers[q.id];
    return !ans || !ans.isChecked || !ans.isCorrect;
  });
}

export function computeLibrarySummary(attempts: QuizAttempt[]): LibrarySummary {
  if (attempts.length === 0) {
    return { chaptersCount: 0, totalAnswered: 0, averageAccuracy: 0 };
  }
  const uniqueTitles = new Set(attempts.map((a) => a.title.toLowerCase().trim()));
  const totalAnswered = attempts.reduce((sum, a) => sum + a.totalQuestions, 0);
  const totalCorrect = attempts.reduce((sum, a) => sum + a.correctCount, 0);
  const averageAccuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

  return {
    chaptersCount: uniqueTitles.size,
    totalAnswered,
    averageAccuracy,
  };
}

export function filterLibraryAttempts(
  attempts: QuizAttempt[],
  query: string,
  statusFilter: 'all' | 'needs_review' | 'mastered'
): QuizAttempt[] {
  const normalizedQuery = query.trim().toLowerCase();
  return attempts.filter((attempt) => {
    if (statusFilter === 'needs_review' && attempt.percentage >= 80) return false;
    if (statusFilter === 'mastered' && attempt.percentage < 80) return false;
    if (!normalizedQuery) return true;
    return (
      attempt.title.toLowerCase().includes(normalizedQuery) ||
      (attempt.sourceFileName ?? '').toLowerCase().includes(normalizedQuery)
    );
  });
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs.toString().padStart(2, '0')}s`;
}

export function formatDifficultyLabel(difficulty: Difficulty): string {
  if (difficulty === 'foundational') return 'Foundational';
  if (difficulty === 'mastery') return 'Mastery';
  return 'Intermediate';
}

export function formatFormatLabel(format: QuestionFormat): string {
  switch (format) {
    case 'multiple_choice':
      return 'Multiple choice';
    case 'true_false':
      return 'True or false';
    case 'short_answer':
      return 'Short answer';
    case 'mixed':
      return 'Mixed';
  }
}
