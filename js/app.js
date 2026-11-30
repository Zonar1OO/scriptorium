
/* ============================================================
   СКРИПТОРИЙ — писательская мастерская с ИИ-соавтором
   Модульная сборка: интерфейс генерируется, данные в localStorage,
   OpenAI-совместимый API (sk-...), потоковый вывод.
   Добавлена поддержка reasoning / extended thinking для
   Claude (Anthropic), OpenAI o-серий (o1/o3/o4), DeepSeek-R1.
   ============================================================ */

'use strict';

/* ---------------- константы и справочники ---------------- */

const LS_KEY = 'skriptorium_state_v2';

const PALETTES = [
  { bg: 'linear-gradient(160deg,#5c1a1a,#2b0d0d)', ink: '#f0d9a8', acc: '#d9a441' },
  { bg: 'linear-gradient(160deg,#123c3a,#081d1c)', ink: '#dcebdd', acc: '#8ba888' },
  { bg: 'linear-gradient(160deg,#1d2a4d,#0c1226)', ink: '#cfd9f2', acc: '#8fa7e0' },
  { bg: 'linear-gradient(160deg,#4a2c12,#211205)', ink: '#f2e3c8', acc: '#d98e4a' },
  { bg: 'linear-gradient(160deg,#3b1440,#170619)', ink: '#e8d4ef', acc: '#c08fd6' },
  { bg: 'linear-gradient(160deg,#23272e,#0c0e12)', ink: '#e6e2d8', acc: '#b8b2a4' }
];

const MODELS = [
  'gpt-4o', 'gpt-4o-mini', 'gpt-4.1', 'gpt-4.1-mini', 'gpt-4.1-nano',
  'o4-mini', 'o3', 'o3-mini', 'o1', 'o1-mini', 'o1-preview',
  'deepseek-chat', 'deepseek-reasoner',
  'qwen-plus', 'qwen-max', 'qwen-turbo', 'qwen3-235b-a22b-thinking',
  'llama-3.3-70b-versatile', 'mistral-large-latest', 'mixtral-8x22b-instruct',
  'gemini-2.5-pro', 'gemini-2.5-flash', 'gemini-1.5-pro',
  'claude-sonnet-4-20250514', 'claude-3-7-sonnet-20250219',
  'claude-3-5-sonnet-20241022', 'claude-3-5-haiku-20241022', 'claude-opus-4-20250514'
];

const PRESETS = [
  {
    name: 'Соавтор-романист',
    text: 'Ты — талантливый писатель-соавтор. Помогаешь развивать сюжет, прописывать сцены и персонажей, пишешь художественные фрагменты живым образным языком на русском языке. Когда просят продолжить текст — продолжаешь бесшовно, в стиле автора, без пояснений и комментариев.'
  },
  {
    name: 'Строгий редактор',
    text: 'Ты — опытный и требовательный редактор. Указываешь слабые места: сюжетные дыры, провисающий темп, шаблонные формулировки, неубедительные мотивации. Предлагаешь конкретные правки и переформулировки. Пишешь честно, но уважительно.'
  },
  {
    name: 'Мастер диалогов',
    text: 'Ты — специалист по художественным диалогам. Помогаешь делать реплики живыми, различимыми по голосам персонажей, с подтекстом и ритмом. Предлагаешь варианты диалогов и показываешь характер через речь.'
  },
  {
    name: 'Генератор идей',
    text: 'Ты — генератор идей для писателя: неожиданные повороты сюжета, конфликты, детали миров, имена, названия. Даёшь списки разнообразных вариантов — от реалистичных до дерзких, кратко и по делу.'
  },
  {
    name: 'Мир и атмосфера',
    text: 'Ты — мастер художественного мира и атмосферы. Помогаешь описывать места, эпохи, погоду, звуки и запахи; строить лор и бытовые детали мира; пишешь описания плотным, сенсорным языком.'
  }
];

const QUICK = [
  { label: '✦ Продолжи главу', prompt: 'Опираясь на контекст книги и фрагмент текущей главы, напиши продолжение: 3–4 абзаца, сохраняя стиль, тон и ритм повествования. Без комментариев.' },
  { label: 'Идеи сюжета', prompt: 'Предложи 5 неожиданных поворотов для сюжета этой книги. Каждый опиши в 1–2 предложениях.' },
  { label: 'Персонаж', prompt: 'Помоги глубже раскрыть главного героя: мотивы, страхи, привычки, манера речи. Предложи варианты и задай мне уточняющие вопросы.' },
  { label: 'Редактура', prompt: 'Разбери текущую главу как редактор: где провисает темп, где неубедительны персонажи, что стоит сократить или усилить.' },
  { label: 'Атмосфера', prompt: 'Напиши атмосферное описание места, где происходит действие текущей главы: детали, звуки, запахи, свет. 2–3 абзаца.' }
];

const DEMO_CHAPTER = 'Порт спал, но сон его был чуток. Где-то за складами хрипло ругались грузчики, пахло смолой, солёной рыбой и тем особым дымом, который бывает только в приморских городах по утрам.\n\nМарта шла по набережной, придерживая капюшон: ветер с моря рвал ткань и бросал в лицо мелкие брызги. В кармане плаща лежало письмо — третье за неделю и первое, которое она не решилась сжечь.\n\n«Приходите к маяку, когда начнётся прилив. Принесите ключ. Вы знаете, какой».\n\nОна знала. И именно поэтому до сих пор не пошла.';

/* ---------------- иконки ---------------- */

const ICONS = {
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
  sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
  chat: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
  back: '<polyline points="15 18 9 12 15 6"/>',
  up: '<line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>',
  down: '<line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/>',
  pencil: '<path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  quill: '<path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><line x1="16" y1="8" x2="2" y2="22"/><line x1="17.5" y1="15" x2="9" y2="15"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
  alert: '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>',
  brain: '<path d="M12 2a4 4 0 0 0-4 4v1a3 3 0 0 0-3 3v1a3 3 0 0 0-1 5.7V18a4 4 0 0 0 4 4h1"/><path d="M12 2a4 4 0 0 1 4 4v1a3 3 0 0 1 3 3v1a3 3 0 0 1 1 5.7V18a4 4 0 0 1-4 4h-1"/><path d="M12 2v20"/><path d="M8 11h2"/><path d="M14 11h2"/><path d="M8 15h2"/><path d="M14 15h2"/>'
};

function icon(name, size = 18) {
  return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + '</svg>';
}

/* ---------------- утилиты ---------------- */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

function plural(n, forms) {
  n = Math.abs(n) % 100;
  const d = n % 10;
  if (n > 10 && n < 20) return forms[2];
  if (d > 1 && d < 5) return forms[1];
  if (d === 1) return forms[0];
  return forms[2];
}

function countWords(text) {
  const t = String(text || '').trim();
  return t ? t.split(/\s+/).filter(Boolean).length : 0;
}

