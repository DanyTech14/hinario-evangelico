# -*- coding: utf-8 -*-
"""Extracts the non-Portuguese liturgies (invocatórias, litanias and the Umbundu Credo)
from extracted/pdf_text.txt into extracted/liturgia_other_langs.json."""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = open(os.path.join(ROOT, 'extracted/pdf_text.txt'), encoding='utf-8').read()

PAGES = {}
_markers = list(re.finditer(r'===== PAGE (\d+) =====', RAW))
for _i, _m in enumerate(_markers):
    _end = _markers[_i + 1].start() if _i + 1 < len(_markers) else len(RAW)
    PAGES[int(_m.group(1))] = RAW[_m.end():_end]

# speaker label aliases -> canonical label (typos / abbreviations found in the print)
SPEAKERS = {
    'Umbundu': {'Usongui': 'Usongui', 'Usong': 'Usongui', 'Ekongelo': 'Ekongelo'},
    'Ngangela': {'Ntuame': 'Ntuame', 'Mbunga': 'Mbunga', 'Ntuame na Mbunga': 'Ntuame na Mbunga'},
    'Cokwe': {
        'Kasongweji': 'Kasongweji', 'Ksongweji': 'Kasongweji',
        'Chikungulwila': 'Chikungulwila',
        'Kasong. / Chikung.': 'Kasongweji / Chikungulwila',
    },
    'Kimbundu': {
        'Mutumini': 'Mutumini', 'Mitumini': 'Mutumini', 'Kionge': 'Kionge',
        'Mutumini / Kionge': 'Mutumini / Kionge',
    },
    'Fiote': {
        'Ntuadisi': 'Ntuadisi', 'Ntuadiki': 'Ntuadisi', 'Dibundu': 'Dibundu',
        'Ntuadisi-Dibundu': 'Ntuadisi / Dibundu',
    },
}

CONFIG = {
    'Umbundu': {
        'inv_pages': list(range(179, 184)), 'inv_container': 'AKOVONGO', 'inv_max': 183,
        'lit_pages': list(range(183, 196)), 'lit_container': 'OLONOHA', 'lit_prefix': 'ONOHA ',
        'credo': {'page': 326, 'heading': 'OHUMINHO YOKU TAVA', 'title': 'Ohuminyo Yoku Tava'},
    },
    'Ngangela': {
        'inv_pages': [340, 341], 'inv_container': 'MITAMBI', 'inv_max': 341,
        'lit_pages': list(range(342, 351)), 'lit_container': 'ZINOHA', 'lit_prefix': 'NOHA ',
    },
    'Cokwe': {
        'inv_pages': [], 'inv_container': None, 'inv_max': 390,
        'lit_pages': list(range(390, 398)), 'lit_container': 'MALIJI', 'lit_prefix': 'LIJI ',
    },
    'Kimbundu': {
        'inv_pages': [], 'inv_container': None, 'inv_max': 428,
        'lit_pages': list(range(428, 436)), 'lit_container': 'MISAMBU', 'lit_prefix': 'MUSAMBU ',
    },
    'Fiote': {
        'inv_pages': [464, 465, 466], 'inv_container': 'MBOMBODOLO', 'inv_max': 466,
        'lit_pages': list(range(466, 474)), 'lit_container': None, 'lit_prefix': 'NSAMBU ',
    },
}

SENT_END = re.compile(r'[.!?:;»”"\)]\s*$')
MARKER = re.compile(r'^[_ ]*[xo0]{2,}[_ ]*$', re.I)
MARK_TAIL = re.compile(r'\s*_{2,}\s*[xo0]{2,}\s*_{2,}\s*$', re.I)


def norm(s):
    return ' '.join(s.split())


def join_lines(lines):
    out = ''
    for ln in lines:
        l = norm(ln)
        if not l:
            continue
        if not out:
            out = l
        elif out.endswith('\u2013') or out.endswith('\u2014'):
            out += ' ' + l
        elif out.endswith('-'):
            out += l
        else:
            out += ' ' + l
    return out


def page_paragraphs(pg):
    lines = PAGES[pg].split('\n')
    paras, cur, started = [], [], False
    for ln in lines:
        s = ln.strip()
        if not started:
            if not s:
                continue
            started = True
            if re.fullmatch(r'\d{1,3}', s):
                continue
        if not s:
            if cur:
                paras.append(cur)
                cur = []
        else:
            cur.append(ln)
    if cur:
        paras.append(cur)
    return [join_lines(p) for p in paras]


def is_upper(text):
    letters = [c for c in text if c.isalpha()]
    return bool(letters) and sum(c.isupper() for c in letters) / len(letters) > 0.85


def is_inv_heading(t):
    if len(t) > 70:
        return False
    if is_upper(t):
        return True
    return bool(re.search(r'\((?:do|da|de)\s+[A-Za-zÀ-ÿ]+\)\s*$', t))


def speaker_matcher(lang):
    aliases = sorted(SPEAKERS[lang], key=len, reverse=True)
    return re.compile(r'^(' + '|'.join(re.escape(a) for a in aliases) + r')(?:\s*:\s*|\s*\.\s+)(.*)$')


