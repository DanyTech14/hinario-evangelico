# -*- coding: utf-8 -*-
"""Builds data/hinos.json and data/liturgia.json from the site dump + PDF fixes."""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
site = json.load(open(os.path.join(ROOT, 'extracted/block_0_395468.json'), encoding='utf-8'))
parsed = json.load(open(os.path.join(ROOT, 'extracted/pdf_parsed.json'), encoding='utf-8'))
lit = json.load(open(os.path.join(ROOT, 'extracted/liturgia.json'), encoding='utf-8'))

hymns = {}
for h in site:
    hymns[(h['language'], h['number'])] = dict(h)


def body_of(lang, num):
    return hymns[(lang, num)]['body']


def cut_before(lang, num, marker):
    b = body_of(lang, num)
    lines = b.split('\n')
    idx = None
    for i, l in enumerate(lines):
        if marker in l:
            idx = i
            break
    assert idx is not None and idx > 0, (lang, num, marker)
    new = '\n'.join(lines[:idx]).rstrip()
    assert len(new) > 30
    hymns[(lang, num)]['body'] = new
    return idx


# 1/2. Trailing index garbage that leaked into the last hymn of two languages
hymns[('Português', '372')]['body'] = (
    'Escuta esta \u2013 ora\u00e7\u00e3o,\nEscuta esta \u2013 ora\u00e7\u00e3o,\nNossa - ora\u00e7\u00e3o Senhor;\n\u00d3 Pai bendito. \u00c1men'
)
hymns[('Umbundu', '372')]['body'] = (
    'Yeva elombelo\nYeva elombelo\nElombelo lietu\nA Suku Tate.\nAmen.'
)
print('Ngangela 85 cut at', cut_before('Ngangela', '85', 'VISAMO VIAKULIKUANIA'))
print('Cokwe 60 cut at', cut_before('Cokwe', '60', 'MIASO YA KU LIKWANYA'))
print('Kimbundu 49 cut at', cut_before('Kimbundu', '49', 'JIS\u00c1LAMO'))
print('Fiote 45 cut at', cut_before('Fiote', '45', 'MIKUNGA'))
print('Kikongo 47 cut at', cut_before('Kikongo', '47', '\u00cdNDICE KIKONGO'))

# 8. Kikongo 3: 4th stanza missing on the site (printed as "2." in the book)
k3 = hymns[('Kikongo', '3')]
assert 'E ntatu avelela' not in k3['body']
k3['body'] = k3['body'].rstrip() + (
    '\n4. E ntatu avelela\nNzambi a ndungidi,\nZola yo zayi,\nTuma e nsangu wau\nYakuna nsuk\u2019a nza,\nWantu awonsono\nBankundanga,'
)

# 9. Adicionais I missing on the site (PDF p.543)
hymns[('Adicionais (PT/Umbundu)', 'I')] = {
    'language': 'Adicionais (PT/Umbundu)',
    'number': 'I',
    'category': 'HINOS ADICIONAIS',
    'title': 'Preciosa a gra\u00e7a de Jesus',
    'body': (
        '1. Preciosa a gra\u00e7a de Jesus,\nQue um dia me salvou.\nPerdido andei, sem ver a luz,\nMas Cristo me encontrou.\n'
        '2. A gra\u00e7a ent\u00e3o, meu cora\u00e7\u00e3o\nDo medo me libertou.\nOh, qu\u00e3o preciosa salva\u00e7\u00e3o\nA gra\u00e7a me outorgou!\n'
        '3. Promessas deu-me o Salvador,\nE n\u2019Ele eu posso crer.\n\u00c9 meu ref\u00fagio e protector\nEm todo o meu viver.\n'
        '4. Perigos mil atravessei\nE a gra\u00e7a me valeu.\nEu s\u00e3o e salvo agora irei\nAo santo lar do c\u00e9u.'
    ),
}


# ---------------------------------------------------------------------------
# 10. Flaws found in the 2026-12-18 audit of data/hinos.json against the PDF
# ---------------------------------------------------------------------------

def sub_body(lang, num, old, new):
    b = body_of(lang, num)
    assert b.count(old) == 1, (lang, num, old, b.count(old))
    hymns[(lang, num)]['body'] = b.replace(old, new)


