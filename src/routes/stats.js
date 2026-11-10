import { Router } from 'express';
import { deckStats } from '../services/anki.js';

const router = Router();

/**
 * Conteo del deck: palabras totales y cuantas estan nuevas, en proceso o
 * aprendidas. `force=1` saltea el cache de 20 s.
 */
router.get('/stats', async (req, res) => {
  const stats = await deckStats({ force: req.query.force === '1' });
  res.json({ ok: true, ...stats });
});

export default router;
