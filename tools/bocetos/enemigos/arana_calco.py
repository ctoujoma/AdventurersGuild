"""La araña de la tira (alimaña), calcada de la hoja del usuario (`32.webp`): una rejilla de 4 × 8
celdas (fondo transparente, bordes y rótulos opacos): fila 1, quieta; fila 2, ataque (se encoge,
alza las patas de delante, salta y muerde, vuelve); fila 3, herida (salta atrás patas arriba, se
rehace); fila 4, muere (se le doblan las patas y se queda hecha una bola).

Directo de la hoja (`encoge.directo`), a tamaño de alimaña (~28 px de ancho, como la rata), solo
lo de dentro de cada celda (sin los bordes; alguna pata que se sale en el ataque queda cortada) y
la figura principal (`solo`)."""
import json
import calco3 as C
from encoge import alinea, directo
from PIL import Image
S = '/tmp/claude-0/-home-user-AdventurersGuild/40ff8843-c43b-5ced-88ab-6b5c5084b85c'
XS = [(81, 235), (245, 395), (405, 555), (565, 723), (733, 891), (901, 1059), (1069, 1220), (1230, 1384)]
YS = [(10, 183), (208, 372), (396, 560), (585, 747)]
BOX = [(x0 + 4, y0 + 4, x1 - 4, y1 - 4) for y0, y1 in YS for x0, x1 in XS]
fr = directo(Image.open(S + '/images/32.webp'), BOX, 4.6, 14, keep=('#d42a36',), borde=True, solo=True)
out = {'arana': alinea(fr)}
json.dump(out, open('arana_calco.json', 'w'))
C.hoja({'a': out['arana'][0:8], 'b': out['arana'][8:16], 'c': out['arana'][16:24], 'd': out['arana'][24:32]},
       S + '/scratchpad/arana.png', esc=8)
print([(len(g[0]), len(g)) for g in out['arana']])
