"""Calco del pícaro: quieto, andar, herido y caída de su hoja pixelada (9.png); ataque y celebrar de la hoja guía rellena (10.webp)."""
import sys, os, json, numpy as np
from collections import deque
sys.path.insert(0, 'tools/bocetos/enemigos')
from PIL import Image, ImageDraw
from calco3 import kmedias, hexc
S = os.environ['S']
src = open(f'{S}/gifs2.py').read(); lib = src[src.index('def caja('):src.index('names, rngs = [], []')]
G = {'np': np, 'Image': Image, 'ImageDraw': ImageDraw, 'kmedias': kmedias, 'hexc': hexc, 'MODE': 'fino', 'math': __import__('math'), 'SC': 1}
exec(lib, G)
def sin_fondo(a, es_fondo):
    H, W = es_fondo.shape; bg = np.zeros_like(es_fondo); q = deque()
    for x in range(W):
        for y in (0, H - 1):
            if es_fondo[y, x]: bg[y, x] = 1; q.append((y, x))
    for y in range(H):
        for x in (0, W - 1):
            if es_fondo[y, x] and not bg[y, x]: bg[y, x] = 1; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            Y, X = y + dy, x + dx
            if 0 <= Y < H and 0 <= X < W and es_fondo[Y, X] and not bg[Y, X]: bg[Y, X] = 1; q.append((Y, X))
    a[..., 3] = np.where(bg, 0, 255).astype(np.uint8); return a
# hoja 1: pixelada, fondo blanco
A = np.array(Image.open(f'{S}/../images/9.png').convert('RGBA'))
A = sin_fondo(A, A[..., :3].min(-1) > 200)
R1 = {'quieto': ((10, 143), [(51, 151), (239, 339), (427, 527), (615, 716)]),
      'andar': ((159, 298), [(56, 135), (261, 317), (431, 510), (621, 693)]),
      'herido': ((475, 608), [(51, 145), (217, 334), (427, 544), (616, 710)]),
      'caida': ((630, 763), [(46, 151), (217, 334), (400, 511), (577, 727), (766, 921), (947, 1119)])}
# hoja 2: la guía rellena (casillas de 130×180 desde x=10, filas cada 212 desde y=50): solo el interior de cada casilla
B0 = np.array(Image.open(f'{S}/../images/10.webp').convert('RGBA')).astype(int)
B = np.zeros_like(B0)
def casilla(r, i): x = 10 + i * 130; y = 50 + r * 212; return x + 7, y + 3, x + 124, y + 178
for r, n in ((2, 6), (5, 4)):
    for i in range(n):
        x0, y0, x1, y1 = casilla(r, i); B[y0:y1, x0:x1] = B0[y0:y1, x0:x1]
rgb = B[..., :3]
crema = np.abs(rgb - [244, 239, 224]).sum(-1) < 45
linea = np.abs(rgb - [207, 198, 173]).sum(-1) < 40
B[..., 3] = np.where((B[..., 3] > 0) & ~crema & ~linea & (rgb.sum(-1) > 0), 255, 0)
B = B.astype(np.uint8)
R2 = {'ataque': (2, 6), 'celebrar': (5, 4)}
# paleta común: k-medias sin la piel, y la piel del guerrero (así cabeza, puños y recolor de piel funcionan igual)
def figura(a, boxes):
    px = []
    for x0, y0, x1, y1 in boxes:
        sub = a[y0:y1, x0:x1].astype(int); m = sub[..., 3] > 200
        r, g, b = sub[..., 0], sub[..., 1], sub[..., 2]
        piel = (r > 120) & (r > g * 1.25) & (g > b) & (g > 60)
        px.append(sub[..., :3][m & ~piel])
    return np.vstack(px).astype(float)
boxes1 = {k: [G['caja'](A, x0 - 2, x1 + 2, y0 - 2, y1 + 2) for x0, x1 in xs] for k, ((y0, y1), xs) in R1.items()}
boxes2 = {k: [G['caja'](B, *[casilla(r, i)[j] for j in (0, 2, 1, 3)]) for i in range(n)] for k, (r, n) in R2.items()}
px = np.vstack([figura(A, sum(boxes1.values(), [])), figura(B, sum(boxes2.values(), []))])
sel = px[np.random.default_rng(3).choice(len(px), min(len(px), 25000), replace=False)]
PIEL = ['#985740', '#c07254']
pal = [hexc(c) for c in kmedias(sel, 12)] + PIEL
out = {}; ESC = {}
for a, bx in ((A, boxes1), (B, boxes2)):
    for k, boxes in bx.items():
        # celebrar empieza con el puño en alto: su primera postura no mide la altura; va a la escala del ataque (misma hoja)
        sc = ESC['ataque'] if k == 'celebrar' else (boxes[0][3] - boxes[0][1]) / 24; ESC[k] = sc
        if a is B: sc *= float(os.environ.get('FGUIA', 1))
        out[k] = [G['trim'](G['reduce'](a, b, pal, sc)[0]) for b in boxes]
        print(k, round(sc, 2), [f'{len(g[0])}x{len(g)}' for g in out[k]])
out = {k: out[k] for k in ('quieto', 'andar', 'ataque', 'herido', 'caida', 'celebrar')}
json.dump(out, open(os.environ.get('OUTJ', f'{S}/picaro1.json'), 'w')); json.dump(pal, open(f'{S}/picaro1-pal.json', 'w'))
K = 5; CW, CH = 34 * K, 30 * K
im = Image.new('RGB', (6 * CW, 6 * CH), '#e6e0cc'); d = ImageDraw.Draw(im)
for r, k in enumerate(out):
    for c, g in enumerate(out[k]):
        h = len(g); xs = [x for row in g[-3:] for x, v in enumerate(row) if v]; foot = sum(xs) / len(xs)
        ox = c * CW + CW // 2 - round(foot * K); base = r * CH + CH - 6
        for y, row in enumerate(g):
            for x, v in enumerate(row):
                if v: d.rectangle([ox + x * K, base - (h - y) * K, ox + x * K + K - 1, base - (h - y) * K + K - 1], fill=v)
im.save(os.environ.get('OUTP', f'{S}/picaro1.png'))
print(pal)
