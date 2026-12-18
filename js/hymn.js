import {
  LANGS, CODE_LANG, LANG_CODE, ICON, esc, slugify, parseStanzas, isFav, setLastHymn, getFontSize, setFontSize,
  hymnHash, shareHash, temaHash, findHymn, neighbour, toast, go,
} from './core.js';

function resolve(code, num) {
  const c = decodeURIComponent(code);
  const lang = CODE_LANG[c] || (LANGS.includes(c) ? c : null);
  const n = decodeURIComponent(num);
  return { lang, num: n, hymn: lang ? findHymn(lang, n) : null };
}

export function renderMissing(root, what = 'Hino') {
  root.innerHTML = `
    <section class="missing">
      <div class="empty-ico">${ICON.search}</div>
      <h1>${esc(what)} não encontrado</h1>
      <p>O endereço pode estar incompleto ou o hino não existe nesta língua.</p>
      <a class="btn primary" href="#/">Voltar ao início</a>
    </section>`;
}

function stanzasHtml(blocks) {
  return blocks
    .map((b) => {
      if (b.kind === 'chorus') {
        return `<div class="stanza chorus">
          <div class="chorus-label"><span class="chorus-tag">Coro</span></div>
          <div class="stanza-lines">${b.lines.map((l) => `<p class="line">${esc(l)}</p>`).join('')}</div>
        </div>`;
      }
      return `<div class="stanza verse${b.number ? '' : ' cont'}">
        <span class="stanza-num" aria-hidden="${b.number ? 'false' : 'true'}">${b.number ? esc(b.number) : ''}</span>
        <div class="stanza-lines">${b.lines.map((l) => `<p class="line">${esc(l)}</p>`).join('')}</div>
      </div>`;
    })
    .join('');
}

