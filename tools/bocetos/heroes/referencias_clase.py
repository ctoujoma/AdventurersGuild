"""Láminas para pedir otra clase a la IA: el guerrero terminado (24 px ×8), con y sin nombres, y la hoja guía con los fotogramas que usamos."""
import json, glob, os
from PIL import Image, ImageDraw, ImageFont
S = os.environ['S']; OUT = f'{S}/picaro'
CH = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
docs = sorted((json.load(open(f)) for f in glob.glob(f'{S}/taller/leido6/marcos/g3-*.json')), key=lambda d: d['orden'])
POSES = ['quieto', 'andar', 'ataque', 'herido', 'caida', 'celebrar']
rows = {k: [] for k in POSES}
for d in docs:
    if d.get('fuera'): continue
    g = [[None if c == '.' else d['paleta'][CH.index(c)] for c in r] for r in d['filas']]
    ys = [y for y, r in enumerate(g) if any(r)]; xs = [x for x in range(len(g[0])) if any(r[x] for r in g)]
    rows[d['pose']].append([r[xs[0]:xs[-1] + 1] for r in g[ys[0]:ys[-1] + 1]])
K = 8; CW, CH_ = 34, 28  # celda en píxeles de juego
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 18)
NOMBRE = {'quieto': 'quieto', 'andar': 'andar', 'ataque': 'ataque', 'herido': 'herido', 'caida': 'caída', 'celebrar': 'celebrar'}
def foot(g):
    xs = [x for r in g[-3:] for x, c in enumerate(r) if c]; return sum(xs) / len(xs)
def sheet(labels):
    ncol = max(len(v) for v in rows.values()); LAB = 26 if labels else 0
    im = Image.new('RGBA', (ncol * CW * K, len(POSES) * (CH_ * K + LAB)), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for r, k in enumerate(POSES):
        for c, g in enumerate(rows[k]):
            h = len(g); ox = c * CW * K + CW * K // 2 - round(foot(g) * K); base = r * (CH_ * K + LAB) + CH_ * K - 2 * K
            for y, row in enumerate(g):
                for x, v in enumerate(row):
                    if v: d.rectangle([ox + x * K, base - (h - y) * K, ox + x * K + K - 1, base - (h - y) * K + K - 1], fill=v)
            if labels:
                d.rectangle([c * CW * K + 4, base + 4, (c + 1) * CW * K - 4, base + LAB], fill='#3b3326')
                d.text((c * CW * K + 10, base + 6), f'{NOMBRE[k]}_{c + 1}', font=F, fill='#f4efe0')
    return im
sheet(False).save(f'{OUT}/2-guerrero-terminado-24px-x8.png')
g = sheet(True); bg = Image.new('RGBA', g.size, '#e6e0cc'); bg.alpha_composite(g); bg.convert('RGB').save(f'{OUT}/guerrero-terminado-con-nombres.png')
# hoja guía con los fotogramas que de verdad usamos
F2 = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 13)
BW, BH, LB = 130, 180, 22; ncol = max(len(v) for v in rows.values())
gu = Image.new('RGB', (ncol * BW + 20, 50 + len(POSES) * (BH + LB + 10)), '#f4efe0'); d = ImageDraw.Draw(gu)
d.text((10, 12), 'HOJA GUÍA · una fila por animación, mirando a la derecha, figura ~150 px, fondo transparente', font=F2, fill='#222')
y = 50
for k in POSES:
    for i in range(len(rows[k])):
        x = 10 + i * BW
        d.rectangle([x + 4, y, x + BW - 4, y + BH], outline='#9a8f74', width=2)
        d.line([x + 4, y + BH - 12, x + BW - 4, y + BH - 12], fill='#cfc6ad')
        d.rectangle([x + 4, y + BH, x + BW - 4, y + BH + LB], fill='#3b3326'); d.text((x + 10, y + BH + 3), f'{NOMBRE[k]}_{i + 1}', font=F2, fill='#f4efe0')
    y += BH + LB + 10
gu.save(f'{OUT}/3-hoja-guia.png')
for f, n in (('7.webp', '1-guerrero-hoja-HQ.png'), ('8.png', '1b-guerrero-andar-HQ.png')):
    Image.open(f'{S}/../images/{f}').save(f'{OUT}/{n}')
print({k: len(v) for k, v in rows.items()})
