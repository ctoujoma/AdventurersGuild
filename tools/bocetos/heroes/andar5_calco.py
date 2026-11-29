import sys, os, json, numpy as np
from collections import deque
sys.path.insert(0, 'tools/bocetos/enemigos')
from PIL import Image, ImageDraw
from calco3 import kmedias, hexc
S = os.environ['S']
src = open(f'{S}/gifs2.py').read(); lib = src[src.index('def caja('):src.index('names, rngs = [], []')]
G = {'np': np, 'Image': Image, 'ImageDraw': ImageDraw, 'kmedias': kmedias, 'hexc': hexc, 'MODE': 'fino', 'math': __import__('math'), 'SC': 1}
exec(lib, G)
a = np.array(Image.open(f'{S}/../images/8.png').convert('RGBA'))
light = a[..., :3].min(-1) > 200
H, W = light.shape; bg = np.zeros_like(light); q = deque()
for x in range(W):
    for y in (0, H - 1):
        if light[y, x] and not bg[y, x]: bg[y, x] = 1; q.append((y, x))
for y in range(H):
    for x in (0, W - 1):
        if light[y, x] and not bg[y, x]: bg[y, x] = 1; q.append((y, x))
while q:
    y, x = q.popleft()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        Y, X = y + dy, x + dx
        if 0 <= Y < H and 0 <= X < W and light[Y, X] and not bg[Y, X]: bg[Y, X] = 1; q.append((Y, X))
a[..., 3] = np.where(bg, 0, 255).astype(np.uint8)
# la hoja viene algo más oscura que la del guerrero: se iguala el brillo (túnica 139 → 153, piel 177 → 188)
a[..., :3] = np.clip(a[..., :3].astype(float) * 1.07, 0, 255).astype(np.uint8)
XS = [(24, 243), (322, 466), (541, 737), (801, 979), (1046, 1254)]
boxes = [G['caja'](a, x0 - 2, x1 + 2, 0, H) for x0, x1 in XS]
pal = json.load(open(f'{S}/datos4.json'))['pal']  # la paleta del guerrero ya calcado: mismas familias (ropa, piel, botas)
sc = (boxes[0][3] - boxes[0][1]) / 24
fr = [G['trim'](G['reduce'](a, b, pal, sc)[0]) for b in boxes]
print('escala', round(sc, 2), [f'{len(g[0])}x{len(g)}' for g in fr])
json.dump(fr, open(f'{S}/andar5.json', 'w'))
K = 8; im = Image.new('RGB', (5 * 30 * K, 28 * K), '#e6e0cc'); d = ImageDraw.Draw(im)
for i, g in enumerate(fr):
    h = len(g)
    for y, r in enumerate(g):
        for x, c in enumerate(r):
            if c: d.rectangle([i * 30 * K + x * K, (27 - h) * K + y * K, i * 30 * K + x * K + K - 1, (27 - h) * K + y * K + K - 1], fill=c)
im.save(f'{S}/andar5.png')
