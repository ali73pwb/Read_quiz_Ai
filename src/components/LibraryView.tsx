import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import type { AppLanguage, QuizAttempt } from '../types/quiz';
import {
  computeLibrarySummary,
  filterLibraryAttempts,
  formatDuration,
} from '../utils/quizLogic';
import { getDifficultyLabel, UI_COPY } from '../utils/i18n';

const EMPTY_LIBRARY_IMAGE = '/src/assets/images/library_empty_books_1798230777581.jpg';

interface LibraryViewProps {
  lang: AppLanguage;
  attempts: QuizAttempt[];
  onReviewAttempt: (attempt: QuizAttempt) => void;
  onRetakeAttempt: (attempt: QuizAttempt) => void;
  onDeleteAttempt: (attemptId: string) => void;
  onStartNewQuiz: () => void;
}

export function LibraryView({
  lang,
  attempts,
  onReviewAttempt,
  onRetakeAttempt,
  onDeleteAttempt,
  onStartNewQuiz,
}: LibraryViewProps) {
  const t = UI_COPY[lang];
  const DirArrow = lang === 'ar' ? ArrowLeft : ArrowRight;

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'needs_review' | 'mastered'>('all');
  const [imgFailed, setImgFailed] = useState(false);

  const summary = computeLibrarySummary(attempts);
  const filtered = filterLibraryAttempts(attempts, query, statusFilter);

  function formatDate(iso: string): string {
    try {
      return new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : 'en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date(iso));
    } catch {
      return '';
    }
  }

  return (
    <main className="mx-auto max-w-[1040px] px-5 pb-20 pt-10 sm:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1
            className="text-3xl font-semibold tracking-tight text-[var(--color-ink)] sm:text-4xl"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {t.libraryTitle}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--color-ink-muted)]">
            {t.librarySubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={onStartNewQuiz}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--color-cobalt-solid)] px-4 py-2 text-sm font-semibold text-[var(--color-cobalt-solid-text)] transition-colors hover:bg-[var(--color-cobalt-solid-hover)]"
        >
          <span>{t.newChapterQuiz}</span>
          <DirArrow className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {attempts.length === 0 ? (
        <section className="mt-10 grid grid-cols-1 items-stretch overflow-hidden rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] md:grid-cols-12">
          <div className="md:col-span-5">
            {imgFailed ? (
              <div className="flex h-60 w-full items-center justify-center bg-[var(--color-subtle)] text-[var(--color-ink-soft)] md:h-full">
                <BookOpen className="h-10 w-10" aria-hidden="true" />
              </div>
            ) : (
              <img
                src={EMPTY_LIBRARY_IMAGE}
                alt={t.libraryTitle}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-60 w-full object-cover md:h-full"
              />
            )}
          </div>
          <div className="flex flex-col justify-center p-8 sm:p-10 md:col-span-7">
            <h2
              className="text-2xl font-semibold text-[var(--color-ink)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {t.emptyLibraryTitle}
            </h2>
            <p className="mt-2.5 max-w-[46ch] text-sm leading-relaxed text-[var(--color-ink-muted)]">
              {t.emptyLibraryBody}
            </p>
            <div className="mt-6">
              <button
                type="button"
                onClick={onStartNewQuiz}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-cobalt-solid)] px-5 py-2.5 text-sm font-semibold text-[var(--color-cobalt-solid-text)] transition-colors hover:bg-[var(--color-cobalt-solid-hover)]"
              >
                <span>{t.startFirstQuiz}</span>
                <DirArrow className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      ) : (
        <>
          <section className="mt-8 grid grid-cols-1 gap-4 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-6 sm:grid-cols-3">
            <div>
              <p className="text-xs text-[var(--color-ink-soft)]">{t.chaptersQuizzed}</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--color-ink)]">
                {summary.chaptersCount}
              </p>
            </div>
            <div className="sm:border-s sm:border-[var(--color-line)] sm:ps-6">
              <p className="text-xs text-[var(--color-ink-soft)]">{t.questionsAnswered}</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--color-ink)]">
                {summary.totalAnswered}
              </p>
            </div>
            <div className="sm:border-s sm:border-[var(--color-line)] sm:ps-6">
              <p className="text-xs text-[var(--color-ink-soft)]">{t.avgAccuracy}</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--color-ink)]">
                {summary.averageAccuracy}%
              </p>
            </div>
          </section>

          <div className="mt-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:max-w-[320px]">
              <Search
                className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-soft)]"
                aria-hidden="true"
              />
              <label htmlFor="library-search" className="sr-only">
                {t.searchPlaceholder}
              </label>
              <input
                id="library-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] py-2 pe-3 ps-9 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-soft)] focus:border-[var(--color-cobalt)] focus:outline-none"
              />
            </div>

            <div className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-subtle)] p-1">
              {(
                [
                  { key: 'all', label: t.libFilterAll },
                  { key: 'needs_review', label: t.libFilterNeeds },
                  { key: 'mastered', label: t.libFilterMastered },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={statusFilter === item.key}
                  onClick={() => setStatusFilter(item.key)}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    statusFilter === item.key
                      ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                      : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 divide-y divide-[var(--color-line)] overflow-hidden rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)]">
            {filtered.length === 0 ? (
              <p className="p-8 text-center text-sm text-[var(--color-ink-muted)]">
                {t.noSearchMatch}
              </p>
            ) : (
              filtered.map((attempt) => (
                <article
                  key={attempt.id}
                  className="flex flex-col justify-between gap-4 p-5 transition-colors hover:bg-[var(--color-subtle)]/40 sm:flex-row sm:items-center sm:p-6"
                >
                  <div className="min-w-0">
                    <h2
                      className="truncate text-lg font-semibold text-[var(--color-ink)]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {attempt.title}
                    </h2>
                    <p className="mt-1 text-xs text-[var(--color-ink-soft)]">
                      <span>{formatDate(attempt.completedAt)}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono tabular-nums">
                        {attempt.correctCount}/{attempt.totalQuestions}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span>{getDifficultyLabel(attempt.difficulty, lang)}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono tabular-nums">
                        {formatDuration(attempt.durationSeconds)}
                      </span>
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <span
                      className={`font-mono text-sm font-semibold tabular-nums ${
                        attempt.percentage >= 80
                          ? 'text-[var(--color-correct)]'
                          : attempt.percentage >= 50
                          ? 'text-[var(--color-amber)]'
                          : 'text-[var(--color-incorrect)]'
                      }`}
                    >
                      {attempt.percentage}%
                    </span>

                    <button
                      type="button"
                      onClick={() => onReviewAttempt(attempt)}
                      className="whitespace-nowrap rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-line-strong)]"
                    >
                      {t.reviewBtn}
                    </button>

                    <button
                      type="button"
                      onClick={() => onRetakeAttempt(attempt)}
                      aria-label={`${t.retakeBtn} ${attempt.title}`}
                      className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-cobalt)] transition-colors hover:border-[var(--color-cobalt)]/50 hover:bg-[var(--color-cobalt-tint)]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.retakeBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteAttempt(attempt.id)}
                      aria-label={`${t.deleteAria} ${attempt.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-ink-soft)] transition-colors hover:bg-[var(--color-incorrect-tint)] hover:text-[var(--color-incorrect)]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </>
      )}
    </main>
  );
}
