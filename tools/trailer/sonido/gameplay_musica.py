"""Música del tráiler de juego: el mismo tema, contado como un cuento. 120 por minuto: tiempo = 30 fotogramas, tresillo de corchea = 10."""

import os, sys

os.environ.setdefault('DUR', '110')
from base import *

B, T3 = 30.0, 10.0
r = np.random.default_rng(23)
hum = lambda a=0.004: float(r.normal(0, a))
A_ = "A4 . . F4 G4 A4 | C5 . A4 G4 . F4 | G4 . . E4 F4 G4 | A4 . . . . . | D5 . C5 A4 . G4 | F4 . G4 A4 . C5 | B4 . A4 G4 . E4 | D4 . . . . ."
B_ = "D5 . . E5 F5 . | E5 . D5 C5 . A4 | C5 . . D5 E5 . | D5 . C5 A4 . . | F5 . E5 D5 . C5 | A4 . C5 D5 . E5 | F5 . E5 D5 . C5 | D5 . . . . ."
RAID = "A4 . . F4 G4 A4 | Bb4 . A4 G4 . F4 | E4 . . C#4 D4 E4 | F4 . E4 D4 . C#4 | A4 . . F4 G4 A4 | Bb4 . C#5 D5 . E5 | F5 . E5 C#5 . A4 | D5 . . . . ."
VEC = "C5 . . A4 Bb4 C5 | F5 . C5 Bb4 . A4 | Bb4 . . G4 A4 Bb4 | C5 . . . C5 D5 | F5 . E5 D5 . C5 | Bb4 . A4 G4 . E4"
co = lambda p, a, b: ' | '.join(p.split(' | ')[a:b])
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
    'D': [50, 57, 62, 66, 69],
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
    'D': 38,
}


def lee(p, f0, paso=T3, tr=0, leg=0.96):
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
        max(0, F(a) + abs(hum(h))),
        F(d) if corta is None else min(corta, F(d)),
        n + oct,
        (vel(i, a) if callable(vel) else vel) + int(r.integers(-4, 5)),
    )
    for i, (a, d, n) in enumerate(L)
]
acento = lambda base, sube=18: (
    lambda i, a: base + (sube if (a % (2 * B)) < 1 else sube * 0.55 if (a % B) < 1 else 0)
)
S = {}


def mas(n, x, g=1.0):
    S[n] = S.get(n, 0) + x * g


def toca(pista, notas, prog, banco=0, sf='f', g=1.0, **k):
    mas(pista, orq(notas, prog, banco, sf, **{'gain': 0.6, **k}), g)


LA = np.zeros((N, 2))


def pinza(f, m, g=1.0, pan=0.0, d=2.6):
    pon(LA, max(0, F(f) + abs(hum(0.005))), cuerda(m, d, 0.9965, int(m)), 0.34 * g, pan)


def rasgueo(f, ns, g=0.5, sube=1, sep=0.011, d=1.6):
    for i, n in enumerate(ns if sube > 0 else ns[::-1]):
        pon(
            LA,
            F(f) + i * sep + abs(hum(0.002)),
            cuerda(n, d, 0.9955, int(n)),
            0.34 * g * (1 - 0.08 * i),
            0.18,
        )


def galope(f0, acordes, vel=104, dur=2 * B, patron=(0, 0, 0, 0, 7, 12), corta=0.09, tr=0):
    o = []
    for j, c in enumerate(acordes):
        for k in range(int(round(dur / T3))):
            o.append(
                (
                    F(f0 + j * dur + k * T3) + abs(hum(0.003)),
                    corta,
                    RAIZ[c] + tr + patron[k % len(patron)],
                    vel + (20 if k % 3 == 0 else 0),
                )
            )
    return o


# ═════════ 1 · la carta (0–480): laúd solo, la primera frase a paso lento
for a, d, n in lee(co(A_, 0, 4), 0, 20):
    pinza(a + 6, n, 1.0, -0.12, 3.0)
for k, (x, y, w) in enumerate([(50, 57, 62), (53, 60, 65), (48, 55, 64), (45, 52, 57)]):
    pinza(6 + k * 120, x, 0.62, 0.15, 3.2)
    pinza(66 + k * 120, y, 0.40, 0.2)
    if k:
        pinza(96 + k * 120, w, 0.28, 0.25)
toca(
    'pad',
    [
        (F(10), 3.9, 38, 34),
        (F(10), 3.9, 45, 30),
        (F(246), 1.9, 36, 38),
        (F(366), 1.0, 33, 42),
        (F(366), 1.0, 45, 40),
    ],
    49,
    40,
    'm',
    0.5,
    gain=0.5,
)
for f, n, g in ((450, 64, 0.5), (460, 65, 0.6), (470, 67, 0.75)):
    pinza(f, n, g, -0.1, 1.0)


# ═════════ percusión de taberna: pandero de mano, pandereta, palmas y botas
def parche(f=92, d=0.55, decae=0.16, chas=0.25, s=61):
    q = np.random.default_rng(s)
    t = tt(d)
    x = np.sin(2 * np.pi * np.cumsum(f * (1 + 0.55 * np.exp(-t / 0.02))) / SR) * np.exp(
        -t / decae
    ) + 0.4 * np.sin(
        2 * np.pi * np.cumsum(f * 1.62 * (1 + 0.3 * np.exp(-t / 0.012))) / SR
    ) * np.exp(
        -t / (decae * 0.5)
    )
    return sat(x + chas * bp(ruido(d, q), 700, 4200) * np.exp(-t / 0.012), 1.5)


