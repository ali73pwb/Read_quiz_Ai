import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  Volume2,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  QuizQuestion,
  QuizSet,
  ShortAnswerGrade,
  UserAnswer,
} from '../types/quiz';
import {
  evaluateObjectiveAnswer,
  hasDraftResponse,
  scoreShortAnswerLocally,
} from '../utils/quizLogic';
import { getDifficultyLabel, getFormatLabel, UI_COPY } from '../utils/i18n';
import {
  matchBooleanBySpeech,
  matchOptionBySpeech,
  mergeTranscriptText,
} from '../utils/voiceInputLogic';
import { VoiceAnswerBar } from './VoiceAnswerBar';
import { VoiceAnswerRecorder } from './VoiceAnswerRecorder';

interface QuizPlayerProps {
  lang: AppLanguage;
  quiz: QuizSet;
  answers: Record<string, UserAnswer>;
  currentIndex: number;
  onIndexChange: (index: number) => void;
  onUpdateAnswer: (questionId: string, answer: UserAnswer) => void;
  onFinish: () => void;
  onExit: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function QuizPlayer({
  lang,
  quiz,
  answers,
  currentIndex,
  onIndexChange,
  onUpdateAnswer,
  onFinish,
  onExit,
}: QuizPlayerProps) {
  const t = UI_COPY[lang];
  const PrevIcon = lang === 'ar' ? ArrowRight : ArrowLeft;
  const NextIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  const [isGrading, setIsGrading] = useState(false);
  const [gradeError, setGradeError] = useState<string | null>(null);
  const [showSource, setShowSource] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(quiz.answerDisplayMode === 'voice');
  const [autoPlayVoice, setAutoPlayVoice] = useState(false);
  const [voiceHeardText, setVoiceHeardText] = useState<string | null>(null);
  const [voiceNoMatch, setVoiceNoMatch] = useState(false);

  const total = quiz.questions.length;
  const question: QuizQuestion = quiz.questions[currentIndex];
  const answer = answers[question.id] ?? {
    questionId: question.id,
    isChecked: false,
    isCorrect: false,
    isBookmarked: false,
  };

  const isInstant = quiz.studyMode === 'instant';
  const showFeedback = isInstant && answer.isChecked;
  const isLast = currentIndex === total - 1;
  const canCheck = hasDraftResponse(question, answer);
  const answeredCount = quiz.questions.filter((q) => hasDraftResponse(q, answers[q.id])).length;

  useEffect(() => {
    setGradeError(null);
    setShowSource(false);
    setVoiceOpen(quiz.answerDisplayMode === 'voice');
    setAutoPlayVoice(false);
    setVoiceHeardText(null);
    setVoiceNoMatch(false);
  }, [currentIndex, quiz.answerDisplayMode]);

  function handleSelectOption(optionIdx: number) {
    if (showFeedback) return;
    onUpdateAnswer(question.id, {
      ...answer,
      questionId: question.id,
      selectedOptionIndex: optionIdx,
      isChecked: false,
    });
  }

  function handleSelectBoolean(value: boolean) {
    if (showFeedback) return;
    onUpdateAnswer(question.id, {
      ...answer,
      questionId: question.id,
      selectedBoolean: value,
      isChecked: false,
    });
  }

  function handleShortTextChange(value: string) {
    if (showFeedback) return;
    setGradeError(null);
    onUpdateAnswer(question.id, {
      ...answer,
      questionId: question.id,
      shortAnswerText: value,
      isChecked: false,
      shortAnswerGrade: undefined,
    });
  }

  function handleVoiceTranscript(transcript: string) {
    if (showFeedback) return;
    setVoiceHeardText(transcript);
    setVoiceNoMatch(false);

    if (question.type === 'short_answer') {
      const merged = mergeTranscriptText(answer.shortAnswerText ?? '', transcript);
      handleShortTextChange(merged);
      return;
    }

    if (question.type === 'multiple_choice') {
      const idx = matchOptionBySpeech(transcript, question.options ?? [], lang);
      if (idx !== null) {
        handleSelectOption(idx);
      } else {
        setVoiceNoMatch(true);
      }
      return;
    }

    if (question.type === 'true_false') {
      const val = matchBooleanBySpeech(transcript);
      if (val !== null) {
        handleSelectBoolean(val);
      } else {
        setVoiceNoMatch(true);
      }
    }
  }

  function handleToggleBookmark() {
    onUpdateAnswer(question.id, {
      ...answer,
      questionId: question.id,
      isBookmarked: !answer.isBookmarked,
    });
  }

  async function handleCheckAnswer() {
    if (!canCheck || answer.isChecked || isGrading) return;

    if (question.type === 'short_answer') {
      const responseText = (answer.shortAnswerText ?? '').trim();
      setGradeError(null);

      if (quiz.sourceType === 'sample') {
        const grade = scoreShortAnswerLocally(question, responseText);
        onUpdateAnswer(question.id, {
          ...answer,
          questionId: question.id,
          shortAnswerGrade: grade,
          isChecked: true,
          isCorrect: grade.isCorrect,
        });
        return;
      }

      setIsGrading(true);
      try {
        const res = await fetch('/api/grade-short-answer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: question.prompt,
            referenceAnswer: question.referenceAnswer,
            keyPoints: question.keyPoints,
            sourceExcerpt: question.sourceExcerpt,
            userAnswer: responseText,
            language: lang,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Could not grade your answer.');
        }
        const grade: ShortAnswerGrade = {
          isCorrect: Boolean(data.isCorrect),
          score: Number(data.score) || 0,
          feedback: String(data.feedback ?? ''),
          keyPointsHit: Array.isArray(data.keyPointsHit) ? data.keyPointsHit : [],
          keyPointsMissed: Array.isArray(data.keyPointsMissed) ? data.keyPointsMissed : [],
        };
        onUpdateAnswer(question.id, {
          ...answer,
          questionId: question.id,
          shortAnswerGrade: grade,
          isChecked: true,
          isCorrect: grade.isCorrect,
        });
      } catch (err) {
        setGradeError(
          err instanceof Error ? err.message : 'Unable to grade answer right now.'
        );
      } finally {
        setIsGrading(false);
      }
      return;
    }

    const isCorrect = evaluateObjectiveAnswer(question, answer);
    onUpdateAnswer(question.id, {
      ...answer,
      questionId: question.id,
      isChecked: true,
      isCorrect,
    });
  }

  function handleNextOrFinish() {
    if (isLast) {
      onFinish();
    } else {
      onIndexChange(currentIndex + 1);
    }
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'INPUT' ||
        target?.isContentEditable;
      if (isTyping) return;

      if (question.type === 'multiple_choice' && !showFeedback) {
        const keyNum = Number(event.key);
        if (keyNum >= 1 && keyNum <= (question.options?.length ?? 0)) {
          event.preventDefault();
          handleSelectOption(keyNum - 1);
          return;
        }
      }

      if (question.type === 'true_false' && !showFeedback) {
        if (event.key.toLowerCase() === 't') {
          event.preventDefault();
          handleSelectBoolean(true);
          return;
        }
        if (event.key.toLowerCase() === 'f') {
          event.preventDefault();
          handleSelectBoolean(false);
          return;
        }
      }

      if (event.key === 'Enter') {
        event.preventDefault();
        if (isInstant && !answer.isChecked && canCheck) {
          void handleCheckAnswer();
        } else if (!isInstant || answer.isChecked) {
          handleNextOrFinish();
        }
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const progressPct = total > 0 ? ((currentIndex + 1) / total) * 100 : 0;

  return (
    <main className="mx-auto max-w-[820px] px-5 pb-16 pt-6 sm:px-8">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[var(--color-ink)]">
            {quiz.title}
          </p>
          <p className="mt-0.5 text-xs text-[var(--color-ink-soft)]">
            <span>{t.questionOf(currentIndex + 1, total)}</span>
            <span aria-hidden="true"> · </span>
            <span>{getDifficultyLabel(quiz.difficulty, lang)}</span>
            <span aria-hidden="true"> · </span>
            <span>{isInstant ? t.studyInstant : t.studyExam}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onExit}
          className="shrink-0 whitespace-nowrap rounded-lg border border-[var(--color-line)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-line-strong)] hover:text-[var(--color-ink)]"
        >
          {t.exitQuiz}
        </button>
      </div>

      <div
        className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-subtle)]"
        role="progressbar"
        aria-valuenow={Math.round(progressPct)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Quiz progress"
      >
        <div
          className="h-full rounded-full bg-[var(--color-cobalt)] transition-all duration-300 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <article className="mt-5 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-5 sm:p-7">
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs font-medium text-[var(--color-ink-soft)]">
            <span>{question.topic}</span>
            {question.pageRef && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="font-mono tabular-nums">{question.pageRef}</span>
              </>
            )}
            <span aria-hidden="true"> · </span>
            <span>{getFormatLabel(question.type, lang)}</span>
          </p>

          <button
            type="button"
            onClick={handleToggleBookmark}
            aria-pressed={Boolean(answer.isBookmarked)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
              answer.isBookmarked
                ? 'bg-[var(--color-amber-tint)] text-[var(--color-amber)]'
                : 'text-[var(--color-ink-soft)] hover:bg-[var(--color-subtle)] hover:text-[var(--color-ink)]'
            }`}
          >
            <Bookmark
              className="h-3.5 w-3.5"
              fill={answer.isBookmarked ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
            <span>{answer.isBookmarked ? t.flagged : t.flag}</span>
          </button>
        </div>

        <h1
          className={`mt-3 font-medium tracking-tight text-[var(--color-ink)] ${
            lang === 'ar'
              ? 'text-[22px] leading-[1.45] sm:text-[26px]'
              : 'text-[21px] leading-[1.32] sm:text-[24px]'
          }`}
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {question.prompt}
        </h1>

        <div className="mt-5">
          {question.type === 'multiple_choice' && (
            <>
              <div className="space-y-2" role="radiogroup" aria-label={t.formatLabel}>
              {(question.options ?? []).map((opt, idx) => {
                const isSelected = answer.selectedOptionIndex === idx;
                const isRightOption = idx === question.correctAnswerIndex;

                let stateClasses =
                  'border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-line-strong)] hover:bg-[var(--color-subtle)]/40';
                if (showFeedback) {
                  if (isRightOption) {
                    stateClasses =
                      'border-[var(--color-correct)] bg-[var(--color-correct-tint)] text-[var(--color-ink)]';
                  } else if (isSelected && !isRightOption) {
                    stateClasses =
                      'border-[var(--color-incorrect)] bg-[var(--color-incorrect-tint)] text-[var(--color-ink)]';
                  } else {
                    stateClasses =
                      'border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink-soft)]';
                  }
                } else if (isSelected) {
                  stateClasses =
                    'border-[var(--color-cobalt)] bg-[var(--color-cobalt-tint)] text-[var(--color-ink)]';
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={showFeedback}
                    onClick={() => handleSelectOption(idx)}
                    className={`flex w-full items-start gap-3.5 rounded-lg border px-4 py-2.5 text-start text-[15px] leading-snug transition-colors disabled:cursor-default ${stateClasses}`}
                  >
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-medium ${
                        showFeedback && isRightOption
                          ? 'bg-[var(--color-correct-solid)] text-white'
                          : showFeedback && isSelected && !isRightOption
                          ? 'bg-[var(--color-incorrect-solid)] text-white'
                          : isSelected
                          ? 'bg-[var(--color-cobalt-solid)] text-[var(--color-cobalt-solid-text)]'
                          : 'bg-[var(--color-subtle)] text-[var(--color-ink-muted)]'
                      }`}
                    >
                      {showFeedback && isRightOption ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : showFeedback && isSelected && !isRightOption ? (
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        OPTION_LETTERS[idx]
                      )}
                    </span>
                    <span className="flex-1">{opt}</span>
                    {showFeedback && isRightOption && (
                      <span className="shrink-0 text-xs font-semibold text-[var(--color-correct)]">
                        {t.correct}
                      </span>
                    )}
                    {showFeedback && isSelected && !isRightOption && (
                      <span className="shrink-0 text-xs font-semibold text-[var(--color-incorrect)]">
                        {t.yourChoice}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {!showFeedback && (
              <div className="mt-3 border-t border-[var(--color-line)]/70 pt-3">
                <VoiceAnswerRecorder
                  key={`${question.id}-mc-rec`}
                  lang={lang}
                  compact
                  hint={t.voiceAnswerChoiceHint}
                  onTranscript={(transcript) => handleVoiceTranscript(transcript)}
                />
                {voiceHeardText && (
                  <p className="mt-1.5 text-xs text-[var(--color-ink-muted)]">
                    <span className="font-semibold text-[var(--color-ink)]">
                      {t.voiceHeardPrefix}{' '}
                    </span>
                    “{voiceHeardText}”
                    {voiceNoMatch && (
                      <span className="ms-1.5 text-[var(--color-amber)]">
                        — {t.voiceNoMatchHint}
                      </span>
                    )}
                  </p>
                )}
              </div>
            )}
            </>
          )}

