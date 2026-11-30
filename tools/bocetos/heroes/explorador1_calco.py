"""Calco del explorador (hoja ya pixelada pero reescalada, fondo transparente): una sola escala para todas las filas
(las cabezas miden igual en toda la hoja). Sale de explorador1_calco.py a partir de clerigo1_calco.py."""
import sys, os, json, numpy as np
sys.path.insert(0, 'tools/bocetos/enemigos')
from PIL import Image, ImageDraw
from calco3 import kmedias, hexc
S = os.environ['S']
src = open(f'{S}/gifs2.py').read(); lib = src[src.index('def caja('):src.index('names, rngs = [], []')]
G = {'np': np, 'Image': Image, 'ImageDraw': ImageDraw, 'kmedias': kmedias, 'hexc': hexc, 'MODE': 'fino', 'math': __import__('math'), 'SC': 1}
exec(lib, G)
A = np.array(Image.open(f'{S}/../images/14.webp').convert('RGBA'))
A[..., 3] = np.where(A[..., 3] > 128, 255, 0).astype(np.uint8)
PAD = 30; A = np.pad(A, ((PAD, PAD), (PAD, PAD), (0, 0)))
R = {'quieto': ((24, 164), [(87, 184), (303, 399), (516, 614), (732, 827)]),
     'andar': ((205, 339), [(87, 175), (314, 379), (518, 604), (748, 813), (948, 1030)]),
     'ataque': ((377, 514), [(87, 184), (292, 399), (513, 656), (751, 885), (964, 1099), (1200, 1299)]),
     'herido': ((552, 681), [(88, 184), (292, 395), (521, 623), (732, 827)]),
     'caida': ((721, 846), [(88, 184), (294, 396), (512, 628), (736, 882), (980, 1135), (1211, 1382)]),
     'celebrar': ((882, 1014), [(88, 185), (291, 397), (520, 616), (733, 828)])}
src_ = lambda k, i: A
boxes = {k: [G['caja'](src_(k, i), x0 + PAD - 2, x1 + PAD + 2, y0 + PAD - 2, y1 + PAD + 2) for i, (x0, x1) in enumerate(xs)] for k, ((y0, y1), xs) in R.items()}
px = []
for b in sum(boxes.values(), []):
    x0, y0, x1, y1 = b; sub = A[y0:y1, x0:x1].astype(int); m = sub[..., 3] > 200
    r, g, bb = sub[..., 0], sub[..., 1], sub[..., 2]; piel = (r > 120) & (r > g * 1.25) & (g > bb) & (g > 60)
    px.append(sub[..., :3][m & ~piel])
px = np.vstack(px).astype(float); sel = px[np.random.default_rng(4).choice(len(px), min(len(px), 25000), replace=False)]
pal = [hexc(c) for c in kmedias(sel, 14)] + ['#985740', '#c07254']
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
# Las filas no miden lo mismo (cabeza igual, cuerpo más largo en quieto, andar y ataque). Usuario: mejor bajar el
# quieto que estirar el resto (explorador más bajito que el guerrero). Se quitan filas del cuerpo (tronco y piernas),
# lejos de la cabeza: todas las animaciones quedan a la altura de herido, caída y celebrar (21 px).
ESTIRA = {'quieto': -2, 'andar': -1, 'ataque': -1}
SKN = {'#985740', '#c07254', '#cdaf9f'}
def cabeza(g):
    m = np.array([[c in SKN for c in r] for r in g]); cs = sorted(G['comps'](m), key=len, reverse=True); c = cs[0]
    return c[:, 1].min(), c[:, 0].min(), c[:, 1].max(), c[:, 0].max()
def estira(g, n):
    x0, y0, x1, y1 = cabeza(g); h, w = len(g), len(g[0])
    if h >= 17:  # de pie: una fila en el tronco y otra en las piernas
        for f in (2 / 3, 1 / 3)[:abs(n)]:
            y = y1 + 1 + int((len(g) - y1 - 1) * f)
            if n > 0: g.insert(y, g[y][:])
            else: g.pop(y)
    else:  # tendido: columnas del cuerpo, al otro lado de la cabeza
        for f in (2 / 3, 1 / 3)[:abs(n)]:
            x = x1 + 1 + int((w - x1 - 1) * f); [r.insert(x, r[x]) for r in g]
    return g
for k, n in ESTIRA.items(): out[k] = [estira(g, n) for g in out[k]]
for k in out: print(k, [f'{len(g[0])}x{len(g)}' for g in out[k]])
json.dump(out, open(f'{S}/explorador1.json', 'w')); print(pal)
K = 5; CW, CH = 34 * K, 32 * K
im = Image.new('RGB', (6 * CW, 6 * CH), '#e6e0cc'); d = ImageDraw.Draw(im)
for r, k in enumerate(out):
    for c, g in enumerate(out[k]):
        h = len(g); xs = [x for row in g[-3:] for x, v in enumerate(row) if v]; foot = sum(xs) / len(xs)
        ox = c * CW + CW // 2 - round(foot * K); base = r * CH + CH - 6
        for y, row in enumerate(g):
            for x, v in enumerate(row):
                if v: d.rectangle([ox + x * K, base - (h - y) * K, ox + x * K + K - 1, base - (h - y) * K + K - 1], fill=v)
im.save(f'{S}/explorador1.png')
