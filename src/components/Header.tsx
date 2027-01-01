import { Moon, Sun } from 'lucide-react';
import type { AppLanguage, AppView } from '../types/quiz';
import { UI_COPY } from '../utils/i18n';

export type AccentColor = 'blue' | 'green' | 'yellow';

const NEXT_ACCENT: Record<AccentColor, AccentColor> = {
  blue: 'green',
  green: 'yellow',
  yellow: 'blue',
};

const ACCENT_SWATCH_CLASSES: Record<AccentColor, string> = {
  blue: 'bg-[#2563eb] ring-[#1d4ed8]/25',
  green: 'bg-[#059669] ring-[#047857]/25',
  yellow: 'bg-[#facc15] ring-[#a16207]/40',
};

interface HeaderProps {
  lang: AppLanguage;
  theme: 'light' | 'dark';
  accent: AccentColor;
  currentView: AppView;
  libraryCount: number;
  onNavigate: (view: AppView) => void;
  onJumpToSafahati: () => void;
  onJumpToHowItWorks: () => void;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onCycleAccent: () => void;
}

export function Header({
  lang,
  theme,
  accent,
  currentView,
  libraryCount,
  onNavigate,
  onJumpToSafahati,
  onJumpToHowItWorks,
  onToggleLanguage,
  onToggleTheme,
  onCycleAccent,
}: HeaderProps) {
  const t = UI_COPY[lang];
  const themeLabel = theme === 'dark' ? t.lightModeLabel : t.darkModeLabel;
  const accentLabel = t.accentCycleLabel(accent, NEXT_ACCENT[accent]);

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--color-line)] bg-[var(--color-paper)]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-3 px-5 py-3.5 sm:gap-8 sm:px-8">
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

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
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
            onClick={onToggleTheme}
            aria-label={themeLabel}
            aria-pressed={theme === 'dark'}
            title={themeLabel}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--color-line-strong)] bg-[var(--color-surface)] text-[var(--color-ink)] transition-colors hover:bg-[var(--color-subtle)]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={onCycleAccent}
            aria-label={accentLabel}
            title={accentLabel}
            data-accent-button={accent}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--color-line-strong)] bg-[var(--color-surface)] transition-colors hover:bg-[var(--color-subtle)]"
          >
            <span
              className={`h-3.5 w-3.5 rounded-full ring-1 transition-colors ${ACCENT_SWATCH_CLASSES[accent]}`}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            onClick={onToggleLanguage}
            className="whitespace-nowrap shrink-0 rounded-lg border border-[var(--color-line-strong)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--color-ink)] transition-colors hover:bg-[var(--color-subtle)] sm:px-3.5"
          >
            {t.langSwitch}
          </button>
        </div>
      </div>
    </header>
  );
}
