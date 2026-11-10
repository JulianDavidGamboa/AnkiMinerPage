import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';
import { upstream } from '../lib/errors.js';
import { collapseSpaces } from '../lib/text.js';

const CACHE_FILE = () => path.join(config.cacheDir, 'translations.json');
const memory = new Map();
let loaded = false;

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
};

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
    const entries = [...memory.entries()].slice(-5000);
    fs.writeFileSync(CACHE_FILE(), JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // el cache es opcional
  }
}

function fromChunks(payload) {
  if (!Array.isArray(payload)) return null;
  const parts = payload
    .map((chunk) => (Array.isArray(chunk) ? chunk[0] : chunk))
    .filter((chunk) => typeof chunk === 'string' && chunk.trim());
  return parts.length ? parts.join('').trim() : null;
}

/**
 * Google (host clients5). Respuesta: ["texto traducido"]
 */
async function googleClients5(text, source, target) {
  const url =
    'https://clients5.google.com/translate_a/t?client=dict-chrome-ex' +
    `&sl=${encodeURIComponent(source)}&tl=${encodeURIComponent(target)}&q=${encodeURIComponent(text)}`;
  const response = await fetch(url, {
    headers: BROWSER_HEADERS,
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) return { error: response.status };
  const payload = await response.json();
  return { text: fromChunks(payload) };
}

/**
 * Google translate_a/single. Respuesta: [[["texto","origen",...]],...]
 */
async function googleSingle(text, source, target) {
  const url =
    'https://translate.googleapis.com/translate_a/single?client=gtx' +
    `&sl=${encodeURIComponent(source)}&tl=${encodeURIComponent(target)}&dt=t&q=${encodeURIComponent(text)}`;
  const response = await fetch(url, {
    headers: BROWSER_HEADERS,
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) return { error: response.status };
  const payload = await response.json();
  return { text: fromChunks(payload?.[0]) };
}

/**
 * MyMemory. Respuesta: { responseData: { translatedText } }
 */
async function myMemory(text, source, target) {
  const url =
    'https://api.mymemory.translated.net/get?q=' +
    `${encodeURIComponent(text)}&langpair=${encodeURIComponent(source)}|${encodeURIComponent(target)}`;
  const response = await fetch(url, {
    headers: BROWSER_HEADERS,
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) return { error: response.status };

  const payload = await response.json();
  const translated = payload?.responseData?.translatedText;
  if (typeof translated !== 'string' || !translated.trim()) return { text: null };
  if (/MYMEMORY WARNING|QUOTA/i.test(translated)) return { text: null };
  return { text: translated.trim() };
}

const PROVIDERS = [googleClients5, googleSingle, myMemory];

export async function translate(text, { source = 'en', target = config.targetLang } = {}) {
  const clean = collapseSpaces(text);
  if (!clean) return '';

  load();
  const key = `${source}>${target}|${clean.toLowerCase()}`;
  if (memory.has(key)) return memory.get(key);

  const failures = [];
  for (const provider of PROVIDERS) {
    try {
      const result = await provider(clean, source, target);
      if (result?.text) {
        memory.set(key, result.text);
        persist();
        return result.text;
      }
      failures.push(`${provider.name}:${result?.error ?? 'sin texto'}`);
    } catch (err) {
      failures.push(`${provider.name}:${err?.name ?? 'error'}`);
    }
  }

  throw upstream('Ningun traductor respondio.', 'translate_error', 502, { failures });
}
