"""Monta el tráiler de juego (107 s): gameplay.py <desde> <hasta> <salida.mkv> [--esc 0.5] [--borrador]\nPara ver fotogramas sueltos (OBRA/look): gameplay.py 0 0 - --fotos 0,120,300"""

import sys, argparse, json, os, subprocess, time
from motor import *
from gameplay_planos import EDL, NOTAS, FIN

ap = argparse.ArgumentParser()
ap.add_argument('desde', type=int)
ap.add_argument('hasta', type=int)
ap.add_argument('salida')
ap.add_argument('--fotos')
ap.add_argument('--esc', type=float, default=1.0)
ap.add_argument('--borrador', action='store_true')
A = ap.parse_args() if __name__ == '__main__' else None
ROT = OBRA + 'rotulos/'
_png = {}


def rot(n):
    if n not in _png:
        _png[n] = cv2.imread(ROT + n + '.png', cv2.IMREAD_UNCHANGED)
    return _png[n]


# (lo que cada definitivo va adelantado o atrasado respecto a su borrador: [desde, hasta, desfase])
# (los dos los sacan de las tomas revisar/desfase.py y revisar/repara.py)
OFS = json.load(open(OBRA + 'cap/ofs.json')) if os.path.exists(OBRA + 'cap/ofs.json') else {}
REP = (
    {k: set(v) for k, v in json.load(open(OBRA + 'cap/repara.json')).items()}
    if os.path.exists(OBRA + 'cap/repara.json')
    else {}
)


# ───────────── lectura de planos: la toma definitiva si existe; si no, el borrador
class Clip:
    """Un vídeo con su ficha; se pide por fotograma del borrador."""

    def __init__(s, id):
        s.id = id
        b = f'{OBRA}cap/ui/{id}.json'
        s.d0 = json.load(open(b)).get('desde') or 0 if os.path.exists(b) else 0
        s.fin = None
        g = f'{OBRA}cap/ui2x/{id}'
        if os.path.exists(g + '.json') and not (A and A.borrador):
            s.fin = json.load(open(g + '.json'))
            s.ruta = g + '.mkv'
        else:
            s.ruta = f'{OBRA}cap/ui/{id}.mkv'
        q = (
            subprocess.run(
                [
                    'ffprobe',
                    '-v',
                    'error',
                    '-select_streams',
                    'v',
                    '-show_entries',
                    'stream=width,height',
                    '-of',
                    'csv=p=0',
                    s.ruta,
                ],
                capture_output=True,
                text=True,
            )
            .stdout.strip()
            .split(',')
        )
        s.ok = len(q) >= 2 and q[0].isdigit()
        s.w, s.h = (int(q[0]), int(q[1])) if s.ok else (0, 0)
        s.v = None
        s.i0 = 0

    def indice(s, k):
        if not s.fin:
            return k
        f, n, cerca = (
            k + s.d0 + next((o for x, y, o in OFS.get(s.id, []) if x <= k < y), 0),
            0,
            None,
        )
        for a, b in s.fin['rangos']:
            if a <= f < b:
                return n + f - a
            if a - 5 <= f < a:
                cerca = n
            if b <= f < b + 5:
                cerca = n + b - a - 1
            n += b - a
        return cerca

    def get(s, k):
        i = s.indice(k)
        if i is None or not s.ok:
            return None
        if s.fin:
            while i in REP.get(s.id, ()):
                i -= 1  # (rebotes del temblor y apagones: se queda el de antes)
        if i == getattr(s, 'ult', -1):
            return s.img
        if s.v is None or s.v.i > i or i - s.v.i > 90:
            if s.v:
                s.v.cierra()
            s.v = Video(s.ruta, s.w, s.h, i)
        try:
            g = s.v.get(i)
        except TypeError:
            return None
        s.ult, s.img = i, g[..., :3]
        return s.img

    def cierra(s):
        if s.v:
            s.v.cierra()
            s.v = None


_c = {}


def clip(id, turno):
    if id not in _c:
        _c[id] = [Clip(id), turno]
    _c[id][1] = turno
    for q in [q for q in _c if _c[q][1] < turno - 1 and _c[q][0].v]:
        _c[q][0].cierra()
    return _c[id][0]


