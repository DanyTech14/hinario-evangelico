import { S, LANGS, ICON, esc, norm, highlight, hymnHash, temaHash, homeLangOrder } from './core.js';

export function renderTemas(root) {
  document.title = 'Temas — Hinário Evangélico';
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  let q = '';
  const langs = homeLangOrder().filter((l) => S.langCounts.has(l));
  let lang = langs.includes('Português') ? 'Português' : langs[0] || 'Todos';

  root.innerHTML = `
    <header class="appbar simple">
      <a class="icon-btn" href="#/" aria-label="Voltar ao início">${ICON.back}</a>
      <div class="appbar-title">Temas</div>
    </header>
    <main class="page" id="conteudo">
      <div class="page-head">
        <p class="eyebrow dark">Hinos por assunto</p>
        <h1>Temas</h1>
        <p class="page-sub">Escolhe o momento do culto ou o assunto — adoração, oração, Santa Ceia, consagração e muitos mais.</p>
        <div class="lang-chips in-page" id="temas-langs" role="tablist" aria-label="Língua"></div>
        <form class="search compact" role="search" autocomplete="off">
          <span class="search-ico">${ICON.search}</span>
          <input id="temas-q" type="search" placeholder="Pesquisar tema…" aria-label="Pesquisar tema" enterkeyhint="search">
          <button type="button" class="search-clear" id="temas-clear" aria-label="Limpar pesquisa" hidden>${ICON.close}</button>
        </form>
      </div>
      <div id="temas-grid" class="tema-grid"></div>
    </main>`;

  const grid = root.querySelector('#temas-grid');
  const langsEl = root.querySelector('#temas-langs');
  const input = root.querySelector('#temas-q');
  const clearBtn = root.querySelector('#temas-clear');

  function renderChips() {
    langsEl.innerHTML = ['Todos', ...langs]
      .map((l) => `<button type="button" role="tab" class="chip${lang === l ? ' active' : ''}" data-lang="${esc(l)}" aria-selected="${lang === l}">${esc(l)}</button>`)
      .join('');
  }

  function cardHtml(t, qn) {
    const langs = [...new Set(t.hymns.map((h) => h.language))];
    const langLabel = langs.length === 1 ? langs[0] : `${langs.length} línguas`;
    return `
      <a class="tema-card" href="${temaHash(t.slug)}">
        <span class="tema-name">${highlight(t.name, qn)}</span>
        <span class="tema-meta"><span class="tema-count">${t.hymns.length} ${t.hymns.length === 1 ? 'hino' : 'hinos'}</span><span class="tema-lang">${esc(langLabel)}</span></span>
        <span class="tema-arrow">${ICON.right}</span>
      </a>`;
  }

  function renderGrid() {
    const qn = norm(q.trim());
    const pool = lang === 'Todos' ? S.themes : S.themes.filter((t) => t.hymns.some((h) => h.language === lang));
    const list = qn ? pool.filter((t) => norm(t.name).includes(qn) || norm(t.category).includes(qn)) : pool;
    if (!list.length) {
      grid.innerHTML = `<div class="empty">
        <div class="empty-ico">${ICON.search}</div>
        <h3>Nenhum tema encontrado</h3>
        <p>Tenta outra palavra ou muda de língua.</p>
      </div>`;
      return;
    }
    grid.innerHTML = list.map((t) => cardHtml(t, qn)).join('');
  }

  langsEl.addEventListener('click', (e) => {
    const c = e.target.closest('.chip[data-lang]');
    if (!c) return;
    lang = c.dataset.lang;
    renderChips();
    renderGrid();
  });

  input.addEventListener('input', () => {
    clearBtn.hidden = !input.value;
    q = input.value;
    renderGrid();
  });
  clearBtn.addEventListener('click', () => {
    q = '';
    input.value = '';
    clearBtn.hidden = true;
    renderGrid();
    input.focus();
  });

  renderChips();
  renderGrid();
}

