import { Router } from 'express';
import { config } from '../config.js';
import { validateTarget } from '../services/anki.js';
import { cacheUsage } from '../services/elevenlabs.js';

const router = Router();

router.get('/health', async (_req, res) => {
  const [ankiResult, usage] = await Promise.allSettled([validateTarget(), cacheUsage()]);

  const anki =
    ankiResult.status === 'fulfilled'
      ? ankiResult.value
      : {
          connect: false,
          ok: false,
          error: ankiResult.reason?.message ?? 'AnkiConnect no disponible',
          code: ankiResult.reason?.code ?? 'anki_unreachable',
        };

  res.json({
    ok: Boolean(anki.ok),
    anki,
    elevenlabs: {
      keyConfigured: Boolean(config.elevenlabs.apiKey),
      voiceId: config.elevenlabs.voiceId,
      modelId: config.elevenlabs.modelId,
      outputFormat: config.elevenlabs.outputFormat,
      usage: usage.status === 'fulfilled' ? usage.value : { files: 0, bytes: 0 },
    },
    config: {
      deck: config.anki.deck,
      model: config.anki.model,
      targetLang: config.targetLang,
      maxSentenceChars: config.maxSentenceChars,
    },
  });
});

export default router;
