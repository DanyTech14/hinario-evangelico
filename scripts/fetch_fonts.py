# -*- coding: utf-8 -*-
"""Downloads the latin + latin-ext woff2 variable subsets referenced by fonts/google.css and writes css/fonts.css."""
import hashlib
import os
import re
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTS = os.path.join(ROOT, 'fonts')
css = open(os.path.join(FONTS, 'google.css'), encoding='utf-8').read()
blocks = re.findall(r'/\* ([a-z-]+) \*/\s*@font-face\s*\{(.*?)\}', css, flags=re.S)

# (family, style) -> (weight range, {subset: url})
faces = {}
for subset, body in blocks:
    if subset not in ('latin', 'latin-ext'):
        continue
    fam = re.search(r"font-family:\s*'([^']+)'", body).group(1)
    style = re.search(r'font-style:\s*(\w+)', body).group(1)
    url = re.search(r'url\((https://[^)]+\.woff2)\)', body).group(1)
    ur = re.search(r'unicode-range:\s*([^;]+);', body).group(1).strip()
    key = (fam, style)
    slots = faces.setdefault(key, {'urls': {}, 'ur': {}})
    if url not in slots['urls'].values():
        slots['urls'][subset] = url
        slots['ur'][subset] = ur

for f in os.listdir(FONTS):
    if f.endswith('.woff2'):
        os.remove(os.path.join(FONTS, f))

RANGES = {'Cormorant Garamond': '300 700', 'Karla': '400 800'}
lines = ['/* Self-hosted variable subsets (latin + latin-ext) of Cormorant Garamond and Karla — SIL Open Font License 1.1 */']
for (fam, style), slots in faces.items():
    short = 'cormorant' if 'Cormorant' in fam else 'karla'
    for subset, url in slots['urls'].items():
        name = f"{short}-{style}-{subset}.woff2"
        dest = os.path.join(FONTS, name)
        urllib.request.urlretrieve(url, dest)
        print(name, os.path.getsize(dest), hashlib.md5(open(dest, 'rb').read()).hexdigest()[:8])
        lines.append(
            "@font-face{font-family:'%s';font-style:%s;font-weight:%s;font-display:swap;src:url(../fonts/%s) format('woff2');unicode-range:%s}"
            % (fam, style, RANGES[fam], name, slots['ur'][subset])
        )
open(os.path.join(ROOT, 'css/fonts.css'), 'w', encoding='utf-8', newline='\n').write('\n'.join(lines) + '\n')
print('css/fonts.css written')
