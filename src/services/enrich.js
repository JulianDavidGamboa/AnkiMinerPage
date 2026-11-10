import { lookup } from './dictionary.js';
import { translate } from './translate.js';

/**
 * Construye el campo Meaning: traduccion al espanol + IPA + definiciones en ingles.
 * Si el traductor falla, devuelve un significado parcial y una advertencia.
 */
export async function enrichWord(word) {
  const warnings = [];
  const [translationResult, dictionaryResult] = await Promise.allSettled([
    translate(word),
    lookup(word),
  ]);

  let translation = '';
  if (translationResult.status === 'fulfilled') {
    translation = translationResult.value;
  } else {
    console.warn(
      '[translate] fallo para la palabra:',
      translationResult.reason?.message,
      translationResult.reason?.details ?? '',
    );
    warnings.push('No se pudo traducir la palabra.');
  }

  const dictionary = dictionaryResult.status === 'fulfilled' ? dictionaryResult.value : null;
  if (!dictionary?.entries?.length && !dictionary?.ipa) {
    warnings.push('No se encontro definicion en el diccionario.');
  }

  const lines = [];
  const head = [];
  if (translation) head.push(translation);
  if (dictionary?.ipa) head.push(dictionary.ipa);
  if (head.length) lines.push(head.join(' '));

  for (const entry of dictionary?.entries ?? []) {
    const pos = entry.partOfSpeech ? `${entry.partOfSpeech} ` : '';
    lines.push(`${pos}${entry.definition}`.trim());
  }

  return {
    meaningText: lines.join('\n'),
    translation,
    ipa: dictionary?.ipa ?? '',
    definitions: dictionary?.entries ?? [],
    warnings,
  };
}

export async function enrichSentence(sentence) {
  const warnings = [];
  try {
    const translation = await translate(sentence);
    return { translation, warnings };
  } catch (err) {
    console.warn('[translate] fallo para la frase:', err?.message, err?.details ?? '');
    warnings.push('No se pudo traducir la frase.');
    return { translation: '', warnings };
  }
}
