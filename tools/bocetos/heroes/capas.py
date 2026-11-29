"""Prueba de capas sobre el guerrero calcado: clase (recolor), piel, pelo, barba, tocados, equipo."""
import json, sys, numpy as np
sys.path.insert(0, 'tools/bocetos/enemigos')
from PIL import Image, ImageDraw, ImageFont
S = sys.argv[1]
P = json.load(open(f'{S}/P.json'))
B = json.load(open(f'{S}/bases.json'))[0]
BASE, HAND = B['g'], B['hand']
H, W = len(BASE), len(BASE[0])
def hx(c): return np.array([int(c[j:j + 2], 16) for j in (1, 3, 5)], float)
def lum(c): v = hx(c); return v @ [0.3, 0.59, 0.11]
def hue_family(c):
    r, g, b = hx(c)
    if r > 110 and r > g * 1.9 and r > b * 1.6: return 'ropa'
    if r > 90 and r > g * 1.25 and g > b * 1.05 and r - b > 35 and r > g * 0.0 and not (r > g * 1.9): return 'piel'
    if 60 < r < 110 and g < r * 0.78 and r > 75 and r > b * 1.5 and r > g * 1.6: return 'ropa'
    return None
# familias por color de la base
COLS = sorted({c for r in BASE for c in r if c}, key=lum)
FAM = {c: hue_family(c) for c in COLS}
# ropa: también los rojos oscuros
for c in COLS:
    r, g, b = hx(c)
    if r > 60 and r > g * 2.2 and r > b * 1.8: FAM[c] = 'ropa'
print({c: f for c, f in FAM.items()})
ROPA = sorted([c for c in COLS if FAM[c] == 'ropa'], key=lum)
PIEL = sorted([c for c in COLS if FAM[c] == 'piel'], key=lum)
def ramp_map(src, ramp):
    return {c: ramp[min(len(ramp) - 1, round(i * (len(ramp) - 1) / max(1, len(src) - 1)))] for i, c in enumerate(src)}
CLASE = {
    'guerrero': None,
    'picaro': ['#22121f', P['plum'], '#4f2a52', P['grape'], '#8a4d8e'],
    'mago': [P['navy'], '#173a66', P['ocean'], '#1a6bb0', P['sky']],
    'clerigo': [P['slate'], P['steel'], P['fog'], P['mist'], P['white']],
    'explorador': [P['deep'], '#1f4a35', P['forest'], P['leaf'], P['lime']],
}
SKINS = [  # sombra, luz (de la rampa del juego)
    [P['skinS'], P['skin']], [P['clay'], P['tan']], [P['cocoa'] if 'cocoa' in P else P['rust'], P['clay']], [P['umber'] if 'umber' in P else P['plum'], P['mocha'] if 'mocha' in P else P['rust']],
]
HAIR = {'negro': [P['black'], P['navy'], P['slate'], P['steel']], 'castaño': [P['black'], P['plum'], P['rust'], P['oak']],
        'pelirrojo': [P['plum'], P['rust'], P['brick'], P['amber']], 'rubio': [P['rust'], P['amber'], P['gold'], P['lemon']],
        'canoso': [P['slate'], P['steel'], P['fog'], P['mist']]}
# --- la cabeza: ancla ---
def head(g):
    top = next(y for y in range(len(g)) if any(g[y]))
    xs = [x for x, c in enumerate(g[top + 1]) if c]
    return xs[0], top, xs[-1]  # izquierda (nuca), arriba, frente
# capas: rejillas con origen (ox, oy) relativo a (izq, arriba) de la cabeza
#  o contorno del pelo, 1 sombra, 2 base, 3 luz; '.' no toca. Mirando a la derecha.
PELO = {
 'corto': (-1, -1, [
   '..ooooo..',
   '.o22333o.',
   'o222222o.',
   'o21......',
   'o1.......',
   '.o.......']),
 'largo': (-2, -1, [
   '...ooooo..',
   '..o22333o.',
   '.o222222o.',
   'o221......',
   'o221......',
   'o21.......',
   'o21.......',
   'o21.......',
   'o21.......',
   'o21.......',
   '.oo.......']),
 'coleta': (-3, -1, [
   '....ooooo..',
   '...o22333o.',
   '..o222222o.',
   'oo221......',
   'o221.......',
   'o21o.......',
   'o1o........',
   '.o.........']),
 'punta': (-1, -3, [
   '..o.o.o..',
   '.o2o3o3o.',
   '.o232323o',
   '.o22333o.',
   'o222222o.',
   'o21......',
   'o1.......']),
 'moño': (-2, -3, [
   '.ooo......',
   'o232o.....',
   'o1222ooo..',
   '.o122333o.',
   '.o222222o.',
   '.o21......',
   '.o1.......']),
 'calvo': (0, 0, []),
}
BARBA = (2, 5, [  # patilla, bigote y mentón (sin pasar de la frente de la cara)
   '1....',
   '12.21',
   '12222',
   '.o22o'])
