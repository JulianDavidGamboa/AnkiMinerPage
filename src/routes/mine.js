import { Router } from 'express';
import { config } from '../config.js';
import { conflict } from '../lib/errors.js';
import { formatMeaningHtml } from '../lib/text.js';
import { parseMiningInput } from '../lib/validate.js';
import {
  addNote,
  findDuplicate,
  invalidateStatsCache,
  storeMediaFile,
} from '../services/anki.js';
import { readAudioBase64, synthesize } from '../services/elevenlabs.js';
import { enrichSentence, enrichWord } from '../services/enrich.js';

const router = Router();

async function buildContent(input) {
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

  return {
    wordAudio,
    sentenceAudio,
    meaningText,
    translationText,
    warnings: [...wordInfo.warnings, ...sentenceInfo.warnings],
  };
}

router.post('/mine', async (req, res) => {
  const input = parseMiningInput(req.body);

  const duplicate = await findDuplicate(input.word);
  if (duplicate && !input.allowDuplicate) {
    throw conflict('Esta palabra ya existe en el deck.', 'duplicate_note', duplicate);
  }

  const content = await buildContent(input);
  const warnings = [...content.warnings];
  if (!input.wordInSentence) {
    warnings.push('La palabra no aparece textualmente en la frase (puede estar conjugada).');
  }

  await Promise.all([
    storeMediaFile({
      filename: content.wordAudio.filename,
      filePath: content.wordAudio.filePath,
      readBase64: () => readAudioBase64(content.wordAudio.filePath),
    }),
    storeMediaFile({
      filename: content.sentenceAudio.filename,
      filePath: content.sentenceAudio.filePath,
      readBase64: () => readAudioBase64(content.sentenceAudio.filePath),
    }),
  ]);

  const meaningHtml =
    formatMeaningHtml(content.meaningText) || `<b>${input.word}</b>`;

  const noteId = await addNote({
    deckName: config.anki.deck,
    modelName: config.anki.model,
    fields: {
      Word: input.word,
      Meaning: meaningHtml,
      Sentence: input.sentence,
      SentenceTranslation: content.translationText,
      WordAudio: `[sound:${content.wordAudio.filename}]`,
      SentenceAudio: `[sound:${content.sentenceAudio.filename}]`,
    },
    tags: ['mining', 'auto'],
    allowDuplicate: input.allowDuplicate,
  });

  invalidateStatsCache();

  res.status(201).json({
    ok: true,
    noteId,
    deck: config.anki.deck,
    model: config.anki.model,
    meaningText: content.meaningText,
    sentenceTranslation: content.translationText,
    audio: {
      word: { filename: content.wordAudio.filename, cached: content.wordAudio.cached },
      sentence: { filename: content.sentenceAudio.filename, cached: content.sentenceAudio.cached },
    },
    warnings,
  });
});

export default router;
