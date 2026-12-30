"""Motor del montaje: lee planos, mueve capas, y pone lente, brillo, golpes y rótulos. Todo a 1920×1080 y 60 fps."""

import subprocess, json, os, sys, numpy as np, cv2

sys.path[:0] = [os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
from rutas import OBRA, carpeta

cv2.setNumThreads(1)
W, H = 1920, 1080
cl = lambda x, a=0.0, b=1.0: a if x < a else b if x > b else x
mix = lambda a, b, k: a + (b - a) * k
E = {
    'lin': lambda k: k,
    'io': lambda k: k * k * (3 - 2 * k),
    'out': lambda k: 1 - (1 - k) ** 3,
    'out5': lambda k: 1 - (1 - k) ** 5,
    'in': lambda k: k**3,
    'in2': lambda k: k * k,
    'io3': lambda k: 4 * k**3 if k < 0.5 else 1 - (-2 * k + 2) ** 3 / 2,
}


def ruta(f, claves):
    """[(fotograma, [valores], suavizado)] → valores en f."""
    if f <= claves[0][0]:
        return np.array(claves[0][1], float)
    for a, b in zip(claves, claves[1:]):
        if f <= b[0]:
            k = E[b[2] if len(b) > 2 else 'io']((f - a[0]) / (b[0] - a[0]))
            return np.array(a[1], float) * (1 - k) + np.array(b[1], float) * k
    return np.array(claves[-1][1], float)


def temblor(f, f0, amp, dura=16, sem=0):
    """Empujón de cámara en f0: un muelle que sale de golpe y vuelve en una oscilación y media (rápido y repetido sería un parpadeo)."""
    k = f - f0
    if k < 0 or k >= 26:
        return 0.0, 0.0, 0.0
    a = 2.399 * (sem + 1) + 0.7
    q = amp * np.exp(-k / 4.2) * np.cos(k * 0.40)
    p = amp * np.exp(-k / 5.0) * np.sin(k * 0.34)
    return (
        np.cos(a) * q - np.sin(a) * p * 0.35,
        np.sin(a) * q * 0.8 + np.cos(a) * p * 0.35,
        np.sin(a + 1.0) * q * 0.05,
    )


# ───────────── lectura
class Video:
    """Lectura hacia delante de un ffv1 (fotograma a fotograma)."""

    def __init__(s, ruta, w, h, ini=0):
        s.w, s.h, s.i = w, h, ini - 1
        s.ult = None
        s.p = subprocess.Popen(
            [
                'ffmpeg',
                '-v',
                'error',
                '-ss',
                f'{max(0, ini - 0.4) / 60:.5f}',
                '-i',
                ruta,
                '-f',
                'rawvideo',
                '-pix_fmt',
                'bgra',
                '-',
            ],
            stdout=subprocess.PIPE,
            bufsize=w * h * 4,
        )

    def get(s, i):
        while s.i < i:
            b = s.p.stdout.read(s.w * s.h * 4)
            if len(b) < s.w * s.h * 4:
                s.i = 10**9
                break
            s.ult = b
            s.i += 1
        return np.frombuffer(s.ult, np.uint8).reshape(s.h, s.w, 4)

    def cierra(s):
        try:
            s.p.kill()
            s.p.stdout.close()
            s.p.wait()
        except Exception:
            pass


_pel = {}


def planchas(id):
    if id not in _pel:
        if len(_pel) > 3:
            _pel.pop(next(iter(_pel)))
        r = subprocess.run(
            [
                'ffmpeg',
                '-v',
                'error',
                '-i',
                f'{OBRA}cap/pelea/{id}.mkv',
                '-f',
                'rawvideo',
                '-pix_fmt',
                'bgra',
                '-',
            ],
            stdout=subprocess.PIPE,
        ).stdout
        _pel[id] = np.frombuffer(r, np.uint8).reshape(-1, 6, 270, 480, 4)
    return _pel[id]


# ───────────── peleas: seis planchas a distinta distancia
PROF = [0.22, 0.42, 0.72, 1.0, 1.0, 1.45]


def capa(src, cx, cy, z, roll, dx, dy):
    """Una plancha pequeña, ampliada a píxel nítido, con cámara de subpíxel → BGRA premultiplicado 1080p."""
    w2, h2 = W / z * 0.56 + 3, H / z * 0.56 + 3
    if roll:
        g = abs(np.sin(np.radians(roll)))
        w2, h2 = w2 + h2 * g, h2 + w2 * g
    x0, x1, y0, y1 = (
        int(max(0, np.floor(cx - w2))),
        int(min(480, np.ceil(cx + w2))),
        int(max(0, np.floor(cy - h2))),
        int(min(270, np.ceil(cy + h2))),
    )
    c = src[y0:y1, x0:x1]
    k = max(2, int(round(z)))
    if c.shape[0] < 2 or c.shape[1] < 2:
        return None
    c = cv2.resize(c, None, fx=k, fy=k, interpolation=cv2.INTER_NEAREST)
    a, s = np.radians(roll), z / k
    ca, sa = np.cos(a) * s, np.sin(a) * s
    ox, oy = (cx - x0) * k - 0.5, (cy - y0) * k - 0.5
    M = np.array(
        [[ca, -sa, W / 2 + dx - ca * ox + sa * oy], [sa, ca, H / 2 + dy - sa * ox - ca * oy]]
    )
    return cv2.warpAffine(
        c,
        M,
        (W, H),
        flags=cv2.INTER_LINEAR,
        borderMode=cv2.BORDER_CONSTANT,
        borderValue=(0, 0, 0, 0),
    )


def pelea(
    id,
    i,
    cam,
    z0=9.0,
    c0=(240, 178),
    fondo=1.0,
    desenfoca=5,
    silueta=None,
    dt=(0, 0),
    solo=None,
    baja=(0, 0, 0),
):
    """Compone el fotograma i. cam = (cx, cy, zoom, giro). silueta = (color de fondo, color de figura) para los fotogramas de impacto."""
    P = planchas(id)
    i = int(cl(i, 0, len(P) - 1))
    cx, cy, z, roll = cam
    out = None
    if silueta is not None:
        fo, fi = silueta
        out = np.empty((H, W, 3), np.uint8)
        out[:] = fo
        g = capa(P[i][4], cx, cy, z, roll, *dt)
        a = g[..., 3:].astype(np.uint16)
        lum = g[..., :3].max(axis=2, keepdims=True)
        out = ((np.array(fi, np.uint16) * a + out * (255 - a)) // 255).astype(np.uint8)
        # (lo que brilla —armas, hechizos— queda del color del fondo dentro de la figura)
        br = (
            (cv2.threshold(lum, 205, 255, cv2.THRESH_BINARY)[1])[..., None]
            if lum.ndim == 2
            else (lum > 205).astype(np.uint8) * 255
        )
        br = br.reshape(H, W, 1).astype(np.uint16)
        return ((np.array(fo, np.uint16) * br + out * (255 - br)) // 255).astype(np.uint8)
    for k in range(6):
        d = PROF[k]
        zk = (
            max(4.05, z0 + (z - z0) * d)
            if z >= z0
            else max(4.05, z * (1 + (1 - d) * 0.25 * (1 - z / z0)))
        )
        px, py = c0[0] + (cx - c0[0]) * d, c0[1] + (cy - c0[1]) * d - (
            baja[k] if k < 3 else 0
        )  # (baja: cámara a ras de suelo, el horizonte más abajo)
        if k == 0:
            px, py = cl(px, 960 / zk, 480 - 960 / zk), cl(py, 540 / zk, 270 - 540 / zk)
        g = capa(P[i][k], px, py, zk, roll * (0.6 + 0.4 * d), dt[0] * d, dt[1] * d)
        if g is None:
            continue
        if k == 0:
            out = g[..., :3].copy()
        else:
            a = g[..., 3]
            if k == 5 and desenfoca:
                g = cv2.blur(g, (7, 7))
                a = g[..., 3]
            if not a.any():
                continue
            inv = cv2.cvtColor(255 - a, cv2.COLOR_GRAY2BGR)
            out = cv2.add(cv2.multiply(out, inv, scale=1 / 255), g[..., :3])
        if k == 2:
            if desenfoca:
                m = cv2.resize(out, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
                m = cv2.GaussianBlur(m, (0, 0), desenfoca / 2)
                out = cv2.resize(m, (W, H), interpolation=cv2.INTER_LINEAR)
            if fondo != 1:
                out = cv2.convertScaleAbs(out, alpha=fondo)
        if k == 3 and fondo != 1:
            out = cv2.convertScaleAbs(out, alpha=0.5 + 0.5 * fondo)
    return out


# ───────────── lente
_yy, _xx = np.mgrid[0:H, 0:W].astype(np.float32)
_r2 = ((_xx - W / 2) / (W / 2)) ** 2 * 0.85 + ((_yy - H / 2) / (H / 2)) ** 2 * 0.75
_vin = {}


def vineta(img, k):
    if k <= 0:
        return img
    q = round(k, 2)
    if q not in _vin:
        _vin[q] = cv2.cvtColor(
            np.clip(255 * (1 - q * np.clip(_r2 - 0.12, 0, None) ** 1.25), 0, 255).astype(np.uint8),
            cv2.COLOR_GRAY2BGR,
        )
    return cv2.multiply(img, _vin[q], scale=1 / 255)


def foco(img, cerca, d0, rango=0.05, maxr=9):
    """Profundidad de campo: nítido a la distancia d0 (en «cercanía» 0–1), borroso lo demás."""
    c = cv2.resize(cerca, (W // 4, H // 4), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    m = np.clip((np.abs(c - d0) - rango) / (rango * 3), 0, 1)
    m = cv2.GaussianBlur(m, (0, 0), 2)
    b = cv2.resize(img, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
    b1 = cv2.blur(cv2.blur(b, (maxr | 1, maxr | 1)), (max(3, maxr // 2) | 1,) * 2)
    b1 = cv2.resize(b1, (W, H), interpolation=cv2.INTER_LINEAR)
    a = cv2.cvtColor(
        (cv2.resize(m, (W, H), interpolation=cv2.INTER_LINEAR) * 255).astype(np.uint8),
        cv2.COLOR_GRAY2BGR,
    )
    return cv2.add(cv2.multiply(img, 255 - a, scale=1 / 255), cv2.multiply(b1, a, scale=1 / 255))


def domina(img, k=0.8, base=78):
    """Baja la luz solo donde hay demasiada (como quien tapa un foco): la gente con antorchas no se quema."""
    s = (
        cv2.resize(img, (W // 8, H // 8), interpolation=cv2.INTER_AREA)
        .max(axis=2)
        .astype(np.float32)
    )
    b = cv2.GaussianBlur(s, (0, 0), 7)
    g = 1.0 / (1.0 + k * np.clip((b - base) / 100.0, 0, 1.6))
    g = cv2.resize(g, (W, H), interpolation=cv2.INTER_LINEAR)
    return cv2.multiply(img, cv2.merge([g, g, g]), dtype=cv2.CV_8U)


_memo = [None, None]


def brillo(img, fuerza=0.55, umbral=150, tinte=None, memo=None):
    """Lo muy claro se derrama. Con memo=(plano, fotograma) el resplandor se apaga despacio: lo que titila no parpadea."""
    if fuerza <= 0:
        return img
    s = cv2.resize(img, (W // 4, H // 4), interpolation=cv2.INTER_AREA).astype(np.float32)
    lum = s.max(axis=2)
    s *= (np.clip((lum - umbral) / (255 - umbral), 0, 1) ** 1.3)[..., None]
    a = cv2.GaussianBlur(s, (0, 0), 3)
    t = cv2.resize(s, (W // 16, H // 16), interpolation=cv2.INTER_AREA)
    b = cv2.GaussianBlur(t, (0, 0), 2.6)
    c = cv2.GaussianBlur(t, (0, 0), 8)
    g = a * 0.55 + cv2.resize(b * 0.75 + c * 0.9, (W // 4, H // 4), interpolation=cv2.INTER_LINEAR)
    if memo is not None:
        if _memo[0] == (memo[0], memo[1] - 1):
            g = np.maximum(g, _memo[1] * 0.92)
        _memo[0], _memo[1] = memo, g
    if tinte is not None:
        g *= np.array(tinte, np.float32)
    g = cv2.resize(
        np.clip(g * fuerza, 0, 255).astype(np.uint8), (W, H), interpolation=cv2.INTER_LINEAR
    )
    return cv2.add(img, g)


def barrido(img, vx, vy, tope=200):
    """Desenfoque de movimiento de (vx, vy) píxeles."""
    L = float(np.hypot(vx, vy))
    if L < 5:
        return img
    if L > tope:
        vx, vy, L = vx * tope / L, vy * tope / L, tope
    e = 2 if L < 24 else 4
    s = cv2.resize(img, (W // e, H // e), interpolation=cv2.INTER_AREA)
    n = max(3, int(L / e) | 1)
    K = np.zeros((n, n), np.float32)
    c = n // 2
    a = np.arctan2(vy, vx)
    cv2.line(
        K,
        (int(round(c - np.cos(a) * c)), int(round(c - np.sin(a) * c))),
        (int(round(c + np.cos(a) * c)), int(round(c + np.sin(a) * c))),
        1.0,
        1,
    )
    K /= K.sum()
    return cv2.resize(
        cv2.filter2D(s, -1, K, borderType=cv2.BORDER_REFLECT_101),
        (W, H),
        interpolation=cv2.INTER_LINEAR,
    )


def radial(img, k, n=6, cx=0.5, cy=0.5):
    """Golpe de zum borroso hacia el centro."""
    if k <= 0.002:
        return img
    s = cv2.resize(img, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
    ac = np.zeros(s.shape, np.float32)
    for i in range(n):
        q = 1 + k * i / (n - 1)
        M = np.array([[q, 0, W / 2 * cx * (1 - q)], [0, q, H / 2 * cy * (1 - q)]])
        ac += cv2.warpAffine(
            s, M, (W // 2, H // 2), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101
        )
    b = cv2.resize((ac / n).astype(np.uint8), (W, H), interpolation=cv2.INTER_LINEAR)
    a = float(cl(k * 9))
    return cv2.addWeighted(img, 1 - a, b, a, 0)


def aberra(img, k):
    """Los colores se separan hacia los bordes."""
    if k < 0.0004:
        return img
    b, g, r = cv2.split(img)
    f = lambda c, q: cv2.warpAffine(
        c,
        np.array([[q, 0, W / 2 * (1 - q)], [0, q, H / 2 * (1 - q)]]),
        (W, H),
        flags=cv2.INTER_LINEAR,
        borderMode=cv2.BORDER_REPLICATE,
    )
    return cv2.merge([f(b, 1 - k), g, f(r, 1 + k)])


def encuadra(img, z=1.0, dx=0.0, dy=0.0, roll=0.0):
    """Zum, desplazamiento y giro sobre el fotograma ya hecho."""
    if abs(z - 1) < 1e-4 and abs(dx) < 0.05 and abs(dy) < 0.05 and abs(roll) < 0.01:
        return img
    a = np.radians(roll)
    ca, sa = np.cos(a) * z, np.sin(a) * z
    M = np.array(
        [
            [ca, -sa, W / 2 + dx - ca * W / 2 + sa * H / 2],
            [sa, ca, H / 2 + dy - sa * W / 2 - ca * H / 2],
        ]
    )
    return cv2.warpAffine(
        img,
        M,
        (W, H),
        flags=cv2.INTER_LINEAR if z < 1.02 else cv2.INTER_CUBIC,
        borderMode=cv2.BORDER_REFLECT_101,
    )


_lut = {}


def color(img, gam=1.0, con=0.0, sat=1.0, fr=0.0, luz=1.0, negro=0):
    """Etalonaje: gamma, contraste, saturación, sombras frías y luces cálidas (fr), y luz."""
    q = (round(gam, 3), round(con, 3), round(sat, 3), round(fr, 3), round(luz, 3), negro)
    if q not in _lut:
        x = np.arange(256) / 255.0
        y = x * luz
        y = np.where(y > 0.78, 0.78 + 0.22 * np.tanh((y - 0.78) / 0.24), y)
        y = np.clip(y, 0, 1) ** (1 / gam)
        s = y * y * (3 - 2 * y)
        y = y + (s - y) * con
        L = np.empty((256, 1, 3), np.uint8)
        for c, k in enumerate((1, 0, -1)):  # B, G, R
            t = y + fr * k * (0.5 - y) * 2 * y * (1 - y) * 2
            L[:, 0, c] = np.clip((t * (1 - negro / 255) + negro / 255) * 255, 0, 255).astype(
                np.uint8
            )
        g = np.array([0.114, 0.587, 0.299])
        _lut[q] = (L, (np.eye(3) * sat + (1 - sat) * np.tile(g, (3, 1))).astype(np.float32))
    L, M = _lut[q]
    if sat != 1:
        img = cv2.transform(img, M)
    return cv2.LUT(img, L)


def fogonazo(img, k, c=(225, 240, 255)):
    """Luz sobre todo el cuadro (0–1)."""
    if k <= 0.004:
        return img
    k = min(1, k)
    return cv2.add(
        cv2.convertScaleAbs(img, alpha=1 + 1.15 * k),
        np.full_like(img, [int(v * k * 0.40) for v in c]),
    )


_gr = None


def grano(img, f, k=3):
    global _gr
    if _gr is None:
        r = np.random.default_rng(5)
        _gr = []
        for _ in range(5):
            n = cv2.GaussianBlur(
                r.standard_normal((H + 64, W + 64)).astype(np.float32), (0, 0), 0.8
            )
            n /= n.std()
            _gr.append(n)
    n = _gr[f % 5]
    oy, ox = (f * 37) % 64, (f * 53) % 64
    n = n[oy : oy + H, ox : ox + W] * k
    p = np.clip(n, 0, 255).astype(np.uint8)
    q = np.clip(-n, 0, 255).astype(np.uint8)
    return cv2.subtract(
        cv2.add(img, cv2.cvtColor(p, cv2.COLOR_GRAY2BGR)), cv2.cvtColor(q, cv2.COLOR_GRAY2BGR)
    )


def franjas(img, k):
    """Franjas de cine (k: 0 abiertas, 1 cerradas a 2,39:1)."""
    n = int(round(138 * cl(k)))
    if n > 0:
        img = img.copy() if not img.flags.writeable else img
        img[:n] = 0
        img[H - n :] = 0
    return img


def pega(img, png, x, y, a=1.0, z=1.0):
    """Pega un BGRA (no premultiplicado) centrado en (x, y)."""
    if a <= 0.003:
        return img
    h, w = png.shape[:2]
    M = np.array([[z, 0, x - w * z / 2], [0, z, y - h * z / 2]], float)
    x0, y0, x1, y1 = (
        int(max(0, np.floor(x - w * z / 2) - 1)),
        int(max(0, np.floor(y - h * z / 2) - 1)),
        int(min(W, np.ceil(x + w * z / 2) + 1)),
        int(min(H, np.ceil(y + h * z / 2) + 1)),
    )
    if x1 <= x0 or y1 <= y0:
        return img
    M[0, 2] -= x0
    M[1, 2] -= y0
    pr = png.astype(np.float32)
    pr[..., :3] *= pr[..., 3:] / 255
    if z < 0.7:
        pr = cv2.resize(pr, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
        M[:, :2] *= 2
    g = cv2.warpAffine(pr, M, (x1 - x0, y1 - y0), flags=cv2.INTER_LINEAR)
    al = g[..., 3:] / 255 * a
    o = img[y0:y1, x0:x1].astype(np.float32)
    img[y0:y1, x0:x1] = np.clip(o * (1 - al) + g[..., :3] * a, 0, 255).astype(np.uint8)
    return img


# ───────────── partículas propias, delante de la cámara
class Aire:
    """Nieve, pavesas o polvo que pasan cerca de la lente."""

    def __init__(s, n, tipo, sem=1, vel=(0, 0), tam=(2, 14), color=(255, 255, 255), a=0.5):
        r = np.random.default_rng(sem)
        s.p = r.random((n, 2))
        s.d = r.random(n)
        s.f = r.random((n, 2)) * 6.28
        s.t = tam
        s.c = np.array(color, np.float32)
        s.a = a
        s.v = np.array(vel, float)
        s.tipo = tipo

    def pinta(s, img, f, dx=0, dy=0, k=1.0):
        e = 4
        g = np.zeros((H // e, W // e), np.float32)
        for (x, y), d, (p, q) in zip(s.p, s.d, s.f):
            z = 0.35 + d * 1.5
            X = (
                ((x + (s.v[0] * f * z + dx * z) / W + 0.012 * np.sin(f * 0.05 + p)) % 1.12 - 0.06)
                * W
                / e
            )
            Y = (
                ((y + (s.v[1] * f * z + dy * z) / H + 0.01 * np.cos(f * 0.04 + q)) % 1.12 - 0.06)
                * H
                / e
            )
            r = (s.t[0] + (s.t[1] - s.t[0]) * d**3) / e
            al = (
                s.a
                * (1 - 0.6 * d**2)
                * (0.6 + 0.4 * np.sin(f * 0.21 + p * 3) if s.tipo == 'pavesa' else 1)
            )
            cv2.circle(
                g, (int(X * 16), int(Y * 16)), int(max(0.5, r) * 16), float(al), -1, cv2.LINE_AA, 4
            )
        g = cv2.GaussianBlur(g, (0, 0), 1.1)
        o = cv2.resize(g, (W, H), interpolation=cv2.INTER_LINEAR)[..., None] * s.c * k
        if s.tipo == 'pavesa':
            h = (
                cv2.resize(cv2.GaussianBlur(g, (0, 0), 5), (W, H), interpolation=cv2.INTER_LINEAR)[
                    ..., None
                ]
                * s.c
                * k
                * 1.2
            )
            o = o + h
        return cv2.add(img, np.clip(o, 0, 255).astype(np.uint8))
