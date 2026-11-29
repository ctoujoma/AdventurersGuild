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
rojo = (lambda r, g, b: (r > 95) & (g < 50) & (b < 60) & (r > 2.5 * g), '#e0303c')
# La cola y las orejas, rosas (al promediar con el contorno salen pardas).
rosa = (lambda r, g, b: (r > 170) & (g > 75) & (g < 150) & (b > 75) & (b < 155), '#c8706c', 0.3)
# Los rojos de la paleta, solo para el ojo (si no, manchas rojizas que bailan por el cuerpo).
rojizo = lambda c: int(c[1:3], 16) > 2 * int(c[3:5], 16) + 20
fr = directo(Image.open(I + '27.webp'), BOX, 100 / 14, 16, ojo=rojo, borde=True, hasta=17, solo=True,
           tinte=rosa, delante=True, veta=rojizo, zona=(0.7, 1, 0, 0.7))
# Los quietos (0–4) son la misma postura respirando: el ojo, donde en el primero, medido desde el
# hocico (lo más a la derecha) y desde arriba, para que no baile.
OJO = '#e0303c'
def hocico(g): return max(x for r in g for x, c in enumerate(r) if c)
y0, x0 = next((y, x) for y, r in enumerate(fr[0]) for x, c in enumerate(r) if c == OJO)
dx = hocico(fr[0]) - x0
for g in fr[1:5]:
    ojos = [(y, x) for y, r in enumerate(g) for x, c in enumerate(r) if c == OJO]
    for y, x in ojos: g[y][x] = g[y][x - 1] if g[y][x - 1] != OJO else g[y + 1][x]
    X = hocico(g) - dx
    if g[y0][X]: g[y0][X] = OJO
# Herida y encogida (12) tiene los ojos cerrados en la hoja: lo rojo que queda es la oreja.
for y, r in enumerate(fr[12]):
    for x, c in enumerate(r):
        if c == OJO: r[x] = r[x - 1]
out = {'rata': alinea(fr)}
print([(len(g[0]), len(g)) for g in out['rata']])
json.dump(out, open('rata_calco.json', 'w'))
C.hoja(out, S + '/scratchpad/rata.png', esc=8)
