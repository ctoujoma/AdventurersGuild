"""Calco del clérigo (hoja ya pixelada a rejilla de 6 px, fondo blanco): una sola escala para todas las filas
(la de la rejilla), así todas las animaciones quedan al mismo tamaño en px. Andar: la segunda versión (B)."""
import sys, os, json, numpy as np
sys.path.insert(0, 'tools/bocetos/enemigos')
from PIL import Image, ImageDraw
from calco3 import kmedias, hexc
S = os.environ['S']
src = open(f'{S}/gifs2.py').read(); lib = src[src.index('def caja('):src.index('names, rngs = [], []')]
G = {'np': np, 'Image': Image, 'ImageDraw': ImageDraw, 'kmedias': kmedias, 'hexc': hexc, 'MODE': 'fino', 'math': __import__('math'), 'SC': 1}
exec(lib, G)
A = np.array(Image.open(f'{S}/../images/13.webp').convert('RGBA'))
# fondo: el blanco unido al borde (la túnica es blanca, no se puede quitar todo lo claro)
cl = A[..., :3].min(-1) >= 236; bg = np.zeros(cl.shape, bool); h, w = cl.shape
st = [(y, x) for y in (0, h - 1) for x in range(w)] + [(y, x) for x in (0, w - 1) for y in range(h)]
while st:
    y, x = st.pop()
    if 0 <= y < h and 0 <= x < w and cl[y, x] and not bg[y, x]:
        bg[y, x] = True; st += [(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)]
A[..., 3] = np.where(bg, 0, 255).astype(np.uint8)
PAD = 30; A = np.pad(A, ((PAD, PAD), (PAD, PAD), (0, 0)))
# ataque 4 y 5 se tocan (el puño del 4 llega al 5): cada uno se queda con sus manchas, por cercanía al centro de cada figura
def separa(A, y0, y1, x0, x1, xm):
    m = A[y0:y1, x0:x1, 3] > 128; izq = np.zeros(m.shape, bool)
    cs = sorted(G['comps'](m), key=len, reverse=True)
    if len(cs[0]) > 1.5 * len(cs[1]):  # unidas: se parte por la columna xm
        izq[:, :xm - x0] = True; izq &= m
    else:
        cx = [c[:, 1].mean() for c in cs[:2]]; L = cs[int(np.argmin(cx))]
        for c in cs:
            d = [abs(c[:, 1].mean() - k) for k in cx]
            if (c is L) or (c is not cs[0] and c is not cs[1] and d[int(np.argmin(cx))] < d[int(np.argmax(cx))]): izq[c[:, 0], c[:, 1]] = True
    A1, A2 = A.copy(), A.copy(); A1[y0:y1, x0:x1, 3][~izq] = 0; A2[y0:y1, x0:x1, 3][izq] = 0
    return A1, A2
A4, A5 = separa(A, 431 + PAD - 2, 595 + PAD + 2, 466 + PAD - 2, 743 + PAD + 2, 604 + PAD)
R = {'quieto': ((35, 205), [(39, 143), (183, 287), (333, 437), (501, 605)]),
     'andar': ((239, 405), [(649, 747), (838, 931), (1022, 1110), (1187, 1288)]),
     'ataque': ((431, 595), [(33, 149), (177, 293), (327, 436), (466, 660), (560, 743), (765, 881)]),
     'herido': ((635, 793), [(33, 149), (171, 287), (321, 443), (465, 580)]),
     'caida': ((833, 991), [(33, 148), (171, 287), (303, 413), (441, 581), (585, 730), (735, 893)]),
     'celebrar': ((1019, 1189), [(33, 125), (184, 280), (333, 431), (477, 568)])}
SRC = {('ataque', 3): A4, ('ataque', 4): A5}
src_ = lambda k, i: SRC.get((k, i), A)
boxes = {k: [G['caja'](src_(k, i), x0 + PAD - 2, x1 + PAD + 2, y0 + PAD - 2, y1 + PAD + 2) for i, (x0, x1) in enumerate(xs)] for k, ((y0, y1), xs) in R.items()}
px = []
for b in sum(boxes.values(), []):
    x0, y0, x1, y1 = b; sub = A[y0:y1, x0:x1].astype(int); m = sub[..., 3] > 200
    r, g, bb = sub[..., 0], sub[..., 1], sub[..., 2]; piel = (r > 120) & (r > g * 1.25) & (g > bb) & (g > 60)
    px.append(sub[..., :3][m & ~piel])
px = np.vstack(px).astype(float); sel = px[np.random.default_rng(4).choice(len(px), min(len(px), 25000), replace=False)]
pal = [hexc(c) for c in kmedias(sel, 12)] + ['#985740', '#c07254']
SC = float(os.environ.get('ESCALA', 6))  # la rejilla de la hoja
def limpia(g):  # fuera las motas sueltas (restos del vecino o del halo del webp)
    m = np.array([[c is not None for c in r] for r in g]); cs = sorted(G['comps'](m), key=len, reverse=True)
    for c in cs[1:]:
        if len(c) < 6:
            for y, x in c: g[y][x] = None
    return g
MARRON = min(pal, key=lambda c: sum((int(c[j:j + 2], 16) - v) ** 2 for j, v in ((1, 105), (3, 64), (5, 49))))
def piel_oscura(g):  # (los ojos, rodeados de piel, se quedan) la sombra de la cara sale del marrón de botas y cinturón: lo que toca la piel pasa a sombra de piel
    SK = {'#985740', '#c07254'}; h, w = len(g), len(g[0]); g0 = [r[:] for r in g]
    ojo = lambda X, Y: sum(0 <= X + a < w and 0 <= Y + b < h and g0[Y + b][X + a] in SK for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))) >= 3
    st = [(x, y) for y in range(h) for x in range(w) if g[y][x] in SK]
    while st:
        x, y = st.pop()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            X, Y = x + dx, y + dy
            if 0 <= X < w and 0 <= Y < h - 3 and g[Y][X] == MARRON and not ojo(X, Y): g[Y][X] = '#985740'; st.append((X, Y))
    return g
out = {k: [piel_oscura(G['trim'](limpia(G['reduce'](src_(k, i), b, pal, SC)[0]))) for i, b in enumerate(bx)] for k, bx in boxes.items()}
for k in out: print(k, [f'{len(g[0])}x{len(g)}' for g in out[k]])
json.dump(out, open(f'{S}/clerigo1.json', 'w')); print(pal)
K = 5; CW, CH = 34 * K, 32 * K
im = Image.new('RGB', (6 * CW, 6 * CH), '#e6e0cc'); d = ImageDraw.Draw(im)
for r, k in enumerate(out):
    for c, g in enumerate(out[k]):
        h = len(g); xs = [x for row in g[-3:] for x, v in enumerate(row) if v]; foot = sum(xs) / len(xs)
        ox = c * CW + CW // 2 - round(foot * K); base = r * CH + CH - 6
        for y, row in enumerate(g):
            for x, v in enumerate(row):
                if v: d.rectangle([ox + x * K, base - (h - y) * K, ox + x * K + K - 1, base - (h - y) * K + K - 1], fill=v)
im.save(f'{S}/clerigo1.png')
