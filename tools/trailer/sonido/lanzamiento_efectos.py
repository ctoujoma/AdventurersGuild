"""Efectos del vídeo de lanzamiento, colocados fotograma a fotograma → sonido/lanzamiento_efectos.npz (con sala, y ambientes)."""

import time
from herramientas import *
from lanzamiento_planos import EDL

t00 = time.time()
r = np.random.default_rng(77)

# ═════════ A · la dragona
pon(AMB, 0, viento(3.3, 8), 0.50)
pon(AMB, 0, sordo(3.05), 0.55)
zasca(0, 1.1, 0.8, 0.85)
mete(0, bramido(2.0, (26, 38, 45), 3.5, 2400, 5), 0.62)
mete(20, silbo(0.3, 400, 3800), 0.35)
zasca(25, 0.6, 0.7, 0.42, 2)
mete(27, AC[0], 0.10)
mete(41, silbo(0.36, 300, 2600, (0.8, -0.8)), 0.4)
zasca(50, 1.2, 0.8, 0.8, 1)
mete(50, RUG, 0.80)
mete(50, juego('roar', 0.75, 0.6))
mete(50, bramido(1.6, (27, 39, 46), 4, 2000, 6), 0.42)
mete(100 - 6, silbo(0.2, 500, 5000), 0.3)
zasca(103, 1.3, 1.0, 0.95, 3)
mete(103, juego('boom', 0.8, 0.8))
mete(103, juego('boom', 1.3, 0.35))
zasca(125, 0.7, 0.9, 0.55, 2)
for i in range(16):
    mete(
        125 + r.uniform(0, 24),
        juego('arrow', r.uniform(0.8, 1.35), r.uniform(0.15, 0.42)),
        1,
        r.uniform(-0.9, 0.9),
    )
zasca(150, 0.8, 1.2, 0.6, 1)
mete(150, juego('shimmer', 1.2, 0.35))
mete(150, juego('zap', 0.8, 0.4))
mete(152, juego('sparks', 1.3, 0.3))
mete(162, juego('zap', 1.0, 0.4))
zasca(162, 0.6, 1.0, 0.5, 2)
mete(162, sube(13 / 60, 600, 8000, 7, False), 0.4)
zasca(170, 1.5, 1.3, 1.0, 0)
mete(170, bramido(1.8, (26, 38, 44, 45), 4.5, 3400, 7), 0.6)
mete(170, juego('impact', 0.7, 0.6))

# ═════════ B · la herencia
pon(
    AMB,
    F(186),
    agua(7.2)
    * np.minimum(1, np.arange(int(7.2 * SR)) / (0.9 * SR))[:, None]
    * np.minimum(1, (int(7.2 * SR) - np.arange(int(7.2 * SR))) / (0.5 * SR))[:, None],
    0.14,
)
pon(AMB, F(200), viento(6.7, 21, (180, 600)), 0.10)
mete(250, juego('thunder', 0.9, 0.62))
mete(251, lp(golpe(1.5, 0.3, 9), 380), 0.34)
mete(262, juego('thunder', 0.7, 0.34))
pon(AMB, F(400), fuego(3.4, 6), 0.075)
mete(416, juego('creak', 0.8, 0.16))
mete(550, juego('thunder', 1.05, 0.5))
mete(551, lp(golpe(1.4, 0.3, 12), 300), 0.26)

# ═════════ C · crece
G = [0, 12, 25, 37, 50, 62, 75, 87, 100, 109, 118, 125, 134, 143, 150, 159, 168, 175]
for k, l in enumerate(G):
    u = k / 17
    mete(600 + l, MA[k % 3], 0.24 + 0.10 * u, r.uniform(-0.5, 0.5))
    mete(600 + l, juego('build', 0.8 + 0.25 * u, 0.40))
    mete(600 + l, juego('thud', 0.8, 0.5))
    mete(600 + l - 7, silbo(0.16, 300, 2200 + 2500 * u), 0.20)
    if k in (0, 8, 11, 14):
        zasca(600 + l, 0.8, 0.6, 0.5, k)