DUM, DUMb, TEK, TEKb, TIC = (
    parche(84, 0.6, 0.20, 0.18, 61),
    parche(88, 0.6, 0.18, 0.2, 62),
    parche(196, 0.3, 0.07, 0.5, 63),
    parche(208, 0.3, 0.06, 0.5, 64),
    parche(320, 0.16, 0.025, 0.8, 65),
)


def palma(s):
    q = np.random.default_rng(s)
    o = np.zeros((int(SR * 0.3), 2))
    for i in range(9):
        t = tt(0.24)
        c = q.uniform(900, 1900)
        pon(
            o,
            abs(q.normal(0, 0.008)),
            bp(ruido(0.24, q), c * 0.6, c * 2.1, 1) * np.exp(-t / q.uniform(0.008, 0.02)),
            0.5,
            q.uniform(-0.9, 0.9),
        )
    return o / np.abs(o).max()


PALM = [palma(70 + i) for i in range(4)]


def bota(s):
    q = np.random.default_rng(s)
    o = np.zeros((int(SR * 0.4), 2))
    for i in range(6):
        t = tt(0.3)
        pon(
            o,
            abs(q.normal(0, 0.009)),
            np.sin(2 * np.pi * np.cumsum(q.uniform(58, 86) * (1 + 1.2 * np.exp(-t / 0.012))) / SR)
            * np.exp(-t / 0.05)
            + 0.3 * bp(ruido(0.3, q), 300, 2200, 1) * np.exp(-t / 0.014),
            0.4,
            q.uniform(-0.8, 0.8),
        )
    return o / np.abs(o).max()


BOTA = [bota(80 + i) for i in range(4)]
TAB = np.zeros((N, 2))
PAL = np.zeros((N, 2))


def jiga(f0, f1, k=1.0, pand=True, palmas=False, botas=False, denso=1):
    """Compases de seis corcheas: dum · · tek · tek, con el pandero que corre por debajo."""
    f, i = f0, 0
    while f < f1 - 1:
        j = i % 6
        c = i // 6
        t = max(0, F(f) + abs(hum(0.003)))
        if j == 0:
            pon(TAB, t, DUM if c % 2 else DUMb, 0.72 * k)
        elif j == 3:
            pon(TAB, t, DUMb, 0.50 * k)
            pon(TAB, t, TEK, 0.22 * k)
        elif j in (2, 5):
            pon(TAB, t, TEK if (c + j) % 2 else TEKb, 0.40 * k, 0.15)
        elif denso:
            pon(TAB, t, TIC, 0.22 * k, -0.2)
        if palmas and j == 3:
            pon(PAL, t, PALM[c % 4], 0.62 * k)
        if botas and j == 0:
            pon(PAL, t, BOTA[c % 4], 0.8 * k)
        f += T3
        i += 1


def pandereta(f0, f1, vel=62):
    return [
        (
            F(f0 + i * T3) + abs(hum(0.003)),
            0.1,
            54,
            vel + (22 if i % 3 == 0 else 0) + int(r.integers(-5, 6)),
        )
        for i in range(int((f1 - f0) / T3))
    ]


def acomp(f0, acordes, vel=64, bajo=78, dur=60, tr=0, rasg=0.34):
    """Bajo en 1 y 4, y rasgueo a contratiempo."""
    ba = []
    for j, c in enumerate(acordes):
        a = f0 + j * dur
        n = [x + 12 + tr for x in AC[c][1:4]]
        ra = RAIZ[c] + (12 if RAIZ[c] < 36 else 0) + tr
        ba += [(F(a), 0.42, ra, bajo + 14), (F(a + 30), 0.36, ra + 7 if ra < 44 else ra - 5, bajo)]
        for q in (20, 50):
            rasgueo(a + q, n, rasg, 1 if q == 20 else -1, d=0.8)
    return ba


# ═════════ 2 · la jiga (480–1440): arreglar, contratar, mandar
J0 = 480
PA, PB = lee(A_, J0), lee(B_, J0 + 480)
AcA = ['Dm', 'F', 'C', 'Am', 'Dm', 'F', 'G', 'Dm']
AcB = ['Dm', 'C', 'Am', 'Dm', 'F', 'Am', 'C', 'Dm']
for i, (a, d, n) in enumerate(PA):
    pinza(a, n, 0.98 if a % 60 < 1 else 0.8, -0.12, 1.4)
    (a >= 720) and pinza(a, n + 12, 0.34, -0.2, 0.9)
ba = (
    acomp(J0 + 0, AcA[:4], rasg=0.22)
    + acomp(J0 + 240, AcA[4:], rasg=0.34)
    + acomp(J0 + 480, AcB[:7], rasg=0.38)
)
toca('bajo', [x for x in ba if x[0] >= F(600)], 32, 0, 'f', 1.0, gain=0.7)
jiga(J0, 720, 0.8, denso=0)
jiga(720, 960, 1.0, palmas=True)
jiga(960, 1380, 1.1, palmas=True, botas=True)
for f, x in (
    (440, TEK),
    (450, TEK),
    (460, TEKb),
    (470, DUM),
    (930, TEK),
    (935, TEK),
    (940, TEKb),
    (945, TEK),
    (950, DUM),
    (955, DUMb),
):
    pon(TAB, F(f), x, 0.5 if f < 480 else 0.6)
