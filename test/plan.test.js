import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';

const tempCache = fs.mkdtempSync(path.join(os.tmpdir(), 'anki-miner-plan-'));
process.env.CACHE_DIR = tempCache;
process.env.ELEVENLABS_API_KEY = 'test-key';
process.env.ELEVENLABS_VOICE_ID = 'voice123456';

const { audioDir, planAudios } = await import('../src/services/elevenlabs.js');

test('planAudios reporta cache y caracteres sin llamar a la API', async () => {
  fs.mkdirSync(audioDir(), { recursive: true });

  const plan = await planAudios({
    word: 'glimpse',
    sentence: 'I caught a glimpse of her in the crowd.',
    voiceId: 'voiceA12345',
  });

  assert.equal(plan.word.cached, false);
  assert.equal(plan.sentence.cached, false);
  assert.equal(plan.word.chars, 'glimpse'.length);
  // la frase recibe punto final al calcularse
  assert.equal(plan.sentence.chars, 'I caught a glimpse of her in the crowd.'.length);
  assert.equal(
    plan.totalChars,
    plan.word.chars + plan.sentence.chars,
    'sin cache, el total es la suma de ambos',
  );
  assert.match(plan.word.filename, /^glimpse__word__[0-9a-f]{10}\.mp3$/);
  assert.equal(plan.word.url, `/api/media/${plan.word.filename}`);
});

test('planAudios descuenta del total lo que ya esta en cache', async () => {
  fs.mkdirSync(audioDir(), { recursive: true });

  const fresh = await planAudios({ word: 'glimpse', sentence: 'I caught a glimpse.', voiceId: 'voiceA12345' });
  fs.writeFileSync(path.join(audioDir(), fresh.word.filename), Buffer.alloc(2048, 1));

  const cached = await planAudios({ word: 'glimpse', sentence: 'I caught a glimpse.', voiceId: 'voiceA12345' });

  assert.equal(cached.word.cached, true);
  assert.equal(cached.sentence.cached, false);
  assert.equal(cached.totalChars, cached.sentence.chars, 'el audio cacheado no cuesta creditos');
});

test('planAudios cambia el hash cuando cambia la voz', async () => {
  const a = await planAudios({ word: 'glimpse', sentence: 'I saw it.', voiceId: 'voiceA12345' });
  const b = await planAudios({ word: 'glimpse', sentence: 'I saw it.', voiceId: 'voiceB67890' });
  assert.notEqual(a.word.filename, b.word.filename);
});
