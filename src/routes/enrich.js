import { Router } from 'express';
import { formatMeaningHtml } from '../lib/text.js';
import { parseMiningInput } from '../lib/validate.js';
import { enrichSentence, enrichWord } from '../services/enrich.js';

const router = Router();

/**
 * Solo la parte de texto: significado (traduccion + IPA + definiciones) y
 * traduccion de la frase. Sin audio, sin Anki. La UI lo llama como ultima
 * etapa del preview.
 */
router.post('/enrich', async (req, res) => {
  const input = parseMiningInput(req.body);

  const [wordInfo, sentenceInfo] = await Promise.all([
    enrichWord(input.word),
    enrichSentence(input.sentence),
  ]);

  const warnings = [...wordInfo.warnings, ...sentenceInfo.warnings];
  if (!input.wordInSentence) {
    warnings.push('La palabra no aparece textualmente en la frase (puede estar conjugada).');
  }

  res.json({
    ok: true,
    meaningText: wordInfo.meaningText,
    meaningHtml: formatMeaningHtml(wordInfo.meaningText),
    sentenceTranslation: sentenceInfo.translation,
    ipa: wordInfo.ipa,
    definitions: wordInfo.definitions,
    warnings,
  });
});

export default router;