TOCADO = {
 'casco': (-1, -2, {'o': P['black'], '1': P['slate'], '2': P['steel'], '3': P['fog'], '4': P['mist']}, [
   '..ooooo..',
   '.o23443o.',
   'o2223332o',
   'o1222222o',
   'o1ooooooo',
   'o1o......',
   'o1o......',
   '.o.......']),
 'capucha': (-2, -2, {'o': '#160c16', '1': P['plum'], '2': '#4f2a52', '3': P['grape']}, [
   '..oooooo..',
   '.o223332o.',
   'o22223333o',
   'o2221ooo.o',
   'o221o.....',
   'o221o.....',
   'o221o.....',
   'o2221o....',
   '.o2221oo..',
   '..ooooo...']),
 'sombrero': (-3, -7, {'o': P['black'], '1': P['navy'], '2': '#173a66', '3': P['ocean'], 'y': P['gold']}, [
   '......oo......',
   '.....o3o......',
   '....o23o......',
   '....o233o.....',
   '...o2233o.....',
   '...o2y23o.....',
   '..o22223o.....',
   '.o2222223oo...',
   'oo111111111oo.',
   '.ooooooooooo..']),
 'gorra': (-1, -3, {'o': P['black'], '1': P['forest'], '2': P['leaf'], '3': P['lime'], 'r': P['red'], 'R': P['wine']}, [
   'oRr......',
   '.oRr.....',
   '..oooooo.',
   '.o122332o',
   'o12222222o',
   '.oooooooo.']),
}
# equipo
TIER = {  # metal (o,1,2,3), tela
    'común': ([P['black'], P['slate'], P['steel'], P['fog']], [P['bark'], P['oak']]),
    'raro': ([P['black'], P['steel'], P['fog'], P['mist']], [P['navy'], P['slate']]),
    'legendario': ([P['bark'], P['oak'], P['amber'], P['gold']], [P['wine'], P['red']]),
}
def paint(g, x0, y0, grid, ink):
    for y, row in enumerate(grid):
        for x, ch in enumerate(row):
            if ch != '.' and ch in ink:
                X, Y = x0 + x, y0 + y
                if 0 <= Y < len(g) and 0 <= X < len(g[0]): g[Y][X] = ink[ch]
def grow(g, p):
    w = len(g[0]); return [[None] * (w + 2 * p) for _ in range(p)] + [[None] * p + r[:] + [None] * p for r in g] + [[None] * (w + 2 * p) for _ in range(p)]
def trim(g):
    g = [r for r in g]
    while not any(g[0]): g.pop(0)
    while not any(g[-1]): g.pop()
    c = [x for x in range(len(g[0])) if any(r[x] for r in g)]; return [r[c[0]:c[-1] + 1] for r in g]
