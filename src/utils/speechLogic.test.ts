import assert from 'node:assert/strict';
import test from 'node:test';
import {
  detectTextLanguage,
  estimateSpeechDurationSeconds,
  filterVoicesByLanguage,
  formatAudioTime,
  pickBestVoice,
} from './speechLogic.ts';
import type { VoiceOptionLike } from './speechLogic.ts';

const SAMPLE_VOICES: VoiceOptionLike[] = [
  { voiceURI: 'fr-1', name: 'Amelie', lang: 'fr-FR', localService: true },
  { voiceURI: 'ar-1', name: 'Maged', lang: 'ar-SA', localService: true },
  { voiceURI: 'ar-2', name: 'Google Arabic', lang: 'ar-EG', localService: false },
  { voiceURI: 'en-1', name: 'Samantha', lang: 'en-US', localService: true, default: true },
  { voiceURI: 'en-2', name: 'Daniel', lang: 'en-GB', localService: true },
];

test('detectTextLanguage identifies Arabic and English accurately', () => {
  assert.equal(detectTextLanguage('التحلل السكري يحدث في السيتوبلازم'), 'ar');
  assert.equal(detectTextLanguage('Glycolysis happens in the cytoplasm.'), 'en');
  assert.equal(detectTextLanguage('123 456', 'en'), 'en');
  assert.equal(detectTextLanguage('   ', 'ar'), 'ar');
});

test('estimateSpeechDurationSeconds scales with word count and rate', () => {
  const short = estimateSpeechDurationSeconds('Hello world', 1);
  const long = estimateSpeechDurationSeconds(
    'This is a longer explanation sentence covering several biological stages carefully.',
    1
  );
  assert.ok(short >= 2);
  assert.ok(long > short);
  const faster = estimateSpeechDurationSeconds(
    'This is a longer explanation sentence covering several biological stages carefully.',
    1.5
  );
  assert.ok(faster < long);
});

test('formatAudioTime formats seconds as m:ss', () => {
  assert.equal(formatAudioTime(0), '0:00');
  assert.equal(formatAudioTime(4.9), '0:04');
  assert.equal(formatAudioTime(65), '1:05');
  assert.equal(formatAudioTime(-3), '0:00');
});

test('filterVoicesByLanguage and pickBestVoice respect preference and language fallback', () => {
  const arabicVoices = filterVoicesByLanguage(SAMPLE_VOICES, 'ar');
  assert.equal(arabicVoices.length, 2);

  assert.equal(pickBestVoice(SAMPLE_VOICES, 'ar', 'ar-2')?.voiceURI, 'ar-2');
  assert.equal(pickBestVoice(SAMPLE_VOICES, 'en')?.voiceURI, 'en-1');
  assert.equal(pickBestVoice(SAMPLE_VOICES, 'ar')?.voiceURI, 'ar-1');
  assert.equal(pickBestVoice([], 'en'), null);
});
