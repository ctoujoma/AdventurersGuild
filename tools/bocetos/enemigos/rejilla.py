"""Calco a su tamaño de una hoja de pixel art ampliado (como la Reina de la Cripta y la dragona de la
Corona Blanca): un píxel por cada `P` px de la hoja, la fase de la rejilla buscada en cada cuadro
y cada píxel, la mediana del centro de su celda (se lleva el ruido de la hoja). Luego, una paleta
común por k-medias y cada cuadro recortado, con lo más bajo en el suelo."""
import numpy as np
from PIL import Image
from scipy import ndimage as nd


def cargar(path, fondo=None):
    """La hoja (RGB) y lo que es figura: lo opaco; con `fondo` (predicado sobre R, G, B), además
    lo que no es fondo."""
    src = np.array(Image.open(path).convert('RGBA')).astype(float)
    im = src[..., :3]
    fg = src[..., 3] > 128
    if fondo is not None: fg &= ~fondo(im[..., 0], im[..., 1], im[..., 2])
    return im, fg


def fase(g, P):
    gx = np.abs(np.diff(g, axis=1)).sum(0)
    gy = np.abs(np.diff(g, axis=0)).sum(1)
    def mejor(s):
        return max(np.arange(0, P, 0.1), key=lambda o: s[np.round(np.arange(o, len(s) - 1, P)).astype(int)].mean())
    return mejor(gx), mejor(gy)


def calca(im, fg, cajas, suelos, P, dilata=3, de=None):
    """Cada caja (x0, y0, x1, y1) a una rejilla de colores (tuplas) o None, anclada en su suelo.
    Solo las manchas de la hoja cuyo centro cae en la caja; `de` (mapa de dueños por píxel, o None)
    manda sobre eso."""
    lab, _ = nd.label(nd.binary_dilation(fg, iterations=dilata))
    out = []
    for k, ((x0, y0, x1, y1), suelo) in enumerate(zip(cajas, suelos)):
        x0, y0, x1 = max(0, x0 - 4), max(0, y0 - 4), x1 + 4
        y1 = suelo
        sub = lab[y0:y1, x0:x1]
        m = fg[y0:y1, x0:x1].copy()
        if de is not None:
            m &= de[y0:y1, x0:x1] == k
        else:
            for i in np.unique(sub):
                if i == 0: continue
                ys, xs = np.nonzero(lab == i)
                if not (x0 <= xs.mean() <= x1 and y0 <= ys.mean() <= y1): m &= sub != i
        ox, _ = fase(im[y0:y1, x0:x1].sum(2), P)
        nh = int((y1 - y0) // P)
        nw = int((x1 - x0 - ox) // P)
        g = [[None] * nw for _ in range(nh)]
        for j in range(nh):
            cy = (y1 - y0) - (nh - j - 0.5) * P
            for i in range(nw):
                cx = ox + (i + 0.5) * P
                a0, a1 = int(round(cy - P * 0.3)), int(round(cy + P * 0.3)) + 1
                b0, b1 = int(round(cx - P * 0.3)), int(round(cx + P * 0.3)) + 1
                if a0 < 0 or b1 > m.shape[1]: continue
                cel = m[a0:a1, b0:b1]
                if cel.mean() < 0.5: continue
                g[j][i] = tuple(np.median(im[y0 + a0:y0 + a1, x0 + b0:x0 + b1][cel], 0))
        out.append(g)
    return out


def paleta(cuadros, K, semilla=1):
    """Todos los cuadros a una paleta común de `K` colores (k-medias), en hex, recortados (lo vacío
    por arriba, por los lados y por abajo: lo más bajo queda en el suelo)."""
    pts = np.array([c for g in cuadros for r in g for c in r if c])
    rng = np.random.default_rng(semilla)
    cen = pts[rng.choice(len(pts), K, replace=False)]
    for _ in range(30):
        a = ((pts[:, None] - cen[None]) ** 2).sum(2).argmin(1)
        for k in range(K):
            if (a == k).any(): cen[k] = pts[a == k].mean(0)
    hexes = ['#%02x%02x%02x' % tuple(int(round(v)) for v in c) for c in cen]
    out = []
    for g in cuadros:
        rows = [[None if c is None else hexes[int(((cen - np.array(c)) ** 2).sum(1).argmin())] for c in r] for r in g]
        while rows and not any(rows[0]): rows.pop(0)
        while rows and not any(rows[-1]): rows.pop()
        x0 = min(x for r in rows for x, c in enumerate(r) if c)
        x1 = max(x for r in rows for x, c in enumerate(r) if c) + 1
        out.append([r[x0:x1] for r in rows])
    return out


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def pie(g, vale=lambda c: True):
    """El centro de las tres filas de abajo con algo (solo lo que `vale`)."""
    filas = [r for r in g if any(c and vale(c) for c in r)][-3:]
    xs = [x for r in filas for x, c in enumerate(r) if c and vale(c)]
    return round(sum(xs) / len(xs))


def alinea(fr, an):
    """Cada cuadro con su ancla (columna) en la misma columna."""
    m = max(an)
    return [[[None] * (m - a) + r for r in g] for g, a in zip(fr, an)]