function fmtTime(ts) {
  return new Date(ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

function fmtDate(ts) {
  return new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}

function roman(n) {
  const map = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
  let s = '';
  for (const [v, r] of map) { while (n >= v) { s += r; n -= v; } }
  return s || String(n);
}

function sanitizeName(s) {
  return String(s || 'книга').replace(/[\\/:*?"<>|]+/g, '').trim().slice(0, 80) || 'книга';
}

function dl(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 300);
}

function formatAI(text) {
  let s = esc(text);
  s = s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  return s;
}

/* ---------------- определение провайдера по URL и модели ---------------- */

function detectProvider(apiUrl, model) {
  const u = String(apiUrl || '').toLowerCase();
  const m = String(model || '').toLowerCase();
  if (u.includes('anthropic.com') || u.includes('anthropic')) return 'anthropic';
  if (u.includes('openai.com') || u.includes('openai')) return 'openai';
  if (u.includes('deepseek')) return 'deepseek';
  if (u.includes('google') || u.includes('gemini') || u.includes('generativelanguage')) return 'google';
  if (u.includes('qwen') || u.includes('dashscope')) return 'qwen';
  // По модели: если это o-серия, deepseek-r, qwen3-thinking — они поддерживают reasoning
  if (/^o[0-9]/.test(m) || /^o1/.test(m)) return 'openai-o';
  if (m.includes('deepseek-reasoner') || m.includes('deepseek-r1')) return 'deepseek';
  if (m.includes('qwen3') && m.includes('thinking')) return 'qwen';
  return 'openai';
}

function isReasoningModel(model) {
  const m = String(model || '').toLowerCase();
  return (
    /^o[0-9]/.test(m) ||
    /^o1/.test(m) ||
    m.includes('deepseek-reasoner') ||
    m.includes('deepseek-r1') ||
    m.includes('qwen3') && m.includes('thinking') ||
    m.includes('-thinking') ||
    m.includes('-reasoning')
  );
}

function isClaudeModel(model) {
  return String(model || '').toLowerCase().includes('claude');
}

/* ---------------- состояние ---------------- */

function defaultSettings() {
  return {
    apiUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: 'gpt-4o-mini',
    temperature: 0.8,
    maxTokens: 1600,
    stream: true,
    memory: 100,
    readAllChapters: false,
    systemPrompt: PRESETS[0].text,
    // --- reasoning / extended thinking ---
    reasoningEnabled: true,
    reasoningEffort: 'medium',       // для OpenAI o-серий: low | medium | high
    thinkingBudget: 10000,            // для Claude/DeepSeek — макс. токенов на размышление
    reasoningStyle: 'auto',           // auto | openai | anthropic | deepseek
    backupEnabled: false              // резервное копирование включается пользователем в настройках
  };
}

function defaultState() {
  return {
    books: [],
    chats: {},
    settings: defaultSettings()
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    const j = JSON.parse(raw);
    const st = defaultState();
    st.books = Array.isArray(j.books) ? j.books : [];
    st.chats = (j.chats && typeof j.chats === 'object') ? j.chats : {};
    st.settings = Object.assign(defaultSettings(), j.settings || {});
    return st;
  } catch (e) {
    return null;
  }
}

let state = loadState() || defaultState();

// Миграция со старой версии состояния
try {
  const old = localStorage.getItem('skriptorium_state_v1');
  if (old && !localStorage.getItem(LS_KEY)) {
    const j = JSON.parse(old);
    if (j && typeof j === 'object') {
      state.books = Array.isArray(j.books) ? j.books : [];
      state.chats = (j.chats && typeof j.chats === 'object') ? j.chats : {};
      state.settings = Object.assign(defaultSettings(), j.settings || {});
      saveState();
    }
  }
} catch (_) { /* не критично */ }

// Книга-пример при самом первом запуске
if (!localStorage.getItem(LS_KEY) && state.books.length === 0) {
  state.books.push({
    id: uid(),
    title: 'Тень над гаванью',
    author: 'Пример автора',
    cover: null,
    palette: 0,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    chapters: [{ id: uid(), title: 'Глава 1. Письмо', content: DEMO_CHAPTER, createdAt: Date.now(), updatedAt: Date.now() }]
  });
}

let ui = {
  view: 'library',
  bookId: null,
  chapterId: null,
  chatOpen: window.matchMedia && window.matchMedia('(max-width: 1100px)').matches ? false : true,
  renaming: null,
  chatBusy: false,
  aiBusy: false,
  chatAbort: null,
  aiAbort: null
};

let saveTimer = null;
let quotaWarned = false;

function saveState() {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
    if (window.ScriptoriumBackup) window.ScriptoriumBackup.schedule();
  } catch (e) {
    if (!quotaWarned) {
      quotaWarned = true;
      toast('Хранилище переполнено — данные могут не сохраниться', 'err');
    }
  }
}

function scheduleSave() {
  clearTimeout(saveTimer);
  updateSaveInd(false);
  saveTimer = setTimeout(() => {
    saveState();
    updateSaveInd(true);
    updateWsSub();
  }, 600);
}

function currentBook() {
  return state.books.find(b => b.id === ui.bookId) || null;
}

function currentChapter(book) {
  book = book || currentBook();
  if (!book) return null;
  return book.chapters.find(c => c.id === ui.chapterId) || null;
}

function getChat(bookId) {
  if (!state.chats[bookId]) state.chats[bookId] = [];
  return state.chats[bookId];
}

function trimHist(hist) {
  if (hist.length > 400) hist.splice(0, hist.length - 400);
}

function bookWords(book) {
  return book.chapters.reduce((s, c) => s + countWords(c.content), 0);
}

function newChapter(title) {
  return { id: uid(), title: title || 'Глава', content: '', createdAt: Date.now(), updatedAt: Date.now() };
}

/* ---------------- тосты ---------------- */

function toast(msg, type = 'ok') {
  const box = $('#toasts');
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  const ic = type === 'err' || type === 'warn' ? 'alert' : 'check';
  el.innerHTML = '<span class="t-ic">' + icon(ic, 15) + '</span><span>' + esc(msg) + '</span>';
  box.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 320);
  }, 3600);
}

/* ---------------- модальные окна ---------------- */

function openModal(html) {
  $('#modalCard').innerHTML = html;
  $('#modalWrap').classList.add('open');
}

function closeModal() {
  $('#modalWrap').classList.remove('open');
}

function confirmDialog(title, text, okLabel = 'Удалить') {
  return new Promise(res => {
    window.__confirm = res;
    openModal(
      '<div class="modal-head"><h3>' + esc(title) + '</h3>' +
      '<button class="ib" data-act="confirm-no" title="Отмена">' + icon('x', 18) + '</button></div>' +
      '<div class="modal-body"><p class="confirm-text">' + esc(text) + '</p></div>' +
      '<div class="modal-foot">' +
      '<button class="btn btn-ghost" data-act="confirm-no">Отмена</button>' +
      '<button class="btn btn-danger" data-act="confirm-yes">' + esc(okLabel) + '</button>' +
      '</div>'
    );
  });
}

/* ---------------- обложки ---------------- */

function coverHTML(book, mini = false) {
  if (book.cover) {
    return '<div class="cover' + (mini ? ' mini' : '') + '"><img src="' + book.cover + '" alt="Обложка"></div>';
  }
  const p = PALETTES[(book.palette || 0) % PALETTES.length];
  return '<div class="cover' + (mini ? ' mini' : '') + '">' +
    '<div class="cover-design" style="background:' + p.bg + ';color:' + p.ink + '">' +
    '<div class="cover-frame" style="border-color:' + p.ink + '55">' +
    '<div class="cover-orn">✦ ✦ ✦</div>' +
    '<div class="cover-t">' + esc(book.title || 'Без названия') + '</div>' +
    '<div class="cover-line" style="background:' + p.acc + '"></div>' +
    (book.author ? '<div class="cover-a">' + esc(book.author) + '</div>' : '<div class="cover-a"></div>') +
    '</div></div></div>';
}

function fileToCover(file) {
  return new Promise((res, rej) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const W = 420, H = 630;
        const c = document.createElement('canvas');
        c.width = W; c.height = H;
        const x = c.getContext('2d');
        const r = Math.max(W / img.width, H / img.height);
        const w = img.width * r, h = img.height * r;
        x.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
        res(c.toDataURL('image/jpeg', 0.82));
      } catch (e) { rej(e); }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Не удалось прочитать изображение')); };
    img.src = url;
  });
}

/* ---------------- рендер: библиотека ---------------- */

function render() {
  if (ui.view === 'book' && currentBook()) {
    renderWorkspace();
    document.title = currentBook().title + ' — Скрипторий';
  } else {
    ui.view = 'library';
    renderLibrary();
    document.title = 'Скрипторий — писательская мастерская с ИИ';
  }
}

function renderLibrary() {
  const app = $('#app');
  app.innerHTML =
    '<div class="library"><div class="wrap">' +
    '<header class="lib-head">' +
    '<div class="brand">' +
    '<div class="brand-mark">' + icon('quill', 32) + '</div>' +
    '<div class="brand-text"><h1>Скрип<em>торий</em></h1>' +
    '<p>писательская мастерская · соавтор — искусственный интеллект</p></div>' +
    '</div>' +
    '<div class="lib-actions">' +
    '<button class="btn btn-ghost" data-act="import-file">' + icon('upload', 16) + '<span>Импорт</span></button>' +
    '<button class="btn btn-ghost" data-act="backup">' + icon('download', 16) + '<span>Резервная копия</span></button>' +
    '<button class="btn btn-primary" data-act="create-book">' + icon('plus', 16) + '<span>Создать книгу</span></button>' +
    '</div></header>' +
    (state.books.length
      ? '<div class="shelf">' + state.books.map(bookCard).join('') + '</div>'
      : emptyState()) +
    '</div></div>';
}

function bookCard(b) {
  const words = bookWords(b);
  return '<article class="book-card" data-act="open-book" data-id="' + b.id + '">' +
    '<div style="position:relative">' +
    coverHTML(b) +
    '<div class="cover-hover">' +
    '<button class="ib ondark" data-act="edit-book" data-id="' + b.id + '" title="Свойства книги">' + icon('pencil', 15) + '</button>' +
    '<button class="ib ondark danger" data-act="delete-book" data-id="' + b.id + '" title="Удалить книгу">' + icon('trash', 15) + '</button>' +
    '</div>' +
    '<span class="cover-badge">' + b.chapters.length + ' ' + plural(b.chapters.length, ['глава', 'главы', 'глав']) + '</span>' +
    '</div>' +
    '<div class="book-meta"><h3>' + esc(b.title) + '</h3>' +
    '<p>' + words + ' ' + plural(words, ['слово', 'слова', 'слов']) + ' · ' + fmtDate(b.updatedAt || b.createdAt) + '</p>' +
    '</div></article>';
}

function emptyState() {
  return '<div class="empty">' +
    '<div class="empty-mark">' + icon('quill', 42) + '</div>' +
    '<h2>Полка пока пуста</h2>' +
    '<p>Создайте первую книгу — назовите её, добавьте главы и пишите вместе с ИИ-соавтором, который помнит контекст вашей истории.</p>' +
    '<button class="btn btn-primary big" data-act="create-book">' + icon('plus', 18) + ' Создать книгу</button>' +
    '</div>';
}

/* ---------------- модалка книги ---------------- */

let modalCover = null;
let modalPalette = 0;

function openBookModal(book) {
  modalCover = book ? book.cover : null;
  modalPalette = book ? (book.palette || 0) : Math.floor(Math.random() * PALETTES.length);
  openModal(
    '<div class="modal-head"><h3>' + (book ? 'Свойства книги' : 'Новая книга') + '</h3>' +
    '<button class="ib" data-act="close-modal" title="Закрыть">' + icon('x', 18) + '</button></div>' +
    '<div class="modal-body"><div class="grid2">' +
    '<div class="cover-edit">' +
    '<div class="cover-preview" id="coverPreview"></div>' +
    '<div class="cover-btns" id="coverBtns"></div>' +
    '<input type="file" id="coverFile" accept="image/*" hidden>' +
    '<div class="pal-row" id="palRow"></div>' +
    '</div>' +
    '<div class="fields">' +
    '<label>Название книги<input id="bkTitle" value="' + esc(book ? book.title : '') + '" placeholder="Например: «Тень над гаванью»" maxlength="120"></label>' +
    '<label>Автор<input id="bkAuthor" value="' + esc(book ? book.author : '') + '" placeholder="Имя автора (необязательно)" maxlength="80"></label>' +
    '<p class="hint">Загрузите изображение обложки — или оставьте книжное оформление, выбрав палитру. Оформление появится, если обложки нет.</p>' +
    '</div></div></div>' +
    '<div class="modal-foot">' +
    '<button class="btn btn-ghost" data-act="close-modal">Отмена</button>' +
    '<button class="btn btn-primary" data-act="save-book" data-id="' + (book ? book.id : '') + '">' +
    icon('check', 15) + (book ? ' Сохранить' : ' Создать книгу') + '</button>' +
    '</div>'
  );
  refreshCoverEditor();
  const t = $('#bkTitle');
  if (t) setTimeout(() => t.focus(), 60);
}

