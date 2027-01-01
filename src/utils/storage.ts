import type { QuizAttempt } from '../types/quiz';

const STORAGE_KEY = 'chaptercheck_library_v1';

export function loadSavedAttempts(): QuizAttempt[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as QuizAttempt[];
  } catch {
    return [];
  }
}

export function saveAttempt(attempt: QuizAttempt): QuizAttempt[] {
  const existing = loadSavedAttempts();
  const next = [attempt, ...existing.filter((item) => item.id !== attempt.id)].slice(0, 50);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors gracefully
  }
  return next;
}

export function deleteAttempt(attemptId: string): QuizAttempt[] {
  const existing = loadSavedAttempts();
  const next = existing.filter((item) => item.id !== attemptId);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors gracefully
  }
  return next;
}
