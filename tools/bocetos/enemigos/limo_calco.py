"""El limo de la tira (alimaña), calcado de la hoja del usuario (`34.webp`): rejilla de celdas con
fondo transparente (rótulos y bordes fuera): fila 1, quieto (7: respira y se aplasta); fila 2,
ataque (7: se estira, se lanza, cae salpicando y vuelve); fila 3, herido (6); fila 4, muere (7: se
derrite en un charco que se seca en gotas).

Directo de la hoja (`encoge.directo`), a tamaño de alimaña (~24 px de ancho, algo más bajo que un héroe), solo lo de dentro de
cada celda y la figura con lo suyo (`solo`: las gotas de la salpicadura y del charco, dentro)."""
import json
import calco3 as C
from encoge import alinea, directo
from PIL import Image
S = '/tmp/claude-0/-home-user-AdventurersGuild/40ff8843-c43b-5ced-88ab-6b5c5084b85c'
XS = [(25, 158), (166, 299), (307, 439), (447, 577), (585, 717), (725, 858), (866, 1000)]
YS = [(124, 264, 7), (349, 489, 7), (573, 713, 6), (798, 938, 7)]
BOX = [(x0 + 3, y0 + 3, x1 - 3, y1 - 3) for y0, y1, n in YS for x0, x1 in XS[:n]]
fr = directo(Image.open(S + '/images/34.webp'), BOX, 5.5, 12, keep=('#f4f4f0', '#141418'), borde=True)
# Fuera las motas oscuras sueltas (restos de los bordes de las celdas), salvo al secarse el charco.
import numpy as np
from scipy import ndimage as nd
lum = lambda c: sum(int(c[j:j + 2], 16) * w for j, w in ((1, .3), (3, .59), (5, .11)))
for k, g in enumerate(fr):
    if k >= 24: continue
    occ = np.array([[bool(c) for c in r] for r in g])
    lb, n = nd.label(occ, np.ones((3, 3)))
    for i in range(1, n + 1):
        ys, xs = np.nonzero(lb == i)
        if len(ys) <= 3 and all(lum(g[y][x]) < 60 for y, x in zip(ys, xs)):
            for y, x in zip(ys, xs): g[y][x] = None
# Ya hecho charco (23–26): solo lo pegado al suelo (arriba quedan motas del borde de la celda).
for k in range(23, 27):
    g = fr[k]
    for y in range(len(g) - 8):
        g[y] = [None] * len(g[y])
    while not any(g[0]): g.pop(0)
out = {'limo': alinea(fr)}
json.dump(out, open('limo_calco.json', 'w'))
L = out['limo']
C.hoja({'a': L[0:7], 'b': L[7:14], 'c': L[14:20], 'd': L[20:27]}, S + '/scratchpad/limo.png', esc=8)
print([(len(g[0]), len(g)) for g in L])
