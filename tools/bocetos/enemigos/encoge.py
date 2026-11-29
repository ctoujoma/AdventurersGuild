"""Encoger un calco promediando (como el ahogado y el esqueleto, a dos tercios): la rejilla se encoge
con filtro de caja, con la transparencia premultiplicada, y cada píxel vuelve al color más cercano de
su paleta. Conserva las formas mejor que elegir píxeles sueltos."""
import numpy as np
from PIL import Image


def encoge(g, pal, f):
    P = np.array([[int(c[j:j + 2], 16) for j in (1, 3, 5)] for c in pal], float)
    H, W = len(g), len(g[0])
    a = np.zeros((H, W, 4), float)
    for y, r in enumerate(g):
        for x, c in enumerate(r):
            if c: a[y, x] = [int(c[j:j + 2], 16) for j in (1, 3, 5)] + [255]
    a[..., :3] *= a[..., 3:4] / 255
    w, h = max(1, round(W * f)), max(1, round(H * f))
    r = np.array(Image.fromarray(a.astype(np.uint8), 'RGBA').resize((w, h), Image.BOX)).astype(float)
    out = [[None] * w for _ in range(h)]
    for y in range(h):
        for x in range(w):
            al = r[y, x, 3]
            if al < 128: continue
            out[y][x] = pal[int(np.argmin(((P - r[y, x, :3] * 255 / al) ** 2).sum(1)))]
    return out


def pie(g):
    xs = [x for r in g[-3:] for x, c in enumerate(r) if c]
    return round(sum(xs) / len(xs))


def alinea(fr):
    """Todos los fotogramas con los pies en la misma columna."""
    an = [pie(g) for g in fr]
    m = max(an)
    return [[[None] * (m - p) + r for r in g] for g, p in zip(fr, an)]


def igual_alto(fr):
    """Rellena por arriba para que todos midan lo mismo (los pies abajo)."""
    H = max(len(g) for g in fr)
    return [[[None] * len(g[0]) for _ in range(H - len(g))] + g for g in fr]
