"""Música del vídeo de lanzamiento: el tema de la taberna (La jarra rota), del laúd solo a la batalla. 144 BPM: tiempo = 25 fotogramas."""

from base import *

B = 25.0  # fotogramas por tiempo
T3 = B / 3  # tresillo de corchea
r = np.random.default_rng(21)
hum = lambda a=0.004: float(r.normal(0, a))

# ── El tema, tal cual está en el juego (compases de 6 corcheas).
A_ = "A4 . . F4 G4 A4 | C5 . A4 G4 . F4 | G4 . . E4 F4 G4 | A4 . . . . . | D5 . C5 A4 . G4 | F4 . G4 A4 . C5 | B4 . A4 G4 . E4 | D4 . . . . ."
B_ = "D5 . . E5 F5 . | E5 . D5 C5 . A4 | C5 . . D5 E5 . | D5 . C5 A4 . . | F5 . E5 D5 . C5 | A4 . C5 D5 . E5 | F5 . E5 D5 . C5 | D5 . . . . ."
RAID = "A4 . . F4 G4 A4 | Bb4 . A4 G4 . F4 | E4 . . C#4 D4 E4 | F4 . E4 D4 . C#4 | A4 . . F4 G4 A4 | Bb4 . C#5 D5 . E5 | F5 . E5 C#5 . A4 | D5 . . . . ."


def lee(p, f0, paso, tr=0, leg=0.96):
    """Partitura → [(fotograma, duración en fotogramas, nota)]."""
    o = []
    for i, k in enumerate(p.replace('|', ' ').split()):
        if k == '.':
            if o:
                o[-1][1] += paso
        elif k != '-':
            o.append([f0 + i * paso, paso, nota(k) + tr])
    return [(a, d * leg, n) for a, d, n in o]


sec = lambda L, vel, oct=0, corta=None, h=0.004: [
    (
        F(a) + abs(hum(h)),
        F(d) if corta is None else corta,
        n + oct,
        (vel(i, a) if callable(vel) else vel) + r.integers(-4, 5),
    )
    for i, (a, d, n) in enumerate(L)
]
acento = lambda base, sube=18: (
    lambda i, a: base
    + (sube if abs((a % (2 * B)) - 0) < 1 else sube * 0.55 if abs((a % B)) < 1 else 0)
)

AC = {
    'Dm': [50, 57, 62, 65, 69],
    'F': [53, 57, 60, 65, 69],
    'C': [48, 55, 60, 64, 67],
    'Am': [45, 57, 60, 64, 69],
    'G': [43, 55, 59, 62, 67],
    'D5': [50, 57, 62, 69, 74],
    'Bb': [46, 53, 58, 62, 65],
    'A': [45, 52, 57, 61, 64],
    'Eb': [51, 55, 58, 63, 67],
    'Gm': [43, 55, 58, 62, 67],
}
RAIZ = {
    'Dm': 38,
    'F': 41,
    'C': 36,
    'Am': 33,
    'G': 31,
    'D5': 38,
    'Bb': 34,
    'A': 33,
    'Eb': 39,
    'Gm': 31,
}

S = {}  # pistas (N,2)


def mas(n, x, g=1.0):
    S[n] = S.get(n, 0) + x * g


# ═════════ B · el laúd solo (200–600): la primera frase, a su aire de siempre
laud = np.zeros((N, 2))


def pinza(f, m, g=1.0, pan=0.0):
    pon(laud, F(f) + abs(hum(0.006)), cuerda(m, 2.6, 0.9965, int(m)), 0.34 * g, pan)


paso = 100 / 6
for a, d, n in lee(' | '.join(A_.split(' | ')[:4]), 200, paso):
    pinza(a, n, 1.0, -0.12)
for k, (x, y) in enumerate([(50, 57), (53, 60), (48, 55), (45, 52)]):  # bajos
    pinza(200 + k * 100, x, 0.62, 0.15)
    pinza(250 + k * 100, y, 0.4, 0.2)