def strip_tail_line(lang, num, line):
    lines = body_of(lang, num).rstrip().split('\n')
    assert lines[-1].strip() == line, (lang, num, lines[-3:])
    lines.pop()
    while lines and not lines[-1].strip():
        lines.pop()
    hymns[(lang, num)]['body'] = '\n'.join(lines).rstrip()


# 10a. Section headings that leaked into the last hymn of the previous section
strip_tail_line('Português', '54', 'JESUS')                      # "ENTRADA TRIUNFAL DE / JESUS"
strip_tail_line('Português', '277', 'TESTEMUNHO E TRABALHO')
strip_tail_line('Português', '313', 'PAZ')
strip_tail_line('Umbundu', '4', 'EFENDELO LESIVAYO')
strip_tail_line('Umbundu', '32', 'UCITO WA YESU')
strip_tail_line('Umbundu', '54', 'OKUIÑILA KUEYULO')
strip_tail_line('Umbundu', '104', 'OMESA YA ÑALA')
strip_tail_line('Umbundu', '144', 'OKU LALEKA')
strip_tail_line('Ngangela', '23', 'KULI – HAMBA')
strip_tail_line('Ngangela', '24', 'KU LI – HITA')

# 10b. Heading lines at the start of the Adicionais XVI / XVII bodies
for _num in ('XVI', 'XVII'):
    _h = hymns[('Adicionais (PT/Umbundu)', _num)]
    assert _h['body'].startswith(_num + '.\n'), _num
    _h['body'] = _h['body'].split('\n', 1)[1]

# 10c. PT 268: the book wraps "Perder-me-ia" across lines as "Perder-" / "me-ia."
sub_body('Português', '268',
         'Com o destino por saber, Perder-\nme-ia. Perder-me-ia.',
         'Com o destino por saber,\nPerder-me-ia. Perder-me-ia.')

# 10d. Fiote 8: word hyphenated across a page break in the book
sub_body('Fiote', '8', 'mpungu-\nnkaka', 'mpungu-nkaka')

# 10e. Cokwe 41: the site merged the first line of the chorus into verse 1; the book prints verses 1, 3, 4
hymns[('Cokwe', '41')]['body'] = (
    '1. Muze che chitavwi memba,\n'
    'Ni mwaka muusulako,\n'
    'Ni mu kucha che chimene mwilu tó;\n'
    'Muze kule mwe musali malikungulako,\n'
    'Ha kutambikako, mungukapwako.\n'
    '\n'
    'Coro:\n'
    'Muze maatambikako,\n'
    'Ni mukanda mautanga,\n'
    'Ni majina maatanga,\n'
    'Ha kutambikako, mungukapwako.\n'
    '\n'
    '2. Kucha chize kwa kengulu\n'
    'Afu muli K’Listu no\n'
    'Ni uhenya makahindukilako;\n'
    'Waze atongwele Mwene\n'
    'makakungulukamo,\n'
    'Ha kutambikako, mungukapwako.\n'
    '\n'
    '3. Tukalingilenu Mwene\n'
    'Mwalwa ni ufuku pwi,\n'
    'Sango lietu vumbi ni kuzanga ngwo,\n'
    'Ndo we mwono muusula, ni\n'
    'milimo hiyahwa,\n'
    'Ha kutambikako, mungukapwako.'
)

# 10f. Kwanyama 9: composer line leaked into the title and the body (index title: "Hosianna Jesus Kristus")
_k9 = hymns[('Kwanyama', '9')]
assert _k9['title'] == 'G. J. Vogler Iwopo - 1795' and _k9['body'].startswith('G. J. Vogler Iwopo - 1795\n')
_k9['title'] = 'Hosianna Jesus Kristus'
_k9['body'] = _k9['body'].split('\n', 1)[1]

# 10g. Kimbundu 13: stray closing guillemet without an opening one
sub_body('Kimbundu', '13', 'Ngan’etu ua bongo kilalu kié.»', 'Ngan’etu ua bongo kilalu kié.')

# 10h. Umbundu 60: broken word "onji....la" -> "onjila" (way)
sub_body('Umbundu', '60', 'Wai ilika onji....la yo kilu.', 'Wai ilika onjila yo kilu.')

