import { useEffect, useState } from 'react';
import { BookOpen, Loader2 } from 'lucide-react';
import type { AppLanguage } from '../types/quiz';
import { UI_COPY } from '../utils/i18n';

interface GeneratingOverlayProps {
  lang: AppLanguage;
  title: string;
  sourceLabel: string;
  questionCount: number;
  onCancel: () => void;
}

export function GeneratingOverlay({
  lang,
  title,
  sourceLabel,
  questionCount,
  onCancel,
}: GeneratingOverlayProps) {
  const t = UI_COPY[lang];
  const stages = t.genStages;
  const [stageIndex, setStageIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setStageIndex((prev) => (prev < stages.length - 1 ? prev + 1 : prev));
    }, 3200);
    return () => window.clearInterval(timer);
  }, [stages.length]);

  return (
    <section
      aria-live="polite"
      className="mx-auto max-w-[640px] px-5 py-20 sm:px-8"
    >
      <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-8 text-center sm:p-10">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-cobalt-tint)] text-[var(--color-cobalt)]">
          <BookOpen className="h-5 w-5" aria-hidden="true" />
        </div>

        <p className="text-xs font-medium text-[var(--color-ink-soft)]">
          {sourceLabel} · <span className="font-mono tabular-nums">{questionCount}</span>{' '}
          {lang === 'ar' ? 'سؤال' : 'questions'}
        </p>

        <h1
          className="mt-2 text-2xl font-semibold tracking-tight text-[var(--color-ink)] sm:text-[28px]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {title || t.genPreparing}
        </h1>

        <div className="mt-6 flex items-center justify-center gap-2.5 text-sm text-[var(--color-ink-muted)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--color-cobalt)]" aria-hidden="true" />
          <span>{stages[stageIndex]}</span>
        </div>

        <div className="mt-7 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-subtle)]">
          <div
            className="h-full rounded-full bg-[var(--color-cobalt)] transition-all duration-700 ease-out"
            style={{ width: `${((stageIndex + 1) / stages.length) * 90}%` }}
          />
        </div>

        <p className="mt-5 text-xs text-[var(--color-ink-soft)]">
          {t.genHint}
        </p>

        <button
          type="button"
          onClick={onCancel}
          className="mt-6 rounded-lg border border-[var(--color-line)] px-4 py-2 text-sm font-medium text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-line-strong)] hover:text-[var(--color-ink)]"
        >
          {t.genCancel}
        </button>
      </div>
    </section>
  );
}
