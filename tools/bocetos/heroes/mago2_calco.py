"""Calco del mago (hoja ya pixelada, fondo transparente): cada fila a su escala; paleta con k-medias sin la piel y la piel del guerrero."""
import sys, os, json, numpy as np
sys.path.insert(0, 'tools/bocetos/enemigos')
from PIL import Image, ImageDraw
from calco3 import kmedias, hexc
S = os.environ['S']
src = open(f'{S}/gifs2.py').read(); lib = src[src.index('def caja('):src.index('names, rngs = [], []')]
G = {'np': np, 'Image': Image, 'ImageDraw': ImageDraw, 'kmedias': kmedias, 'hexc': hexc, 'MODE': 'fino', 'math': __import__('math'), 'SC': 1}
exec(lib, G)
A = np.array(Image.open(f'{S}/../images/12.webp').convert('RGBA'))
A[..., 3] = np.where((A[..., 3] > 128) & (A[..., :3].min(-1) < 235), 255, 0).astype(np.uint8)  # fuera lo blanco suelto
# más ancho (usuario: la cabeza era muy estrecha): la hoja se estira en horizontal antes de calcar, y un margen alrededor
FX = float(os.environ.get('ANCHO', 1.0)); PAD = 30
im = Image.fromarray(A); im = im.resize((round(im.width * FX), im.height), Image.NEAREST)
A = np.pad(np.array(im), ((PAD, PAD), (PAD, PAD), (0, 0)))
R = {'quieto': ((19, 216), [(69, 153), (190, 261), (303, 383), (518, 603), (742, 827)]),
     'andar': ((239, 426), [(55, 149), (196, 252), (292, 386), (432, 521), (558, 651)]),
     'ataque': ((445, 628), [(36, 126), (177, 261), (326, 444), (485, 598), (639, 715), (780, 864)]),
     'herido': ((647, 819), [(36, 121), (181, 266), (326, 420), (481, 565)]),
     'caida': ((834, 1004), [(36, 121), (168, 289), (308, 443), (448, 589), (597, 738), (747, 893)]),
     'celebrar': ((1012, 1195), [(36, 125), (186, 275), (336, 415), (485, 575)])}
boxes = {k: [G['caja'](A, round(x0 * FX) + PAD - 3, round(x1 * FX) + PAD + 3, y0 + PAD - 2, y1 + PAD + 2) for x0, x1 in xs] for k, ((y0, y1), xs) in R.items()}
px = []
for b in sum(boxes.values(), []):
    x0, y0, x1, y1 = b; sub = A[y0:y1, x0:x1].astype(int); m = sub[..., 3] > 200
    r, g, bb = sub[..., 0], sub[..., 1], sub[..., 2]; piel = (r > 120) & (r > g * 1.25) & (g > bb) & (g > 60)
    px.append(sub[..., :3][m & ~piel])
px = np.vstack(px).astype(float); sel = px[np.random.default_rng(4).choice(len(px), min(len(px), 25000), replace=False)]
pal = [hexc(c) for c in kmedias(sel, 12)] + ['#985740', '#c07254']
def piel_oscura(g):
    # la sombra de la cara sale del marrón de las botas: lo que toca la piel pasa a la sombra de piel (cabeza y puños se detectan bien)
    SK = {'#985740', '#c07254'}; h, w = len(g), len(g[0]); st = [(x, y) for y in range(h) for x in range(w) if g[y][x] in SK]
    while st:
        x, y = st.pop()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            X, Y = x + dx, y + dy
            if 0 <= X < w and 0 <= Y < h - 3 and g[Y][X] == MARRON: g[Y][X] = '#985740'; st.append((X, Y))
    return g
MARRON = min(pal, key=lambda c: sum((int(c[j:j + 2], 16) - v) ** 2 for j, v in ((1, 103), (3, 62), (5, 47))))  # el marrón de botas y sombra de la cara
out = {}; ESC = {}
for k, bx in boxes.items():
    # la primera postura de cada fila mide 24 px; celebrar empieza con el puño en alto: a la escala del ataque
    sc = ESC['ataque'] if k == 'celebrar' else (bx[0][3] - bx[0][1]) / float(os.environ.get('ALTO', 24)); ESC[k] = sc
    out[k] = [piel_oscura(G['trim'](G['reduce'](A, b, pal, sc)[0])) for b in bx]
    print(k, round(sc, 2), [f'{len(g[0])}x{len(g)}' for g in out[k]])
json.dump(out, open(f'{S}/mago2.json', 'w')); print(pal)
K = 5; CW, CH = 34 * K, 30 * K
im = Image.new('RGB', (6 * CW, 6 * CH), '#e6e0cc'); d = ImageDraw.Draw(im)
for r, k in enumerate(out):
    for c, g in enumerate(out[k]):
        h = len(g); xs = [x for row in g[-3:] for x, v in enumerate(row) if v]; foot = sum(xs) / len(xs)
        ox = c * CW + CW // 2 - round(foot * K); base = r * CH + CH - 6
        for y, row in enumerate(g):
            for x, v in enumerate(row):
                if v: d.rectangle([ox + x * K, base - (h - y) * K, ox + x * K + K - 1, base - (h - y) * K + K - 1], fill=v)
im.save(f'{S}/mago2.png')
