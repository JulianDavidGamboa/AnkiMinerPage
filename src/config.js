import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

dotenv.config({ path: path.join(root, '.env'), quiet: true });

function num(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export const config = {
  root,
  port: num(process.env.PORT, 3737),
  elevenlabs: {
    apiKey: (process.env.ELEVENLABS_API_KEY || '').trim(),
    voiceId: (process.env.ELEVENLABS_VOICE_ID || 'XrExE9yKIg1WjnnlVkGX').trim(),
    modelId: (process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2').trim(),
    outputFormat: (process.env.ELEVENLABS_OUTPUT_FORMAT || 'mp3_44100_128').trim(),
    wordSpeed: num(process.env.ELEVENLABS_WORD_SPEED, 0.9),
    sentenceSpeed: num(process.env.ELEVENLABS_SENTENCE_SPEED, 1),
  },
  anki: {
    url: (process.env.ANKI_URL || 'http://127.0.0.1:8765').trim(),
    deck: (process.env.ANKI_DECK || 'Mining Words').trim(),
    model: (process.env.ANKI_MODEL || 'English Vocab Pro').trim(),
  },
  targetLang: (process.env.TARGET_LANG || 'es').trim(),
  maxSentenceChars: num(process.env.MAX_SENTENCE_CHARS, 300),
  cacheDir: path.resolve(root, process.env.CACHE_DIR || 'cache'),
};

export function assertConfig() {
  const problems = [];
  if (!config.elevenlabs.apiKey) {
    problems.push('Falta ELEVENLABS_API_KEY en el archivo .env');
  }
  if (!config.elevenlabs.voiceId) {
    problems.push('Falta ELEVENLABS_VOICE_ID en el archivo .env');
  }
  return problems;
}
