import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateQuizResults,
  computeLibrarySummary,
  deriveChapterTitle,
  evaluateObjectiveAnswer,
  filterLibraryAttempts,
  finalizeAnswers,
  formatDuration,
  formatFileSize,
  getMissedQuestions,
  scoreShortAnswerLocally,
  validatePastedText,
  validatePdfFile,
} from './quizLogic';
import type { QuizAttempt, QuizQuestion, UserAnswer } from '../types/quiz';

const sampleQuestions: QuizQuestion[] = [
  {
    id: 'q1',
    type: 'multiple_choice',
    prompt: 'Where does glycolysis take place?',
    options: ['Mitochondrial matrix', 'Cytoplasm', 'Nucleus', 'Golgi apparatus'],
    correctAnswerIndex: 1,
    explanation: 'Glycolysis breaks glucose down in the cytoplasm.',
    sourceExcerpt: 'Glycolysis occurs in the cytoplasm of the cell.',
    topic: 'Glycolysis',
  },
  {
    id: 'q2',
    type: 'true_false',
    prompt: 'The citric acid cycle requires oxygen indirectly to continue.',
    correctBoolean: true,
    explanation: 'Without oxygen, electron carriers cannot be re-oxidized.',
    sourceExcerpt: 'Although oxygen is not a direct substrate, the cycle stalls without it.',
    topic: 'Citric Acid Cycle',
  },
  {
    id: 'q3',
    type: 'short_answer',
    prompt: 'Why is the proton gradient important in oxidative phosphorylation?',
    referenceAnswer: 'ATP synthase uses the electrochemical proton gradient to synthesize ATP.',
    keyPoints: ['Electrochemical proton gradient', 'Drives ATP synthase to make ATP'],
    explanation: 'Protons flow back across the inner membrane through ATP synthase.',
    sourceExcerpt: 'Chemiosmosis couples proton flow to ATP synthesis.',
    topic: 'Oxidative Phosphorylation',
  },
];

test('deriveChapterTitle cleans filenames into readable titles', () => {
  assert.equal(deriveChapterTitle('chapter_04-cellular_respiration.pdf'), 'Chapter 04 Cellular Respiration');
  assert.equal(deriveChapterTitle('biology--intro.PDF'), 'Biology Intro');
  assert.equal(deriveChapterTitle('.pdf'), 'Untitled Chapter');
});

test('validatePdfFile enforces extension, mime, non-empty, and size limit', () => {
  assert.equal(validatePdfFile({ name: 'ch1.pdf', type: 'application/pdf', size: 1024 }), null);
  assert.match(validatePdfFile({ name: 'notes.txt', type: 'text/plain', size: 500 }) ?? '', /valid PDF/i);
  assert.match(validatePdfFile({ name: 'empty.pdf', type: 'application/pdf', size: 0 }) ?? '', /empty/i);
  assert.match(validatePdfFile({ name: 'huge.pdf', type: 'application/pdf', size: 20 * 1024 * 1024 }) ?? '', /too large/i);
});

test('validatePastedText rejects empty and too-short excerpts', () => {
  assert.match(validatePastedText('   ') ?? '', /Paste a chapter excerpt/i);
  assert.match(validatePastedText('Short sentence.') ?? '', /120 characters/i);
  assert.equal(validatePastedText('A'.repeat(140)), null);
});

test('formatFileSize and formatDuration format numbers cleanly', () => {
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(1536), '1.5 KB');
  assert.equal(formatFileSize(2.4 * 1024 * 1024), '2.4 MB');
  assert.equal(formatDuration(42), '42s');
  assert.equal(formatDuration(125), '2m 05s');
});

test('evaluateObjectiveAnswer handles multiple choice and true/false accurately', () => {
  assert.equal(evaluateObjectiveAnswer(sampleQuestions[0], { selectedOptionIndex: 1 }), true);
  assert.equal(evaluateObjectiveAnswer(sampleQuestions[0], { selectedOptionIndex: 0 }), false);
  assert.equal(evaluateObjectiveAnswer(sampleQuestions[1], { selectedBoolean: true }), true);
  assert.equal(evaluateObjectiveAnswer(sampleQuestions[1], { selectedBoolean: false }), false);
});

test('scoreShortAnswerLocally evaluates key points deterministically', () => {
  const strong = scoreShortAnswerLocally(
    sampleQuestions[2],
    'The electrochemical proton gradient drives ATP synthase to make ATP.'
  );
  assert.equal(strong.isCorrect, true);
  assert.equal(strong.score, 100);

  const weak = scoreShortAnswerLocally(sampleQuestions[2], 'It happens inside cells.');
  assert.equal(weak.isCorrect, false);
  assert.equal(weak.keyPointsMissed.length, 2);
});

test('calculateQuizResults, finalizeAnswers, and getMissedQuestions stay consistent', () => {
  const answers: Record<string, UserAnswer> = {
    q1: { questionId: 'q1', selectedOptionIndex: 1, isChecked: false, isCorrect: false },
    q2: { questionId: 'q2', selectedBoolean: false, isChecked: false, isCorrect: false },
  };
  const finalized = finalizeAnswers(sampleQuestions, answers);
  const results = calculateQuizResults(sampleQuestions, finalized);

  assert.equal(results.totalQuestions, 3);
  assert.equal(results.correctCount, 1);
  assert.equal(results.incorrectCount, 1);
  assert.equal(results.skippedCount, 1);
  assert.equal(results.percentage, 33);
  assert.equal(results.topicStats.length, 3);
  assert.equal(results.topicStats[0].percentage, 0);

  const missed = getMissedQuestions(sampleQuestions, finalized);
  assert.deepEqual(
    missed.map((q) => q.id),
    ['q2', 'q3']
  );
});

test('computeLibrarySummary and filterLibraryAttempts compute accurate stats', () => {
  const makeAttempt = (id: string, title: string, correctCount: number, totalQuestions: number): QuizAttempt => ({
    id,
    quizId: `quiz-${id}`,
    title,
    sourceType: 'pdf',
    difficulty: 'intermediate',
    totalQuestions,
    correctCount,
    incorrectCount: totalQuestions - correctCount,
    skippedCount: 0,
    percentage: Math.round((correctCount / totalQuestions) * 100),
    completedAt: '2026-12-25T10:00:00.000Z',
    durationSeconds: 180,
    answers: {},
    quiz: {
      id: `quiz-${id}`,
      title,
      sourceType: 'pdf',
      summary: 'Summary',
      difficulty: 'intermediate',
      format: 'multiple_choice',
      studyMode: 'instant',
      questions: sampleQuestions,
      createdAt: '2026-12-25T10:00:00.000Z',
    },
  });

  const attempts = [
    makeAttempt('1', 'Chapter 1: Cell Structure', 8, 10),
    makeAttempt('2', 'Chapter 1: Cell Structure', 10, 10),
    makeAttempt('3', 'Chapter 2: Genetics', 6, 10),
  ];

  const summary = computeLibrarySummary(attempts);
  assert.equal(summary.chaptersCount, 2);
  assert.equal(summary.totalAnswered, 30);
  assert.equal(summary.averageAccuracy, 80);

  assert.equal(filterLibraryAttempts(attempts, '', 'mastered').length, 2);
  assert.equal(filterLibraryAttempts(attempts, '', 'needs_review').length, 1);
  assert.equal(filterLibraryAttempts(attempts, 'genetics', 'all').length, 1);
});
