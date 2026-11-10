import { config } from '../config.js';
import { badRequest } from './errors.js';
import { collapseSpaces, normalizeForCompare } from './text.js';

export function parseMiningInput(body = {}, { requireSentence = true } = {}) {
  const word = collapseSpaces(body.word);
  const sentence = collapseSpaces(body.sentence);

  if (!word) throw badRequest('Escribe la palabra en ingles.', 'missing_word');
  if (requireSentence && !sentence) {
    throw badRequest('Escribe la frase en ingles.', 'missing_sentence');
  }
  if (word.length > 60) {
    throw badRequest('La palabra es demasiado larga (maximo 60 caracteres).', 'word_too_long');
  }
  if (sentence.length > config.maxSentenceChars) {
    throw badRequest(
      `La frase supera el limite de ${config.maxSentenceChars} caracteres.`,
      'sentence_too_long',
      { max: config.maxSentenceChars, length: sentence.length },
    );
  }
  if (!/[a-zA-Z]/.test(word)) {
    throw badRequest('La palabra debe contener letras.', 'word_not_valid');
  }

  const wordInSentence =
    Boolean(sentence) && normalizeForCompare(sentence).includes(normalizeForCompare(word));

  const voiceId = collapseSpaces(body.voiceId) || config.elevenlabs.voiceId;
  if (!/^[A-Za-z0-9]{10,40}$/.test(voiceId)) {
    throw badRequest('El identificador de voz no es valido.', 'invalid_voice');
  }

  return {
    word,
    sentence,
    voiceId,
    allowDuplicate: Boolean(body.allowDuplicate),
    userMeaning: collapseSpaces(body.meaning),
    userTranslation: collapseSpaces(body.sentenceTranslation),
    wordInSentence,
  };
}