INK = '#3a3038'
def arma(g, gx, gy, dx, dy, kind, metal):
    def line(n0, n1):
        out = []
        for k in range(int(n0 * 4), int(n1 * 4) + 1):
            p = (round(gx + dx * k / 4), round(gy + dy * k / 4))
            if p not in out: out.append(p)
        return out
    px_, py_ = -dy, dx
    if px_ < 0: px_, py_ = -px_, -py_
    pts = []
    if kind == 'espada':
        pts += [(x, y, P['bark']) for x, y in line(-1.5, 0.5)]
        pts += [(round(gx + dx * 1.2 + px_ * s), round(gy + dy * 1.2 + py_ * s), P['gold']) for s in (-1, 0, 1)]
        pts += [(x, y, metal[3]) for x, y in line(2, 8.5)]
    elif kind == 'daga':
        pts += [(x, y, P['bark']) for x, y in line(-1, 0.5)]
        pts += [(round(gx + dx * 1.2 + px_ * s), round(gy + dy * 1.2 + py_ * s), metal[2]) for s in (-1, 1)]
        pts += [(x, y, metal[3]) for x, y in line(1.5, 3.5)]
    elif kind == 'hacha':
        pts += [(x, y, P['oak']) for x, y in line(-1.5, 7.5)]
        for s in (1, 2):
            for t in (5.5, 6.5, 7.5): pts.append((round(gx + dx * t + px_ * s), round(gy + dy * t + py_ * s), metal[2] if s == 1 else metal[3]))
    mine = {(x, y) for x, y, _ in pts}
    for x, y, c in pts:
        if 0 <= y < len(g) and 0 <= x < len(g[0]): g[y][x] = c
    for x, y in mine:
        for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + a, y + b)
            if q not in mine and 0 <= q[1] < len(g) and 0 <= q[0] < len(g[0]) and g[q[1]][q[0]] is None: g[q[1]][q[0]] = INK
def heroe(clase='guerrero', piel=None, pelo='calvo', color='castaño', barba=False, tocado=None,
          coraza=None, capa=None, botas=None, amuleto=None, escudo=None, arma_=('espada', 'común'), respira=False):
    g = [r[:] for r in BASE]; pad = 10; hand = (HAND[0] + pad, HAND[1] + pad, HAND[2], HAND[3])
    # recolor por familias
    m = {}
    if CLASE[clase]: m.update(ramp_map(ROPA, CLASE[clase]))
    if piel is not None: m.update(ramp_map(PIEL, SKINS[piel]))
    g = [[m.get(c, c) if c else None for c in r] for r in g]
    if coraza:  # el torso: la ropa pasa a metal, con el dibujo de su tipo
        tier, tipo = coraza if isinstance(coraza, tuple) else (coraza, 'placas')
        met, tr = TIER[tier]
        rows = range(7, 14)
        for y in rows:
            for x, c in enumerate(g[y]):
                src = BASE[y][x]
                if not (src and FAM.get(src) == 'ropa'): continue
                if x <= 4 and y >= 9: continue  # la manga
                l = lum(src)
                k = 3 if l > 95 else 2 if l > 60 else 1
                if tipo == 'placas' and y in (9, 12): k = max(1, k - 1)       # juntas de las placas
                if tipo == 'escamas' and (x + y) % 2: k = max(1, k - 1)       # escamas en damero
                if tipo == 'cota' and (x % 2 == 0 and y % 2 == 0): k = max(1, k - 1)
                g[y][x] = met[k]
        # filo del peto (cuello y cintura) con el color del nivel
        for x, c in enumerate(g[13]):
            if BASE[13][x] and FAM.get(BASE[13][x]) == 'ropa': g[13][x] = tr[1]
        # hombrera sobre el hombro de este lado
        xs = [x for x, c in enumerate(g[8]) if c]
        paint(g, xs[0], 7, ['.oo.', 'o32o', 'o21o', '.oo.'], {'o': INK, '1': met[1], '2': met[2], '3': met[3]})
        if tier == 'legendario':  # gema en el pecho
            fx = [x for x, c in enumerate(g[10]) if c][-1]; g[10][fx - 4] = P['cyan']
    if botas:
        t = TIER[botas][1]
        for y in range(H - 3, H):
            for x, c in enumerate(g[y]):
                if c and lum(c) > 40 and FAM.get(BASE[y][x]) is None and lum(BASE[y][x]) < 110: g[y][x] = t[0] if lum(c) < 70 else t[1]
    g = grow(g, pad)
    hl, ht, hf = head(g)
    if capa or escudo:  # por detrás: solo en huecos vacíos
        back = [[None] * len(g[0]) for _ in g]
        if capa:
            cl = TIER[capa][1] if capa != 'clase' else (CLASE[clase] or ROPA)[-3:-1]
            for y in range(ht + 7, ht + H - 2):
                xs = [x for x, c in enumerate(g[y]) if c]
                if not xs: continue
                k = 1 + (y - ht - 7) // 5
                for x in range(xs[0] - k - 1, xs[0] + 2):
                    back[y][x] = INK if x == xs[0] - k - 1 or y == ht + H - 3 else cl[0] if x < xs[0] - k + 1 else cl[1]
        for y in range(len(g)):
            for x in range(len(g[0])):
                if g[y][x] is None and back[y][x]: g[y][x] = back[y][x]
        if capa:
            y = ht + 7; xs = [x for x, c in enumerate(g[y]) if c]
            for x in range(xs[0], hf - 2): g[y][x] = cl[0]          # la tira por el hombro
            g[y][hf - 2] = TIER['raro'][0][3] if capa != 'legendario' else P['gold']  # el broche
            g[y + 1][hf - 2] = INK
    if escudo:  # en la mano de atrás, por delante del pecho
        met, cl = TIER[escudo]
        sh = ['.oooo.', 'o2332o', 'o2cc2o', 'o2cc3o', 'o2cc2o', 'o1221o', '.o11o.', '..oo..']
        xs = [x for x, c in enumerate(g[ht + 11]) if c]
        paint(g, xs[-1] - 3, ht + 8, sh, {'o': INK, '1': met[1], '2': met[2], '3': met[3], 'c': cl[1]})
    if amuleto:
        met = TIER[amuleto][0]; g[ht + 7][hf - 2] = met[3]; g[ht + 8][hf - 2] = TIER[amuleto][1][1]
    if pelo != 'calvo' and not (tocado in ('capucha',)):
        ox, oy, grid = PELO[pelo]; hc = HAIR[color]
        paint(g, hl + ox, ht + oy, grid, {'o': hc[0], '1': hc[1], '2': hc[2], '3': hc[3]})
    if barba:
        hc = HAIR[color]; ox, oy, grid = BARBA
        paint(g, hl + ox, ht + oy, grid, {'o': hc[0], '1': hc[2], '2': hc[1]})
    if tocado:
        ox, oy, ink, grid = TOCADO[tocado]
        if tocado == 'capucha' and clase in CLASE and CLASE[clase]:
            r = CLASE[clase]; ink = {'o': r[0], '1': r[1], '2': r[2], '3': r[3]}
        paint(g, hl + ox, ht + oy, grid, ink)
    if arma_:
        k, t = arma_; met = TIER[t][0]
        arma(g, round(hand[0]), round(hand[1]), hand[2], hand[3], k, met)
        if k == 'daga':  # la otra daga, en la mano de atrás (algo más arriba y atrás)
            # la otra, envainada al cinto (por detrás de la cadera)
            hl2 = next(x for x, c in enumerate(g[ht + 13]) if c)
            arma(g, hl2 + 1, ht + 13, -0.5, 0.86, 'daga', met)
    if respira:  # una fila menos a la altura del pecho: lo de arriba baja un píxel
        y = ht + 10
        g = [[None] * len(g[0])] + g[:y] + g[y + 1:]
    return trim(g)
