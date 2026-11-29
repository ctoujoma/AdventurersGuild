import sys, os, json, numpy as np
sys.path.insert(0, 'tools/bocetos/enemigos')
from PIL import Image, ImageDraw, ImageFont
from calco3 import kmedias, hexc
S = os.environ['S']
src = open(f'{S}/gifs2.py').read()
lib = src[src.index('def caja('):src.index('names, rngs = [], []')]
G = {'np': np, 'Image': Image, 'ImageDraw': ImageDraw, 'kmedias': kmedias, 'hexc': hexc, 'MODE': 'fino', 'math': __import__('math'), 'SC': 6.5}
exec(lib, G)
a = np.array(Image.open(f'{S}/../images/5.webp').convert('RGBA'))
a[..., 3] = np.where(a[..., 3] > 128, 255, 0).astype(np.uint8)
ROWS = [('quieto', (15, 175), [(146, 258), (314, 431), (485, 600), (655, 769)]),
        ('andar', (195, 352), [(144, 253), (314, 422), (485, 560), (649, 717), (787, 885), (950, 1046), (1114, 1219), (1280, 1378)]),
        ('ataque', (365, 527), [(146, 266), (326, 447), (516, 624), (680, 824), (871, 1014), (1073, 1190)]),
        ('herido', (548, 685), [(138, 247), (316, 431), (488, 607), (656, 769)]),
        ('caida', (702, 842), [(144, 258), (339, 455), (525, 639), (704, 855), (908, 1071), (1125, 1307)]),
        ('celebrar', (853, 1017), [(145, 258), (314, 432), (493, 598), (657, 776)])]
NCOL = int(os.environ.get('NCOL', 14))
boxes_all = []
for name, (y0, y1), xs in ROWS:
    for x0, x1 in xs: boxes_all.append(G['caja'](a, x0 - 3, x1 + 3, y0 - 3, y1 + 3))
pal = G['paleta'](a, boxes_all, NCOL, ())
out = {}; k = 0
for name, (y0, y1), xs in ROWS:
    # cada fila trae su escala: la primera es la postura neutra y debe medir 24 px
    h0 = boxes_all[k][3] - boxes_all[k][1]; sc = h0 / 24
    fr = []
    for i in range(len(xs)):
        g, fx0, fy0 = G['reduce'](a, boxes_all[k], pal, sc); fr.append(G['trim'](g)); k += 1
    out[name] = fr
    print(name, 'escala', round(sc, 2), [f'{len(g[0])}x{len(g)}' for g in fr])
json.dump(out, open(f'{S}/hoja3.json', 'w'))
