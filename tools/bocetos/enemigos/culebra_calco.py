"""La culebra de agua de las marismas, calcada de la hoja del usuario con fondo transparente
(`24.webp`): 0–4 quieta, 5–10 ataque (se enrosca, abre la boca, se lanza fuera del agua, muerde
estirada, vuelve, en guardia), 11–14 herida (salpica), 15–20 muere. Dos muertes (usuario): 1, 2
y 4 de la fila (se hunde salpicando y queda tendida) o 1, 2, 3, 5 y 6 (queda tendida y se
deshace). Directo de la hoja con la rejilla anclada en la cola (`encoge.directo`), a tamaño de
alimaña (20 px de alto)."""
import json
import calco3 as C
from encoge import alinea, directo
from PIL import Image
S = '/tmp/claude-0/-home-user-AdventurersGuild/40ff8843-c43b-5ced-88ab-6b5c5084b85c'
I = S + '/images/'
BOX = [(31,37,252,181),(301,37,525,181),(573,37,794,181),(841,37,1061,181),(1115,37,1333,181),
       (29,263,224,376),(243,226,442,376),(460,248,688,376),(708,246,915,376),(943,261,1124,376),
       (1146,232,1348,376),(43,410,278,565),(421,441,620,565),(748,447,1001,565),(1126,424,1345,565),
       (23,633,227,749),(249,662,458,749),(473,693,688,749),(711,680,918,757),(943,696,1127,754),
       (1152,713,1353,749)]
BOX = [(x0 - 3, y0 - 3, x1 + 3, y1 + 3) for x0, y0, x1, y1 in BOX]
# El agua que salpica, color fijo, y un píxel amarillo por ojo (son pocos píxeles: k-medias los
# pierde); el contorno, oscuro.
amarillo = (lambda r, g, b: (r > 170) & (g > 160) & (b < 110), '#e8d848')
fr = alinea(directo(Image.open(I + '24.webp'), BOX, 144 / 20, 14, keep=('#a8dcd8',),
                    ojo=amarillo, borde=True, hasta=17))
# Al lanzarse y morder (7 y 8) va hacia delante: alineados por la cola, como los quietos, y no por
# lo que toca el suelo (que ahí es la cabeza).
izq = lambda g: min(x for r in g for x, c in enumerate(r) if c)
L0 = izq(fr[0])
for n, d in ((7, 2), (8, 9)):
    g = [r[izq(fr[n]):] for r in fr[n]]
    fr[n] = [[None] * (L0 + d) + r for r in g]
out = {'culebra': fr}
print([(len(g[0]), len(g)) for g in out['culebra']])
json.dump(out, open('culebra_calco.json', 'w'))
C.hoja(out, S + '/scratchpad/culebra.png', esc=8)
