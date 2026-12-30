"""Efectos del tráiler de juego, fotograma a fotograma → sonido/gameplay_efectos.npz (con sala, y ambientes)."""

import os, time

os.environ.setdefault('DUR', '110')
t00 = time.time()
from herramientas import *
from gameplay_planos import NOTAS

r = np.random.default_rng(91)


# ───────────── cosas nuevas
def papel(d=0.32, s=1, sale=False):
    """Una hoja que se desliza."""
    q = np.random.default_rng(300 + s)
    t = tt(d)
    k = t / d
    x = q.standard_normal((len(t), 2))
    e = np.sin(np.pi * np.clip(k * 1.05, 0, 1)) ** 1.4 * (
        0.6 + 0.4 * np.abs(np.sin(2 * np.pi * (17 + 9 * k) * t))
    )
    o = (
        bp(x, 1400 if sale else 1900, 7800, 1) * e[:, None] * 0.8
        + bp(x, 350, 1100, 1) * (e**2)[:, None] * 0.35
    )
    return o / np.abs(o).max()


def trazo(q, d=0.045):
    """Un rasgo de lápiz."""
    t = tt(d)
    x = bp(q.standard_normal(len(t)), q.uniform(1700, 2600), q.uniform(5200, 8200), 1)
    return x * np.sin(np.pi * t / d) ** 0.7


def toc(q):
    t = tt(0.05)
    return (
        np.sin(2 * np.pi * q.uniform(900, 1300) * t) * 0.4
        + bp(q.standard_normal(len(t)), 1500, 6000, 1)
    ) * np.exp(-t / 0.004)


def clic(f, g=0.5, k=1.0):
    mete(f, juego('tac', k, 0.5), g)
    mete(f, juego('tac', 0.6 * k, 0.35), g)


def moneda(f, k=1.0, g=0.4, pan=0.0):
    mete(f, juego('coin', k, 0.5), g, pan)


def martillo(f, k=1.0, g=0.5):
    mete(f, juego('hammer', k, 0.6), g)
    mete(f, juego('thud', 0.9, 0.4), g)


def obra(f, k=1.0, g=1.0, i=0):
    mete(f, juego('build', k, 0.42), g)
    mete(f, juego('thud', 0.8, 0.45), g)
    mete(f, MA[i % 3], 0.26 * g, r.uniform(-0.4, 0.4))


def grillos(d, s=1):
    q = np.random.default_rng(400 + s)
    L = int(d * SR)
    o = np.zeros((L, 2))
    t = np.arange(L) / SR
    for i in range(5):
        f = q.uniform(3900, 5200)
        ph = q.uniform(0, 1)
        tasa = q.uniform(1.4, 2.4)
        e = (np.sin(2 * np.pi * tasa * t + 6.28 * ph) > 0.35) * (
            0.5 + 0.5 * np.sin(2 * np.pi * q.uniform(28, 38) * t)
        ) ** 2
        e = lp(e.astype(float), 220, 1)
        p = q.uniform(-0.9, 0.9)
        a = (p + 1) * np.pi / 4
        o += (np.sin(2 * np.pi * f * t) * e * q.uniform(0.3, 1))[:, None] * [np.cos(a), np.sin(a)]
    return o / np.abs(o).max()


def pajaros(d, s=1, n=9):
    q = np.random.default_rng(500 + s)
    L = int(d * SR)
    o = np.zeros((L, 2))
    for _ in range(int(n)):
        a = q.uniform(0, d - 0.5)
        f = q.uniform(2300, 4600)
        k = int(q.integers(2, 7))
        p = q.uniform(-0.9, 0.9)
        g = q.uniform(0.2, 0.9)
        for j in range(k):
            m = tt(q.uniform(0.045, 0.10))
            u = m / m[-1]
            x = (
                np.sin(
                    2
                    * np.pi
                    * np.cumsum(
                        f * (1 + 0.18 * np.sin(np.pi * u * q.uniform(0.7, 1.6)) * q.choice([-1, 1]))
                    )
                    / SR
                )
                * np.sin(np.pi * u) ** 1.3
            )
            pon(o, a + j * q.uniform(0.09, 0.13), x, g, p)
    return o / np.abs(o).max()


def alas(d=0.9, s=1, tasa=11):
    """Un batir de alas que pasa."""
    q = np.random.default_rng(600 + s)
    t = tt(d)
    x = bp(q.standard_normal((len(t), 2)), 260, 2600, 1)
    e = np.clip(np.sin(2 * np.pi * tasa * t), 0, 1) ** 1.5 * np.sin(np.pi * t / d)
    return x * e[:, None] / 2.2


