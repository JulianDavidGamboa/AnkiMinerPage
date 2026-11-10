import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';

const tempCache = fs.mkdtempSync(path.join(os.tmpdir(), 'anki-miner-test-'));
process.env.CACHE_DIR = tempCache;
process.env.ELEVENLABS_API_KEY = 'test-key';
process.env.ELEVENLABS_VOICE_ID = 'voice123456';

const { buildAudioPlan, synthesize, audioDir } = await import('../src/services/elevenlabs.js');

const originalFetch = globalThis.fetch;

test.afterEach(() => {
  globalThis.fetch = originalFetch;
});

test('buildAudioPlan es deterministico y cambia el hash con la voz', () => {
  const a = buildAudioPlan({ word: 'though', kind: 'word', voiceId: 'voiceA12345' });
  const b = buildAudioPlan({ word: 'though', kind: 'word', voiceId: 'voiceA12345' });
  const c = buildAudioPlan({ word: 'though', kind: 'word', voiceId: 'voiceB12345' });

  assert.equal(a.filename, b.filename);
  assert.notEqual(a.filename, c.filename);
  assert.match(a.filename, /^though__word__[0-9a-f]{10}\.mp3$/);
});

test('buildAudioPlan agrega puntuacion final a la frase', () => {
  const plan = buildAudioPlan({ word: 'though', sentence: 'I am here', kind: 'sentence' });
  assert.equal(plan.text, 'I am here.');
});

test('synthesize reutiliza el archivo del cache sin llamar a la API', async () => {
  let called = false;
  globalThis.fetch = async () => {
    called = true;
    throw new Error('no deberia llamarse');
  };

  const plan = buildAudioPlan({ word: 'cached', kind: 'word', voiceId: 'voiceA12345' });
  fs.mkdirSync(audioDir(), { recursive: true });
  fs.writeFileSync(path.join(audioDir(), plan.filename), Buffer.alloc(2048, 1));

  const result = await synthesize({ word: 'cached', kind: 'word', voiceId: 'voiceA12345' });

  assert.equal(called, false);
  assert.equal(result.cached, true);
  assert.equal(result.filename, plan.filename);
});

test('synthesize descarga y guarda el mp3 cuando no hay cache', async () => {
  const payload = Buffer.alloc(4096, 7);
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    arrayBuffer: async () => payload,
  });

  const result = await synthesize({ word: 'fresh', kind: 'word', voiceId: 'voiceA12345' });

  assert.equal(result.cached, false);
  assert.ok(fs.existsSync(result.filePath));
  assert.equal(fs.statSync(result.filePath).size, payload.length);
});

test('synthesize mapea el 402 de voces de libreria', async () => {
  globalThis.fetch = async () => ({
    ok: false,
    status: 402,
    text: async () =>
      JSON.stringify({
        detail: { code: 'paid_plan_required', message: 'Free users cannot use library voices via the API.' },
      }),
  });

  await assert.rejects(
    () => synthesize({ word: 'paid', kind: 'word', voiceId: 'voiceA12345' }),
    (err) => err.status === 402 && err.code === 'voice_requires_paid_plan',
  );
});
