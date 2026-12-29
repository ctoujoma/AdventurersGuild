"""Tráiler v2, el montador: encuadra las tomas de `edl.py`, les pone luz, golpes y textos.

`python3 comp.py <carpeta de trabajo> <salida.mp4|carpeta> [desde] [hasta] [cada]`; la carpeta de trabajo
tiene `rec/` (tomas), `pz/` (piezas) y `fuentes/`. Con `N=4`, el vídeo se saca en cuatro trozos a la vez.
"""
import functools
import glob
import importlib
import math
import os
import subprocess
import sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from edl import B, BLANCO, FPS

# El guion: `edl` (un minuto) o, con GUION=edl80, el de 1:20.
E = importlib.import_module(os.environ.get('GUION', 'edl'))
BANDAS, CLIPS, DUR, NEGRO, T = E.BANDAS, E.CLIPS, E.DUR, E.NEGRO, E.T

cv2.setNumThreads(1)
W, H = 1920, 1080
RAIZ = sys.argv[1]
AMBAR = np.array([1, .69, .2], np.float32)


# ---------- Imágenes ----------
@functools.lru_cache(400)
def lee(p):
    im = cv2.imread(p, cv2.IMREAD_COLOR)
    return im[..., ::-1].astype(np.float32) / 255


@functools.lru_cache(64)
def lista(src):
    d = f'{RAIZ}/{src}' if src.startswith('pz/') else f'{RAIZ}/rec/{src}'
    if os.path.isdir(d):
        return sorted(glob.glob(d + '/*.png'))
    return sorted(glob.glob(d + '*.png')) or [d + '.png']


@functools.lru_cache(512)
def pieza(n):
    """Una pieza con su transparencia (el negro puro es hueco)."""
    im = lee(f'{RAIZ}/pz/{n}.png')
    if n.startswith('cara-'):
        return recorta(im)
    return np.dstack([im, (im.sum(2) > 0).astype(np.float32)])


def recorta(im):
    """Un retrato sin su fondo: lo que se alcanza desde arriba por los tonos del fondo (el contorno lo para)."""
    h, w = im.shape[:2]
    q = (im * 255 + .5).astype(int)
    tonos = {(46, 31, 39), (62, 39, 49), tuple(q[14, 9])}
    fuera = np.zeros((h, w), bool)
    cola = [(0, x) for x in range(w)] + [(y, x) for y in range(h) for x in (0, w - 1)]
    while cola:
        y, x = cola.pop()
        if 0 <= y < h and 0 <= x < w and not fuera[y, x] and tuple(q[y, x]) in tonos:
            fuera[y, x] = True
            cola += [(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)]
    return np.dstack([im, (~fuera).astype(np.float32)])


def lerp(a, b, k):
    return a + (b - a) * k


def suave(k):
    k = min(1, max(0, k))
    return k * k * (3 - 2 * k)


def sale(k, p=4):
    return 1 - (1 - min(1, max(0, k))) ** p


