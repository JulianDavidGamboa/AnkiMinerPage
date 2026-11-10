const $ = (id) => document.getElementById(id);

const els = {
  word: $('word'),
  sentence: $('sentence'),
  voice: $('voice'),
  deck: $('deck'),
  meaning: $('meaning'),
  translation: $('translation'),
  previewBtn: $('previewBtn'),
  addBtn: $('addBtn'),
  cancelBtn: $('cancelBtn'),
  formHint: $('formHint'),
  charCount: $('charCount'),
  costRow: $('costRow'),
  costEstimate: $('costEstimate'),
  statWords: $('statWords'),
  statNew: $('statNew'),
  statLearning: $('statLearning'),
  statMature: $('statMature'),
  statsBar: $('statsBar'),
  statsNote: $('statsNote'),
  statsDeck: $('statsDeck'),
  refreshStats: $('refreshStats'),
  segNew: $('segNew'),
  segLearning: $('segLearning'),
  segMature: $('segMature'),
  wordStatusRow: $('wordStatusRow'),
  wordStatus: $('wordStatus'),
  wordOpen: $('wordOpen'),
  addBtnLabel: $('addBtnLabel'),
  target: $('target'),
  pillAnki: $('pillAnki'),
  pillVoice: $('pillVoice'),
  previewEmpty: $('previewEmpty'),
  progressWrap: $('progressWrap'),
  stageWord: $('stageWord'),
  stageSentence: $('stageSentence'),
  stageText: $('stageText'),
  previewBody: $('previewBody'),
  wordAudio: $('wordAudio'),
  sentenceAudio: $('sentenceAudio'),
  meaningPreview: $('meaningPreview'),
  translationPreview: $('translationPreview'),
  warnings: $('warnings'),
  cacheBadge: $('cacheBadge'),
  history: $('history'),
  toasts: $('toasts'),
  autoBlock: $('autoBlock'),
};

const STORAGE = {
  draft: 'anki-miner:draft:v1',
  history: 'anki-miner:history:v1',
};

const state = {
  maxSentenceChars: 300,
  voiceId: '',
  voices: [],
  preview: null,
  edited: { meaning: false, translation: false },
  history: [],
  busy: false,
  run: null,
  plan: null,
  wordMatch: null,
  check: null,
  matureDays: 21,
};

const STAGES = {
  word: els.stageWord,
  sentence: els.stageSentence,
  text: els.stageText,
};

// ---------- HTTP ----------

async function api(path, { method = 'GET', body, signal } = {}) {
  const response = await fetch(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  });

  let payload = {};
  try {
    payload = await response.json();
  } catch {
    // respuesta sin cuerpo
  }

  if (!response.ok) {
    const error = new Error(payload.error || `Error HTTP ${response.status}`);
    error.code = payload.code;
    error.details = payload.details;
    error.status = response.status;
    throw error;
  }
  return payload;
}

const isAbortError = (err) => err?.name === 'AbortError';

// ---------- Feedback ----------

function toast(message, type = 'ok', duration = 4200) {
  const node = document.createElement('div');
  node.className = `toast ${type}`;
  node.textContent = message;
  els.toasts.appendChild(node);

  setTimeout(() => {
    node.classList.add('leaving');
    setTimeout(() => node.remove(), 220);
  }, duration);
}

function showError(error) {
  const messages = {
    duplicate_note: 'Esa palabra ya existe en el deck.',
    voice_requires_paid_plan:
      'Esa voz es de la Voice Library y requiere plan pago. Elige una voz Default.',
    elevenlabs_no_credits: 'Te quedaste sin créditos de ElevenLabs por este mes.',
    elevenlabs_unauthorized: 'La API key de ElevenLabs no es válida.',
    anki_unreachable: 'No se pudo conectar con Anki. ¿Está abierto?',
    anki_timeout: 'Anki no respondió a tiempo.',
  };

  const message = messages[error.code] || error.message;
  toast(message, 'error', error.code === 'voice_requires_paid_plan' ? 8000 : 5000);
}

function setBusy(busy) {
  state.busy = busy;
  els.previewBtn.disabled = busy;
  els.addBtn.disabled = busy;
  els.cancelBtn.hidden = !busy;
}

function clearHint() {
  els.formHint.textContent = '';
  els.formHint.classList.remove('warn');
}

// ---------- Progreso por etapa ----------