export function renderHymn(root, code, num) {
  const { lang, num: n, hymn } = resolve(code, num);
  if (!hymn) {
    renderMissing(root, 'Hino');
    return;
  }
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  setLastHymn(lang, hymn.number);
  document.title = `${hymn.number}. ${hymn.title} — Hinário Evangélico`;

  const blocks = parseStanzas(hymn.body);
  const prev = neighbour(lang, hymn.number, -1);
  const next = neighbour(lang, hymn.number, 1);
  const fav = isFav(lang, hymn.number);
  const size = getFontSize();
  const music = hymn.music ? `<span class="pill music-pill">${ICON.music}<span>Melodia: ${esc(hymn.music)}</span></span>` : '';

  root.innerHTML = `
    <header class="hymn-bar" id="hymn-bar">
      <button type="button" class="icon-btn" data-action="back" aria-label="Voltar">${ICON.back}</button>
      <a class="icon-btn" href="#/" aria-label="Início" title="Início">${ICON.home}</a>
      <div class="bar-title">
        <span class="bar-num">${esc(hymn.number)}</span>
        <span class="bar-lang">${esc(hymn.language)}</span>
      </div>
      <div class="bar-tools">
        <button type="button" class="icon-btn star-btn${fav ? ' on' : ''}" data-action="fav" data-lang="${esc(lang)}" data-num="${esc(hymn.number)}" aria-pressed="${fav}" aria-label="${fav ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}" title="Favorito">${fav ? ICON.starFill : ICON.star}</button>
        <button type="button" class="icon-btn fs-btn" id="fs-down" aria-label="Diminuir letra" title="Diminuir letra"><span class="fs-a small">A</span><span class="fs-sign">−</span></button>
        <button type="button" class="icon-btn fs-btn" id="fs-up" aria-label="Aumentar letra" title="Aumentar letra"><span class="fs-a big">A</span><span class="fs-sign">+</span></button>
        <button type="button" class="icon-btn" data-action="theme-menu" aria-label="Tema de leitura" title="Tema">${ICON.palette}</button>
        <a class="icon-btn bar-share" href="${shareHash(lang, hymn.number)}" aria-label="Partilhar imagem" title="Partilhar imagem">${ICON.share}</a>
        <button type="button" class="icon-btn" id="focus-btn" aria-label="Modo concentração" title="Modo concentração">${ICON.focus}</button>
      </div>
    </header>

    <main class="hymn-sheet" id="conteudo">
      <div class="hymn-head">
        <a class="cat-chip" href="${temaHash(slugify(hymn.category))}">${esc(hymn.category)}</a>
        <h1 class="hymn-title">
          <span class="hymn-num">${esc(hymn.number)}</span>
          <span class="hymn-name">${esc(hymn.title)}</span>
        </h1>
        <div class="hymn-meta">
          <span class="pill lang-pill">${esc(hymn.language)}</span>
          ${music}
        </div>
        <div class="hymn-actions">
          <button type="button" class="text-btn" id="copy-link">${ICON.copy}<span>Copiar link</span></button>
          <a class="text-btn" href="${shareHash(lang, hymn.number)}">${ICON.share}<span>Partilhar imagem</span></a>
        </div>
      </div>

      <article class="hymn-body" id="hymn-body" style="--hymn-size:${size}px">
        ${stanzasHtml(blocks)}
      </article>

      <nav class="pager" aria-label="Hinos próximos">
        ${
          prev
            ? `<a class="pager-link prev${next ? '' : ' solo'}" href="${hymnHash(lang, prev.number)}" rel="prev">
                <span class="pager-ico" aria-hidden="true">${ICON.left}</span>
                <span class="pager-body">
                  <span class="pager-line"><span class="pager-dir">Anterior</span><span class="pager-num">${esc(prev.number)}</span></span>
                  <span class="pager-title">${esc(prev.title)}</span>
                </span>
              </a>`
            : ''
        }
        ${
          next
            ? `<a class="pager-link next${prev ? '' : ' solo'}" href="${hymnHash(lang, next.number)}" rel="next">
                <span class="pager-ico" aria-hidden="true">${ICON.right}</span>
                <span class="pager-body">
                  <span class="pager-line"><span class="pager-dir">Seguinte</span><span class="pager-num">${esc(next.number)}</span></span>
                  <span class="pager-title">${esc(next.title)}</span>
                </span>
              </a>`
            : ''
        }
      </nav>
      <p class="hymn-foot">Hinário Evangélico · ${esc(hymn.language)}</p>
    </main>

    <button type="button" class="focus-exit" id="focus-exit" hidden>${ICON.unfocus}<span>Sair</span></button>
  `;

  const bodyEl = root.querySelector('#hymn-body');
  const fsDown = root.querySelector('#fs-down');
  const fsUp = root.querySelector('#fs-up');
  const focusBtn = root.querySelector('#focus-btn');
  const focusExit = root.querySelector('#focus-exit');
  const bar = root.querySelector('#hymn-bar');

  function applySize(v) {
    bodyEl.style.setProperty('--hymn-size', v + 'px');
    fsDown.classList.toggle('at-limit', v <= 16);
    fsUp.classList.toggle('at-limit', v >= 76);
  }
  applySize(size);
  fsDown.addEventListener('click', () => {
    const v = setFontSize(getFontSize() - 2);
    applySize(v);
  });
  fsUp.addEventListener('click', () => {
    const v = setFontSize(getFontSize() + 2);
    applySize(v);
  });

  // favourite state sync (the toggle itself is handled globally in app.js)
  const favBtn = bar.querySelector('[data-action="fav"]');
  const onFav = () => {
    const on = isFav(lang, hymn.number);
    if (!favBtn) return;
    favBtn.classList.toggle('on', on);
    favBtn.setAttribute('aria-pressed', String(on));
    favBtn.innerHTML = on ? ICON.starFill : ICON.star;
    favBtn.setAttribute('aria-label', on ? 'Remover dos favoritos' : 'Adicionar aos favoritos');
  };
  document.addEventListener('favoriteschange', onFav);

  // copy link
  root.querySelector('#copy-link').addEventListener('click', async () => {
    const url = location.href;
    try {
      await navigator.clipboard.writeText(url);
      toast('Link copiado');
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        toast('Link copiado');
      } catch (e2) {
        toast('Não foi possível copiar o link');
      }
      ta.remove();
    }
  });

  // ---- concentration / focus mode ----
  let wakeLock = null;
  async function requestWake() {
    try {
      if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen');
    } catch (e) {
      /* sem suporte ou negado */
    }
  }
  function releaseWake() {
    try {
      if (wakeLock) wakeLock.release();
    } catch (e) {
      /* ignora */
    }
    wakeLock = null;
  }
  function setFocus(on) {
    document.body.classList.toggle('focus-mode', on);
    focusExit.hidden = !on;
    focusBtn.innerHTML = on ? ICON.unfocus : ICON.focus;
    focusBtn.setAttribute('aria-label', on ? 'Sair do modo concentração' : 'Modo concentração');
    if (on) requestWake();
    else releaseWake();
  }
  const onVisibility = () => {
    if (document.body.classList.contains('focus-mode') && document.visibilityState === 'visible' && !wakeLock) requestWake();
  };
  document.addEventListener('visibilitychange', onVisibility);
  focusBtn.addEventListener('click', () => setFocus(!document.body.classList.contains('focus-mode')));
  focusExit.addEventListener('click', () => setFocus(false));

  // ---- keyboard + swipe navigation ----
  const onKey = (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (document.body.classList.contains('modal-open')) return;
    if (e.key === 'Escape' && document.body.classList.contains('focus-mode')) {
      setFocus(false);
    } else if (e.key === 'ArrowRight' && next) {
      go(hymnHash(lang, next.number));
    } else if (e.key === 'ArrowLeft' && prev) {
      go(hymnHash(lang, prev.number));
    }
  };
  document.addEventListener('keydown', onKey);

  let tx = 0;
  let ty = 0;
  const onStart = (e) => {
    if (e.touches.length !== 1) return;
    tx = e.touches[0].clientX;
    ty = e.touches[0].clientY;
  };
  const onEnd = (e) => {
    if (e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - tx;
    const dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) < 90 || Math.abs(dx) < Math.abs(dy) * 2.2) return;
    if (dx < 0 && next) go(hymnHash(lang, next.number));
    else if (dx > 0 && prev) go(hymnHash(lang, prev.number));
  };
  bodyEl.addEventListener('touchstart', onStart, { passive: true });
  bodyEl.addEventListener('touchend', onEnd, { passive: true });

  return () => {
    document.removeEventListener('favoriteschange', onFav);
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVisibility);
    document.body.classList.remove('focus-mode', 'modal-open');
    releaseWake();
  };
}

