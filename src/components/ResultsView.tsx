import { useState } from 'react';
import {
  Bookmark,
  Check,
  Loader2,
  Minus,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
import type { AppLanguage, QuizAttempt, QuizQuestion } from '../types/quiz';
import {
  calculateQuizResults,
  formatDuration,
  getMissedQuestions,
} from '../utils/quizLogic';
import { getDifficultyLabel, UI_COPY } from '../utils/i18n';
import { VoiceAnswerBar } from './VoiceAnswerBar';

interface ResultsViewProps {
  lang: AppLanguage;
  attempt: QuizAttempt;
  onRetryMissed: (missedQuestions: QuizQuestion[]) => void;
  onRetakeFull: () => void;
  onNewQuiz: () => void;
  onOpenLibrary: () => void;
}

type ReviewFilter = 'all' | 'missed' | 'flagged' | 'correct';

export function ResultsView({
  lang,
  attempt,
  onRetryMissed,
  onRetakeFull,
  onNewQuiz,
  onOpenLibrary,
}: ResultsViewProps) {
  const t = UI_COPY[lang];
  const [filter, setFilter] = useState<ReviewFilter>('all');
  const [deeperMap, setDeeperMap] = useState<Record<string, string>>({});
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({});
  const [errorMap, setErrorMap] = useState<Record<string, string>>({});
  const [voiceOpenMap, setVoiceOpenMap] = useState<Record<string, boolean>>({});
  const [voiceAutoMap, setVoiceAutoMap] = useState<Record<string, boolean>>({});
  const defaultVoiceOpen = attempt.quiz.answerDisplayMode === 'voice';

  const { topicStats } = calculateQuizResults(attempt.quiz.questions, attempt.answers);
  const missedQuestions = getMissedQuestions(attempt.quiz.questions, attempt.answers);
  const flaggedCount = attempt.quiz.questions.filter(
    (q) => attempt.answers[q.id]?.isBookmarked
  ).length;

  const headlineCopy =
    attempt.percentage >= 85
      ? t.scoreHeadlineHigh
      : attempt.percentage >= 65
      ? t.scoreHeadlineMid
      : t.scoreHeadlineLow;

  const filteredQuestions = attempt.quiz.questions.filter((q) => {
    const ans = attempt.answers[q.id];
    if (filter === 'missed') return !ans?.isChecked || !ans?.isCorrect;
    if (filter === 'correct') return Boolean(ans?.isChecked && ans?.isCorrect);
    if (filter === 'flagged') return Boolean(ans?.isBookmarked);
    return true;
  });

  function formatCorrectAnswer(q: QuizQuestion): string {
    if (q.type === 'multiple_choice' && q.options && typeof q.correctAnswerIndex === 'number') {
      return q.options[q.correctAnswerIndex] ?? '';
    }
    if (q.type === 'true_false') {
      return q.correctBoolean ? t.trueLabel : t.falseLabel;
    }
    return q.referenceAnswer ?? '';
  }

  function formatUserAnswer(q: QuizQuestion): string {
    const ans = attempt.answers[q.id];
    if (!ans) return t.skipped;
    if (q.type === 'multiple_choice') {
      if (typeof ans.selectedOptionIndex !== 'number') return t.skipped;
      return q.options?.[ans.selectedOptionIndex] ?? t.skipped;
    }
    if (q.type === 'true_false') {
      if (typeof ans.selectedBoolean !== 'boolean') return t.skipped;
      return ans.selectedBoolean ? t.trueLabel : t.falseLabel;
    }
    return ans.shortAnswerText?.trim() || t.skipped;
  }

  async function handleExplainDeeper(q: QuizQuestion) {
    if (deeperMap[q.id] || loadingMap[q.id]) return;
    setLoadingMap((prev) => ({ ...prev, [q.id]: true }));
    setErrorMap((prev) => ({ ...prev, [q.id]: '' }));

    try {
      const res = await fetch('/api/explain-deeper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: q.prompt,
          correctAnswer: formatCorrectAnswer(q),
          explanation: q.explanation,
          sourceExcerpt: q.sourceExcerpt,
          language: lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not load a deeper explanation.');
      }
      setDeeperMap((prev) => ({ ...prev, [q.id]: String(data.explanation) }));
    } catch (err) {
      setErrorMap((prev) => ({
        ...prev,
        [q.id]: err instanceof Error ? err.message : 'Unable to fetch explanation.',
      }));
    } finally {
      setLoadingMap((prev) => ({ ...prev, [q.id]: false }));
    }
  }

  return (
    <main className="mx-auto max-w-[920px] px-5 pb-20 pt-10 sm:px-8">
      <section className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-7 sm:p-9">
        <p className="text-xs font-medium text-[var(--color-ink-soft)]">
          {attempt.title} · {getDifficultyLabel(attempt.difficulty, lang)} ·{' '}
          <span className="font-mono tabular-nums">{formatDuration(attempt.durationSeconds)}</span>
        </p>

        <div className="mt-4 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="min-w-0">
            <div className="flex items-baseline gap-3">
              <h1
                className="text-5xl font-semibold tracking-tight text-[var(--color-ink)] sm:text-6xl"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                <span className="tabular-nums">
                  {attempt.correctCount}/{attempt.totalQuestions}
                </span>
              </h1>
              <span className="font-mono text-xl font-medium tabular-nums text-[var(--color-cobalt)]">
                {attempt.percentage}%
              </span>
            </div>
            <p className="mt-2 max-w-[42ch] text-[15px] text-[var(--color-ink-muted)]">
              {headlineCopy}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
            {missedQuestions.length > 0 && (
              <button
                type="button"
                onClick={() => onRetryMissed(missedQuestions)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--color-cobalt-solid)] px-4 py-2.5 text-sm font-semibold text-[var(--color-cobalt-solid-text)] transition-colors hover:bg-[var(--color-cobalt-solid-hover)]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{t.retryMissed(missedQuestions.length)}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onRetakeFull}
              className="whitespace-nowrap rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-2.5 text-sm font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-line-strong)] hover:bg-[var(--color-subtle)]/40"
            >
              {t.retakeQuiz}
            </button>
            <button
              type="button"
              onClick={onNewQuiz}
              className="whitespace-nowrap rounded-lg px-3.5 py-2.5 text-sm font-medium text-[var(--color-ink-muted)] transition-colors hover:text-[var(--color-ink)]"
            >
              {t.newChapter}
            </button>
          </div>
        </div>

        <div className="mt-7 grid grid-cols-3 gap-4 border-t border-[var(--color-line)] pt-5">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs text-[var(--color-ink-soft)]">
              <Check className="h-3.5 w-3.5 text-[var(--color-correct)]" aria-hidden="true" />
              <span>{t.correct}</span>
            </p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--color-ink)]">
              {attempt.correctCount}
            </p>
          </div>
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs text-[var(--color-ink-soft)]">
              <X className="h-3.5 w-3.5 text-[var(--color-incorrect)]" aria-hidden="true" />
              <span>{t.incorrect}</span>
            </p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--color-ink)]">
              {attempt.incorrectCount}
            </p>
          </div>
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs text-[var(--color-ink-soft)]">
              <Minus className="h-3.5 w-3.5 text-[var(--color-ink-soft)]" aria-hidden="true" />
              <span>{t.skipped}</span>
            </p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--color-ink)]">
              {attempt.skippedCount}
            </p>
          </div>
        </div>

        {topicStats.length > 0 && (
          <div className="mt-7 border-t border-[var(--color-line)] pt-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-sm font-semibold text-[var(--color-ink)]">
                {t.accuracyByTopic}
              </h2>
              <button
                type="button"
                onClick={onOpenLibrary}
                className="text-xs font-medium text-[var(--color-cobalt)] transition-colors hover:text-[var(--color-cobalt-hover)]"
              >
                {t.savedToLibrary}
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-x-8 gap-y-3.5 sm:grid-cols-2">
              {topicStats.map((stat) => (
                <div key={stat.topic}>
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="truncate font-medium text-[var(--color-ink)]">
                      {stat.topic}
                    </span>
                    <span className="shrink-0 font-mono tabular-nums text-[var(--color-ink-soft)]">
                      {stat.correct}/{stat.total} · {stat.percentage}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-subtle)]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        stat.percentage >= 80
                          ? 'bg-[var(--color-correct)]'
                          : stat.percentage >= 50
                          ? 'bg-[var(--color-amber)]'
                          : 'bg-[var(--color-incorrect)]'
                      }`}
                      style={{ width: `${stat.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="mt-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <h2
            className="text-xl font-semibold text-[var(--color-ink)]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {t.reviewTitle}
          </h2>

          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[var(--color-subtle)] p-1">
            {(
              [
                { key: 'all', label: t.filterAll(attempt.totalQuestions) },
                { key: 'missed', label: t.filterMissed(missedQuestions.length) },
                { key: 'correct', label: t.filterCorrect(attempt.correctCount) },
                { key: 'flagged', label: t.filterFlagged(flaggedCount) },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                aria-pressed={filter === tab.key}
                onClick={() => setFilter(tab.key)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium tabular-nums transition-colors ${
                  filter === tab.key
                    ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {filteredQuestions.length === 0 ? (
            <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-8 text-center text-sm text-[var(--color-ink-muted)]">
              {t.noFilterMatch}
            </div>
          ) : (
            filteredQuestions.map((q) => {
              const originalIndex = attempt.quiz.questions.findIndex((item) => item.id === q.id);
              const ans = attempt.answers[q.id];
              const isRight = Boolean(ans?.isChecked && ans?.isCorrect);
              const isSkipped = !ans || formatUserAnswer(q) === t.skipped;

              return (
                <article
                  key={q.id}
                  className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-medium text-[var(--color-ink-soft)]">
                      <span className="font-mono tabular-nums">Q{originalIndex + 1}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{q.topic}</span>
                      {q.pageRef && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono tabular-nums">{q.pageRef}</span>
                        </>
                      )}
                    </p>
                    <div className="flex items-center gap-3 text-xs font-semibold">
                      {ans?.isBookmarked && (
                        <span className="inline-flex items-center gap-1 text-[var(--color-amber)]">
                          <Bookmark className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true" />
                          {t.flagged}
                        </span>
                      )}
                      {isRight ? (
                        <span className="inline-flex items-center gap-1 text-[var(--color-correct)]">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          {t.correct}
                        </span>
                      ) : isSkipped ? (
                        <span className="inline-flex items-center gap-1 text-[var(--color-ink-soft)]">
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          {t.skipped}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[var(--color-incorrect)]">
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          {t.incorrect}
                        </span>
                      )}
                    </div>
                  </div>

                  <h3
                    className="mt-3 text-lg font-medium leading-snug text-[var(--color-ink)]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {q.prompt}
                  </h3>

                  <div className="mt-4 space-y-1.5 text-sm">
                    <p className="text-[var(--color-ink-muted)]">
                      <span className="font-medium text-[var(--color-ink)]">
                        {t.yourAnswerLabel}{' '}
                      </span>
                      <span>{formatUserAnswer(q)}</span>
                    </p>
                    {!isRight && (
                      <p className="text-[var(--color-ink-muted)]">
                        <span className="font-medium text-[var(--color-correct)]">
                          {t.expectedAnswerLabel}{' '}
                        </span>
                        <span>{formatCorrectAnswer(q)}</span>
                      </p>
                    )}
                  </div>

                  <p className="mt-3.5 border-t border-[var(--color-line)] pt-3.5 text-sm leading-relaxed text-[var(--color-ink)]">
                    {q.explanation}
                  </p>

                  {q.sourceExcerpt && (
                    <blockquote className="mt-3 rounded-lg border border-[var(--color-line)] bg-[var(--color-subtle)]/45 px-3.5 py-2.5 text-xs italic leading-relaxed text-[var(--color-ink-muted)]">
                      “{q.sourceExcerpt}”
                    </blockquote>
                  )}

                  {(() => {
                    const isVoiceOpen =
                      voiceOpenMap[q.id] !== undefined ? voiceOpenMap[q.id] : defaultVoiceOpen;
                    const spokenText = [
                      `${t.expectedAnswerLabel} ${formatCorrectAnswer(q)}`,
                      q.explanation,
                      deeperMap[q.id] ?? '',
                    ]
                      .filter(Boolean)
                      .join('. ');

                    return (
                      <div className="mt-3.5 space-y-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            aria-pressed={isVoiceOpen}
                            onClick={() => {
                              const nextOpen = !isVoiceOpen;
                              setVoiceOpenMap((prev) => ({ ...prev, [q.id]: nextOpen }));
                              if (nextOpen) {
                                setVoiceAutoMap((prev) => ({ ...prev, [q.id]: true }));
                              }
                            }}
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                              isVoiceOpen
                                ? 'border-[var(--color-cobalt)] bg-[var(--color-cobalt-tint)] text-[var(--color-cobalt)]'
                                : 'border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink-muted)] hover:border-[var(--color-line-strong)] hover:text-[var(--color-ink)]'
                            }`}
                          >
                            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {isVoiceOpen ? t.voiceHidePlayerBtn : t.voiceReadAnswerBtn}
                            </span>
                          </button>

                          {!deeperMap[q.id] && (
                            <button
                              type="button"
                              disabled={Boolean(loadingMap[q.id])}
                              onClick={() => void handleExplainDeeper(q)}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-cobalt)] transition-colors hover:text-[var(--color-cobalt-hover)] disabled:opacity-60"
                            >
                              {loadingMap[q.id] && (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                              )}
                              <span>
                                {loadingMap[q.id] ? t.loadingExplain : t.explainFurther}
                              </span>
                            </button>
                          )}

                          {errorMap[q.id] && (
                            <span className="text-xs text-[var(--color-incorrect)]">
                              {errorMap[q.id]}
                            </span>
                          )}
                        </div>

                        {isVoiceOpen && (
                          <VoiceAnswerBar
                            lang={lang}
                            compact
                            autoPlayOnMount={Boolean(voiceAutoMap[q.id])}
                            text={spokenText}
                          />
                        )}

                        {deeperMap[q.id] && (
                          <div className="rounded-lg border border-[var(--color-cobalt)]/20 bg-[var(--color-cobalt-tint)]/60 p-3.5 text-sm leading-relaxed text-[var(--color-ink)]">
                            <p className="mb-1 text-xs font-semibold text-[var(--color-cobalt)]">
                              {t.deeperExplainTitle}
                            </p>
                            <p>{deeperMap[q.id]}</p>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </article>
              );
            })
          )}
        </div>
      </section>
    </main>
  );
}