function setStageState(stageEl, stageState, label) {
  const stateSpan = stageEl.querySelector('.st-state');
  stateSpan.textContent = label;
  stateSpan.dataset.state = stageState;
}

function showProgress() {
  els.previewEmpty.hidden = true;
  els.previewBody.hidden = true;
  els.progressWrap.hidden = false;
  for (const stageEl of Object.values(STAGES)) {
    setStageState(stageEl, 'pendiente', '—');
  }
}

function restorePreviewVisibility() {
  els.progressWrap.hidden = true;
  if (state.preview) {
    els.previewBody.hidden = false;
    els.previewEmpty.hidden = true;
  } else {
    els.previewBody.hidden = true;
    els.previewEmpty.hidden = false;
  }
}

function beginRun() {
  state.run = new AbortController();
  return state.run.signal;
}

/**
 * Genera los dos audios por etapa. Cada llamada es un fetch propio, asi el
 * progreso es real y el usuario puede cancelar entre archivos.
 */
async function generateAudios(signal) {
  const word = els.word.value.trim();
  const sentence = els.sentence.value.trim();
  const voiceId = els.voice.value;

  setStageState(STAGES.word, 'activo', 'generando…');
  const wordAudio = await api('/api/audio', {
    method: 'POST',
    body: { kind: 'word', word, sentence, voiceId },
    signal,
  });
  setStageState(
    STAGES.word,
    wordAudio.cached ? 'listo' : 'nuevo',
    wordAudio.cached ? '✓ en cache' : `✓ ${wordAudio.chars} car.`,
  );

  setStageState(STAGES.sentence, 'activo', 'generando…');
  const sentenceAudio = await api('/api/audio', {
    method: 'POST',
    body: { kind: 'sentence', word, sentence, voiceId },
    signal,
  });
  setStageState(
    STAGES.sentence,
    sentenceAudio.cached ? 'listo' : 'nuevo',
    sentenceAudio.cached ? '✓ en cache' : `✓ ${sentenceAudio.chars} car.`,
  );

  return { word: wordAudio, sentence: sentenceAudio };
}

// ---------- Estimado de costo (antes de gastar) ----------

let estimateTimer = null;

function scheduleEstimate() {
  clearTimeout(estimateTimer);
  estimateTimer = setTimeout(updateEstimate, 300);
}

async function updateEstimate() {
  estimateTimer = null;
  const word = els.word.value.trim();
  const sentence = els.sentence.value.trim();

  if (!word || !/[a-zA-Z]/.test(word) || sentence.length > state.maxSentenceChars) {
    els.costRow.hidden = true;
    state.plan = null;
    return;
  }

  try {
    const query = new URLSearchParams({ word, sentence, voiceId: els.voice.value });
    const data = await api(`/api/audio/plan?${query}`);
    if (!data.ok) {
      els.costRow.hidden = true;
      state.plan = null;
      return;
    }
    state.plan = data;
    renderEstimate(data);
  } catch {
    els.costRow.hidden = true;
  }
}

function costChip(isCached, text) {
  const chip = document.createElement('span');
  chip.className = `chip${isCached ? ' ok' : ''}`;
  chip.textContent = text;
  return chip;
}

function renderEstimate(plan) {
  const chips = [
    costChip(plan.word.cached, plan.word.cached ? 'palabra ✓ cache' : `palabra · ${plan.word.chars} car.`),
    costChip(plan.sentence.cached, plan.sentence.cached ? 'frase ✓ cache' : `frase · ${plan.sentence.chars} car.`),
  ];

  const total = document.createElement('span');
  total.className = 'cost-total';
  total.textContent =
    plan.totalChars === 0 ? '0 caracteres a sintetizar' : `≈ ${plan.totalChars} caracteres a sintetizar`;

  els.costEstimate.replaceChildren(...chips, total);
  els.costRow.hidden = false;
}

// ---------- Deck: conteo y duplicados ----------

const CARD_STATE_LABEL = {
  new: 'nueva',
  learning: 'en proceso',
  young: 'en proceso',
  mature: 'aprendida',
  suspended: 'suspendida',
};

