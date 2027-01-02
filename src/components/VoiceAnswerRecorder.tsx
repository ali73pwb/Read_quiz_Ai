import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Mic, Square, Trash2, X } from 'lucide-react';
import type { AppLanguage } from '../types/quiz';
import { UI_COPY } from '../utils/i18n';
import {
  formatRecordingTime,
  isVoiceRecordingSupported,
  normalizeAudioMimeType,
  pickSupportedAudioMimeType,
} from '../utils/voiceInputLogic';

interface VoiceAnswerRecorderProps {
  lang: AppLanguage;
  disabled?: boolean;
  compact?: boolean;
  hint?: string;
  onTranscript: (transcript: string, audioUrl: string | null) => void;
}

type RecorderState = 'idle' | 'recording' | 'transcribing';

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
}

const MAX_RECORD_SECONDS = 120;

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

export function VoiceAnswerRecorder({
  lang,
  disabled = false,
  compact = false,
  hint,
  onTranscript,
}: VoiceAnswerRecorderProps) {
  const t = UI_COPY[lang];
  const supported = useMemo(() => isVoiceRecordingSupported(), []);

  const [state, setState] = useState<RecorderState>('idle');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [level, setLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const liveTranscriptRef = useRef<string>('');
  const canceledRef = useRef<boolean>(false);
  const mountedRef = useRef<boolean>(true);
  const audioUrlRef = useRef<string | null>(null);

  function revokePreviewUrl() {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
  }

  function cleanupStreamsAndTimers() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    setLevel(0);
  }

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      canceledRef.current = true;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore
        }
      }
      cleanupStreamsAndTimers();
      revokePreviewUrl();
    };
  }, []);

  async function transcribeBlob(blob: Blob, rawMime: string, browserTranscript: string) {
    if (!mountedRef.current) return;
    setState('transcribing');
    setNotice(null);

    const previewUrl = URL.createObjectURL(blob);
    revokePreviewUrl();
    audioUrlRef.current = previewUrl;
    setAudioUrl(previewUrl);

    try {
      const audioBase64 = await blobToBase64(blob);
      const res = await fetch('/api/transcribe-answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType: normalizeAudioMimeType(rawMime),
          language: lang,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { transcript?: string; error?: string };

      if (!res.ok) {
        if (browserTranscript.trim()) {
          if (mountedRef.current) {
            setNotice(t.voiceTranscribeFallbackNote);
            setState('idle');
            onTranscript(browserTranscript.trim(), previewUrl);
          }
          return;
        }
        throw new Error(data.error || t.voiceRecFailedError);
      }

      const finalText = (data.transcript ?? '').trim() || browserTranscript.trim();
      if (!finalText) {
        if (mountedRef.current) {
          setError(t.voiceEmptyError);
          setState('idle');
        }
        return;
      }

      if (mountedRef.current) {
        setError(null);
        setState('idle');
        onTranscript(finalText, previewUrl);
      }
    } catch (err) {
      if (mountedRef.current) {
        setError(err instanceof Error ? err.message : t.voiceRecFailedError);
        setState('idle');
      }
    }
  }

  async function handleStartRecording() {
    if (!supported || disabled || state !== 'idle') return;
    setError(null);
    setNotice(null);
    canceledRef.current = false;
    chunksRef.current = [];
    liveTranscriptRef.current = '';
    setElapsedSeconds(0);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current || canceledRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;

      // Optional live waveform level meter
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          audioCtxRef.current = ctx;
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          const dataArray = new Uint8Array(analyser.frequencyBinCount);
          const tickLevel = () => {
            if (!mountedRef.current || !streamRef.current) return;
            analyser.getByteFrequencyData(dataArray);
            let sum = 0;
            for (let i = 0; i < dataArray.length; i += 1) sum += dataArray[i];
            const avg = sum / dataArray.length;
            setLevel(Math.min(1, avg / 90));
            rafRef.current = window.requestAnimationFrame(tickLevel);
          };
          tickLevel();
        }
      } catch {
        // Level meter is decorative; ignore failures
      }

      // Optional parallel browser SpeechRecognition as live backup if available
      const SRCtor = getSpeechRecognitionCtor();
      if (SRCtor) {
        try {
          const rec = new SRCtor();
          rec.lang = lang === 'ar' ? 'ar-IQ' : 'en-US';
          rec.continuous = true;
          rec.interimResults = true;
          rec.onresult = (event) => {
            const parts: string[] = [];
            for (let i = 0; i < event.results.length; i += 1) {
              const phrase = event.results[i]?.[0]?.transcript;
              if (phrase) parts.push(phrase);
            }
            liveTranscriptRef.current = parts.join(' ').trim();
          };
          rec.onerror = () => {
            // Keep recording audio cleanly even if browser SpeechRecognition errors
          };
          rec.start();
          recognitionRef.current = rec;
        } catch {
          // Ignore SpeechRecognition startup errors
        }
      }

      const preferredMime = pickSupportedAudioMimeType();
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const wasCanceled = canceledRef.current;
        const capturedTranscript = liveTranscriptRef.current;
        const mimeUsed = recorder.mimeType || preferredMime || 'audio/webm';
        const recordedBlob = new Blob(chunksRef.current, { type: mimeUsed });
        chunksRef.current = [];
        mediaRecorderRef.current = null;
        cleanupStreamsAndTimers();

        if (wasCanceled || !mountedRef.current) return;
        if (recordedBlob.size === 0) {
          if (capturedTranscript.trim()) {
            setState('idle');
            onTranscript(capturedTranscript.trim(), null);
          } else {
            setError(t.voiceEmptyError);
            setState('idle');
          }
          return;
        }
        void transcribeBlob(recordedBlob, mimeUsed, capturedTranscript);
      };

      recorder.start(250);
      setState('recording');

      const startedAt = Date.now();
      timerRef.current = window.setInterval(() => {
        const secs = Math.floor((Date.now() - startedAt) / 1000);
        setElapsedSeconds(secs);
        if (secs >= MAX_RECORD_SECONDS && mediaRecorderRef.current?.state === 'recording') {
          mediaRecorderRef.current.stop();
        }
      }, 250);
    } catch (err) {
      cleanupStreamsAndTimers();
      setState('idle');
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setError(t.voiceMicDeniedError);
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setError(t.voiceNoMicError);
      } else {
        setError(t.voiceRecFailedError);
      }
    }
  }

  function handleStopAndUse() {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  }

  function handleCancel() {
    canceledRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      cleanupStreamsAndTimers();
    }
    setElapsedSeconds(0);
    setState('idle');
  }

  function handleClearPreview() {
    revokePreviewUrl();
    setAudioUrl(null);
    setNotice(null);
    setError(null);
  }

  if (!supported) {
    return (
      <p className="text-xs text-[var(--color-ink-soft)]">
        {t.voiceUnsupportedRecNote}
      </p>
    );
  }

  return (
    <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
      {state === 'idle' && (
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={disabled}
            onClick={() => void handleStartRecording()}
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg border font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
              compact
                ? 'border-[var(--color-line-strong)] bg-[var(--color-surface)] px-3 py-1.5 text-xs text-[var(--color-ink)] hover:border-[var(--color-cobalt)] hover:bg-[var(--color-cobalt-tint)] hover:text-[var(--color-cobalt)]'
                : 'border-[var(--color-cobalt)] bg-[var(--color-cobalt-tint)] px-4 py-2 text-sm text-[var(--color-cobalt)] hover:bg-[var(--color-cobalt-solid)] hover:text-[var(--color-cobalt-solid-text)]'
            }`}
          >
            <Mic className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" />
            <span>{t.voiceAnswerBtn}</span>
          </button>

          {hint && (
            <span className="text-xs leading-relaxed text-[var(--color-ink-soft)]">
              {hint}
            </span>
          )}
        </div>
      )}

      {state === 'recording' && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--color-incorrect)]/40 bg-[var(--color-incorrect-tint)]/70 px-3.5 py-2.5"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--color-incorrect)] opacity-70" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[var(--color-incorrect)]" />
            </span>
            <span className="truncate text-xs font-semibold text-[var(--color-incorrect)]">
              {t.voiceRecordingLabel}
            </span>
            <span
              dir="ltr"
              className="shrink-0 font-mono text-xs font-medium tabular-nums text-[var(--color-ink)]"
              style={{ direction: 'ltr', unicodeBidi: 'bidi-override' }}
            >
              {formatRecordingTime(elapsedSeconds)}
            </span>
            <div className="hidden h-4 items-center gap-0.5 sm:flex" aria-hidden="true">
              {[0.35, 0.7, 1, 0.6, 0.85, 0.4].map((factor, idx) => (
                <span
                  key={idx}
                  className="w-1 rounded-full bg-[var(--color-incorrect)] transition-all duration-75"
                  style={{
                    height: `${Math.max(4, Math.round(4 + level * 12 * factor))}px`,
                  }}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCancel}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-[var(--color-line)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-ink-muted)] transition-colors hover:text-[var(--color-ink)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.voiceCancelRecBtn}</span>
            </button>
            <button
              type="button"
              onClick={handleStopAndUse}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-[var(--color-cobalt-solid)] px-3 py-1.5 text-xs font-semibold text-[var(--color-cobalt-solid-text)] transition-colors hover:bg-[var(--color-cobalt-solid-hover)]"
            >
              <Square className="h-3 w-3 fill-current" aria-hidden="true" />
              <span>{t.voiceStopAndSendBtn}</span>
            </button>
          </div>
        </div>
      )}

      {state === 'transcribing' && (
        <div
          role="status"
          aria-live="polite"
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-cobalt)]/30 bg-[var(--color-cobalt-tint)] px-3.5 py-2 text-xs font-medium text-[var(--color-cobalt)]"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          <span>{t.voiceTranscribingLabel}</span>
        </div>
      )}

      {audioUrl && state === 'idle' && (
        <div className="flex items-center gap-2 rounded-lg border border-[var(--color-line)] bg-[var(--color-subtle)]/60 px-3 py-2">
          <span className="shrink-0 text-[11px] font-medium text-[var(--color-ink-soft)]">
            {t.voicePreviewLabel}
          </span>
          <audio
            controls
            src={audioUrl}
            className="h-8 min-w-0 flex-1"
            aria-label={t.voicePreviewLabel}
          />
          {!disabled && (
            <button
              type="button"
              onClick={handleClearPreview}
              aria-label={t.voiceClearRecAria}
              title={t.voiceClearRecAria}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--color-ink-soft)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-incorrect)]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {notice && (
        <p className="text-xs text-[var(--color-ink-soft)]">{notice}</p>
      )}

      {error && (
        <p role="alert" className="text-xs text-[var(--color-incorrect)]">
          {error}
        </p>
      )}
    </div>
  );
}
