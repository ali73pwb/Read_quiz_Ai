import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent, RefObject } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  FileText,
  Upload,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  Difficulty,
  QuestionFormat,
  QuizConfig,
  StudyMode,
} from '../types/quiz';
import { getLocalizedSample, SAMPLE_CHAPTERS } from '../data/sampleChapters';
import type { SampleChapter } from '../data/sampleChapters';
import {
  deriveChapterTitle,
  formatFileSize,
  validatePastedText,
  validatePdfFile,
} from '../utils/quizLogic';
import { getDifficultyLabel, getFormatLabel, UI_COPY } from '../utils/i18n';
import { SafahatiTool } from './SafahatiTool';

const EDITORIAL_DESK_IMAGE = '/src/assets/images/chapter_desk_editorial_1798230779599.jpg';

interface HomeStudioProps {
  lang: AppLanguage;
  fileInputRef: RefObject<HTMLInputElement | null>;
  inputMode: 'pdf' | 'text';
  selectedFile: File | null;
  chapterTitle: string;
  magicReadyNotice: boolean;
  config: QuizConfig;
  errorMessage: string | null;
  onInputModeChange: (mode: 'pdf' | 'text') => void;
  onSelectPdfFile: (file: File | null, title?: string) => void;
  onChapterTitleChange: (title: string) => void;
  onDismissMagicNotice: () => void;
  onConfigChange: (next: QuizConfig) => void;
  onClearError: () => void;
  onGenerateFromPdf: (file: File, title: string) => void;
  onGenerateFromText: (text: string, title: string) => void;
  onLaunchSample: (sample: SampleChapter, studyMode: StudyMode) => void;
  onMagicPdfFromSafahati: (file: File, suggestedTitle: string) => void;
}

const QUESTION_COUNTS: Array<5 | 8 | 10 | 15> = [5, 8, 10, 15];
const DIFFICULTIES: Difficulty[] = ['foundational', 'intermediate', 'mastery'];
const FORMATS: QuestionFormat[] = ['mixed', 'multiple_choice', 'true_false', 'short_answer'];

