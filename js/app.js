import {
  S, THEMES, CODE_LANG, ICON, esc, loadPrefs, loadHymns, loadLiturgia, applyTheme, getTheme, setTheme,
  toggleFav, isFav, toast, hymnHash, findHymn,
} from './core.js';
import { renderHome } from './home.js';
import { renderHymn, renderShare, renderMissing } from './hymn.js';
import { renderTemas, renderTema } from './temas.js';
import { renderLiturgia, renderLiturgiaItem } from './liturgia.js';
import { trackView, trackInstall } from './analytics.js';

const app = document.getElementById('app');
const modalRoot = document.getElementById('modal-root');

let currentCleanup = null;
let booted = false;

// ---------------------------------------------------------------------------
// routing
// ---------------------------------------------------------------------------
function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [pathPart, queryPart] = raw.split('?');
  const segs = pathPart.split('/').filter(Boolean).map(decodeURIComponent);
  const query = new URLSearchParams(queryPart || '');
  return { segs, query };
}

function closeModals() {
  modalRoot.innerHTML = '';
  document.body.classList.remove('modal-open');
}

function trackRoute(segs) {
  const r = segs[0] || '';
  if (r === 'aleatorio') return;
  if ((r === 'hino' || r === 'partilhar') && segs[1] && segs[2]) {
    const lang = CODE_LANG[segs[1]] || segs[1];
    const h = findHymn(lang, segs[2]);
    trackView({ route: r, lang: h ? h.language : lang, ref: segs[2], label: h ? h.title : null });
  } else if (r === 'temas' && segs[1]) {
    const t = S.themeBySlug.get(segs[1]);
    trackView({ route: 'tema', ref: segs[1], label: t ? t.name : null });
  } else if (r === 'liturgia' && segs[1]) {
    const item = S.litById.get(segs[1]);
    trackView({ route: 'liturgia_item', ref: segs[1], lang: item ? item.language : null, label: item ? item.title : null });
  } else if (r === 'temas' || r === 'liturgia' || r === 'favoritos' || r === 'procura') {
    trackView({ route: r });
  } else {
    trackView({ route: 'home' });
  }
}

function render() {
  if (typeof currentCleanup === 'function') {
    try {
      currentCleanup();
    } catch (e) {
      /* ignora erros de limpeza */
    }
  }
  currentCleanup = null;
  closeModals();
  document.body.classList.remove('focus-mode');
  document.title = 'Hinário Evangélico';
  const { segs, query } = parseHash();
  const r = segs[0] || '';
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  trackRoute(segs);

  if (r === 'hino' && segs[1] && segs[2]) {
    currentCleanup = renderHymn(app, segs[1], segs[2]);
  } else if (r === 'partilhar' && segs[1] && segs[2]) {
    currentCleanup = renderShare(app, segs[1], segs[2]);
  } else if (r === 'temas' && segs[1]) {
    renderTema(app, segs[1]);
  } else if (r === 'temas') {
    renderTemas(app);
  } else if (r === 'liturgia' && segs[1]) {
    currentCleanup = renderLiturgiaItem(app, segs[1]);
  } else if (r === 'liturgia') {
    renderLiturgia(app);
  } else if (r === 'aleatorio') {
    const pool = S.hymns;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    location.replace(pick ? hymnHash(pick.language, pick.number) : '#/');
    return;
  } else if (r === 'favoritos') {
    S.home.favOnly = true;
    S.home.lang = 'Todos';
    S.home.shown = 60;
    currentCleanup = renderHome(app);
  } else if (r === 'hino' || r === 'partilhar') {
    renderMissing(app, 'Hino');
  } else if (r === 'procura') {
    S.home.q = query.get('q') || '';
    S.home.favOnly = false;
    S.home.shown = 60;
    currentCleanup = renderHome(app);
    const inp = app.querySelector('#q');
    if (inp) inp.focus();
  } else {
    currentCleanup = renderHome(app);
  }
  updateToTop();
}

function onHashChange() {
  render();
}

// ---------------------------------------------------------------------------
// global handlers
// ---------------------------------------------------------------------------
document.addEventListener('click', (e) => {
  const fav = e.target.closest('[data-action="fav"]');
  if (fav) {
    e.preventDefault();
    const lang = fav.dataset.lang;
    const num = fav.dataset.num;
    if (!lang || !num) return;
    const on = toggleFav(lang, num);
    toast(on ? 'Adicionado aos favoritos' : 'Removido dos favoritos', { ms: 1500, close: false });
    return;
  }
  const themeBtn = e.target.closest('[data-action="theme-menu"]');
  if (themeBtn) {
    e.preventDefault();
    openThemeMenu();
    return;
  }
  const installBtn = e.target.closest('[data-action="install"]');
  if (installBtn) {
    e.preventDefault();
    doInstall();
    return;
  }
  const dismiss = e.target.closest('[data-action="install-dismiss"]');
  if (dismiss) {
    e.preventDefault();
    dismissInstall();
    return;
  }
});

