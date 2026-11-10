import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config.js';
import { AppError, upstream } from '../lib/errors.js';
import { mediaFileName, shortHash } from '../lib/slug.js';
import { ensureSentenceEnding } from '../lib/text.js';

const API_BASE = 'https://api.elevenlabs.io/v1';
const MAX_ATTEMPTS = 3;

export function audioDir() {
  return path.join(config.cacheDir, 'audio');
}

export async function ensureAudioDir() {
  await fs.mkdir(audioDir(), { recursive: true });
}

function voiceSettings(kind) {
  return {
    stability: 0.5,
    similarity_boost: 0.75,
    style: 0,
    use_speaker_boost: true,
    speed: kind === 'word' ? config.elevenlabs.wordSpeed : config.elevenlabs.sentenceSpeed,
  };
}

export function buildAudioPlan({ word, sentence, kind, voiceId }) {
  const voice = voiceId || config.elevenlabs.voiceId;
  const rawText = kind === 'word' ? String(word).trim() : ensureSentenceEnding(sentence);
  const settings = voiceSettings(kind);
  const hash = shortHash(
    rawText,
    voice,
    config.elevenlabs.modelId,
    config.elevenlabs.outputFormat,
    JSON.stringify(settings),
  );

  return {
    kind,
    text: rawText,
    voiceId: voice,
    settings,
    hash,
    filename: mediaFileName(word, kind, hash),
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function requestSpeech(plan) {
  const url = `${API_BASE}/text-to-speech/${plan.voiceId}?output_format=${config.elevenlabs.outputFormat}`;

  let lastError;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    let response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          'xi-api-key': config.elevenlabs.apiKey,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify({
          text: plan.text,
          model_id: config.elevenlabs.modelId,
          voice_settings: plan.settings,
        }),
        signal: AbortSignal.timeout(45_000),
      });
    } catch (err) {
      lastError = err;
      if (attempt < MAX_ATTEMPTS) {
        await sleep(400 * 3 ** (attempt - 1));
        continue;
      }
      throw upstream('ElevenLabs no respondio. Revisa tu conexion.', 'elevenlabs_unreachable', 504);
    }

    if (response.ok) {
      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length < 500) {
        throw upstream('ElevenLabs devolvio un audio vacio.', 'elevenlabs_empty_audio', 502);
      }
      return buffer;
    }

    const bodyText = await response.text();
    let detail = null;
    try {
      detail = JSON.parse(bodyText)?.detail;
    } catch {
      // respuesta no JSON
    }

    if (response.status === 401) {
      throw new AppError(
        'La API key de ElevenLabs no es valida o no tiene permiso de texto a voz.',
        401,
        'elevenlabs_unauthorized',
      );
    }

    if (response.status === 402) {
      const requiresPaidPlan =
        detail?.code === 'paid_plan_required' || /library voices/i.test(detail?.message || '');
      throw new AppError(
        requiresPaidPlan
          ? 'Esta voz requiere un plan pago de ElevenLabs. Elige una voz Default en el selector.'
          : 'Tu cuenta de ElevenLabs no tiene creditos suficientes.',
        402,
        requiresPaidPlan ? 'voice_requires_paid_plan' : 'elevenlabs_no_credits',
        detail?.message ? { providerMessage: detail.message } : undefined,
      );
    }

    if (response.status === 429 || response.status >= 500) {
      lastError = new AppError(
        `ElevenLabs respondio ${response.status}.`,
        502,
        'elevenlabs_rate_limited',
      );
      if (attempt < MAX_ATTEMPTS) {
        await sleep(600 * 3 ** (attempt - 1));
        continue;
      }
      throw upstream(
        'ElevenLabs esta limitando las solicitudes. Espera unos segundos e intenta de nuevo.',
        'elevenlabs_rate_limited',
        429,
      );
    }

    throw upstream(
      `ElevenLabs devolvio un error inesperado (HTTP ${response.status}).`,
      'elevenlabs_error',
      502,
      detail?.message ? { providerMessage: detail.message } : undefined,
    );
  }

  throw upstream(
    lastError?.message || 'No se pudo generar el audio.',
    'elevenlabs_error',
    502,
  );
}

/**
 * Genera (o recupera del cache) el audio de una palabra o frase.
 * Devuelve { filename, filePath, cached, bytes }.
 */
export async function synthesize({ word, sentence, kind, voiceId }) {
  await ensureAudioDir();
  const plan = buildAudioPlan({ word, sentence, kind, voiceId });
  const filePath = path.join(audioDir(), plan.filename);

  try {
    const stat = await fs.stat(filePath);
    if (stat.size > 500) {
      return { ...plan, filePath, cached: true, bytes: stat.size };
    }
  } catch {
    // no existe en cache
  }

  if (!config.elevenlabs.apiKey) {
    throw new AppError(
      'Falta ELEVENLABS_API_KEY en el archivo .env.',
      500,
      'elevenlabs_missing_key',
    );
  }

  const buffer = await requestSpeech(plan);
  await fs.writeFile(filePath, buffer);
  return { ...plan, filePath, cached: false, bytes: buffer.length };
}

export async function readAudioBase64(filePath) {
  const buffer = await fs.readFile(filePath);
  return buffer.toString('base64');
}

async function isCached(plan) {
  try {
    const stat = await fs.stat(path.join(audioDir(), plan.filename));
    return stat.size > 500;
  } catch {
    return false;
  }
}

/**
 * Plan de los dos audios sin generar nada: textos, caracteres y si ya estan
 * en cache. Es la base del estimado de costo que la UI muestra ANTES de
 * gastar creditos.
 */
export async function planAudios({ word, sentence, voiceId }) {
  await ensureAudioDir();
  const wordPlan = buildAudioPlan({ word, kind: 'word', voiceId });
  const sentencePlan = buildAudioPlan({ word, sentence, kind: 'sentence', voiceId });
  const [wordCached, sentenceCached] = await Promise.all([
    isCached(wordPlan),
    isCached(sentencePlan),
  ]);

  const toInfo = (plan, cached) => ({
    kind: plan.kind,
    text: plan.text,
    chars: plan.text.length,
    filename: plan.filename,
    url: `/api/media/${encodeURIComponent(plan.filename)}`,
    cached,
  });

  const wordInfo = toInfo(wordPlan, wordCached);
  const sentenceInfo = toInfo(sentencePlan, sentenceCached);

  return {
    word: wordInfo,
    sentence: sentenceInfo,
    totalChars:
      (wordCached ? 0 : wordInfo.chars) + (sentenceCached ? 0 : sentenceInfo.chars),
  };
}

export async function cacheUsage() {
  try {
    const files = await fs.readdir(audioDir());
    const mp3s = files.filter((file) => file.endsWith('.mp3'));
    let bytes = 0;
    for (const file of mp3s) {
      const stat = await fs.stat(path.join(audioDir(), file));
      bytes += stat.size;
    }
    return { files: mp3s.length, bytes };
  } catch {
    return { files: 0, bytes: 0 };
  }
}
