import sys, os, json, numpy as np
sys.path.insert(0, 'tools/bocetos/enemigos')
from PIL import Image, ImageDraw, ImageFont
from calco3 import kmedias, hexc
S = os.environ['S']
src = open(f'{S}/gifs2.py').read()
lib = src[src.index('def caja('):src.index('names, rngs = [], []')]
G = {'np': np, 'Image': Image, 'ImageDraw': ImageDraw, 'kmedias': kmedias, 'hexc': hexc, 'MODE': 'fino', 'math': __import__('math'), 'SC': 6.5}
exec(lib, G)
a = np.array(Image.open(f'{S}/../images/7.webp').convert('RGBA'))
a[..., 3] = np.where(a[..., 3] > 128, 255, 0).astype(np.uint8)
ROWS = [('quieto', (12, 175), [(144, 257), (313, 430), (483, 600), (653, 769)]),
        ('andar', (194, 353), [(142, 256), (316, 415), (490, 560), (630, 739), (790, 897), (954, 1047), (1123, 1202), (1277, 1383)]),
        ('ataque', (368, 528), [(145, 264), (320, 444), (512, 622), (677, 825), (868, 1013), (1071, 1191)]),
        ('herido', (547, 685), [(138, 249), (311, 432), (489, 614), (656, 769)]),
        ('caida', (701, 842), [(143, 259), (335, 459), (523, 640), (704, 860), (909, 1074), (1124, 1308)]),
        ('celebrar', (849, 1016), [(143, 262), (313, 435), (490, 597), (655, 775)])]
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
json.dump(out, open(f'{S}/hoja4.json', 'w'))