// keep every favourite button in the DOM in sync
document.addEventListener('favoriteschange', () => {
  document.querySelectorAll('[data-action="fav"][data-lang][data-num]').forEach((btn) => {
    const on = isFav(btn.dataset.lang, btn.dataset.num);
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', String(on));
    btn.innerHTML = on ? ICON.starFill : ICON.star;
    btn.setAttribute('aria-label', on ? 'Remover dos favoritos' : 'Adicionar aos favoritos');
  });
});

// ---------------------------------------------------------------------------
// theme menu
// ---------------------------------------------------------------------------
function openThemeMenu() {
  if (modalRoot.querySelector('.sheet')) return;
  const current = getTheme();
  const back = document.createElement('div');
  back.className = 'modal-backdrop';
  const draw = () => {
    const cur = getTheme();
    back.innerHTML = `
      <div class="sheet theme-sheet" role="dialog" aria-modal="true" aria-label="Tema da aplicação">
        <div class="sheet-head">
          <h3>Tema</h3>
          <button type="button" class="icon-btn" data-close aria-label="Fechar">${ICON.close}</button>
        </div>
        <div class="theme-opts">
          ${THEMES.map(
            (t) => `<button type="button" class="theme-opt${t.id === cur ? ' active' : ''}" data-theme="${t.id}" aria-pressed="${t.id === cur}">
              <span class="theme-swatch" style="background:${t.bg};border-color:${t.accent}"><span class="ts-card" style="background:${t.card}"></span><span class="ts-fg" style="background:${t.fg}"></span><span class="ts-accent" style="background:${t.accent}"></span></span>
              <span class="theme-opt-name">${esc(t.name)}</span>
              <span class="theme-check">${ICON.check}</span>
            </button>`
          ).join('')}
        </div>
        <p class="sheet-note">O tema fica guardado neste dispositivo.</p>
      </div>`;
    back.querySelector('[data-close]').addEventListener('click', close);
    back.querySelectorAll('[data-theme]').forEach((b) =>
      b.addEventListener('click', () => {
        setTheme(b.dataset.theme);
        draw();
        const active = back.querySelector('.theme-opt.active');
        if (active) active.focus({ preventScroll: true });
      })
    );
  };
  function onKey(ev) {
    if (ev.key === 'Escape') {
      ev.preventDefault();
      close();
    }
  }
  function close() {
    document.removeEventListener('keydown', onKey);
    document.body.classList.remove('modal-open');
    back.remove();
  }
  back.addEventListener('click', (ev) => {
    if (ev.target === back) close();
  });
  document.body.classList.add('modal-open');
  document.addEventListener('keydown', onKey);
  modalRoot.appendChild(back);
  draw();
  const closeBtn = back.querySelector('[data-close]');
  if (closeBtn) closeBtn.focus({ preventScroll: true });
}

// ---------------------------------------------------------------------------
// back-to-top
// ---------------------------------------------------------------------------
const toTop = document.createElement('button');
toTop.type = 'button';
toTop.className = 'to-top';
toTop.setAttribute('aria-label', 'Voltar ao topo');
toTop.innerHTML = ICON.up;
toTop.hidden = true;
document.body.appendChild(toTop);

function updateToTop() {
  const hasFab = !!document.querySelector('.fab');
  toTop.hidden = hasFab || window.scrollY < 700;
}
window.addEventListener(
  'scroll',
  () => {
    updateToTop();
  },
  { passive: true }
);
toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

