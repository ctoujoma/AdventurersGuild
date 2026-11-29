"""Las ratas de las ruinas, calcadas de la hoja del usuario con fondo transparente (`27.webp`):
0–4 quieta, 5–10 ataque (se encoge, se alza, salta y muerde, cae, vuelve), 11–15 herida, 16–21
muere. Dos muertes (usuario): 1, 2, 3 de la fila (patas arriba) o 1, 4, 5, 6 (queda tendida de
lado). Directo de la hoja (`encoge.directo`), a tamaño de alimaña (~14 px de alto), con un píxel
rojo por ojo; los fotogramas del salto se encabalgan en la hoja (`solo`)."""
import json
import calco3 as C
from encoge import alinea, directo
from PIL import Image
S = '/tmp/claude-0/-home-user-AdventurersGuild/40ff8843-c43b-5ced-88ab-6b5c5084b85c'
I = S + '/images/'
BOX = [(20,49,261,150),(286,49,533,150),(559,49,800,150),(829,49,1070,150),(1098,49,1338,149),
       (32,249,230,347),(247,225,446,347),(457,230,704,340),(703,224,931,346),(927,250,1131,349),
       (1144,249,1361,347),
       (23,427,238,551),(270,453,456,547),(482,456,679,547),(697,447,915,548),(920,450,1138,550),
       (26,619,226,748),(249,622,447,748),(470,656,677,748),(694,682,906,757),(923,673,1135,759),
       (1150,673,1362,760)]
BOX = [(x0 - 3, y0 - 3, x1 + 3, y1 + 3) for x0, y0, x1, y1 in BOX]
rojo = (lambda r, g, b: (r > 150) & (g < 60) & (b < 70), '#e0303c')
# La cola y las orejas, rosas (al promediar con el contorno salen pardas).
rosa = (lambda r, g, b: r > g + 38 and b > g - 14 and r > 85, '#c8706c')
fr = directo(Image.open(I + '27.webp'), BOX, 100 / 14, 16, ojo=rojo, borde=True, hasta=17, solo=True,
           tinte=rosa)
out = {'rata': alinea(fr)}
print([(len(g[0]), len(g)) for g in out['rata']])
json.dump(out, open('rata_calco.json', 'w'))
C.hoja(out, S + '/scratchpad/rata.png', esc=8)