for f, n in ((566.7, 69), (575, 72), (583.3, 74)):
    pinza(f, n, 0.5, -0.1)  # cojera final que empuja al crecer
mas('laud', laud)
cuer = [
    (F(200), 3.3, 38, 34),
    (F(200), 3.3, 45, 30),
    (F(400), 1.66, 36, 38),
    (F(500), 1.66, 33, 42),
    (F(500), 1.66, 45, 40),
]
mas('pad', orq(cuer, 49, 40, 'm', gain=0.5), 0.5)

# ═════════ C · crece (600–800)
G = [0, 12, 25, 37, 50, 62, 75, 87, 100, 109, 118, 125, 134, 143, 150, 159, 168, 175]
ost = []
for k in range(21):  # tresillos que aprietan
    a = 600 + k * T3
    u = k / 21
    n = [50, 57, 62][k % 3]
    ost.append((F(a), 0.085, n, 52 + 60 * u))
for k in range(21, 21):
    pass
sem = np.arange(600, 775, T3)
esc = [
    50,
    57,
    62,
    50,
    57,
    62,
    53,
    60,
    65,
    53,
    60,
    65,
    55,
    62,
    67,
    57,
    64,
    69,
    60,
    67,
    72,
    62,
    69,
    74,
]
arp = [
    (F(a), 0.08, esc[min(i, 23)] + (12 if i % 2 else 0), 50 + 70 * (a - 600) / 175)
    for i, a in enumerate(sem)
]
mas('cuerdas', orq(arp, 48, 40, 'm', gain=0.6), 0.75)
mas('cuerdas', orq([(a, d, n + 12, v) for a, d, n, v in arp], 48, 20, 'm', gain=0.6), 0.55)
mas(
    'metal',
    orq(
        [(F(700), F(74), n, 88) for n in (38, 45, 50, 57)]
        + [(F(750), F(24), n, 108) for n in (62, 65, 69)],
        60,
        0,
        'f',
        gain=0.55,
    ),
    0.55,
)
red = [
    (F(600 + 175 * (1 - (1 - i / 60) ** 1.0)), 0.05, 38, 18 + 92 * (i / 60) ** 1.7)
    for i in range(60)
]
mas('perc2', orq(red, 48, 0, 'f', drum=True, gain=0.6), 0.55)

# ═════════ D · el tema entero, a tope (800–1600)
D0 = 800
PA, PB = lee(A_, D0, T3), lee(B_, D0 + 400, T3)
tema = PA + PB
AcD = ['Dm', 'F', 'C', 'Am', 'Dm', 'F', 'G', 'Dm', 'Dm', 'C', 'Am', 'Dm', 'F', 'Am', 'C', 'D5']


def galope(f0, acordes, vel=104, dur=2 * B, patron=(0, 0, 0, 0, 7, 12), corta=0.09):
    """Cuerda grave en tresillos sobre la raíz."""
    o = []
    for j, c in enumerate(acordes):
        for k in range(int(round(dur / T3))):
            o.append(
                (
                    F(f0 + j * dur + k * T3) + abs(hum(0.003)),
                    corta,
                    RAIZ[c] + patron[k % len(patron)],
                    vel + (20 if k % 3 == 0 else 0),
                )
            )
    return o


gal = galope(D0, AcD, 98)
mas('graves', orq([(a, d, n, v) for a, d, n, v in gal], 48, 50, 'm', gain=0.7), 0.9)
mas('graves', orq([(a, d, n + 12, v) for a, d, n, v in gal], 48, 40, 'm', gain=0.7), 0.95)
arp = []
for j, c in enumerate(AcD):
    x = [AC[c][i] + 12 for i in (1, 2, 3, 4, 3, 2)]
    for k in range(6):
        arp.append((F(D0 + j * 50 + k * T3), 0.1, x[k], 78 + (18 if k % 3 == 0 else 0)))
