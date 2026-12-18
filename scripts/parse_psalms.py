# -*- coding: utf-8 -*-
"""Extracts the responsive psalms printed in the other languages (PDF pp. 317-325, 379-383, 418-422, 454-458, 490-494)."""
import json
import os
import re
import unicodedata

import pymupdf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = r"C:\Users\danil\Downloads\toaz.info-hinario-evangelico-completo-pr_4f7bd277129f3e44a61f2a6e56d2584b.pdf"
doc = pymupdf.open(PDF)

SPEC = {
    'Umbundu': (317, 325, r'^OSAMO (\d+)\s*$'),
    'Ngangela': (379, 383, r'^SAMO (\d+)\s*$'),
    'Cokwe': (418, 422, r'^MIASO (\d+)\s*$'),
    'Kimbundu': (454, 458, r'^JIS\u00c1LAMU (\d+)\s*$'),
    'Fiote': (490, 494, r'^NKUNGA (\d+)\s*$'),
}


def page_lines(pno):
    raw = doc[pno].get_text().split('\n')
    if raw and raw[-1] == '':
        raw.pop()
    raw = [l for l in raw if l.strip() != str(pno + 1)]
    while raw and not raw[0].strip():
        raw.pop(0)
    ended_blank = False
    while raw and not raw[-1].strip():
        raw.pop()
        ended_blank = True
    return raw, ended_blank


out = {}
for lang, (a, b, head_re) in SPEC.items():
    paras = []  # list of (kind, text) kind in {'text','head','other'}
    cur = []

    def flush():
        global cur
        if cur:
            paras.append(('text', re.sub(r'\s+', ' ', ' '.join(cur)).strip()))
            cur = []

    for pno in range(a - 1, b):
        lines, ended_blank = page_lines(pno)
        for l in lines:
            s = l.strip()
            if not s:
                flush()
            elif re.match(head_re, s):
                flush()
                paras.append(('head', s))
            else:
                cur.append(s)
        if ended_blank:
            flush()
    flush()

    hymns = {}
    order = []
    cur_ps = None
    intro = []
    for kind, text in paras:
        if kind == 'head':
            m = re.match(head_re, text)
            cur_ps = m.group(1)
            hymns[cur_ps] = {'heading': text, 'paras': []}
            order.append(cur_ps)
        elif cur_ps is None:
            intro.append(text)
        else:
            hymns[cur_ps]['paras'].append(text)
    out[lang] = {'intro': intro, 'order': order, 'psalms': hymns}
    print(lang, 'intro paras:', len(intro), 'psalms:', order, [len(hymns[k]['paras']) for k in order])


def norm(s):
    s = unicodedata.normalize('NFD', s)
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn').lower()
    return re.findall(r'[a-z0-9\u0254\u025b\u1ebd\u1eBD]+', s)


# Validate against the text that leaked into the last hymn body on the site
site = json.load(open(os.path.join(ROOT, 'extracted/block_0_395468.json'), encoding='utf-8'))
LAST = {'Umbundu': ('372', 'ELUNGULO'), 'Ngangela': ('85', 'VISAMO VIAKULIKUANIA'), 'Cokwe': ('60', 'MIASO YA KU LIKWANYA'),
        'Kimbundu': ('49', 'JIS\u00c1LAMO'), 'Fiote': ('45', 'MIKUNGA')}
for lang, (num, marker) in LAST.items():
    h = next(x for x in site if x['language'] == lang and x['number'] == num)
    body = h['body']
    pos = body.find(marker)
    region = body[pos:]
    stop = re.search(r'\n(\u00cdNDICE|MEZI A KU LIVANGA|NZILA NZINTETE)', region)
    if stop:
        region = region[:stop.start()]
    rtoks = norm(region)
    i = 0
    for pn in out[lang]['order']:
        ptoks = norm(' '.join(out[lang]['psalms'][pn]['paras']))
        # check ptoks appear in order within region (greedy)
        j = i
        ok = True
        for t in ptoks:
            while j < len(rtoks) and rtoks[j] != t:
                j += 1
            if j >= len(rtoks):
                ok = False
                break
            j += 1
        if not ok:
            print('  MISMATCH', lang, pn, 'pdf tokens', len(ptoks), 'remaining region', len(rtoks) - i)
        else:
            i = j
    print(lang, 'validated; region tokens', len(rtoks), 'consumed through', i)

json.dump(out, open(os.path.join(ROOT, 'extracted/psalms_other_langs.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
