import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDeckQuery,
  buildDuplicateQuery,
  classifyCard,
  findWord,
  invoke,
  storeMediaFile,
} from '../src/services/anki.js';

const originalFetch = globalThis.fetch;

function mockFetch(handler) {
  const calls = [];
  globalThis.fetch = async (url, options) => {
    const body = JSON.parse(options.body);
    calls.push({ url, body });
    const result = handler(body);
    return {
      ok: result.httpOk ?? true,
      status: result.httpStatus ?? 200,
      json: async () => ({ result: result.result ?? null, error: result.error ?? null }),
    };
  };
  return calls;
}

test.afterEach(() => {
  globalThis.fetch = originalFetch;
});

test('buildDuplicateQuery escapa comillas y usa el deck configurado', () => {
  const query = buildDuplicateQuery('laughed out');
  assert.match(query, /^deck:"Mining Words" Word:"laughed out"$/);
});

test('buildDuplicateQuery neutraliza comillas maliciosas', () => {
  const query = buildDuplicateQuery('foo" bar');
  assert.equal(query, 'deck:"Mining Words" Word:"foo bar"');
});

test('buildDeckQuery apunta al deck configurado', () => {
  assert.equal(buildDeckQuery(), 'deck:"Mining Words"');
});

test('classifyCard traduce el estado de Anki al vocabulario de la UI', () => {
  assert.equal(classifyCard({ type: 0, queue: 0 }), 'new');
  assert.equal(classifyCard({ type: 1, queue: 1 }), 'learning');
  assert.equal(classifyCard({ type: 3, queue: 1 }), 'learning');
  assert.equal(classifyCard({ type: 2, queue: 2, interval: 20 }), 'young');
  assert.equal(classifyCard({ type: 2, queue: 2, interval: 21 }), 'mature');
  assert.equal(classifyCard({ type: 2, queue: -1, interval: 365 }), 'suspended');
  assert.equal(classifyCard(null), 'unknown');
});

test('findWord devuelve nota, estado y metadatos de la tarjeta', async () => {
  mockFetch((body) => {
    if (body.action === 'findNotes') return { result: [123] };
    if (body.action === 'notesInfo') {
      return {
        result: [
          {
            noteId: 123,
            deckName: 'Mining Words',
            modelName: 'English Vocab Pro',
            fields: { Word: { value: 'glimpse' } },
          },
        ],
      };
    }
    if (body.action === 'findCards') return { result: [456] };
    if (body.action === 'cardsInfo') {
      return {
        result: [
          { type: 2, queue: 2, interval: 45, due: 1, reps: 6, lapses: 0, deckName: 'Mining Words' },
        ],
      };
    }
    return { result: null };
  });

  const match = await findWord('Glimpse');

  assert.equal(match.noteId, 123);
  assert.equal(match.deck, 'Mining Words');
  assert.equal(match.scope, 'deck');
  assert.equal(match.card.interval, 45);
  assert.equal(match.card.state, 'mature');
});

test('findWord avisa cuando la palabra esta en otro deck', async () => {
  const queries = [];
  mockFetch((body) => {
    if (body.action === 'findNotes') {
      queries.push(body.params.query);
      return { result: body.params.query.includes('-deck:') ? [999] : [] };
    }
    if (body.action === 'notesInfo') {
      return {
        result: [
          {
            noteId: 999,
            modelName: 'English Vocab Pro',
            fields: { Word: { value: 'glimpse' } },
          },
        ],
      };
    }
    if (body.action === 'findCards') return { result: [1000] };
    if (body.action === 'cardsInfo') {
      return {
        result: [{ type: 2, queue: 2, interval: 60, deckName: 'English Mining' }],
      };
    }
    return { result: null };
  });

  const match = await findWord('glimpse');

  assert.equal(match.scope, 'collection');
  assert.equal(match.deck, 'English Mining');
  assert.equal(queries.length, 2, 'primero busca en el deck y luego en el resto');
  assert.match(queries[1], /-deck:"Mining Words"/);
});

test('findWord devuelve null cuando la palabra no existe', async () => {
  mockFetch((body) =>
    body.action === 'findNotes' ? { result: [] } : { result: null },
  );
  assert.equal(await findWord('glimpse'), null);
});

test('invoke serializa las llamadas a AnkiConnect', async () => {
  let active = 0;
  let maxActive = 0;

  globalThis.fetch = async () => {
    active += 1;
    maxActive = Math.max(maxActive, active);
    await new Promise((resolve) => setTimeout(resolve, 5));
    active -= 1;
    return {
      ok: true,
      status: 200,
      json: async () => ({ result: 1, error: null }),
    };
  };

  await Promise.all([
    invoke('version'),
    invoke('deckNames'),
    invoke('findNotes', { query: 'deck:"Mining Words"' }),
  ]);

  assert.equal(maxActive, 1, 'AnkiConnect rechaza requests concurrentes');
});

test('storeMediaFile usa la ruta absoluta y luego cae a base64', async () => {
  const calls = mockFetch((body) => {
    if (body.params.path) {
      return { result: null, error: 'path not allowed' };
    }
    return { result: 'ok' };
  });

  const result = await storeMediaFile({
    filename: 'word.mp3',
    filePath: 'C:/tmp/word.mp3',
    readBase64: async () => 'AAAA',
  });

  assert.equal(result, 'ok');
  assert.equal(calls.length, 2);
  assert.equal(calls[0].body.params.path, 'C:/tmp/word.mp3');
  assert.equal(calls[1].body.params.data, 'AAAA');
});

test('storeMediaFile propaga errores que no son de lectura de archivos', async () => {
  mockFetch(() => ({ result: null, error: 'boom' }));

  await assert.rejects(
    () => storeMediaFile({ filename: 'x.mp3', filePath: 'x.mp3' }),
    (err) => err.code === 'anki_error',
  );
});
