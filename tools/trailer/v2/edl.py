"""Tráiler v2, la lista de montaje: 150 pulsos por minuto (0,4 s) y todo cae en el pulso.

Cada toma de pelea dice qué instante de la pelea (`ev`) cae en qué instante del vídeo (`at`) y a qué
velocidad va; `tomas.py` saca de ahí sus fotogramas y `comp.py` la monta.
"""
B = 0.4
DUR = 61.6
FPS = 60
ROJO, NARANJA, AZUL = (1, .22, .25), (1, .55, .12), (.25, .7, 1)
VERDE, MORADO, AMARILLO = (.45, .95, .3), (.75, .4, 1), (1, .85, .3)
BLANCO = (1, 1, 1)
CLIPS = []


def P(id, spec, t0, t1, ev, at, vel=1.0, a=(.52, .64, 1.35), b=None, prog='p1', **k):
    """Una toma de pelea. `vel`: un número o tramos [(hasta, velocidad)…] en segundos del vídeo."""
    CLIPS.append(dict(kind='pelea', id=id, spec=spec, t0=t0, t1=t1, ev=ev, at=at, vel=vel, a=a, b=b or a, prog=prog, **k))


def G(id, src, t0, t1, f0=0, speed=1.0, fps=30, a=(.5, .5, 1), b=None, **k):
    """Una grabación de la taberna (o una imagen quieta)."""
    CLIPS.append(dict(kind='graba', id=id, src=src, t0=t0, t1=t1, f0=f0, speed=speed, fps=fps, a=a, b=b or a, **k))


def D(id, t0, t1, **k):
    """Una capa dibujada en `comp.py`."""
    CLIPS.append(dict(kind='capa', id=id, t0=t0, t1=t1, **k))


# ---------- 0. El gancho: el aviso, la calma y la parada (0–8) ----------
P('gancho', 'g-ruinas0-3a', 0, 8.0, 57.12, 6.42,
  vel=[(.4, 1), (3.2, .55), (5.6, .34), (6.36, .14), (6.7, .5), (8.0, .32)],
  cam=[(0, .60, .56, 3.4), (.39, .60, .56, 3.1), (.4, .56, .60, 1.25), (3.2, .54, .61, 1.5), (5.6, .53, .62, 1.75),
       (6.4, .50, .64, 2.0), (6.401, .47, .64, 1.45), (8.0, .47, .64, 1.6)], hit=(6.42, AZUL, 1.6), aviso=(3.2, 6.4, .575, .625), grade=dict(exp=1.2))

# ---------- 1. Seis colores, seis respuestas (8–12,8) ----------
PAR = dict(a=(.50, .66, 1.6), b=(.50, .66, 1.75))
P('par1', 'bestia-2a', 8.0, 8.8, 20.0, 8.2, vel=[(8.2, 1.3), (8.8, .7)], hit=(8.2, ROJO, 1), **PAR)
P('par2', 'g-ruinas1-2a', 8.8, 9.6, 64.2, 9.0, vel=[(9.0, 1.3), (9.6, .7)], hit=(9.0, NARANJA, 1), **PAR)
P('par3', 'sierpe-2a', 9.6, 10.4, 20.7, 9.8, vel=[(9.8, 1.3), (10.4, .7)], hit=(9.8, VERDE, 1), **PAR)
P('par4', 'dragona-4b', 10.4, 11.2, 5.6, 10.6, vel=[(10.6, 1.3), (11.2, .6)], hit=(10.6, MORADO, 1), **PAR)
P('par5', 'archivero-0a', 11.2, 12.0, 28.8, 11.4, vel=[(11.4, 1.3), (12.0, .9)], hit=(11.4, AMARILLO, 1), **PAR)
P('par6', 'archivero-1a', 12.0, 12.8, 7.2, 12.2, vel=[(12.2, 1.3), (12.8, .5)], hit=(12.2, AZUL, 1), **PAR)

