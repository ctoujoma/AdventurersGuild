"""La Reina del Juncal (guardiana de las marismas), calcada de la hoja del usuario (`31.webp`, fondo
transparente): fila 1, quieta (6); fila 2, ataque (6: alza el cetro, lo echa atrás, lo clava al
frente dos veces y vuelve); fila 3, herida (4); fila 4, muere (5: pierde la corona y el cetro, cae
de espaldas y queda tendida).

A su tamaño (`rejilla.py`, ~2,66 px por píxel). Alineada por los pies: el centro del bajo del
vestido, sin el cetro (que llega al suelo por delante); las tendidas, por el centro de su cuerpo
donde el de la que cae. Al caer, el cetro se sube al suelo de los pies."""
import json
import numpy as np
from scipy import ndimage as nd
import calco3 as C
from rejilla import alinea, calca, cargar, paleta, pie, rgb

S = '/tmp/claude-0/-home-user-AdventurersGuild/40ff8843-c43b-5ced-88ab-6b5c5084b85c'
im, fg = cargar(S + '/images/31.webp')
P = 2.66
BOX = [(30, 11, 197, 195), (258, 11, 425, 195), (487, 11, 654, 195), (716, 11, 884, 195),
       (946, 11, 1112, 195), (1174, 11, 1339, 195),
       (34, 197, 220, 384), (235, 197, 436, 384), (456, 197, 694, 384), (701, 197, 948, 384),
       (963, 197, 1130, 384), (1175, 197, 1344, 384),
       (111, 387, 307, 574), (453, 387, 602, 574), (762, 387, 951, 574), (1115, 387, 1256, 574),
       (31, 570, 272, 763), (298, 590, 540, 763), (556, 625, 800, 763), (834, 668, 1081, 763),
       (1101, 668, 1348, 763)]
SUELO = [196] * 6 + [385] * 6 + [575] * 4 + [764] * 5
CAE, TENDIDA = 17, (18, 19, 20)

fr = paleta(calca(im, fg, BOX, SUELO, P), 36)


def cetro(c):
    r, g, b = rgb(c)
    return r > g + 10 and r > b + 10


# Al morir, de pie aún (16, 17), el cetro cae por delante y más abajo que los pies: lo suelto (lo
# que no es la mancha grande) se sube a su suelo. Tendida, el cetro va delante, un poco más abajo
# (en perspectiva), como en la hoja.
for k in (16, 17):
    g = fr[k]
    occ = np.array([[bool(c) for c in r] for r in g])
    lb, n = nd.label(occ, np.ones((3, 3)))
    big = 1 + int(np.argmax(nd.sum(occ, lb, range(1, n + 1))))
    cuerpo = np.nonzero(lb == big)[0].max()
    for i in range(1, n + 1):
        if i == big: continue
        ys, xs = np.nonzero(lb == i)
        up = ys.max() - cuerpo
        if up <= 0: continue
        px = [(y, x, g[y][x]) for y, x in zip(ys, xs)]
        for y, x, _ in px: g[y][x] = None
        for y, x, c in px: g[y - up][x] = c
    while not any(g[-1]): g.pop()

an = [pie(g, lambda c: not cetro(c)) for g in fr]


def centro(g):
    xs = [x for r in g for x, c in enumerate(r) if c and not cetro(c)]
    return (min(xs) + max(xs)) // 2


for k in TENDIDA:
    an[k] = an[CAE] - centro(fr[CAE]) + centro(fr[k])
out = alinea(fr, an)
json.dump({'juncal': out}, open('juncal_calco.json', 'w'))
C.hoja({'a': out[0:6], 'b': out[6:12], 'c': out[12:16], 'd': out[16:21]}, S + '/scratchpad/juncal.png', esc=3)
print([(len(g[0]), len(g)) for g in out])