mas('cuerdas', orq(arp, 48, 30, 'm', gain=0.6), 0.6)
mas('cuerdas', orq([(a, d, n + 12, v - 8) for a, d, n, v in arp], 48, 20, 'm', gain=0.6), 0.38)
# melodía: trompas y trombones; violines y violín de taberna a la octava; trompetas en la segunda parte
v = acento(100, 20)
mas('metal', orq(sec(tema, v, -12), 60, 0, 'f', gain=0.6), 1.0)
mas('metal', orq(sec(tema, v, -12), 60, 0, 'm', gain=0.6), 0.8)
mas('metal', orq(sec(tema, v, -24), 57, 0, 'm', gain=0.6), 0.75)
mas('metal', orq(sec(PB, v, 0), 56, 0, 'm', gain=0.55), 0.5)
mas('metal', orq(sec(tema, v, 0), 61, 0, 'f', gain=0.5), 0.42)
mas('violin', orq(sec(tema, acento(92, 22), 12), 110, 0, 'f', gain=0.6), 0.55)
mas('cuerdas', orq(sec(tema, acento(96, 20), 12), 48, 20, 'm', gain=0.6), 0.75)
mas('cuerdas', orq(sec(tema, acento(96, 20), 0), 48, 25, 'm', gain=0.6), 0.6)
# golpes de acorde en 1 y 3, coro largo
st = [(F(D0 + j * 50), 0.22, n, 118) for j, c in enumerate(AcD) for n in AC[c][:4]]
mas('metal', orq(st, 61, 0, 'm', gain=0.55), 0.55)
co = [
    (F(D0 + j * 50), F(49), n, 92 + (j >= 8) * 14)
    for j, c in enumerate(AcD)
    for n in [AC[c][2], AC[c][3], AC[c][4], AC[c][2] + 12]
]
mas('coro', orq(co, 52, 0, 'f', gain=0.6), 0.75)
mas('coro', orq(co, 52, 0, 'm', gain=0.6), 0.6)

# ═════════ E · silencio (1600–1800)
for f, n, g in ((1650, 69, 0.75), (1716.7, 65, 0.5), (1733.3, 67, 0.5), (1750, 64, 0.62)):
    x = np.zeros((N, 2))
    pon(x, F(f), cuerda(n, 2.8, 0.9968, n), 0.34 * g, -0.1)
    mas('laud', x)
mas('pad', orq([(F(1610), 3.1, 26, 60), (F(1610), 3.1, 38, 46)], 49, 50, 'm', gain=0.6), 0.6)

# ═════════ F · asalto (1800–2600)
marcha = []
for f in np.arange(1800, 1950, B):
    marcha.append((F(f), 0.4, 38, 70 + (f - 1800) * 0.25))
    marcha.append((F(f + 2 * T3), 0.12, 38, 48 + (f - 1800) * 0.2))
