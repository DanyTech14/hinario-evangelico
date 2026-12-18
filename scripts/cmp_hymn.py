# -*- coding: utf-8 -*-
import difflib
import json
import sys
import unicodedata

r = json.load(open('extracted/pdf_parsed.json', encoding='utf-8'))
site = json.load(open('extracted/block_0_395468.json', encoding='utf-8'))
by_lang = {}
for h in site:
    by_lang.setdefault(h['language'], {})[h['number']] = h


def norm_tokens(s):
    s = unicodedata.normalize('NFD', s)
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    s = s.lower()
    return s.split()


lang = sys.argv[1]
nums = sys.argv[2:]
for num in nums:
    site_h = by_lang[lang].get(num)
    pdf_h = r[lang]['hymns'].get(num, [{}])[0]
    print(f'######## {lang} {num} (music: {pdf_h.get("music", "")})')
    if site_h:
        print('SITE TITLE:', site_h['title'], '| cat:', site_h['category'], '| bodylen', len(site_h['body']))
    sw = norm_tokens(site_h['title'] + ' ' + site_h['body']) if site_h else []
    pw = norm_tokens(' '.join(pdf_h.get('body', [])))
    sm = difflib.SequenceMatcher(None, sw, pw, autojunk=False)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag != 'equal':
            print(f'  {tag}: SITE[{" ".join(sw[i1:i2])[:160]}]  PDF[{" ".join(pw[j1:j2])[:160]}]')