// ---------------------------------------------------------------------------
// install (PWA)
// ---------------------------------------------------------------------------
let deferredPrompt = null;
const installBar = document.getElementById('install-bar');
const isStandalone = () =>
  (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroid = () => /android/i.test(navigator.userAgent);

function installDismissed() {
  try {
    return localStorage.getItem('hinario-install-dismissed') === '1';
  } catch (e) {
    return false;
  }
}
function dismissInstall() {
  try {
    localStorage.setItem('hinario-install-dismissed', '1');
  } catch (e) {
    /* ignora */
  }
  installBar.hidden = true;
  document.body.classList.remove('has-install-bar');
}

function showInstallBar() {
  if (isStandalone() || installDismissed()) return;
  if (!deferredPrompt && !isIOS()) return;
  const ios = !deferredPrompt && isIOS() && !isAndroid();
  installBar.innerHTML = `
    <img class="ib-icon" src="icons/icon-192.png" alt="" width="40" height="40">
    <div class="ib-text"><b>Instalar o Hinário</b><span>${ios ? 'Adiciona ao ecrã principal e usa sem internet.' : 'Como uma app: ícone no ecrã, funciona offline.'}</span></div>
    <button type="button" class="btn primary small" data-action="install">${ios ? 'Como instalar' : 'Instalar'}</button>
    <button type="button" class="icon-btn ib-close" data-action="install-dismiss" aria-label="Agora não">${ICON.close}</button>`;
  installBar.hidden = false;
  document.body.classList.add('has-install-bar');
}

async function doInstall() {
  if (deferredPrompt) {
    const p = deferredPrompt;
    deferredPrompt = null;
    try {
      p.prompt();
      const choice = await p.userChoice;
      if (choice && choice.outcome === 'accepted') {
        installBar.hidden = true;
        document.body.classList.remove('has-install-bar');
      } else {
        showInstallBar();
      }
    } catch (e) {
      /* ignora */
    }
    return;
  }
  openInstallHelp();
}

function openInstallHelp() {
  if (modalRoot.querySelector('.sheet')) return;
  const back = document.createElement('div');
  back.className = 'modal-backdrop';
  back.innerHTML = `
    <div class="sheet help-sheet" role="dialog" aria-modal="true" aria-label="Como instalar">
      <div class="sheet-head">
        <h3>Instalar no teu telemóvel</h3>
        <button type="button" class="icon-btn" data-close aria-label="Fechar">${ICON.close}</button>
      </div>
      <ol class="help-steps">
        <li><b>Android (Chrome):</b> toca no menu <span class="kbd">⋮</span> e escolhe <b>Instalar aplicação</b> ou <b>Adicionar ao ecrã principal</b>.</li>
        <li><b>iPhone / iPad (Safari):</b> toca em <b>Partilhar</b> <span class="kbd">${ICON.share}</span> e depois em <b>Adicionar ao Ecrã Principal</b>.</li>
        <li><b>Computador (Chrome / Edge):</b> toca no ícone de instalar na barra de endereço.</li>
      </ol>
      <p class="sheet-note">Depois de instalado, o hinário abre sem internet.</p>
    </div>`;
  const close = () => {
    document.removeEventListener('keydown', onKey);
    document.body.classList.remove('modal-open');
    back.remove();
  };
  const onKey = (ev) => {
    if (ev.key === 'Escape') {
      ev.preventDefault();
      close();
    }
  };
  back.querySelector('[data-close]').addEventListener('click', close);
  back.addEventListener('click', (ev) => {
    if (ev.target === back) close();
  });
  document.addEventListener('keydown', onKey);
  document.body.classList.add('modal-open');
  modalRoot.appendChild(back);
  const closeBtn = back.querySelector('[data-close]');
  if (closeBtn) closeBtn.focus({ preventScroll: true });
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  if (booted) showInstallBar();
});
window.addEventListener('appinstalled', () => {
  deferredPrompt = null;
  installBar.hidden = true;
  document.body.classList.remove('has-install-bar');
  trackInstall();
  toast('Hinário instalado. Já podes abrir pelo ícone.', { ms: 3200 });
});

// ---------------------------------------------------------------------------
// service worker
// ---------------------------------------------------------------------------
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  let reloadRequested = false;
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('sw.js')
      .then((reg) => {
        const offer = (worker) => {
          if (!worker) return;
          const show = () => {
            if (navigator.serviceWorker.controller) {
              toast('Nova versão disponível.', {
                action: {
                  label: 'Recarregar',
                  onClick: () => {
                    reloadRequested = true;
                    worker.postMessage({ type: 'SKIP_WAITING' });
                  },
                },
              });
            }
          };
          if (worker.state === 'installed') show();
          else
            worker.addEventListener('statechange', () => {
              if (worker.state === 'installed') show();
            });
        };
        if (reg.waiting) offer(reg.waiting);
        reg.addEventListener('updatefound', () => offer(reg.installing));
      })
      .catch(() => {
        /* SW indisponível (ex.: http sem localhost) — a app continua a funcionar online */
      });
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloadRequested) location.reload();
    });
  });
}

// ---------------------------------------------------------------------------
// boot
// ---------------------------------------------------------------------------
function showBootError(err) {
  app.innerHTML = `
    <section class="missing">
      <div class="empty-ico">${ICON.info}</div>
      <h1>Não foi possível carregar o hinário</h1>
      <p>${esc((err && err.message) || 'Erro desconhecido')}. Confirma que os ficheiros da app estão completos e tenta de novo.</p>
      <button type="button" class="btn primary" id="boot-retry">Tentar de novo</button>
    </section>`;
  const b = app.querySelector('#boot-retry');
  if (b)
    b.addEventListener('click', () => {
      app.innerHTML = `<div class="boot"><div class="boot-spin"></div><p>A carregar o hinário…</p></div>`;
      boot();
    });
}

async function boot() {
  try {
    await Promise.all([loadHymns(), loadLiturgia()]);
  } catch (err) {
    showBootError(err);
    return;
  }
  booted = true;
  window.addEventListener('hashchange', onHashChange);
  render();
  showInstallBar();
}

loadPrefs();
applyTheme();
boot();