# 10i. Spacing / punctuation glitches present in the printed book
sub_body('Kikongo', '21', 'yangunka ,', 'yangunka,')
sub_body('Kwanyama', '7', 'hange ,a fila nge.', 'hange, a fila nge.')
sub_body('Ngangela', '76', 'na vuana ,', 'na vuana,')
sub_body('Umbundu', '183', 'njanduluke,a Tate,', 'njanduluke, a Tate,')
sub_body('Umbundu', '183', 'Hu kolela.Hu sole.', 'Hu kolela. Hu sole.')
sub_body('Umbundu', '183', 'njovole,lame le.', 'njovole, lame le.')
sub_body('Umbundu', '183', 'siepo,a Spiritu,', 'siepo, a Spiritu,')
sub_body('Umbundu', '312', 'Ove O kola;Ove O kola!', 'Ove O kola; Ove O kola!')
sub_body('Kwanyama', '29', 'mpa.Jesus te ku ithana.', 'mpa. Jesus te ku ithana.')
sub_body('Kimbundu', '21', 'vundu...Kale Eie ngó,', 'vundu... Kale Eie ngó,')
sub_body('Cokwe', '52', 'Vulie!Vulie!', 'Vulie! Vulie!')
sub_body('Kikongo', '27', 'Tuvila!tuvila!E Nfumu!', 'Tuvila! tuvila! E Nfumu!')
sub_body('Português', '355', '1.Estrela da noite', '1. Estrela da noite')
sub_body('Kwanyama', '4', '3.Nyakukweni', '3. Nyakukweni')

# 10j. Stanza numbers that skip in the book; renumber consecutively
sub_body('Português', '355', '\n4. Vida dos mortos', '\n2. Vida dos mortos')
sub_body('Português', '355', '\n5. Pastor bondoso', '\n3. Pastor bondoso')
sub_body('Português', '355', '\n6. Ó Rei divino', '\n4. Ó Rei divino')
sub_body('Umbundu', '218', '\n6. Puãi ca piãla', '\n5. Puãi ca piãla')
sub_body('Umbundu', '218', '\n7. Lavulula sanga Uyonji', '\n6. Lavulula sanga Uyonji')
sub_body('Fiote', '43', '\n4. Ukututuadisanga', '\n3. Ukututuadisanga')
sub_body('Kwanyama', '39', '\n6. Ongoye ngu ho palutha', '\n3. Ongoye ngu ho palutha')
sub_body('Kwanyama', '39', '\n7. Tu kwatha, oondjo', '\n4. Tu kwatha, oondjo')
sub_body('Kwanyama', '45', '\n8. Kehe ngula', '\n2. Kehe ngula')
sub_body('Kwanyama', '45', '\n9. Mbo haa lili', '\n3. Mbo haa lili')

