import {
  S, ICON, esc, norm, highlight, snippet, isFav, setHomeLang, hymnHash, go,
  homeLangOrder, langList, findHymn,
} from './core.js';

const PAGE = 60;

function fmt(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function renderHome(root) {
  const total = S.hymns.length;
  const langN = S.langCounts.size;
  const st = S.home;

  root.innerHTML = `
    <section class="hero">
      <div class="hero-inner">
        <p class="eyebrow">Igreja Evangélica Congregacional em Angola · 6ª Edição</p>
        <h1>Cante com a congregação,<br>em qualquer momento do culto.</h1>
        <p class="hero-sub">${fmt(total)} hinos em ${langN} línguas, litanias e salmos responsivos — sempre à mão, mesmo sem internet.</p>
        <form class="search" role="search" autocomplete="off">
          <span class="search-ico">${ICON.search}</span>
          <input id="q" type="search" name="q" placeholder="Pesquisar por número, título ou letra…" aria-label="Pesquisar hinos" enterkeyhint="search" value="${esc(st.q)}">
          <button type="button" class="search-clear" id="q-clear" aria-label="Limpar pesquisa" hidden>${ICON.close}</button>
        </form>
        <nav class="quick-links" aria-label="Atalhos">
          <a class="quick" href="#/temas">${ICON.tag}<span>Temas</span></a>
          <a class="quick" href="#/liturgia">${ICON.book}<span>Liturgia</span></a>
          <button type="button" class="quick" id="q-random">${ICON.shuffle}<span>Hino aleatório</span></button>
          ${S.lastHymn ? `<a class="quick" href="${hymnHash(S.lastHymn.lang, S.lastHymn.num)}">${ICON.clock}<span>Continuar · ${esc(S.lastHymn.num)}</span></a>` : ''}
        </nav>
      </div>
    </section>

    <section class="home-body" aria-label="Hinos">
      <div class="lang-chips" id="lang-chips" role="tablist" aria-label="Língua"></div>
      <div class="results-head">
        <h2 id="results-title" class="section-title"></h2>
        <span id="results-count" class="results-count"></span>
      </div>
      <div id="results" class="cards"></div>
      <div class="more-wrap"><button type="button" class="btn ghost" id="more" hidden></button></div>
    </section>

    <button type="button" class="fab" id="fab-keypad" aria-label="Ir para um hino pelo número" title="Ir para o número">${ICON.keypad}</button>
  `;

  const input = root.querySelector('#q');
  const clearBtn = root.querySelector('#q-clear');
  const chips = root.querySelector('#lang-chips');
  const results = root.querySelector('#results');
  const titleEl = root.querySelector('#results-title');
  const countEl = root.querySelector('#results-count');
  const moreBtn = root.querySelector('#more');

  function chipHtml(lang) {
    const active = st.lang === lang;
    const label = lang === 'Todos' ? 'Todos' : lang;
    return `<button type="button" role="tab" class="chip${active ? ' active' : ''}" data-lang="${esc(lang)}" aria-selected="${active}">${esc(label)}</button>`;
  }
  function renderChips() {
    const favN = S.favs.size;
    chips.innerHTML =
      `<button type="button" class="chip fav${st.favOnly ? ' active' : ''}" id="chip-fav" aria-pressed="${st.favOnly}">${st.favOnly ? ICON.starFill : ICON.star}<span>Favoritos</span>${favN ? `<b>${favN}</b>` : ''}</button>` +
      ['Todos', ...homeLangOrder().filter((l) => S.langCounts.has(l))].map(chipHtml).join('');
  }

  function searchList() {
    const q = st.q.trim();
    const qn = norm(q);
    let pool = st.lang === 'Todos' ? S.hymns : langList(st.lang);
    if (st.favOnly) pool = pool.filter((h) => isFav(h.language, h.number));
    if (!qn) return pool;
    const exact = [];
    const prefix = [];
    const inTitle = [];
    const rest = [];
    const digits = /^\d+$/.test(qn);
    for (const h of pool) {
      const numL = h.number.toLowerCase();
      if (numL === qn) {
        exact.push(h);
        continue;
      }
      if (digits && numL.startsWith(qn)) {
        prefix.push(h);
        continue;
      }
      if (norm(h.title).includes(qn)) {
        inTitle.push(h);
        continue;
      }
      if (norm(h.body).includes(qn) || norm(h.category).includes(qn)) rest.push(h);
      else if (digits && (`${numL}.`).includes(qn)) rest.push(h);
    }
    // short numbers first when the query is numeric
    prefix.sort((a, b) => a.number.length - b.number.length || Number(a.number) - Number(b.number));
    return [...exact, ...prefix, ...inTitle, ...rest];
  }

  function cardHtml(h, qn) {
    const fav = isFav(h.language, h.number);
    const showLang = st.lang === 'Todos';
    return `
      <article class="hymn-card">
        <a class="card-main" href="${hymnHash(h.language, h.number)}">
          <span class="num-badge" aria-hidden="true">${esc(h.number)}</span>
          <span class="card-text">
            <span class="card-title">${highlight(h.title, qn)}</span>
            <span class="card-meta">${showLang ? `<span class="lang-tag">${esc(h.language)}</span>` : ''}<span class="cat-tag">${esc(h.category)}</span></span>
            <span class="card-snippet">${snippet(h.body, qn, 52)}</span>
          </span>
        </a>
        <button type="button" class="star-btn${fav ? ' on' : ''}" data-action="fav" data-lang="${esc(h.language)}" data-num="${esc(h.number)}" aria-pressed="${fav}" aria-label="${fav ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}" title="Favorito">${fav ? ICON.starFill : ICON.star}</button>
      </article>`;
  }

  function renderResults() {
    const q = st.q.trim();
    const qn = norm(q);
    const list = searchList();
    const slice = list.slice(0, st.shown);
    const parts = [];
    if (st.lang !== 'Todos') parts.push(st.lang);
    if (st.favOnly) parts.push('Favoritos');
    if (q) parts.push(`“${q}”`);
    titleEl.textContent = parts.length ? parts.join(' · ') : 'Todos os hinos';
    countEl.textContent = list.length === 1 ? '1 hino' : `${fmt(list.length)} hinos`;
    if (!list.length) {
      results.innerHTML = `<div class="empty">
        <div class="empty-ico">${st.favOnly && !q ? ICON.star : ICON.search}</div>
        <h3>${st.favOnly && !q ? 'Ainda não tens favoritos' : 'Nenhum hino encontrado'}</h3>
        <p>${st.favOnly && !q ? 'Toca na estrela de um hino para o guardares aqui.' : q ? 'Confere o número ou tenta outra palavra da letra ou do título.' : 'Não há hinos nesta língua.'}</p>
        ${q ? `<button type="button" class="btn ghost" id="empty-clear">Limpar pesquisa</button>` : ''}
        ${st.favOnly ? `<button type="button" class="btn ghost" id="empty-fav">Ver todos os hinos</button>` : ''}
      </div>`;
      const ec = results.querySelector('#empty-clear');
      if (ec) ec.addEventListener('click', () => setQuery(''));
      const ef = results.querySelector('#empty-fav');
      if (ef)
        ef.addEventListener('click', () => {
          st.favOnly = false;
          renderChips();
          renderResults();
        });
    } else {
      results.innerHTML = slice.map((h) => cardHtml(h, qn)).join('');
    }
    const rest = list.length - slice.length;
    moreBtn.hidden = rest <= 0;
    moreBtn.textContent = rest > 0 ? `Mostrar mais (faltam ${fmt(rest)})` : '';
  }

  function setQuery(v) {
    st.q = v;
    input.value = v;
    clearBtn.hidden = !v;
    st.shown = PAGE;
    renderResults();
  }

  let tmr = null;
  input.addEventListener('input', () => {
    clearBtn.hidden = !input.value;
    clearTimeout(tmr);
    tmr = setTimeout(() => {
      st.q = input.value;
      st.shown = PAGE;
      renderResults();
    }, 110);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      clearTimeout(tmr);
      st.q = input.value;
      st.shown = PAGE;
      renderResults();
      input.blur();
    }
  });
  clearBtn.addEventListener('click', () => {
    setQuery('');
    input.focus();
  });
  const onDocKey = (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (document.body.classList.contains('modal-open')) return;
    e.preventDefault();
    input.focus();
  };
  document.addEventListener('keydown', onDocKey);

  chips.addEventListener('click', (e) => {
    const favBtn = e.target.closest('#chip-fav');
    if (favBtn) {
      st.favOnly = !st.favOnly;
      st.shown = PAGE;
      renderChips();
      renderResults();
      return;
    }
    const c = e.target.closest('.chip[data-lang]');
    if (!c) return;
    setHomeLang(c.dataset.lang);
    st.shown = PAGE;
    renderChips();
    renderResults();
  });

  root.querySelector('#q-random').addEventListener('click', () => {
    const pool = st.lang === 'Todos' ? S.hymns : langList(st.lang);
    const h = pool[Math.floor(Math.random() * pool.length)];
    if (h) go(hymnHash(h.language, h.number));
  });

  moreBtn.addEventListener('click', () => {
    st.shown += PAGE;
    renderResults();
  });

  // favouriting is handled globally (app.js) – refresh counters / filtered lists after it fires
  const onFavChanged = () => {
    renderChips();
    if (st.favOnly) renderResults();
    else {
      const favN = S.favs.size;
      const b = chips.querySelector('#chip-fav b');
      const pill = chips.querySelector('#chip-fav');
      if (pill && !b && favN) {
        const nb = document.createElement('b');
        nb.textContent = String(favN);
        pill.appendChild(nb);
      } else if (b) b.textContent = String(favN);
    }
  };
  document.addEventListener('favoriteschange', onFavChanged);

  // keypad FAB
  const fab = root.querySelector('#fab-keypad');
  fab.addEventListener('click', () => openKeypad());

  clearBtn.hidden = !input.value;
  renderChips();
  renderResults();

  return () => {
    clearTimeout(tmr);
    document.removeEventListener('favoriteschange', onFavChanged);
    document.removeEventListener('keydown', onDocKey);
  };
}

