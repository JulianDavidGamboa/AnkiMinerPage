import path from 'node:path';
import { invoke, addNote, deleteMediaFile, deleteNotes, storeMediaFile } from '../src/services/anki.js';

const sample = path.join(
  process.env.APPDATA,
  'Anki2',
  'User 1',
  'collection.media',
  'hump word.mp3',
);
const mediaName = '__miner_test__.mp3';

const result = {};
const noteId = await addSample();

async function addSample() {
  await storeMediaFile({ filename: mediaName, filePath: sample });
  result.mediaUploaded = true;

  const id = await addNote({
    deckName: 'Mining Words',
    modelName: 'English Vocab Pro',
    fields: {
      Word: '__miner_test__',
      Meaning: '<b>prueba</b>',
      Sentence: 'This is a test sentence.',
      SentenceTranslation: 'Esta es una frase de prueba.',
      WordAudio: `[sound:${mediaName}]`,
      SentenceAudio: `[sound:${mediaName}]`,
    },
    tags: ['test', 'auto'],
  });
  result.noteId = id;
  return id;
}

const info = await invoke('notesInfo', { notes: [noteId] });
result.cardCount = info?.[0]?.cards?.length ?? 0;
result.fields = info?.[0]?.fields ?? null;

await deleteNotes([noteId]);
result.noteDeleted = true;
try {
  await deleteMediaFile(mediaName);
  result.mediaDeleted = true;
} catch (err) {
  result.mediaDeleted = false;
  result.mediaError = err.message;
}

console.log(JSON.stringify(result, null, 2));
