import test from 'node:test';
import assert from 'node:assert/strict';
import { mediaFileName, shortHash, slugify } from '../src/lib/slug.js';

test('slugify elimina acentos y caracteres invalidos de Windows', () => {
  assert.equal(slugify('Though!'), 'though');
  assert.equal(slugify('laughed out'), 'laughed-out');
  assert.equal(slugify('café/niño'), 'cafe-nino');
  assert.equal(slugify('don\'t'), 'dont');
  assert.equal(slugify('a<b>c:d"e|f?g*h'), 'a-b-c-d-e-f-g-h');
});

test('slugify respeta el limite y no deja guiones al final', () => {
  const slug = slugify('x'.repeat(60), 10);
  assert.equal(slug.length, 10);
  assert.equal(slugify('word ', 5), 'word');
});

test('slugify nunca devuelve vacio ni nombres reservados', () => {
  assert.equal(slugify('???'), 'audio');
  assert.equal(slugify(''), 'audio');
  assert.equal(slugify('con'), 'con-audio');
});

test('shortHash es determinista y cambia con el contenido', () => {
  const a = shortHash('though', 'voice', 'model');
  const b = shortHash('though', 'voice', 'model');
  const c = shortHash('though', 'voice', 'other-model');
  assert.equal(a, b);
  assert.notEqual(a, c);
  assert.equal(a.length, 10);
  assert.match(a, /^[0-9a-f]{10}$/);
});

test('mediaFileName usa el patron <palabra>__<tipo>__<hash>.mp3', () => {
  assert.equal(mediaFileName('laughed out', 'word', 'abc123'), 'laughed-out__word__abc123.mp3');
  assert.equal(mediaFileName('Though', 'sentence', 'deadbeef'), 'though__sentence__deadbeef.mp3');
});