zasca(775, 1.4, 1.0, 0.95, 1)
mete(775, juego('chain', 0.8, 0.25))
pon(FX, F(600), sube(175 / 60, 250, 7000, 6), 0.34)
mete(
    778,
    alreves(golpe(1.0, 1.5, 14))[-int(0.37 * SR) :]
    * np.linspace(0, 1, int(0.37 * SR))[:, None] ** 2,
    0.55,
)

# ═════════ D · la casa llena
zasca(800, 1.2, 1.1, 0.9, 2)
mete(794, silbo(0.5, 300, 5200, (0, 0), 9, 0.35), 0.5)
mete(806, juego('cheer', 1.0, 0.55))
mete(808, GRITO3, 0.16)
mete(806, juego('cheer', 0.84, 0.4))
mete(815, juego('coin', 1.0, 0.25))
mete(850, juego('cheer', 1.12, 0.3))
for i in range(8):
    mete(
        900 + 25 * i - 9 if i else 890,
        silbo(0.26, 500, 5600, (-0.9, 0.9) if i % 2 else (0.9, -0.9), 30 + i, 0.6),
        0.55,
    )
for f, n, k, g in (
    (900, 'hammer', 1, 0.6),
    (900, 'sparks', 1, 0.3),
    (912, 'hammer', 1.05, 0.4),
    (925, 'hiss', 1, 0.5),
    (925, 'boom', 1.5, 0.25),
    (950, 'burbujas', 1, 0.6),
    (950, 'splash', 1.2, 0.25),
    (975, 'chain', 1.1, 0.4),
    (975, 'shimmer', 1.2, 0.35),
    (1000, 'coin', 1, 0.55),
    (1004, 'coin', 1.12, 0.5),
    (1008, 'coin', 0.94, 0.5),
    (1013, 'coin', 1.2, 0.4),
    (1025, 'parry', 1, 0.6),
    (1025, 'swing', 1, 0.4),
    (1037, 'parry', 1.12, 0.6),
    (1037, 'swing', 1.1, 0.4),
    (1050, 'holy', 1, 0.5),
    (1050, 'bell', 1, 0.3),
    (1075, 'shimmer', 1, 0.45),
):
    mete(f, juego(n, k, g))
for i in range(8):
    zasca(900 + 25 * i, 0.2, 1.0, 0.34, i)
zasca(1100, 0.9, 0.7, 0.6, 3)
mete(1100, juego('horn', 0.9, 0.35))
for i in range(8):
    mete(1100 + i * 12.5, PA[i % 4], 0.13)
mete(1112, AC[1], 0.09, -0.4)
mete(1137, AC[2], 0.08, 0.4)
mete(1200 - 60, sube(1.0, 400, 9000, 8), 0.42)
mete(1200 - 16, silbo(0.28, 500, 4000, (0, 0), 12, 0.9), 0.4)

