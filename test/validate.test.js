import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMiningInput } from '../src/lib/validate.js';

test('parseMiningInput normaliza palabra y frase', () => {
  const input = parseMiningInput({ word: '  though ', sentence: '  I am   here though ', voiceId: 'voiceA12345' });
  assert.equal(input.word, 'though');
  assert.equal(input.sentence, 'I am here though');
  assert.equal(input.wordInSentence, true);
});

test('parseMiningInput detecta cuando la palabra no esta en la frase', () => {
  const input = parseMiningInput({ word: 'laughed', sentence: 'He laughed out loud.', voiceId: 'voiceA12345' });
  assert.equal(input.wordInSentence, true);

  const missing = parseMiningInput({ word: 'though', sentence: 'I am here.', voiceId: 'voiceA12345' });
  assert.equal(missing.wordInSentence, false);
});

test('parseMiningInput rechaza entradas vacias o demasiado largas', () => {
  assert.throws(() => parseMiningInput({ word: '', sentence: 'x' }), (err) => err.code === 'missing_word');
  assert.throws(() => parseMiningInput({ word: 'x', sentence: '' }), (err) => err.code === 'missing_sentence');
  assert.throws(
    () => parseMiningInput({ word: 'x', sentence: 'a'.repeat(400) }),
    (err) => err.code === 'sentence_too_long',
  );
});

test('parseMiningInput rechaza voces invalidas', () => {
  assert.throws(
    () => parseMiningInput({ word: 'x', sentence: 'x y', voiceId: 'voz con espacios' }),
    (err) => err.code === 'invalid_voice',
  );
});

test('parseMiningInput permite omitir la frase cuando requireSentence es false', () => {
  const input = parseMiningInput(
    { word: 'glimpse', sentence: '', voiceId: 'voiceA12345' },
    { requireSentence: false },
  );
  assert.equal(input.word, 'glimpse');
  assert.equal(input.sentence, '');
  assert.equal(input.wordInSentence, false);

  // Con frase presente el chequeo de presencia sigue funcionando
  const withSentence = parseMiningInput(
    { word: 'glimpse', sentence: 'a glimpse of her', voiceId: 'voiceA12345' },
    { requireSentence: false },
  );
  assert.equal(withSentence.wordInSentence, true);

  // La palabra sigue siendo obligatoria
  assert.throws(
    () => parseMiningInput({ word: '', sentence: '' }, { requireSentence: false }),
    (err) => err.code === 'missing_word',
  );
});
