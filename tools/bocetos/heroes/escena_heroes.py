"""Escenas del visor con los cinco héroes nuevos: pega en los fondos de escena_visor2.ts las poses compuestas en el
taller (heroes.json: clase → pose → marcos 60x56 con el equipo; pies en x=30, y=42). Uso: S=… python3 escena_heroes.py"""
import json, os
from PIL import Image
S = os.environ['S']; E = f'{S}/escena2'; H = json.load(open(f'{E}/heroes.json'))
FY, PX, PY = 166, 30, 42
def put(im, g, cx):
    px = im.load(); ox, oy = cx - PX, FY - PY
    for y, r in enumerate(g):
        for x, c in enumerate(r):
            if c and 0 <= ox + x < im.width and 0 <= oy + y < im.height: px[ox + x, oy + y] = tuple(int(c[j:j + 2], 16) for j in (1, 3, 5))
def cyc(a, t, d=1): return a[(t // d) % len(a)]
ATQ = [0] * 3 + [1] * 2 + [2] * 2 + [3] * 2 + [4] * 3 + [5] * 2 + [0] * 4
def atk(c, t, off): return H[c]['ataque'][ATQ[(t + off) % len(ATQ)]]
CEL = [0, 0, 1, 1, 2, 2, 3, 3, 2, 2, 3, 3]
def walkx(n): lead = 160 + (n - 1) * 13 / 2; return [round(lead - i * 13) for i in range(n)]
def fightx(n, dx=0): return [152 + dx - i * 15 for i in range(n)]
def escena(nombre, n, pinta):
    out = []
    for k in range(n):
        im = Image.open(f'{E}/{nombre}/{k:03d}.png').convert('RGB'); pinta(im, k); out.append(im)
    return out
def marismas(im, k):  # cruzan, pelean contra los contrabandistas y lo celebran
    grupo = ['guerrero', 'clerigo', 'mago', 'explorador']
    if k < 30:
        for i in reversed(range(4)): put(im, cyc(H[grupo[i]]['andar'], k + i * 2), walkx(4)[i])
    elif k < 80:
        t = k - 30
        for i in reversed(range(4)):
            c = grupo[i]
            if c == 'clerigo' and 22 <= t < 34: g = H[c]['herido'][min(3, (t - 22) // 3)]
            else: g = atk(c, t, [0, 7, 3, 11][i])
            put(im, g, fightx(4)[i])
    else:
        for i in reversed(range(4)): put(im, H[grupo[i]]['celebrar'][CEL[(k + i * 3) % 12]], fightx(4)[i])
def bosque(im, k):  # bajo la lluvia, contra la bestia: al pícaro le dan y cae
    grupo = ['picaro', 'guerrero', 'explorador']
    if k < 24:
        for i in reversed(range(3)): put(im, cyc(H[grupo[i]]['andar'], k + i * 2), walkx(3)[i])
    else:
        t = k - 24
        for i in reversed(range(3)):
            c = grupo[i]
            if c == 'picaro' and 10 <= t < 22: g = H[c]['herido'][min(3, (t - 10) // 3)]
            elif c == 'picaro' and t >= 34: g = H[c]['caida'][min(5, (t - 34) // 3)]
            else: g = atk(c, t, [5, 0, 9][i])
            put(im, g, fightx(3, -12)[i])  # la bestia es grande: un poco más atrás
def sierra(im, k):  # los cinco en marcha con niebla
    grupo = ['explorador', 'guerrero', 'picaro', 'clerigo', 'mago']
    for i in reversed(range(5)): put(im, cyc(H[grupo[i]]['andar'], k + i * 3), walkx(5)[i])
def ruinas(im, k):  # parados ante algo, respirando
    grupo = ['guerrero', 'mago', 'clerigo', 'picaro', 'explorador']
    for i in reversed(range(5)): put(im, cyc(H[grupo[i]]['quieto'], k + i * 2, 3), walkx(5)[i])
todo = []
for nombre, n, f, fija in (('marismas', 110, marismas, 55), ('bosque', 84, bosque, 66), ('sierra', 40, sierra, 7), ('ruinas', 30, ruinas, 4)):
    fr = escena(nombre, n, f); big = [x.resize((960, 600), Image.NEAREST) for x in fr]
    big[0].save(f'{E}/escena-{nombre}.gif', save_all=True, append_images=big[1:], duration=100, loop=0)
    big[fija].save(f'{E}/escena-{nombre}.png'); todo.append(fr[fija])
hoja = Image.new('RGB', (640, 400))
for i, x in enumerate(todo): hoja.paste(x, ((i % 2) * 320, (i // 2) * 200))
hoja.resize((1280, 800), Image.NEAREST).save(f'{E}/escenas.png')