# ---------- 2. Ahora, vosotros (12,8–19,2) ----------
P('carga', 'k-bestia-e', 12.8, 13.6, 63.7, 13.6, vel=.9, a=(.42, .70, 2.2), b=(.42, .70, 1.9), grade=dict(exp=.8))
Z = dict(a=(.54, .60, 1.5), b=(.54, .60, 1.62))
g = 13.6
for n, (spec, ev, col) in enumerate([
        ('bestia-3a', 19.42, NARANJA), ('k-bestia-c', 41.05, AZUL), ('k-ahogado-b', 40.35, NARANJA), ('g-sierra1-2a', 31.45, AZUL),
        ('g-marismas0-4a', 16.65, AZUL), ('reina-0a', 30.95, AMARILLO), ('n-g-ruinas0', 40.62, ROJO), ('g-ruinas1-2a', 24.72, AMARILLO),
        ('dragona-0a', 54.85, NARANJA), ('g-ruinas1-2a', 63.35, AZUL)]):
    P(f'esp{n}', spec, g, g + B, ev, g + .1, vel=1.15, hit=(g + .06, col, .55), **Z)
    g = round(g + B, 3)
P('remate', 'k-bestia-e', 17.6, 19.2, 65.3, 17.95, vel=[(17.95, 1.6), (18.05, .1), (18.7, .45), (19.2, 1.1)],
  a=(.55, .66, 1.9), b=(.54, .64, 1.4), hit=(17.95, ROJO, 1.5), fuera=.25)

# ---------- 3. El gremio (19,2–28,8) ----------
G('roble', 'roble', 19.2, 22.4, 0, 1.45, a=(.5, .52, 1.55), b=(.5, .5, 1.1), dentro=.35)
D('fichas', 20.8, 22.4)
D('legendarias', 22.4, 24.0)
for n, (k, a) in enumerate([(1, (.27, .60, 2.3)), (3, (.27, .60, 2.2)), (6, (.27, .60, 2.05)), (10, (.27, .58, 1.9)),
                            (14, (.27, .56, 1.75)), (19, (.36, .55, 1.4))]):
    t0 = 24.0 + n * B
    G(f'crece{n}', f'crece/{k:02d}', t0, t0 + B, a=a, b=(a[0], a[1], a[2] * 1.03), hit=(t0, AMARILLO, .35), salto=.05)
G('crece6', 'crece/24alto', 26.4, 27.2, a=(.45, .48, 1.0), b=(.42, .52, 1.12), hit=(26.4, BLANCO, .7), salto=.05)
D('ligas', 27.2, 28.8)

# ---------- 4. Lo que viene a por él (28,8–41,6) ----------
for n in range(6):
    t0 = 28.8 + n * B
    G(f'banda{n}', f'pz/banda-{n}-', t0, t0 + B, 0, 1, fps=6, a=(.5, .62, 1.0), b=(.5, .62, 1.12), hit=(t0, NARANJA, .3), foto=True)
D('negro', 31.2, 32.0)
RA = [(32.0, 32.8, 130, (.53, .60, 2.5), (.52, .60, 2.8)), (33.2, 33.6, 205, (.49, .625, 3.4), (.50, .625, 3.6)),
      (33.6, 34.0, 270, (.56, .625, 3.4), (.54, .625, 3.5)), (34.4, 35.2, 335, (.52, .60, 2.6), (.52, .61, 3.2))]
for n, (t0, t1, f0, a, b) in enumerate(RA):
    G(f'asalto{n}', 'asalto1', t0, t1, f0, 1.7, a=a, b=b, hit=(t0, ROJO, 1.2 if not n else .6), grade=dict(exp=1.12))
P('emb0', 'b-contra', 32.8, 33.2, 2.36, 32.88, vel=.9, a=(.47, .68, 2.3), b=(.47, .68, 2.5), hit=(32.8, ROJO, .6))
P('emb1', 'b-contra2', 34.0, 34.4, 12.95, 34.05, vel=.9, a=(.50, .68, 2.1), b=(.50, .68, 2.3), hit=(34.0, NARANJA, .6))
for n, (spec, ev) in enumerate([('k-reina-c', 3.0), ('k-ahogado-a', 3.0), ('k-dragona-b', 3.0), ('k-sierpe-a', 3.0)]):
    t0 = 35.2 + n * B
    P(f'sombra{n}', spec, t0, t0 + B, ev, t0, vel=.5, a=(.64, .58, 2.4), b=(.64, .58, 2.55), sombra=True, hit=(t0, BLANCO, .25))
