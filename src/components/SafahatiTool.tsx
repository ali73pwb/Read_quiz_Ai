import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FilePlus2,
  GripVertical,
  ImagePlus,
  Loader2,
  RotateCw,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import type { AppLanguage } from '../types/quiz';
import type {
  MaxDimensionOption,
  QualityPreset,
  SafahatiPage,
  SafahatiSettings,
} from '../types/safahati';
import { QUALITY_PRESETS } from '../types/safahati';
import {
  computeDocumentSizeStats,
  duplicatePageAt,
  formatMegabytes,
  insertBlankAt,
  movePageByIndex,
  rotatePageDegrees,
} from '../utils/safahatiLogic';
import {
  buildPdfFileFromPages,
  createSampleNotebookPageDataUrls,
  triggerBrowserDownload,
} from '../utils/pdfBuilder';
import { getPresetLabel, UI_COPY } from '../utils/i18n';

interface SafahatiToolProps {
  lang: AppLanguage;
  onSendPdfToQuiz: (file: File, suggestedTitle: string) => void;
}

const PRESET_ORDER: QualityPreset[] = ['original', 'high', 'balanced', 'small'];
const MAX_DIMENSION_OPTIONS: MaxDimensionOption[] = [0, 2400, 2000, 1600, 1200, 900];

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function probeImageSize(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () =>
      resolve({
        width: img.naturalWidth || 1200,
        height: img.naturalHeight || 1600,
      });
    img.onerror = () => resolve({ width: 1200, height: 1600 });
    img.src = dataUrl;
  });
}