// ===========================================================================
// Share-image studio (#/partilhar/:lang/:num)
// ===========================================================================
const SHARE_THEMES = {
  areia: { name: 'Areia', bg: '#faf8f5', bg2: '#e9dfcf', fg: '#4a3f31', soft: '#8b7355', accent: '#8b7355', chorus: '#6f8f6a', dark: false },
  sepia: { name: 'Sépia', bg: '#f4ead8', bg2: '#e2cfae', fg: '#43331f', soft: '#8a6a3c', accent: '#9c6b3f', chorus: '#6d7f4f', dark: false },
  salvia: { name: 'Sálvia', bg: '#f2f5f0', bg2: '#dbe6d6', fg: '#2f3d2c', soft: '#5e7d59', accent: '#5e7d59', chorus: '#4f7a52', dark: false },
  noite: { name: 'Noite', bg: '#15120f', bg2: '#241d15', fg: '#f4efe5', soft: '#c9a84c', accent: '#c9a84c', chorus: '#8fb98a', dark: true },
};
const SHARE_FORMATS = {
  post: { label: 'Publicação', ratio: '4:5', w: 1080, h: 1350 },
  story: { label: 'Estado', ratio: '9:16', w: 1080, h: 1920 },
  square: { label: 'Quadrado', ratio: '1:1', w: 1080, h: 1080 },
};

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function tracked(ctx, text, x, y, spacing) {
  // centred text with letter spacing (works on every browser)
  const chars = [...text];
  let total = 0;
  const widths = chars.map((c) => {
    const w = ctx.measureText(c).width;
    total += w + spacing;
    return w;
  });
  total -= spacing;
  let cx = x - total / 2;
  ctx.textAlign = 'left';
  chars.forEach((c, i) => {
    ctx.fillText(c, cx, y);
    cx += widths[i] + spacing;
  });
  ctx.textAlign = 'center';
}