# 10k. The reference site attached each printed section heading to the hymn
# BEFORE it instead of the section that follows, so every category was off by
# one hymn (and 2 headings were split/truncated). Rebuild from the book headings.
CATS = {
    'Português': {
        1: 'CHAMADA PARA ADORAÇÃO', 5: 'LOUVOR E ADORAÇÃO', 33: 'O NASCIMENTO DE JESUS',
        55: 'ENTRADA TRIUNFAL DE JESUS', 58: 'A PAIXÃO E A MORTE DE JESUS',
        76: 'A RESSURREIÇÃO DE JESUS', 83: 'O ESPÍRITO SANTO', 92: 'A IGREJA',
        102: 'BAPTISMO', 105: 'SANTA CEIA', 118: 'A FAMÍLIA CRISTÃ', 124: 'MÃES',
        126: 'CRIANÇAS', 140: 'MOCIDADE', 145: 'CONVITE AO PECADOR', 178: 'ORAÇÃO',
        203: 'CONSAGRAÇÃO', 232: 'FÉ E SEGURANÇA', 278: 'TESTEMUNHO E TRABALHO',
        304: 'GRATIDÃO', 314: 'PAZ', 315: 'A BÍBLIA', 319: 'MORTE DO CRENTE',
        328: 'VIDA FUTURA', 349: 'HINOS VESPERTINOS', 356: 'ANO NOVO',
        359: 'HINOS PÁTRIOS', 362: 'FIM DO CULTO', 366: 'DOXOLOGIAS',
    },
    'Umbundu': {
        1: 'EKOVONGO', 5: 'EFENDELO LESIVAYO', 33: 'UCITO WA YESU',
        55: 'OKUIÑILA KUEYULO', 58: 'OTOKUA LOKUFA KUA YESU', 76: 'EPINDUKO LIA YESU',
        83: 'ESPIRITU SANDU', 92: 'EKONGELO', 102: 'EPAPATISO', 105: 'OMESA YA ÑALA',
        118: 'EPATA LIETAVO', 124: 'OLONJALI', 126: 'OMÃLA', 140: 'AMALEHE',
        145: 'OKU LALEKA', 178: 'OKU LIKUTILILA', 203: 'OKU LITUMBIKA',
        232: 'EKOLELO LELEMBELEKO', 278: 'UVANGI LUPANGE', 304: 'OLOPANDU',
        314: 'OMBEMBUA', 315: 'EMBIMBILIYA', 319: 'OKUFA KUKUETAVO',
        328: 'OMUENYO WIYAKO', 349: 'OÑOLOSI', 356: 'ULIMA YOKALIYE',
        359: 'OVISUNGO VIOFEKA', 362: 'OKU YALULA', 366: 'OKU TUMBANGIYA',
    },
    'Ngangela': {
        1: 'KU LEMESA', 18: 'KU LANIA', 24: 'KULI – HAMBA', 25: 'KU LI – HITA',
        28: 'MBATIZIMU', 29: 'MESA YA MUANGANA', 33: 'NDZITA YA CILI',
        35: 'KUENDA KUA MUKUA YESU', 47: 'KU TUALA ZIMPANDE ZIA CILI',
        51: 'KU IZA KUA MUANGANA', 55: 'VUANGANA VUA MUILU', 57: 'VANIKE',
        58: 'MIASO YA KU PASCUA', 64: 'MIASO YA KU SEMUKA KUA YESU',
    },
    'Cokwe': {
        1: 'KUHALISA', 14: 'KU LAKENHA', 18: 'KULIECHA', 21: 'MESA YA MWENE',
        24: 'JITA YA MWENE MWENE', 25: 'KUENDA KWA MUKWA YESU',
        37: 'KUTUALA ZANGO LIPEMA', 40: 'KWIZA CHA MWENE', 44: 'TUANUKE',
    },
}


def _upper_lines(lang, num):
    lines = []
    for e in parsed[lang]['hymns'][str(num)]:
        lines += [x.strip() for x in e['body'] if x.strip()]
    ups = []
    for l in lines:
        letters = [c for c in l if c.isalpha()]
        if letters and all(c.isupper() for c in letters) and not any(ch.isdigit() for ch in l):
            ups.append(l)
    return ' '.join(ups)


for _lang, _starts in CATS.items():
    _nums = sorted(int(h['number']) for h in hymns.values() if h['language'] == _lang)
    assert set(_starts) <= set(_nums), (_lang, set(_starts) - set(_nums))
    assert _starts.get(1) and _nums[0] == 1
    for _start, _label in _starts.items():
        if _start == 1:
            continue
        # the printed heading label sits in the previous hymn's PDF block
        assert _label in _upper_lines(_lang, _start - 1), (_lang, _start, _label, _upper_lines(_lang, _start - 1))
    _cur = None
    for _n in _nums:
        if _n in _starts:
            _cur = _starts[_n]
        hymns[(_lang, str(_n))]['category'] = _cur

# 10l. Kimbundu hymns carried the title of a Kimbundu litany instead of the section label
for _h in hymns.values():
    if _h['language'] == 'Kimbundu':
        _h['category'] = 'HINOS EM KIMBUNDU'


def clean_music(m):
    m = m.strip()
    m = re.sub(r'^\(\s*M[úu]sica\s*:?\s*', '', m, flags=re.I)
    m = re.sub(r'\)\s*$', '', m)
    m = re.sub(r'\s+', ' ', m).strip()
    return m


ADIC_MUSIC = {
    'I': 'H. C. c/M. 14 \u2018Amazing Grace\u2019',
    'II': 'H. C. c/M. 355 \u2018Quietude\u2019',
    'III': 'H. C. c/M. 700 \u2018Faithfulness\u2019',
    'IV': 'C. C. 296',
    'V': 'C. C. 408',
    'VI': 'S. H. 506',
    'VII': 'C. C. 332',
    'VIII': 'C. C. 363',
    'IX': 'C. S. 25',
    'XII': 'Hin\u00e1rio Ehangano 3',
    'XIII': 'Gaudeamos igitur \u2013 Hino Internacional do Estudante',
    'XIV': 'Lyra 208',
    'XV': 'Hin\u00e1rio Ehangano 3',
}

