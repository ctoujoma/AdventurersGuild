import json, os, sys, runpy
S = os.environ['S']; sys.path.insert(0, S)
from anclas3 import info, comps
import math
ROPA_S = {'#411713', '#6c1b21', '#a22124'}
def head_ang(g):
    head = comps(g)[0]; hx = sum(p[0] for p in head) / len(head); hy = sum(p[1] for p in head) / len(head)
    t = [(x, y) for y, r in enumerate(g) for x, c in enumerate(r) if c in ROPA_S]
    tx = sum(p[0] for p in t) / len(t); ty = sum(p[1] for p in t) / len(t)
    return math.degrees(math.atan2(hx - tx, ty - hy)), hx, hy
BASE_ANG = head_ang(D_ := __import__('json').load(open(f'{S}/hoja3.json'))['quieto'][0])[0]
def quant(a, g):
    if len(g) < 16: return -90
    if abs(a) < 10: return 0
    return int(round(a / 15) * 15)
D = json.load(open(f'{S}/hoja3.json'))
old = json.load(open(f'{S}/datos-visor.json'))
ROPA = ['#411713', '#6c1b21', '#a22124']
PIEL = ['#8d5540', '#a8674f', '#c47a5c']
BOTA = ['#1d0805', '#2b120e', '#482720', '#5c3726', '#6d4433']
ATQ = {1: (0, 30), 2: (None, -150), 3: (None, -110), 4: ('max', 0), 5: ('max', 25), 6: ('minx', 30)}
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
        n = i + 1; inf = info(g); f = inf['fists']; rot = -90 if (k == 'caida' and n >= 4) else 0
        hand, ang = None, 30
        if k == 'ataque':
            if n in (2, 3): hand, ang = pick(f, 'miny'), ATQ[n][1]
            elif n in (4, 5): hand, ang = pick(f, 'maxx'), ATQ[n][1]
            else: hand, ang = pick(f, 'minx'), 30
        elif k == 'celebrar' and n >= 2: hand, ang = pick(f, 'miny'), -75
        elif k == 'caida': hand, ang = (pick(f, 'big'), [40, 60, 80][n - 1]) if n <= 3 else (None, 0)
        elif k == 'herido': hand, ang = pick(f, 'big'), 40
        else: hand, ang = pick(f, 'big'), 30
        back = [x for x in f if hand is None or x != hand]
        back = min(back, key=lambda b: -b[2]) if back else None
        a, hx, hy = head_ang(g)
        out.append({'g': g, 'head': inf['head'], 'ang': quant(a - BASE_ANG, g), 'hc': [round(hx, 2), round(hy, 2)],
                    'hand': [hand[0], hand[1], ang] if hand else None,
                    'back': [back[0], back[1]] if back else None})
    POSES[k] = out
POSES['andar'] = POSES['andar'][1:-1]  # sin el primero ni el último (usuario)
data = {k: old[k] for k in ('P', 'PELO', 'BARBA', 'TOCADO', 'TIER', 'HAIR', 'SKINS', 'CLASE', 'INK', 'contra')}
data.update({'poses': POSES, 'ropa': ROPA, 'piel': PIEL, 'bota': BOTA})
json.dump(data, open(f'{S}/datos2.json', 'w'), separators=(',', ':'), ensure_ascii=False)
print(len(json.dumps(data)))
CH = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
PAL = sorted({c for k in POSES for fr in POSES[k] for r in fr['g'] for c in r if c})
for k in POSES:
    for fr in POSES[k]:
        fr['g'] = [''.join('.' if not c else CH[PAL.index(c)] for c in r) for r in fr['g']]
data['pal'] = PAL
json.dump(data, open(f'{S}/datos2.json', 'w'), separators=(',', ':'), ensure_ascii=False)
print('comprimido', len(json.dumps(data)))
