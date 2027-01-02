import { useEffect, useRef, useState } from 'react';
import type {
  AppLanguage,
  AppView,
  QuizAttempt,
  QuizConfig,
  QuizQuestion,
  QuizSet,
  StudyMode,
  UserAnswer,
} from './types/quiz';
import { getLocalizedSample } from './data/sampleChapters';
import type { SampleChapter } from './data/sampleChapters';
import { Header } from './components/Header';
import type { AccentColor } from './components/Header';
import { HomeStudio } from './components/HomeStudio';
import { GeneratingOverlay } from './components/GeneratingOverlay';
import { QuizPlayer } from './components/QuizPlayer';
import { ResultsView } from './components/ResultsView';
import { LibraryView } from './components/LibraryView';
import { calculateQuizResults, finalizeAnswers } from './utils/quizLogic';
import { deleteAttempt, loadSavedAttempts, saveAttempt } from './utils/storage';
import { UI_COPY } from './utils/i18n';

const LANG_STORAGE_KEY = 'chaptercheck_lang_v1';
const THEME_STORAGE_KEY = 'chaptercheck_theme_v1';
const ACCENT_STORAGE_KEY = 'chaptercheck_accent_v1';
const ANSWER_MODE_STORAGE_KEY = 'chaptercheck_answer_mode_v1';

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      if (!base64) {
        reject(new Error('Could not read PDF file data.'));
        return;
      }
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read the selected PDF file.'));
    reader.readAsDataURL(file);
  });
}

