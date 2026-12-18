import { S, ICON, esc, getFontSize, setFontSize } from './core.js';

const TYPE_LABEL = {
  invocatoria: 'Invocatória',
  litania: 'Litania',
  salmo: 'Salmo responsivo',
  credo: 'Credo',
  oracao: 'Oração',
  nota: 'Nota',
};

const SALMO_LANGS = ['Português', 'Umbundu', 'Ngangela', 'Cokwe', 'Kimbundu', 'Fiote'];

// speech labels used in the litanies, mapped to the leader/congregation styling
const SPEAKER_ROLE = {
  Dirigente: 'leader',
  Congregação: 'cong',
  Usongui: 'leader',
  Ekongelo: 'cong',
  Ntuame: 'leader',
  Mbunga: 'cong',
  'Ntuame na Mbunga': 'both',
  Kasongweji: 'leader',
  Chikungulwila: 'cong',
  'Kasongweji / Chikungulwila': 'both',
  Mutumini: 'leader',
  Kionge: 'cong',
  'Mutumini / Kionge': 'both',
  Ntuadisi: 'leader',
  Dibundu: 'cong',
  'Ntuadisi / Dibundu': 'both',
};

function preview(body, n = 110) {
  const flat = body.replace(/\s+/g, ' ').trim();
  return flat.length > n ? flat.slice(0, n).trimEnd() + '…' : flat;
}

function card(item) {
  const badge = item.number != null ? `<span class="lit-badge">${esc(item.number)}</span>` : `<span class="lit-badge ico">${ICON.book}</span>`;
  return `
    <a class="lit-card" href="#/liturgia/${encodeURIComponent(item.id)}">
      <span class="lit-card-top">${badge}<span class="lit-card-title">${esc(item.title)}</span></span>
      <span class="lit-card-prev">${esc(preview(item.body))}</span>
    </a>`;
}

let litLangPref = null;

