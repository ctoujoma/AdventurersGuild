"""El saqueador de las ruinas (sombrero con pluma, saco y daga), calcado de la hoja del usuario con
fondo transparente (`26.webp`): 0–4 quieto, 5–10 ataque (se agacha, daga arriba, tajo, estocada,
vuelve, en guardia), 11–14 herido, 15–20 muere (pierde el sombrero y la daga y queda tendido).
Directo de la hoja con la rejilla anclada en los pies (`encoge.directo`), a tamaño de héroe
(24 px), como el contrabandista."""
import json
import calco3 as C
from encoge import alinea, directo
from PIL import Image
S = '/tmp/claude-0/-home-user-AdventurersGuild/40ff8843-c43b-5ced-88ab-6b5c5084b85c'
I = S + '/images/'
BOX = [(39,29,137,193),(199,29,297,193),(357,29,455,193),(512,29,610,193),(670,29,769,193),
       (31,220,169,385),(261,218,387,385),(487,221,681,385),(741,219,946,384),(1016,220,1129,384),
       (1227,219,1324,384),(22,424,182,578),(265,415,407,578),(519,413,635,578),(762,409,859,578),
       (43,610,212,768),(258,619,430,765),(458,650,671,766),(681,688,900,768),(909,696,1126,768),
       (1135,696,1354,768)]
BOX = [(x0 - 3, y0 - 3, x1 + 3, y1 + 3) for x0, y0, x1, y1 in BOX]
fr = directo(Image.open(I + '26.webp'), BOX, 164 / 24, 20, keep=('#c0283c',), borde=True)
out = {'saqueador': alinea(fr)}
print([(len(g[0]), len(g)) for g in out['saqueador']])
json.dump(out, open('saqueador_calco.json', 'w'))
C.hoja(out, S + '/scratchpad/saqueador.png', esc=8)
