// Shared state, storage, routing helpers and small utilities.

export const LANGS = ['Português', 'Umbundu', 'Adicionais (PT/Umbundu)', 'Cokwe', 'Fiote', 'Kikongo', 'Kimbundu', 'Kwanyama', 'Ngangela'];

export const LANG_CODE = {
  'Português': 'pt',
  'Umbundu': 'umb',
  'Adicionais (PT/Umbundu)': 'adicionais',
  'Cokwe': 'cokwe',
  'Fiote': 'fiote',
  'Kikongo': 'kikongo',
  'Kimbundu': 'kimbundu',
  'Kwanyama': 'kwanyama',
  'Ngangela': 'ngangela',
};
export const CODE_LANG = Object.fromEntries(Object.entries(LANG_CODE).map(([k, v]) => [v, k]));

const HOME_LANGS = ['Português', 'Umbundu', 'Adicionais (PT/Umbundu)'];

export function homeLangOrder() {
  const rest = LANGS.filter((l) => !HOME_LANGS.includes(l)).sort((a, b) => a.localeCompare(b, 'pt'));
  return [...HOME_LANGS, ...rest];
}

export const THEMES = [
  { id: 'areia', name: 'Areia', bg: '#faf8f5', card: '#f0ebe3', fg: '#4a3f31', accent: '#8b7355' },
  { id: 'sepia', name: 'Sépia', bg: '#f4ead8', card: '#eadbc0', fg: '#43331f', accent: '#9c6b3f' },
  { id: 'salvia', name: 'Sálvia', bg: '#f2f5f0', card: '#e3ebde', fg: '#2f3d2c', accent: '#5e7d59' },
  { id: 'noite', name: 'Noite', bg: '#15120f', card: '#211e1b', fg: '#f0ebe3', accent: '#c9a84c' },
];

export const S = {
  hymns: [],
  byLang: new Map(),
  byKey: new Map(),
  langCounts: new Map(),
  lit: [],
  litById: new Map(),
  themes: [],
  themeBySlug: new Map(),
  hymnsReady: null,
  litReady: null,
  favs: new Set(),
  home: { q: '', lang: 'Português', favOnly: false, shown: 60 },
  lastHymn: null,
  navCount: 0,
};

// ---------- storage ----------
function read(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v;
  } catch (e) {
    return fallback;
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (e) {
    /* storage cheio ou bloqueado */
  }
}

export function loadPrefs() {
  try {
    const favs = JSON.parse(read('hymn-favorites', '[]'));
    if (Array.isArray(favs)) S.favs = new Set(favs.filter((x) => typeof x === 'string'));
  } catch (e) {
    S.favs = new Set();
  }
  const lang = read('hymn-lang', 'Português');
  S.home.lang = lang === 'Todos' || LANGS.includes(lang) ? lang : 'Português';
  try {
    const last = JSON.parse(read('hinario-last', 'null'));
    if (last && last.lang && last.num) S.lastHymn = last;
  } catch (e) {
    S.lastHymn = null;
  }
}

export function favKey(lang, num) {
  return `${lang}::${num}`;
}
export function isFav(lang, num) {
  return S.favs.has(favKey(lang, num));
}
export function toggleFav(lang, num) {
  const k = favKey(lang, num);
  if (S.favs.has(k)) S.favs.delete(k);
  else S.favs.add(k);
  write('hymn-favorites', JSON.stringify([...S.favs]));
  document.dispatchEvent(new CustomEvent('favoriteschange'));
  return S.favs.has(k);
}
export function setHomeLang(lang) {
  S.home.lang = lang;
  write('hymn-lang', lang);
}
export function setLastHymn(lang, num) {
  S.lastHymn = { lang, num };
  write('hinario-last', JSON.stringify(S.lastHymn));
}

// ---------- theme ----------
export function getTheme() {
  let t = read('theme', 'areia');
  if (t === 'light') t = 'areia';
  if (t === 'dark') t = 'noite';
  return THEMES.some((x) => x.id === t) ? t : 'areia';
}
export function setTheme(id) {
  if (!THEMES.some((x) => x.id === id)) return;
  write('theme', id);
  applyTheme(id);
}
export function applyTheme(id = getTheme()) {
  document.documentElement.dataset.theme = id;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', id === 'noite' ? '#1a1512' : '#5a1a25');
  document.dispatchEvent(new CustomEvent('themechange', { detail: id }));
}

// ---------- hymn font size ----------
export function getFontSize() {
  const n = parseInt(read('hymn-size', '28'), 10);
  return Number.isFinite(n) ? Math.min(76, Math.max(16, n)) : 28;
}
export function setFontSize(n) {
  const v = Math.min(76, Math.max(16, Math.round(n / 2) * 2));
  write('hymn-size', String(v));
  return v;
}