REV = [(36.8, 37.6, 'n-jabali', 10.2, NARANJA), (37.6, 38.4, 'n-bestia', 9.95, AZUL), (38.4, 38.8, 'n-sierpe', 9.85, ROJO),
       (38.8, 39.2, 'n-ahogado', 10.0, AZUL), (39.2, 39.6, 'n-reina', 9.95, MORADO), (39.6, 40.0, 'n-dragona', 9.75, AZUL)]
for n, (t0, t1, spec, ev, col) in enumerate(REV):
    P(f'rev{n}', spec, t0, t1, ev, t0 + .2, vel=1.0, a=(.52, .60, 1.45), b=(.52, .60, 1.6), hit=(t0 + .04, col, 1.3 if not n else .6))
P('caen', 'n-g-ruinas0', 40.0, 41.6, 12.95, 40.35, vel=[(40.2, 1.2), (41.6, .3)], a=(.46, .66, 1.7), b=(.44, .68, 2.3),
  hit=(40.05, ROJO, 1.1), fuera=.9, grade=dict(desat=.15))

# ---------- 5. Los amigos (41,6–52,8) ----------
G('palomar', 'palomar-tarde', 41.6, 44.8, 0, 1.45, a=(.5, .5, 1.5), b=(.5, .48, 1.15), dentro=.7)
D('paloma', 42.2, 44.8)
G('visita', 'visita', 44.8, 46.4, 0, 1.0, a=(.42, .5, 1.25), b=(.58, .5, 1.25))
D('versus', 46.4, 48.0)
P('duelo', 'd6', 48.0, 52.8, 6.25, 48.05, prog='d1', vel=[(48.1, .6), (50.0, 1.0), (52.8, 1.1)],
  cam=[(48.0, .5, .66, 1.45), (48.79, .5, .66, 1.6), (48.8, .42, .68, 2.0), (49.99, .44, .68, 2.1), (50.0, .56, .68, 2.0), (51.19, .54, .68, 2.1),
       (51.2, .5, .62, 1.45), (52.8, .5, .64, 1.7)], golpes=[(48.0, BLANCO, 1.6), (48.8, AZUL, .7), (50.0, ROJO, .8), (51.2, AZUL, .7), (52.0, AZUL, .7)])

# ---------- 6. Todo a la vez (52,8–56) y el rótulo ----------
FIN = [('n-bestia', 10.1, AZUL), ('par1', 0, ROJO), ('g-ruinas0-3a', 57.45, AZUL), ('k-bestia-e', 64.75, NARANJA),
       ('archivero-0a', 29.0, AMARILLO), ('n-sierpe', 9.95, ROJO), ('g-sierra1-1a', 27.1, AZUL), ('reina-4a', 29.3, AMARILLO),
       ('dragona-0a', 54.95, NARANJA), ('g-marismas2-2a', 15.1, AZUL), ('b-contra', 2.38, ROJO, .46, .69, 2.5), ('sierpe-0a', 18.0, VERDE),
       ('n-g-ruinas0', 13.0, ROJO), ('b-lobos', 16.0, NARANJA, .40, .71, 2.7), ('g-ruinas1-2a', 63.4, AZUL), ('k-bestia-e', 65.35, ROJO)]
g = 52.8
for n, (spec, ev, col, *enc) in enumerate(FIN):
    if spec == 'par1':
        spec, ev = 'bestia-2a', 20.05
    x, y, z = enc or (.52, .63, 1.5 + .06 * n)
    P(f'fin{n}', spec, g, g + B / 2, ev, g + .06, vel=.9, a=(x, y, z), b=(x, y, z * 1.05), hit=(g, col, .35 + .03 * n))
    g = round(g + B / 2, 3)