function refreshCoverEditor() {
  const pv = $('#coverPreview');
  if (!pv) return;
  const titleEl = $('#bkTitle');
  const authorEl = $('#bkAuthor');
  const fake = {
    title: (titleEl && titleEl.value.trim()) || 'Название книги',
    author: authorEl ? authorEl.value.trim() : '',
    cover: modalCover,
    palette: modalPalette
  };
  pv.innerHTML = coverHTML(fake);
  $('#coverBtns').innerHTML =
    '<button class="btn btn-ghost sm full" data-act="cover-upload">' + icon('image', 15) + ' Загрузить обложку</button>' +
    (modalCover ? '<button class="btn btn-ghost sm full" data-act="cover-remove">' + icon('x', 15) + ' Убрать изображение</button>' : '');
  $('#palRow').innerHTML = PALETTES.map((p, i) =>
    '<button class="pal' + (i === modalPalette ? ' sel' : '') + '" data-act="palette" data-i="' + i + '" style="background:' + p.bg + '" title="Палитра ' + (i + 1) + '"></button>'
  ).join('');
}

/* ---------------- модалка настроек ---------------- */

function openSettings() {
  const s = state.settings;
  const reasoningChecked = !!s.reasoningEnabled;
  const effortValue = s.reasoningEffort || 'medium';
  const styleValue = s.reasoningStyle || 'auto';
  const budgetValue = s.thinkingBudget || 10000;

  openModal(
    '<div class="modal-head"><h3>Настройки ИИ</h3>' +
    '<button class="ib" data-act="close-modal" title="Закрыть">' + icon('x', 18) + '</button></div>' +
    '<div class="modal-body">' +

    '<div class="set-group"><h4>' + icon('link', 15) + ' Подключение</h4>' +
    '<label>Базовый URL API (OpenAI-совместимый)' +
    '<input id="setUrl" value="' + esc(s.apiUrl) + '" placeholder="https://api.openai.com/v1" spellcheck="false"></label>' +
    '<label>API-ключ' +
    '<span class="inwrap"><input id="setKey" type="password" value="' + esc(s.apiKey) + '" placeholder="sk-..." spellcheck="false" autocomplete="off">' +
    '<button class="ib keyeye" data-act="toggle-key" title="Показать или скрыть ключ" id="keyEye">' + icon('eye', 15) + '</button></span></label>' +
    '<label>Модель<input id="setModel" value="' + esc(s.model) + '" list="modelsDL" placeholder="gpt-4o-mini" spellcheck="false">' +
    '<datalist id="modelsDL">' + MODELS.map(m => '<option value="' + m + '">').join('') + '</datalist></label>' +
    '<p class="hint">Поддерживаются: OpenAI (gpt-4o, o1, o3, o4-mini), Anthropic Claude (включая extended thinking), DeepSeek (reasoner), Qwen (thinking), Google Gemini, Mistral, LLaMA и любые OpenAI-совместимые прокси.</p>' +
    '<button class="btn btn-ghost sm" data-act="test-api" id="testApiBtn">' + icon('sparkle', 14) + ' Проверить соединение</button>' +
    '</div>' +

    '<div class="set-group"><h4>' + icon('brain', 15) + ' Размышления (reasoning / thinking)</h4>' +
    '<p class="hint">Включает внутреннюю «цепочку рассуждений» у моделей: Claude будет дольше думать над ответом (extended thinking), OpenAI o-серии — использовать reasoning-режим, DeepSeek R1 — показывать ход мыслей. Качество ответа обычно выше, но расход токенов растёт и ответ идёт медленнее.</p>' +
    '<label class="chk"><input type="checkbox" id="setReason"' + (reasoningChecked ? ' checked' : '') + '> Разрешить ИИ размышлять перед ответом</label>' +

    '<label>Уровень рассуждений (для OpenAI o-серий и совместимых)' +
    '<div class="radio-row">' +
    ['low', 'medium', 'high'].map(v =>
      '<label class="radio-pill' + (effortValue === v ? ' sel' : '') + '" data-act="pick-effort" data-v="' + v + '">' +
      '<input type="radio" name="effort" value="' + v + '"' + (effortValue === v ? ' checked' : '') + '>' +
      '<span class="dot"></span>' + ({ low: 'быстро', medium: 'сбалансированно', high: 'глубоко' }[v]) +
      '</label>'
    ).join('') +
    '</div></label>' +

    '<label>Стиль запроса (обычно «авто» достаточно)' +
    '<div class="radio-row">' +
    [
      { v: 'auto', t: '🔮 Авто' },
      { v: 'openai', t: 'OpenAI' },
      { v: 'anthropic', t: 'Anthropic' },
      { v: 'deepseek', t: 'DeepSeek' }
    ].map(x =>
      '<label class="radio-pill' + (styleValue === x.v ? ' sel' : '') + '" data-act="pick-style" data-v="' + x.v + '">' +
      '<input type="radio" name="rstyle" value="' + x.v + '"' + (styleValue === x.v ? ' checked' : '') + '>' +
      '<span class="dot"></span>' + x.t +
      '</label>'
    ).join('') +
    '</div></label>' +

    '<label>Бюджет токенов на размышление: <b id="budgetVal">' + budgetValue + '</b>' +
    '<input type="range" id="setBudget" min="1000" max="32000" step="1000" value="' + budgetValue + '"></label>' +
    '<p class="hint">Сколько токенов модель может потратить на внутренние рассуждения перед тем, как начать писать ответ. Чем больше — тем глубже и точнее ответ, но дольше и дороже.</p>' +
    '</div>' +

    '<div class="set-group"><h4>' + icon('sliders', 15) + ' Генерация</h4>' +
    '<div class="duo">' +
    '<label>Температура (смелость): <b id="tempVal">' + s.temperature + '</b>' +
    '<input type="range" id="setTemp" min="0" max="1.5" step="0.05" value="' + s.temperature + '"></label>' +
    '<label>Максимум токенов ответа' +
    '<input type="number" id="setMax" min="64" max="32000" step="64" value="' + s.maxTokens + '"></label>' +
    '</div>' +
    '<label class="chk"><input type="checkbox" id="setStream"' + (s.stream ? ' checked' : '') + '> Потоковый вывод — текст появляется постепенно</label>' +
    '<label class="chk"><input type="checkbox" id="setReadAll"' + (s.readAllChapters ? ' checked' : '') + '> ИИ читает все главы книги перед ответом и продолжением</label>' +
    '<p class="hint">Когда включено, перед каждым запросом ИИ получает полный текст всех глав книги — так продолжения и советы точнее учитывают сюжет. Расход токенов при этом заметно растёт, а для очень больших книг модель может не хватить контекста.</p>' +
    '<label>Память диалога: <b id="memVal">' + s.memory + '</b> сообщений' +
    '<input type="range" id="setMemory" min="10" max="200" step="10" value="' + s.memory + '"></label>' +
    '</div>' +

    '<div class="set-group"><h4>🗄️ Резервное копирование</h4>' +
    '<label class="chk"><input type="checkbox" id="setBackupEnabled"' + (s.backupEnabled ? ' checked' : '') + '> Автоматически сохранять резервную копию</label>' +
    '<p class="hint">В Android копия обновляется в Documents/scriptorium/файлы/skriptorium-autosave.json. В браузере выберите папку Documents — внутри неё приложение создаст scriptorium/файлы. Если браузер не поддерживает запись в папку, используйте экспорт вручную.</p>' +
    '<div class="backup-actions"><button class="btn btn-ghost sm" data-act="choose-backup-folder">Выбрать папку на этом устройстве</button><button class="btn btn-ghost sm" data-act="backup-now">Создать копию сейчас</button><button class="btn btn-ghost sm" data-act="share-backup">Поделиться копией</button></div>' +
    '<p class="backup-note">Путь Android: Documents/scriptorium/файлы. Автоматическое копирование можно отключить в любой момент.</p>' +
    '</div>' +

    '<div class="set-group"><h4>' + icon('quill', 15) + ' Личность соавтора</h4>' +
    '<label>Готовая роль<select id="setPreset"><option value="">— выбрать пресет —</option>' +
    PRESETS.map((p, i) => '<option value="' + i + '">' + esc(p.name) + '</option>').join('') +
    '</select></label>' +
    '<label>Системная инструкция для ИИ' +
    '<textarea id="setSys" rows="6" placeholder="Опишите, каким должен быть ваш ИИ-соавтор…">' + esc(s.systemPrompt) + '</textarea></label>' +
    '</div>' +

    '</div>' +
    '<div class="modal-foot">' +
    '<button class="btn btn-ghost" data-act="close-modal">Отмена</button>' +
    '<button class="btn btn-primary" data-act="save-settings">' + icon('check', 15) + ' Сохранить настройки</button>' +
    '</div>'
  );
}

function readSettingsForm() {
  return {
    apiUrl: ($('#setUrl') ? $('#setUrl').value.trim() : ''),
    apiKey: ($('#setKey') ? $('#setKey').value.trim() : ''),
    model: ($('#setModel') ? $('#setModel').value.trim() : ''),
    temperature: parseFloat($('#setTemp') ? $('#setTemp').value : '0.8'),
    maxTokens: parseInt(($('#setMax') ? $('#setMax').value : '1600'), 10) || 1600,
    stream: $('#setStream') ? $('#setStream').checked : true,
    memory: parseInt(($('#setMemory') ? $('#setMemory').value : '100'), 10) || 100,
    readAllChapters: $('#setReadAll') ? $('#setReadAll').checked : false,
    systemPrompt: $('#setSys') ? $('#setSys').value : '',
    reasoningEnabled: $('#setReason') ? $('#setReason').checked : true,
    reasoningEffort: ($$('input[name="effort"]').find(r => r.checked) || {}).value || 'medium',
    reasoningStyle: ($$('input[name="rstyle"]').find(r => r.checked) || {}).value || 'auto',
    thinkingBudget: parseInt(($('#setBudget') ? $('#setBudget').value : '10000'), 10) || 10000,
    backupEnabled: $('#setBackupEnabled') ? $('#setBackupEnabled').checked : !!state.settings.backupEnabled
  };
}

