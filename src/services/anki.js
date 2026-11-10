import { config } from '../config.js';
import { AppError, conflict, upstream } from '../lib/errors.js';
import { normalizeForCompare } from '../lib/text.js';

const TIMEOUT_MS = 15_000;

/**
 * AnkiConnect (servidor local de Anki) rechaza conexiones cuando recibe varias
 * requests a la vez. Encolamos todas las llamadas para que viajen de a una.
 */
let ankiQueue = Promise.resolve();

function enqueue(task) {
  const run = ankiQueue.then(task, task);
  ankiQueue = run.catch(() => {});
  return run;
}

/**
 * Invoca una accion de AnkiConnect y devuelve el campo `result`.
 */
export function invoke(action, params = {}, options = {}) {
  return enqueue(() => invokeNow(action, params, options));
}

async function invokeNow(action, params = {}, { timeout = TIMEOUT_MS } = {}) {
  let response;
  try {
    response = await fetch(config.anki.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, version: 6, params }),
      signal: AbortSignal.timeout(timeout),
    });
  } catch (err) {
    if (err?.name === 'TimeoutError') {
      throw upstream('AnkiConnect no respondio a tiempo. Abre Anki y vuelve a intentar.', 'anki_timeout', 504);
    }
    throw new AppError(
      'No se pudo conectar con Anki. Abre Anki y verifica que el addon AnkiConnect este activo.',
      503,
      'anki_unreachable',
      { url: config.anki.url },
    );
  }

  if (!response.ok) {
    throw new AppError(
      `AnkiConnect respondio con HTTP ${response.status}.`,
      503,
      'anki_unreachable',
      { url: config.anki.url },
    );
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw upstream('AnkiConnect devolvio una respuesta invalida.', 'anki_bad_response', 502);
  }

  if (payload?.error) {
    throw new AppError(payload.error, 500, 'anki_error');
  }

  return payload?.result;
}

export async function ping() {
  const version = await invoke('version', {}, { timeout: 5_000 });
  return { version };
}

export async function getFieldNames(modelName = config.anki.model) {
  try {
    return await invoke('modelFieldNames', { modelName });
  } catch (err) {
    if (err.code === 'anki_error') {
      throw upstream(`El modelo "${modelName}" no existe en Anki.`, 'anki_model_missing', 500, {
        model: modelName,
      });
    }
    throw err;
  }
}

export async function validateTarget() {
  const [version, decks, fields] = await Promise.all([
    invoke('version', {}, { timeout: 5_000 }),
    invoke('deckNames', {}),
    getFieldNames(config.anki.model),
  ]);

  const required = [
    'Word',
    'Meaning',
    'Sentence',
    'SentenceTranslation',
    'WordAudio',
    'SentenceAudio',
  ];
  const missingFields = required.filter((field) => !fields.includes(field));
  const deckExists = decks.includes(config.anki.deck);

  return {
    connect: true,
    version,
    deck: config.anki.deck,
    deckExists,
    model: config.anki.model,
    fields,
    missingFields,
    ok: deckExists && missingFields.length === 0,
  };
}

