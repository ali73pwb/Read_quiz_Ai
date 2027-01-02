import type { AppLanguage } from '../types/quiz';

export interface VoiceOptionLike {
  voiceURI: string;
  name: string;
  lang: string;
  localService?: boolean;
  default?: boolean;
}

const ARABIC_CHAR_REGEX = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;

/**
 * Checks whether the current browser environment supports Web Speech API synthesis.
 */
export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

/**
 * Detects whether a response string is predominantly Arabic or English so
 * speech synthesis defaults to a matching voice language.
 */
export function detectTextLanguage(text: string, fallback: AppLanguage = 'ar'): AppLanguage {
  const sample = text.trim();
  if (!sample) return fallback;
  const arabicMatches = sample.match(/[\u0600-\u06FF]/g)?.length ?? 0;
  const latinMatches = sample.match(/[A-Za-z]/g)?.length ?? 0;
  if (arabicMatches === 0 && latinMatches === 0) return fallback;
  return arabicMatches >= latinMatches ? 'ar' : 'en';
}

/**
 * Estimates spoken duration in seconds for smooth progress bar rendering,
 * accounting for language cadence and playback rate.
 */
export function estimateSpeechDurationSeconds(text: string, rate = 1): number {
  const trimmed = text.trim();
  if (!trimmed) return 1;
  const words = trimmed.split(/\s+/).filter(Boolean).length;
  const hasArabic = ARABIC_CHAR_REGEX.test(trimmed);
  const wordsPerMinute = hasArabic ? 125 : 150;
  const safeRate = Math.max(0.5, Math.min(2, rate || 1));
  const rawSeconds = (words / wordsPerMinute) * 60 / safeRate;
  return Math.max(2, Math.round(rawSeconds * 10) / 10);
}

/**
 * Formats seconds as m:ss (e.g., 0:04, 1:18).
 */
export function formatAudioTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Filters browser voices down to those matching the chosen language prefix.
 */
export function filterVoicesByLanguage<T extends VoiceOptionLike>(
  voices: T[],
  lang: AppLanguage
): T[] {
  const prefix = lang === 'ar' ? 'ar' : 'en';
  return voices.filter((voice) => voice.lang.toLowerCase().startsWith(prefix));
}

/**
 * Picks the best available speech synthesis voice for a given language,
 * honoring a user-selected voiceURI when still present.
 */
export function pickBestVoice<T extends VoiceOptionLike>(
  voices: T[],
  lang: AppLanguage,
  preferredVoiceURI?: string
): T | null {
  if (voices.length === 0) return null;

  if (preferredVoiceURI) {
    const exact = voices.find((v) => v.voiceURI === preferredVoiceURI);
    if (exact) return exact;
  }

  const matching = filterVoicesByLanguage(voices, lang);
  if (matching.length === 0) return null;

  const preferred =
    matching.find((v) => v.default) ||
    matching.find((v) => /natural|neural|google|microsoft|enhanced|samantha|maged|tarik/i.test(v.name)) ||
    matching.find((v) => v.localService) ||
    matching[0];

  return preferred ?? null;
}
