import { Router } from 'express';
import { formatMeaningHtml } from '../lib/text.js';
import { parseMiningInput } from '../lib/validate.js';
import { synthesize } from '../services/elevenlabs.js';
import { enrichSentence, enrichWord } from '../services/enrich.js';

const router = Router();

router.post('/preview', async (req, res) => {
  const input = parseMiningInput(req.body);

  const [wordAudio, sentenceAudio] = await Promise.all([
    synthesize({ word: input.word, kind: 'word', voiceId: input.voiceId }),
    synthesize({ word: input.word, sentence: input.sentence, kind: 'sentence', voiceId: input.voiceId }),
  ]);

  const [wordInfo, sentenceInfo] = await Promise.all([
    enrichWord(input.word),
    enrichSentence(input.sentence),
  ]);

  const meaningText = input.userMeaning || wordInfo.meaningText;
  const translationText = input.userTranslation || sentenceInfo.translation;

  const warnings = [...wordInfo.warnings, ...sentenceInfo.warnings];
  if (!input.wordInSentence) {
    warnings.push('La palabra no aparece textualmente en la frase (puede estar conjugada).');
  }

  res.json({
    ok: true,
    word: input.word,
    sentence: input.sentence,
    meaningText,
    meaningHtml: formatMeaningHtml(meaningText),
    sentenceTranslation: translationText,
    ipa: wordInfo.ipa,
    definitions: wordInfo.definitions,
    audio: {
      word: {
        url: `/api/media/${encodeURIComponent(wordAudio.filename)}`,
        filename: wordAudio.filename,
        cached: wordAudio.cached,
      },
      sentence: {
        url: `/api/media/${encodeURIComponent(sentenceAudio.filename)}`,
        filename: sentenceAudio.filename,
        cached: sentenceAudio.cached,
      },
    },
    warnings,
  });
});

export default router;
