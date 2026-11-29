"""El contrabandista de las marismas (capucha verde, saco a la espalda y daga) y el trol verde (con
garrote), calcados de las hojas del usuario con fondo transparente (`23.webp` y `22.webp`).
Contrabandista: 0–4 quieto, 5–10 ataque (se agacha, saca la daga, tajo, estocada, vuelve, en
guardia), 11–14 herido, 15–20 muere (suelta el saco y la daga y queda tendido), 21 respira. Trol: 0–4 quieto,
5–9 ataque (garrote atrás, arriba, golpe al suelo con polvo, barrido, en guardia), 10–13 herido,
14–19 muere. Exacto sobre sus píxeles y luego encogido promediando: el contrabandista a tamaño de
héroe (usuario: «como mucho unos píxeles más de altura»), el trol a tamaño del gigante."""
import json
import calco3 as C
from encoge import encoge, alinea, directo
from PIL import Image
S = '/tmp/claude-0/-home-user-AdventurersGuild/40ff8843-c43b-5ced-88ab-6b5c5084b85c'
I = S + '/images/'
CONTRA = [(40,20,143,186),(206,20,315,186),(361,20,470,186),(504,20,608,186),(659,20,763,186),
          (46,209,178,381),(241,209,401,381),(458,209,716,381),(734,209,979,381),(1003,209,1129,381),
          (1204,209,1307,381),(40,398,224,575),(292,410,441,571),(522,404,648,570),(751,404,854,570),
          (46,580,241,760),(275,599,453,760),(476,633,688,759),(711,685,906,765),(934,685,1129,765),
          (1158,685,1353,765)]
TROL = [(34,26,173,187),(206,26,344,187),(372,26,511,187),(544,26,683,186),(717,25,855,187),
        (28,203,190,381),(241,197,419,381),(483,244,692,383),(757,240,941,389),(1198,232,1330,382),
        (11,404,224,571),(292,415,442,571),(522,432,659,571),(751,421,877,571),(6,599,218,762),
        (275,616,453,760),(476,645,688,760),(711,668,906,760),(934,668,1130,760),(1158,668,1353,760)]
pad = lambda B: [(x0 - 3, y0 - 3, x1 + 3, y1 + 3) for x0, y0, x1, y1 in B]


def magenta(f):
    t = Image.open(I + f).convert('RGBA')
    m = Image.new('RGBA', t.size, (255, 0, 255, 255)); m.alpha_composite(t)
    p = S + '/scratchpad/' + f.replace('.webp', '_magenta.png'); m.convert('RGB').save(p)
    return p


def calca(f, boxes, n, alto, ojo=None, hasta=None, **kw):
    """ojo: color de los ojos; en cada fotograma (hasta `hasta`, ya tendido no), un píxel en el
    centro del ojo del calco grande, y el resto de ese color que deje la reducción, fuera."""
    grande = C.criatura(magenta(f), pad(boxes), 2.875, n, (255, 0, 255), minc=0.02, exact=True, edge=1.0, **kw)
    pal = sorted({c for g in grande for r in g for c in r if c})
    k = alto / len(grande[0])  # el primer quieto manda
    fr = [encoge(g, pal, k) for g in grande]
    if ojo:
        sin = [c for c in pal if c != ojo]
        for n, (g, big) in enumerate(zip(fr, grande)):
            for y, r in enumerate(g):
                for x, c in enumerate(r):  # lo que quedó del ojo, del vecino de arriba
                    if c == ojo: r[x] = next((v for v in (g[y - 1][x] if y else None, r[x - 1] if x else None) if v and v != ojo), sin[0])
            pts = [(x, y) for y, r in enumerate(big) for x, c in enumerate(r) if c == ojo]
            if hasta is not None and n >= hasta or not pts: continue
            X = int(sum(p[0] for p in pts) / len(pts) * k); Y = int(sum(p[1] for p in pts) / len(pts) * k)
            if g[Y][X]: g[Y][X] = ojo
    return alinea(fr)


# Los ojos amarillos del trol (que no se pierdan al reducir la paleta).
amarillo = lambda p: p[0] > 180 and p[1] > 160 and p[2] < 110
# El contrabandista, directo de la hoja con la rejilla anclada en los pies (todos los fotogramas en
# la misma fase: no cambia de ancho al respirar). 166 px de la hoja → 24 de alto (héroe: 22).
contra = directo(Image.open(I + '23.webp'), pad(CONTRA), 166 / 24, 16, borde=True)
# Respirar (21): el quieto 1 con una fila menos a la altura del pecho. Los quietos 0, 3 y 4 de la
# hoja son más anchos o más delgados que el 1 y el 2: el quieto respira con 1, 2 y este.
_q = contra[1]; _p = len(_q) * 2 // 5
contra.append([[None] * len(_q[0])] + _q[:_p] + _q[_p + 1:])
contra = alinea(contra)
out = {'contrabandista': contra,
       'trol': calca('22.webp', TROL, 22, 40, ojo='#f0d040', hasta=16, split=True,
                     acc=[(amarillo, '#f0d040', 1)])}
for k, v in out.items(): print(k, [(len(g[0]), len(g)) for g in v])
json.dump(out, open('contrabandista_trol_calco.json', 'w'))
C.hoja(out, S + '/scratchpad/contrabandista_trol.png', esc=6)