mas('graves', orq(marcha, 48, 50, 'm', gain=0.7), 0.9)
mas('graves', orq([(a, d, n + 12, v) for a, d, n, v in marcha], 48, 40, 'm', gain=0.7), 0.7)
hin = [
    (F(1800), F(98), 50, 74),
    (F(1800), F(98), 57, 68),
    (F(1900), F(48), 51, 92),
    (F(1900), F(48), 58, 88),
    (F(1900), F(48), 63, 84),
]
mas('metal', orq(hin, 60, 0, 'f', gain=0.6), 0.8)
mas('metal', orq([(a, d, n - 12, v) for a, d, n, v in hin], 57, 0, 'm', gain=0.6), 0.6)
mas(
    'coro',
    orq(
        [
            (F(1850), F(98), 62, 60),
            (F(1850), F(98), 69, 56),
            (F(1950), F(98), 63, 58),
            (F(1950), F(98), 74, 50),
        ],
        53,
        0,
        'f',
        gain=0.6,
    ),
    0.55,
)
mas(
    'pad', orq([(F(1950), F(100), n, 62) for n in (74, 75, 81)], 44, 20, 'm', gain=0.6), 0.32
)  # trémolo que no resuelve
R0 = 2100
AcF = ['Dm', 'Dm', 'Bb', 'A', 'Dm', 'Gm', 'Eb', 'A', 'Bb', 'A']
rif = galope(R0, AcF, 104, patron=(0, 0, 0, 0, 1, 0, 0, 0, 0, 3, 1, 0), corta=0.085)
mas('graves', orq(rif, 48, 50, 'm', gain=0.7), 1.0)
mas('graves', orq([(a, d, n + 12, v) for a, d, n, v in rif], 48, 40, 'm', gain=0.7), 1.0)
mas(
    'metal', orq([(a, 0.07, n + 12, v) for a, d, n, v in rif if v > 112], 57, 0, 'm', gain=0.6), 0.6
)
mal = lee(RAID, 2200, T3 * 1.0)  # el tema, torcido a menor armónico
mal = [x for x in mal if x[0] < 2600]
mas('metal', orq(sec(mal, acento(104, 18), -12), 60, 0, 'f', gain=0.6), 0.95)
mas('metal', orq(sec(mal, acento(104, 18), -24), 57, 0, 'm', gain=0.6), 0.8)
mas('cuerdas', orq(sec(mal, acento(100, 18), 12), 48, 20, 'm', gain=0.6), 0.65)
mas('violin', orq(sec(mal, acento(88, 20), 12), 110, 0, 'f', gain=0.6), 0.35)
co = [
    (F(R0 + j * 50), F(48), n, 100)
    for j, c in enumerate(AcF)
    for n in [AC[c][2], AC[c][3], AC[c][4], AC[c][3] + 12]
]
mas('coro', orq(co, 52, 0, 'f', gain=0.6), 0.85)
mas('coro', orq(co, 52, 0, 'm', gain=0.6), 0.6)
tr = []
for j, c in enumerate(AcF):
    for k in range(6):
        tr.append(
            (
                F(R0 + j * 50 + k * T3),
                0.075,
                [AC[c][2], AC[c][3], AC[c][4]][k % 3] + 24,
                84 + (16 if k % 3 == 0 else 0),
            )
        )
mas('cuerdas', orq(tr, 48, 20, 'm', gain=0.6), 0.42)

# ═════════ G · clímax (2600–3300): la segunda parte, un tono arriba y con todo
G0, tr2 = 2600, 2
PG = lee(B_, G0, T3, tr2)
AcG = ['Dm', 'C', 'Am', 'Dm', 'F', 'Am', 'C', 'D5']
gal = [(a, d, n + tr2, v) for a, d, n, v in galope(G0, AcG, 110)]
mas('graves', orq(gal, 48, 50, 'm', gain=0.7), 1.05)
mas('graves', orq([(a, d, n + 12, v) for a, d, n, v in gal], 48, 40, 'm', gain=0.7), 1.05)
v = acento(110, 17)
mas('metal', orq(sec(PG, v, -12), 60, 0, 'f', gain=0.6), 1.1)
mas('metal', orq(sec(PG, v, -12), 60, 0, 'm', gain=0.6), 0.9)
mas('metal', orq(sec(PG, v, -24), 57, 0, 'm', gain=0.6), 0.9)
mas('metal', orq(sec(PG, v, 0), 56, 0, 'm', gain=0.55), 0.75)
mas('metal', orq(sec(PG, v, 0), 61, 0, 'f', gain=0.55), 0.5)
mas('violin', orq(sec(PG, acento(98, 20), 12), 110, 0, 'f', gain=0.6), 0.6)
mas('cuerdas', orq(sec(PG, acento(108, 18), 12), 48, 20, 'm', gain=0.6), 0.95)
mas('cuerdas', orq(sec(PG, acento(108, 18), 24), 48, 25, 'm', gain=0.6), 0.5)
co = [
    (F(G0 + j * 50), F(49), n + tr2, 114)
    for j, c in enumerate(AcG)
    for n in [AC[c][1], AC[c][2], AC[c][3], AC[c][4], AC[c][2] + 12, AC[c][3] + 12]
]
mas('coro', orq(co, 52, 0, 'f', gain=0.6), 1.0)
mas('coro', orq(co, 52, 0, 'm', gain=0.6), 0.8)
st = [
    (F(G0 + j * 50 + q), 0.2, n + tr2, 122)
    for j, c in enumerate(AcG)
    for q in (0, 5 * T3)
    for n in AC[c][:4]
]
mas('metal', orq(st, 61, 0, 'm', gain=0.55), 0.6)
# 3000–3100: todo repica y trepa
for k in range(8):
    a = 3000 + k * 12.5
    m = [64, 65, 67, 68, 70, 71, 73, 74][k]
    mas(
        'metal',
        orq([(F(a), 0.17, n, 122) for n in (m, m - 12, m - 24, m - 5)], 61, 0, 'f', gain=0.55),
        0.6,
    )
    mas('metal', orq([(F(a), 0.17, n, 124) for n in (m - 12, m - 24)], 60, 0, 'm', gain=0.6), 0.8)
    mas('coro', orq([(F(a), 0.19, n, 120) for n in (m, m + 12, m - 5)], 52, 0, 'f', gain=0.6), 0.8)