for (lang, num), h in hymns.items():
    music = ''
    if lang == 'Adicionais (PT/Umbundu)':
        music = ADIC_MUSIC.get(num, '')
    else:
        entry = parsed.get(lang, {}).get('hymns', {}).get(str(num))
        if entry:
            music = clean_music(entry[0]['music'])
    if music:
        h['music'] = music
    else:
        h.pop('music', None)

# Category check for Adicionais
cats = sorted(set(h['category'] for h in hymns.values() if h['language'] == 'Adicionais (PT/Umbundu)'))
print('Adicionais categories:', cats)

LANG_ORDER = ['Portugu\u00eas', 'Umbundu', 'Adicionais (PT/Umbundu)', 'Cokwe', 'Fiote', 'Kikongo', 'Kimbundu', 'Kwanyama', 'Ngangela']
ROMAN = {'I': 1, 'V': 5, 'X': 10}
NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII']


def sort_key(h):
    num = h['number']
    if num.isdigit():
        val = int(num)
    elif num in NUMERALS:
        val = NUMERALS.index(num) + 1
    else:
        val = 999
    return (LANG_ORDER.index(h['language']), val, num)


out = sorted(hymns.values(), key=sort_key)
# sanity checks
for h in out:
    assert h['title'].strip() and h['body'].strip(), h
    assert h['category'].strip(), h
longest = sorted(out, key=lambda h: -len(h['body']))[:6]
print('total hymns:', len(out))
from collections import Counter
print('per language:', Counter(h['language'] for h in out))
print('longest bodies:', [(h['language'], h['number'], len(h['body'])) for h in longest])
print('with music:', sum(1 for h in out if h.get('music')))