function renderStats(stats) {
  state.matureDays = Number(stats.matureDays) || state.matureDays;
  els.statsDeck.textContent = stats.deck || 'Deck';
  els.statWords.textContent = stats.words;
  els.statNew.textContent = stats.new;
  els.statLearning.textContent = stats.inProgress;
  els.statMature.textContent = stats.learned;

  const totalCards = stats.cards || 0;
  const width = (n) => (totalCards > 0 ? `${(n / totalCards) * 100}%` : '0%');
  els.segNew.style.width = width(stats.new);
  els.segLearning.style.width = width(stats.inProgress);
  els.segMature.style.width = width(stats.learned);

  els.statsBar.setAttribute(
    'aria-label',
    `${stats.words} palabras en el deck: ${stats.new} nuevas, ${stats.inProgress} en proceso, ${stats.learned} aprendidas`,
  );

  if (stats.words === 0) {
    els.statsNote.textContent = 'El deck está vacío. Añade tu primera palabra para empezar.';
    return;
  }

  const extras = [];
  if (stats.due > 0) extras.push(`${stats.due} para repasar hoy`);
  if (stats.suspended > 0) extras.push(`${stats.suspended} suspendidas`);

  els.statsNote.textContent = [
    `Aprendida = tarjeta en repaso con intervalo de ${state.matureDays} días o más.`,
    ...extras,
  ].join(' · ');
}

function renderStatsError() {
  els.statWords.textContent = '—';
  els.statNew.textContent = '—';
  els.statLearning.textContent = '—';
  els.statMature.textContent = '—';
  for (const seg of [els.segNew, els.segLearning, els.segMature]) seg.style.width = '0%';
  els.statsBar.setAttribute('aria-label', 'Sin datos del deck');
  els.statsNote.textContent = 'No se pudo leer el deck. ¿Está Anki abierto?';
}

async function loadStats({ force = false } = {}) {
  els.refreshStats.disabled = true;
  try {
    const stats = await api(`/api/stats${force ? '?force=1' : ''}`);
    renderStats(stats);
  } catch {
    renderStatsError();
  } finally {
    els.refreshStats.disabled = false;
  }
}

const currentWord = () => els.word.value.trim();

function wordMatchesState(word) {
  return (
    Boolean(state.wordMatch) &&
    state.wordMatch.word.toLowerCase() === word.trim().toLowerCase()
  );
}

function wordExistsInDeck(word) {
  return wordMatchesState(word) && state.wordMatch.scope === 'deck';
}

function updateAddButton() {
  els.addBtnLabel.textContent = wordExistsInDeck(currentWord())
    ? 'Añadir otra vez'
    : 'Añadir a Anki';
}

function renderWordStatus(status, match = null) {
  const inDeck = match?.scope === 'deck';
  const tone = status === 'found' ? (inDeck ? 'found' : 'elsewhere') : status;

  els.wordStatusRow.hidden = status === 'idle';
  els.wordStatus.className = status === 'idle' ? 'word-status' : `word-status ${tone}`;
  els.wordOpen.hidden = !match;
  els.wordOpen.dataset.noteId = match ? String(match.noteId) : '';

  if (status === 'checking') {
    els.wordStatus.textContent = 'Buscando en Anki…';
    return;
  }
  if (status === 'found') {
    const label = CARD_STATE_LABEL[match?.card?.state];
    const interval = Number(match?.card?.interval);
    const detail = label
      ? interval > 0 && match.card.state !== 'new'
        ? ` · ${label} · ${interval} d`
        : ` · ${label}`
      : '';
    const where = match.deck ? match.deck : 'Anki';
    els.wordStatus.textContent = inDeck
      ? `Ya está en ${where}${detail}`
      : `Ya está en otro deck: ${where}${detail}`;
    return;
  }
  if (status === 'free') {
    els.wordStatus.textContent = 'No está en Anki todavía.';
    return;
  }
  if (status === 'error') {
    els.wordStatus.textContent = 'No se pudo comprobar si ya existe. ¿Anki está abierto?';
    return;
  }
  els.wordStatus.textContent = '';
}

let checkTimer = null;

function scheduleWordCheck() {
  clearTimeout(checkTimer);
  checkTimer = setTimeout(checkWord, 350);
}

async function checkWord() {
  checkTimer = null;
  state.check?.abort();

  const word = currentWord();
  if (!word || !/[a-zA-Z]/.test(word)) {
    state.wordMatch = null;
    renderWordStatus('idle');
    updateAddButton();
    return;
  }

  const controller = new AbortController();
  state.check = controller;
  renderWordStatus('checking');

  try {
    const data = await api(`/api/check?word=${encodeURIComponent(word)}`, {
      signal: controller.signal,
    });
    if (currentWord() !== word) return;

    const match = data.exists ? data.match : null;
    state.wordMatch = match ? { ...match, word } : null;
    renderWordStatus(match ? 'found' : 'free', match);
  } catch (error) {
    if (isAbortError(error) || currentWord() !== word) return;
    state.wordMatch = null;
    renderWordStatus('error');
  } finally {
    if (state.check === controller) state.check = null;
    updateAddButton();
  }
}

