"""Monta el vídeo de lanzamiento (60 s): lanzamiento.py <desde> <hasta> <salida.mkv> [--idioma en|es] [--esc 0.5]\nPara ver fotogramas sueltos (OBRA/look): lanzamiento.py 0 0 - --fotos 0,120,300"""

import sys, argparse, json, os, subprocess, time
from motor import *
from lanzamiento_planos import EDL, CARTAS

ap = argparse.ArgumentParser()
ap.add_argument('desde', type=int)
ap.add_argument('hasta', type=int)
ap.add_argument('salida')
ap.add_argument('--idioma', default='en')
ap.add_argument('--fotos')
ap.add_argument('--esc', type=float, default=1.0)
A = ap.parse_args()
L = A.idioma
ROT = OBRA + 'rotulos/'
TOMAS = OBRA + 'cap/lanzamiento/'
png = {}


def rot(n):
    if n not in png:
        png[n] = cv2.imread(ROT + n + '.png', cv2.IMREAD_UNCHANGED)
    return png[n]


NIEVE = Aire(70, 'nieve', 3, vel=(-5.0, 4.2), tam=(3, 22), color=(255, 240, 225), a=0.55)
PAVESAS = Aire(70, 'pavesa', 9, vel=(1.1, -3.4), tam=(2.5, 9), color=(40, 130, 255), a=0.9)
CHISPAS = Aire(46, 'pavesa', 12, vel=(-7, -3.0), tam=(2.5, 11), color=(40, 130, 255), a=0.8)
MOTAS = Aire(46, 'nieve', 17, vel=(0.35, -0.22), tam=(2, 13), color=(120, 190, 255), a=0.20)
_lluvia = np.random.default_rng(4).random((150, 4))


