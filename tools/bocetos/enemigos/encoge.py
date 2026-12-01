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


def directo(src, boxes, S, n, keep=(), ojo=None, borde=False, hasta=None, solo=False, tinte=None, delante=False, veta=None, zona=None):
    """Reducción directa desde la hoja (RGBA con transparencia) a un píxel por cada `S` de la
    hoja, promediando con la transparencia premultiplicada. La rejilla se ancla en los pies de
    cada fotograma (el borde izquierdo de las filas de abajo y la fila más baja), así todos los
    fotogramas caen en la misma fase y lo que no se mueve sale igual (usuario, 29 de noviembre: el
    contrabandista «tiene distinto ancho» de un fotograma a otro). Paleta de `n` colores por
    k-medias de toda la hoja, más `keep` (hex) fijos; cada píxel, al más cercano.
    ojo: (predicado sobre los canales R, G, B como matrices, hex): un píxel de ese color en el centro del ojo de la hoja (hasta el
    fotograma `hasta`, ya tendido no). borde: el contorno, del color más oscuro (al promediar se
    pierde la línea fina de la hoja), salvo lo muy claro (estelas, brillos, agua) y el metal (filos).
    tinte: (predicado sobre los canales R, G, B de la hoja como matrices, hex, fracción): el píxel
    cuya celda de la hoja tiene al menos esa fracción de lo que cumple el predicado va a ese color
    (la cola rosa de la rata, que al promediar con su contorno sale parda).
    delante: el ojo es la mancha de su color más adelantada (la más a la derecha; la oreja queda
    detrás). zona: (x0, x1, y0, y1) en fracciones de la figura: el ojo solo se busca ahí (la oreja de
    la rata queda fuera). veta: predicado sobre hex: colores de la paleta que no puede usar el resto (los rojos
    del ojo: si no, salen manchas que bailan).
    solo: cada caja, solo con su figura (la pieza más grande y lo suelto que no toca el borde): fuera
    lo que asoma del vecino cuando los fotogramas de la hoja se encabalgan (las colas de las ratas)."""
    from calco3 import kmedias, hexc
    a = np.array(src.convert('RGBA')).astype(float)
    op = a[..., 3] > 200
    px = []
    for x0, y0, x1, y1 in boxes:
        m = op[y0:y1, x0:x1]
        px.append(a[y0:y1, x0:x1, :3][m])
    px = np.vstack(px)
    sel = px[np.random.default_rng(1).choice(len(px), min(len(px), 20000), replace=False)]
    pal = [hexc(c) for c in kmedias(sel, n)] + list(keep)
    P = np.array([[int(c[j:j + 2], 16) for j in (1, 3, 5)] for c in pal], float)
    pre = a.copy(); pre[..., :3] *= pre[..., 3:4] / 255
    img = Image.fromarray(pre.astype(np.uint8), 'RGBA')
    if tinte:
        tm = ((a[..., 3] > 200) & tinte[0](a[..., 0], a[..., 1], a[..., 2])).astype(float) * 255
        timg = Image.fromarray(tm.astype(np.uint8), 'L')
    okp = [i for i, c in enumerate(pal) if not (veta and veta(c))]
    Pok = P[okp]
    out = []
    lum = lambda c: sum(int(c[j:j + 2], 16) * w for j, w in ((1, .3), (3, .59), (5, .11)))
    dark = min(pal, key=lum)

    def claro(c):  # lo que no se oscurece al hacer el contorno: lo muy claro y el metal (gris)
        v = [int(c[j:j + 2], 16) for j in (1, 3, 5)]
        return lum(c) >= 140 or (max(v) - min(v) < 28 and lum(c) > 85)
    for n_, (x0, y0, x1, y1) in enumerate(boxes):
        m = a[y0:y1, x0:x1, 3] > 128
        ys = np.nonzero(m.any(1))[0]; bot = y0 + ys[-1] + 1
        low = m[max(0, ys[-1] - int(3 * S)):ys[-1] + 1]
        left = x0 + np.nonzero(low.any(0))[0][0]
        fx0 = left - S * np.ceil((left - x0) / S); fy1 = bot
        w = int(np.ceil((x1 - fx0) / S)); h = int(np.ceil((fy1 - y0) / S))
        fy0 = fy1 - h * S
        if solo:
            from scipy import ndimage
            M = int(np.ceil(S)) + 2
            X0, Y0 = int(np.floor(fx0)) - M, int(np.floor(fy0)) - M
            X1, Y1 = int(np.ceil(fx0 + w * S)) + M, max(fy1 + M, y1 + 1)
            crop = np.zeros((Y1 - Y0, X1 - X0, 4))
            sy0, sx0 = max(0, Y0), max(0, X0); sy1, sx1 = min(a.shape[0], Y1), min(a.shape[1], X1)
            crop[sy0 - Y0:sy1 - Y0, sx0 - X0:sx1 - X0] = pre[sy0:sy1, sx0:sx1]
            # fuera de la caja, nada; dentro, la pieza grande y lo suelto que no toca el borde
            inb = np.zeros(crop.shape[:2], bool)
            inb[y0 - Y0:y1 - Y0, x0 - X0:x1 - X0] = True
            crop[~inb] = 0
            lab, nl = ndimage.label(ndimage.binary_dilation(crop[..., 3] > 40, iterations=2))
            if nl > 1:
                sz = ndimage.sum(crop[..., 3] > 40, lab, range(1, nl + 1))
                big = int(np.argmax(sz)) + 1
                edge = set(np.unique(np.concatenate([lab[y0 - Y0, :], lab[y1 - Y0 - 1, :],
                                                     lab[:, x0 - X0], lab[:, x1 - X0 - 1]])))
                for i in range(1, nl + 1):
                    if i != big and i in edge: crop[lab == i] = 0
            src_i = Image.fromarray(crop.astype(np.uint8), 'RGBA')
            bx = (fx0 - X0, fy0 - Y0, fx0 - X0 + w * S, fy1 - Y0)
        else:
            src_i, bx = img, (fx0, fy0, fx0 + w * S, fy1)
        r = np.array(src_i.resize((w, h), Image.BOX, box=bx)).astype(float)
        if tinte:
            if solo:
                tc = np.zeros(crop.shape[:2]); tc[sy0 - Y0:sy1 - Y0, sx0 - X0:sx1 - X0] = tm[sy0:sy1, sx0:sx1]
                tc[crop[..., 3] == 0] = 0
                tf = np.array(Image.fromarray(tc.astype(np.uint8), 'L').resize((w, h), Image.BOX, box=bx)).astype(float)
            else:
                tf = np.array(timg.resize((w, h), Image.BOX, box=bx)).astype(float)
        g = [[None] * w for _ in range(h)]
        for y in range(h):
            for x in range(w):
                al = r[y, x, 3]
                if al < 128: continue
                c = r[y, x, :3] * 255 / al
                if tinte and tf[y, x] >= tinte[2] * al:
                    g[y][x] = tinte[1]
                else:
                    g[y][x] = pal[okp[int(np.argmin(((Pok - c) ** 2).sum(1)))]]
        if borde:
            g0 = [r_[:] for r_ in g]
            for y in range(h):
                for x in range(w):
                    if not g0[y][x] or claro(g0[y][x]): continue
                    op = {(dy, dx) for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0))
                          if 0 <= y + dy < h and 0 <= x + dx < w and g0[y + dy][x + dx]}
                    # las líneas de un píxel (una cola, un filo) no son borde: se quedan con su color
                    linea = op <= {(0, 1), (0, -1)} or op <= {(1, 0), (-1, 0)}
                    if len(op) < 4 and not linea:
                        g[y][x] = dark
        if ojo and (hasta is None or n_ < hasta):
            sub = a[y0:y1, x0:x1]
            es, col = ojo
            hit = (sub[..., 3] > 200) & es(sub[..., 0], sub[..., 1], sub[..., 2])
            if zona:
                fy, fx = np.nonzero(sub[..., 3] > 128)
                X0f, X1f = fx.min(), fx.max(); Y0f, Y1f = fy.min(), fy.max()
                zz = np.zeros_like(hit)
                zz[int(Y0f + zona[2] * (Y1f - Y0f)):int(Y0f + zona[3] * (Y1f - Y0f)) + 1,
                   int(X0f + zona[0] * (X1f - X0f)):int(X0f + zona[1] * (X1f - X0f)) + 1] = True
                hit &= zz
            # el ojo es la mancha más grande de ese color (no los píxeles sueltos de la oreja)
            from scipy import ndimage
            lab, nl = ndimage.label(ndimage.binary_dilation(hit, iterations=1))
            if nl > 1:
                sz = ndimage.sum(hit, lab, range(1, nl + 1))
                if delante:  # la más a la derecha de las que tienen algo de tamaño
                    cand = [i + 1 for i in range(nl) if sz[i] >= max(3, sz.max() * 0.2)]
                    cand = cand or [int(np.argmax(sz)) + 1]
                    xs_c = {i: np.nonzero(lab == i)[1].mean() for i in cand}
                    hit &= lab == max(cand, key=lambda i: xs_c[i])
                else:
                    hit &= lab == int(np.argmax(sz)) + 1
            if hit.sum() < 4: hit[:] = False  # sin ojo de verdad (cerrado): nada
            ys_, xs_ = np.nonzero(hit)
            if len(xs_):
                X = int((x0 + xs_.mean() - fx0) / S); Y = int((y0 + ys_.mean() - fy0) / S)
                if 0 <= Y < h and 0 <= X < w and g[Y][X]: g[Y][X] = col
        # fuera filas y columnas vacías
        while g and not any(g[0]): g.pop(0)
        cols = [x for x in range(w) if any(r_[x] for r_ in g)]
        g = [r_[cols[0]:cols[-1] + 1] for r_ in g]
        out.append(g)
    return out
