"""Con qué se hacen los efectos de los dos tráileres: los sonidos del juego, y los que no trae (golpes, rugidos, fuego, madera, pasos…).
Todo se suma en FX (lo que lleva sala) y AMB (los ambientes)."""

from base import *

FX, AMB = np.zeros((N, 2)), np.zeros((N, 2))
_s = {}


def pitch(x, k):
    """Más grave (k<1) o más agudo, cambiando la duración."""
    n = int(len(x) / k)
    i = np.arange(n) * k
    j = np.minimum(i.astype(int), len(x) - 2)
    f = (i - j)[:, None]
    return x[j] * (1 - f) + x[j + 1] * f


def juego(n, k=1.0, pico=0.5):
    """Un sonido del propio juego, al nivel pedido."""
    if (n, k) not in _s:
        x = sfx(n)
        x = x if k == 1 else pitch(x, k)
        _s[n, k] = x / (np.abs(x).max() + 1e-9)
    return _s[n, k] * pico


def mete(f, x, g=1.0, pan=0.0, bus=None):
    b = FX if bus is None else bus
    if pan and x.ndim == 2:
        x = x * np.array([1 - max(0, pan) * 0.7, 1 + min(0, pan) * 0.7])
    pon(b, F(f), x, g, pan if x.ndim == 1 else 0)


def golpe(tam=1.0, brillo=1.0, semilla=1, f1=43):
    """Impacto: bombazo corto, cuero, chasquido y metal. La cola de graves la da `tam`."""
    r = np.random.default_rng(semilla)
    d = 0.9 + 1.9 * min(1.4, tam)
    t = tt(d)
    o = np.zeros((len(t), 2))
    de = 0.10 + 0.34 * tam**1.6
    pon(o, 0, grave(d * 0.95, 165, f1, 0.045, de, 2.4), 0.80)
    pon(o, 0, grave(0.5, 420, 92, 0.016, 0.085, 3.0), 0.62)
    for i in range(6):
        q = tt(0.7)
        f = r.uniform(66, 124)
        x = np.sin(2 * np.pi * np.cumsum(f * (1 + 0.9 * np.exp(-q / 0.02))) / SR) * np.exp(
            -q / r.uniform(0.07, 0.16)
        )
        pon(o, r.uniform(0, 0.012), sat(x, 1.8), 0.24, r.uniform(-0.7, 0.7))
    q = tt(0.4)
    n = ruido(0.4, r, True)
    pon(
        o, 0, sat(bp(n, 1100, 6500) * np.exp(-q / 0.022)[:, None] * 1.4, 2), 0.50 * brillo
    )  # chasquido
    n = ruido(d, r, True)
    pon(o, 0, bp(n, 160, 1100) * np.exp(-t / (0.07 + 0.16 * tam))[:, None], 0.34)
    n = ruido(d, r, True)
    pon(o, 0.003, hp(n, 3200) * np.exp(-t / (0.10 + 0.34 * tam))[:, None], 0.075 * brillo)
    for f in (263, 391, 577, 823, 1249, 1811, 2633):
        q = tt(min(d, 1.4))
        pon(
            o,
            0,
            np.sin(2 * np.pi * f * r.uniform(0.98, 1.02) * q + r.uniform(0, 6))
            * np.exp(-q / r.uniform(0.08, 0.16 + 0.3 * tam))
            * r.uniform(0.6, 1),
            0.034 * brillo,
            r.uniform(-0.8, 0.8),
        )
    f = int(0.06 * SR)
    o[-f:] *= np.linspace(1, 0, f)[:, None]
    return o


GO = {}


def zasca(f, tam=1.0, br=1.0, g=0.8, s=1):
    q = (round(tam, 1), round(br, 1), s % 4)
    if q not in GO:
        x = golpe(q[0], q[1], 10 + q[2])
        GO[q] = x / np.abs(x).max()
    mete(f, GO[q], g)


