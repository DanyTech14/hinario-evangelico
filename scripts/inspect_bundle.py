import json
import re
import sys

path = sys.argv[1]
out_dir = sys.argv[2]
js = open(path, encoding='utf-8', errors='replace').read()

BS = chr(92)


def js_unescape(s):
    # decode JS template-literal escape sequences
    out = []
    i = 0
    n = len(s)
    while i < n:
        c = s[i]
        if c == BS and i + 1 < n:
            d = s[i + 1]
            if d == 'n':
                out.append(chr(10)); i += 2
            elif d == 'r':
                out.append(chr(13)); i += 2
            elif d == 't':
                out.append(chr(9)); i += 2
            elif d == 'b':
                out.append(chr(8)); i += 2
            elif d == 'f':
                out.append(chr(12)); i += 2
            elif d == 'v':
                out.append(chr(11)); i += 2
            elif d == '0':
                out.append(chr(0)); i += 2
            elif d == 'x':
                out.append(chr(int(s[i + 2:i + 4], 16))); i += 4
            elif d == 'u':
                if s[i + 2] == '{':
                    e = s.index('}', i + 3)
                    out.append(chr(int(s[i + 3:e], 16))); i = e + 1
                else:
                    out.append(chr(int(s[i + 2:i + 6], 16))); i += 6
            elif d == chr(10):
                i += 2
            elif d == chr(13):
                i += 3 if (i + 2 < n and s[i + 2] == chr(10)) else 2
            else:
                out.append(d); i += 2
        else:
            out.append(c); i += 1
    return ''.join(out)


pos = 0
idx = 0
while True:
    i = js.find('JSON.parse(`', pos)
    if i == -1:
        break
    j = i + len('JSON.parse(`')
    k = j
    while True:
        k = js.find('`', k)
        if k == -1:
            break
        bs = 0
        t = k - 1
        while t >= j and js[t] == BS:
            bs += 1
            t -= 1
        if bs % 2 == 0:
            break
        k += 1
    raw = js[j:k]
    data = None
    try:
        data = json.loads(raw)
    except Exception:
        try:
            data = json.loads(js_unescape(raw))
        except Exception as e:
            print(i, 'ERR', str(e)[:100])
    if data is not None:
        if isinstance(data, list):
            print(ascii(i), 'list', len(data), ascii(list(data[0].keys())) if data and isinstance(data[0], dict) else '')
        elif isinstance(data, dict):
            print(ascii(i), 'dict', len(data), ascii(list(data.keys())[:10]))
        out = f'{out_dir}/block_{idx}_{i}.json'
        json.dump(data, open(out, 'w', encoding='utf-8'), ensure_ascii=False)
        print('  saved', out)
    idx += 1
    pos = k + 1
