"""Los dragones recoloreados de la Sierpe Blanca (sierpe de Sierra Parda, Dragona de Ceniza) con ojo en
más fotogramas (usuario, 29 de noviembre: «el ojo de otro color, y en más frames»): la hoja solo lo
trae al rugir, herida y al morir. En los de pie, el ojo va donde en el quieto 13 (que lo tiene),
medido desde lo más alto y adelantado de la cabeza; con el aliento, desde la cabeza a ojo. El color
lo pone cada dragón en su rampa (`#c8203a`, el rojo del ojo de la hoja)."""
import json
import calco3 as C
S = '/tmp/claude-0/-home-user-AdventurersGuild/40ff8843-c43b-5ced-88ab-6b5c5084b85c'
d = json.load(open('sierra_calco.json'))['dragon']
# Sin el aliento pintado (usuario, 30 de noviembre): lo pone el efecto (`src/art/aliento.ts`), que
# sale de la boca. Se borra lo que hay delante de la boca (en el 9, de la mandíbula abajo) y se
# recorta lo vacío por la derecha. La boca (x, y) de cada uno, en `BOCAS`, para el efecto.
CORTE = {7: (85, 0), 8: (66, 0), 25: (66, 0), 9: (58, 27)}
BOCAS = {7: (84, 27), 8: (65, 26), 25: (65, 26), 9: (57, 27)}
for i, (X, Y) in CORTE.items():
    d[i] = [[c if (x < X or y < Y) else None for x, c in enumerate(r)] for y, r in enumerate(d[i])]
for i in CORTE:
    w = max(x + 1 for r in d[i] for x, c in enumerate(r) if c)
    d[i] = [r[:w] for r in d[i]]
OJO = '#c8203a'
ALIENTO = {7: (68, 12), 8: (50, 12), 9: (44, 13), 25: (50, 12)}
DE_PIE = [0, 1, 2, 3, 4, 5, 6, 14, 15, 16, 17, 18, 23] + list(ALIENTO)


def cabeza(i, g):
    if i in ALIENTO: return ALIENTO[i]
    pts = [(x, y) for y, r in enumerate(g) for x, c in enumerate(r) if c]
    return max(pts, key=lambda p: p[0] - p[1])


hx, hy = cabeza(13, d[13])
ex, ey = 65, 14
dx, dy = ex - hx, ey - hy
out = [[r[:] for r in g] for g in d]
for i in DE_PIE:
    g = out[i]
    x, y = cabeza(i, g)
    for yy in (y + dy, y + dy + 1):
        X = x + dx
        if 0 <= yy < len(g) and 0 <= X < len(g[0]) and g[yy][X]: g[yy][X] = OJO
json.dump({'dragon': d, 'dragon_ojos': out}, open('dragones_calco.json', 'w'))
C.hoja({'dragon_ojos': out}, S + '/scratchpad/dragon_ojos.png', esc=4)
print(dx, dy)
