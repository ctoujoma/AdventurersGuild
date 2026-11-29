"""Rotar capas de pixel art: RotSprite (escalar x8 con Scale2x, girar sin suavizar, reducir) frente a vectorial pixelado."""
import json, os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
S = os.environ['S']; D = json.load(open(f'{S}/datos-visor.json')); P = D['P']
def grid_img(grid, ink):
    h = len(grid); w = max(len(r) for r in grid); a = np.zeros((h, w, 4), np.uint8)
    for y, r in enumerate(grid):
        for x, ch in enumerate(r):
            if ch != '.' and ch in ink:
                c = ink[ch]; a[y, x] = [int(c[1:3], 16), int(c[3:5], 16), int(c[5:7], 16), 255]
    return a
def scale2x(a):
    h, w = a.shape[:2]; o = np.zeros((h * 2, w * 2, 4), np.uint8)
    pad = np.pad(a, ((1, 1), (1, 1), (0, 0)), mode='edge')
    eq = lambda p, q: np.all(p == q, -1)
    for y in range(h):
        for x in range(w):
            P0 = pad[y + 1, x + 1]; A = pad[y, x + 1]; B = pad[y + 1, x + 2]; C = pad[y + 1, x]; Dd = pad[y + 2, x + 1]
            e0 = e1 = e2 = e3 = P0
            if not eq(C, B) and not eq(A, Dd):
                e0 = A if eq(C, A) else P0; e1 = B if eq(A, B) else P0
                e2 = C if eq(Dd, C) else P0; e3 = Dd if eq(B, Dd) else P0
            o[2 * y, 2 * x] = e0; o[2 * y, 2 * x + 1] = e1; o[2 * y + 1, 2 * x] = e2; o[2 * y + 1, 2 * x + 1] = e3
    return o
def rotsprite(a, ang):
    b = scale2x(scale2x(scale2x(a)))  # x8
    im = Image.fromarray(b).rotate(-ang, resample=Image.NEAREST, expand=True)
    w, h = im.size; im = im.resize((max(1, round(w / 8)), max(1, round(h / 8))), Image.NEAREST)  # muestra el centro del bloque
    return np.array(im)
def vector_casco(ang, size=8):
    """Casco como figura vectorial (cúpula + ala + cogotera) en unidades de cabeza, girado y rasterizado a 1 px sin suavizado."""
    W = 40; im = Image.new('RGBA', (W, W), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    c = math.cos(math.radians(ang)); s = math.sin(math.radians(ang)); cx = cy = W / 2
    def T(pts): return [(cx + (x * c - y * s) * size / 8, cy + (x * s + y * c) * size / 8) for x, y in pts]
    dome = [(math.cos(t) * 4.2, -math.sin(t) * 3.6 + 1) for t in np.linspace(0, math.pi, 14)]
    d.polygon(T(dome + [(-4.4, 1.6), (4.4, 1.6)]), fill=P['steel'], outline=P['black'])
    d.polygon(T([(-4.6, 1.0), (4.6, 1.0), (4.6, 2.0), (-4.6, 2.0)]), fill=P['slate'], outline=P['black'])
    d.polygon(T([(-4.6, 1.5), (-3.2, 1.5), (-3.2, 4.2), (-4.6, 4.2)]), fill=P['slate'], outline=P['black'])
    d.line(T([(-1.5, -1.4), (1.5, -1.8)]), fill=P['mist'])
    a = np.array(im); return a
TOC = D['TOCADO']['casco']; casco = grid_img(TOC[3], TOC[2])
hc = D['HAIR']['castaño']; pelo = grid_img(D['PELO']['largo'][2], {'o': hc[0], '1': hc[1], '2': hc[2], '3': hc[3]})
ANG = [0, 15, 30, 45, 60, 75, 90]
rows = [('casco a mano + RotSprite', [rotsprite(casco, a) for a in ANG]),
        ('pelo largo + RotSprite', [rotsprite(pelo, a) for a in ANG]),
        ('casco vectorial pixelado', [vector_casco(a) for a in ANG]),
        ('casco a mano, giro simple', [np.array(Image.fromarray(casco).rotate(-a, resample=Image.NEAREST, expand=True)) for a in ANG])]
K = 10; CW, CH = 22 * K, 20 * K; LW = 260
Fn = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 14)
out = Image.new('RGB', (LW + CW * len(ANG), CH * len(rows) + 24), '#e6e0cc'); d = ImageDraw.Draw(out)
for c, a in enumerate(ANG): d.text((LW + c * CW + CW // 2 - 12, 4), f'{a}°', font=Fn, fill='#222')
for r, (name, imgs) in enumerate(rows):
    d.text((8, 24 + r * CH + CH // 2), name, font=Fn, fill='#222')
    for c, a in enumerate(imgs):
        ys, xs = np.nonzero(a[..., 3] > 0)
        if len(xs) == 0: continue
        a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        h, w = a.shape[:2]; ox = LW + c * CW + (CW - w * K) // 2; oy = 24 + r * CH + (CH - h * K) // 2
        for y in range(h):
            for x in range(w):
                if a[y, x, 3] > 0: d.rectangle([ox + x * K, oy + y * K, ox + x * K + K - 1, oy + y * K + K - 1], fill=tuple(int(v) for v in a[y, x, :3]))
out.save(f'{S}/rotar.png')
