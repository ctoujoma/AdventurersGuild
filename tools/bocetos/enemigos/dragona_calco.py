"""La dragona de la Corona Blanca (jefa de su historia), calcada de la hoja del usuario (`29.webp`,
fondo transparente, «con mucho ruido»): fila 1, quieta (5); fila 2, ataque (6: se encoge, alza la
cabeza rugiendo, echa el aliento y vuelve); fila 3, herida (4); fila 4, muere (6: se tambalea, cae
de lado, se desploma y se queda tendida).

Como la Reina de la Cripta (`reina_calco.py`): a su tamaño, un píxel por píxel suyo (~2,66 px de la
hoja), la fase de la rejilla buscada en cada cuadro y cada píxel, la mediana del centro de su celda
(se lleva el ruido). Aquí las figuras no van en rejilla: cada una por su caja, los pies en el suelo
de su fila, y alineadas por los pies (el centro de las filas de abajo); las tendidas, por el centro
de la del cuadro en que cae."""
import json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
import calco3 as C

S = '/tmp/claude-0/-home-user-AdventurersGuild/40ff8843-c43b-5ced-88ab-6b5c5084b85c'
src = np.array(Image.open(S + '/images/29.webp').convert('RGBA')).astype(float)
im = src[..., :3]
fg = src[..., 3] > 128
P = 2.66
# Las cajas de cada figura (manchas de la hoja) y el suelo de su fila.
BOX = [(23, 37, 203, 178), (209, 39, 377, 178), (385, 39, 545, 178), (555, 36, 726, 178),
       (739, 36, 912, 178),
       (23, 230, 216, 363), (246, 225, 440, 363), (454, 240, 702, 363), (709, 240, 943, 363),
       (952, 245, 1144, 363), (1164, 228, 1329, 364),
       (18, 406, 210, 562), (259, 433, 445, 562), (474, 439, 655, 562), (687, 421, 859, 562),
       (29, 611, 221, 742), (240, 620, 458, 748), (470, 659, 701, 748), (694, 625, 899, 751),
       (916, 671, 1129, 750), (1143, 677, 1355, 748)]
SUELO = [179] * 5 + [364] * 6 + [563] * 4 + [749] * 6
TENDIDA = {17, 18, 19, 20}  # se alinean con la 16 (la que cae) por el centro

lab, nl = nd.label(nd.binary_dilation(fg, iterations=3))


def fase(m, g):
    gx = np.abs(np.diff(g, axis=1)).sum(0)
    gy = np.abs(np.diff(g, axis=0)).sum(1)
    def mejor(s):
        return max(np.arange(0, P, 0.1), key=lambda o: s[np.round(np.arange(o, len(s) - 1, P)).astype(int)].mean())
    return mejor(gx), mejor(gy)