export function SafahatiTool({ lang, onSendPdfToQuiz }: SafahatiToolProps) {
  const t = UI_COPY[lang];
  const [pages, setPages] = useState<SafahatiPage[]>([]);
  const [settings, setSettings] = useState<SafahatiSettings>({
    fileName: lang === 'ar' ? 'دفتر_الفصل' : 'chapter_notes',
    preset: 'balanced',
    qualityPercent: QUALITY_PRESETS.balanced.qualityPercent,
    maxDimension: QUALITY_PRESETS.balanced.maxDimension,
  });
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [toolError, setToolError] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState(false);
  const [isDropActive, setIsDropActive] = useState(false);

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const stats = computeDocumentSizeStats(pages, settings);

  async function appendImageFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) return;

    setToolError(null);
    setExportSuccess(null);

    const newPages: SafahatiPage[] = [];
    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      try {
        const dataUrl = await readFileAsDataUrl(file);
        const dims = await probeImageSize(dataUrl);
        const baseTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        newPages.push({
          id: `page-${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${i}`,
          kind: 'image',
          title: baseTitle || `${t.pageLabel} ${pages.length + newPages.length + 1}`,
          rotation: 0,
          originalSizeBytes: file.size,
          width: dims.width,
          height: dims.height,
          dataUrl,
          mimeType: file.type,
        });
      } catch {
        // Skip unreadable image file gracefully
      }
    }

    if (newPages.length > 0) {
      setPages((prev) => [...prev, ...newPages]);
    }
  }

  function handleImageInputChange(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.files && event.target.files.length > 0) {
      void appendImageFiles(event.target.files);
    }
    event.target.value = '';
  }

  function handleInsertBlank(atIndex: number) {
    setToolError(null);
    setExportSuccess(null);
    const blank: SafahatiPage = {
      id: `blank-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind: 'blank',
      title: t.blankPageTitle,
      rotation: 0,
      originalSizeBytes: 0,
      width: 595,
      height: 842,
    };
    setPages((prev) => insertBlankAt(prev, atIndex, blank));
  }

  function handleRotate(pageId: string) {
    setPages((prev) =>
      prev.map((p) => (p.id === pageId ? { ...p, rotation: rotatePageDegrees(p.rotation) } : p))
    );
  }

  function handleDuplicate(index: number) {
    const newId = `dup-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const suffix = lang === 'ar' ? ' (نسخة)' : ' (copy)';
    setPages((prev) => duplicatePageAt(prev, index, newId, suffix));
  }

  function handleDelete(pageId: string) {
    setPages((prev) => prev.filter((p) => p.id !== pageId));
  }

  function handleMove(fromIndex: number, toIndex: number) {
    setPages((prev) => movePageByIndex(prev, fromIndex, toIndex));
  }

  function handleClearAll() {
    setPages([]);
    setToolError(null);
    setExportSuccess(null);
  }

  function handleSelectPreset(preset: QualityPreset) {
    const cfg = QUALITY_PRESETS[preset];
    setSettings((prev) => ({
      ...prev,
      preset,
      qualityPercent: cfg.qualityPercent,
      maxDimension: cfg.maxDimension,
    }));
  }

  function handleLoadSamplePages() {
    setToolError(null);
    setExportSuccess(null);
    const samples = createSampleNotebookPageDataUrls();
    const additions: SafahatiPage[] = samples.map((s, idx) => ({
      id: `sample-page-${Date.now()}-${idx}`,
      kind: 'image',
      title: s.title,
      rotation: 0,
      originalSizeBytes: s.originalSizeBytes,
      width: s.width,
      height: s.height,
      dataUrl: s.dataUrl,
      mimeType: 'image/jpeg',
    }));
    setPages((prev) => [...prev, ...additions]);
  }

  function handleDropFiles(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDropActive(false);
    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      void appendImageFiles(event.dataTransfer.files);
    }
  }

  function handlePageDragStart(index: number) {
    setDraggedIndex(index);
  }

  function handlePageDragOver(event: DragEvent<HTMLElement>, index: number) {
    event.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;
    setDragOverIndex(index);
  }

  function handlePageDrop(event: DragEvent<HTMLElement>, index: number) {
    event.preventDefault();
    if (draggedIndex !== null && draggedIndex !== index) {
      handleMove(draggedIndex, index);
    }
    setDraggedIndex(null);
    setDragOverIndex(null);
  }

  function handlePageDragEnd() {
    setDraggedIndex(null);
    setDragOverIndex(null);
  }

  async function handleExportPdf() {
    if (pages.length === 0) {
      setToolError(t.needPagesError);
      return;
    }
    setToolError(null);
    setExportSuccess(null);
    setIsExporting(true);
    try {
      const { file } = await buildPdfFileFromPages(pages, settings);
      triggerBrowserDownload(file);
      setExportSuccess(t.pdfExportedNote);
    } catch (err) {
      setToolError(err instanceof Error ? err.message : 'Failed to export PDF.');
    } finally {
      setIsExporting(false);
    }
  }

  async function handleMagicSend() {
    if (pages.length === 0) {
      setToolError(t.needPagesError);
      return;
    }
    setToolError(null);
    setExportSuccess(null);
    setIsSending(true);
    try {
      const { file } = await buildPdfFileFromPages(pages, settings);
      const suggestedTitle =
        settings.fileName.trim().replace(/\.pdf$/i, '') ||
        (lang === 'ar' ? 'دفتر الفصل' : 'Chapter Notes');
      onSendPdfToQuiz(file, suggestedTitle);
    } catch (err) {
      setToolError(err instanceof Error ? err.message : 'Failed to build PDF.');
    } finally {
      setIsSending(false);
    }
  }

  return (
    <section
      id="safahati-section"
      aria-labelledby="safahati-heading"
      className="mt-20 border-t border-[var(--color-line)] pt-14"
    >
      {/* Hidden image input supporting multi-select & mobile photos */}
      <input
        ref={imageInputRef}
        id="safahati-image-input"
        type="file"
        accept="image/*"
        multiple
        onChange={handleImageInputChange}
        className="sr-only"
      />

      {/* Section Intro */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-[var(--color-cobalt)]">
            {t.navSafahati}
          </p>
          <h2
            id="safahati-heading"
            className={`mt-1.5 font-semibold tracking-tight text-[var(--color-ink)] ${
              lang === 'ar'
                ? 'text-[clamp(1.6rem,2.6vw,2.15rem)] leading-[1.42]'
                : 'text-[clamp(1.65rem,2.8vw,2.25rem)] leading-tight'
            }`}
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {t.safahatiTitle}
          </h2>
          <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-[var(--color-ink-muted)] sm:text-[15px]">
            {t.safahatiSubtitle}
          </p>
        </div>

        {/* Desktop quick export button echoing Safahati header */}
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            disabled={pages.length === 0 || isExporting || isSending}
            onClick={() => void handleExportPdf()}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--color-line-strong)] bg-[var(--color-surface)] px-4 py-2 text-sm font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-subtle)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{isExporting ? t.exportingPdfBtn : t.exportPdfBtn}</span>
          </button>
        </div>
      </div>

      {/* Magic Link CTA Bar — One clear primary action */}
      <div className="mt-6 flex flex-col justify-between gap-4 rounded-xl border border-[var(--color-cobalt)]/25 bg-[var(--color-cobalt-tint)]/55 p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="min-w-0">
          {pages.length > 0 ? (
            <p className="text-sm font-semibold text-[var(--color-ink)]">
              {lang === 'ar' ? (
                <>
                  {stats.totalPages} {stats.totalPages === 1 ? 'صفحة' : 'صفحات'} ·{' '}
                  {stats.imageCount} {stats.imageCount === 1 ? 'صورة' : 'صور'} ·{' '}
                  {stats.blankCount} فارغة ·{' '}
                  <span
                    dir="ltr"
                    className="inline-block font-mono tabular-nums"
                    style={{ direction: 'ltr', unicodeBidi: 'bidi-override' }}
                  >
                    {`~${formatMegabytes(stats.estimatedBytes)}`}
                  </span>
                </>
              ) : (
                <>
                  {stats.totalPages} {stats.totalPages === 1 ? 'page' : 'pages'} ·{' '}
                  {stats.imageCount} {stats.imageCount === 1 ? 'image' : 'images'} ·{' '}
                  {stats.blankCount} blank ·{' '}
                  <span
                    dir="ltr"
                    className="inline-block font-mono tabular-nums"
                    style={{ direction: 'ltr', unicodeBidi: 'bidi-override' }}
                  >
                    {`~${formatMegabytes(stats.estimatedBytes)}`}
                  </span>
                </>
              )}
            </p>
          ) : (
            <p className="text-sm font-semibold text-[var(--color-ink)]">
              {t.privacyNote}
            </p>
          )}
          {stats.originalBytes > 0 && (
            <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[var(--color-ink-muted)]">
              <span
                dir="ltr"
                className="inline-block font-mono tabular-nums"
                style={{ direction: 'ltr', unicodeBidi: 'bidi-override' }}
              >
                {`${formatMegabytes(stats.originalBytes)} → ${formatMegabytes(stats.estimatedBytes)}`}
              </span>
              {stats.savingsPercent > 0 ? (
                <span className="inline-flex items-center gap-1 font-semibold text-[var(--color-correct)]">
                  <span>{lang === 'ar' ? '، توفير' : ', Save'}</span>
                  <span
                    dir="ltr"
                    className="inline-block font-mono tabular-nums"
                    style={{ direction: 'ltr', unicodeBidi: 'bidi-override' }}
                  >
                    {`${stats.savingsPercent}%`}
                  </span>
                </span>
              ) : null}
            </p>
          )}
        </div>

        <button
          type="button"
          disabled={pages.length === 0 || isSending || isExporting}
          onClick={() => void handleMagicSend()}
          className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[var(--color-cobalt-solid)] px-5 py-3 text-sm font-semibold text-[var(--color-cobalt-solid-text)] transition-colors hover:bg-[var(--color-cobalt-solid-hover)] disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isSending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>{isSending ? t.magicSendingBtn : t.magicSendBtn}</span>
        </button>
      </div>

      {toolError && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-lg border border-[var(--color-incorrect)]/25 bg-[var(--color-incorrect-tint)] px-3.5 py-2.5 text-sm text-[var(--color-incorrect)]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{toolError}</span>
        </div>
      )}

      {exportSuccess && (
        <div
          role="status"
          className="mt-4 flex items-center gap-2 rounded-lg border border-[var(--color-correct)]/30 bg-[var(--color-correct-tint)] px-3.5 py-2.5 text-sm text-[var(--color-correct)]"
        >
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{exportSuccess}</span>
        </div>
      )}

      {/* Main Two-Column Safahati Workspace matching reference screenshot */}
      <div className="mt-7 grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
        {/* Catalog Column (primary right side in RTL, left in LTR) */}
        <div className="lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3
                className={`text-2xl font-semibold text-[var(--color-ink)] ${
                  lang === 'ar' ? 'leading-[1.35]' : ''
                }`}
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {t.catalogTitle}
              </h3>
              <p className="mt-0.5 text-xs text-[var(--color-ink-soft)]">
                {lang === 'ar' ? (
                  <>
                    {stats.totalPages} {stats.totalPages === 1 ? 'صفحة' : 'صفحات'} ·{' '}
                    {stats.imageCount} {stats.imageCount === 1 ? 'صورة' : 'صور'} ·{' '}
                    {stats.blankCount} فارغة ·{' '}
                    <span
                      dir="ltr"
                      className="inline-block font-mono tabular-nums"
                      style={{ direction: 'ltr', unicodeBidi: 'bidi-override' }}
                    >
                      {`~${formatMegabytes(stats.estimatedBytes)}`}
                    </span>
                  </>
                ) : (
                  <>
                    {stats.totalPages} {stats.totalPages === 1 ? 'page' : 'pages'} ·{' '}
                    {stats.imageCount} {stats.imageCount === 1 ? 'image' : 'images'} ·{' '}
                    {stats.blankCount} blank ·{' '}
                    <span
                      dir="ltr"
                      className="inline-block font-mono tabular-nums"
                      style={{ direction: 'ltr', unicodeBidi: 'bidi-override' }}
                    >
                      {`~${formatMegabytes(stats.estimatedBytes)}`}
                    </span>
                  </>
                )}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--color-ink-btn)] px-4 py-2 text-sm font-medium text-[var(--color-ink-btn-text)] transition-colors hover:opacity-90"
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                <span>{t.addImages}</span>
              </button>
              <button
                type="button"
                onClick={() => handleInsertBlank(pages.length)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--color-line-strong)] bg-[var(--color-surface)] px-3.5 py-2 text-sm font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-subtle)]"
              >
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                <span>{t.addBlankPage}</span>
              </button>
            </div>
          </div>

          {pages.length === 0 ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDropActive(true);
              }}
              onDragLeave={() => setIsDropActive(false)}
              onDrop={handleDropFiles}
              className={`mt-5 rounded-xl border border-dashed bg-[var(--color-surface)] p-9 text-center transition-colors ${
                isDropActive
                  ? 'border-[var(--color-cobalt)] bg-[var(--color-cobalt-tint)]/40'
                  : 'border-[var(--color-line-strong)]'
              }`}
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-subtle)] text-[var(--color-ink-muted)]">
                <ImagePlus className="h-5 w-5" aria-hidden="true" />
              </div>
              <h4
                className="mt-4 text-lg font-semibold text-[var(--color-ink)]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {t.emptyCatalogTitle}
              </h4>
              <p className="mx-auto mt-1.5 max-w-[46ch] text-xs leading-relaxed text-[var(--color-ink-soft)]">
                {t.emptyCatalogBody}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-ink-btn)] px-4 py-2 text-sm font-medium text-[var(--color-ink-btn-text)] transition-colors hover:opacity-90"
                >
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  <span>{t.addImages}</span>
                </button>
                <button
                  type="button"
                  onClick={handleLoadSamplePages}
                  className="rounded-lg border border-[var(--color-line-strong)] px-4 py-2 text-sm font-medium text-[var(--color-cobalt)] transition-colors hover:bg-[var(--color-cobalt-tint)]"
                >
                  {t.loadSamplePhotosBtn}
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5 space-y-2.5">
              {/* Insert Blank at Start */}
              <div className="flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => handleInsertBlank(0)}
                  className="inline-flex items-center gap-1 rounded-md border border-dashed border-[var(--color-line-strong)] px-3 py-1 text-xs font-medium text-[var(--color-ink-soft)] transition-colors hover:border-[var(--color-cobalt)] hover:text-[var(--color-cobalt)]"
                >
                  <span>+ {t.insertBlankStart}</span>
                </button>
              </div>

              {pages.map((page, index) => {
                const isDragTarget = dragOverIndex === index && draggedIndex !== index;
                return (
                  <div key={page.id} className="space-y-2.5">
                    <article
                      draggable
                      onDragStart={() => handlePageDragStart(index)}
                      onDragOver={(e) => handlePageDragOver(e, index)}
                      onDrop={(e) => handlePageDrop(e, index)}
                      onDragEnd={handlePageDragEnd}
                      className={`rounded-xl border bg-[var(--color-surface)] p-4 transition-colors sm:p-5 ${
                        isDragTarget
                          ? 'border-[var(--color-cobalt)] bg-[var(--color-cobalt-tint)]/35'
                          : draggedIndex === index
                          ? 'border-[var(--color-cobalt)]/50 opacity-70'
                          : 'border-[var(--color-line)] hover:border-[var(--color-line-strong)]'
                      }`}
                    >
                      <div className="flex items-start gap-3.5 sm:gap-4">
                        {/* Drag Handle */}
                        <span
                          title={lang === 'ar' ? 'اسحب لإعادة الترتيب' : 'Drag to reorder'}
                          className="mt-2 hidden cursor-grab text-[var(--color-ink-soft)] active:cursor-grabbing sm:inline-flex"
                        >
                          <GripVertical className="h-5 w-5" aria-hidden="true" />
                        </span>

                        {/* Thumbnail */}
                        <div className="shrink-0 text-center">
                          <div className="flex h-28 w-[84px] items-center justify-center overflow-hidden rounded-lg border border-[var(--color-line)] bg-[var(--color-subtle)] p-1">
                            {page.kind === 'image' && page.dataUrl ? (
                              <img
                                src={page.dataUrl}
                                alt={page.title}
                                className="max-h-full max-w-full object-contain transition-transform duration-200"
                                style={{ transform: `rotate(${page.rotation}deg)` }}
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center rounded border border-dashed border-[#cbd5e1] bg-[#f8fafc] text-[10px] font-medium text-[#475569]">
                                A4
                              </div>
                            )}
                          </div>
                          <p className="mt-1 font-mono text-[11px] tabular-nums text-[var(--color-ink-soft)]">
                            <span
                              dir="ltr"
                              className="inline-block"
                              style={{ direction: 'ltr', unicodeBidi: 'bidi-override' }}
                            >
                              {`${index + 1} / ${pages.length}`}
                            </span>
                          </p>
                        </div>

                        {/* Metadata & Actions */}
                        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                          <div>
                            <p className="text-xs text-[var(--color-ink-soft)]">
                              <span>
                                {t.pageLabel}{' '}
                                <span className="font-mono tabular-nums">{index + 1}</span>
                              </span>
                              {page.rotation > 0 && (
                                <>
                                  <span aria-hidden="true"> · </span>
                                  <span className="font-mono tabular-nums">{page.rotation}°</span>
                                </>
                              )}
                            </p>
                            <label htmlFor={`page-title-${page.id}`} className="sr-only">
                              {t.pageLabel} {index + 1}
                            </label>
                            <input
                              id={`page-title-${page.id}`}
                              type="text"
                              value={page.title}
                              onChange={(e) =>
                                setPages((prev) =>
                                  prev.map((p) =>
                                    p.id === page.id ? { ...p, title: e.target.value } : p
                                  )
                                )
                              }
                              className="mt-1 w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 text-base font-semibold text-[var(--color-ink)] transition-colors hover:border-[var(--color-line)] focus:border-[var(--color-cobalt)] focus:bg-[var(--color-subtle)]/50 focus:outline-none"
                            />
                            <p className="mt-0.5 text-xs text-[var(--color-ink-soft)]">
                              {page.kind === 'image' ? (
                                <span
                                  dir="ltr"
                                  className="inline-block font-mono tabular-nums"
                                  style={{ direction: 'ltr', unicodeBidi: 'bidi-override' }}
                                >
                                  {`${formatMegabytes(page.originalSizeBytes)} · ${page.width}×${page.height}`}
                                </span>
                              ) : (
                                t.blankPageMeta
                              )}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-line)] pt-2.5">
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-3">
                              {page.kind === 'image' && (
                                <button
                                  type="button"
                                  onClick={() => handleRotate(page.id)}
                                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-subtle)] hover:text-[var(--color-ink)]"
                                >
                                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>{t.rotateBtn}</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDuplicate(index)}
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-subtle)] hover:text-[var(--color-ink)]"
                              >
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{t.duplicateBtn}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(page.id)}
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[var(--color-incorrect)] transition-colors hover:bg-[var(--color-incorrect-tint)]"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{t.deleteBtn}</span>
                              </button>
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={index === 0}
                                onClick={() => handleMove(index, index - 1)}
                                aria-label={t.moveUpAria}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--color-line)] text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-subtle)] disabled:cursor-not-allowed disabled:opacity-35"
                              >
                                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={index === pages.length - 1}
                                onClick={() => handleMove(index, index + 1)}
                                aria-label={t.moveDownAria}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--color-line)] text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-subtle)] disabled:cursor-not-allowed disabled:opacity-35"
                              >
                                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </article>

                    {/* Insert Blank Between Pages */}
                    {index < pages.length - 1 && (
                      <div className="flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => handleInsertBlank(index + 1)}
                          className="inline-flex items-center gap-1 rounded-md border border-dashed border-[var(--color-line)] px-3 py-1 text-[11px] font-medium text-[var(--color-ink-soft)] transition-colors hover:border-[var(--color-cobalt)] hover:text-[var(--color-cobalt)]"
                        >
                          <span>+ {t.insertBlankBetween(index + 1, index + 2)}</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Settings Sidebar (collapsible on mobile, sticky-style clean card on desktop) */}
        <aside className="lg:col-span-4">
          {/* Mobile collapsible toggle */}
          <button
            type="button"
            aria-expanded={mobileSettingsOpen}
            onClick={() => setMobileSettingsOpen((prev) => !prev)}
            className="flex w-full items-center justify-between rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-3 text-sm font-semibold text-[var(--color-ink)] lg:hidden"
          >
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[var(--color-cobalt)]" aria-hidden="true" />
              <span>{t.docSettingsToggle}</span>
            </span>
            {mobileSettingsOpen ? (
              <ChevronUp className="h-4 w-4 text-[var(--color-ink-soft)]" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[var(--color-ink-soft)]" aria-hidden="true" />
            )}
          </button>

          <div
            className={`mt-3 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-5 lg:mt-0 lg:block ${
              mobileSettingsOpen ? 'block' : 'hidden'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-[var(--color-ink)]">
                {t.docSettingsTitle}
              </h3>
              {pages.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="text-xs font-medium text-[var(--color-ink-soft)] transition-colors hover:text-[var(--color-incorrect)]"
                >
                  {t.clearAll}
                </button>
              )}
            </div>

            <div className="mt-4 space-y-5">
              {/* File Name */}
              <div>
                <label
                  htmlFor="safahati-filename"
                  className="mb-1.5 block text-xs font-medium text-[var(--color-ink-muted)]"
                >
                  {t.pdfFileNameLabel}
                </label>
                <input
                  id="safahati-filename"
                  type="text"
                  value={settings.fileName}
                  onChange={(e) => setSettings((prev) => ({ ...prev, fileName: e.target.value }))}
                  placeholder={t.pdfFileNamePlaceholder}
                  className="w-full rounded-lg border border-[var(--color-line)] bg-[var(--color-subtle)]/40 px-3 py-2 text-sm text-[var(--color-ink)] focus:border-[var(--color-cobalt)] focus:bg-[var(--color-surface)] focus:outline-none"
                />
              </div>

              {/* Quality & Compression Presets */}
              <div className="border-t border-[var(--color-line)] pt-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--color-ink)]">
                    {t.qualityAndSizeTitle}
                  </span>
                  <span
                    dir="ltr"
                    className="inline-block font-mono text-xs font-medium tabular-nums text-[var(--color-ink-muted)]"
                    style={{ direction: 'ltr', unicodeBidi: 'bidi-override' }}
                  >
                    {`~${formatMegabytes(stats.estimatedBytes)}`}
                  </span>
                </div>

                <div className="mt-2.5 grid grid-cols-4 gap-1 rounded-lg bg-[var(--color-subtle)] p-1">
                  {PRESET_ORDER.map((preset) => {
                    const active = settings.preset === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleSelectPreset(preset)}
                        className={`whitespace-nowrap rounded-md px-1.5 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                            : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                        }`}
                      >
                        {getPresetLabel(preset, lang)}
                      </button>
                    );
                  })}
                </div>

                {/* Size comparison & savings box */}
                <div className="mt-3 rounded-lg border border-[var(--color-line)] bg-[var(--color-subtle)]/55 px-3 py-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span
                      dir="ltr"
                      className="inline-block font-mono font-medium tabular-nums text-[var(--color-ink)]"
                      style={{ direction: 'ltr', unicodeBidi: 'bidi-override' }}
                    >
                      {`${formatMegabytes(stats.originalBytes)} → ${formatMegabytes(stats.estimatedBytes)}`}
                    </span>
                    {stats.savingsPercent > 0 ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-[var(--color-cobalt)]">
                        <span>{lang === 'ar' ? 'توفير' : 'Save'}</span>
                        <span
                          dir="ltr"
                          className="inline-block font-mono tabular-nums"
                          style={{ direction: 'ltr', unicodeBidi: 'bidi-override' }}
                        >
                          {`${stats.savingsPercent}%`}
                        </span>
                      </span>
                    ) : (
                      <span className="font-medium text-[var(--color-ink-soft)]">
                        {t.noSavingsLabel}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Quality Slider */}
              <div>
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="safahati-quality-slider"
                    className="font-medium text-[var(--color-ink-muted)]"
                  >
                    {t.qualityPercentLabel}
                  </label>
                  <span
                    dir="ltr"
                    className="inline-block font-mono font-medium tabular-nums text-[var(--color-ink)]"
                    style={{ direction: 'ltr', unicodeBidi: 'bidi-override' }}
                  >
                    {`${settings.qualityPercent}%`}
                  </span>
                </div>
                <input
                  id="safahati-quality-slider"
                  type="range"
                  min={30}
                  max={100}
                  step={1}
                  value={settings.qualityPercent}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      qualityPercent: Number(e.target.value),
                    }))
                  }
                  className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[var(--color-line)] accent-[var(--color-cobalt)]"
                />
              </div>

              {/* Max Long-Edge Resolution */}
              <div>
                <label
                  htmlFor="safahati-max-res"
                  className="mb-1.5 block text-xs font-medium text-[var(--color-ink-muted)]"
                >
                  {t.maxResolutionLabel}
                </label>
                <select
                  id="safahati-max-res"
                  value={settings.maxDimension}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      maxDimension: Number(e.target.value) as MaxDimensionOption,
                    }))
                  }
                  className="w-full rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)] focus:border-[var(--color-cobalt)] focus:outline-none"
                >
                  {MAX_DIMENSION_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt === 0 ? t.maxResOriginal : t.maxResPx(opt)}
                    </option>
                  ))}
                </select>
              </div>

              <p className="border-t border-[var(--color-line)] pt-4 text-center text-[11px] leading-relaxed text-[var(--color-ink-soft)]">
                {t.privacyNote}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
