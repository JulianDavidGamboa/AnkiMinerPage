import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';
import { collapseSpaces } from '../lib/text.js';

const ENDPOINT = 'https://api.dictionaryapi.dev/api/v2/entries/en';
const CACHE_FILE = () => path.join(config.cacheDir, 'dictionary.json');
const memory = new Map();
const MAX_DEFINITIONS = 2;
let loaded = false;

function load() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = fs.readFileSync(CACHE_FILE(), 'utf8');
    for (const [key, value] of Object.entries(JSON.parse(raw))) memory.set(key, value);
  } catch {
    // sin cache previo
  }
}

function persist() {
  try {
    fs.mkdirSync(path.dirname(CACHE_FILE()), { recursive: true });
    const entries = [...memory.entries()].slice(-2000);
    fs.writeFileSync(CACHE_FILE(), JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // el cache es opcional
  }
}

function extract(payload, word) {
  if (!Array.isArray(payload) || payload.length === 0) return null;

  const first = payload[0] || {};
  const ipa =
    collapseSpaces(first.phonetic || '') ||
    collapseSpaces((first.phonetics || []).find((p) => p?.text)?.text || '');

  const entries = [];
  for (const meaning of first.meanings || []) {
    const definition = collapseSpaces(meaning?.definitions?.[0]?.definition || '');
    if (!definition) continue;
    entries.push({ partOfSpeech: collapseSpaces(meaning.partOfSpeech || ''), definition });
    if (entries.length >= MAX_DEFINITIONS) break;
  }

  if (!ipa && entries.length === 0) return null;
  return { word: first.word || word, ipa, entries };
}

/**
 * Definicion en ingles + IPA. Nunca lanza: si falla, devuelve null y la nota
 * se crea solo con la traduccion.
 */
export async function lookup(word) {
  const clean = collapseSpaces(word);
  if (!clean) return null;

  load();
  const key = clean.toLowerCase();
  if (memory.has(key)) return memory.get(key);

  try {
    const response = await fetch(`${ENDPOINT}/${encodeURIComponent(clean)}`, {
      signal: AbortSignal.timeout(8_000),
    });
    if (response.status === 404) {
      memory.set(key, null);
      persist();
      return null;
    }
    if (!response.ok) return null;

    const payload = await response.json();
    const result = extract(payload, clean);
    memory.set(key, result);
    persist();
    return result;
  } catch {
    return null;
  }
}
