# -*- coding: utf-8 -*-
"""Generates the PWA icons (burgundy + gold open book with a music note)."""
import math
import os

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'icons')
os.makedirs(OUT, exist_ok=True)
S = 2048  # working resolution (2x the 1024 design grid)
K = S / 1024.0


def pt(p):
    return (p[0] * K, p[1] * K)


def bez(p0, p1, p2, p3, n=28):
    out = []
    for i in range(n + 1):
        t = i / n
        m = 1 - t
        out.append((
            m ** 3 * p0[0] + 3 * m * m * t * p1[0] + 3 * m * t * t * p2[0] + t ** 3 * p3[0],
            m ** 3 * p0[1] + 3 * m * m * t * p1[1] + 3 * m * t * t * p2[1] + t ** 3 * p3[1],
        ))
    return out


def lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(len(a)))


def vgrad(size, top, bottom):
    w, h = size
    img = Image.new('RGB', (1, h))
    px = img.load()
    for y in range(h):
        px[0, y] = lerp(top, bottom, y / max(1, h - 1))
    return img.resize((w, h))


def bg_layer(rounded):
    w = S
    top, bottom = (112, 33, 50), (64, 15, 27)
    base = vgrad((w, w), top, bottom).convert('RGBA')
    # radial warm glow behind the artwork
    glow = Image.new('L', (w, w), 0)
    gd = ImageDraw.Draw(glow)
    cx, cy, r = 512 * K, 500 * K, 520 * K
    for i in range(60, 0, -1):
        rr = r * i / 60
        q = int(46 * (1 - i / 60))
        gd.ellipse((cx - rr, cy - rr * 0.9, cx + rr, cy + rr * 0.9), fill=max(0, q))
    glow = glow.filter(ImageFilter.GaussianBlur(60 * K))
    warm = Image.new('RGBA', (w, w), (255, 198, 132, 255))
    out = Image.composite(warm, base, glow)
    out.putalpha(255)
    if rounded:
        mask = Image.new('L', (w, w), 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, w - 1), radius=int(186 * K), fill=255)
        out.putalpha(mask)
    return out


def page_poly(side, dy=0.0, dx=0.0):
    """side: -1 left, +1 right. Returns polygon points (design-grid coords)."""
    w = 250
    lt = (side * w, -96)
    lb = (side * w, 196)
    st = (0, -56)
    sb = (0, 236)
    top = bez(lt, (side * 180, -128), (side * 72, -118), st)
    bot = bez(lb, (side * 172, 220), (side * 74, 262), sb)
    pts = top + bot[::-1]
    return [(x + side * dx, y + dy) for x, y in pts]


def fill_gradient(dst, poly, c_top, c_bot, y0, y1):
    mask = Image.new('L', dst.size, 0)
    ImageDraw.Draw(mask).polygon([pt(p) for p in poly], fill=255)
    grad = vgrad(dst.size, c_top, c_bot).convert('RGBA')
    layer = Image.new('RGBA', dst.size, (0, 0, 0, 0))
    layer.paste(grad, (0, 0), mask)
    return Image.alpha_composite(dst, layer)


def stroke(dst, pts, color, width, close=False):
    d = ImageDraw.Draw(dst)
    pp = [pt(p) for p in pts]
    d.line(pp + ([pp[0]] if close else []), fill=color, width=int(width * K), joint='curve')
    r = width * K / 2
    for p in (pp[0], pp[-1]):
        d.ellipse((p[0] - r, p[1] - r, p[0] + r, p[1] + r), fill=color)