# golpes de cada plano de pelea
ESP = {
    'K0': [
        (0, RUG, 0.75),
        (0, juego('roar', 0.7, 0.5), 1),
        (0, llama(0.5, 51), 0.4),
        (24, llama(0.35, 52), 0.3),
    ],
    'K3': [
        (0, juego('zap', 0.8, 0.6), 1),
        (1, juego('thunder', 1.4, 0.4), 1),
        (12, juego('sparks', 1, 0.35), 1),
    ],
    'G4': [
        (0, silbo(0.17, 200, 1500, (-0.5, 0.3), 61, 0.8), 0.8),
        (0, RUG2, 0.35),
        (8, juego('boom', 0.6, 0.95), 1),
        (8, juego('thud', 0.5, 0.9), 1),
        (8, MA[0], 0.5),
    ],
    'N1': [
        (0, silbo(0.17, 200, 1500, (0.5, -0.3), 62, 0.8), 0.8),
        (0, pitch(RUG2, 0.85), 0.4),
        (8, juego('boom', 0.55, 0.95), 1),
        (8, juego('thud', 0.45, 0.9), 1),
        (8, MA[2], 0.5),
    ],
    'N2': [
        (0, llama(0.1, 53), 0.6),
        (3, juego('boom', 0.8, 0.9), 1),
        (6, juego('holy', 1.1, 0.4), 1),
    ],
    'K1': [
        (0, juego('shimmer', 1.3, 0.4), 1),
        (1, juego('sparks', 1.4, 0.45), 1),
        (2, juego('para_azul', 1.2, 0.4), 1),
        (6, RUG2, 0.35),
    ],
    'T1': [
        (0, juego('swing', 0.55, 0.8), 1),
        (1, juego('hit', 0.7, 0.6), 1),
        (1, AC[1], 0.18),
        (10, juego('swing', 0.9, 0.4), 1),
    ],
    'G1': [
        (0, llama(0.1, 54), 0.5),
        (1, juego('boom', 0.7, 0.95), 1),
        (14, juego('zap', 0.7, 0.5), 1),
        (14, juego('thunder', 1.5, 0.35), 1),
    ],
    'K2': [(i * 2.1, juego('arrow', 0.8 + 0.06 * i, 0.42), 1) for i in range(10)]
    + [(4, RUG2, 0.3)],
    'T2': [(0, llama(0.08, 55), 0.5), (1, juego('boom', 0.75, 0.9), 1)],
    'G3': [
        (0, juego('holy', 0.8, 0.65), 1),
        (2, juego('thud', 0.5, 0.8), 1),
        (2, juego('bell', 0.7, 0.3), 1),
    ],
    'K4': [
        (0, juego('swing', 0.55, 0.8), 1),
        (2, juego('hit', 0.65, 0.7), 1),
        (2, AC[0], 0.18),
        (5, RUG2, 0.45),
    ],
    'J1': [(0, RUG, 0.75), (0, juego('roar', 0.62, 0.5), 1)],
    'J2': [
        (0, juego('zap', 0.8, 0.55), 1),
        (0, juego('thunder', 1.5, 0.3), 1),
        (10, juego('sparks', 1, 0.3), 1),
    ],
    'J3': [(0, juego('para_azul', 0.8, 0.4), 1), (10, juego('holy', 1, 0.5), 1)],
    'S1': [
        (0, juego('shimmer', 1.4, 0.4), 1),
        (0, juego('sparks', 1.4, 0.4), 1),
        (0, juego('para_azul', 1.3, 0.3), 1),
    ],
    'S2': [(5, juego('boom', 0.8, 0.8), 1), (0, llama(0.12), 0.6)],
    'B1': [(0, juego('swing', 0.7, 0.6), 1), (3, juego('hit', 0.8, 0.6), 1), (3, AC[2], 0.14)],
    'B2': [(0, juego('zap', 0.9, 0.55), 1), (8, juego('boom', 0.85, 0.75), 1), (14, RUG2, 0.5)],
    'C1': [
        (0, silbo(0.2, 600, 6000), 0.5),
        (6, juego('boom', 0.85, 0.8), 1),
        (6, juego('para_naranja', 0.8, 0.3), 1),
    ],
    'C3': [(0, juego('swing', 0.6, 0.7), 1), (2, juego('hit', 0.7, 0.6), 1), (2, AC[0], 0.16)],
    'R1': [
        (0, silbo(0.4, 250, 3000, (0.8, -0.8), 41, 0.3), 0.7),
        (0, juego('swing', 0.55, 0.7), 1),
        (0, GRITO2, 0.10),
    ],
    'R2': [(0, juego('zap', 0.7, 0.5), 1), (5, juego('hit', 0.7, 0.5), 1)],
    'B4': [(1, juego('boom', 0.8, 0.85), 1)],
    'H3': [(0, juego('zap', 0.75, 0.6), 1), (0, juego('thunder', 1.6, 0.4), 1)],
    'A4': [(0, juego('shimmer', 1.2, 0.4), 1), (0, juego('zap', 0.7, 0.5), 1)],
    'S4': [(1, juego('boom', 0.75, 0.95), 1), (4, RUG2, 0.5)],
    'R3': [(i * 2.3, juego('arrow', 0.8 + 0.07 * i, 0.4), 1) for i in range(9)]
    + [(0, juego('zap', 1.2, 0.3), 1)],
    'B3': [(0, juego('holy', 0.9, 0.6), 1), (0, juego('bell', 0.8, 0.3), 1)],
    'H2': [(0, juego('para_azul', 0.75, 0.55), 1), (0, juego('shimmer', 0.8, 0.35), 1)],
    'C2': [
        (0, juego('swing', 0.8, 0.6), 1),
        (6, juego('swing', 1, 0.5), 1),
        (10, juego('parry', 0.9, 0.4), 1),
    ],
    'D4': [(0, juego('para_azul', 0.9, 0.4), 1), (8, juego('boom', 0.8, 0.85), 1)],
    'S3': [(0, juego('sparks', 1.3, 0.4), 1), (0, juego('shimmer', 1.5, 0.4), 1)],
    'C4': [(4, juego('holy', 0.8, 0.6), 1), (4, juego('thud', 0.6, 0.6), 1)],
}
for x in EDL:
    if x['tipo'] != 'p' or x['a'] < 1200 or x['a'] >= 3000:
        continue
    for i, (k, amp) in enumerate(x.get('golpes', [])):
        zasca(x['a'] + k, 0.12 + amp / 60, 1.0, 0.26 + amp / 60, x['a'] // 25 + i)
    for k, s, g in ESP.get(x['id'], []):
        mete(x['a'] + k, s, g)
mete(1350, juego('holy', 1, 0.5))
pon(FX, F(1386) - 0.5, llama(0.5, 14), 0.55)
mete(1387, juego('boom', 0.75, 0.95))
zasca(1387, 1.4, 1.1, 0.8, 1)
mete(1575, RUG, 0.4)
mete(1587, juego('hit', 0.6, 0.6))
mete(1590, silbo(0.18, 900, 200, (0, 0), 44, 0.8), 0.4)

# ═════════ E · silencio
pon(AMB, F(1600), fuego(3.35, 16), 0.11)
pon(AMB, F(1612), sordo(3.25, 26, 5), 0.30)
pon(AMB, F(1600), viento(3.4, 33, (160, 480)), 0.09)
mete(1622, juego('creak', 0.7, 0.10), 1, 0.5)
mete(1762, lp(juego('horn', 0.62, 1.0), 700), 0.55, -0.4)
mete(1766, lp(juego('horn', 0.62, 1.0), 420), 0.30, 0.5)

# ═════════ F · vienen
pon(AMB, F(1790), agua(4.2, 22), 0.10)
pon(AMB, F(1800), sordo(3.4, 26, 7), 0.42)
for i, f in enumerate(np.arange(1800, 2000, 12.5)):
    mete(f, PA[i % 4], (0.36 if i % 2 == 0 else 0.20) * (0.75 + 0.5 * i / 16))
for f in (1812, 1851, 1888, 1931, 1969):
    mete(f, juego('chain', r.uniform(0.85, 1.1), 0.16), 1, r.uniform(-0.6, 0.6))
mete(1800, bramido(2.2, (26, 38), 3, 900, 9, 0.35), 0.34)
mete(1900, juego('thunder', 0.85, 0.75))
mete(1901, golpe(1.4, 0.5, 21), 0.42)
mete(1900, bramido(2.2, (27, 39, 46), 3.5, 1500, 10), 0.42)
for f, i, p in ((2006, 0, -0.5), (2019, 1, 0.1), (2031, 2, 0.55)):
    mete(f, AC[i], 0.20, p)
for f, g in ((2050, 0.8), (2075, 1.0)):
    zasca(f, 1.0, 0.5, 0.72 * g, 1)
    mete(f, MA[1], 0.42 * g)
    mete(f, juego('thud', 0.55, 0.9 * g))
    mete(f, juego('boom', 0.6, 0.5 * g))
    mete(f + 2, juego('chain', 0.7, 0.2 * g))
    mete(f, juego('creak', 0.6, 0.2))
mete(2100 - 21, sube(0.35, 500, 9000, 11, False), 0.4)
zasca(2100, 1.6, 1.2, 1.0, 0)
mete(2100, MA[0], 0.6)
mete(2102, MA[2], 0.5)
mete(2100, juego('boom', 0.7, 0.8))
mete(2100, bramido(2.6, (26, 38, 45), 4.5, 3200, 11), 0.55)
mete(2103, GRITO, 0.42)
mete(2106, juego('cheer', 0.62, 0.4))
for i in range(12):
    mete(2110 + i * 8.33, PA[i % 4], 0.22)
mete(2175, AC[0], 0.22, 0.3)
mete(2181, AC[2], 0.18, -0.3)
zasca(2175, 0.6, 0.8, 0.45, 2)
zasca(2200, 1.0, 0.8, 0.7, 3)
mete(2200, GRITO3, 0.40)
for i in range(6):
    mete(2200 + i * 8.33, PA[(i + 1) % 4], 0.28)
zasca(2250, 1.0, 1.1, 0.72, 1)
for i in range(12):
    mete(
        2250 + r.uniform(0, 16), juego('arrow', r.uniform(0.75, 1.3), 0.42), 1, r.uniform(-0.9, 0.9)
    )
for f in (2251, 2258, 2267):
    mete(f, juego('zap', r.uniform(0.8, 1.2), 0.40), 1, r.uniform(-0.5, 0.5))
mete(2275, juego('parry', 0.9, 0.5))
zasca(2275, 0.5, 1.0, 0.4, 2)
mete(2301, juego('para_azul', 0.65, 0.7))
mete(2301, juego('shimmer', 0.7, 0.45))
zasca(2301, 1.2, 0.7, 0.85, 2)
mete(2325, juego('hit', 0.8, 0.5))
zasca(2325, 0.5, 1.0, 0.4, 0)
for f, n, k in (
    (2350, 'parry', 1),
    (2350, 'hit', 0.8),
    (2375, 'parry', 0.85),
    (2375, 'hit', 0.7),
    (2475, 'parry', 1.1),
    (2475, 'hit', 0.75),
    (2625, 'hit', 0.75),
    (2625, 'parry', 0.9),
    (2700, 'hit', 0.7),
    (2775, 'parry', 1),
    (2775, 'hit', 0.8),
    (2875, 'zap', 1.1),
    (2875, 'arrow', 0.9),
    (2975, 'hit', 0.7),
    (2975, 'parry', 0.95),
):
    mete(f, juego(n, k, 0.55))
    zasca(f, 0.3, 1.0, 0.40, f // 25)
mete(2350, juego('swing', 0.8, 0.5))
mete(2375, juego('swing', 0.9, 0.5))
mete(2360, GRITO2, 0.18)
pon(FX, F(2450) - 50 / 60, llama(50 / 60, 13), 0.85)
mete(2400, juego('zap', 0.6, 0.4))
zasca(2450, 1.7, 1.1, 1.0, 3)
mete(2450, juego('boom', 0.65, 1.0))
mete(2452, GRITO2, 0.30)
pon(FX, F(2525) - 0.4, llama(0.4, 15), 0.7)
zasca(2525, 1.6, 1.1, 0.95, 0)
mete(2525, juego('boom', 0.7, 0.95))
mete(2500, juego('swing', 0.7, 0.5))
zasca(2500, 0.7, 1, 0.5, 1)
mete(2527, GRITO2, 0.25)
pon(FX, F(2575) - 0.4, llama(0.4, 17), 0.6)
zasca(2575, 1.5, 1.1, 0.9, 2)
mete(2575, juego('boom', 0.72, 0.9))
mete(2550, juego('parry', 0.9, 0.5))
zasca(2550, 0.7, 1, 0.5, 3)
mete(2600 - 42, sube(0.7, 400, 9000, 12), 0.36)

# ═════════ G · todo a la vez
mete(2600, bramido(2.4, (28, 40, 47), 4.5, 3000, 12), 0.45)
mete(2825, juego('cheer', 1, 0.5))
mete(2827, juego('coin', 1, 0.3))
mete(2800, bramido(2.0, (28, 40, 47), 4.5, 2600, 13), 0.34)
for k in range(8):
    zasca(3000 + 12.5 * k, 0.18 + 0.05 * k, 1.1, 0.50 + 0.05 * k, k)
    mete(
        3000 + 12.5 * k, silbo(0.14, 700, 6000, (-0.8, 0.8) if k % 2 else (0.8, -0.8), 60 + k), 0.28
    )
for f, x, g in (
    (3000, RUG2, 0.5),
    (3025, pitch(RUG2, 1.2), 0.4),
    (3050, GRITO2, 0.18),
    (3062, RUG, 0.45),
    (3075, AC[1], 0.2),
    (3087, RUG, 0.7),
):
    mete(f, x, g)
pon(FX, F(3000), sube(100 / 60, 300, 11000, 13, True, (6, 30)), 0.55)
# el aire contenido
pon(AMB, F(3100), viento(1.7, 40, (300, 1100)), 0.16)
pon(FX, F(3100), lp(golpe(1.8, 0.4, 31), 240), 0.55)
pon(AMB, F(3100), sordo(1.62, 28, 11), 0.26)
for i in range(9):
    mete(
        3118 + i * 7 + r.uniform(-2, 2),
        pitch(juego('arrow', 0.8, 0.5), 0.55),
        0.24,
        r.uniform(-0.8, 0.8),
    )
mete(3100, pitch(juego('shimmer', 1, 0.6), 0.5), 0.30)
rv = alreves(golpe(1.2, 1.4, 33))
k = int(0.9 * SR)
pon(FX, F(3200) - 0.9, rv[-k:] * np.linspace(0, 1, k)[:, None] ** 2.6, 0.8)
pon(FX, F(3200) - 0.45, sube(0.45, 500, 12000, 14, True, (12, 34)), 0.35)
zasca(3200, 2.0, 1.3, 1.0, 0)
zasca(3206, 1.8, 1.0, 0.85, 1)
mete(3200, juego('boom', 0.5, 1.0))
mete(3206, juego('boom', 0.7, 0.8))
mete(3200, bramido(2.6, (28, 40, 47, 52), 5, 3800, 14), 0.62)
mete(3206, RUG, 0.55)
mete(3200, juego('thunder', 0.8, 0.5))

# ═════════ H · el nombre
k = int(0.35 * SR)
pon(FX, F(3300) - 0.35, rv[-k:] * np.linspace(0, 1, k)[:, None] ** 2.2, 0.6)
zasca(3300, 1.9, 1.2, 1.0, 2)
mete(3300, juego('impact', 0.6, 0.8))
mete(3300, MA[2], 0.35)
mete(3300, bramido(2.8, (26, 38, 45), 4, 2600, 15), 0.40)
mete(3312, juego('thud', 0.9, 0.6))
mete(3312, MA[1], 0.2)
mete(3325, juego('build', 0.9, 0.6))
mete(3325, juego('thud', 0.7, 0.5))
mete(3362, juego('shimmer', 1, 0.28))
pon(AMB, F(3470), fuego(2.15, 26), 0.12)
mete(3500, juego('purr', 1, 0.34))
mete(3546, juego('purr', 1.06, 0.30))
mete(3537, juego('squeak', 1.25, 0.10))


# bajones de grave: solo en los momentos que mandan
for f, g in (
    (103, 0.5),
    (170, 0.6),
    (800, 0.5),
    (1200, 0.45),
    (1387, 0.5),
    (2100, 0.7),
    (2450, 0.6),
    (3200, 0.8),
    (3300, 0.75),
):
    t = tt(1.7)
    b = (
        np.sin(2 * np.pi * np.cumsum(36 + 40 * np.exp(-t / 0.42)) / SR)
        * np.exp(-t / 0.55)
        * (1 - np.exp(-t / 0.01))
    )
    pon(FX, F(f), sat(b, 1.7), g)
FX = hp(FX, 34)
np.savez(D + 'lanzamiento_efectos.npz', fx=FX.astype(np.float32), amb=AMB.astype(np.float32))
print('efectos', round(time.time() - t00), 's')