function wrapLines(ctx, text, maxW) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width <= maxW || !cur) cur = t;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function layoutBlocks(ctx, blocks, indices, fs, colW) {
  // returns {items:[...], height} for a run of blocks in a column of width colW
  const fgFont = (px) => `400 ${px}px "Cormorant Garamond", Georgia, serif`;
  const chFont = (px) => `italic 500 ${px}px "Cormorant Garamond", Georgia, serif`;
  const lineH = Math.round(fs * 1.32);
  const gap = Math.round(fs * 0.72);
  const items = [];
  let y = 0;
  indices.forEach((idx, k) => {
    const b = blocks[idx];
    if (b.kind === 'chorus') {
      const lh = Math.round(fs * 0.46);
      items.push({ t: 'label', text: 'CORO', y: y + lh, size: lh });
      y += Math.round(lh * 1.7);
      ctx.font = chFont(fs);
      for (const raw of b.lines) {
        for (const l of wrapLines(ctx, raw, colW - 8)) {
          items.push({ t: 'line', text: l, y: y + fs * 0.92, font: chFont(fs), kind: 'chorus' });
          y += lineH;
        }
      }
    } else {
      ctx.font = fgFont(fs);
      const prefix = b.number ? `${b.number}. ` : '';
      const pw = prefix ? ctx.measureText(prefix).width : 0;
      b.lines.forEach((raw, li) => {
        ctx.font = fgFont(fs);
        if (li === 0 && prefix) {
          const wrapped = wrapLines(ctx, raw, colW - pw);
          wrapped.forEach((l, wi) => {
            items.push({ t: 'line', text: l, y: y + fs * 0.92, font: fgFont(fs), kind: 'verse', prefix: wi === 0 ? prefix : '', pw: wi === 0 ? pw : 0 });
            y += lineH;
          });
        } else {
          for (const l of wrapLines(ctx, raw, colW)) {
            items.push({ t: 'line', text: l, y: y + fs * 0.92, font: fgFont(fs), kind: 'verse' });
            y += lineH;
          }
        }
      });
    }
    if (k < indices.length - 1) y += gap;
  });
  return { items, height: y };
}

function fitPlan(ctx, blocks, selected, fsStart, fsMin, colW, gap, availH, cols) {
  // shrink the font until the stanzas fit; with cols > 1 fill each column greedily
  for (let fs = fsStart; fs >= fsMin; fs -= 2) {
    if (cols === 1) {
      const lay = layoutBlocks(ctx, blocks, selected, fs, colW);
      if (lay.height <= availH) return { fs, colW, gap: 0, columns: [lay] };
      continue;
    }
    const columns = [];
    let start = 0;
    let ok = true;
    while (start < selected.length) {
      if (columns.length >= cols) {
        ok = false;
        break;
      }
      let best = null;
      for (let end = start + 1; end <= selected.length; end++) {
        const lay = layoutBlocks(ctx, blocks, selected.slice(start, end), fs, colW);
        if (lay.height > availH) break;
        best = { items: lay.items, height: lay.height, end };
      }
      if (!best) {
        ok = false;
        break;
      }
      columns.push(best);
      start = best.end;
    }
    if (ok) return { fs, colW, gap, columns };
  }
  return null;
}