ap = [
    (F(3000 + k * T3 / 2), 0.05, [40, 52][k % 2] + int(k / 6), 100 + (22 if k % 3 == 0 else 0))
    for k in range(24)
]
mas('graves', orq(ap, 48, 40, 'm', gain=0.7), 1.0)
mas('cuerdas', orq([(a, d, n + 36, v) for a, d, n, v in ap], 48, 20, 'm', gain=0.6), 0.6)
# 3100–3200: el aire contenido
mas('pad', orq([(F(3100), F(97), n, 70) for n in (76, 83, 88)], 44, 20, 'm', gain=0.6), 0.5)
mas('coro', orq([(F(3100), F(97), n, 62) for n in (64, 71, 76)], 53, 0, 'f', gain=0.6), 0.6)
# 3200: el golpe
AcF2 = [28, 40, 47, 52, 59, 64]
mas('metal', orq([(F(3200), F(46), n, 126) for n in AcF2], 61, 0, 'f', gain=0.6), 0.8)
mas('metal', orq([(F(3200), F(46), n, 126) for n in (40, 47, 52, 59)], 60, 0, 'm', gain=0.6), 1.0)
mas(
    'coro', orq([(F(3200), F(46), n, 124) for n in (52, 59, 64, 71, 76)], 52, 0, 'f', gain=0.6), 1.0
)

# ═════════ H · título (3300) y el laúd que acaba la frase
T0 = 3300
ti = [26, 38, 45, 50, 57, 62, 66, 69, 74]
mas('metal', orq([(F(T0), F(96), n, 126) for n in ti[1:]], 61, 0, 'f', gain=0.6), 0.75)
mas(
    'metal', orq([(F(T0), F(100), n, 124) for n in (38, 45, 50, 57, 62)], 60, 0, 'm', gain=0.6), 1.0
)
mas('metal', orq([(F(T0), F(100), n, 122) for n in (26, 38, 45)], 57, 0, 'm', gain=0.6), 0.9)
mas(
    'coro',
    orq([(F(T0), F(100), n, 120) for n in (50, 57, 62, 66, 69, 74, 78)], 52, 0, 'f', gain=0.6),
    1.1,
)
mas('coro', orq([(F(T0), F(100), n, 118) for n in (62, 69, 74, 81)], 52, 0, 'm', gain=0.6), 0.8)
mas('graves', orq([(F(T0), F(96), n, 124) for n in (26, 38, 45)], 49, 50, 'm', gain=0.7), 0.9)
mas('campanas', orq([(F(T0), 3.0, n, 118) for n in (50, 62, 69)], 14, 0, 'f', gain=0.6), 0.7)
x = np.zeros((N, 2))
for a, d, n in lee("B4 . A4 G4 . E4", 3400, paso):
    pon(x, F(a), cuerda(n, 2.6, 0.9966, n), 0.34 * 0.95, -0.1)
for f, n, g in (
    (3400, 43, 0.6),
    (3450, 50, 0.45),
    (3500, 62, 1.0),
    (3503, 50, 0.7),
    (3506, 57, 0.55),
    (3509, 66, 0.55),
):
    pon(x, F(f), cuerda(n, 3.2, 0.9972, n), 0.34 * g, 0.05)
