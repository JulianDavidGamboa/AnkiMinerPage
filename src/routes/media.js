import fs from 'node:fs';
import { Router } from 'express';
import { badRequest, notFound } from '../lib/errors.js';
import { audioDir } from '../services/elevenlabs.js';
import path from 'node:path';

const router = Router();

router.get('/media/:file', (req, res) => {
  const file = path.basename(String(req.params.file || ''));
  if (!file || !file.endsWith('.mp3')) {
    throw badRequest('Archivo invalido.', 'invalid_media');
  }

  const dir = audioDir();
  const fullPath = path.join(dir, file);
  if (!fullPath.startsWith(dir)) {
    throw badRequest('Archivo invalido.', 'invalid_media');
  }
  if (!fs.existsSync(fullPath)) {
    throw notFound('El audio no existe en el cache.', 'media_not_found');
  }

  res.setHeader('Content-Type', 'audio/mpeg');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  fs.createReadStream(fullPath).pipe(res);
});

export default router;