export function renderLiturgia(root) {
  document.title = 'Liturgia — Hinário Evangélico';
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  const salmoLangs = SALMO_LANGS.filter((l) => S.lit.some((x) => x.type === 'salmo' && x.language === l));
  const initial = litLangPref || 'Português';
  const st = { lang: salmoLangs.includes(initial) ? initial : 'Português' };

  root.innerHTML = `
    <header class="appbar simple">
      <a class="icon-btn" href="#/" aria-label="Voltar ao início">${ICON.back}</a>
      <div class="appbar-title">Liturgia</div>
    </header>
    <main class="page" id="conteudo">
      <div class="page-head">
        <p class="eyebrow dark">Para o culto</p>
        <h1>Liturgia</h1>
        <p class="page-sub">Invocatórias, litanias, salmos responsivos, o Credo e a Oração do Senhor — prontos para ler em voz alta com a congregação.</p>
        ${salmoLangs.length > 1 ? `<div class="lang-chips in-page" id="lit-langs" role="tablist" aria-label="Língua"></div>` : ''}
        <nav class="quick-links in-page" id="lit-jumps" aria-label="Secções" hidden></nav>
      </div>
      <div id="lit-sections"></div>
    </main>`;

  const langsEl = root.querySelector('#lit-langs');
  const jumpsEl = root.querySelector('#lit-jumps');
  const sectionsEl = root.querySelector('#lit-sections');

  function renderChips() {
    if (!langsEl) return;
    langsEl.innerHTML = salmoLangs
      .map((l) => `<button type="button" role="tab" class="chip${st.lang === l ? ' active' : ''}" data-lang="${esc(l)}" aria-selected="${st.lang === l}">${esc(l)}</button>`)
      .join('');
  }

  function noteHtml(note) {
    return `<a class="lit-notelink" href="#/liturgia/${encodeURIComponent(note.id)}"><span class="lit-badge ico">${ICON.info}</span><span class="lit-notelink-text"><b>${esc(note.title)}</b><span>${esc(preview(note.body, 90))}</span></span><span class="row-arrow">${ICON.right}</span></a>`;
  }

  function renderSections() {
    const lang = st.lang;
    const inv = S.lit.filter((x) => x.type === 'invocatoria' && x.language === lang);
    const lit = S.lit.filter((x) => x.type === 'litania' && x.language === lang);
    const salmos = S.lit.filter((x) => x.type === 'salmo' && x.language === lang).sort((a, b) => a.number - b.number);
    const notas = S.lit.filter((x) => x.type === 'nota' && x.language === lang);
    const extras = S.lit.filter((x) => (x.type === 'credo' || x.type === 'oracao') && x.language === lang);

    const jumps = [];
    if (inv.length) jumps.push(['sec-inv', 'Invocatórias']);
    if (lit.length) jumps.push(['sec-lit', 'Litanias']);
    if (salmos.length || notas.length) jumps.push(['sec-sal', 'Salmos']);
    jumpsEl.hidden = jumps.length < 2;
    jumpsEl.innerHTML = jumps.map(([id, label]) => `<a class="quick" href="#/liturgia" data-jump="${id}">${ICON.book}<span>${label}</span></a>`).join('');

    sectionsEl.innerHTML = `
      ${inv.length ? `<section class="lit-sec" id="sec-inv">
        <h2 class="sec-title">Invocatórias <span class="sec-count">${inv.length}</span></h2>
        <div class="lit-grid">${inv.map(card).join('')}</div>
      </section>` : ''}
      ${lit.length ? `<section class="lit-sec" id="sec-lit">
        <h2 class="sec-title">Litanias <span class="sec-count">${lit.length}</span></h2>
        <p class="sec-sub">Lê o dirigente; a congregação responde.</p>
        <div class="lit-list">${lit.map(card).join('')}</div>
      </section>` : ''}
      ${salmos.length || notas.length ? `<section class="lit-sec" id="sec-sal">
        <h2 class="sec-title">Salmos responsivos <span class="sec-count">${salmos.length}</span></h2>
        ${notas.map(noteHtml).join('')}
        <div class="lit-grid salmos">${salmos.map(card).join('')}</div>
      </section>` : ''}
      ${extras.length ? `<section class="lit-sec" id="sec-extras">
        <h2 class="sec-title">Credo e Oração</h2>
        <div class="lit-grid two">${extras.map(card).join('')}</div>
      </section>` : ''}`;
  }

  if (langsEl)
    langsEl.addEventListener('click', (e) => {
      const c = e.target.closest('.chip[data-lang]');
      if (!c) return;
      st.lang = c.dataset.lang;
      litLangPref = st.lang;
      renderChips();
      renderSections();
    });

  // in-page quick links just scroll (they are hash links to the same route)
  jumpsEl.addEventListener('click', (e) => {
    const a = e.target.closest('[data-jump]');
    if (!a) return;
    e.preventDefault();
    const el = root.querySelector('#' + a.dataset.jump);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  renderChips();
  renderSections();
}

function bodyHtml(item) {
  const raw = item.body.trim();
  if (item.type === 'litania') {
    return raw
      .split(/\n{2,}/)
      .map((para) => {
        const p = para.trim().replace(/\n/g, ' ');
        if (!p) return '';
        const m = p.match(/^([^:]{1,40}?)\s*:\s*/);
        const role = m && SPEAKER_ROLE[m[1].trim()];
        if (role) {
          const who = m[1].trim();
          return `<div class="lit-part ${role}"><span class="lit-who">${esc(who)}</span><p class="lit-text">${esc(p.slice(m[0].length))}</p></div>`;
        }
        return `<p class="lit-para">${esc(p)}</p>`;
      })
      .join('');
  }
  if (item.type === 'oracao') {
    const lines = raw.split('\n').map((l) => l.trim()).filter(Boolean);
    return `<div class="prayer">${lines.map((l) => `<p class="line">${esc(l)}</p>`).join('')}</div>`;
  }
  if (item.type === 'invocatoria') {
    return `<p class="lit-para lead">${esc(raw.replace(/\n+/g, ' '))}</p>`;
  }
  return raw
    .split(/\n{2,}/)
    .map((p) => {
      const t = p.trim().replace(/\n/g, ' ');
      return t ? `<p class="lit-para">${esc(t)}</p>` : '';
    })
    .join('');
}

export function renderLiturgiaItem(root, idRaw) {
  const id = decodeURIComponent(idRaw);
  const item = S.litById.get(id);
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  if (!item) {
    document.title = 'Liturgia — Hinário Evangélico';
    root.innerHTML = `
      <section class="missing">
        <div class="empty-ico">${ICON.book}</div>
        <h1>Texto não encontrado</h1>
        <p>Este texto de liturgia não existe.</p>
        <a class="btn primary" href="#/liturgia">Ver a liturgia</a>
      </section>`;
    return;
  }
  document.title = `${item.title} — Hinário Evangélico`;
  if (item.type === 'salmo' && SALMO_LANGS.includes(item.language)) litLangPref = item.language;

  const siblings = S.lit.filter((x) => x.type === item.type && x.language === item.language);
  const idx = siblings.findIndex((x) => x.id === item.id);
  const prev = siblings[idx - 1];
  const next = siblings[idx + 1];
  const size = getFontSize();
  const typeLabel = TYPE_LABEL[item.type] || 'Liturgia';
  const isLong = item.body.length > 600;

  root.innerHTML = `
    <header class="hymn-bar" id="hymn-bar">
      <a class="icon-btn" href="#/liturgia" aria-label="Voltar à liturgia" title="Voltar à liturgia">${ICON.back}</a>
      <a class="icon-btn" href="#/" aria-label="Início" title="Início">${ICON.home}</a>
      <div class="bar-title"><span class="bar-num">${esc(typeLabel)}</span></div>
      <div class="bar-tools">
        <button type="button" class="icon-btn" data-action="theme-menu" aria-label="Tema de leitura" title="Tema">${ICON.palette}</button>
        ${isLong ? `<button type="button" class="icon-btn fs-btn" id="fs-down" aria-label="Diminuir letra"><span class="fs-a small">A</span><span class="fs-sign">−</span></button>
        <button type="button" class="icon-btn fs-btn" id="fs-up" aria-label="Aumentar letra"><span class="fs-a big">A</span><span class="fs-sign">+</span></button>` : ''}
      </div>
    </header>
    <main class="lit-view" id="conteudo">
      <div class="lit-head">
        <p class="eyebrow dark">${esc(typeLabel)}${item.type === 'salmo' ? ` · ${esc(item.language)}` : ''}</p>
        <h1 class="lit-title">${esc(item.title)}</h1>
        ${item.language && item.type !== 'salmo' ? `<div class="hymn-meta"><span class="pill lang-pill">${esc(item.language)}</span></div>` : ''}
      </div>
      <article class="lit-body${item.type === 'litania' ? ' is-litania' : ''}${item.type === 'oracao' ? ' is-prayer' : ''}${item.type === 'invocatoria' ? ' is-inv' : ''}" id="lit-body" style="--hymn-size:${size}px">
        ${bodyHtml(item)}
      </article>
      <nav class="pager" aria-label="Textos próximos">
        ${
          prev
            ? `<a class="pager-link prev${next ? '' : ' solo'}" href="#/liturgia/${encodeURIComponent(prev.id)}" rel="prev">
                <span class="pager-ico" aria-hidden="true">${ICON.left}</span>
                <span class="pager-body">
                  <span class="pager-dir">Anterior</span>
                  <span class="pager-title">${esc(prev.title)}</span>
                </span>
              </a>`
            : ''
        }
        ${
          next
            ? `<a class="pager-link next${prev ? '' : ' solo'}" href="#/liturgia/${encodeURIComponent(next.id)}" rel="next">
                <span class="pager-ico" aria-hidden="true">${ICON.right}</span>
                <span class="pager-body">
                  <span class="pager-dir">Seguinte</span>
                  <span class="pager-title">${esc(next.title)}</span>
                </span>
              </a>`
            : ''
        }
      </nav>
      <p class="hymn-foot">Hinário Evangélico · Liturgia</p>
    </main>`;

  const bodyEl = root.querySelector('#lit-body');
  const fsDown = root.querySelector('#fs-down');
  const fsUp = root.querySelector('#fs-up');
  if (fsDown && fsUp) {
    const apply = (v) => bodyEl.style.setProperty('--hymn-size', v + 'px');
    fsDown.addEventListener('click', () => apply(setFontSize(getFontSize() - 2)));
    fsUp.addEventListener('click', () => apply(setFontSize(getFontSize() + 2)));
  }

  const onKey = (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (document.body.classList.contains('modal-open')) return;
    if (e.key === 'ArrowRight' && next) location.hash = `#/liturgia/${encodeURIComponent(next.id)}`;
    else if (e.key === 'ArrowLeft' && prev) location.hash = `#/liturgia/${encodeURIComponent(prev.id)}`;
  };
  document.addEventListener('keydown', onKey);
  return () => document.removeEventListener('keydown', onKey);
}
