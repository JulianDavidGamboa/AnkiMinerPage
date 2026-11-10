import { Router } from 'express';
import { collapseSpaces } from '../lib/text.js';
import { findWord } from '../services/anki.js';

const router = Router();

/**
 * Chequeo rapido de duplicados: la UI lo llama mientras se escribe la palabra
 * para avisar antes de generar audio o crear la nota.
 */
router.get('/check', async (req, res) => {
  const word = collapseSpaces(req.query.word);

  if (!word || word.length > 60 || !/[a-zA-Z]/.test(word)) {
    return res.json({ ok: true, exists: false, reason: 'invalid_word' });
  }

  const match = await findWord(word);
  res.json({ ok: true, exists: Boolean(match), match });
});

export default router;
