import json
import sys

path = sys.argv[1]
out_dir = sys.argv[2]
js = open(path, encoding='utf-8', errors='replace').read()
BS = chr(92)

# single-quoted JSON.parse('...')
i = js.find("JSON.parse('[{\"id\"")
j = i + len("JSON.parse('")
k = j
while True:
    k = js.find("'", k)
    bs = 0
    t = k - 1
    while t >= j and js[t] == BS:
        bs += 1
        t -= 1
    if bs % 2 == 0:
        break
    k += 1
raw = js[j:k]
# JS single-quoted string: \" is just ", \' is ', \\ is \, \n is newline escape. Decode via unicode_escape-ish manual
out = []
t = 0
while t < len(raw):
    c = raw[t]
    if c == BS and t + 1 < len(raw):
        d = raw[t + 1]
        if d == 'n':
            out.append(chr(10))
        elif d == 't':
            out.append(chr(9))
        elif d == 'r':
            out.append(chr(13))
        elif d == 'u':
            out.append(chr(int(raw[t + 2:t + 6], 16)))
            t += 4
        else:
            out.append(d)
        t += 2
    else:
        out.append(c)
        t += 1
s = ''.join(out)
data = json.loads(s)
print('liturgia items', len(data))
print('keys', ascii(list(data[0].keys())))
from collections import Counter
print(ascii(Counter(x.get('type') for x in data)))
for x in data[:40]:
    print(ascii(x.get('id')), ascii(x.get('type')), ascii(x.get('title'))[:60], len(x.get('body', '')))
json.dump(data, open(out_dir + '/liturgia.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
