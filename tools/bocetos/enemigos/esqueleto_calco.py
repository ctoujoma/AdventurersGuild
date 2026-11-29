"""El esqueleto de las ruinas (con casco, escudo y garrote), calcado de la hoja recortada por el
usuario con fondo transparente (`21.webp`): 0–5 quieto, 6–11 ataque (garrote atrás, arriba,
estocada, barrido abajo, vuelve, en guardia), 12–15 herido, 16–21 muere (pierde el casco, se
desarma y queda tendido). Exacto sobre sus píxeles y, a tamaño de enemigo, a dos tercios
promediando (como el ahogado). También es el esbirro de la Reina de la Cripta y de la Dragona."""
import json
import calco3 as C
from PIL import Image
S = '/tmp/claude-0/-home-user-AdventurersGuild/40ff8843-c43b-5ced-88ab-6b5c5084b85c'
I = S + '/images/'
BOX = [(61,31,161,187),(262,31,362,187),(455,31,556,187),(644,31,745,187),(826,31,929,187),
       (1014,31,1118,187),(29,220,183,381),(252,215,419,381),(510,227,731,381),(757,238,936,381),
       (1009,221,1118,381),(1210,221,1319,381),(35,410,219,571),(250,413,421,571),(527,415,642,571),
       (762,415,872,571),(43,584,215,760),(272,593,453,760),(479,619,677,760),(707,682,900,766),
       (936,691,1132,766),(1164,690,1357,766)]
BOX = [(x0 - 3, y0 - 3, x1 + 3, y1 + 3) for x0, y0, x1, y1 in BOX]
_t = Image.open(I + '21.webp').convert('RGBA')
_m = Image.new('RGBA', _t.size, (255, 0, 255, 255)); _m.alpha_composite(_t)
_m.convert('RGB').save(S + '/scratchpad/esqueleto21_magenta.png')
# Los ojos, rojos encendidos (que no se pierdan al reducir la paleta).
ojo = lambda p: p[0] > p[1] + 90 and p[0] > p[2] + 60
fr = C.criatura(S + '/scratchpad/esqueleto21_magenta.png', BOX, 2.875, 14, (255, 0, 255), minc=0.05,
                exact=True, edge=1.0, acc=[(ojo, '#e0303c', 1)])
def lum(h): return int(h[1:3], 16) * .3 + int(h[3:5], 16) * .59 + int(h[5:7], 16) * .11
# A dos tercios, promediando (usuario, 29 de noviembre: «el original se veía mucho mejor»): la
# hoja a escala se encoge con filtro de caja (con la transparencia premultiplicada) y cada píxel
# vuelve al color más cercano de su paleta. Se conservan las formas (el cráneo, las costillas, el
# contorno) mejor que eligiendo píxeles sueltos.
import numpy as np
def dos_tercios(g, pal):
    P = np.array([[int(c[j:j + 2], 16) for j in (1, 3, 5)] for c in pal], float)
    H, W = len(g), len(g[0])
    a = np.zeros((H, W, 4), float)
    for y, r in enumerate(g):
        for x, c in enumerate(r):
            if c: a[y, x] = [int(c[j:j + 2], 16) for j in (1, 3, 5)] + [255]
    a[..., :3] *= a[..., 3:4] / 255
    w, h = round(W * 2 / 3), round(H * 2 / 3)
    r = np.array(Image.fromarray(a.astype(np.uint8), 'RGBA').resize((w, h), Image.BOX)).astype(float)
    out = [[None] * w for _ in range(h)]
    for y in range(h):
        for x in range(w):
            al = r[y, x, 3]
            if al < 128: continue
            out[y][x] = pal[int(np.argmin(((P - r[y, x, :3] * 255 / al) ** 2).sum(1)))]
    return out
_pal = sorted({c for g in fr for r in g for c in r if c})
grande = fr
fr = [dos_tercios(g, _pal) for g in fr]
# Los ojos, siempre iguales (usuario: ojos consistentes): un píxel rojo por ojo, en el centro de
# cada ojo del calco grande; el resto del rojo que dejó la reducción, cuenca oscura.
_cuenca = min(_pal, key=lum)
for n, (g, big) in enumerate(zip(fr, grande)):
    for r in g:
        for x, c in enumerate(r):
            if c == '#e0303c': r[x] = _cuenca
    # Ya en el suelo (18 en adelante), se le apagan los ojos (como al Rey Ahogado).
    if n >= 18: continue
    pts = sorted((x, y) for y, r in enumerate(big) for x, c in enumerate(r) if c == '#e0303c')
    ojos = []
    for x, y in pts:  # se juntan por cercanía (dos ojos)
        for o in ojos:
            if any(abs(q[0] - x) <= 3 and abs(q[1] - y) <= 3 for q in o): o.append((x, y)); break
        else: ojos.append([(x, y)])
    for o in sorted(ojos, key=len)[-2:]:
        X = int(sum(p[0] for p in o) / len(o) * 2 / 3); Y = int(sum(p[1] for p in o) / len(o) * 2 / 3)
        if 0 <= Y < len(g) and 0 <= X < len(g[0]) and g[Y][X]: g[Y][X] = '#e0303c'
def pie(g):
    xs = [x for r in g[-3:] for x, c in enumerate(r) if c]
    return round(sum(xs) / len(xs))
def alinea(fr):
    an = [pie(g) for g in fr]; m = max(an)
    return [[[None] * (m - p) + r for r in g] for g, p in zip(fr, an)]
out = {'esqueleto': alinea(fr)}
print([(len(g[0]), len(g)) for g in out['esqueleto']], (len(grande[0][0]), len(grande[0])))
json.dump(out, open('esqueleto_calco.json', 'w'))
C.hoja(out, S + '/scratchpad/esqueleto.png', esc=6)
