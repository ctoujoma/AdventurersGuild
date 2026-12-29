"""El tráiler de 1:20: la misma técnica que `edl.py`, pero con una historia. Caen, aprenden y vuelven.

Lo que se aprovecha de la versión de un minuto (reacciones, especiales, gremio y bandas) sale de `edl.py`,
12,8 s más tarde; lo demás es nuevo. `GUION=edl80` en `tomas.py`, `comp.py` y `monta.sh`.
"""
import copy
import edl as v1
from edl import AMARILLO, AZUL, B, BLANCO, MORADO, NARANJA, ROJO, VERDE

DUR = 80.0
D8 = 12.8
CLIPS = []
T = []


def P(id, spec, t0, t1, ev, at, vel=1.0, a=(.52, .64, 1.35), b=None, prog='p1', **k):
    CLIPS.append(dict(kind='pelea', id=id, spec=spec, t0=t0, t1=t1, ev=ev, at=at, vel=vel, a=a, b=b or a, prog=prog, **k))


def G(id, src, t0, t1, f0=0, speed=1.0, fps=30, a=(.5, .5, 1), b=None, **k):
    CLIPS.append(dict(kind='graba', id=id, src=src, t0=t0, t1=t1, f0=f0, speed=speed, fps=fps, a=a, b=b or a, **k))


def D(id, t0, t1, **k):
    CLIPS.append(dict(kind='capa', id=id, t0=t0, t1=t1, **k))


def X(t0, t1, txt, estilo='golpe', **k):
    T.append(dict(t0=t0, t1=t1, txt=txt, estilo=estilo, **k))


def mueve(c, d):
    """Una toma de la versión corta, `d` segundos más tarde."""
    c = copy.deepcopy(c)
    for k in ('t0', 't1', 'at'):
        if k in c:
            c[k] = round(c[k] + d, 3)
    if isinstance(c.get('vel'), list):
        c['vel'] = [(round(h + d, 3), v) for h, v in c['vel']]
    if 'hit' in c:
        c['hit'] = (round(c['hit'][0] + d, 3), *c['hit'][1:])
    return c


def trae(ids, d):
    CLIPS.extend(mueve(c, d) for c in v1.CLIPS if c['id'] in ids)


# ---------- 0. Una noche cualquiera (0–6,4) ----------
G('calma', 'calma', 0, 6.4, 0, 1.0, a=(.50, .58, 1.2), b=(.40, .64, 2.1), dentro=1.2, luces=[(0, 1), (3.98, 1), (4.0, .62), (4.78, .62), (4.8, .34), (5.58, .34), (5.6, .10), (6.0, .0)],
  golpes=[(4.0, (.3, .2, .15), .45), (4.8, (.3, .2, .15), .7), (5.6, (.2, .1, .1), 1.0)])
X(1.0, 3.7, 'EVERY LEGEND STARTS\nIN A TAVERN', 'cuento', dy=-290)

# ---------- 1. La caída (6,4–14,4) ----------
AVISO = dict(aviso=(8.8, 12.0, .575, .625), grade=dict(exp=1.05))
P('caida', 'z-d30', 6.4, 14.4, 12.66, 12.02,
  vel=[(6.8, 1), (9.6, .5), (11.4, .34), (11.94, .2), (12.3, .7), (14.4, .24)],
  cam=[(6.4, .40, .55, 3.2), (6.79, .40, .55, 2.9), (6.8, .53, .60, 1.25), (9.6, .52, .61, 1.5), (11.4, .51, .62, 1.75), (12.0, .48, .64, 2.0),
       (12.001, .44, .66, 1.6), (14.4, .40, .69, 2.3)], hit=(12.02, NARANJA, 1.8), golpes=[(6.4, NARANJA, 1.3)], fuera=1.3, **AVISO)
X(7.2, 9.4, 'EVERY MONSTER\nGIVES A WARNING', 'cuento', dy=290)
X(9.8, 11.7, 'NOBODY READ IT', 'cuento', dy=290)

# ---------- 2. La cara (14,4–17,6) ----------
D('cara', 14.4, 17.6, golpes=[(16.0, BLANCO, .5)])
X(16.4, 17.6, 'SO LEARN.', dy=330, k=12)