          {question.type === 'true_false' && (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup">
              {[
                { label: t.trueLabel, value: true, hint: 'T' },
                { label: t.falseLabel, value: false, hint: 'F' },
              ].map((item) => {
                const isSelected = answer.selectedBoolean === item.value;
                const isRight = question.correctBoolean === item.value;

                let stateClasses =
                  'border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-line-strong)] hover:bg-[var(--color-subtle)]/40';
                if (showFeedback) {
                  if (isRight) {
                    stateClasses =
                      'border-[var(--color-correct)] bg-[var(--color-correct-tint)] text-[var(--color-ink)]';
                  } else if (isSelected && !isRight) {
                    stateClasses =
                      'border-[var(--color-incorrect)] bg-[var(--color-incorrect-tint)] text-[var(--color-ink)]';
                  } else {
                    stateClasses =
                      'border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink-soft)]';
                  }
                } else if (isSelected) {
                  stateClasses =
                    'border-[var(--color-cobalt)] bg-[var(--color-cobalt-tint)] text-[var(--color-ink)]';
                }

                return (
                  <button
                    key={item.hint}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={showFeedback}
                    onClick={() => handleSelectBoolean(item.value)}
                    className={`flex items-center justify-between gap-3 rounded-lg border px-5 py-4 text-start text-[15px] font-medium transition-colors disabled:cursor-default ${stateClasses}`}
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-md font-mono text-xs font-medium ${
                          showFeedback && isRight
                            ? 'bg-[var(--color-correct-solid)] text-white'
                            : showFeedback && isSelected && !isRight
                            ? 'bg-[var(--color-incorrect-solid)] text-white'
                            : isSelected
                            ? 'bg-[var(--color-cobalt-solid)] text-[var(--color-cobalt-solid-text)]'
                            : 'bg-[var(--color-subtle)] text-[var(--color-ink-muted)]'
                        }`}
                      >
                        {item.hint}
                      </span>
                      <span>{item.label}</span>
                    </span>
                    {showFeedback && isRight && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-correct)]">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        {t.correct}
                      </span>
                    )}
                    {showFeedback && isSelected && !isRight && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-incorrect)]">
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        {t.incorrect}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {!showFeedback && (
              <div className="mt-3 border-t border-[var(--color-line)]/70 pt-3">
                <VoiceAnswerRecorder
                  key={`${question.id}-tf-rec`}
                  lang={lang}
                  compact
                  hint={t.voiceAnswerBoolHint}
                  onTranscript={(transcript) => handleVoiceTranscript(transcript)}
                />
                {voiceHeardText && (
                  <p className="mt-1.5 text-xs text-[var(--color-ink-muted)]">
                    <span className="font-semibold text-[var(--color-ink)]">
                      {t.voiceHeardPrefix}{' '}
                    </span>
                    “{voiceHeardText}”
                    {voiceNoMatch && (
                      <span className="ms-1.5 text-[var(--color-amber)]">
                        — {t.voiceNoMatchHint}
                      </span>
                    )}
                  </p>
                )}
              </div>
            )}
            </>
          )}

          {question.type === 'short_answer' && (
            <div className="space-y-3">
              {!showFeedback && (
                <VoiceAnswerRecorder
                  key={`${question.id}-sa-rec`}
                  lang={lang}
                  hint={t.voiceAnswerShortHint}
                  onTranscript={(transcript) => handleVoiceTranscript(transcript)}
                />
              )}
              <div>
                <label
                  htmlFor="short-answer-input"
                  className="mb-2 block text-xs font-medium text-[var(--color-ink-muted)]"
                >
                  {t.yourResponse}
                </label>
                <textarea
                  id="short-answer-input"
                  rows={4}
                  disabled={showFeedback}
                  value={answer.shortAnswerText ?? ''}
                  onChange={(e) => handleShortTextChange(e.target.value)}
                  placeholder={t.shortPlaceholder}
                  className="w-full resize-y rounded-lg border border-[var(--color-line)] bg-[var(--color-subtle)]/40 p-3.5 text-[15px] leading-relaxed text-[var(--color-ink)] placeholder:text-[var(--color-ink-soft)] focus:border-[var(--color-cobalt)] focus:bg-[var(--color-surface)] focus:outline-none disabled:opacity-80"
                />
              </div>
              {gradeError && (
                <p role="alert" className="text-xs text-[var(--color-incorrect)]">
                  {gradeError}
                </p>
              )}
              {!isInstant && (
                <p className="text-xs text-[var(--color-ink-soft)]">
                  {t.examShortNote}
                </p>
              )}
            </div>
          )}
        </div>

        {showFeedback && (
          <div
            className={`mt-5 rounded-lg border p-4 ${
              answer.isCorrect
                ? 'border-[var(--color-correct)]/30 bg-[var(--color-correct-tint)]/60'
                : 'border-[var(--color-incorrect)]/25 bg-[var(--color-incorrect-tint)]/60'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <p
                className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                  answer.isCorrect ? 'text-[var(--color-correct)]' : 'text-[var(--color-incorrect)]'
                }`}
              >
                {answer.isCorrect ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    {t.correct}
                  </>
                ) : (
                  <>
                    <X className="h-4 w-4" aria-hidden="true" />
                    {t.incorrect}
                  </>
                )}
              </p>
              <div className="flex items-center gap-2">
                {question.type === 'short_answer' && answer.shortAnswerGrade && (
                  <span className="font-mono text-xs font-medium tabular-nums text-[var(--color-ink-muted)]">
                    {t.scoreLabel} {answer.shortAnswerGrade.score}%
                  </span>
                )}
                <button
                  type="button"
                  aria-pressed={voiceOpen}
                  onClick={() => {
                    if (!voiceOpen) {
                      setAutoPlayVoice(true);
                      setVoiceOpen(true);
                    } else {
                      setAutoPlayVoice(false);
                      setVoiceOpen(false);
                    }
                  }}
                  className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                    voiceOpen
                      ? 'border-[var(--color-cobalt)] bg-[var(--color-cobalt-tint)] text-[var(--color-cobalt)]'
                      : 'border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink-muted)] hover:border-[var(--color-line-strong)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{voiceOpen ? t.voiceHidePlayerBtn : t.voiceReadAnswerBtn}</span>
                </button>
              </div>
            </div>

            {voiceOpen && (
              <div className="mt-3">
                <VoiceAnswerBar
                  key={`${question.id}-voice`}
                  lang={lang}
                  compact
                  autoPlayOnMount={autoPlayVoice}
                  text={[
                    question.type === 'short_answer' && question.referenceAnswer
                      ? `${t.modelAnswer} ${question.referenceAnswer}`
                      : '',
                    question.explanation,
                  ]
                    .filter(Boolean)
                    .join(' — ')}
                />
              </div>
            )}

            {question.type === 'short_answer' && answer.shortAnswerGrade && (
              <div className="mt-2 space-y-2 text-sm text-[var(--color-ink)]">
                <p>{answer.shortAnswerGrade.feedback}</p>
                {answer.shortAnswerGrade.keyPointsMissed.length > 0 && (
                  <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
                    <span className="font-semibold text-[var(--color-ink)]">
                      {t.missedPoints}{' '}
                    </span>
                    {answer.shortAnswerGrade.keyPointsMissed.join(' · ')}
                  </p>
                )}
                {question.referenceAnswer && (
                  <p className="border-t border-[var(--color-line)] pt-2 text-xs leading-relaxed text-[var(--color-ink-muted)]">
                    <span className="font-semibold text-[var(--color-ink)]">
                      {t.modelAnswer}{' '}
                    </span>
                    {question.referenceAnswer}
                  </p>
                )}
              </div>
            )}

            <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink)]">
              {question.explanation}
            </p>

            {question.sourceExcerpt && (
              <div className="mt-3 border-t border-[var(--color-line)] pt-2.5">
                <button
                  type="button"
                  onClick={() => setShowSource((prev) => !prev)}
                  aria-expanded={showSource}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink-muted)] transition-colors hover:text-[var(--color-ink)]"
                >
                  <span>
                    {showSource ? t.hideSource : t.viewSource}
                    {question.pageRef ? ` (${question.pageRef})` : ''}
                  </span>
                  {showSource ? (
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
                {showSource && (
                  <blockquote className="mt-2 rounded-md border border-[var(--color-line)] bg-[var(--color-surface)] px-3.5 py-2.5 text-xs italic leading-relaxed text-[var(--color-ink-muted)]">
                    “{question.sourceExcerpt}”
                  </blockquote>
                )}
              </div>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-line)] pt-4">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => onIndexChange(currentIndex - 1)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--color-line)] px-4 py-2 text-sm font-medium text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-line-strong)] hover:text-[var(--color-ink)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <PrevIcon className="h-4 w-4" aria-hidden="true" />
            <span>{t.previous}</span>
          </button>

          <div className="flex items-center gap-2.5">
            {isInstant && !answer.isChecked ? (
              <>
                <button
                  type="button"
                  onClick={handleNextOrFinish}
                  className="whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium text-[var(--color-ink-soft)] transition-colors hover:text-[var(--color-ink)]"
                >
                  {isLast ? t.skipFinish : t.skip}
                </button>
                <button
                  type="button"
                  disabled={!canCheck || isGrading}
                  onClick={() => void handleCheckAnswer()}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[var(--color-cobalt-solid)] px-5 py-2 text-sm font-semibold text-[var(--color-cobalt-solid-text)] transition-colors hover:bg-[var(--color-cobalt-solid-hover)] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {isGrading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  <span>{isGrading ? t.checking : t.checkAnswer}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleNextOrFinish}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[var(--color-cobalt-solid)] px-5 py-2 text-sm font-semibold text-[var(--color-cobalt-solid-text)] transition-colors hover:bg-[var(--color-cobalt-solid-hover)]"
              >
                <span>{isLast ? t.finishQuiz : t.nextQuestion}</span>
                <NextIcon className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </article>

      <nav
        aria-label="Question navigator"
        className="mt-5 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {quiz.questions.map((q, idx) => {
            const ans = answers[q.id];
            const isActive = idx === currentIndex;
            const answered = hasDraftResponse(q, ans);

            let classes =
              'border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink-soft)] hover:border-[var(--color-line-strong)]';
            if (isInstant && ans?.isChecked) {
              classes = ans.isCorrect
                ? 'border-[var(--color-correct)]/40 bg-[var(--color-correct-tint)] text-[var(--color-correct)]'
                : 'border-[var(--color-incorrect)]/40 bg-[var(--color-incorrect-tint)] text-[var(--color-incorrect)]';
            } else if (answered) {
              classes =
                'border-[var(--color-cobalt)]/40 bg-[var(--color-cobalt-tint)] text-[var(--color-cobalt)]';
            }
            if (isActive) {
              classes += ' ring-2 ring-[var(--color-cobalt)] ring-offset-1';
            }

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => onIndexChange(idx)}
                aria-label={`${idx + 1}${ans?.isBookmarked ? ` (${t.flagged})` : ''}`}
                aria-current={isActive ? 'step' : undefined}
                className={`relative flex h-8 w-8 items-center justify-center rounded-md border font-mono text-xs font-medium tabular-nums transition-colors ${classes}`}
              >
                {idx + 1}
                {ans?.isBookmarked && (
                  <Bookmark
                    className="absolute -end-1 -top-1 h-3 w-3 text-[var(--color-amber)]"
                    fill="currentColor"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-[var(--color-ink-soft)]">
          {t.answeredCount(answeredCount, total)}
        </p>
      </nav>
    </main>
  );
}