def encaja(g, cx, cy, z, dx=0, dy=0, roll=0):
    """Un trozo de la pantalla del juego (centro en px de la interfaz, zoom sobre el total) a 1080p."""
    h, w = g.shape[:2]
    e = w / 1280
    s = 1.5 * z / e
    if (
        abs(z - 1) < 1e-4
        and abs(cx - 640) < 0.01
        and abs(cy - 360) < 0.01
        and not (dx or dy or roll)
    ):
        return cv2.resize(g, (W, H), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC)
    if s < 0.6:
        g = cv2.resize(g, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
        e /= 2
        s *= 2
    a = np.radians(roll)
    ca, sa = np.cos(a) * s, np.sin(a) * s
    ox, oy = cx * e - 0.5, cy * e - 0.5
    M = np.array(
        [[ca, -sa, W / 2 + dx - ca * ox + sa * oy], [sa, ca, H / 2 + dy - sa * ox - ca * oy]]
    )
    return cv2.warpAffine(
        g,
        M,
        (W, H),
        flags=cv2.INTER_LINEAR if s < 1.02 else cv2.INTER_CUBIC,
        borderMode=cv2.BORDER_REPLICATE,
    )


def dentro(cx, cy, z):
    """El encuadre no se sale de la pantalla."""
    w, h = 640 / z, 360 / z
    return cl(cx, w, 1280 - w) if w < 640 else 640, cl(cy, h, 720 - h) if h < 360 else 360


_t = {}


def toma(n, i, ini):
    """Plano de la taberna sin interfaz: cap/gameplay/<n>, o la previa pequeña."""
    c = f'{OBRA}cap/gameplay/{n}.mkv'
    w, h = W, H
    if not os.path.exists(c.replace('.mkv', '.json')) or (A and A.borrador):
        c = f'{OBRA}cap/gameplay/previa/{n}.mkv'
        w, h = 480, 270
        i, ini = i // 4, ini // 4
        if not os.path.exists(c):
            return None
    if (n, ini) not in _t:
        for q in list(_t):
            _t.pop(q).cierra()
        _t[n, ini] = Video(c, w, h, i)
    g = _t[n, ini].get(i)[..., :3]
    return g.copy() if w == W else cv2.resize(g, (W, H), interpolation=cv2.INTER_NEAREST)


# ───────────── las notas del cuaderno
SITIO = {
    'b0': (26, 1080 - 334 - 30, -1.2),
    'bi': (110, 1080 - 334 - 34, -1.2),
    'bd': (1920 - 863 - 110, 1080 - 334 - 34, 1.0),
    'ai': (110, 64, 1.0),
    'ad': (1920 - 863 - 90, 64, -1.0),
    'ce': (528, 373, -0.8),
}
CPS = 2  # fotogramas por letra


def nota(img, f):
    for id, a, b, si, *q in NOTAS:
        if not a <= f < b:
            continue
        cps = q[0] if q else CPS
        n = len([q for q in os.listdir(f'{ROT}notas/{id}') if q.endswith('.png')]) - 1
        k = f - a
        g = rot(f'notas/{id}/{int(cl((k - 12) / cps, 0, n)):02d}')
        x, y, r = SITIO[si]
        u = E['out5'](cl(k / 13))
        v = E['in'](cl((k - (b - a - 12)) / 12))
        s = -1 if si[0] == 'a' else 1
        dy = s * (1 - u) * 460 + s * v * 460
        r = r + (1 - u) * 7 * s - v * 5 * s + 0.25 * np.sin(k * 0.05)
        h, w = g.shape[:2]
        al = g[..., 3:].astype(np.float32) / 255
        p = np.dstack([g[..., :3].astype(np.float32) * al, al * 255])
        cx, cy = x + w / 2, y + h / 2 + dy
        t = np.radians(r)
        c, q = np.cos(t), np.sin(t)
        M = np.array([[c, -q, cx - c * w / 2 + q * h / 2], [q, c, cy - q * w / 2 - c * h / 2]])
        y0, y1 = int(cl(cy - h * 0.62, 0, H)), int(cl(cy + h * 0.62, 0, H))
        x0, x1 = int(cl(cx - w * 0.56, 0, W)), int(cl(cx + w * 0.56, 0, W))
        if y1 - y0 < 4:
            continue
        M[0, 2] -= x0
        M[1, 2] -= y0
        o = cv2.warpAffine(p, M, (x1 - x0, y1 - y0), flags=cv2.INTER_LINEAR)
        al = o[..., 3:] / 255
        so = (
            cv2.GaussianBlur(
                cv2.warpAffine(p[..., 3], M + [[0, 0, 10], [0, 0, 16]], (x1 - x0, y1 - y0)),
                (0, 0),
                14,
            )[..., None]
            / 255
            * 0.55
        )
        z = img[y0:y1, x0:x1].astype(np.float32)
        img[y0:y1, x0:x1] = np.clip(z * (1 - so) * (1 - al) + o[..., :3], 0, 255).astype(np.uint8)
    return img


# ───────────── el foco sobre una frase de la carta
def lee(img, k, frases, cam):
    """Oscurece todo menos la frase que toca: frases = [(desde, hasta, [(x0, y0, x1, y1) en px de la interfaz…])]."""
    m = np.zeros((H // 4, W // 4), np.float32)
    s = 0.0
    cx, cy, z = cam
    e = 1.5 * z / 4
    for a, b, R0 in frases:
        q = min(cl((k - a) / 14), cl((b - k) / 14))
        q = q * q * (3 - 2 * q)
        if q <= 0:
            continue
        s = min(1.0, s + q)
        t = np.zeros_like(m)
        for x0, y0, x1, y1 in R0:
            cv2.rectangle(
                t,
                (int((x0 - cx) * e + W / 8), int((y0 - cy) * e + H / 8)),
                (int((x1 - cx) * e + W / 8), int((y1 - cy) * e + H / 8)),
                1.0,
                -1,
            )
        m = np.maximum(m, t * q)
    if s <= 0:
        return img
    m = cv2.GaussianBlur(m, (0, 0), 3.2)
    m = 1 - 0.72 * s * (1 - np.clip(m * 1.25, 0, 1))
    m = cv2.resize(m, (W, H), interpolation=cv2.INTER_LINEAR)
    return cv2.multiply(img, cv2.merge([m, m, m]), dtype=cv2.CV_8U)


# ───────────── el rótulo
_yy0, _xx0 = np.mgrid[0:H, 0:W].astype(np.float32)
PAVESAS = Aire(70, 'pavesa', 9, vel=(1.1, -3.4), tam=(2.5, 9), color=(40, 130, 255), a=0.9)
_fondo = [None]


def titulo(k, f, n):
    if _fondo[0] is None:
        g = toma('crece', 236, 236)
        g = np.zeros((H, W, 3), np.uint8) if g is None else g
        b = cv2.resize(
            cv2.GaussianBlur(
                cv2.resize(g, (W // 4, H // 4), interpolation=cv2.INTER_AREA), (0, 0), 3.2
            ),
            (W, H),
            interpolation=cv2.INTER_LINEAR,
        )
        _fondo[0] = color(b, 0.9, 0.2, 0.9, 0.12, 0.62)
    img = encuadra(_fondo[0], 1.10 + k * 0.0006, 0, 40)
    h = np.exp(-(((_xx0 - W / 2) / 900) ** 2 + ((_yy0 - 560) / 330) ** 2)) * (
        0.34 + 0.9 * np.exp(-k / 9)
    )
    img = np.clip(
        img.astype(np.float32) * (1 - 0.35 * h[..., None])
        + h[..., None] * np.array([18, 74, 150], np.float32),
        0,
        255,
    ).astype(np.uint8)
    img = PAVESAS.pinta(img, f)

    def cae(t0, z0=3.4, d=9):
        q = k - t0
        if q < -d:
            return 0, 1
        if q < 0:
            u = 1 + q / d
            return u**0.6, mix(z0, 0.95, E['in2'](u))
        return 1, 1 - 0.05 * np.exp(-q / 3.0) * np.cos(q * 0.9)

    y0 = 338
    a, z = cae(0)
    dz = 1 + max(0, k) * 0.00022
    al = lambda y: 540 + (y - 540) * dz
    cre, zc = cae(15, 2.6, 8)
    pla, zp = cae(30, 2.2, 7)
    the, zt = cae(15, 1.6, 8)
    img = pega(img, rot('escudo'), W / 2, al(y0 - 20), cre, zc * dz * 0.98)
    img = pega(img, rot('the-en'), W / 2, al(y0 + 152), the, zt * dz)
    img = pega(img, rot('big-en'), W / 2, al(y0 + 300), a, z * dz)
    img = pega(img, rot('plac-en'), W / 2, al(y0 + 470), pla, zp * dz)
    img = brillo(img, 0.40 + 0.9 * np.exp(-k / 7), 165)
    dx, dy, ro = temblor(k, 0, 26, 24)
    d2 = temblor(k, 15, 9, 12, 1)
    d3 = temblor(k, 30, 9, 12, 2)
    img = encuadra(img, 1.012 + 0.05 * np.exp(-k / 5), dx + d2[0] + d3[0], dy + d2[1] + d3[1], ro)
    img = aberra(img, 0.012 * np.exp(-k / 6))
    img = fogonazo(img, 0.85 * np.exp(-k / 3.6), (190, 228, 255))
    img = vineta(img, 0.5)
    return cv2.convertScaleAbs(img, alpha=cl((n - k) / 16)) if n - k < 16 else img


def plano(f):
    i = next(i for i, q in enumerate(EDL) if q['a'] <= f < q['b'])
    x = EDL[i]
    k = f - x['a']
    n = x['b'] - x['a']
    if x['tipo'] == 'n':
        return np.zeros((H, W, 3), np.uint8)
    if x['tipo'] == 'titulo':
        return titulo(k, f, n)
    dx = dy = ro = 0.0
    for j, (t0, amp) in enumerate(x.get('golpes', [])):
        a, b, c = temblor(k, t0, amp, 14, j + x['a'] % 7)
        dx += a
        dy += b
        ro += c
    pu = x.get('punch', 0.0) * np.exp(-k / 4.0) + sum(
        p * np.exp(-(k - t) / 4.0) for t, p in x.get('zums', []) if k >= t
    )
    s0 = x['s0'] + (k * x['vel'] if x.get('vel') else k)
    s0 = min(int(round(s0)), x.get('tope', 10**9))
    if x['tipo'] == 'u':
        g = clip(x['id'], i).get(s0)
        if g is None:
            img = np.full((H, W, 3), 40, np.uint8)
            cv2.putText(img, f"{x['id']} {s0}", (600, 560), 0, 3, (90, 160, 255), 6)
        else:
            cx, cy, z = ruta(k, x['cam'])
            z *= 1 + pu
            z = max(z, 1.0)
            m = 1.012 if x.get('golpes') else 1.0
            cx, cy = dentro(cx, cy, z)
            img = encaja(g, cx, cy, z * m, dx, dy, ro)
            if x.get('lee'):
                img = lee(img, k, x['lee'], (cx, cy, z))
    else:
        img = toma(x['id'], s0, x['s0'])
        if img is None:
            img = np.full((H, W, 3), 40, np.uint8)
            cv2.putText(img, f"{x['id']} {s0}", (600, 560), 0, 3, (90, 160, 255), 6)
        else:
            img = encuadra(img, (1.012 if x.get('golpes') else 1) * (1 + pu), dx, dy, ro)
            img = brillo(img, 0.10, 210)
            img = color(img, 1.0, 0.08, 1.04, 0.02, 0.94)
            img = vineta(img, 0.16)
    if x.get('radial') and k < 8:
        img = radial(img, x['radial'] * np.exp(-k / 2.4))
    for t0, a in x.get('flash', []):
        if k >= t0:
            img = fogonazo(img, a * np.exp(-(k - t0) / 3.2), (220, 235, 255))
    if x.get('entra') and k < x['entra']:
        img = cv2.convertScaleAbs(img, alpha=k / x['entra'])
    if x.get('sale') and n - k <= x['sale']:
        img = cv2.convertScaleAbs(img, alpha=(n - k - 1) / x['sale'])
    return img


def cuadro(f):
    img = plano(f)
    if not img.flags.writeable or not img.flags.c_contiguous:
        img = img.copy()
    return nota(img, f)


if __name__ == '__main__':
    if A.fotos:
        D = carpeta('look')
        for f in [int(q) for q in A.fotos.split(',')]:
            cv2.imwrite(f'{D}gameplay-{f:04d}.jpg', cuadro(f), [cv2.IMWRITE_JPEG_QUALITY, 90])
        sys.exit()
    w, h = int(W * A.esc) // 2 * 2, int(H * A.esc) // 2 * 2
    ff = subprocess.Popen(
        [
            'ffmpeg',
            '-y',
            '-v',
            'error',
            '-f',
            'rawvideo',
            '-pix_fmt',
            'bgr24',
            '-s',
            f'{w}x{h}',
            '-r',
            '60',
            '-i',
            '-',
        ]
        + (
            ['-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '0', '-pix_fmt', 'yuv444p']
            if A.esc == 1
            else ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p']
        )
        + [A.salida],
        stdin=subprocess.PIPE,
    )
    t = time.time()
    for f in range(A.desde, A.hasta):
        g = cuadro(f)
        if A.esc != 1:
            g = cv2.resize(g, (w, h), interpolation=cv2.INTER_AREA)
        ff.stdin.write(g.tobytes())
        if f % 60 == 0:
            print(f, round((time.time() - t) / max(1, f - A.desde + 1), 3), flush=True)
    ff.stdin.close()
    ff.wait()
    print('listo', A.salida, round(time.time() - t), 's', flush=True)