export function HomeStudio({
  lang,
  fileInputRef,
  inputMode,
  selectedFile,
  chapterTitle,
  magicReadyNotice,
  config,
  errorMessage,
  onInputModeChange,
  onSelectPdfFile,
  onChapterTitleChange,
  onDismissMagicNotice,
  onConfigChange,
  onClearError,
  onGenerateFromPdf,
  onGenerateFromText,
  onLaunchSample,
  onMagicPdfFromSafahati,
}: HomeStudioProps) {
  const t = UI_COPY[lang];
  const DirArrow = lang === 'ar' ? ArrowLeft : ArrowRight;

  const [pastedText, setPastedText] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const dragDepthRef = useRef(0);

  const visibleError = localError || errorMessage;

  function acceptPdfFile(file: File) {
    const validationError = validatePdfFile(file);
    if (validationError) {
      setLocalError(validationError);
      return;
    }
    setLocalError(null);
    onClearError();
    onDismissMagicNotice();
    onInputModeChange('pdf');
    onSelectPdfFile(file, deriveChapterTitle(file.name));
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      acceptPdfFile(file);
    }
    event.target.value = '';
  }

  function handleDragEnter(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    dragDepthRef.current += 1;
    setIsDragging(true);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    dragDepthRef.current = 0;
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      acceptPdfFile(file);
    }
  }

  function handleRemoveFile() {
    onSelectPdfFile(null);
    onDismissMagicNotice();
    setLocalError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleSubmit() {
    onClearError();
    if (inputMode === 'pdf') {
      if (!selectedFile) {
        setLocalError(t.needPdfError);
        return;
      }
      const err = validatePdfFile(selectedFile);
      if (err) {
        setLocalError(err);
        return;
      }
      setLocalError(null);
      onGenerateFromPdf(
        selectedFile,
        chapterTitle.trim() || deriveChapterTitle(selectedFile.name)
      );
      return;
    }

    const textErr = validatePastedText(pastedText);
    if (textErr) {
      setLocalError(textErr);
      return;
    }
    setLocalError(null);
    onGenerateFromText(
      pastedText.trim(),
      chapterTitle.trim() || (lang === 'ar' ? 'فصل نصي' : 'Pasted Chapter')
    );
  }

  const hasReadyInput =
    inputMode === 'pdf' ? Boolean(selectedFile) : pastedText.trim().length >= 120;

  return (
    <main className="mx-auto max-w-[1180px] px-5 pb-20 pt-8 sm:px-8 sm:pt-12">
      {/* Green confirmation banner after Safahati PDF magic send */}
      {magicReadyNotice && (
        <div
          role="status"
          aria-live="polite"
          className="mb-7 flex items-start justify-between gap-4 rounded-xl border border-[var(--color-correct)]/35 bg-[var(--color-correct-tint)] px-4 py-3.5 text-[var(--color-correct)] sm:px-5"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-correct-solid)] text-white">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold">{t.magicReadyBanner}</p>
              <p className="mt-0.5 text-xs text-[var(--color-correct)]/90">
                {t.magicReadySub}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissMagicNotice}
            aria-label={lang === 'ar' ? 'إغلاق التنبيه' : 'Dismiss notice'}
            className="rounded-md p-1 text-[var(--color-correct)]/80 hover:bg-[var(--color-correct)]/10 hover:text-[var(--color-correct)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* TOP SECTION: ChapterCheck Main Studio */}
      <section aria-labelledby="chaptercheck-heading">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Primary Editorial Lead + Upload / Paste */}
          <div className="lg:col-span-7">
            <p className="text-xs font-medium text-[var(--color-cobalt)]">
              {t.heroKicker}
            </p>
            <h1
              id="chaptercheck-heading"
              className={`mt-2.5 font-semibold tracking-tight text-[var(--color-ink)] ${
                lang === 'ar'
                  ? 'text-[clamp(1.9rem,3.2vw,2.85rem)] leading-[1.55]'
                  : 'text-[clamp(2rem,3.6vw,3.1rem)] leading-[1.1]'
              }`}
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {t.heroTitle}
            </h1>
            <p className="mt-4 max-w-[54ch] text-[15px] leading-relaxed text-[var(--color-ink-muted)] sm:text-base">
              {t.heroSubtitle}
            </p>

            {/* Segmented Input Switch */}
            <div className="mt-7 inline-flex items-center gap-1 rounded-lg bg-[var(--color-subtle)] p-1">
              <button
                type="button"
                onClick={() => {
                  onInputModeChange('pdf');
                  setLocalError(null);
                }}
                aria-pressed={inputMode === 'pdf'}
                className={`whitespace-nowrap shrink-0 rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
                  inputMode === 'pdf'
                    ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                {t.tabUploadPdf}
              </button>
              <button
                type="button"
                onClick={() => {
                  onInputModeChange('text');
                  setLocalError(null);
                }}
                aria-pressed={inputMode === 'text'}
                className={`whitespace-nowrap shrink-0 rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
                  inputMode === 'text'
                    ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                {t.tabPasteText}
              </button>
            </div>

            <input
              ref={fileInputRef}
              id="chapter-pdf-input"
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
              className="sr-only"
            />

            <div className="mt-4">
              {inputMode === 'pdf' ? (
                <div
                  onDragEnter={handleDragEnter}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`flex min-h-[240px] flex-col justify-center rounded-xl border border-dashed bg-[var(--color-surface)] p-7 transition-colors sm:p-9 ${
                    isDragging
                      ? 'border-[var(--color-cobalt)] bg-[var(--color-cobalt-tint)]/50'
                      : selectedFile && magicReadyNotice
                      ? 'border-[var(--color-correct)] bg-[var(--color-correct-tint)]/35'
                      : 'border-[var(--color-line-strong)] hover:border-[var(--color-cobalt)]'
                  }`}
                >
                  {selectedFile ? (
                    <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                      <div className="flex items-start gap-3.5">
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${
                            magicReadyNotice
                              ? 'bg-[var(--color-correct-tint)] text-[var(--color-correct)]'
                              : 'bg-[var(--color-cobalt-tint)] text-[var(--color-cobalt)]'
                          }`}
                        >
                          <FileText className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[var(--color-ink)]">
                            {selectedFile.name}
                          </p>
                          <p className="mt-0.5 text-xs text-[var(--color-ink-soft)]">
                            <span className="font-mono tabular-nums">
                              PDF · {formatFileSize(selectedFile.size)}
                            </span>
                            <span aria-hidden="true"> · </span>
                            <span>{t.fileReadyHint}</span>
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <label
                          htmlFor="chapter-pdf-input"
                          className="cursor-pointer whitespace-nowrap rounded-lg border border-[var(--color-line)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-line-strong)] hover:text-[var(--color-ink)]"
                        >
                          {t.replaceFile}
                        </label>
                        <button
                          type="button"
                          onClick={handleRemoveFile}
                          aria-label={`${t.removeFileAria} ${selectedFile.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--color-line)] text-[var(--color-ink-soft)] transition-colors hover:border-[var(--color-incorrect)]/40 hover:text-[var(--color-incorrect)]"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-subtle)] text-[var(--color-ink-muted)]">
                        <Upload className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <p className="mt-4 text-sm font-medium text-[var(--color-ink)]">
                        {t.dropPromptPrefix}{' '}
                        <label
                          htmlFor="chapter-pdf-input"
                          className="cursor-pointer font-semibold text-[var(--color-cobalt)] underline decoration-[var(--color-cobalt)]/40 underline-offset-4 hover:decoration-[var(--color-cobalt)]"
                        >
                          {t.browseFiles}
                        </label>
                      </p>
                      <p className="mt-1.5 text-xs text-[var(--color-ink-soft)]">
                        {t.dropHint}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4">
                  <label
                    htmlFor="chapter-text-input"
                    className="mb-2 block text-xs font-medium text-[var(--color-ink-muted)]"
                  >
                    {t.textAreaLabel}
                  </label>
                  <textarea
                    id="chapter-text-input"
                    value={pastedText}
                    onChange={(e) => {
                      setPastedText(e.target.value);
                      if (localError) setLocalError(null);
                    }}
                    placeholder={t.textAreaPlaceholder}
                    rows={7}
                    className="w-full resize-y rounded-lg border border-[var(--color-line)] bg-[var(--color-subtle)]/40 p-3 text-sm leading-relaxed text-[var(--color-ink)] placeholder:text-[var(--color-ink-soft)] focus:border-[var(--color-cobalt)] focus:bg-[var(--color-surface)] focus:outline-none"
                  />
                  <div className="mt-2 flex items-center justify-between text-xs text-[var(--color-ink-soft)]">
                    <span>{t.textMinHint}</span>
                    <span className="font-mono tabular-nums">
                      {pastedText.trim().length.toLocaleString()} {t.charsLabel}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {visibleError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-lg border border-[var(--color-incorrect)]/25 bg-[var(--color-incorrect-tint)] px-3.5 py-2.5 text-sm text-[var(--color-incorrect)]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{visibleError}</span>
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-ink-soft)]">
              <span>{t.privacyNote}</span>
              <a
                href="#safahati-section"
                className="font-medium text-[var(--color-cobalt)] hover:underline"
              >
                {lang === 'ar' ? 'عندك صور دفتر؟ حوّلها PDF بالأسفل ↓' : 'Have notebook photos? Convert below ↓'}
              </a>
            </div>
          </div>

          {/* Right/Start Quiz Settings Panel */}
          <aside className="lg:col-span-5">
            <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-6 sm:p-7">
              <h2
                className={`text-xl font-semibold text-[var(--color-ink)] ${
                  lang === 'ar' ? 'leading-[1.4]' : ''
                }`}
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {t.settingsTitle}
              </h2>
              <p className="mt-1 text-xs text-[var(--color-ink-soft)]">
                {t.settingsSubtitle}
              </p>

              <div className="mt-5 space-y-5">
                <div>
                  <label
                    htmlFor="chapter-title-input"
                    className="mb-1.5 block text-xs font-medium text-[var(--color-ink-muted)]"
                  >
                    {t.chapterTitleLabel}
                  </label>
                  <input
                    id="chapter-title-input"
                    type="text"
                    value={chapterTitle}
                    onChange={(e) => onChapterTitleChange(e.target.value)}
                    placeholder={t.chapterTitlePlaceholder}
                    maxLength={140}
                    className="w-full rounded-lg border border-[var(--color-line)] bg-[var(--color-subtle)]/40 px-3 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-soft)] focus:border-[var(--color-cobalt)] focus:bg-[var(--color-surface)] focus:outline-none"
                  />
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-medium text-[var(--color-ink-muted)]">
                    {t.questionCountLabel}
                  </span>
                  <div className="grid grid-cols-4 gap-1 rounded-lg bg-[var(--color-subtle)] p-1">
                    {QUESTION_COUNTS.map((count) => {
                      const active = config.questionCount === count;
                      return (
                        <button
                          key={count}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onConfigChange({ ...config, questionCount: count })}
                          className={`rounded-md py-1.5 font-mono text-sm font-medium tabular-nums transition-colors ${
                            active
                              ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                              : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                          }`}
                        >
                          {count}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-medium text-[var(--color-ink-muted)]">
                    {t.difficultyLabel}
                  </span>
                  <div className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--color-subtle)] p-1">
                    {DIFFICULTIES.map((diff) => {
                      const active = config.difficulty === diff;
                      return (
                        <button
                          key={diff}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onConfigChange({ ...config, difficulty: diff })}
                          className={`whitespace-nowrap rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                            active
                              ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                              : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                          }`}
                        >
                          {getDifficultyLabel(diff, lang)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-medium text-[var(--color-ink-muted)]">
                    {t.formatLabel}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {FORMATS.map((fmt) => {
                      const active = config.format === fmt;
                      return (
                        <button
                          key={fmt}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onConfigChange({ ...config, format: fmt })}
                          className={`whitespace-nowrap rounded-lg border px-3 py-2 text-start text-xs font-medium transition-colors ${
                            active
                              ? 'border-[var(--color-cobalt)] bg-[var(--color-cobalt-tint)] text-[var(--color-cobalt)]'
                              : 'border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink-muted)] hover:border-[var(--color-line-strong)] hover:text-[var(--color-ink)]'
                          }`}
                        >
                          {getFormatLabel(fmt, lang)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-medium text-[var(--color-ink-muted)]">
                    {t.studyModeLabel}
                  </span>
                  <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--color-subtle)] p-1">
                    <button
                      type="button"
                      aria-pressed={config.studyMode === 'instant'}
                      onClick={() => onConfigChange({ ...config, studyMode: 'instant' })}
                      className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        config.studyMode === 'instant'
                          ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                          : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                      }`}
                    >
                      {t.studyInstant}
                    </button>
                    <button
                      type="button"
                      aria-pressed={config.studyMode === 'exam'}
                      onClick={() => onConfigChange({ ...config, studyMode: 'exam' })}
                      className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        config.studyMode === 'exam'
                          ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                          : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                      }`}
                    >
                      {t.studyExam}
                    </button>
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-medium text-[var(--color-ink-muted)]">
                    {t.answerDisplayLabel}
                  </span>
                  <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--color-subtle)] p-1">
                    <button
                      type="button"
                      aria-pressed={(config.answerDisplayMode ?? 'text') === 'text'}
                      onClick={() => onConfigChange({ ...config, answerDisplayMode: 'text' })}
                      className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        (config.answerDisplayMode ?? 'text') === 'text'
                          ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                          : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                      }`}
                    >
                      {t.answerDisplayText}
                    </button>
                    <button
                      type="button"
                      aria-pressed={config.answerDisplayMode === 'voice'}
                      onClick={() => onConfigChange({ ...config, answerDisplayMode: 'voice' })}
                      className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        config.answerDisplayMode === 'voice'
                          ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                          : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                      }`}
                    >
                      {t.answerDisplayVoice}
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSubmit}
                className={`mt-7 flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold transition-colors ${
                  hasReadyInput
                    ? 'bg-[var(--color-cobalt-solid)] text-[var(--color-cobalt-solid-text)] hover:bg-[var(--color-cobalt-solid-hover)]'
                    : 'bg-[var(--color-ink-btn)] text-[var(--color-ink-btn-text)] hover:opacity-90'
                }`}
              >
                <span>{t.generateBtn}</span>
                <DirArrow className="h-4 w-4" aria-hidden="true" />
              </button>
              <p className="mt-2.5 text-center text-xs text-[var(--color-ink-soft)]">
                {t.citationHint}
              </p>
            </div>
          </aside>
        </div>
      </section>

      {/* BOTTOM SECTION: Embedded Safahati PDF Tool */}
      <SafahatiTool lang={lang} onSendPdfToQuiz={onMagicPdfFromSafahati} />

      {/* Try a Sample Chapter */}
      <section className="mt-20 border-t border-[var(--color-line)] pt-12">
        <h2
          className={`text-2xl font-semibold text-[var(--color-ink)] ${
            lang === 'ar' ? 'leading-[1.4]' : ''
          }`}
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {t.samplesTitle}
        </h2>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          {t.samplesSubtitle}
        </p>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          {SAMPLE_CHAPTERS.map((sample) => {
            const localized = getLocalizedSample(sample, lang);
            return (
              <article
                key={sample.id}
                className="flex flex-col justify-between rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-6 transition-colors hover:border-[var(--color-line-strong)]"
              >
                <div>
                  <p className="text-xs font-medium text-[var(--color-ink-soft)]">
                    {localized.label} · {localized.pagesLabel}
                  </p>
                  <h3
                    className="mt-2 text-xl font-semibold text-[var(--color-ink)]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {localized.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                    {localized.description}
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-[var(--color-line)] pt-4">
                  <span className="text-xs text-[var(--color-ink-soft)]">
                    {t.samplePreviewPrefix} · {getDifficultyLabel(localized.quiz.difficulty, lang)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onLaunchSample(sample, config.studyMode)}
                    aria-label={`${t.startSampleBtn}: ${localized.title}`}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-[var(--color-cobalt)] transition-colors hover:text-[var(--color-cobalt-hover)]"
                  >
                    <span>{t.startSampleBtn}</span>
                    <DirArrow className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Editorial How It Works */}
      <section
        id="how-it-works"
        className="mt-16 grid grid-cols-1 items-stretch gap-8 border-t border-[var(--color-line)] pt-12 lg:grid-cols-12"
      >
        <div className="lg:col-span-5">
          <div className="h-full overflow-hidden rounded-xl border border-[var(--color-line)] bg-[var(--color-subtle)]">
            {imgFailed ? (
              <div className="flex h-64 w-full flex-col items-center justify-center gap-2 p-6 text-center text-[var(--color-ink-soft)] lg:h-full">
                <BookOpen className="h-8 w-8" aria-hidden="true" />
                <span className="text-sm font-medium">{t.brand}</span>
              </div>
            ) : (
              <img
                src={EDITORIAL_DESK_IMAGE}
                alt={t.howTitle}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-64 w-full object-cover lg:h-full"
              />
            )}
          </div>
        </div>

        <div className="flex flex-col justify-center lg:col-span-7">
          <h2
            className={`text-2xl font-semibold text-[var(--color-ink)] ${
              lang === 'ar' ? 'leading-[1.4]' : ''
            }`}
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {t.howTitle}
          </h2>
          <div className="mt-6 divide-y divide-[var(--color-line)]">
            <div className="flex gap-5 py-4 first:pt-0">
              <span className="font-mono text-sm font-medium tabular-nums text-[var(--color-cobalt)]">
                01.
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[var(--color-ink)]">
                  {t.step1Title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                  {t.step1Body}
                </p>
              </div>
            </div>
            <div className="flex gap-5 py-4">
              <span className="font-mono text-sm font-medium tabular-nums text-[var(--color-cobalt)]">
                02.
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[var(--color-ink)]">
                  {t.step2Title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                  {t.step2Body}
                </p>
              </div>
            </div>
            <div className="flex gap-5 py-4 last:pb-0">
              <span className="font-mono text-sm font-medium tabular-nums text-[var(--color-cobalt)]">
                03.
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[var(--color-ink)]">
                  {t.step3Title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                  {t.step3Body}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