def draw_art(canvas, scale, cx=512, cy=512):
    """Draws the book + note centred at (cx, cy) on the 1024 design grid."""
    art = Image.new('RGBA', canvas.size, (0, 0, 0, 0))

    def T(p):
        return (cx + p[0] * scale, cy + p[1] * scale)

    def poly(side, dy=0.0, dx=0.0):
        return [T(p) for p in page_poly(side, dy, dx)]

    def grad_fill(polygon, c_top, c_bot, y0, y1):
        nonlocal art
        mask = Image.new('L', art.size, 0)
        ImageDraw.Draw(mask).polygon([pt(p) for p in polygon], fill=255)
        # vertical gradient spanning y0..y1 (design coords) for the whole image
        g = Image.new('RGBA', (1, art.size[1]))
        px = g.load()
        ya, yb = (cy + y0 * scale) * K, (cy + y1 * scale) * K
        for y in range(art.size[1]):
            t = min(1.0, max(0.0, (y - ya) / max(1.0, yb - ya)))
            px[0, y] = lerp(c_top, c_bot, t) + (255,)
        layer = Image.new('RGBA', art.size, (0, 0, 0, 0))
        layer.paste(g.resize(art.size), (0, 0), mask)
        art = Image.alpha_composite(art, layer)
        return layer.split()[3]

    # shadow under the book
    sh = Image.new('RGBA', art.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    bx, by = pt(T((0, 330)))
    rw, rh = 300 * scale * K, 44 * scale * K
    sd.ellipse((bx - rw, by - rh, bx + rw, by + rh), fill=(20, 4, 9, 150))
    sh = sh.filter(ImageFilter.GaussianBlur(22 * scale * K))
    art = Image.alpha_composite(art, sh)

    # page stack (lower layers), darkest first
    stack = [(3, (118, 74, 20)), (2, (160, 104, 28)), (1, (201, 142, 44))]
    for k, col in stack:
        for side in (-1, 1):
            pp = poly(side, dy=k * 15, dx=k * 8)
            mask = Image.new('L', art.size, 0)
            ImageDraw.Draw(mask).polygon([pt(p) for p in pp], fill=255, outline=255)
            layer = Image.new('RGBA', art.size, col + (255,))
            layer.putalpha(mask)
            art = Image.alpha_composite(art, layer)
            stroke(art, pp, (92, 52, 14, 255), 4, close=True)

    # top pages with gradient
    top_l = (253, 232, 168)
    top_r = (246, 214, 138)
    bot_l = (232, 174, 74)
    bot_r = (222, 160, 62)
    masks = {}
    for side in (-1, 1):
        pp = poly(side)
        if side == -1:
            m = grad_fill(pp, top_l, bot_l, -120, 250)
        else:
            m = grad_fill(pp, top_r, bot_r, -120, 250)
        masks[side] = m
        stroke(art, pp, (124, 70, 18, 255), 5, close=True)

    # spine crease
    sc = Image.new('RGBA', art.size, (0, 0, 0, 0))
    scd = ImageDraw.Draw(sc)
    a = pt(T((0, -54)))
    b = pt(T((0, 240)))
    wv = 11 * scale * K
    scd.polygon([(a[0] - wv, a[1]), (a[0] + wv, a[1]), (b[0] + wv * 1.6, b[1]), (b[0] - wv * 1.6, b[1])], fill=(150, 92, 24, 150))
    art = Image.alpha_composite(art, sc)

    # text lines on the pages
    lines = Image.new('RGBA', art.size, (0, 0, 0, 0))
    ld = ImageDraw.Draw(lines)
    ink = (96, 28, 40, 215)
    rows = [(-40, 0.94), (22, 1.0), (84, 0.9), (146, 0.62)]
    for side in (-1, 1):
        for y, frac in rows:
            x_out = side * 208
            x_in = side * (208 - (208 - 34) * frac * 0.95)
            # arch: outer edge lower than the middle, dipping toward the spine
            c = (side * 118, y - 34)
            pts = [T(p) for p in bez((x_out, y + 20), (side * 160, y - 6), (side * 100, y - 10), (x_in, y + 28 if frac > 0.8 else y + 12))]
            ld.line([pt(p) for p in pts], fill=ink, width=int(11 * scale * K), joint='curve')
            r = 5.5 * scale * K
            for p in (pts[0], pts[-1]):
                q = pt(p)
                ld.ellipse((q[0] - r, q[1] - r, q[0] + r, q[1] + r), fill=ink)
    # clip lines to the pages
    clip = Image.new('L', art.size, 0)
    cld = ImageDraw.Draw(clip)
    for side in (-1, 1):
        cld.polygon([pt(p) for p in poly(side)], fill=255)
    lines.putalpha(Image.composite(lines.split()[3], Image.new('L', art.size, 0), clip))
    art = Image.alpha_composite(art, lines)

    # ---- music note ----
    note = Image.new('RGBA', art.size, (0, 0, 0, 0))
    light, dark = (252, 226, 152), (229, 168, 66)

    def NP(p):
        return pt(T(p))

    nd = ImageDraw.Draw(note)
    # flag (drawn first, the stem covers the junction)
    outer = bez((4, -394), (62, -390), (88, -350), (74, -296))
    tip = bez((74, -296), (71, -287), (58, -284), (50, -292))
    inner = bez((50, -292), (60, -330), (40, -358), (0, -362))
    nd.polygon([NP(p) for p in outer + tip + inner], fill=light + (255,))
    # stem
    nd.polygon([NP((-3, -394)), NP((13, -394)), NP((13, -232)), NP((-3, -232))], fill=light + (255,))
    # head (rotated ellipse) with a warmer lower half
    hl = Image.new('RGBA', art.size, (0, 0, 0, 0))
    hd = ImageDraw.Draw(hl)
    hcx, hcy = pt(T((-38, -230)))
    hrx, hry = 46 * scale * K, 31 * scale * K
    hd.ellipse((hcx - hrx, hcy - hry, hcx + hrx, hcy + hry), fill=light + (255,))
    # warmer lower crescent, clipped to the head
    hl_mask = Image.new('L', art.size, 0)
    ImageDraw.Draw(hl_mask).ellipse((hcx - hrx, hcy - hry, hcx + hrx, hcy + hry), fill=255)
    shl = Image.new('RGBA', art.size, (0, 0, 0, 0))
    ImageDraw.Draw(shl).ellipse((hcx - hrx * 1.2, hcy + hry * 0.1, hcx + hrx * 1.2, hcy + hry * 1.4), fill=dark + (255,))
    shl.putalpha(ImageChops.multiply(shl.split()[3], hl_mask))
    hl = Image.alpha_composite(hl, shl)
    hl = hl.rotate(-20, resample=Image.BICUBIC, center=(hcx, hcy))
    note = Image.alpha_composite(note, hl)
    art = Image.alpha_composite(art, note)

    # paste art onto canvas with soft drop shadow
    alpha = art.split()[3]
    sh2 = Image.new('RGBA', art.size, (0, 0, 0, 0))
    sh2.paste(Image.new('RGBA', art.size, (18, 3, 8, 110)), (int(10 * K), int(16 * K)), alpha)
    sh2 = sh2.filter(ImageFilter.GaussianBlur(10 * K))
    canvas = Image.alpha_composite(canvas, sh2)
    canvas = Image.alpha_composite(canvas, art)
    return canvas


def render(rounded, art_scale, size):
    canvas = bg_layer(rounded)
    canvas = draw_art(canvas, art_scale)
    return canvas.resize((size, size), Image.LANCZOS)


if __name__ == '__main__':
    # standard "any" icons: rounded square with generous artwork
    render(True, 0.86, 512).save(os.path.join(OUT, 'icon-512.png'), optimize=True)
    render(True, 0.86, 192).save(os.path.join(OUT, 'icon-192.png'), optimize=True)
    render(True, 0.86, 180).convert('RGB').save(os.path.join(OUT, 'apple-touch-icon.png'), optimize=True)
    render(True, 0.86, 32).save(os.path.join(OUT, 'favicon-32.png'), optimize=True)
    # maskable: full-bleed background, artwork inside the central safe zone (~70%)
    render(False, 0.70, 512).save(os.path.join(OUT, 'icon-maskable-512.png'), optimize=True)
    # large preview for inspection
    render(True, 0.86, 1024).save(os.path.join(ROOT, 'extracted/icon_preview.png'))
    render(False, 0.70, 512).save(os.path.join(ROOT, 'extracted/icon_maskable_preview.png'))
    print('icons written', sorted(os.listdir(OUT)))