def collect(pages, speaker_re):
    """Paragraphs in reading order. A paragraph cut by a page break (no sentence end,
    next page starts mid-sentence) is joined back."""
    paras = []
    for pg in pages:
        for i, text in enumerate(page_paragraphs(pg)):
            if (
                i == 0
                and paras
                and paras[-1]['text']
                and not SENT_END.search(paras[-1]['text'])
                and not re.match(r'^\d+\.\s', text)
                and not speaker_re.match(text)
                and not is_upper(text)
            ):
                paras[-1]['text'] = join_lines([paras[-1]['text'], text])
                continue
            paras.append({'page': pg, 'text': text})
    # printed end-of-section ornaments ("______xXx______") sometimes run into the last line
    out = []
    for p in paras:
        m = MARK_TAIL.search(p['text'])
        if m:
            before = p['text'][:m.start()].rstrip()
            if before:
                out.append({'page': p['page'], 'text': before})
            out.append({'page': p['page'], 'text': m.group(0).strip()})
        else:
            out.append(p)
    return out


def parse_lang(lang, cfg):
    speaker_re = speaker_matcher(lang)
    aliases = SPEAKERS[lang]
    result = {'invocatorias': [], 'litanias': []}

    # ---- invocatórias ----
    if cfg['inv_pages']:
        items = []
        heading = None
        cur = None
        for p in collect(cfg['inv_pages'], speaker_re):
            t = p['text']
            if MARKER.match(t) or p['page'] > cfg['inv_max']:
                break
            if t == cfg['inv_container'] or t.startswith(cfg['inv_container'] + ' '):
                continue
            if speaker_re.match(t) or (t.startswith(cfg['lit_prefix']) and is_upper(t)):
                break
            m = re.match(r'^(\d+)\.\s*(.*)$', t)
            if m:
                cur = {'number': int(m.group(1)), 'heading': heading, 'text': m.group(2).strip()}
                items.append(cur)
                continue
            if is_inv_heading(t):
                heading = t
                cur = None
                continue
            if cur is not None:
                cur['text'] = join_lines([cur['text'], t])
            else:
                print(f'  [{lang}] inv stray: {t[:80]!r}')
        for i, it in enumerate(items, 1):
            if it['number'] != i:
                print(f'  [{lang}] inv renumber {it["number"]} -> {i}')
                it['number'] = i
        result['invocatorias'] = items

    # ---- litanias ----
    litanias = []
    cur = None
    heading_mode = False
    for p in collect(cfg['lit_pages'], speaker_re):
        t = p['text']
        if MARKER.match(t):
            if cur is not None and cur['body']:
                litanias.append(cur)
            cur = None
            heading_mode = False
            continue
        if t in (cfg['lit_container'], cfg['inv_container'], cfg['lit_prefix'].strip()):
            continue
        if t.startswith(cfg['lit_prefix']) and is_upper(t[:20]):
            if cur is not None and cur['body']:
                litanias.append(cur)
            cur = {'title': t, 'body': []}
            heading_mode = True
            continue
        if cur is not None and heading_mode and is_upper(t) and len(t) < 70 and not speaker_re.match(t):
            cur['title'] = join_lines([cur['title'], t])
            continue
        heading_mode = False
        m = speaker_re.match(t)
        if m:
            if cur is None:
                print(f'  [{lang}] lit stray speaker before heading: {t[:80]!r}')
                continue
            cur['body'].append([aliases[m.group(1)], m.group(2).strip()])
        elif cur is not None and cur['body']:
            # continuation of the previous paragraph (page break / wrap)
            cur['body'][-1][1] = join_lines([cur['body'][-1][1], t])
        else:
            print(f'  [{lang}] lit stray para: {t[:100]!r} p{p["page"]}')
    if cur is not None and cur['body']:
        litanias.append(cur)

    result['litanias'] = [
        {
            'number': i,
            'title': lt['title'].strip(),
            'body': '\n\n'.join(f'{label}: {text}' for label, text in lt['body']),
        }
        for i, lt in enumerate(litanias, 1)
    ]

    # ---- credo ----
    if cfg.get('credo'):
        cr = cfg['credo']
        pps = page_paragraphs(cr['page'])
        idx = next((i for i, t in enumerate(pps) if cr['heading'] in t), None)
        assert idx is not None, (lang, cr['heading'], pps)
        body_paras = [t.strip() for t in pps[idx + 1:] if t.strip() and 'OHUMINHO' not in t]
        result['credo'] = {'title': cr['title'], 'body': '\n\n'.join(body_paras)}
    return result


def main():
    full = {lang: parse_lang(lang, cfg) for lang, cfg in CONFIG.items()}
    for lang, d in full.items():
        print(f'{lang}: inv={len(d["invocatorias"])} lit={len(d["litanias"])} credo={"credo" in d}')
        if '--diag' in sys.argv:
            for it in d['invocatorias']:
                print(f'  INV {it["number"]} [{it["heading"]}] {it["text"][:70]!r} ... {it["text"][-40:]!r}')
            for lt in d['litanias']:
                print(f'  LIT {lt["number"]}: {lt["title"]!r} ({len(lt["body"])} chars)')
                print(f'       start: {lt["body"][:90]!r}')
                print(f'       end:   {lt["body"][-90:]!r}')
            if 'credo' in d:
                print(f'  CREDO: {d["credo"]["title"]!r} -> {d["credo"]["body"][:100]!r} ... {d["credo"]["body"][-50:]!r}')
    if '--diag' in sys.argv:
        return
    json.dump(full, open(os.path.join(ROOT, 'extracted/liturgia_other_langs.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('wrote extracted/liturgia_other_langs.json')


if __name__ == '__main__':
    main()