/* ---------------- рендер: рабочее пространство книги ---------------- */

function renderWorkspace() {
  const book = currentBook();
  if (!book) { render(); return; }
  const app = $('#app');
  app.innerHTML =
    '<div class="workspace">' +
    '<header class="ws-top">' +
    '<button class="ib" data-act="back" title="Назад к полке">' + icon('back', 20) + '</button>' +
    '<div class="ws-covermini">' + coverHTML(book, true) + '</div>' +
    '<div class="ws-id">' +
    '<input id="wsTitle" class="ws-title" value="' + esc(book.title) + '" spellcheck="false" title="Название книги">' +
    '<div class="ws-sub" id="wsSub"></div>' +
    '</div>' +
    '<div class="ws-actions">' +
    '<button class="btn btn-ghost sm" data-act="export-book" title="Поделиться или сохранить книгу">' + icon('download', 15) + '<span>Экспорт</span></button>' +
    '<button class="btn btn-ghost sm" data-act="worldbuilding" data-id="' + book.id + '" title="Персонажи, локации и сюжет">✦ <span>Мир и сюжет</span></button>' +
    '<button class="btn btn-ghost sm" data-act="edit-book" data-id="' + book.id + '" title="Название, автор, обложка">' + icon('pencil', 15) + '<span>Свойства</span></button>' +
    '<button class="ib' + (ui.chatOpen ? ' active' : '') + '" data-act="toggle-chat" title="Чат с ИИ-соавтором" id="chatToggleBtn">' + icon('chat', 19) + '</button>' +
    '<button class="ib" data-act="open-settings" title="Настройки ИИ">' + icon('sliders', 19) + '</button>' +
    '</div></header>' +
    '<div class="ws-main">' +

    '<aside class="chapters">' +
    '<div class="chapters-head"><span>Главы</span>' +
    '<button class="ib gold" data-act="add-chapter" title="Добавить главу">' + icon('plus', 17) + '</button></div>' +
    '<div class="chap-list" id="chapList"></div>' +
    '<div class="chapters-foot"><button class="btn btn-ghost sm full" data-act="add-chapter">' + icon('plus', 14) + ' Новая глава</button></div>' +
    '</aside>' +

    '<section class="editor" id="editorZone"></section>' +

    '<aside class="chat' + (ui.chatOpen ? '' : ' closed') + '" id="chatPanel"><div class="chat-inner">' +
    '<div class="chat-head">' +
    '<div class="chat-hl"><span class="ai-dot"></span> ИИ-соавтор</div>' +
    '<div class="chat-hr"><span class="mem-note" id="memNote"></span>' +
    '<button class="ib" data-act="clear-chat" title="Очистить диалог">' + icon('trash', 15) + '</button></div>' +
    '</div>' +
    '<div class="chat-log" id="chatLog"></div>' +
    '<div class="quick">' + QUICK.map((q, i) => '<button class="chip" data-act="quick" data-i="' + i + '" title="' + esc(q.prompt) + '">' + esc(q.label) + '</button>').join('') + '</div>' +
    '<div class="chat-compose">' +
    '<textarea id="chatInput" rows="1" placeholder="Спросите соавтора о сюжете, героях, стиле… (Enter — отправить)"></textarea>' +
    '<button class="send" id="sendBtn" data-act="send" title="Отправить">' + icon('send', 17) + '</button>' +
    '</div></div></aside>' +

    '</div></div>';

  renderChapters();
  reloadEditor();
  renderChat();
  updateWsSub();
}

function updateWsSub() {
  const book = currentBook();
  const el = $('#wsSub');
  if (!book || !el) return;
  const n = book.chapters.length;
  const w = bookWords(book);
  el.textContent = n + ' ' + plural(n, ['глава', 'главы', 'глав']) + ' · ' +
    w + ' ' + plural(w, ['слово', 'слова', 'слов']) + ' · ' + fmtDate(book.updatedAt || book.createdAt);
}

/* ---------------- список глав ---------------- */

function renderChapters() {
  const book = currentBook();
  const list = $('#chapList');
  if (!book || !list) return;
  if (!book.chapters.length) {
    list.innerHTML = '<div class="chap-empty">Пока нет ни одной главы.<br>Добавьте первую!</div>';
    return;
  }
  list.innerHTML = book.chapters.map((ch, i) => {
    const words = countWords(ch.content);
    const active = ch.id === ui.chapterId;
    const renaming = ui.renaming === ch.id;
    return '<div class="chap' + (active ? ' active' : '') + '" data-act="select-chapter" data-id="' + ch.id + '">' +
      '<span class="chap-num">' + roman(i + 1) + '</span>' +
      '<div class="chap-main">' +
      (renaming
        ? '<input class="chap-rename" id="chapRename" value="' + esc(ch.title) + '" maxlength="140">'
        : '<div class="chap-title">' + esc(ch.title || 'Без названия') + '</div>') +
      '<div class="chap-sub">' + words + ' ' + plural(words, ['слово', 'слова', 'слов']) + '</div>' +
      '</div>' +
      '<div class="chap-acts">' +
      '<button class="ib" data-act="chap-up" data-id="' + ch.id + '" title="Переместить выше">' + icon('up', 13) + '</button>' +
      '<button class="ib" data-act="chap-down" data-id="' + ch.id + '" title="Переместить ниже">' + icon('down', 13) + '</button>' +
      '<button class="ib" data-act="chap-rename" data-id="' + ch.id + '" title="Переименовать">' + icon('pencil', 13) + '</button>' +
      '<button class="ib danger" data-act="chap-del" data-id="' + ch.id + '" title="Удалить главу">' + icon('trash', 13) + '</button>' +
      '</div></div>';
  }).join('');
  if (ui.renaming) {
    const inp = $('#chapRename');
    if (inp) { inp.focus(); inp.select(); }
  }
}

function addChapter() {
  const book = currentBook();
  if (!book) return;
  const ch = newChapter('Глава ' + (book.chapters.length + 1));
  book.chapters.push(ch);
  book.updatedAt = Date.now();
  ui.chapterId = ch.id;
  ui.renaming = ch.id;
  saveState();
  renderChapters();
  reloadEditor();
  updateWsSub();
}

function moveChapter(id, dir) {
  const book = currentBook();
  if (!book) return;
  const i = book.chapters.findIndex(c => c.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= book.chapters.length) return;
  const tmp = book.chapters[i];
  book.chapters[i] = book.chapters[j];
  book.chapters[j] = tmp;
  book.updatedAt = Date.now();
  saveState();
  renderChapters();
}

async function deleteChapter(id) {
  const book = currentBook();
  if (!book) return;
  const ch = book.chapters.find(c => c.id === id);
  if (!ch) return;
  const ok = await confirmDialog(
    'Удалить главу?',
    'Глава «' + (ch.title || 'без названия') + '» и весь её текст будут удалены безвозвратно.',
    'Удалить главу'
  );
  if (!ok) return;
  const idx = book.chapters.findIndex(c => c.id === id);
  book.chapters.splice(idx, 1);
  book.updatedAt = Date.now();
  if (ui.chapterId === id) {
    const next = book.chapters[idx] || book.chapters[idx - 1] || null;
    ui.chapterId = next ? next.id : null;
  }
  ui.renaming = null;
  saveState();
  renderChapters();
  reloadEditor();
  updateWsSub();
  toast('Глава удалена', 'ok');
}

function commitRename(inp) {
  if (!ui.renaming) return;
  const book = currentBook();
  const ch = book ? book.chapters.find(c => c.id === ui.renaming) : null;
  ui.renaming = null;
  if (!ch) { renderChapters(); return; }
  const v = inp ? inp.value.trim() : '';
  if (v) ch.title = v;
  ch.updatedAt = Date.now();
  book.updatedAt = Date.now();
  saveState();
  renderChapters();
  if (ch.id === ui.chapterId) {
    const t = $('#chapTitle');
    if (t) t.value = ch.title;
  }
}

/* ---------------- редактор («бумага») ---------------- */

function reloadEditor() {
  const book = currentBook();
  const zone = $('#editorZone');
  if (!book || !zone) return;
  const ch = currentChapter(book);
  if (!ch) {
    zone.innerHTML =
      '<div class="editor-empty">' +
      '<div class="ee-mark">' + icon('book', 38) + '</div>' +
      '<h3>В этой книге пока нет глав</h3>' +
      '<p>Добавьте первую главу, чтобы начать писать — сами или вместе с ИИ.</p>' +
      '<button class="btn btn-primary" data-act="add-chapter">' + icon('plus', 16) + ' Добавить главу</button>' +
      '</div>';
    return;
  }
  zone.innerHTML =
    '<div class="paper" id="paper">' +
    '<div class="paper-head">' +
    '<input id="chapTitle" class="chapter-title" value="' + esc(ch.title) + '" placeholder="Название главы" spellcheck="false">' +
    '<button class="btn btn-gold sm" id="continueBtn" data-act="ai-continue" title="ИИ бесшовно продолжит текст этой главы">' + icon('sparkle', 15) + ' Продолжить ИИ</button>' +
    '</div>' +
    '<textarea id="chapBody" class="chapter-body" placeholder="Начните писать… или попросите ИИ продолжить за вас." spellcheck="true">' + esc(ch.content) + '</textarea>' +
    '<footer class="paper-foot"><div id="paperCounts"></div><div class="save-ind" id="saveInd"></div></footer>' +
    '</div>';
  updatePaperCounts();
  updateSaveInd(true);
}

