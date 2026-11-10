import { Router } from 'express';
import { config } from '../config.js';
import { badRequest } from '../lib/errors.js';
import { collapseSpaces } from '../lib/text.js';
import { parseMiningInput } from '../lib/validate.js';
import { planAudios, synthesize } from '../services/elevenlabs.js';

const router = Router();

/**
 * Genera (o recupera del cache) UN audio: la palabra o la frase.
 * La UI llama a este endpoint por etapa para poder mostrar progreso real
 * y cancelar entre archivos.
 */
router.post('/audio', async (req, res) => {
  const kind = collapseSpaces(req.body?.kind);
  if (kind !== 'word' && kind !== 'sentence') {
    throw badRequest('El campo kind debe ser "word" o "sentence".', 'invalid_kind');
  }

  const input = parseMiningInput(req.body, { requireSentence: kind === 'sentence' });
  const audio = await synthesize({
    word: input.word,
    sentence: input.sentence,
    kind,
    voiceId: input.voiceId,
  });

  res.json({
    ok: true,
    kind,
    text: audio.text,
    chars: audio.text.length,
    filename: audio.filename,
    url: `/api/media/${encodeURIComponent(audio.filename)}`,
    cached: audio.cached,
  });
});

/**
 * Estimado de costo SIN gastar nada: que audios faltan y cuantos caracteres
 * habria que sintetizar con la voz elegida.
 */
router.get('/audio/plan', async (req, res) => {
  const word = collapseSpaces(req.query.word);
  const sentence = collapseSpaces(req.query.sentence);
  const voiceId = collapseSpaces(req.query.voiceId) || config.elevenlabs.voiceId;

  if (!word || word.length > 60 || !/[a-zA-Z]/.test(word)) {
    return res.json({ ok: false, reason: 'invalid_word' });
  }
  if (sentence.length > config.maxSentenceChars) {
    return res.json({ ok: false, reason: 'sentence_too_long', max: config.maxSentenceChars });
  }
  if (!/^[A-Za-z0-9]{10,40}$/.test(voiceId)) {
    throw badRequest('El identificador de voz no es valido.', 'invalid_voice');
  }

  const plan = await planAudios({ word, sentence, voiceId });
  res.json({ ok: true, ...plan });
});

export default router;