async function openInAnki() {
  const noteId = Number(els.wordOpen.dataset.noteId);
  if (!Number.isInteger(noteId) || noteId <= 0) return;

  els.wordOpen.disabled = true;
  try {
    await api('/api/reveal', { method: 'POST', body: { noteId } });
  } catch (error) {
    showError(error);
  } finally {
    els.wordOpen.disabled = false;
  }
}

// ---------- Persistencia ----------

let draftTimer = null;

function saveDraft() {
  if (draftTimer) return;
  draftTimer = setTimeout(() => {
    draftTimer = null;
    try {
      localStorage.setItem(
        STORAGE.draft,
        JSON.stringify({
          word: els.word.value,
          sentence: els.sentence.value,
          meaning: els.meaning.value,
          translation: els.translation.value,
          voiceId: els.voice.value,
          edited: state.edited,
        }),
      );
    } catch {
      // localStorage lleno o bloqueado: el draft es un lujo, no un requisito
    }
  }, 250);
}

function restoreDraft() {
  try {
    const raw = localStorage.getItem(STORAGE.draft);
    if (!raw) return;
    const draft = JSON.parse(raw);
    if (!draft || typeof draft !== 'object') return;

    els.word.value = typeof draft.word === 'string' ? draft.word : '';
    els.sentence.value = typeof draft.sentence === 'string' ? draft.sentence : '';
    els.meaning.value = typeof draft.meaning === 'string' ? draft.meaning : '';
    els.translation.value = typeof draft.translation === 'string' ? draft.translation : '';
    if (draft.edited) {
      state.edited = {
        meaning: Boolean(draft.edited.meaning),
        translation: Boolean(draft.edited.translation),
      };
    }
    if (typeof draft.voiceId === 'string' && draft.voiceId) {
      state.voiceId = draft.voiceId;
    }
  } catch {
    // draft corrupto: empezar limpio
  }
}

function saveHistory() {
  try {
    localStorage.setItem(STORAGE.history, JSON.stringify(state.history.slice(0, 50)));
  } catch {
    // igual que el draft: opcional
  }
}

function restoreHistory() {
  try {
    const raw = localStorage.getItem(STORAGE.history);
    if (!raw) return;
    const list = JSON.parse(raw);
    if (Array.isArray(list)) {
      state.history = list
        .filter((entry) => entry && Number.isInteger(entry.noteId) && Array.isArray(entry.media))
        .slice(0, 50)
        .map((entry) => ({ ...entry, at: new Date(entry.at) }));
    }
  } catch {
    // historial corrupto: empezar limpio
  }
}

// ---------- UI base ----------

function updateCharCount() {
  els.sentence.maxLength = state.maxSentenceChars;
  const length = els.sentence.value.length;
  els.charCount.textContent = `${length} / ${state.maxSentenceChars}`;
  els.charCount.style.color = length > state.maxSentenceChars ? 'var(--danger)' : '';
}

function voiceLabel(voice) {
  if (!voice) return '';
  const parts = [voice.accent, voice.gender].filter(Boolean);
  return parts.length ? `${voice.name} (${parts.join(', ')})` : voice.name;
}

function renderStatus(health) {
  const anki = health?.anki;

  if (anki?.connect && anki.ok) {
    els.pillAnki.textContent = `Anki OK · v${anki.version}`;
    els.pillAnki.className = 'pill ok';
  } else if (anki?.connect) {
    els.pillAnki.textContent = anki.deckExists
      ? `Faltan campos: ${anki.missingFields.join(', ')}`
      : `Falta el deck "${anki.deck}"`;
    els.pillAnki.className = 'pill bad';
  } else {
    els.pillAnki.textContent = 'Anki desconectado';
    els.pillAnki.className = 'pill bad';
  }

  const keyOk = health?.elevenlabs?.keyConfigured;
  const current = state.voices.find((voice) => voice.id === state.voiceId);
  els.pillVoice.textContent = keyOk
    ? current
      ? voiceLabel(current)
      : `Voz ${state.voiceId.slice(0, 6)}…`
    : 'Falta API key';
  els.pillVoice.className = keyOk ? 'pill' : 'pill bad';
  els.pillVoice.title = state.voiceId;

  els.target.textContent = health
    ? `${health.config.deck} · ${health.config.model}`
    : 'Configuración no disponible';

  els.deck.value = health?.config?.deck ?? '';
  state.maxSentenceChars = health?.config?.maxSentenceChars ?? 300;
  updateCharCount();
}