mas('laud', x)


# ═════════ Percusión propia
P1, P2, P3 = [
    tambor(f, 1.0, dc, gp, 6, s)
    for f, dc, gp, s in ((56, 0.30, 0.22, 31), (84, 0.20, 0.35, 32), (128, 0.13, 0.5, 33))
]
P1b, P2b, P3b = [
    tambor(f, 1.0, dc, gp, 6, s)
    for f, dc, gp, s in ((54, 0.32, 0.22, 41), (88, 0.19, 0.35, 42), (134, 0.12, 0.5, 43))
]


def caja(semilla=50):
    q = np.random.default_rng(semilla)
    o = np.zeros((int(SR * 0.6), 2))
    for i in range(7):
        t = tt(0.55)
        x = bp(ruido(0.55, q), 700, 9000) * np.exp(-t / q.uniform(0.045, 0.075)) + 0.8 * np.sin(
            2 * np.pi * np.cumsum(185 * (1 + 0.4 * np.exp(-t / 0.01))) / SR
        ) * np.exp(-t / 0.06)
        pon(o, q.uniform(0, 0.011), sat(x, 1.8), 0.30, q.uniform(-0.8, 0.8))
    return o


CJ, CJb = caja(50), caja(51)
BO = grave(0.55, 170, 44, 0.028, 0.16, 2.8)  # bombo


def rasca(m, d=0.12):
    """Guitarra ahogada: quinta de sierras muy saturadas."""
    t = tt(d)
    x = sum(
        2 * ((hz(n) * 2 ** (c / 1200) * t + ph) % 1) - 1
        for n, c, ph in ((m, -6, 0.1), (m, 7, 0.6), (m + 7, -5, 0.3), (m + 12, 4, 0.8))
    )
    x = hp(sat(x * 0.6, 9), 90)
    x = lp(x, 3400, 3)
    x = campana(x, 900, 3, 0.8)
    return x * (1 - np.exp(-t / 0.0012)) * np.exp(-t / (d * 0.55)) * np.minimum(1, (d - t) / 0.01)


perc = np.zeros((N, 2))
bombo = np.zeros((N, 2))
guit = np.zeros((N, 2))
cajas = np.zeros((N, 2))


def ritmo(f0, compases, pb, pc, p1, p2, p3, k=1.0, llena=()):
    for b in range(compases):
        for j in range(12):
            f = f0 + b * 100 + j * T3
            t = F(f) + abs(hum(0.002))
            alt = (b + j) % 2
            if pb[j] != '.':
                pon(bombo, t, BO, 0.75 * k * (1 if pb[j] == 'X' else 0.6))
            if pc[j] != '.':
                pon(cajas, t, CJ if alt else CJb, 0.8 * k * (1 if pc[j] == 'X' else 0.42))
            for p, a, c in ((p1, P1, P1b), (p2, P2, P2b), (p3, P3, P3b)):
                q = p[j]
                if b in llena and j >= 6:
                    q = 'X'
                if q != '.':
                    pon(
                        perc,
                        t,
                        a if alt else c,
                        (0.62 if q == 'X' else 0.34) * k * r.uniform(0.92, 1.05),
                    )


ritmo(
    800,
    8,
    'X....xX.x...',
    '...X.....X..',
    'X....xX....x',
    '...x....xx.x',
    '..x.x..x..xx',
    1.0,
    (3, 7),
)
ritmo(
    2100,
    5,
    'X..x.xX..x.x',
    '...X.....X.x',
    'X.xX..X.xX.x',
    'X..x.xx..xxx',
    '.xx.xx.xx.xx',
    1.08,
    (1, 4),
)
ritmo(
    2600,
    4,
    'X..X..X..X..',
    '...X.x...X.x',
    'X.xX.xX.xX.x',
    'X.xX.xX.xXxx',
    '.xx.xx.xxxxx',
    1.15,
    (1, 3),
)
for k in range(16):
    f = 3000 + k * 6.25
    pon(perc, F(f), [P1, P2, P3][k % 3], 0.5 + 0.03 * k)
    pon(cajas, F(f), CJ if k % 2 else CJb, 0.28 + 0.035 * k)
    if k % 2 == 0:
        pon(bombo, F(f), BO, 0.8)