D('logo', 56.0, 61.6)

# ---------- Los textos ----------
T = []


def X(t0, t1, txt, estilo='golpe', **k):
    T.append(dict(t0=t0, t1=t1, txt=txt, estilo=estilo, **k))


X(.7, 3.1, 'EVERY MONSTER\nGIVES A WARNING', 'cuento', dy=290)
X(3.4, 5.5, 'READ IT.', 'cuento', k=12, dy=290)
X(6.42, 8.0, 'STOP IT.', col=AZUL, dy=330)
for t0, x, c in [(8.0, 'BLOCK', ROJO), (8.8, 'DEFLECT', NARANJA), (9.6, 'CLEANSE', VERDE), (10.4, 'BREAK FREE', MORADO),
                 (11.2, 'INTERRUPT', AMARILLO), (12.0, 'SHIELD', AZUL)]:
    X(t0 + .2, t0 + .8, x, 'color', col=c)
X(12.8, 13.6, 'NOW HIT BACK.', col=AMARILLO)
X(19.6, 20.8, 'GROW YOUR HEROES', 'cuento', dy=300)
X(20.8, 22.4, '53 SKILLS', dy=0, col=AMARILLO, k=14)
X(22.4, 24.0, '14 LEGENDARY\nWEAPONS', dy=290, k=10, col=AMARILLO)
X(24.0, 26.4, 'BUILD IT ROOM BY ROOM', 'cuento', dy=370)
X(27.2, 28.8, 'CLIMB THE LEAGUES', 'cuento', dy=330)
X(28.8, 31.2, 'SIX GANGS WANT IT', 'cuento', dy=-400)
X(31.2, 31.95, 'TONIGHT.', k=11, col=ROJO)
X(35.2, 36.7, 'REMEMBER THE ONES\nYOU KILLED?', 'cuento', dy=0)
X(36.8, 38.4, "THEY'RE BACK.", col=ROJO, dy=-250)
X(40.4, 41.5, "AND YOU'RE NOT THE ONLY GUILD", 'cuento', dy=300)
X(42.0, 44.6, 'YOUR FRIENDS HAVE ONE TOO', 'cuento', dy=330)
X(44.8, 46.4, 'VISIT THEIR TAVERN', 'cuento', dy=330)
X(47.2, 48.0, 'OR DUEL THEM LIVE', 'cuento', dy=345)

"""Dónde se abren y se cierran las bandas de cine: (instante, alto en px)."""
BANDAS = [(0, 130), (6.4, 130), (6.5, 0), (19.0, 0), (19.6, 130), (20.7, 130), (20.9, 60), (24.0, 60), (27.1, 60), (27.2, 130), (28.7, 130), (28.8, 0), (31.1, 0), (31.2, 130), (31.95, 130), (32.0, 0),
          (35.1, 0), (35.2, 130), (36.75, 130), (36.8, 0), (40.4, 0), (41.4, 130), (47.9, 130), (48.0, 0), (56, 0), (61.6, 0)]
NEGRO = [(6.36, 6.42), (18.98, 19.2), (31.92, 32.0), (36.72, 36.8), (47.94, 48.0), (55.94, 56.0)]

"""Golpes que no son de ninguna toma: (instante, color, fuerza)."""
SUELTOS = [(46.8, (1, .69, .2), 1.0), (56.0, (1, .8, .4), 2.0)]


def tiempos(c):
    """El instante de pelea de cada fotograma de una toma."""
    v = c['vel']
    tr = v if isinstance(v, list) else [(c['t1'], v)]
    n = round((c['t1'] - c['t0']) * FPS)
    s = 8
    dt = 1 / FPS / s

    def vel(t):
        for hasta, x in tr:
            if t < hasta:
                return x
        return tr[-1][1]
    acc = [0.0]
    for i in range(n * s):
        acc.append(acc[-1] + vel(c['t0'] + i * dt) * dt)
    en = acc[max(0, min(len(acc) - 1, round((c['at'] - c['t0']) / dt)))]
    return [round(c['ev'] + acc[i * s] - en, 4) for i in range(n)]