async function loadHealth() {
  try {
    const health = await api('/api/health');
    renderStatus(health);
    return health;
  } catch (error) {
    els.pillAnki.textContent = 'Servidor sin respuesta';
    els.pillAnki.className = 'pill bad';
    toast(error.message, 'error', 6000);
    return null;
  }
}

async function loadVoices() {
  try {
    const data = await api('/api/voices');
    state.voices = data.voices || [];
  } catch {
    state.voices = [];
  }

  els.voice.innerHTML = '';

  if (state.voices.length === 0) {
    const option = document.createElement('option');
    option.value = state.voiceId;
    option.textContent = state.voiceId || 'Voz por defecto';
    els.voice.appendChild(option);
    return;
  }

  for (const voice of state.voices) {
    const option = document.createElement('option');
    option.value = voice.id;
    option.textContent = voiceLabel(voice);
    els.voice.appendChild(option);
  }

  const exists = state.voices.some((voice) => voice.id === state.voiceId);
  if (!exists && state.voiceId) {
    const option = document.createElement('option');
    option.value = state.voiceId;
    option.textContent = `${state.voiceId} (requiere plan pago)`;
    els.voice.appendChild(option);
  }

  els.voice.value = state.voiceId;
}

// ---------- Flujo principal ----------

function validateForm() {
  const word = els.word.value.trim();
  const sentence = els.sentence.value.trim();

  if (!word) return 'Escribe la palabra en inglés.';
  if (!sentence) return 'Escribe la frase en inglés.';
  if (sentence.length > state.maxSentenceChars) {
    return `La frase supera ${state.maxSentenceChars} caracteres.`;
  }
  if (!word.includes(' ')) {
    const normalizedWord = word.toLowerCase().replace(/[.!?]+$/, '');
    if (!sentence.toLowerCase().includes(normalizedWord)) {
      els.formHint.classList.add('warn');
      els.formHint.textContent =
        'Aviso: la palabra no aparece literalmente en la frase (puede estar conjugada).';
    }
  }
  return '';
}

function showPreview(data) {
  state.preview = { word: data.word, sentence: data.sentence };

  els.progressWrap.hidden = true;
  els.previewEmpty.hidden = true;
  els.previewBody.hidden = false;
  els.wordAudio.src = data.audio.word.url;
  els.sentenceAudio.src = data.audio.sentence.url;
  els.meaningPreview.innerHTML = data.meaningHtml || '';
  els.translationPreview.textContent = data.sentenceTranslation || '';

  els.meaning.value = data.meaningText || '';
  els.translation.value = data.sentenceTranslation || '';
  state.edited = { meaning: false, translation: false };
  els.autoBlock.open = true;

  els.warnings.innerHTML = '';
  for (const warning of data.warnings || []) {
    const item = document.createElement('li');
    item.textContent = warning;
    els.warnings.appendChild(item);
  }

  els.cacheBadge.hidden = !(data.audio.word.cached && data.audio.sentence.cached);
}

async function runPreview() {
  if (state.busy) return;
  clearHint();
  const hint = validateForm();
  if (hint) {
    els.formHint.textContent = hint;
    els.formHint.classList.add('warn');
    els.word.focus();
    return;
  }

  setBusy(true);
  showProgress();
  const signal = beginRun();

  try {
    const audio = await generateAudios(signal);

    setStageState(STAGES.text, 'activo', 'traduciendo…');
    const text = await api('/api/enrich', {
      method: 'POST',
      body: { word: els.word.value.trim(), sentence: els.sentence.value.trim() },
      signal,
    });
    setStageState(STAGES.text, 'listo', '✓');

    showPreview({
      word: els.word.value.trim(),
      sentence: els.sentence.value.trim(),
      audio,
      meaningText: text.meaningText,
      meaningHtml: text.meaningHtml,
      sentenceTranslation: text.sentenceTranslation,
      warnings: text.warnings || [],
    });

    toast('Vista previa lista.', 'ok', 2200);
  } catch (error) {
    if (isAbortError(error)) {
      toast('Cancelado. Lo que ya se generó queda en cache.', 'warn');
    } else {
      showError(error);
    }
  } finally {
    restorePreviewVisibility();
    setBusy(false);
    state.run = null;
    scheduleEstimate();
  }
}

