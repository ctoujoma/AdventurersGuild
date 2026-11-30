"""Láminas para encargar clérigo y explorador: los tres héroes terminados (24 px ×8) y la hoja guía.
Lee los marcos del repo (copia del taller). Uso: python3 referencias_clase2.py"""
import json, glob, os
from PIL import Image, ImageDraw
AQUI = os.path.dirname(os.path.abspath(__file__)); OUT = f'{AQUI}/encargo-clerigo-explorador'
CH = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
POSES = ['quieto', 'andar', 'ataque', 'herido', 'caida', 'celebrar']
K = 8; CW, CHH = 36, 32
def filas(pref):
    docs = sorted((json.load(open(f)) for f in glob.glob(f'{AQUI}/marcos/{pref}-*.json')), key=lambda d: d['orden'])
    rows = {k: [] for k in POSES}
    for d in docs:
        if d.get('fuera'): continue
        g = [[None if c == '.' else d['paleta'][CH.index(c)] for c in r] for r in d['filas']]
        ys = [y for y, r in enumerate(g) if any(r)]; xs = [x for x in range(len(g[0])) if any(r[x] for r in g)]
        rows[d['pose']].append([r[xs[0]:xs[-1] + 1] for r in g[ys[0]:ys[-1] + 1]])
    return rows
def foot(g):
    xs = [x for r in g[-3:] for x, c in enumerate(r) if c]; return sum(xs) / len(xs)
def pinta(d, g, cx, base):
    h = len(g); ox = cx - round(foot(g) * K)
    for y, row in enumerate(g):
        for x, v in enumerate(row):
            if v: d.rectangle([ox + x * K, base - (h - y) * K, ox + x * K + K - 1, base - (h - y) * K + K - 1], fill=v)
def hoja(rows):
    ncol = max(len(v) for v in rows.values())
    im = Image.new('RGBA', (ncol * CW * K, len(POSES) * CHH * K), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for r, k in enumerate(POSES):
        for c, g in enumerate(rows[k]): pinta(d, g, c * CW * K + CW * K // 2, (r + 1) * CHH * K - 2 * K)
    return im
# 1) los tres héroes, una columna por clase y una fila por animación (primer fotograma): estilo, escala y variedad
clases = [filas(p) for p in ('g3', 'p1', 'm1')]
fam = Image.new('RGBA', (3 * CW * K, len(POSES) * CHH * K), (0, 0, 0, 0)); d = ImageDraw.Draw(fam)
for c, rows in enumerate(clases):
    for r, k in enumerate(POSES): pinta(d, rows[k][len(rows[k]) // 2 if k == 'ataque' else 0], c * CW * K + CW * K // 2, (r + 1) * CHH * K - 2 * K)
fam.save(f'{OUT}/1-heroes-terminados-24px-x8.png')
# 2) guerrero completo: pose de cada fotograma
hoja(clases[0]).save(f'{OUT}/2-guerrero-terminado-24px-x8.png')
print({k: len(v) for k, v in clases[0].items()})