def arrullo(d=0.7, f0=330, s=1):
    q = np.random.default_rng(700 + s)
    t = tt(d)
    u = t / d
    f = f0 * (1 + 0.16 * np.sin(np.pi * u) + 0.02 * np.sin(2 * np.pi * 24 * t))
    x = (
        np.sin(2 * np.pi * np.cumsum(f) / SR)
        * (0.65 + 0.35 * np.sin(2 * np.pi * 24 * t))
        * np.sin(np.pi * u) ** 0.8
    )
    return lp(sat(x, 1.4), 1100)


def murmullo(d, s=1, n=34, f=(95, 210)):
    """Una sala llena que charla."""
    q = np.random.default_rng(800 + s)
    L = int(d * SR)
    t = np.arange(L) / SR
    o = np.zeros((L, 2))
    for i in range(n):
        f0 = q.uniform(*f) * (
            1 + 0.08 * np.sin(2 * np.pi * q.uniform(0.4, 1.6) * t + q.uniform(0, 6))
        )
        ph = np.cumsum(f0) / SR
        x = 2 * (ph % 1) - 1
        sil = lp(
            (q.standard_normal(L // 4800 + 2)[(np.arange(L) // 4800)] > 0.1).astype(float), 9, 1
        )
        c = q.uniform(420, 760)
        v = bp(x, c * 0.8, c * 1.25, 1) + 0.5 * bp(x, c * 2.0, c * 2.7, 1)
        a = (q.uniform(-0.95, 0.95) + 1) * np.pi / 4
        o += (v * sil * q.uniform(0.3, 1))[:, None] * [np.cos(a), np.sin(a)]
    return o / np.abs(o).max()


def brindis(k=1.0, s=1):
    """Dos jarras que chocan."""
    q = np.random.default_rng(900 + s)
    t = tt(0.7)
    o = np.zeros(len(t))
    for f, a, d in (
        (1650, 1, 0.10),
        (2480, 0.7, 0.16),
        (3720, 0.5, 0.09),
        (5230, 0.3, 0.05),
        (780, 0.6, 0.05),
    ):
        o += np.sin(2 * np.pi * f * k * q.uniform(0.99, 1.01) * t) * np.exp(-t / d) * a
    o += bp(q.standard_normal(len(t)), 900, 7000, 1) * np.exp(-t / 0.006) * 1.5
    return o / np.abs(o).max()


def corazon(f, g=0.6):
    mete(f, lp(grave(0.5, 74, 38, 0.05, 0.14, 1.6), 180), g)
    mete(f + 9, lp(grave(0.5, 66, 36, 0.05, 0.12, 1.6), 160), g * 0.7)


def bola(f0, f1, g=0.7):
    d = (f1 - f0) / 60
    pon(FX, F(f1) - d, llama(d, int(f1) % 97), g)


def estalla(f, tam=1.2, g=0.8, k=0.75):
    zasca(f, tam, 1.1, g, int(f) // 30)
    mete(f, juego('boom', k, 0.9))


def tajo(f, k=0.7, g=0.6, i=0):
    mete(f - 3, juego('swing', k, 0.6), g)
    mete(f, juego('hit', 0.72, 0.62), g)
    mete(f, AC[i % 3], 0.17 * g)


def escudo(f, g=0.7):
    mete(f, juego('para_azul', 0.8, 0.6), g)
    mete(f, juego('shimmer', 0.9, 0.35), g)


def tapa(f, x, seg, g):
    n = len(x)
    e = np.minimum(1, np.arange(n) / (seg * SR)) * np.minimum(1, (n - np.arange(n)) / (seg * SR))
    pon(AMB, F(f), x * e[:, None], g)


# ═════════ las notas: entra el papel, se escribe, se va
for id, a, b, si, *q in NOTAS:
    cps = q[0] if q else 2
    n = len([w for w in os.listdir(f'{OBRA}rotulos/notas/{id}') if w.endswith('.png')]) - 1
    z = np.random.default_rng(len(id) * 7 + a)
    pan = {'b': -0.25, 'a': 0.0}.get(si[0], 0) if si[1] in 'i0' else 0.25
    mete(a - 1, papel(0.30, a), 0.20, pan)
    mete(a + 10, juego('tac', 0.5, 0.4), 0.22, pan)
    mete(b - 13, papel(0.24, a + 1, True), 0.14, pan)
    f = a + 12
    while f < a + 12 + n * cps:
        mete(
            f, trazo(z, z.uniform(0.03, 0.07)), z.uniform(0.05, 0.12), pan + z.uniform(-0.05, 0.05)
        )
        (z.random() < 0.35) and mete(f, toc(z), 0.04, pan)
        f += max(2.0, cps) * z.uniform(0.9, 1.5)

# ═════════ 1 · la carta
tapa(0, fuego(8.3, 6), 0.6, 0.11)
tapa(0, viento(8.3, 21, (160, 520)), 1.0, 0.12)
mete(4, papel(0.7, 5), 0.16)
mete(160, papel(0.35, 6), 0.06)
mete(306, papel(0.35, 7), 0.06)
mete(236, juego('creak', 0.8, 0.12), 1, 0.5)
clic(420, 0.9)
mete(422, juego('open', 1.0, 0.5), 0.9)
mete(424, juego('creak', 0.9, 0.22), 1)
mete(428, silbo(0.5, 250, 2600, (0, 0), 3, 0.5), 0.26)

# ═════════ 2 · se arregla
tapa(440, fuego(6.8, 9), 0.4, 0.07)
tapa(480, pajaros(6.0, 2, 8), 0.5, 0.035)
clic(540, 0.8)
clic(570, 0.8)
clic(600, 0.9)
moneda(601, 0.95, 0.4)
moneda(606, 1.1, 0.3)
obra(612, 1.0, 1.0, 0)
martillo(622, 1.1, 0.5)
martillo(632, 1.0, 0.45)
mete(640, juego('shimmer', 1.1, 0.3))
for i, f in enumerate((690, 720, 750, 780)):
    clic(f, 0.55)
    obra(f, 0.92 + 0.07 * i, 1.0, i)
    martillo(f + 10, 1.05 + 0.05 * i, 0.35)
    moneda(f + 5, 1 + 0.06 * i, 0.22)
    mete(f, juego('shimmer', 1.0 + 0.08 * i, 0.22))
# ═════════ 3 · contratar
tapa(840, murmullo(4.2, 2, 12), 0.4, 0.07)
for f in (870, 900, 990):
    clic(f, 0.8)
mete(870, silbo(0.22, 500, 3200, (0, 0.5), 5), 0.16)
for i, f in enumerate((930, 960)):
    clic(f, 0.8)
    moneda(f + 2, 1 + 0.08 * i, 0.5)
    moneda(f + 6, 1.12 + 0.08 * i, 0.4)
    mete(f + 4, juego('shimmer', 1.1 + 0.1 * i, 0.24))
    mete(f + 8, juego('open', 1.1, 0.25), 1, -0.4)
# ═════════ 4 · el tablón
for f in (1110, 1140, 1170, 1200):
    clic(f, 0.8)
mete(1110, silbo(0.22, 500, 3200, (0, 0.5), 6), 0.16)
mete(1140, papel(0.25, 9), 0.14)
mete(1172, juego('parry', 1.3, 0.16))
mete(1202, juego('parry', 1.45, 0.16))
clic(1260, 1.0)
mete(1260, juego('depart', 1.0, 0.55))
mete(1262, juego('horn', 1.15, 0.16))
tapa(1280, pajaros(2.9, 4, 9), 0.3, 0.07)
tapa(1280, viento(2.9, 22, (240, 800)), 0.4, 0.08)
for i, f in enumerate(np.arange(1294, 1436, 9)):
    mete(f, bp(PA[i % 4], 200, 5000, 1), 0.07, 0.4 - i * 0.03)
# ═════════ 5 · la noche, y Merlo
mete(1440, juego('night', 1.0, 0.35))
tapa(1436, grillos(3.2, 1), 0.4, 0.022)
tapa(1436, fuego(3.3, 12), 0.3, 0.10)
tapa(1450, murmullo(3.0, 3, 26), 0.5, 0.12)
mete(1500, brindis(1.0, 1), 0.16, 0.2)
mete(1561, brindis(1.08, 2), 0.14, -0.2)
mete(1564, juego('cheer', 1.1, 0.12))
mete(1618, juego('creak', 0.75, 0.30), 1, -0.3)
mete(1622, juego('open', 0.8, 0.4))
for i, f in enumerate(np.arange(1664, 1752, 8)):
    moneda(f, 0.92 + 0.02 * i + r.uniform(-0.03, 0.03), 0.26 + 0.012 * i, -0.4 + 0.08 * i)
mete(1758, silbo(0.2, 300, 1500, (0, 0), 8, 0.85), 0.35)
zasca(1770, 0.7, 0.8, 0.62, 1)
mete(1770, juego('thud', 0.7, 0.8))
mete(1770, papel(0.2, 12), 0.25)
# ═════════ 6 · crece
for f in (1830, 1890):
    clic(f, 0.8)
mete(1810, silbo(0.4, 300, 2200, (-0.3, 0.3), 9), 0.14)
clic(1920, 1.0)
moneda(1921, 0.9, 0.5)
moneda(1925, 1.05, 0.4)
moneda(1929, 1.2, 0.35)
for i, f in enumerate((1935, 1943, 1951)):
    martillo(f, 1 + 0.06 * i, 0.6)
    mete(f, MA[i], 0.2)
obra(1959, 1.0, 1.1, 1)
mete(1960, juego('shimmer', 1.2, 0.3))
tapa(1800, pajaros(3.0, 6, 5), 0.5, 0.03)
G = [0, 15, 30, 45, 60, 75, 90, 105, 120, 130, 140, 150, 160, 170, 180, 190, 200]
for k, l in enumerate(G):
    u = k / 16
    f = 1980 + l
    obra(f, 0.8 + 0.25 * u, 0.95 + 0.2 * u, k)
    mete(f - 7, silbo(0.16, 300, 2200 + 2500 * u, semilla=30 + k), 0.18)
    if k in (0, 4, 8, 12):
        zasca(f, 0.7, 0.6, 0.45, k)
pon(FX, F(1980), sube(208 / 60, 250, 7000, 6), 0.30)
zasca(2190, 1.5, 1.0, 0.95, 1)
mete(2190, juego('chain', 0.8, 0.25))
mete(2190, juego('cheer', 1.0, 0.35))
mete(2190, bramido(1.6, (33, 45, 52), 3, 2200, 8), 0.28)
for i in range(6):
    mete(
        2220 + 30 * i - 9,
        silbo(0.26, 500, 5600, (-0.9, 0.9) if i % 2 else (0.9, -0.9), 30 + i, 0.6),
        0.45,
    )
    zasca(2220 + 30 * i, 0.3, 1.0, 0.40, i)
for f, n, k, g in (
    (2220, 'hiss', 1, 0.5),
    (2220, 'boom', 1.5, 0.28),
    (2234, 'hiss', 1.2, 0.3),
    (2250, 'burbujas', 1, 0.65),
    (2250, 'splash', 1.2, 0.28),
    (2280, 'parry', 1, 0.65),
    (2280, 'swing', 1, 0.4),
    (2295, 'parry', 1.12, 0.65),
    (2295, 'swing', 1.1, 0.4),
    (2310, 'coin', 1, 0.55),
    (2314, 'coin', 1.12, 0.5),
    (2318, 'coin', 0.94, 0.5),
    (2323, 'coin', 1.2, 0.4),
    (2340, 'holy', 1, 0.5),
    (2340, 'bell', 1, 0.32),
    (2370, 'shimmer', 1, 0.5),
):
    mete(f, juego(n, k, g))
mete(2372, papel(0.4, 21), 0.3)
# ═════════ 7 · el mapa
clic(2430, 0.9)
mete(2430, papel(0.5, 23), 0.32)
mete(2432, silbo(0.4, 300, 2600, (0.6, -0.1), 11), 0.2)
tapa(2400, murmullo(0.7, 5, 22), 0.15, 0.10)
tapa(2440, viento(1.6, 23, (240, 700)), 0.4, 0.08)
tapa(2514, agua(2.3, 31), 0.12, 0.22)
tapa(2514, viento(2.3, 24, (180, 640)), 0.2, 0.14)
mete(2526, juego('thunder', 0.8, 0.35))
for i, f in enumerate(np.arange(2522, 2640, 10)):
    mete(f, PA[i % 4], 0.10 + 0.004 * i, -0.2)
mete(2640 - 48, sube(0.8, 300, 8000, 15), 0.34)
# ═════════ 8 · los jefes
zasca(2640, 1.6, 1.0, 1.0, 0)
mete(2640, bramido(2.4, (26, 38, 45), 4.5, 2800, 11), 0.55)
mete(2641, RUG, 0.70)
mete(2641, juego('roar', 0.72, 0.6))
tapa(2640, viento(18.0, 25, (260, 900)), 0.2, 0.06)
mete(2684, RUG2, 0.45)
tajo(2735, 0.8, 0.8, 1)
mete(2752, juego('hit', 0.9, 0.35))
mete(2761, juego('para_azul', 1.25, 0.45))
mete(2762, pitch(RUG2, 0.8), 0.34)
mete(2768, sube(0.55, 200, 2600, 16, False), 0.30)
clic(2801, 1.0)
escudo(2803, 0.85)
mete(2822, silbo(0.4, 250, 2600, (0.8, -0.5), 17, 0.7), 0.75)
mete(2830, juego('swing', 0.5, 0.7))
zasca(2850, 1.2, 1.2, 0.95, 2)
mete(2850, juego('parry', 0.8, 0.8))
mete(2850, juego('para_azul', 0.65, 0.6))
mete(2852, juego('shimmer', 0.7, 0.4))
mete(2866, juego('holy', 1.2, 0.3))
tajo(2913, 0.65, 1.0, 0)
zasca(2913, 0.7, 1, 0.55, 1)
tajo(2927, 0.75, 1.0, 2)
zasca(2927, 0.8, 1, 0.55, 3)
bola(2940, 2970, 0.8)
estalla(2970, 1.4, 0.9, 0.72)
mete(2976, RUG2, 0.4)
mete(2972, juego('hit', 0.7, 0.5))
mete(2990, juego('hiss', 0.8, 0.3))
tajo(3036, 0.62, 0.9, 1)
tajo(3050, 0.7, 1.0, 0)
zasca(3050, 0.6, 1, 0.5, 0)
tajo(3060, 0.62, 1.1, 2)
zasca(3060, 0.9, 1, 0.7, 2)
mete(3040, pitch(RUG2, 1.35), 0.38)
mete(3064, pitch(RUG2, 1.15), 0.34)
tapa(3084, agua(1.15, 33), 0.08, 0.16)
mete(3092, juego('zap', 0.9, 0.35))
tajo(3108, 0.7, 0.9, 1)
zasca(3108, 0.5, 1, 0.45, 1)
tajo(3120, 0.6, 1.1, 0)
zasca(3120, 0.9, 1, 0.7, 3)
mete(3122, MA[1], 0.3)
bola(3150, 3180, 0.75)
estalla(3180, 1.3, 0.85, 0.8)
mete(3166, juego('holy', 0.6, 0.25))
mete(3196, juego('hit', 0.8, 0.5))
mete(3200, AC[1], 0.10)
bola(3210, 3240, 0.75)
estalla(3240, 1.3, 0.85, 0.7)
mete(3228, pitch(RUG2, 0.7), 0.5)
mete(3240, juego('para_naranja', 0.8, 0.5))
mete(3258, juego('parry', 0.85, 0.45))
tajo(3276, 0.62, 0.9, 2)
tajo(3284, 0.7, 0.9, 1)
zasca(3284, 0.5, 1, 0.42, 1)
tajo(3292, 0.62, 1.0, 0)
zasca(3292, 0.6, 1, 0.5, 2)
tajo(3300, 0.55, 1.1, 2)
zasca(3300, 0.9, 1, 0.7, 0)
mete(3301, juego('thud', 0.5, 0.7))
tapa(3324, viento(1.7, 27, (400, 1500)), 0.1, 0.22)
mete(3334, juego('zap', 0.8, 0.5))
mete(3332, pitch(RUG, 0.9), 0.4)
tajo(3351, 0.6, 1.0, 1)
zasca(3351, 0.6, 1, 0.5, 2)
tajo(3360, 0.5, 1.1, 0)
zasca(3360, 1.1, 1, 0.8, 1)
mete(3361, MA[0], 0.35)
tajo(3369, 0.65, 1.0, 2)
zasca(3369, 0.7, 1, 0.55, 3)
bola(3420, 3450, 0.9)
estalla(3450, 1.6, 1.0, 0.62)
mete(3456, RUG, 0.5)
mete(3508, RUG, 0.85)
mete(3508, juego('roar', 0.6, 0.6))
moneda(3512, 1.1, 0.3)
moneda(3518, 1.2, 0.25)
zasca(3540, 1.8, 0.8, 1.0, 0)
mete(3540, juego('boom', 0.5, 1.0))
mete(3540, juego('thud', 0.45, 0.9))
mete(3541, MA[2], 0.4)
mete(3544, pitch(RUG2, 0.6), 0.3)
mete(3608, GRITO, 0.30)
mete(3612, juego('cheer', 1.0, 0.5))
mete(3640, GRITO3, 0.22)
mete(3654, juego('fanfare', 1.0, 0.32))
mete(3676, juego('cheer', 0.85, 0.4))
# ═════════ 9 · el acero
tapa(3716, fuego(4.1, 14), 0.2, 0.12)
for i, f in enumerate((3720, 3735, 3765, 3780, 3795, 3825, 3840, 3855, 3870, 3885)):
    martillo(f, [1, 1.12, 1, 0.94, 1.12, 1, 0.94, 1, 1.12, 1][i], 0.34 if f % 30 else 0.42)
clic(3750, 0.9)
mete(3751, AC[0], 0.10)
clic(3810, 1.0)
moneda(3811, 0.95, 0.35)
martillo(3811, 0.9, 1.0)
mete(3811, juego('sparks', 1, 0.45))
mete(3813, juego('hiss', 1, 0.35))
mete(3835, juego('hiss', 0.8, 0.25))
for i, f in enumerate(np.arange(3842, 3898, 14.5)):
    mete(f, juego('tac', 1.5, 0.3), 0.16, 0.3)
mete(3840, silbo(0.22, 500, 3000, (0, 0.4), 12), 0.18)
clic(3903, 0.9)
mete(3904, papel(0.3, 31), 0.22)
mete(3912, AC[1], 0.12)
mete(3935, juego('shimmer', 1.2, 0.18))
# ═════════ 10 · el asalto
tapa(3950, sordo(4.4, 26, 5), 0.5, 0.26)
tapa(3955, fuego(1.6, 18, 0.4), 0.3, 0.04)
for f in (3990, 4020):
    corazon(f, 0.5)
tapa(4046, grillos(2.0, 3), 0.25, 0.020)
tapa(4046, viento(2.6, 35, (180, 560)), 0.3, 0.14)
tapa(4050, fuego(2.5, 19, 1.4), 0.3, 0.10)
for i, f in enumerate(np.arange(4056, 4152, 11)):
    mete(f, PA[i % 4], 0.10 + 0.02 * i, -0.4 + 0.05 * i)
mete(4070, pitch(juego('chain', 0.9, 0.3), 1), 0.4, -0.3)
mete(4096, juego('chain', 1.1, 0.2), 1, -0.1)
mete(4110, lp(juego('horn', 0.62, 1.0), 900), 0.40, -0.4)
for f, g in ((4154, 0.65), (4170, 0.8), (4185, 1.0)):
    zasca(f, 0.8, 0.4, 0.62 * g, 1)
    mete(f, MA[1], 0.42 * g)
    mete(f, juego('thud', 0.55, 0.9 * g))
    mete(f, juego('boom', 0.6, 0.45 * g))
    mete(f + 2, juego('chain', 0.7, 0.2 * g))
    mete(f + 3, juego('creak', 0.6, 0.2))
zasca(4200, 1.6, 1.1, 1.0, 0)
mete(4200, MA[0], 0.65)
mete(4202, MA[2], 0.5)
mete(4200, juego('boom', 0.7, 0.8))
mete(4200, bramido(2.2, (28, 40, 47), 4.5, 3000, 11), 0.42)
mete(4204, GRITO, 0.40)
for i, f in enumerate(np.arange(4208, 4340, 9)):
    mete(f, PA[i % 4], 0.18)
mete(4262, GRITO2, 0.30)
mete(4300, GRITO3, 0.26)
mete(4320, AC[0], 0.20, 0.3)
mete(4330, AC[2], 0.18, -0.3)
for i in range(7):
    mete(
        4352 + i * 5 + r.uniform(-1, 1),
        juego('arrow', r.uniform(0.85, 1.3), 0.34),
        1,
        r.uniform(-0.8, 0.8),
    )
mete(4358, juego('hit', 0.9, 0.4))
mete(4366, juego('swing', 1.1, 0.4))
mete(4372, juego('para_azul', 1.25, 0.4))
clic(4388, 1.0)
escudo(4390, 0.8)
mete(4398, silbo(0.24, 250, 2600, (-0.8, 0.5), 18, 0.8), 0.7)
zasca(4410, 1.1, 1.1, 0.9, 2)
mete(4410, juego('parry', 0.8, 0.75))
mete(4411, juego('shimmer', 0.7, 0.4))
mete(4432, juego('hit', 0.8, 0.4))
mete(4446, juego('arrow', 1, 0.4))
mete(4474, juego('zap', 0.9, 0.3))
mete(4486, juego('holy', 0.9, 0.4))
estalla(4500, 1.1, 0.85, 0.8)
mete(4500, juego('holy', 0.75, 0.6))
mete(4500, juego('bell', 0.7, 0.3))
mete(4518, juego('parry', 0.9, 0.45))
bola(4536, 4560, 0.7)
estalla(4560, 1.4, 0.95, 0.7)
mete(4562, GRITO2, 0.24)
mete(4580, juego('hiss', 0.8, 0.25))
tajo(4596, 0.62, 1.0, 1)
zasca(4596, 0.5, 1, 0.45, 1)
mete(4600, juego('holy', 1.1, 0.35))
tajo(4620, 0.55, 1.1, 0)
zasca(4620, 1.0, 1, 0.75, 2)
mete(4636, juego('arrow', 0.9, 0.4))
mete(4642, juego('arrow', 1.1, 0.4))
mete(4656, juego('zap', 0.8, 0.4))
mete(4668, silbo(0.2, 600, 6000, semilla=19), 0.4)
estalla(4680, 1.2, 0.9, 0.85)
mete(4680, juego('para_naranja', 0.8, 0.4))
[mete(4684 + 3 * i, juego('arrow', 0.8 + 0.07 * i, 0.36), 1, -0.5 + 0.2 * i) for i in range(6)]
tajo(4740, 0.5, 1.2, 2)
zasca(4740, 1.4, 1, 0.95, 0)
mete(4741, MA[0], 0.5)
mete(4742, juego('boom', 0.6, 0.7))
mete(4722, juego('zap', 0.7, 0.35))
mete(4772, juego('para_azul', 1.25, 0.45))
clic(4800, 1.0)
escudo(4801, 0.85)
mete(4790, silbo(0.34, 250, 2600, (-0.8, 0.4), 20, 0.75), 0.75)
zasca(4810, 1.2, 1.1, 0.95, 3)
mete(4810, juego('parry', 0.8, 0.7))
zasca(4830, 1.0, 1, 0.75, 1)
mete(4830, juego('boom', 0.7, 0.6))
mete(4832, juego('shimmer', 0.7, 0.4))
mete(4834, GRITO2, 0.2)
zasca(4860, 1.4, 1.0, 0.9, 0)
mete(4862, juego('arrow', 0.9, 0.3))
mete(4880, juego('thud', 1.0, 0.95), 1.0)
mete(4880, MA[2], 0.30)
mete(4881, brindis(0.8, 4), 0.22)
mete(4890, juego('cheer', 1.0, 0.7))
mete(4892, GRITO3, 0.34)
mete(4898, juego('cheer', 0.84, 0.5))
[
    moneda(4890 + d, k, 0.45, p)
    for d, k, p in ((0, 1, 0.2), (5, 1.12, -0.2), (30, 0.94, 0.3), (34, 1.1, -0.1))
]
mete(4906, brindis(1, 5), 0.2, -0.3)
mete(4921, brindis(1.1, 6), 0.2, 0.3)
# ═════════ 11 · amanece
tapa(4944, pajaros(1.9, 8, 13), 0.3, 0.10)
mete(4950, juego('dawn', 1.0, 0.30))
tapa(4944, viento(1.8, 36, (260, 800)), 0.4, 0.06)
# ═════════ 12 · los vecinos
tapa(5030, viento(1.7, 37, (300, 900)), 0.3, 0.07)
[
    mete(f, alas(0.9, i, 10 + i), 0.34, p)
    for i, (f, p) in enumerate(((5040, -0.6), (5062, 0.5), (5084, 0.7), (5104, -0.4)))
]
[
    mete(f, arrullo(0.6, 300 + 30 * i, i), 0.11, p)
    for i, (f, p) in enumerate(((5046, -0.3), (5074, 0.3), (5098, -0.1)))
]
clic(5070, 0.9)
mete(5071, papel(0.3, 41), 0.16)
mete(5122, silbo(0.4, 350, 3200, (-0.7, 0.7), 21), 0.36)
mete(5160, juego('open', 0.85, 0.6))
mete(5160, juego('creak', 0.8, 0.25))
mete(5162, MA[1], 0.10)
tapa(5160, murmullo(1.6, 7, 24), 0.2, 0.15)
tapa(5246, agua(2.65, 41), 0.1, 0.15)
tapa(5246, viento(2.65, 38, (200, 640)), 0.2, 0.09)
mete(5252, juego('thunder', 0.9, 0.22))
mete(5306, brindis(1.0, 8), 0.30)
mete(5310, juego('cheer', 1.15, 0.20))
mete(5366, brindis(1.1, 9), 0.18)
mete(5400 - 45, sube(0.75, 300, 8000, 17), 0.30)
# ═════════ 13 · todo a la vez
zasca(5400, 1.5, 1.1, 1.0, 1)
mete(5400, juego('cheer', 1, 0.6))
mete(5402, GRITO3, 0.3)
moneda(5400, 1, 0.4)
moneda(5422, 1.1, 0.5)
mete(5423, brindis(1, 10), 0.2)
clic(5468, 1.0)
mete(5468, juego('depart', 1.05, 0.45))
zasca(5460, 0.4, 1, 0.45, 2)
bola(5478, 5494, 0.6)
estalla(5494, 1.3, 0.95, 0.72)
mete(5490, pitch(RUG2, 1.3), 0.4)
clic(5533, 1.0)
moneda(5534, 0.95, 0.5)
moneda(5538, 1.1, 0.4)
obra(5520, 1, 0.9, 1)
for f, k in ((5550, 1), (5565, 1.12)):
    zasca(f, 0.6, 1, 0.6, int(f) % 4)
    [
        moneda(f + d, k * q, 0.55, pan)
        for d, q, pan in ((0, 1, -0.2), (3, 1.12, 0.2), (6, 0.94, 0), (10, 1.2, 0.35))
    ]
tapa(5576, agua(0.62, 43), 0.05, 0.30)
mete(5580, juego('thunder', 1.0, 0.7))
zasca(5580, 0.7, 0.5, 0.55, 2)
bola(5600, 5616, 0.6)
estalla(5616, 1.3, 0.95, 0.75)
mete(5610, pitch(RUG, 0.9), 0.5)
clic(5647, 1.0)
martillo(5648, 1, 0.9)
mete(5648, juego('sparks', 1, 0.5))
zasca(5640, 0.4, 1, 0.45, 3)
estalla(5672, 1.4, 1.0, 0.68)
mete(5674, GRITO2, 0.3)
estalla(5704, 1.3, 0.95, 0.78)
mete(5706, juego('splash', 0.8, 0.4))
for i, l in enumerate((9, 19, 24)):
    obra(5730 + l, 0.9 + 0.1 * i, 1.1, i)
    zasca(5730 + l, 0.6, 0.8, 0.5, i)
for i, f in enumerate((5760, 5775, 5790, 5805, 5820, 5835)):
    zasca(f, 0.8 + 0.12 * i, 1.1, 0.75 + 0.04 * i, i)
    mete(f - 8, silbo(0.15, 700, 6000, (-0.8, 0.8) if i % 2 else (0.8, -0.8), 60 + i), 0.34)
mete(5760, juego('boom', 0.7, 0.8))
mete(5775, juego('hiss', 1, 0.5))
mete(5775, juego('boom', 1.5, 0.3))
mete(5790, juego('boom', 0.8, 0.8))
tajo(5805, 0.5, 1.2, 1)
tajo(5820, 0.55, 1.2, 0)
mete(5835, juego('boom', 0.6, 1.0))
mete(5836, RUG, 0.6)
pon(FX, F(5760), sube(88 / 60, 300, 11000, 13, True, (6, 30)), 0.45)
rv = alreves(golpe(1.2, 1.4, 33))
k = int(0.48 * SR)
pon(FX, F(5880) - 0.48, rv[-k:] * np.linspace(0, 1, k)[:, None] ** 2.4, 0.6)
# ═════════ 14 · el nombre
zasca(5880, 2.0, 1.2, 1.0, 2)
mete(5880, juego('impact', 0.6, 0.8))
mete(5880, MA[2], 0.35)
mete(5880, bramido(2.8, (26, 38, 45), 4, 2600, 15), 0.40)
mete(5895, juego('thud', 0.9, 0.7))
mete(5895, MA[1], 0.25)
zasca(5895, 0.5, 0.7, 0.35, 1)
mete(5910, juego('build', 0.9, 0.7))
mete(5910, juego('thud', 0.7, 0.6))
mete(5950, juego('shimmer', 1, 0.28))
# ═════════ 15 · el gato
ron = lambda k, g: lp(
    juego('purr', k, g), 1500
)  # (el del juego lleva chasquidos arriba; se quedan fuera)
tapa(6090, fuego(5.4, 26), 0.6, 0.12)
tapa(6100, murmullo(5.0, 9, 9), 0.8, 0.03)
for i, f in enumerate((6240, 6270, 6300)):
    clic(f, 0.55, 1.1)
    mete(f + 2, ron(1 + 0.05 * i, 0.42))
    mete(f + 1, juego('shimmer', 1.5 + 0.1 * i, 0.10))
mete(6206, ron(0.95, 0.22))
mete(6338, ron(1.0, 0.30))
mete(6303, juego('squeak', 1.25, 0.09))

for f, g in (
    (2190, 0.55),
    (2640, 0.7),
    (2850, 0.45),
    (2970, 0.45),
    (3450, 0.6),
    (3540, 0.8),
    (4200, 0.7),
    (4560, 0.45),
    (4740, 0.5),
    (4860, 0.5),
    (5400, 0.6),
    (5880, 0.8),
):
    t = tt(1.7)
    b = (
        np.sin(2 * np.pi * np.cumsum(36 + 40 * np.exp(-t / 0.42)) / SR)
        * np.exp(-t / 0.55)
        * (1 - np.exp(-t / 0.01))
    )
    pon(FX, F(f), sat(b, 1.7), g)
FX = hp(FX, 34)
np.savez(D + 'gameplay_efectos.npz', fx=FX.astype(np.float32), amb=AMB.astype(np.float32))
print(
    'efectos', round(time.time() - t00), 's', np.abs(FX).max().round(2), np.abs(AMB).max().round(2)
)
