import type { AppLanguage, AppView } from '../types/quiz';
import { UI_COPY } from '../utils/i18n';

interface HeaderProps {
  lang: AppLanguage;
  currentView: AppView;
  libraryCount: number;
  onNavigate: (view: AppView) => void;
  onJumpToSafahati: () => void;
  onJumpToHowItWorks: () => void;
  onToggleLanguage: () => void;
}

export function Header({
  lang,
  currentView,
  libraryCount,
  onNavigate,
  onJumpToSafahati,
  onJumpToHowItWorks,
  onToggleLanguage,
}: HeaderProps) {
  const t = UI_COPY[lang];

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--color-line)] bg-[var(--color-paper)]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-4 px-5 py-3.5 sm:gap-8 sm:px-8">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="whitespace-nowrap shrink-0 text-[19px] font-semibold tracking-tight text-[var(--color-ink)] transition-colors hover:text-[var(--color-cobalt)] sm:text-[21px]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          <span className="hidden sm:inline">{t.brand}</span>
          <span className="sm:hidden">{t.brandShort}</span>
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 md:flex"
        >
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={`whitespace-nowrap shrink-0 border-b-2 py-1 text-sm font-medium transition-colors ${
              currentView === 'home'
                ? 'border-[var(--color-cobalt)] text-[var(--color-ink)]'
                : 'border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
            }`}
          >
            {t.navNewQuiz}
          </button>
          <button
            type="button"
            onClick={onJumpToSafahati}
            className="whitespace-nowrap shrink-0 border-b-2 border-transparent py-1 text-sm font-medium text-[var(--color-ink-muted)] transition-colors hover:text-[var(--color-ink)]"
          >
            {t.navSafahati}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className={`whitespace-nowrap shrink-0 border-b-2 py-1 text-sm font-medium transition-colors ${
              currentView === 'library'
                ? 'border-[var(--color-cobalt)] text-[var(--color-ink)]'
                : 'border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
            }`}
          >
            {t.navLibrary}
            {libraryCount > 0 ? ` (${libraryCount})` : ''}
          </button>
          <button
            type="button"
            onClick={onJumpToHowItWorks}
            className="whitespace-nowrap shrink-0 border-b-2 border-transparent py-1 text-sm font-medium text-[var(--color-ink-muted)] transition-colors hover:text-[var(--color-ink)]"
          >
            {t.navHowItWorks}
          </button>
        </nav>

        <div className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="whitespace-nowrap shrink-0 text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] md:hidden"
          >
            {t.navLibrary}
            {libraryCount > 0 ? ` (${libraryCount})` : ''}
          </button>
          <button
            type="button"
            onClick={onToggleLanguage}
            className="whitespace-nowrap shrink-0 rounded-lg border border-[var(--color-line-strong)] bg-[var(--color-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-ink)] transition-colors hover:bg-[var(--color-subtle)]"
          >
            {t.langSwitch}
          </button>
        </div>
      </div>
    </header>
  );
}