os.makedirs(os.path.join(ROOT, 'data'), exist_ok=True)
json.dump(out, open(os.path.join(ROOT, 'data/hinos.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

# ---- Liturgia ----
credo = {
    'id': 'credo',
    'type': 'credo',
    'number': None,
    'title': 'Credo Apost\u00f3lico',
    'body': (
        'Creio em Deus Pai, Todo-Poderoso, Criador do C\u00e9u e da Terra;\n\n'
        'Em Jesus Cristo seu \u00danico Filho, nosso Senhor; o qual foi concebido por obra do Esp\u00edrito Santo; nasceu da Virgem Maria; '
        'Padeceu sob o poder de P\u00f4ncio Pilatos; foi crucificado, morto e sepultado; no terceiro dia ressurgiu dos mortos, subiu aos c\u00e9us, '
        'e est\u00e1 sentado \u00e0 m\u00e3o direita de Deus Pai, Todo-Poderoso, donde h\u00e1-de vir julgar os vivos e os mortos.\n\n'
        'Creio no Esp\u00edrito Santo; na Santa Igreja Universal; na comunh\u00e3o dos santos; na remiss\u00e3o dos pecados; na ressurrei\u00e7\u00e3o do corpo; '
        'e na vida eterna.\n\n\u00c1men.'
    ),
}
oracao = {
    'id': 'oracao-senhor',
    'type': 'oracao',
    'number': None,
    'title': 'Ora\u00e7\u00e3o do Senhor',
    'body': (
        'Pai nosso que est\u00e1s nos c\u00e9us,\nSantificado seja o teu nome,\nVenha o teu reino,\nSeja feita a tua vontade,\n'
        'Assim na terra como no c\u00e9u,\nO p\u00e3o nosso de cada dia nos d\u00e1 hoje,\nPerdoa-nos as nossas d\u00edvidas,\n'
        'Assim como n\u00f3s perdoamos aos nossos devedores;\nE n\u00e3o nos deixes cair em tenta\u00e7\u00e3o;\nMas livra-nos do mal;\n'
        'Pois Teu \u00e9 o reino, e o poder, e a gl\u00f3ria, para sempre.\n\u00c1men.'
    ),
}
lit_out = []

# 11. PT invocatórias: the reference site glued each seasonal heading to the END
# of the preceding invocation instead of the invocation(s) it introduces.
PT_INV_HEADINGS = {
    20: 'Do Advento', 22: 'Do Natal', 23: 'Da Epifania', 24: 'Da Quaresma',
    25: 'Do Domingo de Ramos', 26: 'Da Páscoa', 28: 'Do Pentecostes',
}
PT_INV_HEAD_OWNER = {
    19: 'DO ADVENTO', 21: 'DO NATAL', 22: 'DA EPIFANIA', 23: 'DA QUARESMA',
    24: 'DO DOMINGO DE RAMOS', 25: 'DA PÁSCOA', 27: 'DO PENTECOSTES',
}
for x in lit:
    body = x['body'].strip()
    assert str(x.get('number', '')).isdigit(), x
    num = int(x['number'])
    if x['type'] == 'invocatoria' and num in PT_INV_HEAD_OWNER:
        lbl = PT_INV_HEAD_OWNER[num]
        assert body.endswith(' ' + lbl), (num, body[-60:])
        body = body[: -(len(lbl) + 1)].rstrip()
    if x['type'] == 'invocatoria' and num in PT_INV_HEADINGS:
        title = f'Invocat\u00f3ria {num} \u2014 {PT_INV_HEADINGS[num]}'
    else:
        title = x['title'].strip()
    item = {'id': x['id'], 'type': x['type'], 'language': 'Portugu\u00eas', 'number': num, 'title': title, 'body': body}
    lit_out.append(item)

# Liturgies in the other languages (book pp. 179-195, 326, 340-350, 390-397, 428-435, 464-473)
other = json.load(open(os.path.join(ROOT, 'extracted/psalms_other_langs.json'), encoding='utf-8'))
other_lit = json.load(open(os.path.join(ROOT, 'extracted/liturgia_other_langs.json'), encoding='utf-8'))
PS_LANG = [('Umbundu', 'umbundu'), ('Ngangela', 'ngangela'), ('Cokwe', 'cokwe'), ('Kimbundu', 'kimbundu'), ('Fiote', 'fiote')]
for lang, slug in PS_LANG:
    sec = other_lit[lang]
    for inv in sec['invocatorias']:
        hd = inv['heading'].title() if inv['heading'] else ''
        lit_out.append({
            'id': f'inv-{inv["number"]}-{slug}', 'type': 'invocatoria', 'language': lang,
            'number': inv['number'],
            'title': f'Invocat\u00f3ria {inv["number"]}' + (f' \u2014 {hd}' if hd else ''),
            'body': inv['text'].strip(),
        })
    for lt in sec['litanias']:
        lit_out.append({
            'id': f'lit-{lt["number"]}-{slug}', 'type': 'litania', 'language': lang,
            'number': lt['number'], 'title': lt['title'].strip().title(), 'body': lt['body'].strip(),
        })
    if 'credo' in sec:
        lit_out.append({
            'id': f'credo-{slug}', 'type': 'credo', 'language': lang, 'number': None,
            'title': sec['credo']['title'], 'body': sec['credo']['body'].strip(),
        })
    # Responsive psalms in the other languages (book pp. 317-325, 379-383, 418-422, 454-458, 490-494)
    sec = other[lang]
    if lang == 'Umbundu':
        lit_out.append({
            'id': 'salmo-intro-' + slug, 'type': 'nota', 'language': lang, 'number': None,
            'title': 'Ol\u00f3samo vioku likumbolola', 'body': '\n\n'.join(sec['intro'][2:]),
        })
    for pn in sec['order']:
        ps = sec['psalms'][pn]
        lit_out.append({
            'id': f'salmo-{pn}-{slug}', 'type': 'salmo', 'language': lang, 'number': int(pn),
            'title': ps['heading'].strip().title(), 'body': '\n\n'.join(ps['paras']),
        })

credo['language'] = 'Portugu\u00eas'
oracao['language'] = 'Portugu\u00eas'
lit_out += [credo, oracao]
json.dump(lit_out, open(os.path.join(ROOT, 'data/liturgia.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('liturgia items:', len(lit_out), Counter((x['type'], x['language']) for x in lit_out))

for f in ('data/hinos.json', 'data/liturgia.json'):
    print(f, os.path.getsize(os.path.join(ROOT, f)), 'bytes')