# ───────────── cosas que no trae el juego
def rugido(d=1.7, k=1.0, s=3):
    q = np.random.default_rng(s)
    t = tt(d)
    e = (1 - np.exp(-t / 0.05)) * np.exp(-np.maximum(0, t - 0.45) / 0.42)
    f0 = (
        (62 - 20 * t / d)
        * k
        * (
            1
            + 0.05 * np.sin(2 * np.pi * 6.3 * t)
            + 0.03 * np.cumsum(q.standard_normal(len(t))) / 200
        )
    )
    ph = np.cumsum(f0) / SR
    am = 0.55 + 0.45 * np.abs(np.sin(np.pi * ph * 0.5))
    fu = (2 * (ph % 1) - 1) + 0.9 * q.standard_normal(len(t)) * am
    o = np.zeros(len(t))
    for c, w, a in (
        (210, 0.5, 1.0),
        (430, 0.35, 1.1),
        (820, 0.3, 0.8),
        (1500, 0.3, 0.45),
        (2700, 0.4, 0.22),
    ):
        o += bp(fu, c * k * (1 - w / 2), c * k * (1 + w / 2)) * a
    o = sat(o * e * 2.2, 2.5)
    l = np.stack([o, np.roll(o, int(0.011 * SR))], 1)
    return l / np.abs(l).max()


def griterio(d=2.2, n=46, s=4, f=(95, 235), sube_=0.12):
    """Muchas gargantas a la vez."""
    q = np.random.default_rng(s)
    t = tt(d)
    o = np.zeros((len(t), 2))
    for i in range(n):
        f0 = q.uniform(*f) * (
            1
            + sube_ * np.minimum(1, t / 0.5)
            - 0.10 * t / d
            + 0.012 * np.sin(2 * np.pi * q.uniform(4, 7) * t + q.uniform(0, 6))
        )
        ph = np.cumsum(f0) / SR + q.uniform()
        x = 2 * (ph % 1) - 1 + 0.35 * q.standard_normal(len(t))
        v = np.zeros(len(t))
        for c, a in (
            (q.uniform(620, 820), 1.0),
            (q.uniform(1050, 1350), 0.7),
            (q.uniform(2300, 2800), 0.28),
        ):
            v += bp(x, c * 0.86, c * 1.16, 1) * a
        a0 = q.uniform(0, 0.22)
        e = np.clip((t - a0) / 0.09, 0, 1) * np.exp(
            -np.maximum(0, t - a0 - q.uniform(0.6, d * 0.7)) / 0.25
        )
        p = (q.uniform(-0.95, 0.95) + 1) * np.pi / 4
        o += (v * e * q.uniform(0.4, 1))[:, None] * [np.cos(p), np.sin(p)]
    return o / np.abs(o).max()


def acero(d=1.4, s=5, base=2350):
    """Una hoja que sale de la vaina."""
    q = np.random.default_rng(s)
    t = tt(d)
    o = np.zeros(len(t))
    for k in (1, 1.483, 1.92, 2.37, 2.81, 3.44):
        o += (
            np.sin(2 * np.pi * base * k * q.uniform(0.99, 1.01) * t + q.uniform(0, 6))
            * np.exp(-t / q.uniform(0.18, 0.5))
            * q.uniform(0.4, 1)
        )
    o *= 1 - np.exp(-t / 0.03)
    n = bp(q.standard_normal(len(t)), 3500, 11000) * np.exp(-(((t - 0.07) / 0.05) ** 2)) * 2.2
    o = o + n
    return o / np.abs(o).max()


def fuego(d, s=6, vivo=1.0):
    """Leña que arde: crepitar suelto y un fondo sordo."""
    q = np.random.default_rng(s)
    L = int(d * SR)
    o = np.zeros((L, 2))
    n = int(d * 26 * vivo)
    for _ in range(n):
        i = q.integers(0, L - 3000)
        m = int(q.integers(60, 900))
        x = q.standard_normal(m) * np.exp(-np.arange(m) / (m * 0.22))
        f = q.uniform(700, 6500)
        x = bp(x, f * 0.6, min(f * 1.6, 20000), 1)
        p = (q.uniform(-0.8, 0.8) + 1) * np.pi / 4
        o[i : i + m] += (x * q.uniform(0.05, 1) ** 2.4)[:, None] * [np.cos(p), np.sin(p)]
    b = (
        lp(q.standard_normal((L, 2)), 240)
        * (1 + 0.5 * np.sin(2 * np.pi * 0.7 * np.arange(L) / SR))[:, None]
    )
    return o * 0.9 + b * 0.5


