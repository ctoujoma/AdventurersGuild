import sys, json, numpy as np
sys.path.insert(0, 'tools/bocetos/enemigos')
from PIL import Image, ImageDraw, ImageFont
from calco3 import kmedias, hexc
S = sys.argv[1]
src = open(f'{S}/gifs2.py').read()
lib = src[src.index('def caja('):src.index('names, rngs = [], []')]
lib = lib.replace("MANUAL = {", "MANUAL0 = {")
G = {'np': np, 'Image': Image, 'ImageDraw': ImageDraw, 'kmedias': kmedias, 'hexc': hexc, 'MODE': 'fino', 'math': __import__('math')}
im = Image.open(f'{S}/../images/2.webp').convert('RGBA'); a = np.array(im)
bg = a[5, 5, :3].astype(int); d = np.abs(a[..., :3].astype(int) - bg).sum(-1)
a[..., 3] = np.where(d > 45, 255, 0).astype(np.uint8)
H = 146; G['SC'] = H / 24
exec(lib, G)
XS = [(40, 141), (180, 280), (316, 417), (454, 554), (591, 692)]; Y = (20, 180)
rngs = [(x0 - 6, x1 + 6, *Y) for x0, x1 in XS]
boxes = [G['caja'](a, *r) for r in rngs]
NCOL = 11
def rgb(c): return np.array([int(c[j:j + 2], 16) for j in (1, 3, 5)], float)
def estable(fr, tol=70):
    # alinear por los pies y abajo; en cada sitio, si el color se parece al más repetido, se pone ese
    foot = []
    for g in fr:
        xs = [x for r in g[-3:] for x, c in enumerate(r) if c]; foot.append(round(sum(xs) / len(xs)))
    from collections import Counter
    out = [[r[:] for r in g] for g in fr]
    for y in range(-30, 0):
        for dx in range(-20, 20):
            cs = []
            for g, f in zip(fr, foot):
                X = f + dx
                cs.append(g[y][X] if -len(g) <= y and 0 <= X < len(g[0]) else None)
            vals = [c for c in cs if c]
            if len(vals) < len(fr) - 1: continue
            m = Counter(vals).most_common(1)[0][0]
            for k, c in enumerate(cs):
                if c and c != m and np.abs(rgb(c) - rgb(m)).sum() < tol:
                    out[k][y][foot[k] + dx] = m
    return out
BASES = []
out = {}
for MODE in ('fino',):
    G['MODE'] = MODE; G['INK'] = '#1c1820' if MODE == 'negro' else '#3a3038'
    pal = G['paleta'](a, boxes, NCOL, ())
    _c = [G['trim'](G['reduce'](a, b, pal)[0]) for b in boxes]
    A1 = a.copy(); infos = [G['quita_arma'](A1, r) for r in rngs]
    print(MODE, 'arma hallada:', [bool(i) for i in infos])
    pal1 = G['paleta'](A1, boxes, NCOL, ())
    fr = []
    for b, inf in zip(boxes, infos):
        g, fx0, fy0 = G['reduce'](A1, b, pal1); g = G['grow'](g, 12)
        if inf:
            gy, gx, dn, L = inf; G['arma'](g, round((gx - fx0) / G['SC'] + 12), round((gy - fy0) / G['SC'] + 12), dn[1], dn[0], 'espada')
        fr.append(G['trim'](g))
        # sin arma, con la mano (en coordenadas del recorte)
        g2, fx0, fy0 = G['reduce'](A1, b, pal1); g2 = G['grow'](g2, 12)
        rows = [y for y in range(len(g2)) if any(g2[y])]; cs = [x for x in range(len(g2[0])) if any(r[x] for r in g2)]
        hand = [(gx - fx0) / G['SC'] + 12 - cs[0], (gy - fy0) / G['SC'] + 12 - rows[0], dn[1], dn[0]] if inf else None
        BASES.append({'g': [r[cs[0]:cs[-1] + 1] for r in g2[rows[0]:rows[-1] + 1]], 'hand': hand})
    out[f'pintada·{MODE}'] = fr
    out['estable·fino'] = estable(fr)
O = json.load(open(f'{S}/otros.json'))
K = 6; PW, PH, LAB = 36 * K, 32 * K, 20
Fn = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 12)
cols = list(out.items()) + [('contrabandista', None), ('héroe de hoy', None)]
def draw(d, g, cx, base):
    h = len(g); xs = [x for r in g[-3:] for x, c in enumerate(r) if c]; foot = sum(xs) / len(xs)
    for y in range(h):
        for x, c in enumerate(g[y]):
            if c: d.rectangle([round(cx - foot * K) + x * K, base - (h - y) * K, round(cx - foot * K) + x * K + K - 1, base - (h - y) * K + K - 1], fill=c)
    return h
def trimj(g):
    g = [r for r in g if any(r)]; c = [x for x in range(len(g[0])) if any(r[x] for r in g)]; return [r[c[0]:c[-1] + 1] for r in g]
frames = []
seq = [0, 1, 2, 3, 4, 3, 2, 1]
for f in range(16):
    img = Image.new('RGB', (PW * len(cols), PH + LAB), '#e6e0cc'); d = ImageDraw.Draw(img)
    for c, (name, fr) in enumerate(cols):
        k = seq[(f // 2) % len(seq)]
        g = fr[k] if fr else trimj(O['contrabandista' if name == 'contrabandista' else 'heroe_hoy']['idle'])
        base = PH - 6
        for yy in range(0, 34, 2): d.line([c * PW, base - yy * K, c * PW + 6, base - yy * K], fill='#bdb49a')
        h = draw(d, g, c * PW + PW // 2, base)
        d.rectangle([c * PW + 2, base + 6, (c + 1) * PW - 2, base + LAB + 4], fill='#3b3326')
        d.text((c * PW + 5, base + 8), f'{name} {h}px' + (f' q{k+1}' if fr else ''), font=Fn, fill='#f4efe0')
    frames.append(img)
frames[0].save(f'{S}/quieto2.gif', save_all=True, append_images=frames[1:], duration=100, loop=0)
frames[0].save(f'{S}/quieto2.png')
st = Image.new('RGB', (5 * PW, 2 * (PH + LAB)), '#e6e0cc'); d = ImageDraw.Draw(st)
for r, key in enumerate(('pintada·fino', 'estable·fino')):
    for k in range(5):
        base = r * (PH + LAB) + PH - 6; draw(d, out[key][k], k * PW + PW // 2, base)
        d.rectangle([k * PW + 2, base + 6, (k + 1) * PW - 2, base + LAB + 4], fill='#3b3326')
        d.text((k * PW + 5, base + 8), f'{key} quieto_{k+1}', font=Fn, fill='#f4efe0')
st.save(f'{S}/tira.png')
json.dump({k: v for k, v in out.items()}, open(f'{S}/quieto2.json', 'w'))
json.dump(BASES, open(f'{S}/bases.json', 'w'))