async function addNote(allowDuplicate = false) {
  if (state.busy) return;
  clearHint();
  const hint = validateForm();
  if (hint) {
    els.formHint.textContent = hint;
    els.formHint.classList.add('warn');
    els.word.focus();
    return;
  }

  const word = els.word.value.trim();
  if (!allowDuplicate && wordExistsInDeck(word)) {
    const label = CARD_STATE_LABEL[state.wordMatch.card?.state];
    const detail = label ? ` (${label})` : '';
    const deck = state.wordMatch.deck ?? 'tu deck';
    if (
      !window.confirm(
        `«${word}» ya está en ${deck}${detail}.\n\n¿Añadir otra tarjeta igual?`,
      )
    ) {
      return;
    }
    allowDuplicate = true;
  }

  setBusy(true);
  showProgress();
  const signal = beginRun();
  const sentence = els.sentence.value.trim();

  let retryDuplicate = false;

  try {
    const audio = await generateAudios(signal);
    setStageState(STAGES.text, 'activo', 'creando la nota…');
    // La creacion de la nota ya no se puede cancelar desde el cliente:
    // aunque abortemos, Anki la terminaria creando.
    els.cancelBtn.hidden = true;

    // Si el preview quedo desactualizado y el usuario no edito a mano, dejamos
    // que el servidor recalcule significado y traduccion para el texto nuevo.
    const stale =
      state.preview && (state.preview.word !== word || state.preview.sentence !== sentence);
    const meaning = state.edited.meaning ? els.meaning.value : stale ? '' : els.meaning.value;
    const translation = state.edited.translation
      ? els.translation.value
      : stale
        ? ''
        : els.translation.value;

    const data = await api('/api/mine', {
      method: 'POST',
      body: {
        word,
        sentence,
        voiceId: els.voice.value,
        meaning,
        sentenceTranslation: translation,
        allowDuplicate,
      },
      signal,
    });

    addHistoryEntry({
      noteId: data.noteId,
      word,
      media: [data.audio.word.filename, data.audio.sentence.filename],
      cached: data.audio.word.cached && data.audio.sentence.cached,
    });

    const fromCache = audio.word.cached && audio.sentence.cached;
    toast(
      fromCache
        ? `«${word}» añadida a ${data.deck} (audio desde cache, 0 créditos).`
        : `«${word}» añadida a ${data.deck}.`,
    );
    if (data.warnings?.length) toast(data.warnings[0], 'warn');

    loadStats({ force: true });
    resetForm({ keepVoice: true });
  } catch (error) {
    if (isAbortError(error)) {
      toast('Cancelado. Lo que ya se generó queda en cache.', 'warn');
    } else if (error.code === 'duplicate_note' && !allowDuplicate) {
      retryDuplicate = window.confirm(
        'Esta palabra ya existe en el deck.\n\n¿Quieres añadir otra tarjeta de todas formas?',
      );
    } else {
      showError(error);
    }
  } finally {
    restorePreviewVisibility();
    setBusy(false);
    state.run = null;
    scheduleEstimate();
  }

  if (retryDuplicate) {
    await addNote(true);
  }
}

// ---------- Historial ----------

function addHistoryEntry(entry) {
  state.history.unshift({ ...entry, at: new Date() });
  state.history = state.history.slice(0, 50);
  saveHistory();
  renderHistory();
}

function renderHistory() {
  if (state.history.length === 0) {
    els.history.innerHTML = '<li class="empty-item">Todavía no has añadido tarjetas.</li>';
    return;
  }

  els.history.innerHTML = '';
  for (const entry of state.history) {
    const item = document.createElement('li');

    const label = document.createElement('span');
    const date = new Date(entry.at);
    const time = Number.isNaN(date.getTime())
      ? ''
      : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    label.textContent = `${entry.word} · ${time}${entry.cached ? ' · cache' : ''}`;
    label.title = `Nota ${entry.noteId}`;

    const undo = document.createElement('button');
    undo.className = 'undo';
    undo.type = 'button';
    undo.textContent = 'Deshacer';
    undo.addEventListener('click', () => undoEntry(entry, undo));

    item.append(label, undo);
    els.history.appendChild(item);
  }
}

