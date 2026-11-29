"""Datos del probador desde lo guardado en el taller (fotogramas g3-…: píxeles, mano del arma y cabeza del usuario)."""
import json, os, sys, glob
S = os.environ['S']; sys.path.insert(0, S)
import anclas3
SRC = sys.argv[1] if len(sys.argv) > 1 else f'{S}/taller/leido4/marcos'
old = json.load(open(f'{S}/datos-visor.json'))
CH = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
ROPA = ['#490d0c', '#651516', '#851c1d', '#a21a1b']; PIEL = ['#985740', '#c07254']; BOTA = ['#3d2015', '#502b1b', '#6b412e']
anclas3.SKIN = set(PIEL)
POSES = {}
docs = sorted((json.load(open(f)) for f in glob.glob(f'{SRC}/g3-*.json')), key=lambda d: d['orden'])
for d in docs:
    if d.get('fuera'): continue  # «Usar en la animación» desmarcado en el taller
    g = [[None if c == '.' else d['paleta'][CH.index(c)] for c in r] for r in d['filas']]
    rows = [y for y, r in enumerate(g) if any(r)]; cols = [x for x in range(len(g[0])) if any(r[x] for r in g)]
    r0, c0 = rows[0], cols[0]
    g = [r[c0:cols[-1] + 1] for r in g[r0:rows[-1] + 1]]
    inf = anclas3.info(g)
    m = d.get('mano'); hand = [m['x'] - c0, m['y'] - r0, m['ang']] if m else None
    cb = d.get('cabeza') or {}; cab = [cb['x'] - c0, cb['y'] - r0, cb.get('ang', 0)]
    back = [f for f in inf['fists'] if not hand or (f[0] - hand[0]) ** 2 + (f[1] - hand[1]) ** 2 > 9]
    back = max(back, key=lambda f: f[2]) if back else None
    POSES.setdefault(d['pose'], []).append({'g': g, 'head': inf['head'], 'cab': cab, 'hand': hand, 'back': [back[0], back[1]] if back else None, 'anclas': d.get('anclas'), 'nombre': d['nombre']})
PAL = sorted({c for k in POSES for fr in POSES[k] for r in fr['g'] for c in r if c})
for k in POSES:
    for fr in POSES[k]: fr['g'] = [''.join('.' if not c else CH[PAL.index(c)] for c in r) for r in fr['g']]
data = {k: old[k] for k in ('P', 'PELO', 'BARBA', 'TOCADO', 'TIER', 'HAIR', 'SKINS', 'CLASE', 'INK', 'contra')}
data.update({'poses': POSES, 'ropa': ROPA, 'piel': PIEL, 'bota': BOTA, 'pal': PAL})
json.dump(data, open(f'{S}/datos4.json', 'w'), separators=(',', ':'), ensure_ascii=False)
print({k: len(v) for k, v in POSES.items()}, len(PAL), 'colores')
