import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDocumentSizeStats,
  computeScaledDimensions,
  duplicatePageAt,
  formatMegabytes,
  insertBlankAt,
  movePageByIndex,
  rotatePageDegrees,
  sanitizePdfFileName,
} from './safahatiLogic';
import type { SafahatiPage } from '../types/safahati';

test('rotatePageDegrees cycles cleanly through 0, 90, 180, 270', () => {
  assert.equal(rotatePageDegrees(0), 90);
  assert.equal(rotatePageDegrees(90), 180);
  assert.equal(rotatePageDegrees(180), 270);
  assert.equal(rotatePageDegrees(270), 0);
});

test('computeScaledDimensions scales long edge proportionally without upscaling', () => {
  assert.deepEqual(computeScaledDimensions(3200, 2400, 1600), { width: 1600, height: 1200 });
  assert.deepEqual(computeScaledDimensions(900, 1200, 1600), { width: 900, height: 1200 });
  assert.deepEqual(computeScaledDimensions(3200, 2400, 0), { width: 3200, height: 2400 });
});

test('computeDocumentSizeStats calculates accurate totals and savings percent', () => {
  const pages: SafahatiPage[] = [
    {
      id: 'p1',
      kind: 'image',
      title: 'Page 1',
      rotation: 0,
      originalSizeBytes: 1_000_000,
      width: 2400,
      height: 3200,
    },
    {
      id: 'p2',
      kind: 'blank',
      title: 'Blank',
      rotation: 0,
      originalSizeBytes: 0,
      width: 595,
      height: 842,
    },
  ];

  const balanced = computeDocumentSizeStats(pages, {
    preset: 'balanced',
    qualityPercent: 72,
    maxDimension: 1600,
  });
  assert.equal(balanced.totalPages, 2);
  assert.equal(balanced.imageCount, 1);
  assert.equal(balanced.blankCount, 1);
  assert.equal(balanced.originalBytes, 1_000_000);
  assert.ok(balanced.estimatedBytes < balanced.originalBytes);
  assert.ok(balanced.savingsPercent > 0);
});

test('reorder, insertBlankAt, and duplicatePageAt preserve order cleanly', () => {
  const items = [
    { id: 'a', title: 'One' },
    { id: 'b', title: 'Two' },
    { id: 'c', title: 'Three' },
  ];
  assert.deepEqual(movePageByIndex(items, 0, 2).map((x) => x.id), ['b', 'c', 'a']);
  assert.deepEqual(insertBlankAt(items, 1, { id: 'x', title: 'Blank' }).map((x) => x.id), [
    'a',
    'x',
    'b',
    'c',
  ]);
  const duped = duplicatePageAt(items, 1, 'b2', ' (copy)');
  assert.deepEqual(duped.map((x) => x.id), ['a', 'b', 'b2', 'c']);
  assert.equal(duped[2].title, 'Two (copy)');
});

test('sanitizePdfFileName and formatMegabytes format safely', () => {
  assert.equal(sanitizePdfFileName('  chapter 4: notes/part 1  '), 'chapter 4_ notes_part 1.pdf');
  assert.equal(sanitizePdfFileName('كتالوج الصفحات.PDF'), 'كتالوج الصفحات.pdf');
  assert.equal(sanitizePdfFileName('   '), 'دفتر_الفصل.pdf');
  assert.equal(formatMegabytes(1_640_000), '1.56 MB');
});
