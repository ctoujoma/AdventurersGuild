"""El ahogado de las marismas (hoja recortada por el usuario con fondo transparente, `20.webp`; la
de antes, con fondo crema, era `19.webp` y dejaba halo en el contorno) (un esqueleto con verdín y garrote), calcado de la hoja del usuario a
media escala sobre sus píxeles (`exact=2`): 0–4 quieto, 5–10 ataque (garrote arriba, atrás,
barrido, golpe en el agua, sigue, vuelve), 11–14 herido, 15–20 muere. Dos muertes (usuario): cae,
se desarma y queda tendido (15, 16, 17, 18, 20) o se sienta y se queda así (15, 19)."""
import json
import calco3 as C
S = '/tmp/claude-0/-home-user-AdventurersGuild/40ff8843-c43b-5ced-88ab-6b5c5084b85c'
I = S + '/images/'
BOX = [(53,23,184,189),(237,23,371,189),(430,23,551,189),(604,23,737,188),(797,23,924,188),
       (60,200,218,383),(246,206,373,382),(447,210,723,383),(742,243,952,383),(992,231,1136,383),
       (1206,214,1325,383),(40,392,195,571),(261,421,388,571),(458,415,539,571),(636,410,740,571),
       (45,587,219,755),(263,583,451,755),(492,622,660,755),(699,668,893,761),(929,622,1122,761),
       (1152,679,1351,761)]
def idx(box):
    return next(i for i, b in enumerate(BOX) if tuple(b) == tuple(box))
def fuera(p, box):  # las gotas de agua y, en el barrido y el golpe, la estela pálida
    r, g, b = p
    agua = b > g + 5 and b > r + 35 and (r + g + b) / 3 > 140
    # La estela es muy clara y verdeazulada (≈ 216, 240, 232); el hueso, más oscuro (≈ 168, 184, 180):
    # con un umbral más bajo se comía el cráneo y el brazo del barrido y del golpe.
    return agua
verdin = lambda p: p[1] > p[0] + 35 and p[1] > p[2] + 20
from PIL import Image
_t = Image.open(I + '20.webp').convert('RGBA')
_m = Image.new('RGBA', _t.size, (255, 0, 255, 255)); _m.alpha_composite(_t)
_m.convert('RGB').save(S + '/scratchpad/ahogado20_magenta.png')
fr = C.criatura(S + '/scratchpad/ahogado20_magenta.png', BOX, 2.875, 14, (255, 0, 255), drop=fuera, minc=0.05, exact=True,
                edge=1.0, acc=[(verdin, '#4f8a4a', 2)])
# A media escala: de cada 2×2 de la hoja, el contorno si lo hay (lo más oscuro); si no, el color que
# más se repite, y a la par, el más claro (para que no se pierdan los huesos ni las costillas).
def lum(h): return int(h[1:3], 16) * .3 + int(h[3:5], 16) * .59 + int(h[5:7], 16) * .11
def mitad(g):
    H, W = (len(g) + 1) // 2, (len(g[0]) + 1) // 2
    out = [[None] * W for _ in range(H)]
    for j in range(H):
        for i in range(W):
            cs = [g[y][x] for y in (2 * j, 2 * j + 1) for x in (2 * i, 2 * i + 1)
                  if y < len(g) and x < len(g[0]) and g[y][x]]
            if len(cs) < 2: continue
            dark = min(cs, key=lum)
            if lum(dark) < 38: out[j][i] = dark; continue
            out[j][i] = max(set(cs), key=lambda c: (cs.count(c), lum(c)))
    return out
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
grande = fr  # a escala de la hoja: para un jefe más adelante (usuario)
_pal = sorted({c for g in fr for r in g for c in r if c})
fr = [dos_tercios(g, _pal) for g in fr]
def pie(g):
    xs = [x for r in g[-3:] for x, c in enumerate(r) if c]
    return round(sum(xs) / len(xs))
def alinea(fr):
    an = [pie(g) for g in fr]; m = max(an)
    return [[[None] * (m - p) + r for r in g] for g, p in zip(fr, an)]
out = {'ahogado': alinea(fr), 'ahogado_grande': alinea(grande)}
print([(len(g[0]), len(g)) for g in out['ahogado']], [(len(g[0]), len(g)) for g in out['ahogado_grande']][:1])
json.dump(out, open('ahogado_calco.json', 'w'))
C.hoja(out, S + '/scratchpad/ahogado.png', esc=6)