function drawShare(canvas, hymn, blocks, selected, themeId, fmtId) {
  const T = SHARE_THEMES[themeId];
  const F = SHARE_FORMATS[fmtId];
  const w = F.w;
  const h = F.h;
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'center';

  // background + glow + faint speckles
  let g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, T.bg);
  g.addColorStop(1, T.bg2);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  g = ctx.createRadialGradient(w / 2, h * 0.34, 30, w / 2, h * 0.34, h * 0.66);
  g.addColorStop(0, hexA(T.accent, T.dark ? 0.2 : 0.11));
  g.addColorStop(1, hexA(T.accent, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  let seed = 20260118;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  ctx.fillStyle = hexA(T.fg, 0.055);
  for (let i = 0; i < 150; i++) {
    ctx.beginPath();
    ctx.arc(rnd() * w, rnd() * h, 0.7 + rnd() * 1.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // double frame
  roundRect(ctx, 34, 34, w - 68, h - 68, 30);
  ctx.strokeStyle = hexA(T.accent, 0.55);
  ctx.lineWidth = 3;
  ctx.stroke();
  roundRect(ctx, 52, 52, w - 104, h - 104, 20);
  ctx.strokeStyle = hexA(T.accent, 0.26);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const cx = w / 2;
  const compact = fmtId === 'square';
  const top = compact ? 92 : fmtId === 'story' ? 178 : 136;
  const numFs = compact ? 96 : 112;
  const numBase = top + (compact ? 100 : 116);

  // language
  ctx.fillStyle = T.soft;
  ctx.font = '600 24px Karla, "Segoe UI", sans-serif';
  tracked(ctx, hymn.language.toUpperCase(), cx, top, 6);

  // number
  ctx.fillStyle = T.fg;
  ctx.font = `600 ${numFs}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText(hymn.number, cx, numBase);

  // title (auto-fit up to 3 lines)
  let ty = numBase + (compact ? 24 : 30);
  let titleFs = compact ? 46 : 54;
  let titleLines = [];
  const titleMin = compact ? 32 : 36;
  for (; titleFs >= titleMin; titleFs -= 2) {
    ctx.font = `600 ${titleFs}px "Cormorant Garamond", Georgia, serif`;
    titleLines = wrapLines(ctx, hymn.title, w - (compact ? 260 : 220));
    if (titleLines.length <= (compact ? 2 : 3)) break;
  }
  ctx.fillStyle = T.fg;
  const tLineH = Math.round(titleFs * 1.14);
  for (const l of titleLines) {
    ty += tLineH;
    ctx.fillText(l, cx, ty - Math.round(titleFs * 0.18));
  }
  ty += 10;

  // divider: line – diamond – line
  const dy = ty + 26;
  ctx.strokeStyle = hexA(T.accent, 0.6);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 210, dy);
  ctx.lineTo(cx - 24, dy);
  ctx.moveTo(cx + 24, dy);
  ctx.lineTo(cx + 210, dy);
  ctx.stroke();
  ctx.fillStyle = T.accent;
  ctx.beginPath();
  ctx.moveTo(cx, dy - 9);
  ctx.lineTo(cx + 9, dy);
  ctx.lineTo(cx, dy + 9);
  ctx.lineTo(cx - 9, dy);
  ctx.closePath();
  ctx.fill();

  // stanzas, auto-fit (single column, then two columns for very long selections)
  const footerY = h - (compact ? 104 : 112);
  const availTop = dy + 44;
  const availH = footerY - 58 - availTop;
  const baseFs = compact ? 42 : fmtId === 'story' ? 50 : 46;
  let plan = fitPlan(ctx, blocks, selected, baseFs, 22, w - 232, 0, availH, 1);
  if (!plan || plan.fs < (fmtId === 'story' ? 28 : 24)) {
    const g2 = 44;
    const cw2 = Math.round((w - 184 - g2) / 2);
    const p2 = fitPlan(ctx, blocks, selected, 36, 16, cw2, g2, availH, 2);
    if (p2 && (!plan || p2.fs > plan.fs)) plan = p2;
  }
  if ((!plan || plan.fs < 24) && fmtId !== 'story') {
    const g3 = 36;
    const cw3 = Math.round((w - 184 - g3 * 2) / 3);
    const p3 = fitPlan(ctx, blocks, selected, 32, 13, cw3, g3, availH, 3);
    if (p3 && (!plan || p3.fs > plan.fs)) plan = p3;
  }
  if (!plan) plan = { fs: 13, colW: w - 232, gap: 0, columns: [layoutBlocks(ctx, blocks, selected, 13, w - 232)] };
  const colGap = plan.gap;
  const nCols = plan.columns.length;
  const leftMargin = nCols > 1 ? Math.round((w - (plan.colW * nCols + colGap * (nCols - 1))) / 2) : 116;
  const maxH = Math.max(...plan.columns.map((c) => c.height));
  const extra = Math.max(0, availH - maxH);
  const offsetY = availTop + Math.min(extra * 0.3, 48);

  ctx.save();
  ctx.beginPath();
  ctx.rect(leftMargin - 12, availTop - 10, w - 2 * (leftMargin - 12), availH + 18);
  ctx.clip();
  plan.columns.forEach((col, ci) => {
    const x0 = leftMargin + ci * (plan.colW + colGap);
    for (const it of col.items) {
      const y = offsetY + it.y;
      if (it.t === 'label') {
        ctx.fillStyle = T.chorus;
        ctx.font = `700 ${Math.round(it.size)}px Karla, "Segoe UI", sans-serif`;
        ctx.textAlign = 'left';
        trackedLeft(ctx, it.text, x0 + 4, y, 4);
      } else if (it.kind === 'chorus') {
        ctx.fillStyle = T.chorus;
        ctx.font = it.font;
        ctx.textAlign = 'left';
        ctx.fillText(it.text, x0 + 4, y);
      } else {
        ctx.fillStyle = T.fg;
        ctx.font = it.font;
        ctx.textAlign = 'left';
        if (it.prefix) {
          ctx.fillStyle = T.accent;
          ctx.fillText(it.prefix, x0, y);
          ctx.fillStyle = T.fg;
          ctx.fillText(it.text, x0 + it.pw, y);
        } else {
          ctx.fillText(it.text, x0, y);
        }
      }
    }
  });
  ctx.restore();
  ctx.textAlign = 'center';

  // footer
  ctx.fillStyle = T.soft;
  ctx.font = '500 20px Karla, "Segoe UI", sans-serif';
  tracked(ctx, 'HINÁRIO EVANGÉLICO · IECA', cx, footerY + 16, 3);
  ctx.fillStyle = hexA(T.accent, 0.8);
  ctx.beginPath();
  ctx.arc(cx, footerY + 42, 3.2, 0, Math.PI * 2);
  ctx.fill();
}

function trackedLeft(ctx, text, x, y, spacing) {
  let cx = x;
  for (const c of [...text]) {
    ctx.fillText(c, cx, y);
    cx += ctx.measureText(c).width + spacing;
  }
}

function shareText(hymn) {
  const cat = hymn.category ? ` _(${hymn.category})_` : '';
  const body = hymn.body.trim().replace(/^Coro:\s*$/gim, '_*Coro:*_');
  return `*${hymn.number}. ${hymn.title}*${cat}\n\n${body}\n\n— Hinário Evangélico (${hymn.language})`;
}

export function renderShare(root, code, num) {
  const { lang, num: n, hymn } = resolve(code, num);
  if (!hymn) {
    renderMissing(root, 'Hino');
    return;
  }
  document.title = `Partilhar ${hymn.number}. ${hymn.title} — Hinário Evangélico`;
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  const blocks = parseStanzas(hymn.body);
  const state = {
    theme: 'areia',
    format: 'post',
    selected: new Set(blocks.map((_, i) => i)),
    file: null,
  };
  const labelOf = (b, i) => {
    if (b.kind === 'chorus') return 'Coro';
    if (b.number) return `Estrofe ${b.number}`;
    const prev = blocks[i - 1];
    return prev && prev.kind === 'verse' && !b.number ? 'Continuação' : `Estrofe ${i + 1}`;
  };

  root.innerHTML = `
    <header class="appbar simple">
      <a class="icon-btn" href="${hymnHash(lang, hymn.number)}" aria-label="Voltar ao hino">${ICON.back}</a>
      <a class="icon-btn" href="#/" aria-label="Início" title="Início">${ICON.home}</a>
      <div class="appbar-title">Partilhar <span>${esc(hymn.number)}. ${esc(hymn.title)}</span></div>
    </header>
    <main class="share-view" id="conteudo">
      <div class="share-stage">
        <div class="share-frame"><canvas id="share-canvas" role="img" aria-label="Pré-visualização da imagem do hino ${esc(hymn.number)}"></canvas></div>
      </div>
      <div class="share-controls">
        <div class="ctl">
          <span class="ctl-label">Tema</span>
          <div class="swatches" id="sw-themes" role="radiogroup" aria-label="Tema da imagem">
            ${Object.entries(SHARE_THEMES).map(([id, t]) => `<button type="button" role="radio" class="swatch${id === state.theme ? ' active' : ''}" data-theme="${id}" aria-checked="${id === state.theme}"><span class="sw-dot" style="background:linear-gradient(135deg, ${t.bg} 0 50%, ${t.accent} 50% 100%)"></span><span>${t.name}</span></button>`).join('')}
          </div>
        </div>
        <div class="ctl">
          <span class="ctl-label">Formato</span>
          <div class="chips" id="sw-formats" role="radiogroup" aria-label="Formato">
            ${Object.entries(SHARE_FORMATS).map(([id, f]) => `<button type="button" role="radio" class="chip${id === state.format ? ' active' : ''}" data-format="${id}" aria-checked="${id === state.format}">${f.label} <small>${f.ratio}</small></button>`).join('')}
          </div>
        </div>
        <div class="ctl">
          <span class="ctl-label">Estrofes</span>
          <div class="chips wrap" id="sw-stanzas">
            ${blocks.map((b, i) => `<button type="button" class="chip togglable${state.selected.has(i) ? ' active' : ''}" data-stanza="${i}" aria-pressed="${state.selected.has(i)}">${labelOf(b, i)}</button>`).join('')}
          </div>
        </div>
        <div class="share-actions">
          <button type="button" class="btn primary" id="sh-download">${ICON.down}<span>Descarregar imagem</span></button>
          <button type="button" class="btn ghost" id="sh-share" hidden>${ICON.share}<span>Partilhar</span></button>
          <button type="button" class="btn ghost" id="sh-text">${ICON.copy}<span>Copiar texto</span></button>
        </div>
        <p class="hint">${ICON.info}<span>A imagem é criada no teu dispositivo, sem precisar de internet.</span></p>
      </div>
    </main>`;

  const canvas = root.querySelector('#share-canvas');
  const dlBtn = root.querySelector('#sh-download');
  const nShare = root.querySelector('#sh-share');
  const note = root.querySelector('.hint');

  function redraw() {
    drawShare(canvas, hymn, blocks, [...state.selected].sort((a, b) => a - b), state.theme, state.format);
    const none = state.selected.size === 0;
    dlBtn.disabled = none;
    nShare.disabled = none;
    canvas.toBlob((blob) => {
      if (!blob) return;
      state.file = new File([blob], `hino-${LANG_CODE[lang] || 'hino'}-${hymn.number}.png`, { type: 'image/png' });
      const canShare = !!(navigator.canShare && navigator.canShare({ files: [state.file] }));
      nShare.hidden = !canShare;
    }, 'image/png');
  }

  // (re)draw once web fonts are ready so canvas uses the real typefaces
  const ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  const loaders = [
    document.fonts ? document.fonts.load('600 54px "Cormorant Garamond"', hymn.title) : null,
    document.fonts ? document.fonts.load('400 46px "Cormorant Garamond"', 'abcdefghijklmnopqrstuvwxyz ãõçéêíóúâôà') : null,
    document.fonts ? document.fonts.load('italic 500 46px "Cormorant Garamond"', 'Coro abc') : null,
    document.fonts ? document.fonts.load('600 24px Karla', 'HINÁRIO') : null,
  ].filter(Boolean);
  Promise.all([ready, ...loaders]).then(redraw, redraw);
  redraw();

  root.querySelector('#sw-themes').addEventListener('click', (e) => {
    const b = e.target.closest('[data-theme]');
    if (!b) return;
    state.theme = b.dataset.theme;
    root.querySelectorAll('#sw-themes .swatch').forEach((s) => {
      const on = s.dataset.theme === state.theme;
      s.classList.toggle('active', on);
      s.setAttribute('aria-checked', String(on));
    });
    redraw();
  });
  root.querySelector('#sw-formats').addEventListener('click', (e) => {
    const b = e.target.closest('[data-format]');
    if (!b) return;
    state.format = b.dataset.format;
    root.querySelectorAll('#sw-formats .chip').forEach((s) => {
      const on = s.dataset.format === state.format;
      s.classList.toggle('active', on);
      s.setAttribute('aria-checked', String(on));
    });
    redraw();
  });
  root.querySelector('#sw-stanzas').addEventListener('click', (e) => {
    const b = e.target.closest('[data-stanza]');
    if (!b) return;
    const i = Number(b.dataset.stanza);
    const on = !state.selected.has(i);
    if (on) state.selected.add(i);
    else state.selected.delete(i);
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
    redraw();
  });

  dlBtn.addEventListener('click', () => {
    if (!state.file) return;
    const url = URL.createObjectURL(state.file);
    const a = document.createElement('a');
    a.href = url;
    a.download = state.file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast('Imagem guardada');
  });
  nShare.addEventListener('click', async () => {
    if (!state.file) return;
    try {
      await navigator.share({ files: [state.file], title: `${hymn.number}. ${hymn.title}`, text: shareText(hymn) });
    } catch (e) {
      if (e && e.name !== 'AbortError') toast('Não foi possível partilhar');
    }
  });
  root.querySelector('#sh-text').addEventListener('click', async () => {
    const txt = shareText(hymn);
    try {
      await navigator.clipboard.writeText(txt);
      toast('Texto copiado');
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = txt;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        toast('Texto copiado');
      } catch (e2) {
        toast('Não foi possível copiar o texto');
      }
      ta.remove();
    }
  });
}
