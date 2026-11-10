import path from 'node:path';
import express from 'express';
import { assertConfig, config } from './config.js';
import { serializeError, statusFor } from './lib/errors.js';
import audioRouter from './routes/audio.js';
import checkRouter from './routes/check.js';
import enrichRouter from './routes/enrich.js';
import healthRouter from './routes/health.js';
import mediaRouter from './routes/media.js';
import mineRouter from './routes/mine.js';
import previewRouter from './routes/preview.js';
import revealRouter from './routes/reveal.js';
import statsRouter from './routes/stats.js';
import undoRouter from './routes/undo.js';
import voicesRouter from './routes/voices.js';

const app = express();
app.disable('x-powered-by');

app.use(express.json({ limit: '64kb' }));
app.use(express.static(path.join(config.root, 'public')));

const api = express.Router();
api.use(healthRouter);
api.use(previewRouter);
api.use(mineRouter);
api.use(audioRouter);
api.use(enrichRouter);
api.use(statsRouter);
api.use(checkRouter);
api.use(revealRouter);
api.use(undoRouter);
api.use(voicesRouter);
api.use(mediaRouter);
api.use((_req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada.', code: 'not_found' });
});

app.use('/api', api);

app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la solicitud no es JSON valido.', code: 'invalid_json' });
  }

  const status = statusFor(err);
  if (status >= 500) {
    console.error('[error]', err);
  } else {
    console.warn('[warn]', err?.code || 'error', err?.message);
  }

  res.status(status).json(serializeError(err));
});

const problems = assertConfig();
if (problems.length > 0) {
  console.warn('\n[config] Revisa tu archivo .env:');
  for (const problem of problems) console.warn(`  - ${problem}`);
  console.warn('');
}

const server = app.listen(config.port, () => {
  console.log(`\n  Anki Miner listo en http://localhost:${config.port}`);
  console.log(`  Deck: ${config.anki.deck} | Modelo: ${config.anki.model}`);
  console.log(`  Voz: ${config.elevenlabs.voiceId} | AnkiConnect: ${config.anki.url}\n`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}