def agua(d, s=7):
    q = np.random.default_rng(s)
    L = int(d * SR)
    x = q.standard_normal((L, 2))
    o = bp(x, 500, 9000, 1) * 0.35 + lp(x, 400, 1) * 0.10
    for _ in range(int(d * 34)):
        i = q.integers(0, L - 2400)
        m = 2000
        t = np.arange(m) / SR
        f = q.uniform(1200, 5200)
        y = (
            np.sin(2 * np.pi * (f * t - f * 2.2 * t * t))
            * np.exp(-t / 0.006)
            * q.uniform(0.05, 0.6)
        )
        p = (q.uniform(-1, 1) + 1) * np.pi / 4
        o[i : i + m] += y[:, None] * [np.cos(p), np.sin(p)]
    return o


def viento(d, s=8, f=(260, 900)):
    q = np.random.default_rng(s)
    L = int(d * SR)
    t = np.arange(L) / SR
    x = q.standard_normal((L, 2))
    g = 0.55 + 0.45 * np.sin(2 * np.pi * 0.31 * t + 1) * np.sin(2 * np.pi * 0.17 * t)
    return (
        bp(x, f[0], f[1], 1) * g[:, None] + bp(x, f[1] * 1.4, f[1] * 1.9, 2) * (g**3)[:, None] * 0.8
    )


def sordo(d, m=26, s=9):
    """Nota pedal muy grave, con vida."""
    t = tt(d)
    o = np.zeros((len(t), 2))
    for k, a in ((m, 1.0), (m + 12, 0.5), (m + 19, 0.22), (m + 24, 0.12)):
        for c, p in ((-5, -0.6), (6, 0.6), (0, 0)):
            pon(
                o,
                0,
                sat(np.sin(2 * np.pi * hz(k) * 2 ** (c / 1200) * t + p) * 1.2, 1.5)
                * a
                * (0.8 + 0.2 * np.sin(2 * np.pi * (0.2 + 0.07 * p) * t)),
                0.35,
                p,
            )
    f = int(0.25 * SR)
    o[:f] *= np.linspace(0, 1, f)[:, None]
    o[-f:] *= np.linspace(1, 0, f)[:, None]
    return o


def llama(d=0.83, s=10):
    """La bola de fuego: un soplido que crece y viene."""
    q = np.random.default_rng(s)
    t = tt(d)
    k = t / d
    x = q.standard_normal((len(t), 2))
    o = (
        bp(x, 90, 500, 1) * (0.7 + 0.3 * np.sin(2 * np.pi * 23 * t))[:, None] * 1.6
        + bp(x, 900, 5000, 1) * (k**2)[:, None] * 0.5
    )
    return o * (k**1.7 * np.minimum(1, (d - t) / 0.02))[:, None]


def madera(s=11, d=0.9):
    """Madera que cruje y se parte."""
    q = np.random.default_rng(s)
    o = np.zeros((int(SR * d), 2))
    for _ in range(26):
        m = int(q.integers(300, 2600))
        f = q.uniform(260, 2400)
        t = np.arange(m) / SR
        x = (
            bp(q.standard_normal(m), f * 0.7, f * 1.5, 1) + 0.8 * np.sin(2 * np.pi * f * t)
        ) * np.exp(-t / q.uniform(0.004, 0.018))
        pon(o, abs(q.normal(0, 0.10)), x, q.uniform(0.2, 1), q.uniform(-0.8, 0.8))
    return o / np.abs(o).max()


def pasos(s=12, n=14):
    q = np.random.default_rng(s)
    o = np.zeros((int(SR * 0.35), 2))
    for _ in range(n):
        t = tt(0.16)
        x = np.sin(
            2 * np.pi * np.cumsum(q.uniform(62, 105) * (1 + np.exp(-t / 0.01))) / SR
        ) * np.exp(-t / 0.035) + 0.45 * bp(q.standard_normal(len(t)), 500, 3200, 1) * np.exp(
            -t / 0.018
        )
        pon(o, q.uniform(0, 0.035), x, 0.4, q.uniform(-0.9, 0.9))
    return o / np.abs(o).max()


RUG, RUG2, GRITO, GRITO2, GRITO3 = (
    rugido(),
    rugido(1.2, 1.35, 5),
    griterio(),
    griterio(1.5, 40, 9),
    griterio(2.6, 60, 15, (110, 290), 0.2),
)
AC = [acero(1.4, 5 + i, 2100 + 260 * i) for i in range(3)]
MA = [madera(11 + i) for i in range(3)]
PA = [pasos(12 + i) for i in range(4)]
