import { Router } from 'express';
import { badRequest } from '../lib/errors.js';
import { invoke } from '../services/anki.js';

const router = Router();

/**
 * Abre la tarjeta en el navegador de Anki. Solo se usa cuando la palabra ya
 * existe y el usuario quiere revisarla antes de duplicarla.
 */
router.post('/reveal', async (req, res) => {
  const noteId = Number(req.body?.noteId);
  if (!Number.isInteger(noteId) || noteId <= 0) {
    throw badRequest('noteId invalido.', 'invalid_note_id');
  }

  await invoke('guiBrowse', { query: `nid:${noteId}` });
  res.json({ ok: true, noteId });
});

export default router;