# --- láminas ---
Fn = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 11)
def lamina(items, cols, out, K=5, CW=40, CH=36):
    rows = (len(items) + cols - 1) // cols
    im = Image.new('RGB', (cols * CW * K, rows * (CH * K + 16)), '#e6e0cc'); d = ImageDraw.Draw(im)
    for i, (name, g) in enumerate(items):
        c, r = i % cols, i // cols; h = len(g)
        xs = [x for row in g[-3:] for x, v in enumerate(row) if v]; foot = sum(xs) / len(xs)
        ox = c * CW * K + CW * K // 2 - round(foot * K); base = r * (CH * K + 16) + CH * K - 4
        for y in range(h):
            for x, v in enumerate(g[y]):
                if v: d.rectangle([ox + x * K, base - (h - y) * K, ox + x * K + K - 1, base - (h - y) * K + K - 1], fill=v)
        d.rectangle([c * CW * K + 2, base + 2, (c + 1) * CW * K - 2, base + 15], fill='#3b3326')
        d.text((c * CW * K + 5, base + 3), name, font=Fn, fill='#f4efe0')
    im.save(out)
pelos = [(f'{p}·{c}', heroe(pelo=p, color=c)) for p, c in
         [('calvo', 'negro'), ('corto', 'negro'), ('corto', 'rubio'), ('largo', 'castaño'), ('coleta', 'pelirrojo'), ('punta', 'rubio'), ('moño', 'castaño'), ('largo', 'canoso')]]