// ---------- text helpers ----------
export function norm(s) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}
export function slugify(s) {
  return norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
const SMALL_WORDS = new Set(['a', 'o', 'e', 'de', 'da', 'do', 'das', 'dos', 'ao', 'aos', 'à', 'às', 'em', 'no', 'na', 'nos', 'nas', 'para', 'por', 'com', 'the', 'ou']);
export function themeName(category) {
  return category
    .toLowerCase()
    .split(/\s+/)
    .map((w, i) => (i > 0 && SMALL_WORDS.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}
export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// accent-insensitive matching that keeps a map back to the original string
export function normMap(s) {
  let out = '';
  const map = [];
  for (let i = 0; i < s.length; i++) {
    const n = norm(s[i]);
    for (let j = 0; j < n.length; j++) {
      out += n[j];
      map.push(i);
    }
  }
  return { out, map };
}

export function highlight(text, qNorm) {
  if (!qNorm) return esc(text);
  const { out, map } = normMap(text);
  if (!out.includes(qNorm)) return esc(text);
  let html = '';
  let pos = 0;
  let idx = out.indexOf(qNorm, pos);
  while (idx !== -1) {
    const a = map[idx];
    const b = map[idx + qNorm.length - 1] + 1;
    html += esc(text.slice(pos, a)) + '<mark>' + esc(text.slice(a, b)) + '</mark>';
    pos = b;
    idx = out.indexOf(qNorm, idx + qNorm.length);
  }
  html += esc(text.slice(pos));
  return html;
}

export function snippet(body, qNorm, radius = 46) {
  const flat = body.replace(/\s+/g, ' ').trim();
  if (!qNorm) return esc(flat.length > radius * 2 + 10 ? flat.slice(0, radius * 2) + '…' : flat);
  const { out, map } = normMap(flat);
  const at = out.indexOf(qNorm);
  if (at === -1) return esc(flat.slice(0, radius * 2) + (flat.length > radius * 2 ? '…' : ''));
  const startOrig = map[at];
  const endOrig = map[Math.min(out.length - 1, at + qNorm.length - 1)] + 1;
  let a = Math.max(0, startOrig - radius);
  let b = Math.min(flat.length, endOrig + radius);
  if (a > 0) {
    const sp = flat.indexOf(' ', a);
    if (sp !== -1 && sp < startOrig) a = sp + 1;
  }
  if (b < flat.length) {
    const sp = flat.lastIndexOf(' ', b);
    if (sp > endOrig) b = sp;
  }
  return (a > 0 ? '…' : '') + highlight(flat.slice(a, b), qNorm) + (b < flat.length ? '…' : '');
}

// ---------- stanza parser (same rules the reference site uses) ----------
export function parseStanzas(body) {
  const blocks = [];
  let cur = null;
  for (const raw of body.split('\n')) {
    const line = raw.trim();
    if (!line) {
      cur = null;
      continue;
    }
    const mc = line.match(/^coro\s*:?\s*(.*)$/i);
    if (mc) {
      cur = { kind: 'chorus', number: null, lines: mc[1] ? [mc[1]] : [] };
      blocks.push(cur);
      continue;
    }
    const mv = line.match(/^(\d+)\.\s*(.*)$/);
    if (mv) {
      cur = { kind: 'verse', number: mv[1], lines: mv[2] ? [mv[2]] : [] };
      blocks.push(cur);
      continue;
    }
    if (!cur) {
      cur = { kind: 'verse', number: null, lines: [] };
      blocks.push(cur);
    }
    cur.lines.push(line);
  }
  return blocks.filter((b) => b.lines.length);
}

// ---------- links ----------
export function hymnHash(lang, num) {
  return `#/hino/${LANG_CODE[lang] || encodeURIComponent(lang)}/${encodeURIComponent(num)}`;
}
export function shareHash(lang, num) {
  return `#/partilhar/${LANG_CODE[lang] || encodeURIComponent(lang)}/${encodeURIComponent(num)}`;
}
export function temaHash(slug) {
  return `#/temas/${encodeURIComponent(slug)}`;
}
export function go(hash) {
  if (location.hash === hash) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = hash;
}
export function backHref() {
  return S.navCount > 0 ? null : '#/';
}

// ---------- toast ----------
let toastTimer = null;
export function toast(msg, opts = {}) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.innerHTML = '';
  const span = document.createElement('span');
  span.textContent = msg;
  el.appendChild(span);
  if (opts.action) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast-btn';
    btn.textContent = opts.action.label;
    btn.addEventListener('click', () => {
      el.classList.remove('show');
      opts.action.onClick();
    });
    el.appendChild(btn);
  }
  if (opts.close !== false) {
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'toast-x';
    x.setAttribute('aria-label', 'Fechar aviso');
    x.innerHTML = ICON.close;
    x.addEventListener('click', () => el.classList.remove('show'));
    el.appendChild(x);
  }
  el.classList.add('show');
  clearTimeout(toastTimer);
  if (!opts.action) toastTimer = setTimeout(() => el.classList.remove('show'), opts.ms || 2600);
}

// ---------- data loading ----------
export function langList(lang) {
  return S.byLang.get(lang) || [];
}

export function loadHymns() {
  if (S.hymnsReady) return S.hymnsReady;
  S.hymnsReady = fetch('data/hinos.json')
    .then((r) => {
      if (!r.ok) throw new Error('Falha ao carregar os hinos');
      return r.json();
    })
    .then((list) => {
      S.hymns = list;
      S.byLang = new Map();
      S.langCounts = new Map();
      S.byKey = new Map();
      for (const h of list) {
        if (!S.byLang.has(h.language)) S.byLang.set(h.language, []);
        S.byLang.get(h.language).push(h);
        S.byKey.set(favKey(h.language, h.number), h);
      }
      for (const [lang, arr] of S.byLang) S.langCounts.set(lang, arr.length);
      // themes derived from categories
      const map = new Map();
      for (const h of list) {
        const slug = slugify(h.category);
        if (!map.has(slug)) map.set(slug, { slug, category: h.category, name: themeName(h.category), hymns: [] });
        map.get(slug).hymns.push(h);
      }
      S.themes = [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt', { sensitivity: 'base' }));
      S.themeBySlug = map;
      return list;
    })
    .catch((err) => {
      S.hymnsReady = null;
      throw err;
    });
  return S.hymnsReady;
}

export function loadLiturgia() {
  if (S.litReady) return S.litReady;
  S.litReady = fetch('data/liturgia.json')
    .then((r) => {
      if (!r.ok) throw new Error('Falha ao carregar a liturgia');
      return r.json();
    })
    .then((list) => {
      S.lit = list;
      S.litById = new Map(list.map((x) => [x.id, x]));
      return list;
    })
    .catch((err) => {
      S.litReady = null;
      throw err;
    });
  return S.litReady;
}

export function findHymn(lang, num) {
  return S.byKey.get(favKey(lang, String(num))) || null;
}

export function neighbour(lang, num, delta) {
  const arr = langList(lang);
  const i = arr.findIndex((h) => h.number === String(num));
  if (i === -1) return null;
  return arr[i + delta] || null;
}

// ---------- icons ----------
const svg = (inner, extra = '') =>
  `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${inner}</svg>`;
export const ICON = {
  search: svg('<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.2-4.2"/>'),
  back: svg('<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>'),
  home: svg('<path d="M3.5 10.8 12 3.6l8.5 7.2"/><path d="M5.8 9.6v10.8h12.4V9.6"/><path d="M10 20.4v-5.6h4v5.6"/>'),
  right: svg('<path d="m9 6 6 6-6 6"/>'),
  left: svg('<path d="m15 6-6 6 6 6"/>'),
  star: svg('<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z"/>'),
  starFill: `<svg class="ico" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z"/></svg>`,
  share: svg('<path d="M12 15V4"/><path d="m8 8 4-4 4 4"/><path d="M5 13v6a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6"/>'),
  copy: svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>'),
  palette: svg('<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.9 1.8-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11.5" r="1" fill="currentColor" stroke="none"/><circle cx="10.5" cy="7.5" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="8" r="1" fill="currentColor" stroke="none"/>'),
  focus: svg('<path d="M4 9V4h5"/><path d="M20 9V4h-5"/><path d="M4 15v5h5"/><path d="M20 15v5h-5"/>'),
  unfocus: svg('<path d="M9 4v5H4"/><path d="M15 4v5h5"/><path d="M9 20v-5H4"/><path d="M15 20v-5h5"/>'),
  close: svg('<path d="M6 6l12 12"/><path d="M18 6 6 18"/>'),
  plus: svg('<path d="M12 5v14"/><path d="M5 12h14"/>'),
  minus: svg('<path d="M5 12h14"/>'),
  down: svg('<path d="M12 4v11"/><path d="m8 11 4 4 4-4"/><path d="M5 20h14"/>'),
  keypad: svg('<circle cx="8" cy="6" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="6" r="1.1" fill="currentColor" stroke="none"/><circle cx="16" cy="6" r="1.1" fill="currentColor" stroke="none"/><circle cx="8" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="16" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="18" r="1.1" fill="currentColor" stroke="none"/>'),
  up: svg('<path d="M12 19V6"/><path d="m6 12 6-6 6 6"/>'),
  music: svg('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'),
  tag: svg('<path d="M20.6 13.4 12 22l-9-9V4h9l8.6 8.6a1.4 1.4 0 0 1 0 1.9z"/><circle cx="7.5" cy="8.5" r="1.4" fill="currentColor" stroke="none"/>'),
  book: svg('<path d="M12 6.5C10.3 5.1 8 4.5 4 4.5v13c4 0 6.3.6 8 2 1.7-1.4 4-2 8-2v-13c-4 0-6.3.6-8 2z"/><path d="M12 6.5v13"/>'),
  shuffle: svg('<path d="M16 4h4v4"/><path d="M4 20 20 4"/><path d="M20 16v4h-4"/><path d="m15 15 5 5"/><path d="m4 4 5 5"/>'),
  clock: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  check: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  trash: svg('<path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l1 12.5h9l1-12.5"/>'),
  info: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><circle cx="12" cy="7.8" r="1" fill="currentColor" stroke="none"/>'),
  heart: svg('<path d="M12 20s-7-4.4-7-9.5A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 2.5C19 15.6 12 20 12 20z"/>'),
};