function updatePaperCounts() {
  const el = $('#paperCounts');
  const ta = $('#chapBody');
  if (!el || !ta) return;
  const w = countWords(ta.value);
  const c = ta.value.length;
  el.textContent = w + ' ' + plural(w, ['слово', 'слова', 'слов']) + ' · ' + c + ' ' + plural(c, ['символ', 'символа', 'символов']);
}

function updateSaveInd(saved) {
  const el = $('#saveInd');
  if (!el) return;
  if (saved) el.innerHTML = '<span class="ok">✓ сохранено ' + fmtTime(Date.now()) + '</span>';
  else el.innerHTML = '<span class="busy">изменения…</span>';
}

/* ---------------- контекст для ИИ ---------------- */

function buildContext(book, withExcerpt) {
  const s = state.settings;
  const ch = currentChapter(book);
  let ctx = 'Книга: «' + book.title + '»' +
    (book.author ? ', автор: ' + book.author : '') +
    '. Всего глав: ' + book.chapters.length + '.';
  if (book.chapters.length) {
    ctx += ' Названия глав: ' + book.chapters.map((c, i) => (i + 1) + '. ' + (c.title || 'без названия')).join('; ') + '.';
  }

  if (s.readAllChapters && book.chapters.length) {
    ctx += '\n\nНиже — полный текст книги, глава за главой. Внимательно учитывай его: сюжет, персонажей, стиль, детали и хронологию.\n';
    ctx += '========== ПОЛНЫЙ ТЕКСТ КНИГИ ==========\n';
    book.chapters.forEach((c, i) => {
      ctx += '\n=== Глава ' + (i + 1) + '. ' + (c.title || 'без названия') +
        (c.id === ui.chapterId ? ' (ТЕКУЩАЯ ГЛАВА)' : '') + ' ===\n';
      ctx += (c.content.trim() || '(глава пока пустая)') + '\n';
    });
    ctx += '\n========== КОНЕЦ ТЕКСТА КНИГИ ==========';
  }

  if (ch) {
    ctx += '\nТекущая глава, над которой сейчас работает автор: «' + (ch.title || 'без названия') + '».';
    if (withExcerpt && !s.readAllChapters && ch.content.trim()) {
      ctx += '\nФрагмент текущей главы (конец текста):\n"""\n' + ch.content.trim().slice(-2600) + '\n"""';
    } else if (withExcerpt && s.readAllChapters) {
      ctx += '\nПолный текст этой главы уже передан выше, в разделе «Полный текст книги».';
    }
  }
  if (window.ScriptoriumWorldbuilding) ctx += window.ScriptoriumWorldbuilding.getAIContext(book.id);
  return ctx;
}

function buildMessages(book) {
  const s = state.settings;
  const msgs = [];
  if (s.systemPrompt && s.systemPrompt.trim()) msgs.push({ role: 'system', content: s.systemPrompt.trim() });
  msgs.push({ role: 'system', content: buildContext(book, true) });
  const mem = Math.max(2, s.memory || 100);
  const hist = getChat(book.id).filter(m => !m.pending && m.content).slice(-mem);
  for (const m of hist) msgs.push({ role: m.role, content: m.content });
  return msgs;
}

/* ============================================================
   ВЫЗОВ API (OpenAI-совместимый + Anthropic + reasoning)
   ============================================================ */

async function callAI(settingsObj, messages, opts = {}) {
  const signal = opts.signal;
  const onDelta = opts.onDelta;
  const onThink = opts.onThink;
  const base = String(settingsObj.apiUrl || '').trim().replace(/\/+$/, '');
  if (!base) throw new Error('Не указан базовый URL API');
  if (!settingsObj.apiKey) throw new Error('Не указан API-ключ');

  const model = settingsObj.model || 'gpt-4o-mini';
  const provider = settingsObj.reasoningStyle === 'auto'
    ? detectProvider(base, model)
    : settingsObj.reasoningStyle;
  const useReasoning = !!settingsObj.reasoningEnabled;
  const isClaude = isClaudeModel(model);
  const isReasoning = isReasoningModel(model);

  // Формируем тело запроса
  const body = {
    model: model,
    messages: messages,
    stream: !!settingsObj.stream
  };

  // Температура: у reasoning-моделей OpenAI (o-серии) и Claude thinking не принимается
  // или должна быть строго 1. Иначе API вернёт ошибку.
  const skipTemperature = (isReasoning && provider !== 'deepseek') || (isClaude && useReasoning);
  if (!skipTemperature) {
    body.temperature = Number(settingsObj.temperature);
  } else {
    // Для o-серий и Claude с thinking температура по спецификации = 1
    body.temperature = 1;
  }

  if (settingsObj.maxTokens) {
    // Для Anthropic используется max_tokens, для OpenAI — max_completion_tokens у новых API,
    // но max_tokens до сих пор работает как alias. Используем max_tokens для совместимости.
    body.max_tokens = Number(settingsObj.maxTokens);
  }

  // ----- Reasoning параметры -----
  if (useReasoning) {
    if (isClaude || provider === 'anthropic') {
      // Anthropic Claude: extended thinking
      body.thinking = {
        type: 'enabled',
        budget_tokens: Math.max(1024, Number(settingsObj.thinkingBudget) || 10000)
      };
      // Anthropic требует max_tokens >= thinking.budget_tokens + 1024 (грубо говоря)
      const requiredMax = (body.thinking.budget_tokens || 10000) + 2048;
      if (!body.max_tokens || body.max_tokens < requiredMax) {
        body.max_tokens = requiredMax;
      }
    } else if (provider === 'openai-o' || /^o[0-9]/.test(model) || /^o1/.test(model)) {
      // OpenAI o-серии: reasoning effort + reasoning object
      body.reasoning = {
        effort: settingsObj.reasoningEffort || 'medium'
      };
      // У o-серий нет temperature (должна быть 1) и нет max_tokens в обычном виде
      delete body.temperature;
      // max_completion_tokens можно оставить — работает
      if (body.max_tokens) {
        body.max_completion_tokens = body.max_tokens;
        delete body.max_tokens;
      }
    } else if (model.includes('deepseek-reasoner') || model.includes('deepseek-r1') || provider === 'deepseek') {
      // DeepSeek R1 поддерживает стандартный формат OpenAI + reasoning
      body.reasoning_effort = settingsObj.reasoningEffort || 'medium';
    } else if (isReasoning) {
      // Универсальный вариант для других reasoning-моделей (Qwen3-thinking, etc.)
      body.reasoning = { effort: settingsObj.reasoningEffort || 'medium' };
      if (Number(settingsObj.thinkingBudget) > 1024) {
        body.reasoning.budget_tokens = Number(settingsObj.thinkingBudget);
      }
    }
  }

  // Заголовки
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + String(settingsObj.apiKey).trim()
  };
  // Anthropic требует специальный заголовок для extended thinking
  if ((isClaude || provider === 'anthropic') && useReasoning) {
    headers['anthropic-beta'] = 'interleaved-thinking-2025-05-14,extended-thinking-2025-04-15';
    // Некоторые прокси используют другой формат ключа
    // Поддерживаем оба: x-api-key и Authorization: Bearer
    if (base.includes('anthropic.com')) {
      headers['x-api-key'] = String(settingsObj.apiKey).trim();
      headers['anthropic-version'] = '2023-06-01';
      delete headers['Authorization'];
    }
  }

  let res;
  try {
    res = await fetch(base + '/chat/completions', {
      method: 'POST',
      signal: signal,
      headers: headers,
      body: JSON.stringify(body)
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new Error('Сеть недоступна или запрос заблокирован (CORS). Проверьте URL и что API разрешает запросы из браузера.');
  }

  if (!res.ok) {
    let msg = 'HTTP ' + res.status;
    try {
      const j = await res.json();
      const errObj = j.error || j;
      msg = (errObj && (errObj.message || errObj.error || errObj.code || errObj.type)) || msg;
      if (errObj && errObj.message) msg = errObj.message;
    } catch (_) {
      try { msg = (await res.text()).slice(0, 320) || msg; } catch (__) { /* пусто */ }
    }
    // Подсказки для типичных ошибок
    if (typeof msg === 'string') {
      if (msg.includes('thinking') || msg.includes('reasoning')) {
        msg += '\n💡 Проверьте настройки размышлений: попробуйте отключить их или уменьшить бюджет токенов.';
      }
      if (msg.includes('model') && msg.includes('not')) {
        msg += '\n💡 Убедитесь, что модель поддерживается вашим API-ключом и провайдером.';
      }
    }
    throw new Error(msg);
  }

  const ctype = res.headers.get('content-type') || '';
  if (!settingsObj.stream || ctype.includes('application/json')) {
    const j = await res.json();
    // Anthropic возвращает ответ в другом формате, если не использован OpenAI-compat прокси
    if (j.content && Array.isArray(j.content)) {
      // Нативный Anthropic format: { content: [{ type: 'thinking', thinking: '...' }, { type: 'text', text: '...' }] }
      const parts = j.content;
      let thinkingText = '';
      let mainText = '';
      for (const p of parts) {
        if (p.type === 'thinking' && p.thinking) {
          thinkingText += p.thinking;
        } else if (p.type === 'text' && p.text) {
          mainText += p.text;
        } else if (p.text) {
          mainText += p.text;
        }
      }
      if (thinkingText && onThink) onThink(thinkingText, true);
      return mainText || '';
    }
    // Стандартный OpenAI формат
    return (j.choices && j.choices[0] && (
      (j.choices[0].message && (
        j.choices[0].message.content ||
        // reasoning модели могут вернуть reasoning_content отдельным полем
        ''
      )) || j.choices[0].text
    )) || '';
  }

  // --- разбор потокового SSE-ответа ---
  const reader = res.body.getReader();
  const dec = new TextDecoder('utf-8');
  let buf = '';
  let full = '';
  let thinkingFull = '';
  let thinkingActive = false;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl;
    while ((nl = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line.startsWith('data:')) continue;
      const data = line.slice(5).trim();
      if (data === '[DONE]') continue;
      let j;
      try { j = JSON.parse(data); } catch (_) { continue; }

      const ch0 = j.choices && j.choices[0];
      if (!ch0) continue;

      const delta = ch0.delta || ch0.message || {};

      // --- thinking блоки (Anthropic, OpenAI o-серии с reasoning) ---
      // 1) Anthropic: delta.type === 'thinking' и delta.thinking
      if (delta.type === 'thinking' && typeof delta.thinking === 'string') {
        thinkingFull += delta.thinking;
        thinkingActive = true;
        if (onThink) onThink(thinkingFull, false);
        continue;
      }
      // 2) reasoning_content (OpenAI/совместимые reasoning)
      if (typeof delta.reasoning_content === 'string' && delta.reasoning_content) {
        thinkingFull += delta.reasoning_content;
        thinkingActive = true;
        if (onThink) onThink(thinkingFull, false);
        continue;
      }
      // 3) reasoning (массив объектов у некоторых провайдеров)
      if (Array.isArray(delta.reasoning)) {
        for (const r of delta.reasoning) {
          if (r && typeof r.content === 'string') {
            thinkingFull += r.content;
            thinkingActive = true;
            if (onThink) onThink(thinkingFull, false);
          }
        }
        continue;
      }

      // --- основной текстовый ответ ---
      // Anthropic: delta.type === 'text' и delta.text
      let chunk = '';
      if (delta.type === 'text' && typeof delta.text === 'string') {
        chunk = delta.text;
      } else if (typeof delta.content === 'string') {
        chunk = delta.content;
      } else if (typeof ch0.text === 'string') {
        chunk = ch0.text;
      } else if (Array.isArray(delta.content)) {
        // массив блоков у Anthropic
        for (const b of delta.content) {
          if (b && b.type === 'thinking' && b.thinking) {
            thinkingFull += b.thinking;
            thinkingActive = true;
            if (onThink) onThink(thinkingFull, false);
          } else if (b && b.text) {
            chunk += b.text;
          }
        }
      }

      if (chunk) {
        full += chunk;
        if (onDelta) onDelta(full, thinkingFull);
      }
    }
  }
  // Завершаем thinking
  if (thinkingFull && onThink) onThink(thinkingFull, true);
  return full;
}

