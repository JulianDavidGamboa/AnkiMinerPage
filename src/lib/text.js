export function collapseSpaces(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function normalizeForCompare(value) {
  return collapseSpaces(String(value ?? '').replace(/<[^>]*>/g, ''))
    .toLowerCase()
    .replace(/[.!?]+$/g, '');
}

export function ensureSentenceEnding(text) {
  const clean = collapseSpaces(text);
  return /[.!?…]$/.test(clean) ? clean : `${clean}.`;
}

/**
 * Convierte el texto plano editado por el usuario en HTML para el campo
 * Meaning de la plantilla. La primera linea (traduccion) se resalta.
 */
export function formatMeaningHtml(text) {
  const lines = String(text ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return '';

  return lines
    .map((line, index) => (index === 0 ? `<b>${escapeHtml(line)}</b>` : escapeHtml(line)))
    .join('<br>');
}
