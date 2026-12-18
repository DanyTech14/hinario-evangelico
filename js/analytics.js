// Anonymous usage tracking: no cookies, no personal data, queued while offline.

const API = '/api/track';
const VID_KEY = 'hinario-vid';
const QUEUE_KEY = 'hinario-track-q';
const MAX_QUEUE = 40;
const LOCAL = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

const REFERRER = (() => {
  try {
    if (!document.referrer) return '';
    const host = new URL(document.referrer).hostname;
    return host && host !== location.hostname ? host.slice(0, 100) : '';
  } catch (e) {
    return '';
  }
})();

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
function uuid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 3) | 8).toString(16);
  });
}

let vid = read(VID_KEY, '');
if (!vid) {
  vid = uuid();
  write(VID_KEY, vid);
}

let queue = (() => {
  try {
    const a = JSON.parse(read(QUEUE_KEY, '[]'));
    return Array.isArray(a) ? a : [];
  } catch (e) {
    return [];
  }
})();

let timer = null;
let sending = false;

function persist() {
  if (queue.length > MAX_QUEUE) queue = queue.slice(-MAX_QUEUE);
  write(QUEUE_KEY, JSON.stringify(queue));
}

function schedule(ms) {
  clearTimeout(timer);
  timer = setTimeout(flush, ms);
}

async function flush() {
  if (LOCAL || sending || !queue.length) return;
  if (navigator.onLine === false) return;
  sending = true;
  const batch = queue.slice(-20);
  let ok = false;
  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vid, events: batch }),
      keepalive: true,
    });
    ok = res.ok;
  } catch (e) {
    ok = false;
  }
  sending = false;
  if (ok) {
    const ids = new Set(batch.map((e) => e.eid));
    queue = queue.filter((e) => !ids.has(e.eid));
    persist();
  }
  if (queue.length) schedule(ok ? 800 : 15000);
}

const TZ = (() => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch (e) {
    return '';
  }
})();

function push(ev) {
  if (LOCAL) return;
  queue.push({ eid: uuid(), ts: Date.now(), referrer: REFERRER, tz: TZ, ...ev });
  persist();
  schedule(800);
}

export function trackView(info) {
  push({
    event: 'view',
    route: info.route,
    ref: info.ref != null ? String(info.ref).slice(0, 80) : null,
    lang: info.lang ? String(info.lang).slice(0, 40) : null,
    label: info.label ? String(info.label).slice(0, 160) : null,
  });
}

export function trackInstall() {
  push({ event: 'install' });
}

if (!LOCAL) {
  if (queue.length) schedule(1500);
  window.addEventListener('online', () => schedule(400));
  window.addEventListener('pagehide', () => {
    flush();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
}