export default function App() {
  const [lang, setLang] = useState<AppLanguage>(() => {
    try {
      const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
      return stored === 'en' ? 'en' : 'ar';
    } catch {
      return 'ar';
    }
  });
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (stored === 'dark' || stored === 'light') return stored;
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
      return 'light';
    } catch {
      return 'light';
    }
  });
  const [accent, setAccent] = useState<AccentColor>(() => {
    try {
      const stored = window.localStorage.getItem(ACCENT_STORAGE_KEY);
      if (stored === 'green' || stored === 'yellow') return stored;
      return 'blue';
    } catch {
      return 'blue';
    }
  });
  const [view, setView] = useState<AppView>('home');
  const [inputMode, setInputMode] = useState<'pdf' | 'text'>('pdf');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [chapterTitle, setChapterTitle] = useState('');
  const [magicReadyNotice, setMagicReadyNotice] = useState(false);

  const [config, setConfig] = useState<QuizConfig>(() => {
    let savedAnswerMode: 'text' | 'voice' = 'text';
    try {
      const stored = window.localStorage.getItem(ANSWER_MODE_STORAGE_KEY);
      if (stored === 'voice' || stored === 'text') savedAnswerMode = stored;
    } catch {
      // Ignore storage errors
    }
    return {
      questionCount: 8,
      difficulty: 'intermediate',
      format: 'mixed',
      studyMode: 'instant',
      answerDisplayMode: savedAnswerMode,
    };
  });
  const [activeQuiz, setActiveQuiz] = useState<QuizSet | null>(null);
  const [answers, setAnswers] = useState<Record<string, UserAnswer>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [activeAttempt, setActiveAttempt] = useState<QuizAttempt | null>(null);
  const [savedAttempts, setSavedAttempts] = useState<QuizAttempt[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatingMeta, setGeneratingMeta] = useState<{
    title: string;
    sourceLabel: string;
    questionCount: number;
  }>({ title: '', sourceLabel: 'PDF', questionCount: 8 });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const quizStartMsRef = useRef<number>(Date.now());

  const t = UI_COPY[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.accent = accent;
    try {
      window.localStorage.setItem(ACCENT_STORAGE_KEY, accent);
    } catch {
      // Ignore storage errors
    }
  }, [accent]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ANSWER_MODE_STORAGE_KEY, config.answerDisplayMode ?? 'text');
    } catch {
      // Ignore storage errors
    }
  }, [config.answerDisplayMode]);

  useEffect(() => {
    setSavedAttempts(loadSavedAttempts());
  }, []);

  function handleToggleLanguage() {
    setLang((prev) => (prev === 'ar' ? 'en' : 'ar'));
  }

  function handleToggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }

  function handleCycleAccent() {
    setAccent((prev) => (prev === 'blue' ? 'green' : prev === 'green' ? 'yellow' : 'blue'));
  }

  function startQuizSession(quiz: QuizSet) {
    setActiveQuiz(quiz);
    setAnswers({});
    setCurrentIndex(0);
    setActiveAttempt(null);
    setErrorMessage(null);
    quizStartMsRef.current = Date.now();
    setView('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleMagicPdfFromSafahati(file: File, suggestedTitle: string) {
    setErrorMessage(null);
    setInputMode('pdf');
    setSelectedFile(file);
    setChapterTitle(suggestedTitle);
    setMagicReadyNotice(true);
    setView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleGenerateFromPdf(file: File, title: string) {
    setErrorMessage(null);
    setMagicReadyNotice(false);
    setGeneratingMeta({
      title,
      sourceLabel: file.name,
      questionCount: config.questionCount,
    });
    setIsGenerating(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const pdfBase64 = await readFileAsBase64(file);
      const res = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          title,
          pdfBase64,
          sourceFileName: file.name,
          questionCount: config.questionCount,
          difficulty: config.difficulty,
          format: config.format,
          language: lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate quiz from this PDF.');
      }

      const quiz: QuizSet = {
        ...data,
        studyMode: config.studyMode,
        answerDisplayMode: config.answerDisplayMode ?? 'text',
      };
      startQuizSession(quiz);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setErrorMessage(
        err instanceof Error ? err.message : 'Something went wrong while generating your quiz.'
      );
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  }

  async function handleGenerateFromText(text: string, title: string) {
    setErrorMessage(null);
    setMagicReadyNotice(false);
    setGeneratingMeta({
      title,
      sourceLabel: lang === 'ar' ? 'نص مرفق' : 'Pasted text',
      questionCount: config.questionCount,
    });
    setIsGenerating(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          title,
          textContent: text,
          questionCount: config.questionCount,
          difficulty: config.difficulty,
          format: config.format,
          language: lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate quiz from this text.');
      }

      const quiz: QuizSet = {
        ...data,
        studyMode: config.studyMode,
        answerDisplayMode: config.answerDisplayMode ?? 'text',
      };
      startQuizSession(quiz);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setErrorMessage(
        err instanceof Error ? err.message : 'Something went wrong while generating your quiz.'
      );
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  }

  function handleCancelGeneration() {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsGenerating(false);
  }

  function handleLaunchSample(sample: SampleChapter, studyMode: StudyMode) {
    const localized = getLocalizedSample(sample, lang);
    startQuizSession({
      ...localized.quiz,
      studyMode,
      answerDisplayMode: config.answerDisplayMode ?? 'text',
    });
  }

  function handleUpdateAnswer(questionId: string, answer: UserAnswer) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: answer,
    }));
  }

  function handleFinishQuiz() {
    if (!activeQuiz) return;
    const finalized = finalizeAnswers(activeQuiz.questions, answers);
    const results = calculateQuizResults(activeQuiz.questions, finalized);
    const durationSeconds = Math.max(1, Math.round((Date.now() - quizStartMsRef.current) / 1000));

    const attempt: QuizAttempt = {
      id: `attempt-${Date.now()}`,
      quizId: activeQuiz.id,
      title: activeQuiz.title,
      sourceType: activeQuiz.sourceType,
      sourceFileName: activeQuiz.sourceFileName,
      difficulty: activeQuiz.difficulty,
      totalQuestions: results.totalQuestions,
      correctCount: results.correctCount,
      incorrectCount: results.incorrectCount,
      skippedCount: results.skippedCount,
      percentage: results.percentage,
      completedAt: new Date().toISOString(),
      durationSeconds,
      answers: finalized,
      quiz: activeQuiz,
    };

    const nextLibrary = saveAttempt(attempt);
    setSavedAttempts(nextLibrary);
    setAnswers(finalized);
    setActiveAttempt(attempt);
    setView('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleRetryMissed(missedQuestions: QuizQuestion[]) {
    if (!activeAttempt || missedQuestions.length === 0) return;
    startQuizSession({
      ...activeAttempt.quiz,
      id: `${activeAttempt.quiz.id}-retry-${Date.now()}`,
      title:
        lang === 'ar'
          ? `${activeAttempt.title} (مراجعة الأخطاء)`
          : `${activeAttempt.title} (Missed Review)`,
      studyMode: 'instant',
      questions: missedQuestions,
    });
  }

  function handleRetakeFull(quiz: QuizSet) {
    startQuizSession({
      ...quiz,
      studyMode: config.studyMode,
      answerDisplayMode: config.answerDisplayMode ?? 'text',
    });
  }

  function handleDeleteAttempt(attemptId: string) {
    const next = deleteAttempt(attemptId);
    setSavedAttempts(next);
  }

  function handleNavigate(nextView: AppView) {
    if (isGenerating) {
      handleCancelGeneration();
    }
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function scrollToSection(id: string) {
    if (isGenerating) {
      handleCancelGeneration();
    }
    if (view !== 'home') {
      setView('home');
      window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  return (
    <div
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[var(--color-paper)] text-[var(--color-ink)]"
    >
      <Header
        lang={lang}
        theme={theme}
        accent={accent}
        currentView={view}
        libraryCount={savedAttempts.length}
        onNavigate={handleNavigate}
        onJumpToSafahati={() => scrollToSection('safahati-section')}
        onJumpToHowItWorks={() => scrollToSection('how-it-works')}
        onToggleLanguage={handleToggleLanguage}
        onToggleTheme={handleToggleTheme}
        onCycleAccent={handleCycleAccent}
      />

      {isGenerating ? (
        <GeneratingOverlay
          lang={lang}
          title={generatingMeta.title}
          sourceLabel={generatingMeta.sourceLabel}
          questionCount={generatingMeta.questionCount}
          onCancel={handleCancelGeneration}
        />
      ) : view === 'home' ? (
        <HomeStudio
          lang={lang}
          fileInputRef={fileInputRef}
          inputMode={inputMode}
          selectedFile={selectedFile}
          chapterTitle={chapterTitle}
          magicReadyNotice={magicReadyNotice}
          config={config}
          errorMessage={errorMessage}
          onInputModeChange={setInputMode}
          onSelectPdfFile={(file, suggestedTitle) => {
            setSelectedFile(file);
            if (typeof suggestedTitle === 'string') {
              setChapterTitle(suggestedTitle);
            }
          }}
          onChapterTitleChange={setChapterTitle}
          onDismissMagicNotice={() => setMagicReadyNotice(false)}
          onConfigChange={setConfig}
          onClearError={() => setErrorMessage(null)}
          onGenerateFromPdf={(file, title) => void handleGenerateFromPdf(file, title)}
          onGenerateFromText={(text, title) => void handleGenerateFromText(text, title)}
          onLaunchSample={handleLaunchSample}
          onMagicPdfFromSafahati={handleMagicPdfFromSafahati}
        />
      ) : view === 'quiz' && activeQuiz ? (
        <QuizPlayer
          lang={lang}
          quiz={activeQuiz}
          answers={answers}
          currentIndex={currentIndex}
          onIndexChange={setCurrentIndex}
          onUpdateAnswer={handleUpdateAnswer}
          onFinish={handleFinishQuiz}
          onExit={() => handleNavigate('home')}
        />
      ) : view === 'results' && activeAttempt ? (
        <ResultsView
          lang={lang}
          attempt={activeAttempt}
          onRetryMissed={handleRetryMissed}
          onRetakeFull={() => handleRetakeFull(activeAttempt.quiz)}
          onNewQuiz={() => handleNavigate('home')}
          onOpenLibrary={() => handleNavigate('library')}
        />
      ) : (
        <LibraryView
          lang={lang}
          attempts={savedAttempts}
          onReviewAttempt={(attempt) => {
            setActiveAttempt(attempt);
            setView('results');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onRetakeAttempt={(attempt) => handleRetakeFull(attempt.quiz)}
          onDeleteAttempt={handleDeleteAttempt}
          onStartNewQuiz={() => handleNavigate('home')}
        />
      )}

      <footer className="border-t border-[var(--color-line)] bg-[var(--color-paper)]">
        <div className="mx-auto max-w-[1180px] px-5 py-6 sm:px-8">
          <div className="flex flex-col items-center justify-between gap-2 text-xs text-[var(--color-ink-soft)] sm:flex-row">
            <span>{t.footerLeft}</span>
            <span>{t.footerRight}</span>
          </div>
          <div className="mt-4 flex flex-col gap-1.5 border-t border-[var(--color-line)]/70 pt-4 text-xs text-[var(--color-ink-muted)] sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <p
              dir="rtl"
              className="w-full text-right font-medium sm:w-auto sm:whitespace-nowrap"
            >
              إنتاج الطالب علي سلام نوار حسين
            </p>
            <p
              dir="ltr"
              className="w-full text-left font-medium sm:w-auto sm:whitespace-nowrap"
            >
              Produced by student Ali Salam Nawar Hussein
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
