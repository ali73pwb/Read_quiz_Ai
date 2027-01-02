import type { AppLanguage } from '../types/quiz';

const MIME_CANDIDATES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
  'audio/ogg;codecs=opus',
  'audio/ogg',
];

export function isVoiceRecordingSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined'
  );
}

export function pickSupportedAudioMimeType(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return 'audio/webm';
  }
  for (const candidate of MIME_CANDIDATES) {
    if (MediaRecorder.isTypeSupported(candidate)) {
      return candidate;
    }
  }
  return '';
}

export function normalizeAudioMimeType(rawMime?: string): string {
  const clean = (rawMime ?? '').split(';')[0].trim().toLowerCase();
  if (!clean) return 'audio/webm';
  if (clean === 'audio/x-m4a' || clean === 'audio/m4a') return 'audio/mp4';
  return clean;
}

export function formatRecordingTime(seconds: number): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function mergeTranscriptText(existing: string, incoming: string): string {
  const base = existing.trim();
  const next = incoming.trim();
  if (!next) return existing;
  if (!base) return next;
  return `${base} ${next}`;
}

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '') // Strip Arabic diacritics
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchBooleanBySpeech(transcript: string): boolean | null {
  const norm = normalizeForMatch(transcript);
  if (!norm) return null;

  const tokens = new Set(norm.split(' '));
  const trueWords = ['صح', 'صحيح', 'صحيحه', 'نعم', 'ايه', 'اي', 'اكيد', 'true', 'yes', 'correct', 'right'];
  const falseWords = ['خطا', 'غلط', 'خاطئه', 'لا', 'مو', 'كلا', 'false', 'no', 'incorrect', 'wrong'];

  const hasTrue = trueWords.some((w) => tokens.has(w) || norm === w);
  const hasFalse = falseWords.some((w) => tokens.has(w) || norm === w);

  if (hasTrue && !hasFalse) return true;
  if (hasFalse && !hasTrue) return false;
  return null;
}

const OPTION_LETTER_PATTERNS: Array<{ index: number; terms: string[] }> = [
  { index: 0, terms: ['a', 'اي', 'أ', 'ا', 'الاول', 'الأول', 'الاولي', 'first', 'one', '1', 'واحد'] },
  { index: 1, terms: ['b', 'بي', 'ب', 'الثاني', 'ثاني', 'الثانيه', 'second', 'two', '2', 'اثنين'] },
  { index: 2, terms: ['c', 'سي', 'ج', 'ت', 'الثالث', 'ثالث', 'الثالثه', 'third', 'three', '3', 'ثلاثه'] },
  { index: 3, terms: ['d', 'دي', 'د', 'الرابع', 'رابع', 'الرابعه', 'fourth', 'four', '4', 'اربعه'] },
];

export function matchOptionBySpeech(
  transcript: string,
  options: string[],
  _lang?: AppLanguage
): number | null {
  const norm = normalizeForMatch(transcript);
  if (!norm || options.length === 0) return null;

  const spokenWords = norm.split(' ').filter(Boolean);

  // 1. Direct option-label match ("A", "الخيار الأول", "second", "2")
  if (spokenWords.length <= 4) {
    for (const pattern of OPTION_LETTER_PATTERNS) {
      if (pattern.index >= options.length) continue;
      if (spokenWords.some((w) => pattern.terms.includes(w))) {
        // Avoid matching short single-letter Arabic "ا" when user actually spoke a full option phrase
        if (spokenWords.length === 1 || spokenWords.some((w) => ['خيار', 'الخيار', 'جواب', 'الجواب', 'اجابه', 'option', 'answer', 'choice'].includes(w)) || norm === 'first' || norm === 'second' || norm === 'third' || norm === 'fourth' || ['a', 'b', 'c', 'd', '1', '2', '3', '4', 'ب', 'ج', 'د', 'اي', 'بي', 'سي', 'دي', 'الاول', 'الثاني', 'الثالث', 'الرابع', 'ثاني', 'ثالث', 'رابع', 'واحد', 'اثنين', 'ثلاثه', 'اربعه'].includes(spokenWords[0])) {
          return pattern.index;
        }
      }
    }
  }

  // 2. Exact / substring or keyword overlap match with option text
  let bestIdx: number | null = null;
  let bestScore = 0;
  const spokenSet = new Set(spokenWords.filter((w) => w.length >= 2));

  options.forEach((opt, idx) => {
    const optNorm = normalizeForMatch(opt);
    if (!optNorm) return;

    if (optNorm === norm) {
      bestIdx = idx;
      bestScore = 100;
      return;
    }

    if (norm.includes(optNorm) || optNorm.includes(norm)) {
      const score = Math.min(optNorm.length, norm.length) / Math.max(optNorm.length, norm.length) + 1;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
      return;
    }

    const optWords = optNorm.split(' ').filter((w) => w.length >= 2);
    if (optWords.length === 0) return;
    let hits = 0;
    for (const w of optWords) {
      if (spokenSet.has(w)) hits += 1;
    }
    const overlap = hits / optWords.length;
    if (hits > 0 && overlap >= 0.4 && overlap > bestScore) {
      bestScore = overlap;
      bestIdx = idx;
    }
  });

  return bestIdx;
}
