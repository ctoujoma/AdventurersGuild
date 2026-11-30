"""La Reina de la Cripta (jefa de su historia), calcada de la hoja del usuario (`28.webp`, fondo
crema): fila 1, quieta (6); fila 2, ataque (6: en guardia, alza el cetro, arco de magia, estocada
con el rayo, vuelve); fila 3, herida (4); fila 4, muere (6: pierde la corona y el cetro y queda
tendida).

La hoja es pixel art ampliado (~2,86 px de la hoja por píxel): se calca a su tamaño, un píxel por
píxel suyo, sin encoger (usuario, 30 de noviembre: «tiene detalles muy lindos, podemos hacer el
sprite más grande si hace falta para no deformar»). Cada cuadro, en su celda de la hoja (cada 228
px, los pies a la misma altura por fila), así no se mueve de un cuadro a otro; la fase de la
rejilla se busca en cada cuadro (la hoja deriva un poco) y cada píxel es la mediana del centro de
su celda. Al final, todo a una paleta común (k-medias)."""
import json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
import calco3 as C

S = '/tmp/claude-0/-home-user-AdventurersGuild/40ff8843-c43b-5ced-88ab-6b5c5084b85c'
im = np.array(Image.open(S + '/images/28.webp').convert('RGB')).astype(float)
H0, W0 = im.shape[:2]
CREMA = np.array([247, 237, 213])
# Fondo: lo parecido al crema que toca el borde de la hoja (por dentro no hay crema).
# Fondo: lo parecido al crema, también lo encerrado (dentro del arco de magia); el centro claro
# del rayo es rosado (azul alto), no crema.
cerca = np.sqrt(((im - CREMA) ** 2).sum(2)) < 34
fondo = cerca & (im[..., 2] < im[..., 1] - 8)
fg = ~fondo

P = 2.865  # px de la hoja por píxel
PASO, X0, MARGEN = 228, 22, 22
# Filas: arriba de la celda, el suelo (los pies), cuántos cuadros.
FILAS = [(14, 210, 6), (206, 413, 6), (412, 594, 4), (578, 760, 6)]


def fase(x0, y0, x1, y1):
    """La fase de la rejilla (ox, oy) que mejor cae en los bordes de los píxeles del cuadro."""
    g = im[y0:y1, x0:x1].sum(2)
    gx = np.abs(np.diff(g, axis=1)).sum(0)
    gy = np.abs(np.diff(g, axis=0)).sum(1)
    def mejor(s):
        return max(np.arange(0, P, 0.1), key=lambda o: s[np.round(np.arange(o, len(s) - 1, P)).astype(int)].mean())
    return mejor(gx), mejor(gy)


# Cada mancha de la hoja, a su cuadro: la fila y la columna por donde cae su centro (así no se
# cuelan capas ni cabezas de los vecinos). El rayo (magenta, cruza a la celda del 5) es del 4.
lab, nl = nd.label(fg)
cy = nd.mean(np.indices(fg.shape)[0], lab, range(1, nl + 1))
cx = nd.mean(np.indices(fg.shape)[1], lab, range(1, nl + 1))
mag = nd.mean((im[..., 0] > 140) & (im[..., 2] > 140) & (im[..., 1] < im[..., 0] - 40), lab, range(1, nl + 1))
CORTES = [211, 415, 600]
dueno = np.zeros(nl + 1, int) - 1
base = np.cumsum([0] + [n for _, _, n in FILAS])
for c in range(nl):
    f = int(np.searchsorted(CORTES, cy[c]))
    k = int(np.clip((cx[c] - X0 + 10) // PASO, 0, FILAS[f][2] - 1))
    if f == 1 and k == 5 and mag[c] > 0.3 and cx[c] < 1240: k = 4
    dueno[c + 1] = base[f] + k
de = dueno[lab]
# Al morir, el cetro cae por delante y baja más que los pies (y=759): se sube a su suelo.
for c in range(nl):
    if dueno[c + 1] < base[3]: continue
    ys, xs = np.nonzero(lab == c + 1)
    up = ys.max() - 759
    if up <= 0: continue
    v = im[ys, xs].copy()
    fg[ys, xs] = False
    de[ys, xs] = -1
    fg[ys - up, xs] = True
    de[ys - up, xs] = dueno[c + 1]
    im[ys - up, xs] = v

cuadros = []
for f, (top, suelo, n) in enumerate(FILAS):
    for k in range(n):
        x0 = X0 + PASO * k - MARGEN
        x1 = min(W0, x0 + PASO + 2 * MARGEN + (130 if (f, k) == (1, 4) else 0))
        y0, y1 = top, suelo
        m = (de[y0:y1, x0:x1] == base[f] + k) & fg[y0:y1, x0:x1]
        ox, oy = fase(x0, y0, x1, y1)
        # La rejilla, anclada en el suelo (fila de abajo) con su fase.
        nh = int((y1 - y0 - oy) // P)
        nw = int((x1 - x0 - ox) // P)
        yb = y1 - y0  # el suelo
        g = [[None] * nw for _ in range(nh)]
        for j in range(nh):
            cy = yb - (nh - j - 0.5) * P
            for i in range(nw):
                cxp = ox + (i + 0.5) * P
                a0, a1 = int(round(cy - P * 0.3)), int(round(cy + P * 0.3)) + 1
                b0, b1 = int(round(cxp - P * 0.3)), int(round(cxp + P * 0.3)) + 1
                if a0 < 0 or b1 > m.shape[1]: continue
                cel = m[a0:a1, b0:b1]
                if cel.mean() < 0.5: continue
                px = im[y0 + a0:y0 + a1, x0 + b0:x0 + b1][cel]
                g[j][i] = tuple(np.median(px, 0))
        cuadros.append(g)

# Paleta común: k-medias sobre todos los píxeles.
pts = np.array([c for g in cuadros for r in g for c in r if c])
rng = np.random.default_rng(1)
K = 36  # lo que caben en los calcos (`0`–`9`, `A`–`Z`)
cen = pts[rng.choice(len(pts), K, replace=False)]
for _ in range(25):
    d = ((pts[:, None] - cen[None]) ** 2).sum(2)
    a = d.argmin(1)
    for k in range(K):
        if (a == k).any(): cen[k] = pts[a == k].mean(0)
hexes = ['#%02x%02x%02x' % tuple(int(round(v)) for v in c) for c in cen]
out = []
for g in cuadros:
    rows = []
    for r in g:
        row = []
        for c in r:
            if c is None: row.append(None); continue
            row.append(hexes[int(((cen - np.array(c)) ** 2).sum(1).argmin())])
        rows.append(row)
    # Recorta lo vacío por arriba y por la derecha (abajo es el suelo, a la izquierda la celda).
    while rows and not any(rows[0]): rows.pop(0)
    w = max((x + 1 for r in rows for x, c in enumerate(r) if c), default=1)
    out.append([r[:w] for r in rows])
# Todos desde la misma columna de la izquierda (la de la celda): ya lo están.
json.dump({'reina': out}, open('reina_calco.json', 'w'))
C.hoja({'reina': out}, S + '/scratchpad/reina.png', esc=3)
print([(len(g[0]), len(g)) for g in out])
