"""Datos del probador desde la hoja 4: poses, familias de color y anclas por fotograma (cabeza con ángulo, mano del arma, mano de atrás)."""
import json, os, sys, math
S = os.environ['S']; sys.path.insert(0, S)
import anclas3
D = json.load(open(f'{S}/hoja4.json'))
old = json.load(open(f'{S}/datos-visor.json'))
ROPA = ['#490d0c', '#651516', '#851c1d', '#a21a1b']
PIEL = ['#985740', '#c07254']
BOTA = ['#3d2015', '#502b1b', '#6b412e']
anclas3.SKIN = set(PIEL)
info, comps = anclas3.info, anclas3.comps
def centro(pts): return sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
def head_ang(g):
    hx, hy = centro(comps(g)[0])
    tx, ty = centro([(x, y) for y, r in enumerate(g) for x, c in enumerate(r) if c in ROPA])
    return math.degrees(math.atan2(hx - tx, ty - hy)), hx, hy
q0 = D['quieto'][0]; BASE_ANG, qhx, qhy = head_ang(q0); qh = info(q0)['head']
# ancla de la cabeza: de la caja de la piel en el quieto (con la oreja, un píxel más a la izquierda que la coronilla)
OFF = (qh[0] + 4 - qhx, qh[1] + 3.5 - qhy)
def quant(a, g):
    if len(g) < 16: return -90
    if abs(a) < 10: return 0
    return int(round(a / 15) * 15)
def pick(fists, how):
    if not fists: return None
    if how == 'big': return sorted(fists, key=lambda f: (-f[2], f[0]))[0]
    if how == 'miny': return min(fists, key=lambda f: f[1])
    if how == 'minx': return min(fists, key=lambda f: f[0])
    if how == 'maxx': return max(fists, key=lambda f: f[0])
POSES = {}
for k in ('quieto', 'andar', 'ataque', 'herido', 'caida', 'celebrar'):
    out = []
    for i, g in enumerate(D[k]):
        n = i + 1; inf = info(g); f = inf['fists']
        a, hx, hy = head_ang(g); ang = quant(a - BASE_ANG, g)
        if ang == 0: ax, ay = inf['head'][0] + 4, inf['head'][1] + 3.5
        else:
            r = math.radians(ang); ax = hx + OFF[0] * math.cos(r) - OFF[1] * math.sin(r); ay = hy + OFF[0] * math.sin(r) + OFF[1] * math.cos(r)
        hand, wang = None, 30
        if k == 'ataque':
            if n in (2, 3): hand, wang = pick(f, 'miny'), (-150 if n == 2 else -110)
            elif n in (4, 5): hand, wang = pick(f, 'maxx'), (0 if n == 4 else 25)
            else: hand = pick(f, 'minx')
        elif k == 'celebrar' and n >= 2: hand, wang = pick(f, 'miny'), -75
        elif k == 'caida': hand, wang = (pick(f, 'big'), [40, 60, 80][n - 1]) if n <= 3 else (None, 0)
        elif k == 'herido': hand, wang = pick(f, 'big'), 40
        else: hand = pick(f, 'big')
        back = [x for x in f if hand is None or x != hand]
        back = min(back, key=lambda b: -b[2]) if back else None
        out.append({'g': g, 'head': inf['head'], 'cab': [round(ax, 2), round(ay, 2), ang],
                    'hand': [hand[0], hand[1], wang] if hand else None, 'back': [back[0], back[1]] if back else None})
    POSES[k] = out
CH = '0123456789abcdefghijklmnopqrstuvwxyz'
PAL = sorted({c for k in POSES for fr in POSES[k] for r in fr['g'] for c in r if c})
json.dump(POSES, open(f'{S}/poses4.json', 'w'))  # sin comprimir, para el taller
data = {k: old[k] for k in ('P', 'PELO', 'BARBA', 'TOCADO', 'TIER', 'HAIR', 'SKINS', 'CLASE', 'INK', 'contra')}
for k in POSES:
    for fr in POSES[k]: fr['g'] = [''.join('.' if not c else CH[PAL.index(c)] for c in r) for r in fr['g']]
data.update({'poses': POSES, 'ropa': ROPA, 'piel': PIEL, 'bota': BOTA, 'pal': PAL})
json.dump(data, open(f'{S}/datos3.json', 'w'), separators=(',', ':'), ensure_ascii=False)
print({k: [fr['cab'][2] for fr in v] for k, v in POSES.items()})