/* ---------------- чат с ИИ ---------------- */

function renderChat() {
  const book = currentBook();
  if (!book) return;
  const log = $('#chatLog');
  const note = $('#memNote');
  if (!log) return;
  const s = state.settings;
  if (note) {
    const parts = ['память: ' + s.memory];
    if (s.readAllChapters) parts.push('читает всю книгу');
    if (s.reasoningEnabled) parts.push('🧠 размышления вкл.');
    note.textContent = parts.join(' · ');
  }
  const hist = getChat(book.id);
  const nearBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 90;
  if (!hist.length) {
    log.innerHTML =
      '<div class="chat-empty">' +
      '<div class="ce-mark">' + icon('sparkle', 28) + '</div>' +
      '<p>Обсудите с соавтором замысел книги, попросите идеи для сюжета или продолжение главы. Диалог запоминается.</p>' +
      (state.settings.apiKey
        ? ''
        : '<button class="btn btn-gold sm" data-act="open-settings">' + icon('sliders', 14) + ' Настроить API</button>') +
      '</div>';
    return;
  }
  log.innerHTML = hist.map((m, i) => msgHTML(m, i, i === hist.length - 1)).join('');
  if (nearBottom) log.scrollTop = log.scrollHeight;
}

function msgHTML(m, index, isLast) {
  const time = fmtTime(m.ts || Date.now());
  if (m.role === 'user') {
    return '<div class="msg user"><div class="m-col">' +
      '<div class="bubble">' + esc(m.content) + '</div>' +
      '<div class="m-time">' + time + '</div></div></div>';
  }
  const thinking = m.thinking || '';
  const thinkingId = 'th' + (m.ts || index);
  let thinkHTML = '';
  if (thinking) {
    thinkHTML =
      '<div class="thinking-block' + (m.pending ? '' : '') + '" id="' + thinkingId + '">' +
      (m.pending
        ? '<div class="th-text">' + esc(thinking) + '<span class="th-caret"></span></div>'
        : '<div class="th-text">' + esc(thinking) + '</div>') +
      (m.pending ? '' :
        '<button class="thinking-toggle" data-act="toggle-think" data-target="' + thinkingId + '">Развернуть</button>') +
      '</div>';
  } else if (m.pending && m.thinkingPending) {
    thinkHTML =
      '<div class="thinking-block" id="' + thinkingId + '">' +
      '<div class="th-text">' + esc(m.thinkingPending) + '<span class="th-caret"></span></div>' +
      '</div>';
  }
  return '<div class="msg ai">' +
    '<div class="ai-ava">' + icon('sparkle', 13) + '</div>' +
    '<div class="m-col">' +
    thinkHTML +
    '<div class="bubble' + (m.pending ? ' streaming' : '') + '" id="' + (isLast && m.pending ? 'streamBubble' : 'b' + m.ts) + '">' +
    formatAI(m.content || '') +
    (m.pending && !m.content ? '<span class="stream-caret"></span>' : '') +
    '</div>' +
    (m.pending ? '' :
      '<div class="m-acts">' +
      (thinking ? '<button class="ib sm" data-act="copy-think" data-i="' + index + '" title="Скопировать размышления">' + icon('brain', 12) + ' Мысли</button>' : '') +
      '<button class="ib sm" data-act="copy-msg" data-i="' + index + '" title="Скопировать ответ">' + icon('copy', 12) + ' Копировать</button>' +
      '<button class="ib sm" data-act="insert-msg" data-i="' + index + '" title="Добавить текст в конец текущей главы">' + icon('book', 12) + ' В главу</button>' +
      '</div>') +
    (m.error ? '<div class="m-err">⚠ ' + esc(m.error) + '</div>' : '') +
    '<div class="m-time">' + time + '</div></div></div>';
}

function scrollChatBottom(force) {
  const log = $('#chatLog');
  if (!log) return;
  const near = log.scrollHeight - log.scrollTop - log.clientHeight < 120;
  if (force || near) log.scrollTop = log.scrollHeight;
}

function updateStreamBubble(text, thinking) {
  const el = $('#streamBubble');
  if (el) {
    el.innerHTML = formatAI(text || '') + (text ? '' : '<span class="stream-caret"></span>');
  }
  // Обновляем или создаём thinking-блок
  let th = $('#activeThinking');
  if (thinking) {
    if (!th) {
      const streamMsg = $('.msg.ai:last-child .m-col');
      if (streamMsg) {
        const existing = streamMsg.querySelector('.bubble');
        if (existing) {
          const wrap = document.createElement('div');
          wrap.className = 'thinking-block';
          wrap.id = 'activeThinking';
          wrap.innerHTML = '<div class="th-text">' + esc(thinking) + '<span class="th-caret"></span></div>';
          streamMsg.insertBefore(wrap, existing);
          th = wrap;
        }
      }
    } else {
      const t = th.querySelector('.th-text');
      if (t) t.innerHTML = esc(thinking) + '<span class="th-caret"></span>';
    }
  }
  scrollChatBottom(false);
}

function setChatBusy(b) {
  const btn = $('#sendBtn');
  if (btn) {
    btn.innerHTML = b ? icon('stop', 16) : icon('send', 17);
    btn.classList.toggle('busy', b);
    btn.title = b ? 'Остановить генерацию' : 'Отправить';
  }
}

async function sendChat() {
  const book = currentBook();
  if (!book || ui.chatBusy) return;
  const input = $('#chatInput');
  const text = input ? input.value.trim() : '';
  if (!text) return;
  if (!state.settings.apiKey || !state.settings.apiUrl) {
    openSettings();
    toast('Сначала укажите URL и API-ключ в настройках', 'warn');
    return;
  }
  const hist = getChat(book.id);
  hist.push({ role: 'user', content: text, ts: Date.now() });
  trimHist(hist);
  saveState();
  if (input) { input.value = ''; autosize(input); }
  renderChat();
  scrollChatBottom(true);
  await runAI(book);
}

async function runAI(book) {
  const hist = getChat(book.id);
  ui.chatBusy = true;
  setChatBusy(true);
  const aiMsg = { role: 'assistant', content: '', thinking: '', ts: Date.now(), pending: true, thinkingPending: '' };
  hist.push(aiMsg);
  renderChat();
  scrollChatBottom(true);
  const ctl = new AbortController();
  ui.chatAbort = ctl;
  try {
    const full = await callAI(state.settings, buildMessages(book), {
      signal: ctl.signal,
      onDelta: (t, th) => {
        aiMsg.content = t;
        if (th) aiMsg.thinkingPending = th;
        updateStreamBubble(t, th);
      },
      onThink: (th, done) => {
        aiMsg.thinking = th;
        if (done) aiMsg.thinkingPending = '';
        updateStreamBubble(aiMsg.content, th);
      }
    });
    aiMsg.content = full || aiMsg.content || '(пустой ответ)';
    if (aiMsg.thinkingPending) aiMsg.thinking = aiMsg.thinkingPending;
    aiMsg.thinkingPending = '';
  } catch (err) {
    if (err.name === 'AbortError') {
      aiMsg.content = (aiMsg.content || '') + '\n\n⏹ Генерация остановлена.';
    } else {
      aiMsg.error = err.message;
      if (!aiMsg.content) aiMsg.content = 'Не удалось получить ответ.';
      toast('Ошибка ИИ: ' + String(err.message).split('\n')[0], 'err');
    }
  }
  aiMsg.pending = false;
  ui.chatBusy = false;
  ui.chatAbort = null;
  setChatBusy(false);
  trimHist(hist);
  saveState();
  renderChat();
  scrollChatBottom(true);
}

