import { Router } from 'express';
import { upstream } from '../lib/errors.js';

const router = Router();
const PUBLIC_VOICES_URL = 'https://api.elevenlabs.io/v1/voices';
const TTL_MS = 24 * 60 * 60 * 1000;

let cache = { at: 0, voices: [] };

router.get('/voices', async (_req, res) => {
  if (Date.now() - cache.at < TTL_MS && cache.voices.length > 0) {
    return res.json({ ok: true, voices: cache.voices, cached: true });
  }

  let response;
  try {
    response = await fetch(PUBLIC_VOICES_URL, { signal: AbortSignal.timeout(10_000) });
  } catch {
    throw upstream('No se pudo obtener el catalogo de voces.', 'voices_unreachable', 504);
  }

  if (!response.ok) {
    throw upstream(
      `ElevenLabs respondio HTTP ${response.status} al listar voces.`,
      'voices_error',
      502,
    );
  }

  const payload = await response.json();
  const voices = (payload.voices || [])
    .filter((voice) => voice.category === 'premade')
    .map((voice) => ({
      id: voice.voice_id,
      name: voice.name,
      gender: voice.labels?.gender ?? '',
      accent: voice.labels?.accent ?? '',
      age: voice.labels?.age ?? '',
      description: voice.labels?.description ?? '',
    }));

  cache = { at: Date.now(), voices };
  res.json({ ok: true, voices, cached: false });
});

export default router;