def lluvia(img, f, k=1.0):
    """Gotas largas cerca de la lente."""
    g = np.zeros((H // 2, W // 2), np.uint8)
    for x, y, d, q in _lluvia:
        z = 0.4 + d * 1.6
        X = ((x - f * 0.006 * z) % 1.1) * W / 2
        Y = ((y + f * 0.052 * z) % 1.15 - 0.08) * H / 2
        n = 26 * z
        cv2.line(
            g,
            (int(X), int(Y)),
            (int(X - n * 0.115), int(Y + n)),
            int(26 + 44 * d),
            1 if d < 0.75 else 2,
            cv2.LINE_AA,
        )
    g = cv2.GaussianBlur(g, (0, 0), 0.8)
    return cv2.add(
        img,
        cv2.convertScaleAbs(
            cv2.cvtColor(cv2.resize(g, (W, H), interpolation=cv2.INTER_LINEAR), cv2.COLOR_GRAY2BGR),
            alpha=k,
        ),
    )


# ───────────── planos de la taberna
_v = {}


def fuente(n, i, ini):
    """Fotograma `i` de la toma y su cercanía (de la previa pequeña, si aún no está la buena)."""
    c = TOMAS + n + '.mkv'
    w, h = W, H
    if not os.path.exists(c) or not os.path.exists(c.replace('.mkv', '.json')):
        c = f'{TOMAS}previa/{n}.mkv'
        w, h = 480, 270
        if not os.path.exists(c):
            return None, None
        i, ini = i // 4, ini // 4
    k = (n, ini)
    if k not in _v:
        for q in list(_v):
            _v.pop(q).cierra()
        _v[k] = Video(c, w, h, i)
    g = _v[k].get(i)
    if w != W:
        g = cv2.resize(g, (W, H), interpolation=cv2.INTER_NEAREST)
    return g[..., :3].copy(), g[..., 3]


_cams = {}


def cams(n):
    if n not in _cams:
        p = TOMAS + n + '.json'
        _cams[n] = json.load(open(p))['cams'] if os.path.exists(p) else []
    return _cams[n]


def proyecta(c, q):
    """Punto del mundo q (x, y hacia abajo, z) visto por la cámara c → píxeles."""
    p, m = np.array(c['p'], float), np.array(c['m'], float)
    p[1] *= -1
    m[1] *= -1
    q = np.array(q, float) * [1, -1, 1]
    z = p - m
    z /= np.linalg.norm(z)
    x = np.cross([0, 1, 0], z)
    x /= np.linalg.norm(x)
    y = np.cross(z, x)
    d = q - p
    a = np.radians(c.get('roll', 0))
    X, Y, Z = d @ x, d @ y, -(d @ z)
    if Z < 1:
        Z = 1
    f = (H / 2) / np.tan(np.radians(c['fov']) / 2)
    return np.array([f * X / Z, -f * Y / Z])


def velocidad(n, i):
    """Cuánto corre la imagen entre un fotograma y el siguiente."""
    C = cams(n)
    if not C or i < 1 or i >= len(C):
        return 0.0, 0.0
    a, b = C[i - 1], C[i]
    q = b['m']
    v = proyecta(b, q) - proyecta(a, q)
    return float(v[0]), float(v[1])


_q = {}


def quema(img, x0, x1, k):
    """Oscurece suave de x0 (nada) a x1 (del todo), en fracciones del ancho."""
    if (x0, x1, k) not in _q:
        u = np.clip((np.arange(W) / W - x0) / (x1 - x0), 0, 1)
        u = u * u * (3 - 2 * u)
        _q[x0, x1, k] = np.repeat(
            np.repeat(((1 - k * u) * 255).astype(np.uint8)[None, :, None], H, 0), 3, 2
        )
    return cv2.multiply(img, _q[x0, x1, k], scale=1 / 255)


# ───────────── el rótulo final
def titulo(k, f):
    """k: fotogramas desde el golpe del nombre."""
    img = np.zeros((H, W, 3), np.uint8)
    g, _ = fuente('crece', 215, 215)
    if g is not None:
        global _fondo
        try:
            b = _fondo
        except NameError:
            b = cv2.resize(
                cv2.GaussianBlur(
                    cv2.resize(g, (W // 4, H // 4), interpolation=cv2.INTER_AREA), (0, 0), 3.2
                ),
                (W, H),
                interpolation=cv2.INTER_LINEAR,
            )
            _fondo = b = color(b, 0.9, 0.2, 0.9, 0.12, 0.62)
        img = encuadra(b, 1.10 + k * 0.0006, 0, 40)
    # halo cálido detrás del nombre
    h = np.exp(-(((_xx0 - W / 2) / 900) ** 2 + ((_yy0 - 560) / 330) ** 2)) * (
        0.34 + 0.9 * np.exp(-k / 9)
    )
    img = np.clip(
        img.astype(np.float32) * (1 - 0.35 * h[..., None])
        + h[..., None] * np.array([18, 74, 150], np.float32),
        0,
        255,
    ).astype(np.uint8)
    img = PAVESAS.pinta(img, f, k=1.0 if k > 0 else 0)

    def cae(t0, z0=3.4, d=9):  # llega con golpe: grande → 0,95 → 1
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
    cre, zc = cae(12, 2.6, 8)
    pla, zp = cae(25, 2.2, 7)
    the, zt = cae(12, 1.6, 8)
    big = rot('big-' + L)
    if k >= 0:
        img = pega(img, rot('escudo'), W / 2, al(y0 - 20), cre, zc * dz * 0.98)
    if k >= 0:
        img = pega(img, rot('the-' + L), W / 2, al(y0 + 152), the, zt * dz)
    img = pega(img, big, W / 2, al(y0 + (300 if L == 'en' else 318)), a, z * dz)
    if k >= 10:
        img = pega(img, rot('plac-' + L), W / 2, al(y0 + (470 if L == 'en' else 520)), pla, zp * dz)
    # el destello que recorre las letras
    if 62 < k < 100:
        u = (k - 62) / 38
        h0, w0 = big.shape[:2]
        m = np.zeros((h0, w0), np.float32)
        x = -200 + (w0 + 400) * u
        Xg, Yg = np.meshgrid(np.arange(w0), np.arange(h0))
        m = (
            np.exp(-(((Xg - Yg * 0.5 - x) / 34.0) ** 2))
            * (big[..., 3] / 255.0)
            * (big[..., 2] > 180)
        )
        o = np.zeros_like(big)
        o[..., :3] = (235, 252, 255)
        o[..., 3] = (m * 200).astype(np.uint8)
        img = pega(img, o, W / 2, al(y0 + (300 if L == 'en' else 318)), 1, dz)
    # polvo del golpe
    for t0, y, n in ((0, y0 + 330, 40), (12, y0 + 100, 14), (25, y0 + 500, 14)):
        q = k - t0
        if 0 <= q < 34:
            r0 = np.random.default_rng(t0 + 3)
            lay = np.zeros((H // 2, W // 2, 3), np.uint8)
            for i in range(n * 3):
                an = r0.uniform(0, 6.28)
                v = r0.uniform(8, 34) * (1.4 if t0 == 0 else 0.6)
                u = 1 - np.exp(-q / 7)
                X, Y = (
                    W / 2
                    + r0.uniform(-760, 760) * (1 if t0 == 0 else 0.2)
                    + np.cos(an) * v * 9 * u,
                    y + np.sin(an) * v * 3.4 * u - 20 * u,
                )
                s = int(r0.choice([3, 4, 5, 6]) * (1 - q / 40))
                if s > 0:
                    cv2.rectangle(
                        lay,
                        (int(X / 2) - s // 2, int(Y / 2) - s // 2),
                        (int(X / 2) + s // 2, int(Y / 2) + s // 2),
                        tuple(int(c * (1 - q / 34)) for c in (150, 190, 214)),
                        -1,
                    )
            img = cv2.add(img, cv2.resize(lay, (W, H), interpolation=cv2.INTER_NEAREST))
    img = brillo(img, 0.40 + 0.9 * np.exp(-max(0, k) / 7) * (k >= 0), 165)
    dx, dy, ro = temblor(k, 0, 26, 24)
    d2 = temblor(k, 12, 9, 12, 1)
    d3 = temblor(k, 25, 9, 12, 2)
    img = encuadra(
        img,
        1.012 + 0.05 * np.exp(-max(0, k) / 5) * (k >= 0),
        dx + d2[0] + d3[0],
        dy + d2[1] + d3[1],
        ro,
    )
    img = aberra(img, 0.012 * np.exp(-max(0, k) / 6) * (k >= 0))
    img = fogonazo(img, 0.85 * np.exp(-k / 3.6) if k >= 0 else 0, (190, 228, 255))
    img = vineta(img, 0.5)
    if k > 158:
        img = cv2.convertScaleAbs(img, alpha=cl(1 - (k - 158) / 14))
    return img


_yy0, _xx0 = np.mgrid[0:H, 0:W].astype(np.float32)


def cartas(img, f):
    for a, b, n, y in CARTAS:
        if a <= f < b:
            k = f - a
            al = min(E['out'](cl(k / 10)), cl((b - f) / 12) if n != 4 else cl((3594 - f) / 8))
            z = 0.985 + 0.03 * k / (b - a) + 0.05 * (1 - E['out5'](cl(k / 12)))
            g = rot(f'carta-{L}-{n}')
            img = pega(img, g, W / 2, y, al, z)
    return img


def franja(f):
    """Franjas de cine: cierran en los momentos callados y se abren de golpe."""
    if 200 <= f < 600:
        return 1.0 if f >= 200 else 0
    if 600 <= f < 612:
        return 1 - E['out'](cl((f - 600) / 10))
    if 1600 <= f < 2100:
        return 1.0
    if 2100 <= f < 2112:
        return 1 - E['out5'](cl((f - 2100) / 10))
    if 3475 <= f:
        return 1.0
    return 0.0


_est = {}


def plano(f):
    x = next(q for q in EDL if q['a'] <= f < q['b'])
    k = f - x['a']
    n = x['b'] - x['a']
    if x['tipo'] == 'n':
        img = np.zeros((H, W, 3), np.uint8)
        return img if f < 3288 else titulo(f - 3300, f)
    if x['tipo'] == 'titulo':
        return titulo(k, f)
    dx = dy = ro = 0.0
    for i, (t0, amp) in enumerate(x.get('golpes', [])):
        a, b, c = temblor(k, t0, amp, 10 + int(amp * 0.45), i + x['a'] % 7)
        dx += a
        dy += b
        ro += c
    pu = x.get('punch', 0) * np.exp(-k / 3.2)
    ult = max([t for t, _ in x.get('golpes', []) if t <= k], default=0)
    ka = k - ult
    if x['tipo'] == 'p':
        cam = ruta(k, x['cam']).copy()
        cam[2] *= 1 + pu * 0.8
        cam[3] += ro
        s = None
        for a, b, m in x.get('impacto', []):
            if a <= k < b:
                s = (
                    ((248, 250, 252), (20, 12, 16))
                    if m == 'bn'
                    else (
                        ((16, 10, 14), (240, 246, 250))
                        if m == 'nb'
                        else ((30, 20, 170), (12, 8, 14))
                    )
                )
        img = pelea(
            x['id'],
            x['s0'] + k,
            tuple(cam),
            fondo=x.get('fondo', 0.6),
            silueta=s,
            dt=(dx, dy),
            baja=BAJA.get(x['id'][0], (50, 48, 26)),
        )
        if s is not None:
            return img
        if x.get('aire') == 'nieve':
            img = NIEVE.pinta(
                img, f if not x.get('lento') else x['a'] + k * 0.16, dx * 1.5, dy * 1.5, 0.8
            )
        elif x.get('aire') == 'pavesa':
            img = CHISPAS.pinta(img, f, dx, dy, 1.0)
        else:
            img = CHISPAS.pinta(img, f, dx, dy, 0.55)
        img = brillo(img, x.get('brillo', 0.6), 150, memo=(x['a'], f))
        img = color(img, x.get('gam', 1.12), 0.40, 1.18, 0.10, x.get('luz', 1.16))
        vin = 0.55
    else:
        img, cer = fuente(x['id'], x['s0'] + k, x['s0'])
        if img is None:
            img = np.full((H, W, 3), 40, np.uint8)
            cv2.putText(img, x['id'] + f' {x["s0"] + k}', (700, 560), 0, 3, (90, 160, 255), 6)
            return img
        if x.get('barrido'):
            vx, vy = velocidad(x['id'], x['s0'] + k)
            img = barrido(img, vx * 0.75, vy * 0.75, 260)
            if x.get(
                'estela'
            ):  # en los barridos, el obturador más abierto: las paredes oscuras no parpadean
                w = cl((np.hypot(vx, vy) - 30) / 90) * x['estela']
                ant = _est.get(x['a'])
                _est.clear()
                if ant is not None and ant[0] == f - 1 and w > 0:
                    img = cv2.addWeighted(img, 1 - w, ant[1], w, 0)
                _est[x['a']] = (f, img.copy())
        if x['id'] in FOCO:
            img = foco(img, cer, float(np.interp(x['s0'] + k, *zip(*FOCO[x['id']]))), 0.05, 9)
        if x.get('quema'):
            img = quema(img, *x['quema'])
        if x.get('lluvia'):
            img = lluvia(img, f, 1.0)
        if x['id'] in (
            'puerta',
            'carga',
            'rayos',
            'escudo',
            'melee',
            'melee2',
            'bola',
            'remate',
            'ultima',
            'linea',
            'horda1',
            'horda3',
        ):
            img = CHISPAS.pinta(img, f, dx, dy, 0.8 if x['id'][:5] != 'horda' else 0.5)
        elif x['id'] in ('silencio', 'gato', 'ruinaDentro'):
            img = MOTAS.pinta(img, f)
        sa = next((q for q in x.get('salas', []) if q[0] <= k < q[1]), None)
        img = cv2.convertScaleAbs(img, alpha=sa[2]) if sa else img
        dm = x.get('domina')
        img = domina(img, dm[0], dm[1]) if dm and (len(dm) < 3 or k < dm[2]) else img
        img = encuadra(img, (1.035 if x.get('golpes') else 1.0) * (1 + pu), dx, dy, ro)
        img = brillo(
            img,
            sa[3] if sa else x.get('brillo', 0.5),
            x.get('umbral', 165),
            memo=None if x.get('barrido') else (x['a'], f),
        )
        lz = x.get('luz', 1.0)
        img = color(img, x.get('gam', 1.04), 0.34, 1.12, 0.09, lz)
        vin = 0.55
    if x.get('ab'):
        img = aberra(img, x['ab'] * np.exp(-ka / 5))
    img = radial(
        img, 0.10 * np.exp(-ka / 2.0) if x.get('golpes') and ka < 7 and x['b'] - x['a'] > 11 else 0
    )
    for t0, a in x.get('flash', []):
        if k >= t0:
            img = fogonazo(
                img,
                a * (1 if x['tipo'] == 't' else 0.45) * np.exp(-(k - t0) / 3.0),
                (
                    (240, 242, 255)
                    if x['id'] == 'Z2'
                    else (
                        (90, 170, 255)
                        if x['tipo'] == 't' or x['id'] in ('A2', 'K0', 'G1')
                        else (235, 220, 200)
                    )
                ),
            )
    if x.get('entra'):
        img = cv2.convertScaleAbs(img, alpha=cl(k / 14)) if k < 14 else img
    return vineta(img, vin)


BAJA = {'K': (62, 60, 30), 'G': (62, 60, 30), 'N': (92, 80, 44), 'T': (64, 64, 46)}
FOCO = {
    'silencio': [(0, 0.29), (190, 0.33)],
    'gato': [(0, 0.50), (80, 0.54), (130, 0.57)],
    'antorchas': [(0, 0.26), (200, 0.26)],
    'linea': [(0, 0.72), (115, 0.84)],
}


def cuadro(f):
    img = plano(f)
    if 392 <= f < 400:
        img = cv2.convertScaleAbs(img, alpha=1 - (f - 391) / 9 * 0.6)
    if 1788 <= f < 1800:
        img = cv2.convertScaleAbs(img, alpha=1 - (f - 1787) / 13 * 0.85)
    img = franjas(img, franja(f))
    img = cartas(img, f)
    if f >= 3590:
        img = cv2.convertScaleAbs(img, alpha=cl((3599 - f) / 9))
    x = next(q for q in EDL if q['a'] <= f < q['b'])
    return img if x['tipo'] == 'n' and f < 3288 else grano(img, f, 2.0)


if __name__ == '__main__':
    if A.fotos:
        t = time.time()
        fs = [int(q) for q in A.fotos.split(',')]
        D = carpeta('look')
        for f in fs:
            cv2.imwrite(f'{D}lanzamiento-{f:04d}.jpg', cuadro(f), [cv2.IMWRITE_JPEG_QUALITY, 92])
        print(len(fs), 'fotos', round((time.time() - t) / len(fs), 2), 's cada una')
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
        if f % 50 == 0:
            print(f, round((time.time() - t) / max(1, f - A.desde + 1), 3), flush=True)
    ff.stdin.close()
    ff.wait()
    print('listo', A.salida, round(time.time() - t), 's', flush=True)