# marcha del camino y latidos
for i, f in enumerate(np.arange(1800, 1950, B)):
    pon(perc, F(f), P1 if i % 2 else P1b, 0.5 + i * 0.05)
    pon(perc, F(f + 2 * T3), P1, 0.22 + i * 0.03)
for f, g in (
    (1700, 0.42),
    (1706, 0.3),
    (1750, 0.5),
    (1756, 0.36),
    (3112, 0.62),
    (3119, 0.45),
    (3150, 0.72),
    (3157, 0.5),
    (3183, 0.8),
    (3189, 0.55),
):
    pon(bombo, F(f), lp(grave(0.5, 78, 38, 0.05, 0.14, 1.6), 160), g)
for k, L in enumerate(G):
    pon(perc, F(600 + L), [P1, P2, P1b, P2b][k % 4], 0.45 + 0.025 * k)
    pon(bombo, F(600 + L), BO, 0.35 + 0.02 * k)
mas('perc', perc)
mas('bombo', bombo)
mas('cajas', cajas)
for f0, ac, s in ((800, AcD, 0), (2100, AcF, 0), (2600, AcG, 2)):
    for j, c in enumerate(ac):
        for k in (0, 1, 2, 3, 5) if f0 == 800 else range(6):
            x = rasca(
                RAIZ[c] + s if RAIZ[c] > 35 else RAIZ[c] + 12 + s, 0.13 if k % 3 == 0 else 0.095
            )
            t = F(f0 + j * 50 + k * T3)
            pon(guit, t, x, 0.16, -0.75)
            pon(guit, t + 0.011, rasca(RAIZ[c] + s + (0 if RAIZ[c] > 35 else 12), 0.12), 0.15, 0.75)
mas('guit', guit)
# platos y timbales de orquesta
pl = [
    (F(f), 3.0, n, v)
    for f, n, v in (
        (800, 57, 120),
        (800, 49, 110),
        (1200, 49, 118),
        (1600 - 50, 55, 90),
        (2050, 57, 118),
        (2200, 49, 112),
        (2400, 57, 112),
        (2600, 57, 124),
        (2600, 49, 118),
        (2800, 49, 118),
        (3000, 57, 110),
        (3200, 49, 124),
        (3200, 57, 120),
        (3300, 57, 126),
        (3300, 49, 126),
    )
]
mas('platos', orq(pl, 48, 0, 'f', drum=True, gain=0.6), 0.7)
ti = (
    [
        (F(f), 0.8, n, v)
        for f, n, v in [
            (800, 38, 118),
            (1200, 38, 118),
            (2050, 38, 120),
            (2100, 38, 116),
            (2600, 40, 122),
            (3200, 40, 126),
            (3300, 38, 126),
        ]
    ]
    + [(F(1550 + i * 3.1), 0.1, 45, 60 + i * 3.6) for i in range(16)]
    + [(F(3170 + i * 2.5), 0.09, 40, 24 + i * 6) for i in range(12)]
)
mas('timbal', orq(ti, 47, 0, 'f', gain=0.7), 0.8)

if __name__ == '__main__':
    import time

    np.savez(D + 'lanzamiento_pistas.npz', **{k: v.astype(np.float32) for k, v in S.items()})
    for k, v in S.items():
        print(
            f'{k:9s} pico {np.abs(v).max():.2f}  rms D {np.sqrt((v[int(F(800)*SR):int(F(1600)*SR)]**2).mean()):.3f}  F {np.sqrt((v[int(F(2100)*SR):int(F(2600)*SR)]**2).mean()):.3f}  G {np.sqrt((v[int(F(2600)*SR):int(F(3000)*SR)]**2).mean()):.3f}'
        )
