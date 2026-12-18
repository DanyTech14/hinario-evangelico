# -*- coding: utf-8 -*-
import json
import re
import sys
import unicodedata
from difflib import SequenceMatcher

import pymupdf

PDF = r"C:\Users\danil\Downloads\toaz.info-hinario-evangelico-completo-pr_4f7bd277129f3e44a61f2a6e56d2584b.pdf"
doc = pymupdf.open(PDF)

SECTIONS = {
    'Português': (30, 152),
    'Umbundu': (196, 316),
    'Ngangela': (343, 378),
    'Cokwe': (391, 424),
    'Kimbundu': (429, 459),
    'Fiote': (465, 494),
    'Kikongo': (500, 516),
    'Kwanyama': (522, 538),
}

def lines_for(a, b):
    out = []
    for pno in range(a - 1, b):
        for l in doc[pno].get_text().split('\n'):
            s = l.strip()
            if s == '' or s == str(pno + 1):
                continue
            out.append(s)
    return out


def parse_section(a, b):
    lines = lines_for(a, b)
    # find headers
    marks = []
    i = 0
    n = len(lines)
    while i < n:
        l = lines[i]
        m = re.match(r'^(\d{1,3})\.?\s*(.*)$', l)
        if m:
            num = int(m.group(1))
            rest = m.group(2).strip()
            if rest.startswith('('):
                marks.append((i, num, rest))
                i += 1
                continue
            if rest == '':
                marks.append((i, num, ''))
                i += 1
                continue
        i += 1
    hymns = {}
    for k, (idx, num, music) in enumerate(marks):
        end = marks[k + 1][0] if k + 1 < len(marks) else len(lines)
        # music ref may continue on subsequent lines until closing )
        j = idx + 1
        music_full = music
        if not music and j < end and lines[j].startswith('('):
            music_full = lines[j]
            j += 1
        while music_full.startswith('(') and music_full.count('(') > music_full.count(')') and j < end and not re.match(r'^\d+\.', lines[j]) and lines[j].strip():
            music_full += ' ' + lines[j]
            j += 1
        body = lines[j:end]
        hymns.setdefault(num, []).append({'music': music_full, 'body': body})
    return hymns


def norm(s):
    s = unicodedata.normalize('NFD', s)
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    s = s.lower()
    s = re.sub(r'[^a-z0-9]+', ' ', s)
    return s.strip()


site = json.load(open('extracted/block_0_395468.json', encoding='utf-8'))
by_lang = {}
for h in site:
    by_lang.setdefault(h['language'], {})[h['number']] = h

report = {}
for lang, (a, b) in SECTIONS.items():
    hymns = parse_section(a, b)
    site_l = by_lang[lang]
    nums = sorted(hymns)
    print(f'== {lang}: parsed {len(nums)} unique numbers (dups: {[k for k in hymns if len(hymns[k])>1][:10]}), site {len(site_l)}')
    miss_in_pdf = [n for n in site_l if int(n) not in hymns] if lang not in ('Adicionais (PT/Umbundu)',) else []
    print('   missing in pdf:', miss_in_pdf[:20])
    missing_site = [n for n in nums if str(n) not in site_l]
    print('   missing on site:', missing_site[:20])
    diffs = []
    for n in nums:
        h = site_l.get(str(n))
        if not h:
            continue
        pdfbody = ' '.join(hymns[n][0]['body'])
        pn = norm(pdfbody)
        sn = norm(h['title'] + ' ' + h['body'])
        ratio = SequenceMatcher(None, pn, sn).ratio()
        # coverage: how much of site tokens appear in pdf
        stoks = norm(h['body']).split()
        ptoks = set(pn.split())
        cov = sum(1 for t in stoks if t in ptoks) / max(1, len(stoks))
        if ratio < 0.93 or cov < 0.95:
            diffs.append((n, round(ratio, 3), round(cov, 3), len(pn), len(sn)))
    print(f'   diffs: {len(diffs)}')
    for d in sorted(diffs, key=lambda x: x[2])[:15]:
        print('     ', d)
    report[lang] = {'hymns': {str(k): v for k, v in hymns.items()}, 'diffs': diffs}

json.dump(report, open('extracted/pdf_parsed.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