export function renderTema(root, slugRaw) {
  const slug = decodeURIComponent(slugRaw);
  const theme = S.themeBySlug.get(slug);
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  if (!theme) {
    document.title = 'Tema não encontrado — Hinário Evangélico';
    root.innerHTML = `
      <section class="missing">
        <div class="empty-ico">${ICON.tag}</div>
        <h1>Tema não encontrado</h1>
        <p>Este tema não existe ou mudou de nome.</p>
        <a class="btn primary" href="#/temas">Ver todos os temas</a>
      </section>`;
    return;
  }
  document.title = `${theme.name} — Hinário Evangélico`;

  const langs = LANGS.filter((l) => theme.hymns.some((h) => h.language === l));
  const multi = langs.length > 1;
  let st = { lang: langs.includes('Português') ? 'Português' : langs[0] || 'Todos', q: '' };

  root.innerHTML = `
    <header class="appbar simple">
      <a class="icon-btn" href="#/temas" aria-label="Voltar aos temas">${ICON.back}</a>
      <a class="icon-btn" href="#/" aria-label="Início" title="Início">${ICON.home}</a>
      <div class="appbar-title">${esc(theme.name)}</div>
    </header>
    <main class="page" id="conteudo">
      <div class="page-head">
        <p class="eyebrow dark">Tema</p>
        <h1>${esc(theme.name)}</h1>
        <p class="page-sub">${theme.hymns.length} ${theme.hymns.length === 1 ? 'hino' : 'hinos'}${multi ? ` em ${langs.length} línguas` : ` · ${esc(langs[0] || '')}`}</p>
      </div>
      ${multi ? `<div class="lang-chips" id="tema-langs" role="tablist" aria-label="Língua"></div>` : ''}
      <div id="tema-list" class="tema-list"></div>
    </main>`;

  const langsEl = root.querySelector('#tema-langs');
  const listEl = root.querySelector('#tema-list');

  function renderChips() {
    if (!langsEl) return;
    langsEl.innerHTML = ['Todos', ...langs]
      .map((l) => `<button type="button" role="tab" class="chip${st.lang === l ? ' active' : ''}" data-lang="${esc(l)}" aria-selected="${st.lang === l}">${esc(l)}</button>`)
      .join('');
  }

  function rowHtml(h, showLang) {
    return `
      <a class="hymn-row" href="${hymnHash(h.language, h.number)}">
        <span class="num-badge">${esc(h.number)}</span>
        <span class="row-text">
          <span class="row-title">${esc(h.title)}</span>
          ${showLang ? `<span class="row-sub">${esc(h.language)}</span>` : ''}
        </span>
        <span class="row-arrow">${ICON.right}</span>
      </a>`;
  }

  function renderList() {
    if (!theme.hymns.length) {
      listEl.innerHTML = `<div class="empty"><h3>Ainda não há hinos neste tema</h3></div>`;
      return;
    }
    if (st.lang === 'Todos' && multi) {
      listEl.innerHTML = langs
        .map((l) => {
          const rows = theme.hymns.filter((h) => h.language === l);
          if (!rows.length) return '';
          return `<section class="tema-group">
            <h2 class="group-title"><span>${esc(l)}</span><span class="group-count">${rows.length}</span></h2>
            <div class="rows">${rows.map((h) => rowHtml(h, false)).join('')}</div>
          </section>`;
        })
        .join('');
    } else {
      const rows = theme.hymns.filter((h) => h.language === st.lang);
      listEl.innerHTML = `<div class="rows">${rows.map((h) => rowHtml(h, false)).join('')}</div>`;
    }
  }

  if (langsEl)
    langsEl.addEventListener('click', (e) => {
      const c = e.target.closest('.chip[data-lang]');
      if (!c) return;
      st.lang = c.dataset.lang;
      renderChips();
      renderList();
    });

  renderChips();
  renderList();
}