function stopChat() {
  if (ui.chatAbort) ui.chatAbort.abort();
}

async function clearChat() {
  const book = currentBook();
  if (!book) return;
  const ok = await confirmDialog(
    'Очистить диалог?',
    'Вся переписка с ИИ по этой книге будет удалена. Текст глав не пострадает.',
    'Очистить'
  );
  if (!ok) return;
  state.chats[book.id] = [];
  saveState();
  renderChat();
  toast('Диалог очищен', 'ok');
}

function insertMsgToChapter(index) {
  const book = currentBook();
  if (!book) return;
  const hist = getChat(book.id);
  const m = hist[index];
  if (!m) return;
  const ch = currentChapter(book);
  if (!ch) { toast('Сначала добавьте главу', 'warn'); return; }
  ch.content = (ch.content.trim() ? ch.content.replace(/\s+$/, '') + '\n\n' : '') + m.content.trim();
  ch.updatedAt = Date.now();
  book.updatedAt = Date.now();
  saveState();
  reloadEditor();
  renderChapters();
  updateWsSub();
  toast('Текст вставлен в главу «' + (ch.title || 'без названия') + '»', 'ok');
}

function copyMsg(index) {
  const book = currentBook();
  if (!book) return;
  const m = getChat(book.id)[index];
  if (!m) return;
  const done = () => toast('Скопировано в буфер обмена', 'ok');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(m.content).then(done).catch(() => fallbackCopy(m.content, done));
  } else fallbackCopy(m.content, done);
}

function copyThink(index) {
  const book = currentBook();
  if (!book) return;
  const m = getChat(book.id)[index];
  if (!m || !m.thinking) return;
  const done = () => toast('Размышления скопированы', 'ok');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(m.thinking).then(done).catch(() => fallbackCopy(m.thinking, done));
  } else fallbackCopy(m.thinking, done);
}

function fallbackCopy(text, done) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); done(); } catch (_) { toast('Не удалось скопировать', 'err'); }
  ta.remove();
}

/* ---------------- ИИ-продолжение прямо в главу ---------------- */

function setContinueBusy(b) {
  const btn = $('#continueBtn');
  if (!btn) return;
  btn.innerHTML = b ? icon('stop', 14) + ' Остановить' : icon('sparkle', 15) + ' Продолжить ИИ';
  btn.classList.toggle('busy', b);
}

async function aiContinue() {
  const book = currentBook();
  const ch = currentChapter(book);
  if (!book || !ch) { toast('Сначала добавьте главу', 'warn'); return; }
  if (ui.aiBusy) { if (ui.aiAbort) ui.aiAbort.abort(); return; }
  if (!state.settings.apiKey || !state.settings.apiUrl) {
    openSettings();
    toast('Сначала укажите URL и API-ключ в настройках', 'warn');
    return;
  }

  ui.aiBusy = true;
  setContinueBusy(true);
  const ta = $('#chapBody');
  const base = ch.content.replace(/\s+$/, '');
  const tail = base.slice(-2600);
  const prompt = base
    ? 'Продолжи художественный текст ровно с того места, где он обрывается. Сохраняй стиль, тон, время и лицо повествования. Никаких комментариев и заголовков — только сам текст продолжения.\n\nТекст:\n"""\n' + tail + '\n"""'
    : 'Начни главу «' + (ch.title || 'Глава 1') + '» книги «' + book.title + '». Напиши яркое художественное начало: 3–5 абзацев, без комментариев и пояснений.';
  const msgs = [
    { role: 'system', content: state.settings.systemPrompt || PRESETS[0].text },
    { role: 'system', content: buildContext(book, false) },
    { role: 'user', content: prompt }
  ];
  const ctl = new AbortController();
  ui.aiAbort = ctl;
  let acc = '';
  try {
    await callAI(state.settings, msgs, {
      signal: ctl.signal,
      onDelta: (t) => {
        acc = t;
        if (ta) {
          ta.value = (base ? base + '\n\n' : '') + t;
          updatePaperCounts();
        }
      },
      onThink: () => { /* для продолжения главы thinking не показываем */ }
    });
    ch.content = (base ? base + '\n\n' : '') + acc;
    toast('Продолжение дописано в главу', 'ok');
  } catch (err) {
    if (err.name === 'AbortError') {
      if (acc) ch.content = (base ? base + '\n\n' : '') + acc;
      toast('Генерация остановлена' + (acc ? ', написанное сохранено' : ''), 'warn');
    } else {
      toast('Ошибка ИИ: ' + String(err.message).split('\n')[0], 'err');
    }
  }
  ch.updatedAt = Date.now();
  book.updatedAt = Date.now();
  ui.aiBusy = false;
  ui.aiAbort = null;
  setContinueBusy(false);
  saveState();
  reloadEditor();
  renderChapters();
  updateWsSub();
}

/* ---------------- экспорт и резервные копии ---------------- */

function exportBook() {
  const book = currentBook();
  if (!book) return;
  let out = book.title + '\n' + (book.author ? 'Автор: ' + book.author + '\n' : '') + '='.repeat(42) + '\n\n';
  book.chapters.forEach((c, i) => {
    out += 'Глава ' + (i + 1) + '. ' + (c.title || 'без названия') + '\n' + '-'.repeat(32) + '\n\n' +
      (c.content.trim() || '(пусто)') + '\n\n\n';
  });
  if (window.ScriptoriumBackup) {
    window.ScriptoriumBackup.shareBook(book).then(() => toast('Экспорт подготовлен', 'ok')).catch(() => {
      dl(new Blob([out], { type: 'text/plain;charset=utf-8' }), sanitizeName(book.title) + '.txt');
      toast('Файл сохранён', 'ok');
    });
  } else {
    dl(new Blob([out], { type: 'text/plain;charset=utf-8' }), sanitizeName(book.title) + '.txt');
    toast('Книга скачана в формате TXT', 'ok');
  }
}

function exportBackup() {
  if (window.ScriptoriumBackup) {
    window.ScriptoriumBackup.shareBackup().then(() => toast('Резервная копия подготовлена', 'ok')).catch(() => {
      const payload = Object.assign({}, state, { worldbuilding: window.ScriptoriumWorldbuilding ? window.ScriptoriumWorldbuilding.exportData() : {} });
      dl(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), 'skriptorium-backup-' + new Date().toISOString().slice(0, 10) + '.json');
    });
  } else {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    dl(blob, 'skriptorium-backup-' + new Date().toISOString().slice(0, 10) + '.json');
  }
}

function importBackup(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const j = JSON.parse(r.result);
      if (!Array.isArray(j.books)) throw new Error('bad');
      const st = defaultState();
      st.books = j.books;
      st.chats = (j.chats && typeof j.chats === 'object') ? j.chats : {};
      st.settings = Object.assign(defaultSettings(), j.settings || {});
      state = st;
      if (window.ScriptoriumBackup) window.ScriptoriumBackup.importSnapshot(j);
      ui.view = 'library';
      saveState();
      render();
      toast('Данные импортированы: ' + state.books.length + ' ' + plural(state.books.length, ['книга', 'книги', 'книг']), 'ok');
    } catch (_) {
      toast('Файл не подходит: это не резервная копия Скриптория', 'err');
    }
  };
  r.readAsText(file);
}

/* ---------------- проверка соединения ---------------- */

async function testApi() {
  const btn = $('#testApiBtn');
  const vals = readSettingsForm();
  if (btn) { btn.disabled = true; btn.innerHTML = icon('sparkle', 14) + ' Проверяем…'; }
  try {
    const testSet = Object.assign({}, vals, { stream: false, maxTokens: 32 });
    await callAI(testSet, [{ role: 'user', content: 'Скажи одно слово: ок' }], {});
    toast('Соединение установлено — модель отвечает ✓', 'ok');
  } catch (e) {
    toast('Не удалось подключиться: ' + String(e.message).split('\n')[0], 'err');
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = icon('sparkle', 14) + ' Проверить соединение'; }
  }
}

/* ---------------- события: клики (делегирование) ---------------- */