toca('flauta', sec([x for x in PA if x[0] >= 720], acento(82, 18), 12), 74, 0, 'f', 0.8)
toca('flauta', sec(PB, acento(84, 18), 12), 74, 0, 'f', 0.75)
toca('flauta', sec([x for x in PB if x[0] >= 1200], acento(70, 14), 12), 72, 0, 'f', 0.35)
toca('violin', sec(PB, acento(96, 20)), 110, 0, 'f', 0.95)
toca('violin', sec([x for x in PB if x[0] >= 1200], acento(84, 18), 12), 110, 0, 'f', 0.45)
for i, (a, d, n) in enumerate(PB):
    pinza(a, n, 0.7, -0.15, 1.2)
ac = [(F(J0 + 240 + j * 60), F(57), n, 52) for j, c in enumerate(AcA[4:]) for n in AC[c][2:5]] + [
    (F(J0 + 480 + j * 60 + q), F(16), n, 74)
    for j, c in enumerate(AcB[:7])
    for q in (0, 20, 30, 50)
    for n in AC[c][2:5]
]
toca('acor', ac, 21, 0, 'f', 0.6)
toca('panda', pandereta(960, 1380), 0, 0, 'f', 0.5, drum=True)
# botón final en 1380: un acorde y se van
rasgueo(1380, [50, 57, 62, 69, 74], 0.95, d=2.6)
pon(TAB, F(1380), DUM, 1.0)
pon(PAL, F(1380), BOTA[1], 1.0)
pon(PAL, F(1380), PALM[2], 0.8)
toca('acor', [(F(1380), F(40), n, 78) for n in (62, 69, 74)], 21, 0, 'f', 0.6)
toca('bajo', [(F(1380), 0.9, 38, 100)], 32, 0, 'f', 1.0, gain=0.7)

# ═════════ 3 · la noche (1440–1620): acordeón bajito y laúd
no = lee(co(A_, 5, 8), 1440)
toca('acor', sec(no, 66), 21, 0, 'f', 0.75)
toca(
    'acor',
    [(F(1440 + j * 60), F(58), n, 44) for j, c in enumerate(['F', 'G', 'Dm']) for n in AC[c][1:4]],
    21,
    0,
    'f',
    0.45,
)
toca(
    'pad',
    [(F(1440 + j * 60), F(60), n, 46) for j, c in enumerate(['F', 'G', 'Dm']) for n in AC[c][:3]],
    49,
    40,
    'm',
    0.5,
    gain=0.5,
)
for j, c in enumerate(['F', 'G', 'Dm']):
    x = AC[c]
    [
        pinza(1440 + j * 60 + k * T3, x[i], 0.42 - 0.03 * k, 0.1, 1.6)
        for k, i in enumerate((0, 2, 3, 4, 3, 2))
    ]

# ═════════ 4 · Merlo (1620–1800): de puntillas, y el sello
M0 = 1620
me = [x for x in lee(co(RAID, 0, 3), M0) if x[0] < 1765]
toca('pizz', sec(me, acento(92, 22), 0, 0.12), 45, 0, 'f', 1.0)
toca('pizz', sec(me, acento(80, 20), 12, 0.12), 45, 0, 'f', 0.45)
toca('fagot', sec(me, acento(84, 20), -12, 0.13), 70, 0, 'f', 0.9)
tu = []
for j, c in enumerate(('Dm', 'Gm', 'A')):
    ra = RAIZ[c] if RAIZ[c] > 34 else RAIZ[c] + (0 if c == 'A' else 12)
    tu += [(F(M0 + j * 60), 0.16, ra, 92)] + (
        [(F(M0 + j * 60 + 30), 0.16, ra + 7 if ra < 40 else ra - 5, 80)] if j < 2 else []
    )
    for q in (20, 50):
        if j == 2 and q == 50:
            continue
        toca('pizz', [(F(M0 + j * 60 + q), 0.1, n, 66) for n in AC[c][2:5]], 45, 0, 'f', 0.7)
toca('fagot', tu, 58, 0, 'f', 0.7)
for k in range(5):
    pon(TAB, F(M0 + k * 30), TIC, 0.4, 0.3)
    pon(TAB, F(M0 + k * 30 + 20), TIC, 0.24, 0.3)
toca('fagot', [(F(1784), 0.12, 45, 96), (F(1791), 0.2, 38, 104)], 70, 0, 'f', 1.0)
toca('pizz', [(F(1784), 0.12, 57, 96), (F(1791), 0.2, 50, 104)], 45, 0, 'f', 1.0)