async function undoEntry(entry, button) {
  button.disabled = true;
  try {
    await api('/api/undo', {
      method: 'POST',
      body: { noteId: entry.noteId, media: entry.media },
    });
    state.history = state.history.filter((item) => item !== entry);
    saveHistory();
    renderHistory();
    loadStats({ force: true });
    toast(`«${entry.word}» eliminada del deck.`);
  } catch (error) {
    button.disabled = false;
    showError(error);
  }
}

// ---------- Formulario ----------

function resetForm({ keepVoice = false } = {}) {
  els.word.value = '';
  els.sentence.value = '';
  els.meaning.value = '';
  els.translation.value = '';
  els.previewBody.hidden = true;
  els.previewEmpty.hidden = false;
  els.warnings.innerHTML = '';
  els.cacheBadge.hidden = true;
  els.wordAudio.removeAttribute('src');
  els.sentenceAudio.removeAttribute('src');
  state.preview = null;
  state.edited = { meaning: false, translation: false };
  state.wordMatch = null;
  state.check?.abort();
  renderWordStatus('idle');
  updateAddButton();
  if (!keepVoice) els.voice.selectedIndex = 0;
  clearHint();
  updateCharCount();
  saveDraft();
  scheduleEstimate();
  els.word.focus();
}

function replayAudio(audio, name) {
  if (!audio.getAttribute('src')) {
    toast(`Primero genera el audio de la ${name}.`, 'warn', 2600);
    return;
  }
  audio.currentTime = 0;
  audio.play().catch(() => {});
}

// ---------- Eventos ----------

function bindEvents() {
  els.word.addEventListener('input', () => {
    clearHint();
    scheduleEstimate();
    scheduleWordCheck();
    saveDraft();
  });
  els.sentence.addEventListener('input', () => {
    updateCharCount();
    clearHint();
    scheduleEstimate();
    saveDraft();
  });
  els.meaning.addEventListener('input', () => {
    state.edited.meaning = true;
    saveDraft();
  });
  els.translation.addEventListener('input', () => {
    state.edited.translation = true;
    saveDraft();
  });

  els.voice.addEventListener('change', () => {
    state.voiceId = els.voice.value;
    const current = state.voices.find((voice) => voice.id === state.voiceId);
    els.pillVoice.textContent = current ? voiceLabel(current) : state.voiceId;
    scheduleEstimate();
    saveDraft();
  });

  els.previewBtn.addEventListener('click', runPreview);
  els.addBtn.addEventListener('click', () => addNote(false));
  els.cancelBtn.addEventListener('click', () => state.run?.abort());
  els.refreshStats.addEventListener('click', () => loadStats({ force: true }));
  els.wordOpen.addEventListener('click', openInAnki);
  window.addEventListener('focus', () => loadStats());

  document.addEventListener('keydown', (event) => {
    if (event.altKey && !event.ctrlKey && !event.metaKey && event.code === 'KeyP') {
      event.preventDefault();
      runPreview();
    } else if ((event.ctrlKey || event.metaKey) && event.code === 'Enter') {
      event.preventDefault();
      addNote(false);
    } else if (event.code === 'Escape' && !state.busy) {
      resetForm({ keepVoice: true });
    } else if (event.altKey && event.code === 'Digit1') {
      event.preventDefault();
      replayAudio(els.wordAudio, 'palabra');
    } else if (event.altKey && event.code === 'Digit2') {
      event.preventDefault();
      replayAudio(els.sentenceAudio, 'frase');
    }
  });
}

// ---------- Init ----------

async function init() {
  bindEvents();
  restoreDraft();
  restoreHistory();
  updateCharCount();
  renderHistory();
  loadStats();

  const health = await loadHealth();
  if (!state.voiceId) {
    state.voiceId = health?.elevenlabs?.voiceId || '';
  }
  await loadVoices();
  renderStatus(health);

  if (!health?.anki?.ok && health?.anki?.connect) {
    const detail = health.anki.deckExists
      ? `Faltan campos en el modelo: ${health.anki.missingFields.join(', ')}`
      : `No existe el deck "${health.anki.deck}"`;
    toast(detail, 'error', 8000);
  }

  if (els.word.value || els.sentence.value) {
    scheduleEstimate();
    scheduleWordCheck();
  }

  els.word.focus();
}

init();
