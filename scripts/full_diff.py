# -*- coding: utf-8 -*-
import difflib
import json
import re
import unicodedata

site = json.load(open('extracted/block_0_395468.json', encoding='utf-8'))
r = json.load(open('extracted/pdf_parsed.json', encoding='utf-8'))
by_lang = {}
for h in site:
    by_lang.setdefault(h['language'], {})[h['number']] = h


def norm_tokens(s):
    s = unicodedata.normalize('NFD', s)
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn').lower()
    return [t for t in s.split() if t not in ('coro:', 'coro')]


tot = 0
for lang, sec in r.items():
    for num, arr in sec['hymns'].items():
        h = by_lang.get(lang, {}).get(num)
        if not h:
            continue
        pw = norm_tokens(' '.join(arr[0]['body']))
        sw = norm_tokens(h['title'] + ' ' + h['body'])
        sm = difflib.SequenceMatcher(None, sw, pw, autojunk=False)
        ins = []  # tokens in PDF not in site
        dele = []  # tokens in site not in PDF
        for tag, i1, i2, j1, j2 in sm.get_opcodes():
            if tag == 'insert':
                ins.extend(pw[j1:j2])
            elif tag == 'delete':
                dele.extend(sw[i1:i2])
            elif tag == 'replace':
                ins.extend(pw[j1:j2])
                dele.extend(sw[i1:i2])
        # ignore pure-ordering artifacts: only report if many tokens
        if len(ins) >= 3 or len(dele) >= 12:
            tot += 1
            print(f'{lang} {num}: +PDF[{len(ins)}] {" ".join(ins)[:130]} | -SITE[{len(dele)}] {" ".join(dele)[:130]}')
print('total flagged', tot)
