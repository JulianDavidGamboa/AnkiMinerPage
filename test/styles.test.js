import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../public/${path}`, import.meta.url));
const css = read('styles.css').toString();
const html = read('index.html').toString();

const token = (name) => css.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i'))?.[1].toLowerCase();

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test('los tokens usan los valores del diseño', () => {
  const expected = {
    bg: '#faf7f2',
    panel: '#ffffff',
    line: '#e8dfd6',
    ink: '#2e2725',
    'ink-muted': '#6f6360',
    accent: '#a8546a',
    frosting: '#f3cdd5',
  };
  for (const [name, value] of Object.entries(expected)) assert.equal(token(name), value, name);
  assert.match(css, /--radius:\s*10px/);
});

test('el texto cumple contraste 4.5:1', () => {
  const pairs = [
    ['ink', 'bg'], ['ink', 'panel'],
    ['ink-muted', 'bg'], ['ink-muted', 'panel'],
    ['accent', 'bg'], ['accent', 'panel'],
    ['panel', 'accent'], ['panel', 'accent-hover'],
    ['danger', 'bg'], ['danger', 'panel'],
  ];
  for (const [fg, bg] of pairs) {
    assert.ok(contrast(token(fg), token(bg)) >= 4.5, `${fg} sobre ${bg}`);
  }
});

test('conserva los estados que usa app.js', () => {
  const required = [
    '.toast.error', '.toast.warn', '.toast.leaving', '.chip.ok', '.cost-total',
    '.word-status.found', '.word-status.elsewhere', '.word-status.error',
    '.pill.ok', '.pill.bad', '.empty-item', '.undo', '.form-hint.warn',
    "[data-state='activo']", "[data-state='listo']", "[data-state='nuevo']",
    '--danger', '[hidden]', ':focus-visible', 'prefers-reduced-motion',
    'max-width: 940px', 'max-width: 640px', 'max-width: 560px',
  ];
  for (const selector of required) assert.ok(css.includes(selector), selector);
});

test('las fuentes son locales y válidas', () => {
  assert.doesNotMatch(css + html, /googleapis|gstatic|jsdelivr|Courier/i);
  const used = [...css.matchAll(/url\('\/fonts\/([^']+)'\)/g)].map((m) => m[1]);
  assert.deepEqual(used.sort(), readdirSync(new URL('../public/fonts/', import.meta.url)).sort());
  for (const file of used) assert.equal(read(`fonts/${file}`).subarray(0, 4).toString(), 'wOF2', file);
  assert.match(css, /unicode-range:[^;]*U\+0100-02BA/);
});

test('la fuente del significado cubre los símbolos IPA', () => {
  // El significado muestra el IPA en negrita (600) y la vista de edición en 400
  for (const weight of [400, 600]) {
    const ranges = [...css.matchAll(/@font-face\s*{[^}]*}/g)]
      .map(([face]) => face)
      .filter((face) => face.includes('Source Sans 3') && face.includes(`font-weight: ${weight}`))
      .flatMap((face) => [...face.match(/unicode-range:([^;]*)/)[1].matchAll(/U\+(\w+)(?:-(\w+))?/g)])
      .map(([, from, to = from]) => [parseInt(from, 16), parseInt(to, 16)]);
    for (const symbol of 'ðəʊɔɑæʃʒŋɡθˈˌː̩̄̈') {
      const code = symbol.codePointAt(0);
      assert.ok(ranges.some(([from, to]) => code >= from && code <= to), `U+${code.toString(16)} en ${weight}`);
    }
  }
});

test('los botones no se parten en pantallas angostas', () => {
  assert.match(css, /\.link-button\s*{[^}]*white-space:\s*nowrap/);
  assert.match(css, /button\.primary\s*{[^}]*flex:\s*1 1 220px/);
  assert.match(css, /\.actions button\s*{[^}]*flex-basis:\s*100%/);
});

test('el encabezado usa el nuevo diseño', () => {
  assert.match(html, /name="theme-color" content="#f3cdd5"/);
  assert.doesNotMatch(html, /class="logo"|%239e2f23/);
});
