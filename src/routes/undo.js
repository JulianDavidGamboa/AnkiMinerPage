import { Router } from 'express';
import { badRequest } from '../lib/errors.js';
import { deleteMediaFile, deleteNotes, invalidateStatsCache } from '../services/anki.js';

const router = Router();

router.post('/undo', async (req, res) => {
  const noteId = Number(req.body?.noteId);
  const media = Array.isArray(req.body?.media) ? req.body.media : [];

  if (!Number.isInteger(noteId) || noteId <= 0) {
    throw badRequest('noteId invalido.', 'invalid_note_id');
  }

  await deleteNotes([noteId]);
  invalidateStatsCache();

  const removedMedia = [];
  for (const filename of media) {
    if (typeof filename !== 'string' || !filename.endsWith('.mp3')) continue;
    try {
      await deleteMediaFile(filename);
      removedMedia.push(filename);
    } catch {
      // el audio puede seguir en uso por otra nota
    }
  }

  res.json({ ok: true, noteId, removedMedia });
});

export default router;