def encuadra(img, cx, cy, z, dx=0, dy=0, giro=0):
    """Recorta en torno a (cx, cy) y lo lleva a pantalla: píxel entero primero, luego suave (nítido)."""
    h, w = img.shape[:2]
    cw = w / z
    ch = cw * H / W
    if ch > h:
        ch, cw = h, h * W / H
    x0 = min(max(0, cx * w - cw / 2), w - cw) + dx * cw / W
    y0 = min(max(0, cy * h - ch / 2), h - ch) + dy * ch / H
    x0 = min(max(0, x0), w - cw)
    y0 = min(max(0, y0), h - ch)
    X0, Y0, X1, Y1 = int(x0), int(y0), min(w, math.ceil(x0 + cw) + 1), min(h, math.ceil(y0 + ch) + 1)
    m = max(1, math.ceil(W / cw))
    big = cv2.resize(img[Y0:Y1, X0:X1], None, fx=m, fy=m, interpolation=cv2.INTER_NEAREST)
    s = W / (cw * m)
    M = np.array([[s, 0, -(x0 - X0) * m * s], [0, s, -(y0 - Y0) * m * s]], np.float32)
    if giro:
        c, q = math.cos(giro), math.sin(giro)
        R = np.array([[c, -q, W / 2 - c * W / 2 + q * H / 2], [q, c, H / 2 - q * W / 2 - c * H / 2]])
        M = (np.vstack([R, [0, 0, 1]]) @ np.vstack([M, [0, 0, 1]]))[:2].astype(np.float32)
    return cv2.warpAffine(big, M, (W, H), flags=cv2.INTER_AREA if s < .7 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def pega(dst, im, cx, cy, k=1.0, alfa=1.0, tinte=None, suma=False):
    """Pega una pieza RGBA, ampliada `k` veces al vecino, centrada en (cx, cy)."""
    h, w = im.shape[:2]
    nw, nh = max(1, round(w * k)), max(1, round(h * k))
    x0, y0 = round(cx - nw / 2), round(cy - nh / 2)
    xa, ya, xb, yb = max(0, x0), max(0, y0), min(W, x0 + nw), min(H, y0 + nh)
    if xb <= xa or yb <= ya or alfa <= 0:
        return
    L = cv2.resize(im, (nw, nh), interpolation=cv2.INTER_NEAREST)[ya - y0:yb - y0, xa - x0:xb - x0]
    al = L[..., 3:4] * alfa
    c = L[..., :3] if tinte is None else L[..., :3] * (1 - tinte[3]) + np.array(tinte[:3], np.float32) * tinte[3]
    z = dst[ya:yb, xa:xb]
    dst[ya:yb, xa:xb] = z + c * al if suma else z * (1 - al) + c * al


def halo(dst, cx, cy, r, col, f):
    x0, x1, y0, y1 = max(0, int(cx - r)), min(W, int(cx + r)), max(0, int(cy - r)), min(H, int(cy + r))
    if x1 <= x0 or y1 <= y0:
        return
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    g = np.clip(1 - np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / r, 0, 1) ** 2.2
    dst[y0:y1, x0:x1] += g[..., None] * np.array(col, np.float32) * f


# ---------- Textos: letra de píxel de verdad, con canto ----------
@functools.lru_cache(200)
def letrero(txt, k, col, canto, fina=False):
    """El texto a su tamaño nativo (8 px), ampliado `k` veces: cara con luz arriba, canto abajo y contorno."""
    f = ImageFont.truetype(f'{RAIZ}/fuentes/{"silk400" if fina else "silk700"}.ttf', 8)
    ls = txt.split('\n')
    anchos = [round(sum(f.getlength(c) + 0 for c in x)) for x in ls]
    w = max(anchos) + 6 + canto
    alto = 9
    h = alto * len(ls) + 4 + canto
    im = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(im)
    d.fontmode = '1'
    for i, x in enumerate(ls):
        d.text(((w - canto - anchos[i]) // 2, i * alto - 1), x, font=f, fill=255)
    cara = np.asarray(im) > 127
    out = np.zeros((h, w, 4), np.float32)
    fondo = np.zeros_like(cara)
    for j in range(canto + 1):
        fondo |= np.roll(np.roll(cara, j, 0), 0, 1)
    borde = cv2.dilate(fondo.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    out[borde] = (.045, .03, .07, 1)
    c = np.array(col, np.float32)
    if canto:
        out[fondo] = (*(c * .38), 1)
    fila = np.zeros(h)
    for i in range(len(ls)):
        for y in range(alto):
            fila[min(h - 1, i * alto + y)] = y
    for y in range(h):
        v = c + (1 - c) * (.75 if fila[y] <= 2 else .3 if fila[y] == 3 else 0)
        out[y, cara[y]] = (*np.clip(v, 0, 1), 1)
    return cv2.resize(out, None, fx=k, fy=k, interpolation=cv2.INTER_NEAREST)


def texto(fr, x, t):
    q, d = t - x['t0'], x['t1'] - x['t0']
    e = x['estilo']
    dy = x.get('dy', 0)
    n = max(len(s) for s in x['txt'].split('\n'))
    fuera_ = min(1, (d - q) / .1)
    if e == 'golpe':
        k = x.get('k') or min(22, int(1500 / (n * 6.6)))
        im = letrero(x['txt'], k, x.get('col', BLANCO), 2)
        z = 1 + 1.6 * max(0, 1 - q / .1) ** 2 + .05 * q
        tem = 14 * max(0, 1 - q / .3) ** 2
        ox, oy = tem * math.sin(q * 190), tem * math.cos(q * 230)
        halo(fr, W / 2, H / 2 + dy, 900, x.get('col', AMBAR), .28 * max(0, 1 - q / .5))
        pega(fr, im, W / 2 + ox, H / 2 + dy + oy, z, min(1, q / .04) * fuera_)
    elif e == 'color':
        k = min(24, int(1250 / (n * 6.6)))
        im = letrero(x['txt'], k, x['col'], 2)
        z = 1 + 1.1 * max(0, 1 - q / .08) ** 2 + .06 * q
        fr *= 1 - .22 * np.clip((YY - .52) / .4, 0, 1)[..., None]
        pega(fr, im, W / 2 + 60 * (sale(q / .5) - 1), H * .84, z, min(1, q / .03) * min(1, (d - q) / .05))
    elif e == 'cuento':
        k = x.get('k') or min(9, int(1560 / (n * 6.6)))
        im = letrero(x['txt'], k, x.get('col', (.97, .93, .86)), 1)
        z = 1 + .03 * q / d
        a = min(1, q / .16) * min(1, (d - q) / .16)
        # Se abre desde el centro, como un telón.
        ab = sale(q / .35)
        m = im.shape[1]
        v = im.copy()
        c = int(m / 2 * (1 - ab))
        if c:
            v[:, :c] = 0
            v[:, m - c:] = 0
        pega(fr, v, W / 2, H / 2 + (dy if dy else 0), z, a)


# ---------- Capas dibujadas ----------
FICHAS = None


def capa_fichas(fr, c, t):
    global FICHAS
    if FICHAS is None:
        fs = sorted(os.path.basename(p)[:-4] for p in glob.glob(f'{RAIZ}/pz/ficha-*.png'))
        r = np.random.default_rng(5)
        orden = r.permutation(len(fs))
        FICHAS = [(fs[i], j) for j, i in enumerate(orden)]
    q = t - c['t0']
    fr *= 1 - .62 * suave(q / .25)
    gx, gy = 150, 176
    # Doce columnas por cinco filas, con el hueco del número en medio: caben las 53 justas.
    sit = [(x + .5, y) for y in range(-2, 3) for x in range(-6, 6) if y or not -4 < x < 3]
    sit = sorted((p for p in sit if p != (5.5, 0)), key=lambda p: math.hypot(p[0] * .8, p[1]))
    for n, j in FICHAS:
        if j >= len(sit):
            continue
        x, y = sit[j]
        r = q - .55 * j / len(FICHAS)
        if r <= 0:
            continue
        e = sale(r / .22)
        z = 2.4 * (2.2 - 1.2 * e)
        px, py = W / 2 + x * gx * (1.5 - .5 * e), H / 2 + y * gy * (1.5 - .5 * e)
        pega(fr, pieza(n), px, py + 7 * math.sin(t * 3 + j), z, min(1, r / .06), tinte=(1, 1, 1, max(0, 1 - r / .16)))


def capa_legendarias(fr, c, t):
    q = t - c['t0']
    n = min(13, int(q / (B / 4)) if q < 1.4 else 13)
    en = q - n * (B / 4)
    fr[:] = np.array([.055, .035, .085], np.float32)
    cx, cy = W / 2, H / 2 - 110
    # Rayos que giran por detrás.
    ang = np.arctan2(YY * H - cy, XX * W - cx)
    dist = np.hypot(XX * W - cx, YY * H - cy) / 900
    r = np.clip(np.sin(ang * 9 + t * 1.6) * 6, 0, 1) * np.clip(1 - dist, 0, 1) ** 1.4
    fr += r[..., None] * AMBAR * .33
    halo(fr, cx, cy, 620, AMBAR, .75)
    f = int(t * 14) % 12
    im = pieza(f'ley-{n:02d}-{f:02d}')
    z = 17 * (1 + .35 * max(0, 1 - en / .07) ** 2)
    pega(fr, np.dstack([np.zeros_like(im[..., :3]), im[..., 3]]), cx + 16, cy + 22, z, .55)
    pega(fr, im, cx, cy, z, 1, tinte=(1, 1, 1, .5 * max(0, 1 - en / .045)))
    for k in range(14):
        if k > n:
            continue
        pega(fr, pieza(f'ley-{k:02d}-00'), W / 2 + (k - 6.5) * 118, 150, 2.6, .9 if k == n else .45)


LIGA_COL = [(.75, .42, .28), (.55, .6, .72), (.85, .88, .95), (1, .7, .15), (.35, .85, 1), (.35, .85, .7), (.95, .4, .85)]


def capa_ligas(fr, c, t):
    q = t - c['t0']
    pasos = [0, .4, .7, .9, 1.05, 1.15, 1.225]
    n = sum(q >= p for p in pasos) - 1
    en = q - pasos[n]
    col = np.array(LIGA_COL[n], np.float32)
    fr[:] = np.array([.05, .035, .08], np.float32) + col * .05
    cx, cy = W / 2, H / 2 - 40
    ang = np.arctan2(YY * H - cy, XX * W - cx)
    dist = np.hypot(XX * W - cx, YY * H - cy) / 1000
    fr += (np.clip(np.sin(ang * 12 - t * 2) * 5, 0, 1) * np.clip(1 - dist, 0, 1) ** 1.5)[..., None] * col * (.15 + .05 * n)
    halo(fr, cx, cy, 500 + 60 * n, col, .5 + .12 * n)
    for r in range(3):
        rr = (en * 1500 + r * 90)
        if en < .4:
            anillo(fr, cx, cy, 200 + rr, 14, col, .7 * (1 - en / .4))
    paso = 1 + min(2, int(en / .05)) if n == 6 else 1 + min(2, int(3 * en / max(.05, (pasos[n + 1] - pasos[n]))))
    im = pieza(f'liga-{n}-{paso}')
    z = (20 + 2.0 * n) * (1 + .4 * max(0, 1 - en / .08) ** 2) * (1 + (.12 * suave(en / .4) if n == 6 else 0))
    pega(fr, im, cx, cy, z, 1, tinte=(1, 1, 1, .5 * max(0, 1 - en / .05)))


def anillo(fr, cx, cy, r, g, col, f):
    d = np.abs(np.hypot(XX * W - cx, YY * H - cy) - r)
    fr += (np.clip(1 - d / g, 0, 1) * f)[..., None] * np.array(col, np.float32)


def capa_negro(fr, c, t):
    fr[:] = np.array([.02, .012, .03], np.float32)
    # Las antorchas que se acercan.
    q = t - c['t0']
    r = np.random.default_rng(4)
    for i in range(13):
        x = W * (.06 + .88 * i / 12) + r.uniform(-40, 40)
        y = H * .74 + r.uniform(-26, 26)
        a = suave((q - .03 * i) / .1)
        f = .8 + .2 * math.sin(t * 23 + i * 2)
        halo(fr, x, y, 70 + 150 * q * f, (1, .45, .1), .8 * a * f)
        halo(fr, x, y, 22 + 26 * q, (1, .9, .5), 1.0 * a)


def capa_paloma(fr, c, t):
    q = t - c['t0']
    im = pieza('paloma')
    # Cruza de un lado a otro con una carta en el pico.
    k = q / (c['t1'] - c['t0'])
    x = lerp(-150, W + 200, k ** .9)
    y = H * .40 - 130 * math.sin(k * math.pi) + 24 * math.sin(t * 9)
    cu = 4 + [0, 1, 2, 1][int(t * 11) % 4]
    p = im[:, cu * 16:(cu + 1) * 16]
    pega(fr, p, x, y, 11)
    carta(fr, x + 78, y + 24 + 6 * math.sin(t * 9), 7)


def carta(fr, x, y, k):
    C = np.zeros((9, 13, 4), np.float32)
    C[...] = (.2, .1, .1, 1)
    C[1:-1, 1:-1] = (.97, .93, .82, 1)
    for i in range(6):
        if i < 5:
            C[1 + i, 1 + i] = C[1 + i, 11 - i] = (.72, .6, .45, 1)
    C[4:6, 5:8] = (.8, .15, .2, 1)
    pega(fr, C, x, y, k)


def capa_versus(fr, c, t):
    q = t - c['t0']
    # Los dos bandos, del duelo de verdad, cada uno a su lado de la diagonal.
    f = lista('fx/' + c.get('de', 'duelo'))
    im = lee(f[min(len(f) - 1, 3)])
    e = sale(q / .3)
    iz = encuadra(im, .425 + .01 * q, .735, 3.1)
    de = encuadra(im, .575 - .01 * q, .735, 3.1)
    iz = iz * np.array([.75, .9, 1.25], np.float32)
    de = de * np.array([1.3, .8, .75], np.float32)
    lim = W / 2 + (H / 2 - YY * H) * .28
    m = (XX * W < lim)[..., None]
    dx = int((1 - e) * W * .7)
    out = np.where(m, np.roll(iz, -dx, 1), np.roll(de, dx, 1))
    out *= .35 + .65 * e
    d = np.abs(XX * W - lim)
    out += (np.clip(1 - d / 26, 0, 1) ** .6 * e)[..., None] * np.array([1, .95, .8], np.float32) * 1.3
    out += (np.clip(1 - d / 220, 0, 1) ** 2 * e * .5)[..., None] * AMBAR
    fr[:] = out
    if q > .4:
        r = q - .4
        z = 1 + 2.2 * max(0, 1 - r / .1) ** 2 + .05 * r
        tem = 16 * max(0, 1 - r / .3) ** 2
        halo(fr, W / 2, H / 2, 600, AMBAR, .7)
        pega(fr, letrero('VS', 34, (1, .8, .25), 2), W / 2 + tem * math.sin(r * 200), H / 2 - 30, z, min(1, r / .04))


def capa_logo(fr, c, t):
    q = t - c['t0']
    f = lista('crece/24')[0]
    fondo = encuadra(lee(f), .36, .52, 1.25 + .03 * q)
    fondo = cv2.GaussianBlur(cv2.resize(fondo, (W // 4, H // 4), interpolation=cv2.INTER_AREA), (0, 0), 5)
    fondo = cv2.resize(fondo, (W, H)) * np.array([.42, .3, .5], np.float32) * .75
    fr[:] = fondo * suave(q / .5) + np.array([.03, .015, .04], np.float32)
    cx, cy = W / 2, H / 2 - 175
    ang = np.arctan2(YY * H - cy, XX * W - cx)
    dist = np.hypot(XX * W - cx, YY * H - cy) / 1200
    fr += (np.clip(np.sin(ang * 10 + t * .5) * 4, 0, 1) * np.clip(1 - dist, 0, 1) ** 1.6)[..., None] * AMBAR * .28
    halo(fr, cx, cy, 700, AMBAR, .55 + .5 * max(0, 1 - q / .6))
    if q < 1:
        anillo(fr, cx, H / 2, 100 + 1700 * q, 60, AMBAR, .9 * (1 - q))
    esc = pieza('liga-3-3').copy()
    pega(fr, esc[:-6], cx, cy, 15 * (1 + 1.2 * max(0, 1 - q / .12) ** 2 + .01 * q))
    z = 1 + 1.4 * max(0, 1 - q / .12) ** 2 + .012 * q
    tem = 18 * max(0, 1 - q / .35) ** 2
    L = letrero("ADVENTURER'S GUILD", 14, (1, .74, .2), 2)
    # Un brillo que cruza las letras.
    b = (q - 1.0) / .7
    if 0 < b < 1:
        L = L.copy()
        xx = np.arange(L.shape[1])[None, :] + np.arange(L.shape[0])[:, None] * .6
        g = np.clip(1 - np.abs(xx - b * L.shape[1] * 1.15) / 70, 0, 1)[..., None]
        L[..., :3] = np.clip(L[..., :3] + g * .8 * (L[..., :3].max(2, keepdims=True) > .3), 0, 1)
    pega(fr, L, W / 2 + tem * math.sin(q * 210), H / 2 + 130, z, min(1, q / .04))
    if q > 1.6:
        a = suave((q - 1.6) / .4)
        pega(fr, letrero('THE TAVERN IS OPEN', 5, (.93, .87, .78), 1), W / 2, H / 2 + 265, 1, a)
    # La paloma llega, se posa en la A y trae un reto.
    if q > 2.4:
        r = q - 2.4
        px, py = 432, H / 2 + 28
        k = sale(r / .8, 2)
        x, y = lerp(-140, px, k), lerp(240, py, k) - 60 * math.sin(k * math.pi)
        im = pieza('paloma')
        cu = 4 + [0, 1, 2, 1][int(t * 11) % 4] if r < .8 else (3 if .8 < r < .95 else 1 if 1.5 < r < 1.7 else 0)
        pega(fr, im[:, cu * 16:(cu + 1) * 16], x, y, 8)
        if r < .95:
            carta(fr, x + 56, y + 18, 5)
        if r > 1.0:
            e = r - 1.0
            s = 1 + .5 * max(0, 1 - e / .1) ** 2
            bocadillo(fr, 'YOU HAVE BEEN\nCHALLENGED!', 640, H / 2 - 210, s, px + 40)
    fin = (DUR - .5 - t) / .5
    if t > DUR - .5:
        fr *= max(0, min(1, fin))


def bocadillo(fr, txt, cx, cy, s, pico):
    f = ImageFont.truetype(f'{RAIZ}/fuentes/silk400.ttf', 8)
    ls = txt.split('\n')
    w = int(max(f.getlength(x) for x in ls)) + 12
    h = 9 * len(ls) + 8
    im = Image.new('RGBA', (w, h + 5), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.fontmode = '1'
    d.rectangle((1, 0, w - 2, h), fill=(38, 22, 30, 255))
    d.rectangle((0, 1, w - 1, h - 1), fill=(38, 22, 30, 255))
    d.rectangle((1, 1, w - 2, h - 1), fill=(247, 237, 212, 255))
    for i in range(4):
        d.line((8 + i, h + i, 14 - i, h + i), fill=(247, 237, 212, 255))
    for i, x in enumerate(ls):
        d.text(((w - f.getlength(x)) // 2, 3 + 9 * i), x, font=f, fill=(120, 24, 34, 255))
    a = np.asarray(im).astype(np.float32) / 255
    pega(fr, a, cx, cy, 5 * s)


CALIDAD = [(.8, .75, .7), (.75, .7, .65), (.8, .8, .8), (.45, .9, .35), (.3, .65, 1), (.7, .4, 1), (1, .72, .2)]


def rayos(fr, cx, cy, t, col, f, n=11):
    ang = np.arctan2(YY * H - cy, XX * W - cx)
    dist = np.hypot(XX * W - cx, YY * H - cy) / 1150
    fr += (np.clip(np.sin(ang * n + t * 1.4) * 5, 0, 1) * np.clip(1 - dist, 0, 1) ** 1.4)[..., None] * np.array(col, np.float32) * f


def retrato(fr, n, cx, base, z, cerrados=False, luz=1.0, blanco=0.0):
    """La cara del protagonista, sin su fondo y con el busto apoyado en `base`."""
    im = pieza(f'cara-0-{n}' + ('c' if cerrados else '')).copy()
    im[..., :3] *= luz
    pega(fr, im, cx, base - im.shape[0] * z / 2 + 2, z, 1, tinte=(1, 1, 1, blanco))


def capa_cara(fr, c, t):
    # Después de la caída: a oscuras, vendado; abre los ojos con el golpe.
    q = t - c['t0']
    fr[:] = np.array([.02, .012, .025], np.float32)
    ab = q >= 1.6
    luz = .55 * suave(q / 1.2) + (.45 * suave((q - 1.6) / .12) if ab else 0)
    halo(fr, W / 2, H / 2 - 60, 620, (1, .35, .15), .25 * luz + (.25 if ab else 0))
    retrato(fr, 0, W / 2, H - 100, 15.5 * (1 + .035 * q), not ab, luz)


def capa_cara2(fr, c, t):
    # La misma cara, el mismo encuadre: otra persona.
    q = t - c['t0']
    fr[:] = np.array([.02, .012, .025], np.float32)
    ab = q >= .8
    luz = .5 * suave(q / .5) + (.5 * suave((q - .8) / .1) if ab else 0)
    halo(fr, W / 2, H / 2 - 60, 700, AMBAR, .3 * luz + (.35 if ab else 0))
    if ab:
        rayos(fr, W / 2, H / 2 - 60, t, AMBAR, .25)
    retrato(fr, 6, W / 2, H - 100, 15.5 * (1 + .05 * q), not ab, luz)


def capa_evolucion(fr, c, t):
    q = t - c['t0']
    n = min(4, int(q / B + 1e-6))
    en = q - n * B
    col = CALIDAD[n + 1]
    fr[:] = np.array([.05, .035, .08], np.float32) + np.array(col, np.float32) * .04
    rayos(fr, W / 2, H / 2, t, col, .14 + .05 * n)
    halo(fr, W / 2, H / 2, 560 + 40 * n, col, .35 + .1 * n)
    for k in range(3):
        if en < .35:
            anillo(fr, W / 2, H / 2, 240 + 1500 * en + 80 * k, 12, col, .6 * (1 - en / .35))
    retrato(fr, n + 1, W / 2, H - 50, (15 + .7 * n) * (1 + .22 * max(0, 1 - en / .08) ** 2 + .05 * en), False, 1, .6 * max(0, 1 - en / .07))


def capa_leyenda(fr, c, t):
    q = t - c['t0']
    fr[:] = np.array([.07, .045, .06], np.float32)
    rayos(fr, W / 2, H / 2 - 20, t, AMBAR, .5, 13)
    halo(fr, W / 2, H / 2, 860, AMBAR, .8 + .5 * max(0, 1 - q / .4))
    anillo(fr, W / 2, H / 2, 200 + 1900 * q, 50, AMBAR, .9 * max(0, 1 - q / .7))
    r = np.random.default_rng(9)
    for k in range(60):
        x, v, y0 = r.uniform(0, W), r.uniform(120, 420), r.uniform(0, H)
        y = (y0 - v * q) % H
        fr[int(y):int(y) + 6, int(x):int(x) + 6] += np.array([1, .7, .25], np.float32) * r.uniform(.4, 1)
    retrato(fr, 6, W / 2, H - 50, 20 * (1 + .5 * max(0, 1 - q / .1) ** 2 + .05 * q), False, 1.05, .7 * max(0, 1 - q / .08))


CAPAS = dict(cara=capa_cara, cara2=capa_cara2, evolucion=capa_evolucion, leyenda=capa_leyenda, fichas=capa_fichas, legendarias=capa_legendarias, ligas=capa_ligas, negro=capa_negro, paloma=capa_paloma,
             versus=capa_versus, logo=capa_logo)


# ---------- Una toma ----------
def camara(c, t):
    if 'cam' in c:
        ks = c['cam']
        for p, q in zip(ks, ks[1:]):
            if p[0] <= t < q[0]:
                k = suave((t - p[0]) / (q[0] - p[0]))
                return [lerp(p[i], q[i], k) for i in (1, 2, 3)]
        return ks[-1][1:]
    k = (t - c['t0']) / (c['t1'] - c['t0'])
    return [lerp(c['a'][i], c['b'][i], suave(k) if c['t1'] - c['t0'] > 1.5 else k) for i in range(3)]


def toma(c, t, sac):
    if c['kind'] == 'pelea':
        fs = lista(f'fx/{c["id"]}')
        img = lee(fs[min(len(fs) - 1, max(0, int(round((t - c['t0']) * FPS))))])
    else:
        fs = lista(c['src'])
        i = c['f0'] + int((t - c['t0']) * c['fps'] * c['speed'])
        img = lee(fs[i % len(fs)] if c.get('foto') else fs[min(len(fs) - 1, i)])
    cx, cy, z = camara(c, t)
    # Cada corte entra de un tirón corto.
    s = c.get('salto', .10)
    z *= 1 + s * math.exp(-(t - c['t0']) / .05)
    return encuadra(img, cx, cy, z, sac[0], sac[1], sac[2])


def gradua(a, c, t):
    if c.get('sombra'):
        # Los que vuelven: solo la silueta y un relámpago.
        q = t - c['t0']
        r = .5 + 1.0 * max(0, 1 - q / .2) ** 1.3
        g = a.mean(2, keepdims=True)
        a = (g * .75 + a * .25) * r * np.array([.8, .85, 1.15], np.float32)
    if 'luces' in c:
        # Las velas que se apagan: va quedando solo la lumbre.
        for p, q in zip(c['luces'], c['luces'][1:]):
            if p[0] <= t < q[0]:
                k = lerp(p[1], q[1], (t - p[0]) / (q[0] - p[0])) * (1 - .10 * (p[1] < 1) * (math.sin(t * 41) > .3))
                a = a * (k * np.array([1, .8 + .2 * k, .62 + .38 * k], np.float32))
                break
        else:
            a = a * 0
    g = c.get('grade') or {}
    if 'exp' in g:
        a = a * g['exp']
    if 'desat' in g:
        a = lerp(a, a.mean(2, keepdims=True), g['desat'])
    return a


# ---------- Golpes ----------
GOLPES = sorted([(c['hit'][0], c['hit'][1], c['hit'][2]) for c in CLIPS if 'hit' in c]
                + [g for c in CLIPS for g in c.get('golpes', [])]
                + [(x['t0'], x.get('col', BLANCO), .5) for x in T if x['estilo'] == 'golpe']
                + E.SUELTOS, key=lambda x: x[0])
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
XX, YY = xx / W, yy / H
VIN = np.clip(1.06 - .62 * (((XX - .5) / .72) ** 2 + ((YY - .5) / .78) ** 2), .22, 1)[..., None]
rg = np.random.default_rng(3)
GRANO = [cv2.resize((rg.standard_normal((H // 2, W // 2)) * .012).astype(np.float32), (W, H), interpolation=cv2.INTER_NEAREST)[..., None]
         for _ in range(6)]


def onda(fr, cx, cy, r, f):
    """Una onda de choque: empuja la imagen alrededor de un anillo."""
    dx, dy = xx - cx, yy - cy
    d = np.sqrt(dx * dx + dy * dy) + 1e-3
    k = np.exp(-((d - r) / 70) ** 2) * f
    return cv2.remap(fr, xx - dx / d * k, yy - dy / d * k, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def rafaga(fr, f):
    """Desenfoque hacia fuera, para los golpes grandes."""
    s = cv2.resize(fr, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
    out = s.copy()
    for i in range(1, 6):
        z = 1 + f * i / 5
        M = np.array([[z, 0, W / 4 * (1 - z)], [0, z, H / 4 * (1 - z)]], np.float32)
        out += cv2.warpAffine(s, M, (W // 2, H // 2), borderMode=cv2.BORDER_REPLICATE)
    return cv2.resize(out / 6, (W, H))


def resplandor(fr, f=.55):
    s = cv2.resize(fr, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
    b = np.clip(s - .62, 0, 1)
    return fr + cv2.resize(cv2.GaussianBlur(b, (0, 0), 4) * .6 + cv2.GaussianBlur(b, (0, 0), 16) * .9, (W, H)) * f * 1.6


def aviso(fr, t, a, cam):
    """El aro del aviso, como el del juego: se cierra hasta que suelta el golpe."""
    t0, t1, cx, cy = a
    if not t0 <= t < t1:
        return
    k = (t - t0) / (t1 - t0)
    x, y = (.5 + (cx - cam[0]) * cam[2]) * W, (.5 + (cy - cam[1]) * cam[2]) * H
    r = lerp(430, 150, k)
    pul = .5 + .5 * math.sin(k * k * 60)
    ang = (np.arctan2(xx - x, -(yy - y)) + 2 * math.pi) % (2 * math.pi)
    # En casillas de 6 px, para que sea del mismo dibujo que el juego.
    d = np.hypot((xx // 6) * 6 - x, (yy // 6) * 6 - y)
    aro = (np.abs(d - r) < 9).astype(np.float32)
    lleno = (ang < 2 * math.pi * k).astype(np.float32)
    a_ = min(1, (t - t0) / .2)
    c = np.array([.25, .7, 1], np.float32)
    m = (aro * (.25 + .75 * lleno) * a_)[..., None]
    fr[:] = fr * (1 - m) + (c * (1 - .5 * pul) + .5 * pul) * m
    fr += (np.clip(1 - np.abs(d - r) / 60, 0, 1) ** 2 * .35 * a_ * (.5 + .5 * pul))[..., None] * c


def cuadro(n):
    t = n / FPS + 1e-6
    for a, b in NEGRO:
        if a <= t < b:
            return np.zeros((H, W, 3), np.uint8)
    act = [(g, t - g[0]) for g in GOLPES if 0 <= t - g[0] < .5]
    r = np.random.default_rng(n // 2)
    tem = max([g[2] * max(0, 1 - q / .32) ** 2 for g, q in act], default=0)
    sac = (r.uniform(-1, 1) * 30 * tem, r.uniform(-1, 1) * 24 * tem, r.uniform(-1, 1) * .008 * tem)
    fr = np.zeros((H, W, 3), np.float32)
    for c in CLIPS:
        if not c['t0'] <= t < c['t1']:
            continue
        if c['kind'] == 'capa':
            CAPAS[c['id']](fr, c, t)
            continue
        im = gradua(toma(c, t, sac), c, t)
        if 'dentro' in c:
            im *= suave((t - c['t0']) / c['dentro'])
        if 'fuera' in c:
            im *= suave((c['t1'] - t) / c['fuera'])
        fr = im
        if 'aviso' in c:
            q = suave((t - c['aviso'][0]) / 2.6) if t < c['aviso'][1] else 0
            fr = lerp(fr, fr.mean(2, keepdims=True), .55 * q) * (1 - .25 * q)
            aviso(fr, t, c['aviso'], camara(c, t))
    raf = max([g[2] * .13 * max(0, 1 - q / .16) for g, q in act if g[2] >= .7], default=0)
    if raf > .01:
        fr = rafaga(fr, raf)
    for g, q in act:
        if g[2] >= 1:
            fr = onda(fr, W / 2, H * .58, 120 + 2600 * q, 46 * g[2] * (1 - q / .5))
    ca = max([g[2] * max(0, 1 - q / .22) for g, q in act], default=0)
    if ca > .05:
        d = int(12 * min(1.6, ca))
        for canal, m in ((0, d), (2, -d)):
            fr[..., canal] = np.pad(fr[..., canal], ((0, 0), (d, d)), 'edge')[:, d - m:d - m + W]
    fr = resplandor(fr)
    # Algo más de contraste y las sombras hacia el azul.
    fr = np.clip((fr - .5) * 1.10 + .5, 0, 1.5) + np.array([-.004, 0, .012], np.float32)
    fr *= VIN
    for x in T:
        if x['t0'] <= t < x['t1']:
            texto(fr, x, t)
    for g, q in act:
        f = max(0, 1 - q / .13) ** 1.6 * min(1, .62 * g[2])
        if f > 0:
            c = np.array(g[1], np.float32) * .55 + .45
            fr = fr * (1 - f) + c * f
    fr += GRANO[n % 6]
    bh = 0
    for p, q in zip(BANDAS, BANDAS[1:]):
        if p[0] <= t < q[0]:
            bh = int(lerp(p[1], q[1], suave((t - p[0]) / (q[0] - p[0]))))
    if bh:
        fr[:bh] = 0
        fr[H - bh:] = 0
    return (np.clip(fr, 0, 1) * 255 + .5).astype(np.uint8)


def trozo(out, n0, n1):
    ff = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                           '-c:v', 'libx264', '-preset', 'fast', '-crf', '14', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
    for n in range(n0, n1):
        ff.stdin.write(cuadro(n).tobytes())
    ff.stdin.close()
    ff.wait()


if __name__ == '__main__':
    out = sys.argv[2]
    n0 = round(float(sys.argv[3]) * FPS) if len(sys.argv) > 3 else 0
    n1 = round(float(sys.argv[4]) * FPS) if len(sys.argv) > 4 else round(DUR * FPS)
    if out.endswith('.mp4'):
        trozo(out, n0, n1)
    else:
        os.makedirs(out, exist_ok=True)
        paso = round(float(sys.argv[5]) * FPS) if len(sys.argv) > 5 else 6
        for n in range(n0, n1, paso):
            Image.fromarray(cuadro(n)).save(f'{out}/{n:05d}.jpg', quality=88)
