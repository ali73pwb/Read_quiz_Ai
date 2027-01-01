import type { MaxDimensionOption, SafahatiPage, SafahatiSettings } from '../types/safahati';

export function rotatePageDegrees(current: 0 | 90 | 180 | 270): 0 | 90 | 180 | 270 {
  return ((current + 90) % 360) as 0 | 90 | 180 | 270;
}

export function computeScaledDimensions(
  width: number,
  height: number,
  maxDimension: MaxDimensionOption
): { width: number; height: number } {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));
  if (!maxDimension || maxDimension <= 0) {
    return { width: safeW, height: safeH };
  }
  const longest = Math.max(safeW, safeH);
  if (longest <= maxDimension) {
    return { width: safeW, height: safeH };
  }
  const scale = maxDimension / longest;
  return {
    width: Math.max(1, Math.round(safeW * scale)),
    height: Math.max(1, Math.round(safeH * scale)),
  };
}

export function estimateCompressedPageBytes(
  page: SafahatiPage,
  settings: Pick<SafahatiSettings, 'preset' | 'qualityPercent' | 'maxDimension'>
): number {
  if (page.kind === 'blank') {
    return 1800; // Lightweight A4 blank page overhead
  }
  if (typeof page.estimatedCompressedBytes === 'number' && page.estimatedCompressedBytes > 0) {
    return page.estimatedCompressedBytes;
  }

  const scaled = computeScaledDimensions(page.width || 1200, page.height || 1600, settings.maxDimension);
  const origPixels = Math.max(1, (page.width || 1200) * (page.height || 1600));
  const newPixels = Math.max(1, scaled.width * scaled.height);
  const pixelFactor = newPixels / origPixels;

  if (settings.preset === 'original' && settings.qualityPercent >= 95 && pixelFactor >= 0.99) {
    return page.originalSizeBytes;
  }

  // Smooth empirical estimate matching JPEG recompression behavior
  const q = Math.max(30, Math.min(100, settings.qualityPercent));
  const qualityFactor = Math.min(1, 0.22 + Math.pow(q / 100, 1.55) * 0.85);
  const estimated = Math.round(page.originalSizeBytes * pixelFactor * qualityFactor);
  return Math.max(8 * 1024, Math.min(estimated, page.originalSizeBytes));
}

export interface DocumentSizeStats {
  totalPages: number;
  imageCount: number;
  blankCount: number;
  originalBytes: number;
  estimatedBytes: number;
  savingsPercent: number;
}

export function computeDocumentSizeStats(
  pages: SafahatiPage[],
  settings: Pick<SafahatiSettings, 'preset' | 'qualityPercent' | 'maxDimension'>
): DocumentSizeStats {
  let imageCount = 0;
  let blankCount = 0;
  let originalBytes = 0;
  let estimatedBytes = 0;

  for (const p of pages) {
    if (p.kind === 'blank') {
      blankCount += 1;
      estimatedBytes += 1800;
    } else {
      imageCount += 1;
      originalBytes += p.originalSizeBytes;
      estimatedBytes += estimateCompressedPageBytes(p, settings);
    }
  }

  const pdfOverhead = pages.length > 0 ? 4000 : 0;
  const totalEstimated = estimatedBytes + (imageCount > 0 ? pdfOverhead : 0);

  let savingsPercent = 0;
  if (originalBytes > 0 && totalEstimated < originalBytes) {
    savingsPercent = Math.round(((originalBytes - totalEstimated) / originalBytes) * 100);
  }

  return {
    totalPages: pages.length,
    imageCount,
    blankCount,
    originalBytes,
    estimatedBytes: pages.length === 0 ? 0 : totalEstimated,
    savingsPercent,
  };
}

export function sanitizePdfFileName(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/\.pdf$/i, '')
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  const base = cleaned || 'دفتر_الفصل';
  return `${base}.pdf`;
}

export function movePageByIndex<T>(items: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length
  ) {
    return items;
  }
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function insertBlankAt<T>(items: T[], index: number, blankItem: T): T[] {
  const clamped = Math.max(0, Math.min(index, items.length));
  const next = [...items];
  next.splice(clamped, 0, blankItem);
  return next;
}

export function duplicatePageAt<T extends { id: string; title: string }>(
  items: T[],
  index: number,
  newId: string,
  suffix = ' (نسخة)'
): T[] {
  if (index < 0 || index >= items.length) return items;
  const source = items[index];
  const copy: T = {
    ...source,
    id: newId,
    title: source.title.includes('(نسخة)') || source.title.includes('(copy)')
      ? source.title
      : `${source.title}${suffix}`,
  };
  const next = [...items];
  next.splice(index + 1, 0, copy);
  return next;
}

export function formatMegabytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb < 10 ? 1 : 0)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}
