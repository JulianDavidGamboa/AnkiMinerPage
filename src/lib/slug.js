import { createHash } from 'node:crypto';

const WINDOWS_RESERVED = /^(con|prn|aux|nul|com\d|lpt\d)$/i;

/**
 * Convierte texto libre en un nombre de archivo seguro para Windows y Anki.
 * Solo deja letras (sin acentos), numeros, guiones y guiones bajos.
 */
export function slugify(text, maxLength = 40) {
  const base = String(text ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength)
    .replace(/-+$/g, '');

  const safe = base || 'audio';
  return WINDOWS_RESERVED.test(safe) ? `${safe}-audio` : safe;
}

export function shortHash(...parts) {
  const hash = createHash('sha256');
  for (const part of parts) {
    hash.update(String(part));
    hash.update('\u0000');
  }
  return hash.digest('hex').slice(0, 10);
}

/**
 * Nombre deterministico del mp3 dentro de la coleccion de Anki.
 * El hash incluye el texto completo, la voz y los ajustes: cambiar cualquiera
 * de ellos genera un archivo nuevo en lugar de sobrescribir uno existente.
 */
export function mediaFileName(word, kind, hash) {
  return `${slugify(word)}__${kind}__${hash}.mp3`;
}