cuadros = []
for (x0, y0, x1, y1), suelo in zip(BOX, SUELO):
    x0, y0, x1 = x0 - 4, y0 - 4, x1 + 4
    y1 = suelo
    # Solo las manchas cuyo centro cae en la caja (sin colas ni alas de los vecinos).
    sub = lab[y0:y1, x0:x1]
    m = fg[y0:y1, x0:x1].copy()
    for i in np.unique(sub):
        if i == 0: continue
        ys, xs = np.nonzero(lab == i)
        if not (x0 <= xs.mean() <= x1 and y0 <= ys.mean() <= y1): m &= sub != i
    ox, oy = fase(m, im[y0:y1, x0:x1].sum(2))
    nh = int((y1 - y0) // P)
    nw = int((x1 - x0 - ox) // P)
    g = [[None] * nw for _ in range(nh)]
    for j in range(nh):
        cy = (y1 - y0) - (nh - j - 0.5) * P
        for i in range(nw):
            cx = ox + (i + 0.5) * P
            a0, a1 = int(round(cy - P * 0.3)), int(round(cy + P * 0.3)) + 1
            b0, b1 = int(round(cx - P * 0.3)), int(round(cx + P * 0.3)) + 1
            if a0 < 0 or b1 > m.shape[1]: continue
            cel = m[a0:a1, b0:b1]
            if cel.mean() < 0.5: continue
            g[j][i] = tuple(np.median(im[y0 + a0:y0 + a1, x0 + b0:x0 + b1][cel], 0))
    cuadros.append((g, x0))

# Paleta común (k-medias).
pts = np.array([c for g, _ in cuadros for r in g for c in r if c])
rng = np.random.default_rng(1)
K = 32
cen = pts[rng.choice(len(pts), K, replace=False)]
for _ in range(30):
    a = ((pts[:, None] - cen[None]) ** 2).sum(2).argmin(1)
    for k in range(K):
        if (a == k).any(): cen[k] = pts[a == k].mean(0)
hexes = ['#%02x%02x%02x' % tuple(int(round(v)) for v in c) for c in cen]


def recorta(g):
    rows = [[None if c is None else hexes[int(((cen - np.array(c)) ** 2).sum(1).argmin())] for c in r] for r in g]
    while rows and not any(rows[0]): rows.pop(0)
    x0 = min(x for r in rows for x, c in enumerate(r) if c)
    x1 = max(x for r in rows for x, c in enumerate(r) if c) + 1
    return [r[x0:x1] for r in rows]


fr = [recorta(g) for g, _ in cuadros]
# La hierba del suelo al caer (cuadros 18 y 19): verde y gris pardo, no pega en la cripta ni en la
# nieve. Fuera, por abajo, lo que no tira a azul (la dragona es azul y gris azulado).
def hierba(h):
    r, g, b = (int(h[i:i + 2], 16) for i in (1, 3, 5))
    return b <= g + 4


for k in (18, 19):
    g = fr[k]
    for y in range(len(g) // 2, len(g)):
        g[y] = [None if c and hierba(c) else c for c in g[y]]
    # Y las motas sueltas (piedritas, briznas): solo el cuerpo y lo que va pegado a él.
    occ = np.array([[c is not None for c in r] for r in g])
    lb, n = nd.label(occ, np.ones((3, 3)))
    big = 1 + int(np.argmax(nd.sum(occ, lb, range(1, n + 1))))
    for y, r in enumerate(g):
        for x in range(len(r)):
            if lb[y, x] and lb[y, x] != big: r[x] = None
    # Lo verdoso que queda junto al hocico y el suelo (gris con más verde que azul).
    for y in range(len(g) // 2, len(g)):
        for x, c in enumerate(g[y]):
            if c:
                rr, gg, bb = (int(c[i:i + 2], 16) for i in (1, 3, 5))
                if gg >= bb - 6 and gg > rr: g[y][x] = None
# Cada uno con lo más bajo en el suelo (la hierba de delante bajaba el suelo de la fila de la muerte
# y la dragona tendida quedaba flotando).
for k, g in enumerate(fr):
    while g and not any(g[-1]): g.pop()
# Las bocas al echar el aliento (cuadros 7 y 8), en el cuadro ya alineado (abajo a ras).
BOCAS = {7: (104, 20), 8: (103, 15)}
def pie(g):
    # El centro de las tres filas de abajo con algo (abajo puede quedar una vacía: el suelo).
    filas = [r for r in g if any(r)][-3:]
    xs = [x for r in filas for x, c in enumerate(r) if c]
    return round(sum(xs) / len(xs))


# Alineados por los pies; las tendidas, con su centro donde el de la que cae.
an = []
for k, g in enumerate(fr):
    an.append(pie(g) if k not in TENDIDA else None)
for k in TENDIDA:
    an[k] = an[16] - len(fr[16][0]) // 2 + len(fr[k][0]) // 2
m = max(an)
out = [[[None] * (m - a) + r for r in g] for g, a in zip(fr, an)]
json.dump({'dragona': out}, open('dragona_calco.json', 'w'))
C.hoja({'dragona': out}, S + '/scratchpad/dragona.png', esc=3)
print([(len(g[0]), len(g)) for g in out])