pelos += [('barba·corto·castaño', heroe(pelo='corto', color='castaño', barba=True)), ('barba·calvo·canoso', heroe(barba=True, color='canoso')),
          ('piel 0·corto', heroe(piel=0, pelo='corto', color='castaño')), ('piel 1·largo', heroe(piel=1, pelo='largo', color='rubio')),
          ('piel 2·coleta', heroe(piel=2, pelo='coleta', color='negro')), ('piel 3·punta', heroe(piel=3, pelo='punta', color='negro')),
          ('casco', heroe(tocado='casco')), ('capucha', heroe(tocado='capucha', clase='picaro')), ('sombrero', heroe(tocado='sombrero', clase='mago', pelo='largo', color='canoso', barba=True)),
          ('gorra', heroe(tocado='gorra', clase='explorador', pelo='largo', color='negro'))]
lamina(pelos, 6, f'{S}/capas-pelo.png')
equipo = [('sin equipo', heroe(pelo='corto')),
          ('placas común', heroe(pelo='corto', coraza=('común', 'placas'))), ('cota común', heroe(pelo='corto', coraza=('común', 'cota'))), ('escamas rara', heroe(pelo='corto', coraza=('raro', 'escamas'))), ('placas legend.', heroe(pelo='corto', coraza=('legendario', 'placas'))),
          ('capa común', heroe(pelo='corto', capa='común')), ('capa legend.', heroe(pelo='corto', capa='legendario')),
          ('escudo común', heroe(pelo='corto', escudo='común')), ('escudo legend.', heroe(pelo='corto', escudo='legendario')),
          ('amuleto legend.', heroe(pelo='corto', amuleto='legendario')), ('botas rara', heroe(pelo='corto', botas='raro')),
          ('hacha rara', heroe(pelo='corto', arma_=('hacha', 'raro'))), ('espada legend.', heroe(pelo='corto', arma_=('espada', 'legendario'))),
          ('todo común', heroe(pelo='corto', tocado='casco', coraza='común', capa='común', escudo='común', botas='común')),
          ('todo legend.', heroe(pelo='corto', barba=True, tocado='casco', coraza='legendario', capa='legendario', escudo='legendario', amuleto='legendario', botas='legendario', arma_=('espada', 'legendario')))]
lamina(equipo, 7, f'{S}/capas-equipo.png')
picaros = [('pícaro calvo', heroe(clase='picaro', arma_=('daga', 'común'))),
           ('pícaro capucha', heroe(clase='picaro', tocado='capucha', arma_=('daga', 'común'))),
           ('pícara coleta', heroe(clase='picaro', pelo='coleta', color='negro', piel=1, arma_=('daga', 'común'))),
           ('pícaro barba', heroe(clase='picaro', pelo='corto', color='pelirrojo', barba=True, piel=0, arma_=('daga', 'raro'))),
           ('pícara moño', heroe(clase='picaro', pelo='moño', color='rubio', piel=3, capa='clase', arma_=('daga', 'común'))),
           ('guerrero', heroe(pelo='corto', color='castaño'))]
lamina(picaros, 6, f'{S}/picaros.png')
# GIF del quieto respirando con varias combinaciones
combos = [('guerrero', dict(pelo='corto', color='castaño')), ('guerrero·casco', dict(tocado='casco', coraza='común', escudo='común')),
          ('pícaro·capucha', dict(clase='picaro', tocado='capucha', arma_=('daga', 'común'))), ('pícara·coleta', dict(clase='picaro', pelo='coleta', color='negro', piel=1, arma_=('daga', 'común'))),
          ('maga·sombrero', dict(clase='mago', tocado='sombrero', pelo='largo', color='rubio', piel=0, arma_=None)),
          ('legendario', dict(pelo='corto', barba=True, tocado='casco', coraza='legendario', capa='legendario', amuleto='legendario', arma_=('espada', 'legendario')))]
frames = []
seq = [False] * 6 + [True] * 6
import itertools
for f in range(12):
    items = [(n, heroe(**kw, respira=seq[f])) for n, kw in combos]
    lamina(items, 6, f'{S}/_f.png'); frames.append(Image.open(f'{S}/_f.png').convert('RGB'))
frames[0].save(f'{S}/capas-quieto.gif', save_all=True, append_images=frames[1:], duration=110, loop=0)