function escapeQueryValue(value) {
  return String(value ?? '').replace(/["\\]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function buildDeckQuery() {
  return `deck:"${escapeQueryValue(config.anki.deck)}"`;
}

export function buildDuplicateQuery(word) {
  return `${buildDeckQuery()} Word:"${escapeQueryValue(word)}"`;
}

/**
 * Anki marca una tarjeta como "madura" cuando su intervalo de repaso llega a
 * 21 dias. Para el usuario eso es "aprendida"; antes de eso sigue "en proceso".
 */
export const MATURE_INTERVAL_DAYS = 21;

export function classifyCard(card) {
  if (!card) return 'unknown';
  if (card.queue === -1) return 'suspended';
  if (card.type === 0) return 'new';
  if (card.type === 1 || card.type === 3) return 'learning';
  if (card.type === 2) {
    return Number(card.interval) >= MATURE_INTERVAL_DAYS ? 'mature' : 'young';
  }
  return 'unknown';
}

const STATS_TTL_MS = 20_000;
let statsCache = null;

export function invalidateStatsCache() {
  statsCache = null;
}

/**
 * Conteo del deck por estado. Se cachea 20 s porque AnkiConnect es local pero
 * la UI puede pedirlo mientras el usuario escribe.
 */
export async function deckStats({ force = false } = {}) {
  if (!force && statsCache && Date.now() - statsCache.at < STATS_TTL_MS) {
    return statsCache.value;
  }

  const deckQuery = buildDeckQuery();
  const countCards = async (extra) => {
    const query = extra ? `${deckQuery} ${extra}` : deckQuery;
    const ids = await invoke('findCards', { query });
    return Array.isArray(ids) ? ids.length : 0;
  };

  const [words, cards, fresh, learning, young, mature, suspended, due] = await Promise.all([
    invoke('findNotes', { query: deckQuery }).then((ids) => (Array.isArray(ids) ? ids.length : 0)),
    countCards(''),
    countCards('is:new -is:suspended'),
    countCards('is:learn -is:suspended'),
    countCards('is:review -is:suspended prop:ivl<21'),
    countCards('is:review -is:suspended prop:ivl>=21'),
    countCards('is:suspended'),
    countCards('is:due'),
  ]);

  const value = {
    deck: config.anki.deck,
    words,
    cards,
    new: fresh,
    learning,
    young,
    mature,
    inProgress: learning + young,
    learned: mature,
    suspended,
    due,
    matureDays: MATURE_INTERVAL_DAYS,
  };

  statsCache = { at: Date.now(), value };
  return value;
}

/**
 * Busca una palabra en el deck configurado y, si no esta, en el resto de la
 * coleccion. Devuelve tambien el estado de su tarjeta para que la UI pueda
 * decir "ya esta en Anki, en proceso" antes de gastar creditos.
 */
export async function findWord(word) {
  const target = normalizeForCompare(word);

  const pick = async (query) => {
    const noteIds = await invoke('findNotes', { query });
    if (!Array.isArray(noteIds) || noteIds.length === 0) return null;
    const infos = await invoke('notesInfo', { notes: noteIds.slice(0, 30) });
    return (
      (infos || []).find(
        (info) => normalizeForCompare(info?.fields?.Word?.value ?? '') === target,
      ) ?? null
    );
  };

  let scope = 'deck';
  let match = await pick(buildDuplicateQuery(word));
  if (!match) {
    scope = 'collection';
    match = await pick(`Word:"${escapeQueryValue(word)}" -${buildDeckQuery()}`);
  }
  if (!match) return null;

  let card = null;
  try {
    const cardIds = await invoke('findCards', { query: `nid:${match.noteId}` });
    if (Array.isArray(cardIds) && cardIds.length > 0) {
      const [info] = await invoke('cardsInfo', { cards: [cardIds[0]] });
      if (info) {
        card = {
          type: info.type,
          queue: info.queue,
          interval: info.interval,
          due: info.due,
          reps: info.reps,
          lapses: info.lapses,
          deck: info.deckName,
          state: classifyCard(info),
        };
      }
    }
  } catch {
    // La nota existe aunque no podamos leer el estado de su tarjeta.
  }

  return {
    noteId: match.noteId,
    deck: card?.deck ?? (scope === 'deck' ? config.anki.deck : null),
    model: match.modelName,
    scope,
    card,
  };
}

export async function findDuplicate(word) {
  const query = buildDuplicateQuery(word);
  const noteIds = await invoke('findNotes', { query });
  if (!Array.isArray(noteIds) || noteIds.length === 0) return null;

  const infos = await invoke('notesInfo', { notes: noteIds });
  const target = normalizeForCompare(word);
  const match = (infos || []).find(
    (info) => normalizeForCompare(info?.fields?.Word?.value ?? '') === target,
  );

  return match ? { noteId: match.noteId, deck: match.deckName, model: match.modelName } : null;
}

export async function storeMediaFile({ filename, filePath, readBase64 }) {
  try {
    return await invoke(
      'storeMediaFile',
      { filename, path: filePath, deleteExisting: false },
      { timeout: 30_000 },
    );
  } catch (err) {
    // Algunas instalaciones no permiten leer rutas absolutas; reintentamos con base64.
    if (err.code === 'anki_error' && typeof readBase64 === 'function') {
      const data = await readBase64();
      return invoke(
        'storeMediaFile',
        { filename, data, deleteExisting: false },
        { timeout: 30_000 },
      );
    }
    throw err;
  }
}

export async function addNote({ deckName, modelName, fields, tags = [], allowDuplicate = false }) {
  const note = {
    deckName,
    modelName,
    fields,
    tags,
    options: {
      allowDuplicate,
      duplicateScope: 'deck',
      checkChildren: false,
    },
  };

  const noteId = await invoke('addNote', { note });
  if (noteId === null || noteId === undefined) {
    throw conflict('Esta palabra ya existe en el deck.', 'duplicate_note');
  }
  return noteId;
}

export async function deleteNotes(noteIds) {
  if (!Array.isArray(noteIds) || noteIds.length === 0) return true;
  return invoke('deleteNotes', { notes: noteIds });
}

export async function deleteMediaFile(filename) {
  return invoke('deleteMediaFile', { filename });
}