// ---------------------------------------------------------------------------
// Numeric keypad ("Ir para o número")
// ---------------------------------------------------------------------------
export function openKeypad() {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot || modalRoot.querySelector('.keypad')) return;
  const isRoman = (lang) => lang === 'Adicionais (PT/Umbundu)';
  const kp = {
    lang: 'Português',
    input: '',
  };

  const back = document.createElement('div');
  back.className = 'modal-backdrop';
  modalRoot.appendChild(back);
  document.body.classList.add('modal-open');

  function candidate() {
    if (!kp.input) return null;
    return findHymn(kp.lang, isRoman(kp.lang) ? kp.input.toUpperCase() : kp.input);
  }

  function draw() {
    const roman = isRoman(kp.lang);
    const cand = candidate();
    const keys = roman
      ? ['I', 'V', 'X', 'C', '⌫']
      : ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'];
    const langs = homeLangOrder().filter((l) => S.langCounts.has(l));
    let info;
    if (!kp.input) info = roman ? 'Toque nas letras para formar o número romano' : 'Digite o número do hino';
    else if (cand) info = `<b>${esc(cand.number)}.</b> ${esc(cand.title)}`;
    else info = `<span class="kp-miss">Não existe em ${esc(kp.lang)}</span>`;
    back.innerHTML = `
      <div class="sheet keypad" role="dialog" aria-modal="true" aria-label="Ir para o hino pelo número">
        <div class="sheet-head">
          <h3>Ir para o hino</h3>
          <button type="button" class="icon-btn" data-kp="close" aria-label="Fechar">${ICON.close}</button>
        </div>
        <p class="ctl-label kp-langs-label">Língua</p>
        <div class="kp-langs" role="tablist" aria-label="Língua">
          ${langs.map((l) => `<button type="button" class="chip small${kp.lang === l ? ' active' : ''}" data-kp-lang="${esc(l)}" role="tab" aria-selected="${kp.lang === l}">${esc(l)}</button>`).join('')}
        </div>
        <div class="kp-display" aria-live="polite">
          <span class="kp-num${kp.input ? '' : ' empty'}">${kp.input ? esc(kp.input) : (roman ? '—' : '0')}</span>
          <span class="kp-info">${info}</span>
        </div>
        <div class="kp-grid${roman ? ' roman' : ''}">
          ${keys.map((k) => {
            if (k === '⌫') return `<button type="button" class="kp-key kp-del" data-kp="del" aria-label="Apagar">⌫</button>`;
            if (k === 'C') return `<button type="button" class="kp-key kp-clear" data-kp="clear" aria-label="Limpar">C</button>`;
            return `<button type="button" class="kp-key" data-kp-key="${k}">${k}</button>`;
          }).join('')}
        </div>
        <button type="button" class="btn primary kp-open" data-kp="open" ${cand ? '' : 'disabled'}>${cand ? `Abrir hino ${esc(cand.number)}` : 'Abrir'}</button>
      </div>`;

    back.querySelectorAll('[data-kp-lang]').forEach((b) =>
      b.addEventListener('click', () => {
        kp.lang = b.dataset.kpLang;
        kp.input = '';
        draw();
      })
    );
    back.querySelectorAll('[data-kp-key]').forEach((b) =>
      b.addEventListener('click', () => {
        if (kp.input.length < 8) kp.input += b.dataset.kpKey;
        draw();
      })
    );
    const del = back.querySelector('[data-kp="del"]');
    if (del)
      del.addEventListener('click', () => {
        kp.input = kp.input.slice(0, -1);
        draw();
      });
    const clr = back.querySelector('[data-kp="clear"]');
    if (clr)
      clr.addEventListener('click', () => {
        kp.input = '';
        draw();
      });
    back.querySelector('[data-kp="close"]').addEventListener('click', close);
    const openBtn = back.querySelector('[data-kp="open"]');
    openBtn.disabled = !cand;
    openBtn.addEventListener('click', () => {
      if (!cand) return;
      close();
      go(hymnHash(kp.lang, cand.number));
    });
  }

  function onKey(e) {
    const roman = isRoman(kp.lang);
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Enter') {
      const cand = candidate();
      if (cand) {
        e.preventDefault();
        close();
        go(hymnHash(kp.lang, cand.number));
      }
    } else if (e.key === 'Backspace') {
      kp.input = kp.input.slice(0, -1);
      draw();
    } else if (roman && /^[ivxIVXcC]$/.test(e.key)) {
      if (kp.input.length < 8) kp.input += e.key.toUpperCase();
      draw();
    } else if (!roman && /^[0-9]$/.test(e.key)) {
      if (kp.input.length < 8) kp.input += e.key;
      draw();
    }
  }

  function close() {
    document.removeEventListener('keydown', onKey);
    document.body.classList.remove('modal-open');
    back.remove();
  }

  back.addEventListener('click', (e) => {
    if (e.target === back) close();
  });
  document.addEventListener('keydown', onKey);
  draw();
  const first = back.querySelector('.kp-key');
  if (first) first.focus({ preventScroll: true });
}