document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]');
  if (!t) return;
  const act = t.dataset.act;
  const id = t.dataset.id;

  if (act === 'select-chapter' && e.target.closest('input, textarea, button')) return;

  switch (act) {
    case 'create-book':
      openBookModal(null);
      break;

    case 'edit-book': {
      const b = state.books.find(x => x.id === id);
      if (b) openBookModal(b);
      break;
    }

    case 'delete-book': {
      const b = state.books.find(x => x.id === id);
      if (!b) break;
      confirmDialog(
        'Удалить книгу?',
        'Книга «' + b.title + '», все её главы и переписка с ИИ будут удалены безвозвратно.',
        'Удалить книгу'
      ).then(ok => {
        if (!ok) return;
        state.books = state.books.filter(x => x.id !== id);
        delete state.chats[id];
        if (ui.bookId === id) { ui.view = 'library'; ui.bookId = null; }
        saveState();
        render();
        toast('Книга удалена', 'ok');
      });
      break;
    }

    case 'open-book': {
      const b = state.books.find(x => x.id === id);
      if (!b) break;
      ui.view = 'book';
      ui.bookId = b.id;
      ui.chapterId = b.chapters.length ? b.chapters[0].id : null;
      ui.renaming = null;
      render();
      break;
    }

    case 'back':
      saveState();
      clearTimeout(saveTimer);
      ui.view = 'library';
      render();
      break;

    case 'add-chapter':
      addChapter();
      break;

    case 'select-chapter': {
      if (ui.aiBusy) { toast('Дождитесь окончания ИИ-продолжения или остановите его', 'warn'); break; }
      if (ui.chapterId !== id) {
        clearTimeout(saveTimer);
        saveState();
      }
      ui.chapterId = id;
      ui.renaming = null;
      saveState();
      renderChapters();
      reloadEditor();
      break;
    }

    case 'chap-up':
      moveChapter(id, -1);
      break;

    case 'chap-down':
      moveChapter(id, 1);
      break;

    case 'chap-rename':
      ui.renaming = id;
      renderChapters();
      break;

    case 'chap-del':
      deleteChapter(id);
      break;

    case 'toggle-chat': {
      ui.chatOpen = !ui.chatOpen;
      const panel = $('#chatPanel');
      const btn = $('#chatToggleBtn');
      if (panel) panel.classList.toggle('closed', !ui.chatOpen);
      if (btn) btn.classList.toggle('active', ui.chatOpen);
      break;
    }

    case 'open-settings':
      openSettings();
      break;

    case 'save-settings': {
      const vals = readSettingsForm();
      if (!vals.apiUrl) toast('Укажите базовый URL API', 'warn');
      state.settings = Object.assign(state.settings, vals);
      saveState();
      closeModal();
      renderChat();
      toast('Настройки ИИ сохранены', 'ok');
      break;
    }

    case 'test-api':
      testApi();
      break;

    case 'toggle-key': {
      const inp = $('#setKey');
      const eye = $('#keyEye');
      if (!inp) break;
      inp.type = inp.type === 'password' ? 'text' : 'password';
      if (eye) eye.innerHTML = icon(inp.type === 'password' ? 'eye' : 'eyeoff', 15);
      break;
    }

    case 'pick-effort': {
      const v = t.dataset.v;
      $$('.radio-pill[data-act="pick-effort"]').forEach(p => p.classList.remove('sel'));
      t.classList.add('sel');
      const inp = t.querySelector('input');
      if (inp) inp.checked = true;
      break;
    }

    case 'pick-style': {
      const v = t.dataset.v;
      $$('.radio-pill[data-act="pick-style"]').forEach(p => p.classList.remove('sel'));
      t.classList.add('sel');
      const inp = t.querySelector('input');
      if (inp) inp.checked = true;
      break;
    }

    case 'export-book':
      exportBook();
      break;

    case 'backup':
    case 'share-backup':
      exportBackup();
      break;

    case 'choose-backup-folder':
      if ($('#setBackupEnabled')) { state.settings.backupEnabled = $('#setBackupEnabled').checked; saveState(); }
      if (window.ScriptoriumBackup) window.ScriptoriumBackup.chooseFolder();
      break;

    case 'backup-now':
      if ($('#setBackupEnabled')) { state.settings.backupEnabled = $('#setBackupEnabled').checked; saveState(); }
      if (window.ScriptoriumBackup) window.ScriptoriumBackup.writeNow().then(ok => toast(ok ? 'Резервная копия обновлена' : 'Не удалось записать копию. Включите автокопирование и проверьте папку.', ok ? 'ok' : 'err'));
      break;

    case 'worldbuilding':
      if (window.ScriptoriumWorldbuilding) window.ScriptoriumWorldbuilding.open(id || ui.bookId);
      break;

    case 'import-file': {
      const f = $('#importFile');
      if (f) f.click();
      break;
    }

    case 'save-book': {
      const titleEl = $('#bkTitle');
      const authorEl = $('#bkAuthor');
      const title = (titleEl && titleEl.value.trim()) || 'Без названия';
      const author = authorEl ? authorEl.value.trim() : '';
      if (id) {
        const b = state.books.find(x => x.id === id);
        if (b) {
          b.title = title; b.author = author; b.cover = modalCover; b.palette = modalPalette;
          b.updatedAt = Date.now();
          saveState();
          closeModal();
          if (ui.view === 'book' && ui.bookId === id) renderWorkspace();
          else render();
          toast('Свойства книги сохранены', 'ok');
        }
      } else {
        const ch = newChapter('Глава 1');
        const b = {
          id: uid(), title: title, author: author,
          cover: modalCover, palette: modalPalette,
          createdAt: Date.now(), updatedAt: Date.now(),
          chapters: [ch]
        };
        state.books.unshift(b);
        saveState();
        closeModal();
        ui.view = 'book';
        ui.bookId = b.id;
        ui.chapterId = ch.id;
        render();
        toast('Книга «' + title + '» создана', 'ok');
      }
      break;
    }

    case 'palette':
      modalPalette = parseInt(t.dataset.i, 10) || 0;
      refreshCoverEditor();
      break;

    case 'cover-upload': {
      const f = $('#coverFile');
      if (f) f.click();
      break;
    }

    case 'cover-remove':
      modalCover = null;
      refreshCoverEditor();
      break;

    case 'send':
      if (ui.chatBusy) stopChat();
      else sendChat();
      break;

    case 'clear-chat':
      clearChat();
      break;

    case 'quick': {
      const q = QUICK[parseInt(t.dataset.i, 10)];
      const inp = $('#chatInput');
      if (q && inp) {
        inp.value = q.prompt;
        autosize(inp);
        inp.focus();
      }
      break;
    }

    case 'copy-msg':
      copyMsg(parseInt(t.dataset.i, 10));
      break;

    case 'copy-think':
      copyThink(parseInt(t.dataset.i, 10));
      break;

    case 'insert-msg':
      insertMsgToChapter(parseInt(t.dataset.i, 10));
      break;

    case 'toggle-think': {
      const target = t.dataset.target;
      const el = document.getElementById(target);
      if (el) {
        el.classList.toggle('expanded');
        t.textContent = el.classList.contains('expanded') ? 'Свернуть' : 'Развернуть';
      }
      break;
    }

    case 'ai-continue':
      aiContinue();
      break;

    case 'confirm-yes':
      if (window.__confirm) window.__confirm(true);
      window.__confirm = null;
      closeModal();
      break;

    case 'confirm-no':
      if (window.__confirm) window.__confirm(false);
      window.__confirm = null;
      closeModal();
      break;

    case 'close-modal':
      closeModal();
      break;
  }
});

/* клик по подложке модалки */
$('#modalWrap').addEventListener('click', e => {
  if (e.target === $('#modalWrap')) closeModal();
});

/* ---------------- события: ввод ---------------- */

function autosize(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 180) + 'px';
}

document.addEventListener('input', e => {
  const t = e.target;
  if (!t || !t.id) return;

  if (t.id === 'chapBody') {
    const ch = currentChapter();
    if (ch) {
      ch.content = t.value;
      ch.updatedAt = Date.now();
      const book = currentBook();
      if (book) book.updatedAt = Date.now();
      updatePaperCounts();
      const sub = document.querySelector('.chap.active .chap-sub');
      if (sub) {
        const w = countWords(t.value);
        sub.textContent = w + ' ' + plural(w, ['слово', 'слова', 'слов']);
      }
      scheduleSave();
    }
  } else if (t.id === 'chapTitle') {
    const ch = currentChapter();
    if (ch) {
      ch.title = t.value;
      ch.updatedAt = Date.now();
      scheduleSave();
      const titleEl = document.querySelector('.chap.active .chap-title');
      if (titleEl) titleEl.textContent = t.value || 'Без названия';
    }
  } else if (t.id === 'wsTitle') {
    const book = currentBook();
    if (book) {
      book.title = t.value;
      book.updatedAt = Date.now();
      scheduleSave();
    }
  } else if (t.id === 'chatInput') {
    autosize(t);
  } else if (t.id === 'setTemp') {
    const v = $('#tempVal');
    if (v) v.textContent = t.value;
  } else if (t.id === 'setMemory') {
    const v = $('#memVal');
    if (v) v.textContent = t.value;
  } else if (t.id === 'setBudget') {
    const v = $('#budgetVal');
    if (v) v.textContent = t.value;
  } else if (t.id === 'bkTitle' || t.id === 'bkAuthor') {
    if (!modalCover) refreshCoverEditor();
  }
});

document.addEventListener('change', e => {
  const t = e.target;
  if (!t || !t.id) return;

  if (t.id === 'coverFile') {
    const file = t.files && t.files[0];
    if (!file) return;
    fileToCover(file).then(dataUrl => {
      modalCover = dataUrl;
      refreshCoverEditor();
      toast('Обложка загружена', 'ok');
    }).catch(() => toast('Не удалось обработать изображение', 'err'));
    t.value = '';
  } else if (t.id === 'setPreset') {
    const i = parseInt(t.value, 10);
    const sys = $('#setSys');
    if (!isNaN(i) && PRESETS[i] && sys) sys.value = PRESETS[i].text;
  } else if (t.id === 'importFile') {
    const file = t.files && t.files[0];
    if (file) importBackup(file);
    t.value = '';
  }
});

document.addEventListener('focusout', e => {
  if (e.target && e.target.classList && e.target.classList.contains('chap-rename')) {
    commitRename(e.target);
  }
});

/* ---------------- события: клавиатура ---------------- */

document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target && e.target.id === 'chatInput' && !e.shiftKey) {
    e.preventDefault();
    if (ui.chatBusy) stopChat();
    else sendChat();
    return;
  }
  if (e.key === 'Enter' && e.target && e.target.classList && e.target.classList.contains('chap-rename')) {
    e.preventDefault();
    e.target.blur();
    return;
  }
  if (e.key === 'Escape') {
    if ($('#modalWrap').classList.contains('open')) closeModal();
    return;
  }
  if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'ы')) {
    e.preventDefault();
    clearTimeout(saveTimer);
    saveState();
    updateSaveInd(true);
    updateWsSub();
    toast('Сохранено', 'ok');
  }
});

/* автосохранение при закрытии вкладки */
window.addEventListener('beforeunload', () => saveState());

/* ---------------- запуск ---------------- */

window.ScriptoriumApp = { get bookId(){ return ui.bookId; }, get bookTitle(){ const b=currentBook(); return b?b.title:''; }, get state(){ return state; } };
render();