# ---------- 3. El entrenamiento (17,6–32) ----------
c = mueve(next(x for x in v1.CLIPS if x['id'] == 'roble'), 0)
c.update(t0=17.6, t1=20.8)
CLIPS.append(c)
D('fichas', 19.2, 20.8)
X(17.9, 19.2, 'GROW YOUR HEROES', 'cuento', dy=300)
X(19.2, 20.8, '53 SKILLS', dy=0, col=AMARILLO, k=14)
trae([f'par{n}' for n in range(1, 7)] + ['carga', 'remate'] + [f'esp{n}' for n in range(10)], D8)

# ---------- 4. La leyenda (32–36,8) ----------
D('evolucion', 32.0, 34.0, golpes=[(32.0 + n * B, x, .55) for n, x in enumerate([BLANCO, BLANCO, VERDE, AZUL, MORADO])])
D('legendarias', 34.0, 35.6)
D('leyenda', 35.6, 36.8, golpes=[(35.6, (1, .8, .3), 1.6)])
X(34.0, 35.6, '14 LEGENDARY\nWEAPONS', dy=290, k=10, col=AMARILLO)

# ---------- 5. El gremio y lo que viene a por él (36,8–50,4) ----------
trae([f'crece{n}' for n in range(7)] + ['ligas'] + [f'banda{n}' for n in range(6)] + ['negro'], D8)
AS = [('as-a', 44.8, 46.0, 8, 1.9, (.49, .50, 2.3), (.50, .51, 2.6)), ('as-a', 46.0, 46.8, 84, 1.7, (.46, .50, 1.9), (.48, .50, 2.0)),
      ('as-b', 46.8, 47.6, 30, 1.7, (.53, .565, 2.7), (.53, .57, 3.0)), ('as-c', 47.6, 48.4, 32, 1.4, (.57, .575, 3.0), (.55, .575, 3.2)),
      ('as-b', 48.4, 49.2, 100, 1.7, (.64, .57, 3.1), (.62, .57, 3.1)), ('as-c', 49.2, 50.4, 82, 1.5, (.55, .57, 2.6), (.54, .58, 3.6))]
for n, (src, t0, t1, f0, sp, a, b) in enumerate(AS):
    G(f'asalto{n}', src, t0, t1, f0, sp, a=a, b=b, hit=(t0, ROJO if n % 2 == 0 else NARANJA, 1.2 if not n else .6), grade=dict(exp=1.3))

# ---------- 6. Los que vuelven (50,4–53,6) ----------
trae([f'sombra{n}' for n in range(4)], 15.2)
REV = [('n-jabali', 10.2, NARANJA), ('n-bestia', 9.95, AZUL), ('n-sierpe', 9.85, ROJO), ('n-reina', 9.95, MORADO)]
for n, (spec, ev, col) in enumerate(REV):
    t0 = 52.0 + n * B
    P(f'vue{n}', spec, t0, t0 + B, ev, t0 + .2, a=(.52, .60, 1.45), b=(.52, .60, 1.6), hit=(t0 + .02, col, 1.3 if not n else .6))

# ---------- 7. Los amigos (53,6–64) ----------
G('palomar', 'palomar-tarde', 53.6, 56.0, 10, 1.9, a=(.5, .5, 1.5), b=(.5, .48, 1.15), dentro=.3)
D('paloma', 53.8, 56.0)
G('visita', 'visita', 56.0, 57.6, 0, 1.0, a=(.42, .5, 1.25), b=(.58, .5, 1.25))
D('versus', 57.6, 59.2, de='duelo80')
P('duelo80', 'd6', 59.2, 62.0, 6.25, 59.25, prog='d1', vel=[(59.3, .6), (61.2, 1.0), (61.201, 1.0), (62.0, 1.1)],
  cam=[(59.2, .5, .66, 1.45), (59.99, .5, .66, 1.6), (60.0, .42, .68, 2.0), (61.19, .44, .68, 2.1), (61.2, .56, .68, 2.0), (62.0, .54, .68, 2.1)],
  golpes=[(59.2, BLANCO, 1.6), (60.0, AZUL, .7), (61.2, ROJO, .8)])