# ═════════ 5 · crece (1800–2220)
def ostinato(f0, f1, notas, v0, v1, corta=0.08):
    n = int((f1 - f0) / T3)
    return [
        (
            F(f0 + i * T3),
            corta,
            notas[(i // 6) % len(notas)][i % 6],
            v0 + (v1 - v0) * i / n + (14 if i % 3 == 0 else 0),
        )
        for i in range(n)
    ]


os1 = [[50, 57, 62, 57, 62, 57], [50, 57, 62, 57, 62, 57], [53, 60, 65, 60, 65, 60]]
ob = ostinato(1800, 1980, os1, 48, 78)
toca('cuerdas', ob, 48, 40, 'm', 0.8)
toca(
    'graves',
    [(a, d, n - 12, v) for a, d, n, v in ob if (round(a * 60) % 30) < 1],
    48,
    50,
    'm',
    0.8,
    gain=0.7,
)
for a, d, n in lee("D4 . D4 F4 . G4 | A4 . G4 F4 . E4 | F4 . G4 A4 . C5", 1800):
    pinza(a, n, 0.85, -0.1, 1.2)
    pinza(a, n - 12, 0.4, 0.1, 1.2)
jiga(1800, 1980, 0.95, botas=True, palmas=True)
G = [0, 15, 30, 45, 60, 75, 90, 105, 120, 130, 140, 150, 160, 170, 180, 190, 200, 210]
os2 = [
    [50, 57, 62, 65, 62, 57],
    [53, 60, 65, 69, 65, 60],
    [55, 62, 67, 71, 67, 62],
    [57, 64, 69, 73, 76, 81],
]
oc = ostinato(1980, 2190, os2, 70, 116)
toca('cuerdas', oc, 48, 40, 'm', 0.85)
toca('cuerdas', [(a, d, n + 12, v) for a, d, n, v in oc], 48, 20, 'm', 0.6)
toca(
    'graves',
    [
        (
            F(1980 + i * T3),
            0.09,
            [38, 41, 43, 45][min(3, i // 6)],
            80 + i * 1.8 + (16 if i % 3 == 0 else 0),
        )
        for i in range(21)
    ],
    48,
    50,
    'm',
    0.95,
    gain=0.7,
)
esc = [50, 50, 53, 53, 57, 57, 60, 60, 62, 62, 65, 65, 67, 69, 69, 71, 73, 76]
for k, l in enumerate(G):
    n = esc[k]
    toca(
        'metal',
        [
            (F(1980 + l), 0.13 if k < 17 else F(27), q, 84 + 2.4 * k)
            for q in ((n, n + 7, n - 12) if k < 17 else (45, 52, 57, 61, 64, 69, 76))
        ],
        61,
        0,
        'f',
        0.55 + 0.02 * k,
    )
    toca(
        'metal',
        [(F(1980 + l), 0.13 if k < 17 else F(27), n - 12 if k < 17 else 45, 84 + 2.4 * k)],
        57,
        0,
        'm',
        0.7,
    )
toca(
    'coro',
    [(F(2100), F(58), n, 70) for n in (62, 67, 71)]
    + [(F(2160), F(58), n, 92) for n in (61, 64, 69, 73)],
    52,
    0,
    'f',
    0.8,
)
toca(
    'perc2',
    [
        (F(1980 + 210 * (1 - (1 - i / 90) ** 1.0)), 0.05, 38, 14 + 84 * (i / 90) ** 1.8)
        for i in range(90)
    ]
    + [(F(2190 + i * 1.7), 0.05, 38, 40 + i * 4.2) for i in range(18)],
    48,
    0,
    'f',
    0.5,
    drum=True,
)

# ═════════ 6 · la casa llena (2220–2400)
E0 = 2220


def orquesta(L, bajo_ac, f0, vel=100, tr=0, coro=True, viol=True, agudo=False, trompetas=False):
    """El tema con todo: metales, cuerda y violín de taberna; galope por debajo."""
    v = acento(vel, 20)
    toca('metal', sec(L, v, -12), 60, 0, 'f', 1.0)
    toca('metal', sec(L, v, -12), 60, 0, 'm', 0.8)
    toca('metal', sec(L, v, -24), 57, 0, 'm', 0.75)
    toca('metal', sec(L, v, 0), 61, 0, 'f', 0.42, gain=0.5)
    if trompetas:
        toca('metal', sec(L, v, 0), 56, 0, 'm', 0.6, gain=0.55)
    toca('cuerdas', sec(L, acento(vel - 4, 20), 12), 48, 20, 'm', 0.75)
    toca('cuerdas', sec(L, acento(vel - 4, 20), 0), 48, 25, 'm', 0.6)
    if agudo:
        toca('cuerdas', sec(L, acento(vel - 2, 18), 24), 48, 25, 'm', 0.45)
    if viol:
        toca('violin', sec(L, acento(vel - 8, 22), 12), 110, 0, 'f', 0.55)
    st = [(F(f0 + j * 60), 0.22, n + tr, 116) for j, c in enumerate(bajo_ac) for n in AC[c][:4]]
    toca('metal', st, 61, 0, 'm', 0.55, gain=0.55)
    if coro:
        q = [
            (F(f0 + j * 60), F(59), n + tr, vel - 4)
            for j, c in enumerate(bajo_ac)
            for n in [AC[c][2], AC[c][3], AC[c][4], AC[c][2] + 12]
        ]
        toca('coro', q, 52, 0, 'f', 0.8)
        toca('coro', q, 52, 0, 'm', 0.6)


def cama(f0, ac, vel=104, tr=0, patron=(0, 0, 0, 0, 7, 12), dur=60, arp=True):
    g = galope(f0, ac, vel, dur, patron, 0.095, tr)
    toca('graves', g, 48, 50, 'm', 0.95, gain=0.7)
    toca('graves', [(a, d, n + 12, v) for a, d, n, v in g], 48, 40, 'm', 0.95, gain=0.7)
    if arp:
        o = [
            (F(f0 + j * dur + k * T3), 0.1, AC[c][i] + 12 + tr, 78 + (18 if k % 3 == 0 else 0))
            for j, c in enumerate(ac)
            for k, i in zip(range(int(dur / T3)), (1, 2, 3, 4, 3, 2))
        ]
        toca('cuerdas', o, 48, 30, 'm', 0.6)
        toca('cuerdas', [(a, d, n + 12, v - 8) for a, d, n, v in o], 48, 20, 'm', 0.36)


orquesta(lee(co(A_, 0, 3), E0), ['Dm', 'F', 'C'], E0, 102)
cama(E0, ['Dm', 'F', 'C'], 100)

# ═════════ 7 · el mapa (2400–2640): trompa sola y cuerda ancha
mp = lee(co(A_, 4, 7), 2430 - 30)
AcM = ['Bb', 'F', 'G', 'Dm']
toca('trompa', [(F(2400) + 0.02, F(56), 69, 60)], 60, 0, 'm', 0.0)
toca('trompa', sec(mp, 84), 60, 0, 'm', 1.0)
toca('trompa', sec(mp, 78), 60, 0, 'f', 0.5)
toca('trompa', [(F(2580), F(52), 62, 82), (F(2580), F(52), 57, 74)], 60, 0, 'm', 1.0)
toca('cuerdas', sec(mp, 70, 12), 48, 0, 'm', 0.55)
pa = [(F(2400 + j * 60), F(62), n, 66 + 8 * (j == 3)) for j, c in enumerate(AcM) for n in AC[c][:5]]
toca('pad', pa, 49, 0, 'm', 1.0, gain=0.5)
for j, c in enumerate(AcM[:3]):
    [
        pinza(2400 + j * 60 + k * T3, AC[c][i] + 12, 0.30, 0.25, 1.4)
        for k, i in enumerate((1, 2, 3, 4, 3, 2))
    ]
toca(
    'timbal',
    [(F(2560 + i * 2.7), 0.1, 38, 26 + i * 3.2) for i in range(29)],
    47,
    0,
    'f',
    0.8,
    gain=0.7,
)
toca('cuerdas', [(F(2580), F(58), n, 92) for n in (57, 61, 64, 69)], 44, 20, 'm', 0.5)

# ═════════ 8 · los jefes (2640–3720)
toca('metal', [(F(2640), F(70), n, 120) for n in (26, 38, 45, 50)], 57, 0, 'm', 1.0)
toca('metal', [(F(2640), F(70), n, 116) for n in (38, 45, 51, 57)], 60, 0, 'f', 0.8)
toca('coro', [(F(2640), F(80), n, 104) for n in (50, 57, 63, 69)], 52, 0, 'f', 0.9)
rf = (0, 0, 0, 0, 1, 0, 0, 0, 0, 3, 1, 0)
cama(2700, ['Dm'], 84, arp=False, patron=rf[:6], dur=30)
cama(2730, ['Dm', 'Dm'], 96, patron=rf, arp=False)  # crece bajo el aviso
toca('cuerdas', [(F(2730), F(78), n, 78) for n in (74, 75)], 44, 20, 'm', 0.45)
toca(
    'cuerdas', [(F(2811), F(38), n, 70) for n in (81, 86, 87)], 44, 20, 'm', 0.40
)  # el aire se para hasta el escudo
R0 = 2850
AcR = ['Dm', 'Gm', 'A', 'Dm', 'Dm', 'Gm', 'A', 'Dm']
TR_ = lee(RAID, R0)
orquesta(TR_, AcR, R0, 104, trompetas=False)
cama(R0, AcR, 106, patron=rf)
B5 = lee(co(B_, 4, 7), 3330)
orquesta(B5, ['F', 'Am', 'C'], 3330, 108, agudo=True, trompetas=True)
cama(3330, ['F', 'Am', 'C'], 110)
toca(
    'cuerdas',
    [(F(3510 + i * 1.25), 0.05, 69 + int(i / 2), 60 + i * 2.4) for i in range(24)],
    48,
    20,
    'm',
    0.8,
)  # sube, y cae el bicho
toca('metal', [(F(3540), F(56), n, 126) for n in (26, 38, 45, 50)], 57, 0, 'm', 1.0)
toca('metal', [(F(3540), F(56), n, 122) for n in (38, 45, 50, 57)], 60, 0, 'f', 0.9)
toca('coro', [(F(3540), F(58), n, 112) for n in (50, 57, 62, 69)], 52, 0, 'f', 0.9)
fa = [
    (3600, 8, 62),
    (3610, 8, 62),
    (3620, 8, 62),
    (3630, 28, 69),
    (3660, 8, 66),
    (3670, 8, 67),
    (3680, 34, 74),
]
toca('metal', sec(fa, 112), 56, 0, 'm', 0.9, gain=0.55)
toca('metal', sec(fa, 110, -12), 61, 0, 'f', 0.8)
toca(
    'metal',
    sec([(a, d, {62: 57, 69: 66, 66: 62, 67: 64, 74: 69}[n]) for a, d, n in fa], 104),
    60,
    0,
    'f',
    0.8,
)
toca(
    'metal',
    [(F(3630), F(28), n, 104) for n in (38, 50, 57)]
    + [(F(3680), F(36), n, 112) for n in (38, 45, 50, 54)],
    57,
    0,
    'm',
    0.9,
)
toca('cuerdas', [(F(3680), F(36), n, 104) for n in (62, 66, 69, 74, 78)], 48, 0, 'm', 0.8)
toca('violin', sec(fa, 96, 12), 110, 0, 'f', 0.5)

# ═════════ 9 · la fragua (3720–3960)
fr = lee("D3 . D3 F3 . G3 | A3 . G3 F3 . E3 | D3 . D3 F3 . G3 | A3 . C4 . . -", 3720)
for a, d, n in fr:
    if a < 3940:
        pinza(a, n, 0.95, -0.1, 1.2)
        pinza(a, n + 12, 0.45, 0.15, 1.0)
toca('fagot', sec([x for x in fr if x[0] < 3940], acento(76, 20), 0, 0.14), 70, 0, 'f', 0.7)
toca('graves', sec([x for x in fr if x[0] < 3940], acento(74, 22), 0, 0.12), 45, 0, 'f', 0.9)
jiga(3720, 3930, 0.95, botas=True)
toca(
    'bajo',
    [(F(3720 + j * 30), 0.3, [38, 38, 45, 41, 38, 38, 45][j], 88) for j in range(7)],
    32,
    0,
    'f',
    0.9,
    gain=0.7,
)

# ═════════ 10 · el asalto (4050–4950)
pinza(3968, 50, 0.45, 0, 3.5)
pinza(3971, 45, 0.3, 0.1, 3.5)
toca('pad', [(F(4040), F(158), 26, 74), (F(4040), F(158), 38, 58)], 49, 50, 'm', 0.7)
toca(
    'cuerdas',
    [(F(4080), F(60), n, 54) for n in (74, 75)] + [(F(4140), F(58), n, 72) for n in (76, 77)],
    44,
    20,
    'm',
    0.40,
)
hi = [
    (F(4065), F(70), 50, 70),
    (F(4065), F(70), 57, 64),
    (F(4140), F(56), 51, 90),
    (F(4140), F(56), 58, 86),
]
toca('metal', hi, 60, 0, 'f', 0.75)
toca('metal', [(a, d, n - 12, v) for a, d, n, v in hi], 57, 0, 'm', 0.55)
toca('coro', [(F(4110), F(86), 63, 54), (F(4110), F(86), 70, 50)], 53, 0, 'f', 0.55)
X = 2
toca('metal', [(F(4200), F(52), n, 122) for n in (28, 40, 47, 52)], 57, 0, 'm', 1.0)
toca('coro', [(F(4200), F(56), n, 108) for n in (52, 59, 64, 70)], 52, 0, 'f', 0.9)
cama(4200, ['Dm', 'Dm'], 102, X, rf, arp=False)
cama(4320, ['A'], 110, X, rf[:3], dur=30, arp=False)
toca(
    'metal',
    [(F(4320 + q), 0.12, n, 112) for q in (0, 10, 20) for n in (47, 52, 57, 59)],
    61,
    0,
    'f',
    0.7,
)
W0 = 4350
TW = [x for x in lee(RAID, W0, tr=X)]
orquesta(TW, AcR, W0, 108, X, agudo=True, trompetas=True)
cama(W0, AcR, 110, X, rf)
toca(
    'metal',
    [(F(4830 + q), 0.12, n + int(q / 5), 118) for q in (0, 10, 20) for n in (52, 59, 64, 68)],
    61,
    0,
    'f',
    0.8,
)
cama(4830, ['A'], 114, X, (0, 0, 0), dur=30, arp=False)
vi = [40, 52, 59, 64, 68, 71, 76]
toca('metal', [(F(4860), F(66), n, 124) for n in vi[:5]], 61, 0, 'f', 0.8)
toca('metal', [(F(4860), F(66), n, 118) for n in vi[:4]], 60, 0, 'm', 1.0)
toca('coro', [(F(4860), F(72), n, 112) for n in vi[2:]], 52, 0, 'f', 1.0)
toca('cuerdas', [(F(4860), F(70), n, 100) for n in vi[1:]], 48, 0, 'm', 0.8)
toca(
    'metal',
    sec([(4860, 8, 71), (4870, 8, 71), (4880, 8, 71), (4890, 34, 76)], 112),
    56,
    0,
    'm',
    0.8,
    gain=0.55,
)

# ═════════ 11 · amanece (4950–5040)
for a, d, n in lee("B4 . A4 G4 . E4 | D4 . . - - -", 4950, T3 * 1.0):
    pinza(a + 4, n, 0.95, -0.1, 2.6)
for f, n, g in (
    (4954, 43, 0.5),
    (4984, 50, 0.4),
    (5014, 50, 0.6),
    (5017, 57, 0.4),
    (5020, 62, 0.35),
):
    pinza(f, n, g, 0.1, 2.4)
toca(
    'pad',
    [(F(4950), F(62), n, 44) for n in (43, 55, 59)]
    + [(F(5012), F(40), n, 44) for n in (50, 57, 62)],
    49,
    40,
    'm',
    0.5,
    gain=0.5,
)

# ═════════ 12 · los vecinos (5040–5400): el mismo tema, en mayor y con otra gente
V0 = 5040
ve = lee(VEC, V0)
AcV = ['F', 'Bb', 'Gm', 'C', 'Bb', 'C']
toca('acor', sec(ve, acento(88, 20)), 21, 0, 'f', 1.0)
toca('flauta', sec(ve, acento(84, 18), 12), 74, 0, 'f', 0.6)
toca('flauta', sec([x for x in ve if x[0] >= V0 + 180], acento(80, 16), 12), 78, 0, 'f', 0.35)
toca(
    'gaita',
    [(F(V0 + 90), F(268), 41, 60), (F(V0 + 90), F(268), 53, 56), (F(V0 + 90), F(268), 60, 48)],
    109,
    0,
    'f',
    0.45,
)
toca('gaita', sec([x for x in ve if x[0] >= V0 + 90], 72), 109, 0, 'f', 0.45)
bv = acomp(V0, AcV, rasg=0.34)
toca('bajo', bv, 32, 0, 'f', 1.0, gain=0.7)
jiga(V0, V0 + 360, 1.0, palmas=True, botas=True)
toca('panda', pandereta(V0 + 90, V0 + 360), 0, 0, 'f', 0.5, drum=True)
for a, d, n in ve:
    pinza(a, n, 0.6, -0.15, 1.2)

# ═════════ 13 · todo a la vez (5400–5850), un tono arriba
Z0 = 5400
PZ = [x for x in lee(B_, Z0, tr=X) if x[0] < 5820]
AcZ = ['Dm', 'C', 'Am', 'Dm', 'F', 'Am', 'C']
orquesta(PZ, AcZ, Z0, 112, X, agudo=True, trompetas=True)
cama(Z0, AcZ, 112, X)
toca('flauta', sec(PZ, acento(96, 18), 12), 72, 0, 'f', 0.5)
toca('panda', pandereta(Z0, 5820, 76), 0, 0, 'f', 0.6, drum=True)
jiga(Z0, 5820, 1.0, palmas=True, botas=True)
for k in range(4):
    a = 5820 + k * 7.5
    m = [71, 73, 75, 76][k]
    toca('metal', [(F(a), 0.10, n, 122) for n in (m, m - 12, m - 24, m - 5)], 61, 0, 'f', 0.7)
    toca('metal', [(F(a), 0.10, n, 124) for n in (m - 12, m - 24)], 60, 0, 'm', 0.8)
    toca('coro', [(F(a), 0.11, n, 118) for n in (m, m - 12)], 52, 0, 'f', 0.8)
toca(
    'graves',
    [(F(5820 + k * 3.75), 0.05, [40, 52][k % 2] + k // 2, 112) for k in range(8)],
    48,
    40,
    'm',
    1.0,
    gain=0.7,
)

# ═════════ 14 · el nombre (5880) y la frase que faltaba
T0 = 5880
ti = [26, 38, 45, 50, 57, 62, 66, 69, 74]
toca('metal', [(F(T0), F(110), n, 126) for n in ti[1:]], 61, 0, 'f', 0.75)
toca('metal', [(F(T0), F(114), n, 124) for n in (38, 45, 50, 57, 62)], 60, 0, 'm', 1.0)
toca('metal', [(F(T0), F(114), n, 122) for n in (26, 38, 45)], 57, 0, 'm', 0.9)
toca('coro', [(F(T0), F(116), n, 120) for n in (50, 57, 62, 66, 69, 74, 78)], 52, 0, 'f', 1.1)
toca('coro', [(F(T0), F(116), n, 118) for n in (62, 69, 74, 81)], 52, 0, 'm', 0.8)
toca('graves', [(F(T0), F(110), n, 124) for n in (26, 38, 45)], 49, 50, 'm', 0.9, gain=0.7)
toca('campanas', [(F(T0), 3.0, n, 118) for n in (50, 62, 69)], 14, 0, 'f', 0.7)
for a, d, n in lee("B4 . A4 G4 . E4", 6126, 19):
    pinza(a, n, 0.95, -0.1, 3.0)
for f, n, g in (
    (6126, 43, 0.55),
    (6183, 50, 0.4),
    (6240, 62, 1.0),
    (6243, 50, 0.7),
    (6246, 57, 0.55),
    (6249, 66, 0.55),
    (6300, 74, 0.35),
    (6306, 78, 0.25),
    (6312, 81, 0.2),
):
    pinza(f, n, g, 0.05, 3.4)
mas('laud', LA)
mas('tab', TAB)
mas('palmas', PAL)

# ═════════ percusión grande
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
BO = grave(0.55, 170, 44, 0.028, 0.16, 2.8)


def rasca(m, d=0.12):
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


def ritmo(f0, f1, pb, pc, p1, p2, p3, k=1.0, llena=()):
    """Compases de doce corcheas (120 fotogramas); `llena`: compases que acaban en redoble."""
    f, i = f0, 0
    while f < f1 - 1:
        b, j = divmod(i, 12)
        t = F(f) + abs(hum(0.002))
        alt = (b + j) % 2
        if pb[j] != '.':
            pon(bombo, t, BO, 0.75 * k * (1 if pb[j] == 'X' else 0.6))
        if pc[j] != '.':
            pon(cajas, t, CJ if alt else CJb, 0.8 * k * (1 if pc[j] == 'X' else 0.42))
        for p, a, c in ((p1, P1, P1b), (p2, P2, P2b), (p3, P3, P3b)):
            q = 'X' if b in llena and j >= 6 else p[j]
            if q != '.':
                pon(
                    perc,
                    t,
                    a if alt else c,
                    (0.62 if q == 'X' else 0.34) * k * r.uniform(0.92, 1.05),
                )
        f += T3
        i += 1


A1 = ('X....xX.x...', '...X.....X..', 'X....xX....x', '...x....xx.x', '..x.x..x..xx')
A2 = ('X..x.xX..x.x', '...X.....X.x', 'X.xX..X.xX.x', 'X..x.xx..xxx', '.xx.xx.xx.xx')
A3 = ('X..X..X..X..', '...X.x...X.x', 'X.xX.xX.xX.x', 'X.xX.xX.xXxx', '.xx.xx.xxxxx')
ritmo(2220, 2400, *A1, 1.0)
ritmo(
    2730, 2811, 'X..x..X..x..', '............', 'X..x..X..x..', '..x..x..x..x', '............', 0.7
)
ritmo(2850, 3330, *A2, 1.05, (1, 3))
ritmo(3330, 3510, *A3, 1.12)
ritmo(4200, 4350, *A2, 1.05)
ritmo(4350, 4830, *A2, 1.10, (1, 3))
ritmo(5400, 5820, *A3, 1.15, (1,))
ritmo(
    3630, 3720, 'X.....X.....', '...X.....X..', 'X..x..X..x..', '............', '............', 0.7
)
for f in np.arange(4830, 4860, 5):
    pon(perc, F(f), [P1, P2, P3][int(f / 5) % 3], 0.7)
    pon(cajas, F(f), CJ, 0.5)
for k in range(8):
    f = 5820 + k * 3.75
    pon(perc, F(f), [P1, P2, P3][k % 3], 0.6 + 0.04 * k)
    pon(cajas, F(f), CJ if k % 2 else CJb, 0.4 + 0.05 * k)
    (k % 2 == 0) and pon(bombo, F(f), BO, 0.9)
for k, l in enumerate(G):
    pon(perc, F(1980 + l), [P1, P2, P1b, P2b][k % 4], 0.45 + 0.025 * k)
    pon(bombo, F(1980 + l), BO, 0.35 + 0.02 * k)
for i, f in enumerate((4050, 4080, 4110, 4125, 4140, 4155, 4170, 4180, 4190)):
    pon(perc, F(f), P1 if i % 2 else P1b, 0.34 + i * 0.06)
    pon(bombo, F(f), lp(grave(0.5, 78, 38, 0.05, 0.14, 1.6), 160), 0.40 + 0.03 * i)
for f in (2700, 2710, 2720):
    pon(perc, F(f), P1, 0.4)
for f in (3990, 3997, 4020, 4027):
    pon(bombo, F(f), lp(grave(0.5, 78, 38, 0.05, 0.14, 1.6), 160), 0.45)
mas('perc', perc)
mas('bombo', bombo)
mas('cajas', cajas)
for f0, ac, s in (
    (E0, ['Dm', 'F', 'C'], 0),
    (R0, AcR, 0),
    (3330, ['F', 'Am', 'C'], 0),
    (4200, ['Dm', 'Dm'], 2),
    (W0, AcR, 2),
    (Z0, AcZ, 2),
):
    for j, c in enumerate(ac):
        for k in (0, 1, 2, 3, 5) if f0 == E0 else range(6):
            m = RAIZ[c] + s + (0 if RAIZ[c] > 35 else 12)
            x = rasca(m, 0.13 if k % 3 == 0 else 0.095)
            t = F(f0 + j * 60 + k * T3)
            pon(guit, t, x, 0.16, -0.75)
            pon(guit, t + 0.011, rasca(m, 0.12), 0.15, 0.75)
mas('guit', guit)
toca(
    'platos',
    [
        (F(f), 3.0, n, v)
        for f, n, v in (
            (2190, 55, 100),
            (2220, 57, 118),
            (2220, 49, 104),
            (2400, 49, 84),
            (2640, 57, 118),
            (2850, 57, 122),
            (2850, 49, 112),
            (3090, 49, 108),
            (3330, 57, 120),
            (3540, 49, 124),
            (3600, 57, 110),
            (3680, 49, 112),
            (4200, 57, 122),
            (4350, 57, 122),
            (4350, 49, 112),
            (4590, 49, 112),
            (4860, 57, 124),
            (4860, 49, 118),
            (5400, 57, 124),
            (5400, 49, 118),
            (5640, 49, 116),
            (T0, 57, 126),
            (T0, 49, 126),
        )
    ],
    48,
    0,
    'f',
    0.7,
    drum=True,
)
toca(
    'timbal',
    [
        (F(f), 0.8, n, v)
        for f, n, v in [
            (2220, 38, 116),
            (2640, 38, 124),
            (2850, 38, 120),
            (3330, 41, 118),
            (3540, 38, 126),
            (3630, 38, 110),
            (3680, 38, 116),
            (4200, 40, 122),
            (4350, 40, 120),
            (4860, 40, 126),
            (5400, 40, 122),
            (T0, 38, 126),
        ]
    ],
    47,
    0,
    'f',
    0.8,
    gain=0.7,
)

if __name__ == '__main__':
    np.savez(D + 'gameplay_pistas.npz', **{k: v.astype(np.float32) for k, v in S.items()})
    for k, v in S.items():
        print(f'{k:9s} pico {np.abs(v).max():.2f}')
