import test from 'node:test';
import assert from 'node:assert/strict';
import {
  collapseSpaces,
  ensureSentenceEnding,
  escapeHtml,
  formatMeaningHtml,
  normalizeForCompare,
} from '../src/lib/text.js';

test('collapseSpaces normaliza espacios y recorta', () => {
  assert.equal(collapseSpaces('  hola   mundo \n'), 'hola mundo');
  assert.equal(collapseSpaces(null), '');
});

test('ensureSentenceEnding agrega punto solo si falta', () => {
  assert.equal(ensureSentenceEnding('I am here'), 'I am here.');
  assert.equal(ensureSentenceEnding('I am here?'), 'I am here?');
  assert.equal(ensureSentenceEnding('Wow!'), 'Wow!');
});

test('escapeHtml neutraliza etiquetas', () => {
  assert.equal(escapeHtml('<b>a & b</b>'), '&lt;b&gt;a &amp; b&lt;/b&gt;');
});

test('formatMeaningHtml resalta la primera linea y respeta saltos', () => {
  const html = formatMeaningHtml('aunque /ðəʊ/\nconj. despite the fact that');
  assert.equal(html, '<b>aunque /ðəʊ/</b><br>conj. despite the fact that');
  assert.equal(formatMeaningHtml('   '), '');
});

test('normalizeForCompare ignora mayusculas, HTML y puntuacion final', () => {
  assert.equal(normalizeForCompare('<b>Though</b>!'), 'though');
  assert.equal(normalizeForCompare('  Laughed   out. '), 'laughed out');
});