P('ko', 'd6', 62.0, 64.0, 67.56, 62.42, prog='d1', vel=[(62.4, 1.3), (63.3, .25), (64.0, .6)], a=(.56, .66, 1.7), b=(.55, .68, 2.0),
  hit=(62.4, AZUL, 1.6), fuera=.35)

# ---------- 8. La vuelta (64–74,4) ----------
D('cara2', 64.0, 65.6, golpes=[(64.8, AMARILLO, .5)])
P('vuelta', 'y-2d20', 65.6, 71.6, 10.6, 70.42,
  vel=[(68.0, .5), (69.8, .34), (70.36, .14), (70.7, .5), (71.6, .32)],
  cam=[(65.6, .53, .60, 1.25), (68.0, .52, .61, 1.5), (69.8, .51, .62, 1.75), (70.4, .48, .64, 2.0), (70.401, .46, .64, 1.45), (71.6, .46, .64, 1.6)],
  hit=(70.42, AZUL, 1.8), aviso=(67.2, 70.4, .575, .625), grade=dict(exp=1.05), dentro=.4)
X(65.9, 67.4, 'ONE LAST WARNING', 'cuento', dy=290)
X(67.8, 69.6, 'READ IT.', 'cuento', k=12, dy=290)
X(70.42, 71.6, 'STOP IT.', col=AZUL, dy=330)
g = 71.6
for n, (ev, col) in enumerate([(17.15, AZUL), (24.45, AMARILLO), (28.45, AZUL), (34.45, NARANJA), (39.85, ROJO), (40.8, AZUL)]):
    P(f'paliza{n}', 'y-2d20', g, g + B / 2, ev, g + .06, vel=.9, a=(.55, .62, 1.5 + .12 * n), b=(.55, .62, 1.6 + .12 * n), hit=(g, col, .5 + .06 * n))
    g = round(g + B / 2, 3)
P('mata', 'y-2d20', 72.8, 74.4, 42.8, 73.2, vel=[(73.1, 1.1), (73.9, .16), (74.4, .7)], a=(.53, .64, 1.7), b=(.54, .66, 2.3), hit=(73.2, ROJO, 1.9), fuera=.3,
  golpes=[(72.8, BLANCO, .6)])
D('logo', 74.4, 80.0)

# ---------- Los textos que se aprovechan ----------
for x in v1.T:
    if 8.0 <= x['t0'] <= 12.8 or 24.0 <= x['t0'] <= 31.2:
        T.append({**x, 't0': round(x['t0'] + D8, 3), 't1': round(x['t1'] + D8, 3)})
X(50.4, 51.9, 'REMEMBER THE ONES\nYOU KILLED?', 'cuento', dy=0)
X(52.0, 53.6, "THEY'RE BACK.", col=ROJO, dy=-250)
X(53.9, 55.9, 'YOUR FRIENDS HAVE GUILDS TOO', 'cuento', dy=330)
X(56.0, 57.6, 'VISIT THEIR TAVERN', 'cuento', dy=330)
X(58.4, 59.2, 'OR DUEL THEM LIVE', 'cuento', dy=345)

BANDAS = [(0, 130), (12.0, 130), (12.1, 0), (13.0, 0), (14.0, 130), (20.7, 130), (20.8, 0), (31.8, 0), (32.0, 60), (39.9, 60), (40.0, 130), (41.5, 130), (41.6, 0),
          (43.9, 0), (44.0, 130), (44.75, 130), (44.8, 0), (50.3, 0), (50.4, 130), (51.95, 130), (52.0, 0), (53.5, 0), (53.6, 130), (59.15, 130), (59.2, 0),
          (63.4, 0), (64.0, 130), (70.4, 130), (70.5, 0), (80, 0)]
NEGRO = [(6.3, 6.4), (11.96, 12.02), (31.78, 32.0), (44.72, 44.8), (51.92, 52.0), (59.14, 59.2), (70.36, 70.42), (74.32, 74.4)]
SUELTOS = [(58.0, (1, .69, .2), 1.0), (74.4, (1, .8, .4), 2.0)]
