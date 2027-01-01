import { PDFDocument } from 'pdf-lib';
import type { SafahatiPage, SafahatiSettings } from '../types/safahati';
import { computeScaledDimensions, sanitizePdfFileName } from './safahatiLogic';

const A4_WIDTH_PT = 595.28;
const A4_HEIGHT_PT = 841.89;

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image data.'));
    img.src = dataUrl;
  });
}

async function canvasToJpegBytes(
  canvas: HTMLCanvasElement,
  qualityPercent: number
): Promise<Uint8Array> {
  const quality = Math.max(0.3, Math.min(1, qualityPercent / 100));
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/jpeg', quality)
  );
  if (!blob) {
    throw new Error('Could not compress image in browser canvas.');
  }
  const buffer = await blob.arrayBuffer();
  return new Uint8Array(buffer);
}

/**
 * Renders a Safahati image page onto a canvas applying rotation + maxDimension resize + JPEG compression.
 */
async function renderCompressedPageJpeg(
  page: SafahatiPage,
  settings: SafahatiSettings
): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  if (!page.dataUrl) {
    throw new Error('Missing image source for page.');
  }
  const img = await loadImage(page.dataUrl);
  const naturalW = img.naturalWidth || page.width || 1200;
  const naturalH = img.naturalHeight || page.height || 1600;
  const scaled = computeScaledDimensions(naturalW, naturalH, settings.maxDimension);

  const isQuarterTurn = page.rotation === 90 || page.rotation === 270;
  const outW = isQuarterTurn ? scaled.height : scaled.width;
  const outH = isQuarterTurn ? scaled.width : scaled.height;

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is not available.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, outW, outH);
  ctx.save();
  ctx.translate(outW / 2, outH / 2);
  ctx.rotate((page.rotation * Math.PI) / 180);
  ctx.drawImage(img, -scaled.width / 2, -scaled.height / 2, scaled.width, scaled.height);
  ctx.restore();

  const bytes = await canvasToJpegBytes(canvas, settings.qualityPercent);
  return { bytes, width: outW, height: outH };
}

/**
 * Generates a real multi-page PDF File directly in the browser using pdf-lib.
 */
export async function buildPdfFileFromPages(
  pages: SafahatiPage[],
  settings: SafahatiSettings
): Promise<{ file: File; actualBytes: number }> {
  if (pages.length === 0) {
    throw new Error('Add at least one page before building a PDF.');
  }

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(settings.fileName.trim() || 'ChapterCheck Notes');
  pdfDoc.setCreator('ChapterCheck - Safahati PDF');

  for (const page of pages) {
    if (page.kind === 'blank' || !page.dataUrl) {
      pdfDoc.addPage([A4_WIDTH_PT, A4_HEIGHT_PT]);
      continue;
    }

    const { bytes, width, height } = await renderCompressedPageJpeg(page, settings);
    const embeddedImage = await pdfDoc.embedJpg(bytes);

    // Match page orientation to the rotated image, keeping crisp A4-proportional sizing
    const isLandscape = width > height;
    const targetW = isLandscape ? A4_HEIGHT_PT : A4_WIDTH_PT;
    const targetH = isLandscape ? A4_WIDTH_PT : A4_HEIGHT_PT;
    const margin = 12;
    const availW = targetW - margin * 2;
    const availH = targetH - margin * 2;
    const scale = Math.min(availW / width, availH / height);
    const drawW = width * scale;
    const drawH = height * scale;

    const pdfPage = pdfDoc.addPage([targetW, targetH]);
    pdfPage.drawImage(embeddedImage, {
      x: (targetW - drawW) / 2,
      y: (targetH - drawH) / 2,
      width: drawW,
      height: drawH,
    });
  }

  const pdfBytes = await pdfDoc.save();
  const safeName = sanitizePdfFileName(settings.fileName);
  const blobBytes = new Uint8Array(pdfBytes);
  const file = new File([blobBytes], safeName, { type: 'application/pdf' });
  return { file, actualBytes: file.size };
}

/**
 * Generates clean, realistic sample notebook page data URLs so users can test Safahati PDF immediately.
 */
export function createSampleNotebookPageDataUrls(): Array<{
  title: string;
  dataUrl: string;
  width: number;
  height: number;
  originalSizeBytes: number;
}> {
  const samples = [
    {
      title: 'ملخص التنفس الخلوي - ص 1',
      heading: 'الفصل ٤: التنفس الخلوي',
      lines: [
        '• التحلل السكري: يحدث في السيتوبلازم',
        '• ينتج 2 ATP صافي + 2 NADH لكل جزيء غلوكوز',
        '• لا يحتاج إلى الأكسجين مباشرةً',
        '• البيروفات يتحول إلى أسيتيل مرافق الإنزيم أ',
      ],
      accent: '#1d4ed8',
    },
    {
      title: 'دورة كريبس وسلسلة نقل الإلكترون - ص 2',
      heading: 'الميتوكوندريا وإنتاج الطاقة',
      lines: [
        '• دورة كريبس تحدث في الحشوة (Matrix)',
        '• تطلق CO₂ وتولّد NADH و FADH₂',
        '• تتوقف الدورة دون أكسجين بسبب تراكم النواقل',
        '• الفسفرة التأكسدية تنتج أغلب ATP',
      ],
      accent: '#047857',
    },
  ];

  return samples.map((sample) => {
    const w = 900;
    const h = 1200;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Subtle ruled notebook paper look
      ctx.fillStyle = '#fbfcfe';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#e5ebf5';
      ctx.lineWidth = 2;
      for (let y = 160; y < h - 80; y += 64) {
        ctx.beginPath();
        ctx.moveTo(64, y);
        ctx.lineTo(w - 64, y);
        ctx.stroke();
      }
      // Subtle top accent bar
      ctx.fillStyle = sample.accent;
      ctx.fillRect(64, 72, w - 128, 6);

      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#141923';
      ctx.font = 'bold 46px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(sample.heading, w - 72, 138);

      ctx.fillStyle = '#334155';
      ctx.font = '32px "IBM Plex Sans Arabic", sans-serif';
      sample.lines.forEach((line, idx) => {
        ctx.fillText(line, w - 72, 260 + idx * 128);
      });

      ctx.fillStyle = '#64748b';
      ctx.font = '24px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText('دفتر الملاحظات · صفحة تجريبية', w - 72, h - 56);
    }
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const approxBytes = Math.round(((dataUrl.split(',')[1]?.length ?? 120000) * 3) / 4);
    return {
      title: sample.title,
      dataUrl,
      width: w,
      height: h,
      originalSizeBytes: approxBytes,
    };
  });
}

export function triggerBrowserDownload(file: File) {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = file.name;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
