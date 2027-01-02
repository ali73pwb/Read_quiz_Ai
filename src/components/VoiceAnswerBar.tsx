import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AppLanguage } from '../types/quiz';
import {
  detectTextLanguage,
  estimateSpeechDurationSeconds,
  filterVoicesByLanguage,
  formatAudioTime,
  isSpeechSynthesisSupported,
  pickBestVoice,
} from '../utils/speechLogic';
import { UI_COPY } from '../utils/i18n';

interface VoiceAnswerBarProps {
  lang: AppLanguage;
  text: string;
  compact?: boolean;
  autoPlayOnMount?: boolean;
}

type PlaybackStatus = 'idle' | 'playing' | 'paused' | 'ended';

// Shared active-player notifier so playing a new voice message stops any other active bar
let activeInstanceId: string | null = null;
const activeListeners = new Set<(id: string | null) => void>();

function notifyActiveInstance(id: string | null) {
  activeInstanceId = id;
  activeListeners.forEach((listener) => listener(id));
}

export function VoiceAnswerBar({
  lang,
  text,
  compact = false,
  autoPlayOnMount = false,
}: VoiceAnswerBarProps) {
  const instanceId = useId();
  const t = UI_COPY[lang];
  const supported = useMemo(() => isSpeechSynthesisSupported(), []);

  const [speechLang, setSpeechLang] = useState<AppLanguage>(() => detectTextLanguage(text, lang));
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');
  const [status, setStatus] = useState<PlaybackStatus>('idle');
  const [elapsed, setElapsed] = useState<number>(0);
  const [showVoiceMenu, setShowVoiceMenu] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);
  const startWallRef = useRef<number>(0);
  const elapsedBeforePauseRef = useRef<number>(0);
  const isMountedRef = useRef(true);
  const didAutoPlayRef = useRef(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const charRatioRef = useRef<number>(0);

  const estimatedDuration = useMemo(() => estimateSpeechDurationSeconds(text, 1), [text]);
  const langVoices = useMemo(
    () => filterVoicesByLanguage(voices, speechLang),
    [voices, speechLang]
  );

  // Sync detected language when the answer text changes
  useEffect(() => {
    setSpeechLang(detectTextLanguage(text, lang));
    setSelectedVoiceURI('');
    setElapsed(0);
    elapsedBeforePauseRef.current = 0;
    charRatioRef.current = 0;
    setPlaybackError(null);
    setStatus('idle');
  }, [text, lang]);

  // Load available browser voices
  useEffect(() => {
    if (!supported) return;

    function loadVoices() {
      const list = window.speechSynthesis.getVoices();
      if (isMountedRef.current) {
        setVoices(list);
      }
    }

    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, [supported]);

  function clearTimer() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  function stopSpeaking(resetProgress = true) {
    clearTimer();
    if (supported && activeInstanceId === instanceId) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors in restricted browsers
      }
      notifyActiveInstance(null);
    }
    utteranceRef.current = null;
    if (isMountedRef.current) {
      setStatus('idle');
      if (resetProgress) {
        setElapsed(0);
        elapsedBeforePauseRef.current = 0;
        charRatioRef.current = 0;
      }
    }
  }

  // Stop this player if another VoiceAnswerBar starts playing
  useEffect(() => {
    function onActiveChange(nextId: string | null) {
      if (nextId !== instanceId && status !== 'idle' && status !== 'ended') {
        clearTimer();
        utteranceRef.current = null;
        if (isMountedRef.current) {
          setStatus('idle');
          setElapsed(0);
          elapsedBeforePauseRef.current = 0;
          charRatioRef.current = 0;
        }
      }
    }
    activeListeners.add(onActiveChange);
    return () => {
      activeListeners.delete(onActiveChange);
    };
  }, [instanceId, status]);

  // Clean up on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearTimer();
      if (supported && activeInstanceId === instanceId) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
        notifyActiveInstance(null);
      }
    };
  }, [supported, instanceId]);

  function startProgressTimer() {
    clearTimer();
    startWallRef.current = Date.now();
    timerRef.current = window.setInterval(() => {
      const wallElapsed = elapsedBeforePauseRef.current + (Date.now() - startWallRef.current) / 1000;
      const boundaryElapsed = charRatioRef.current * estimatedDuration;
      const nextElapsed = Math.min(estimatedDuration, Math.max(wallElapsed, boundaryElapsed));
      if (isMountedRef.current) {
        setElapsed(nextElapsed);
      }
    }, 150);
  }

  function startFromBeginning(overrideLang?: AppLanguage, overrideVoiceURI?: string) {
    if (!supported) return;
    const cleanText = text.trim();
    if (!cleanText) return;

    setPlaybackError(null);
    clearTimer();
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }

    const useLang = overrideLang ?? speechLang;
    const useVoiceURI = overrideVoiceURI !== undefined ? overrideVoiceURI : selectedVoiceURI;
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = useLang === 'ar' ? 'ar-SA' : 'en-US';
    utterance.rate = 1;

    const chosenVoice = pickBestVoice(voices, useLang, useVoiceURI || undefined);
    if (chosenVoice) {
      utterance.voice = chosenVoice;
      utterance.lang = chosenVoice.lang;
    }

    utterance.onboundary = (event) => {
      if (activeInstanceId !== instanceId || utteranceRef.current !== utterance) return;
      if (typeof event.charIndex === 'number' && cleanText.length > 0) {
        charRatioRef.current = Math.min(1, event.charIndex / cleanText.length);
      }
    };

    utterance.onend = () => {
      if (utteranceRef.current !== utterance) return;
      clearTimer();
      utteranceRef.current = null;
      if (activeInstanceId === instanceId) {
        notifyActiveInstance(null);
      }
      if (isMountedRef.current) {
        setElapsed(estimatedDuration);
        elapsedBeforePauseRef.current = 0;
        charRatioRef.current = 1;
        setStatus('ended');
      }
    };

    utterance.onerror = (event) => {
      if (utteranceRef.current !== utterance) return;
      clearTimer();
      utteranceRef.current = null;
      if (activeInstanceId === instanceId) {
        notifyActiveInstance(null);
      }
      // 'canceled' and 'interrupted' are triggered naturally by stop/replay actions
      if (event.error === 'canceled' || event.error === 'interrupted') {
        return;
      }
      if (isMountedRef.current) {
        setStatus('idle');
        setElapsed(0);
        elapsedBeforePauseRef.current = 0;
        charRatioRef.current = 0;
        setPlaybackError(t.voicePlaybackErrorNote);
      }
    };

    utteranceRef.current = utterance;
    notifyActiveInstance(instanceId);
    elapsedBeforePauseRef.current = 0;
    charRatioRef.current = 0;
    setElapsed(0);
    setStatus('playing');
    startProgressTimer();

    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      clearTimer();
      utteranceRef.current = null;
      notifyActiveInstance(null);
      setStatus('idle');
      setPlaybackError(t.voicePlaybackErrorNote);
    }
  }

  function handlePlayPause() {
    if (!supported) return;

    if (status === 'playing') {
      clearTimer();
      elapsedBeforePauseRef.current = elapsed;
      try {
        window.speechSynthesis.pause();
      } catch {
        // Ignore
      }
      setStatus('paused');
      return;
    }

    if (status === 'paused' && activeInstanceId === instanceId && window.speechSynthesis.paused) {
      setStatus('playing');
      startProgressTimer();
      try {
        window.speechSynthesis.resume();
      } catch {
        startFromBeginning();
      }
      return;
    }

    startFromBeginning();
  }

  function handleReplay() {
    startFromBeginning();
  }

  function handleStop() {
    stopSpeaking(true);
  }

  function handleSwitchLang(nextLang: AppLanguage) {
    setSpeechLang(nextLang);
    setSelectedVoiceURI('');
    if (status === 'playing') {
      startFromBeginning(nextLang, '');
    } else if (status === 'paused') {
      stopSpeaking(true);
    }
  }

  function handleSelectVoice(nextURI: string) {
    setSelectedVoiceURI(nextURI);
    if (status === 'playing') {
      startFromBeginning(speechLang, nextURI);
    }
  }

  // Optional auto-play only when explicitly mounted by a user click (e.g. clicking "Listen to answer")
  useEffect(() => {
    if (autoPlayOnMount && supported && !didAutoPlayRef.current) {
      didAutoPlayRef.current = true;
      startFromBeginning();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlayOnMount, supported]);

  const progressPercent =
    estimatedDuration > 0 ? Math.min(100, Math.max(0, (elapsed / estimatedDuration) * 100)) : 0;

  if (!supported) {
    return (
      <div
        role="status"
        className="flex items-start gap-2.5 rounded-lg border border-[var(--color-line)] bg-[var(--color-subtle)]/70 px-3.5 py-2.5 text-xs text-[var(--color-ink-muted)]"
      >
        <VolumeX className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-ink-soft)]" aria-hidden="true" />
        <span>{t.voiceUnsupportedNote}</span>
      </div>
    );
  }

  return (
    <div
      className={`rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] ${
        compact ? 'p-2.5' : 'p-3'
      }`}
      aria-label={t.voiceMessageLabel}
    >
      <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap sm:gap-2.5">
        {/* Play / Pause primary button */}
        <button
          type="button"
          onClick={handlePlayPause}
          aria-label={status === 'playing' ? t.voicePauseAria : t.voicePlayAria}
          className={`flex shrink-0 items-center justify-center rounded-full bg-[var(--color-cobalt-solid)] text-[var(--color-cobalt-solid-text)] transition-colors hover:bg-[var(--color-cobalt-solid-hover)] ${
            compact ? 'h-8 w-8' : 'h-9 w-9'
          }`}
        >
          {status === 'playing' ? (
            <Pause className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" />
          ) : (
            <Play
              className={`${compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} translate-x-[1px]`}
              aria-hidden="true"
            />
          )}
        </button>

        {/* Progress rail & time */}
        <div className="min-w-[170px] flex-1">
          <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--color-ink-soft)]">
            <span className="inline-flex min-w-0 items-center gap-1 font-medium text-[var(--color-ink-muted)]">
              <Volume2 className="h-3.5 w-3.5 shrink-0 text-[var(--color-cobalt)]" aria-hidden="true" />
              <span className="truncate">{t.voiceMessageLabel}</span>
            </span>
            <span
              dir="ltr"
              className="shrink-0 font-mono text-[11px] tabular-nums"
              style={{ direction: 'ltr', unicodeBidi: 'bidi-override' }}
            >
              {`${formatAudioTime(elapsed)} / ${formatAudioTime(estimatedDuration)}`}
            </span>
          </div>

          <div
            className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-subtle)]"
            role="progressbar"
            aria-valuenow={Math.round(progressPercent)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t.voiceMessageLabel}
          >
            <div
              className="h-full rounded-full bg-[var(--color-cobalt)] transition-all duration-150 ease-linear"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Secondary transport controls */}
        <div className="flex w-full shrink-0 items-center justify-end gap-1.5 border-t border-[var(--color-line)]/60 pt-2 sm:w-auto sm:justify-start sm:gap-1 sm:border-t-0 sm:pt-0">
          <button
            type="button"
            onClick={handleReplay}
            aria-label={t.voiceReplayAria}
            title={t.voiceReplayAria}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--color-line)] text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-subtle)] hover:text-[var(--color-ink)] sm:h-7 sm:w-7"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={status === 'idle' || status === 'ended'}
            onClick={handleStop}
            aria-label={t.voiceStopAria}
            title={t.voiceStopAria}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--color-line)] text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-subtle)] hover:text-[var(--color-ink)] disabled:cursor-not-allowed disabled:opacity-35 sm:h-7 sm:w-7"
          >
            <Square className="h-3 w-3 fill-current" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setShowVoiceMenu((prev) => !prev)}
            aria-expanded={showVoiceMenu}
            aria-label={t.voiceSettingsAria}
            title={t.voiceSettingsAria}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors sm:h-7 sm:w-7 ${
              showVoiceMenu
                ? 'border-[var(--color-cobalt)] bg-[var(--color-cobalt-tint)] text-[var(--color-cobalt)]'
                : 'border-[var(--color-line)] text-[var(--color-ink-muted)] hover:bg-[var(--color-subtle)] hover:text-[var(--color-ink)]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Collapsible Language & Voice Selector */}
      {showVoiceMenu && (
        <div className="mt-2.5 flex flex-col gap-2.5 border-t border-[var(--color-line)] pt-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-[11px] font-medium text-[var(--color-ink-soft)]">
              {t.voiceLangLabel}
            </span>
            <div className="inline-flex items-center gap-0.5 rounded-md bg-[var(--color-subtle)] p-0.5">
              <button
                type="button"
                aria-pressed={speechLang === 'ar'}
                onClick={() => handleSwitchLang('ar')}
                className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  speechLang === 'ar'
                    ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                عربي
              </button>
              <button
                type="button"
                aria-pressed={speechLang === 'en'}
                onClick={() => handleSwitchLang('en')}
                className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  speechLang === 'en'
                    ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                EN
              </button>
            </div>
          </div>

          <div className="flex min-w-0 flex-1 items-center gap-2 sm:max-w-[260px]">
            <label
              htmlFor={`voice-select-${instanceId}`}
              className="shrink-0 text-[11px] font-medium text-[var(--color-ink-soft)]"
            >
              {t.voiceSelectLabel}
            </label>
            <select
              id={`voice-select-${instanceId}`}
              value={selectedVoiceURI}
              onChange={(e) => handleSelectVoice(e.target.value)}
              className="w-full min-w-0 rounded-md border border-[var(--color-line)] bg-[var(--color-surface)] px-2 py-1 text-[11px] text-[var(--color-ink)] focus:border-[var(--color-cobalt)] focus:outline-none"
            >
              <option value="">{t.voiceAutoDefault}</option>
              {langVoices.map((voice) => (
                <option key={voice.voiceURI} value={voice.voiceURI}>
                  {voice.name} ({voice.lang})
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {showVoiceMenu && voices.length > 0 && langVoices.length === 0 && (
        <p className="mt-1.5 text-[11px] text-[var(--color-ink-soft)]">
          {t.voiceNoVoicesForLang}
        </p>
      )}

      {playbackError && (
        <p role="alert" className="mt-2 text-xs text-[var(--color-incorrect)]">
          {playbackError}
        </p>
      )}
    </div>
  );
}
