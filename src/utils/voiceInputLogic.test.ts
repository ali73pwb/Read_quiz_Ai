import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatRecordingTime,
  matchBooleanBySpeech,
  matchOptionBySpeech,
  mergeTranscriptText,
  normalizeAudioMimeType,
} from './voiceInputLogic.ts';

test('normalizeAudioMimeType strips codecs and normalizes m4a', () => {
  assert.equal(normalizeAudioMimeType('audio/webm;codecs=opus'), 'audio/webm');
  assert.equal(normalizeAudioMimeType('audio/X-M4A; charset=utf-8'), 'audio/mp4');
  assert.equal(normalizeAudioMimeType(''), 'audio/webm');
});

test('formatRecordingTime formats mm:ss cleanly', () => {
  assert.equal(formatRecordingTime(0), '0:00');
  assert.equal(formatRecordingTime(7), '0:07');
  assert.equal(formatRecordingTime(74), '1:14');
});

test('mergeTranscriptText appends cleanly without duplicate spaces', () => {
  assert.equal(mergeTranscriptText('', 'hello world'), 'hello world');
  assert.equal(mergeTranscriptText('التحلل', 'السكري'), 'التحلل السكري');
  assert.equal(mergeTranscriptText('existing', '   '), 'existing');
});

test('matchBooleanBySpeech handles Arabic and English true/false responses', () => {
  assert.equal(matchBooleanBySpeech('صح'), true);
  assert.equal(matchBooleanBySpeech('صحيحة'), true);
  assert.equal(matchBooleanBySpeech('True'), true);
  assert.equal(matchBooleanBySpeech('خطأ'), false);
  assert.equal(matchBooleanBySpeech('غلط'), false);
  assert.equal(matchBooleanBySpeech('false'), false);
  assert.equal(matchBooleanBySpeech('ما ادري'), null);
});

test('matchOptionBySpeech matches letters, ordinals, and option keywords', () => {
  const options = ['الفسفرة التأكسدية', 'دورة كريبس', 'التحلل السكري', 'أكسدة البيروفات'];
  assert.equal(matchOptionBySpeech('C', options, 'ar'), 2);
  assert.equal(matchOptionBySpeech('الخيار الأول', options, 'ar'), 0);
  assert.equal(matchOptionBySpeech('دورة كريبس', options, 'ar'), 1);
  assert.equal(matchOptionBySpeech('التحلل السكري يصير بالسيتوبلازم', options, 'ar'), 2);
  assert.equal(matchOptionBySpeech('ما أعرف الإجابة', options, 'ar'), null);
});
