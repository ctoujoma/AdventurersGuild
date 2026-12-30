"""Mezcla y máster del tráiler de juego (107 s) → sonido/gameplay.wav: cada instrumento a su sitio, cada tramo a su nivel."""

import os, sys, time, re

os.environ.setdefault('DUR', '110')
t00 = time.time()
from base import *
import pyloudnorm as pyln
from scipy.ndimage import minimum_filter1d, uniform_filter1d
from scipy.io import wavfile

FIN = 6420
TF = int(FIN / 60 * SR)
Z = np.load(D + 'gameplay_pistas.npz')
E = np.load(D + 'gameplay_efectos.npz')
FX, AMB = E['fx'].astype(np.float64), E['amb'].astype(np.float64)
HALL, CORTA = sala(2.7, 0.024, 0.6, 3), sala(0.9, 0.008, 0.9, 5)
TAB_ = sala(1.1, 0.012, 0.8, 9)  # la sala de la taberna: madera, cerca


def K(x):
    y = signal.lfilter(
        [1.53512485958697, -2.69169618940638, 1.19839281085285],
        [1, -1.69065929318241, 0.73248077421585],
        x,
        axis=0,
    )
    return signal.lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], y, axis=0)


def acum(x):
    return np.concatenate([[0], np.cumsum((K(x) ** 2).sum(1))])


def nivel(c, a, b):
    i, j = int(F(a) * SR), int(F(b) * SR)
    return -0.691 + 10 * np.log10((c[j] - c[i]) / (j - i) + 1e-12)


def db(x, puntos):
    f, d = zip(*puntos)
    return x * (10 ** (np.interp(np.arange(len(x)) / SR * 60, f, d) / 20))[:, None]


# ───────── ventanas de taberna (instrumentos solos) y de orquesta
ORQ = [(1980, 2640), (2640, 3720), (4050, 4950), (5400, 6120)]
_m = np.zeros(N)
b = int(0.006 * SR)
for a0, b0 in ORQ:
    _m[int(F(a0) * SR) : int(F(b0) * SR)] = 1
_m = uniform_filter1d(_m, b)
LIM = [(int(F(a) * SR), int(F(c) * SR)) for a, c in ORQ]
LIF = [
    (0, int(F(1980) * SR)),
    (int(F(3720) * SR), int(F(4050) * SR)),
    (int(F(4950) * SR), int(F(5400) * SR)),
    (int(F(6120) * SR), N),
]


def activo(x, lims):
    """Sonoridad de los ratos en que suena de verdad."""
    p = (K(x) ** 2).sum(1)
    B = 4800
    v = []
    for a, c in lims:
        q = p[a:c]
        q = q[: len(q) // B * B].reshape(-1, B).mean(1)
        v.append(q)
    v = np.concatenate(v)
    m = v.max()
    return -99 if m < 1e-10 else -0.691 + 10 * np.log10(v[v > m * 10 ** (-1.8)].mean())


# nombre: (nivel en taberna, nivel en orquesta, sala, mojado, ecualización)
def Q(*f):
    def g(x):
        for q in f:
            x = q(x)
        return x

    return g


H, C, S_, P_ = hp, campana, shelf, lp
CAN = dict(
    laud=(
        -17.5,
        -22,
        TAB_,
        0.22,
        Q(lambda x: H(x, 85), lambda x: C(x, 2600, 3.5, 0.7), lambda x: S_(x, 5000, 2.5)),
    ),
    violin=(
        -18.0,
        -23,
        TAB_,
        0.26,
        Q(lambda x: H(x, 230), lambda x: C(x, 1100, -2, 0.9), lambda x: S_(x, 6000, -2)),
    ),
    flauta=(-20.5, -25, TAB_, 0.28, Q(lambda x: H(x, 320), lambda x: C(x, 2800, -2, 0.8))),
    acor=(-21.0, -25, TAB_, 0.22, Q(lambda x: H(x, 190), lambda x: C(x, 700, -2, 0.9))),
    gaita=(-24.0, -28, TAB_, 0.25, Q(lambda x: H(x, 140), lambda x: P_(x, 6500))),
    bajo=(-18.5, -24, CORTA, 0.06, Q(lambda x: H(x, 42), lambda x: C(x, 900, 3, 0.8))),
    tab=(
        -17.5,
        -23,
        TAB_,
        0.18,
        Q(lambda x: H(x, 50), lambda x: C(x, 320, -2.5, 0.9), lambda x: S_(x, 4000, 2)),
    ),
    palmas=(-23.0, -26, TAB_, 0.30, Q(lambda x: H(x, 60))),
    panda=(-29.0, -30, TAB_, 0.20, Q(lambda x: H(x, 2500))),
    pizz=(-18.0, -24, TAB_, 0.28, Q(lambda x: H(x, 110), lambda x: C(x, 1800, 3, 0.8))),
    fagot=(-19.5, -24, TAB_, 0.22, Q(lambda x: H(x, 60), lambda x: C(x, 1000, 2, 0.8))),
    pad=(-25.0, -23, HALL, 0.45, Q(lambda x: H(x, 45))),
    trompa=(-18.0, -16.5, HALL, 0.42, Q(lambda x: H(x, 90), lambda x: C(x, 1600, 2, 0.8))),
    metal=(
        -16.0,
        -15.0,
        HALL,
        0.30,
        Q(
            lambda x: H(x, 95),
            lambda x: C(x, 380, -2.5, 0.9),
            lambda x: C(x, 2700, 4, 0.7),
            lambda x: S_(x, 6000, 3),
        ),
    ),
    coro=(
        -22.0,
        -19.0,
        HALL,
        0.45,
        Q(lambda x: H(x, 200), lambda x: C(x, 2800, 3, 0.8), lambda x: S_(x, 6000, 3)),
    ),
    graves=(
        -20.0,
        -19.0,
        HALL,
        0.12,
        Q(
            lambda x: H(x, 48),
            lambda x: C(x, 110, 1.5, 0.9),
            lambda x: C(x, 320, -2, 0.9),
            lambda x: C(x, 2200, 7, 0.7),
        ),
    ),
    cuerdas=(
        -20.0,
        -19.0,
        HALL,
        0.28,
        Q(lambda x: H(x, 190), lambda x: C(x, 3200, 3.5, 0.7), lambda x: S_(x, 7000, 4)),
    ),
    guit=(-22.0, -23.0, CORTA, 0.06, Q(lambda x: H(x, 120), lambda x: C(x, 1800, 3, 0.8))),
    platos=(-26.0, -25.0, HALL, 0.15, Q(lambda x: H(x, 420))),
    timbal=(-26.0, -25.0, HALL, 0.30, Q(lambda x: H(x, 45))),
    campanas=(-28.0, -27.0, HALL, 0.5, Q(lambda x: H(x, 200))),
    perc=(
        -18,
        -16.0,
        HALL,
        0.16,
        Q(
            lambda x: H(x, 45),
            lambda x: C(x, 300, -4, 0.8),
            lambda x: C(x, 95, 1.5, 1),
            lambda x: S_(x, 2500, 5),
        ),
    ),
    bombo=(
        -20.5,
        -20.5,
        CORTA,
        0.03,
        Q(lambda x: H(x, 38), lambda x: C(x, 260, -4, 0.9), lambda x: C(x, 3500, 6, 0.7)),
    ),
    cajas=(-20, -20.0, HALL, 0.18, Q(lambda x: H(x, 150), lambda x: S_(x, 5000, 3))),
    perc2=(-24, -22.0, HALL, 0.30, Q(lambda x: H(x, 120))),
)
MUS, GOL = np.zeros((N, 2)), np.zeros((N, 2))
for k in Z.files:
    nt, no, ir, m, eq = CAN[k]
    x = eq(Z[k].astype(np.float64))
    ga = np.zeros(N)
    r = []
    for obj, lims, mk in ((nt, LIF, 1 - _m), (no, LIM, _m)):
        l = activo(x, lims)
        g = 0 if l < -90 else 10 ** ((obj - l) / 20)
        ga += mk * g
        r.append(f'{l:.0f}→{obj}' if l > -90 else '·')
    print(f'{k:9s}', *r)
    x = x * ga[:, None]
    if k in ('perc', 'cajas'):
        x = np.tanh(x * 1.3) / 1.3
    x = rev(x, ir, 1.0, m)
    if k in ('perc', 'bombo', 'cajas', 'perc2'):
        GOL += x
    else:
        MUS += x
    if k == 'bombo':
        bom = np.clip(env_seg(Z[k].astype(np.float64)[:, :1], 0.002, 0.12) / 0.8, 0, 1)
MUS *= (1 - 0.28 * bom)[:, None]
FXR = rev(S_(C(FX, 300, -2.5, 0.8), 3500, 2.0), TAB_, 1.0, 0.12)
FXR = rev(FXR, HALL, 1.0, 0.05)
ll = np.clip(env_seg(FXR, 0.002, 0.16) / 0.9, 0, 1)
MUS *= (1 - 0.38 * ll)[:, None]
GOL *= (1 - 0.32 * ll)[:, None]

# ───────── niveles por tramo (LUFS medios de cada capa; None: como venga)
TR = [  # a, b, música, percusión, efectos, ambiente
    (0, 480, -21, None, -27.5, -36),
    (480, 720, -18.5, None, -21.5, -37),
    (720, 960, -17, None, -21.5, None),
    (960, 1290, -15.8, None, -21.5, None),
    (1290, 1440, -16.5, None, -25, -31),
    (1440, 1620, -20.5, None, -25.5, -29.5),
    (1620, 1758, -19, None, -20.5, None),
    (1758, 1800, -21, None, -15.5, None),
    (1800, 1980, -17.8, None, -19, -36),
    (1980, 2100, -16.8, -19.5, -16.5, None),
    (2100, 2190, -14.6, -17, -15.5, None),
    (2190, 2220, -12.8, -17, -11.5, None),
    (2220, 2400, -13.4, -15, -17.5, None),
    (2400, 2520, -18.5, None, -23, -33),
    (2520, 2640, -17.5, None, -22, -26),
    (2640, 2730, -14.5, -18, -10.8, -34),
    (2730, 2811, -17.5, -18, -16, None),
    (2811, 2850, -22, -24, -15, None),
    (2850, 3090, -13, -14.5, -13.2, None),
    (3090, 3330, -12.8, -14.3, -13.6, None),
    (3330, 3540, -11.9, -13.6, -13, None),
    (3540, 3600, -14, -20, -10.6, None),
    (3600, 3720, -13.2, -17, -17, None),
    (3720, 3960, -17.5, None, -17, -34),
    (3960, 4050, -30, -26, -28, -31),
    (4050, 4150, -23, -21, -24, -26.5),
    (4150, 4200, -20, -19, -14, None),
    (4200, 4260, -13.8, -14.8, -10.8, None),
    (4260, 4350, -13.4, -14.6, -16, None),
    (4350, 4590, -12.4, -14, -13, None),
    (4590, 4830, -11.8, -13.4, -12.8, None),
    (4830, 4860, -12.5, -14, -12, None),
    (4860, 4950, -12.6, -18, -14, None),
    (4950, 5040, -20.5, None, -28, -27),
    (5040, 5220, -16.8, None, -22.5, -30),
    (5220, 5400, -15.6, None, -23, -29),
    (5400, 5640, -11.4, -13, -13, None),
    (5640, 5820, -11, -12.6, -12.6, None),
    (5820, 5850, -11.5, -12.8, -11, None),
    (5850, 5880, -40, -40, -15, None),
    (5880, 6000, -12, -14, -10.8, None),
    (6120, 6420, -21, None, -27, -35),
]


def reparte(x, col):
    c = acum(x)
    pts = []
    g = 0.0
    for q in TR:
        a, b, o = q[0], q[1], q[col]
        if o is not None:
            l = nivel(c, a, b)
            if l > -75:
                g = float(np.clip(o - l, -40, 26))
        pts += [(a - 0.8 if a else 0, pts[-1][1] if pts else g), (a, g)]
    pts.append((N / SR * 60, g))
    return db(x, pts)


MUS, GOL, FXR, AMB = (reparte(x, i + 2) for i, x in enumerate((MUS, GOL, FXR, AMB)))
# dentro de un tramo, el nivel también cuenta algo
MUS = db(
    MUS,
    [
        (0, 0),
        (1980, -2),
        (2100, 1),
        (2101, -2),
        (2189, 2),
        (2190, 0),
        (2520, -2),
        (2639, 3),
        (2640, 0),
        (2730, -3),
        (2811, 2),
        (2812, 0),
        (4050, -3),
        (4149, 1),
        (4150, 0),
        (6420, 0),
    ],
)
GOL = db(
    GOL,
    [
        (0, 0),
        (1980, -2),
        (2100, 1),
        (2101, -2),
        (2189, 2),
        (2190, 0),
        (2730, -3),
        (2811, 2),
        (2812, 0),
        (4050, -4),
        (4149, 2),
        (4150, 0),
        (6420, 0),
    ],
)
mus = comp(MUS + GOL, -9, 1.7, 0.015, 0.18, 0.0)
mez = mus + FXR + AMB


def corta(x, f0, f1, ini=5, fin=40):
    g = np.ones(len(x))
    a, b = int(F(f0) * SR), int(F(f1) * SR)
    g[a:b] = 0
    n = int(ini / 1000 * SR)
    g[a : a + n] = np.linspace(1, 0, n)
    m = int(fin / 1000 * SR)
    g[b - m : b] = np.linspace(0, 1, m)
    return x * g[:, None]


seco = mez.copy()
for a, b, dbc in ((3960, 3972, -19), (5850, 5861, -15)):  # calla todo; queda la sala, sorda y lejos
    i0 = int(F(a) * SR)
    w = seco[i0 - int(0.30 * SR) : i0].copy()
    w[-240:] *= np.linspace(1, 0, 240)[:, None]
    c = np.stack([signal.fftconvolve(w[:, q], HALL[:, q]) for q in (0, 1)], 1)[len(w) :]
    c = lp(hp(c, 90), 1700)
    n = min(len(c), N - i0, int(2.2 * SR))
    t = np.arange(n) / SR
    c = c[:n] * np.exp(-t / 0.42)[:, None]
    r0 = np.sqrt((c[: int(0.1 * SR)] ** 2).mean()) + 1e-9
    w0 = np.sqrt((w**2).mean())
    mez = corta(mez, a, b)
    mez[i0 : i0 + n] += c * (w0 / r0) * 10 ** (dbc / 20)
mez = mez[:TF]
# ───────── máster
REFE = {
    25: -9,
    31.5: -4,
    40: -1,
    50: 0,
    63: 0.3,
    80: 0,
    100: -1,
    125: -2,
    160: -3.5,
    200: -5,
    250: -6,
    315: -7,
    400: -8,
    500: -9,
    630: -10,
    800: -11,
    1000: -12,
    1250: -13,
    1600: -14,
    2000: -15.2,
    2500: -16.6,
    3150: -18,
    4000: -19.6,
    5000: -21.4,
    6300: -23.4,
    8000: -25.8,
    10000: -28.6,
    12500: -32,
    16000: -37,
}
fb = np.array(list(REFE))
trozo = np.vstack(
    [mez[int(F(a) * SR) : int(F(b) * SR)] for a, b in ((2850, 3540), (4350, 4860), (5400, 5820))]
).mean(1)
fw, Pw = signal.welch(trozo, SR, nperseg=16384)
v = np.array([10 * np.log10(Pw[(fw >= f / 1.122) & (fw < f * 1.122)].sum() + 1e-14) for f in fb])
dif = np.array(list(REFE.values())) - v
dif -= dif[(fb >= 250) & (fb <= 3150)].mean()
dif = np.convolve(np.pad(dif, 1, 'edge'), [0.25, 0.5, 0.25], 'valid')
dif = np.clip(dif * 0.75, -7, 6)
print('ajuste', ' '.join(f'{f:g}:{d:+.0f}' for f, d in zip(fb, dif)))
fr = np.concatenate([[0], fb, [20000, SR / 2]])
ga = 10 ** (np.concatenate([[dif[0]], dif, [dif[-1], dif[-1]]]) / 20)
fir = signal.firwin2(4097, fr, ga, fs=SR)
x = np.stack([signal.fftconvolve(mez[:, c], fir, 'same') for c in (0, 1)], 1)
x = hp(x, 30)
M, Sd = x.mean(1), (x[:, 0] - x[:, 1]) / 2
Sd = hp(Sd, 130) * 1.12
x = np.stack([M + Sd, M - Sd], 1)
met = pyln.Meter(SR)


def limita(x, techo=10 ** (-1.3 / 20), ant=0.003, rel=0.07):
    up = np.stack([signal.resample_poly(x[:, c], 4, 1) for c in (0, 1)], 1)
    p = np.abs(up).max(1)[: len(x) * 4].reshape(-1, 4).max(1)
    g = np.minimum(1, techo / (p + 1e-9))
    L = int(ant * SR)
    g = minimum_filter1d(g, 2 * L + 1)
    B = 16
    gg = g[: len(g) // B * B].reshape(-1, B).min(1)
    q = np.empty_like(gg)
    kb = np.exp(-B / (rel * SR))
    e = 1.0
    for i, v in enumerate(gg):
        e = v if v < e else v + (e - v) * kb
        q[i] = e
    o = np.repeat(q, B)
    o = np.pad(o, (0, len(g) - len(o)), 'edge')
    return x * np.minimum(uniform_filter1d(o, L), 1)[:, None], o


obj = float(sys.argv[1]) if len(sys.argv) > 1 else -13.5
gk = 1.0
for _ in range(5):
    z = x * gk
    y = np.where(np.abs(z) < 0.7, z, np.sign(z) * (0.7 + 0.45 * np.tanh((np.abs(z) - 0.7) / 0.45)))
    y, red = limita(y)
    l = met.integrated_loudness(y)
    gk *= 10 ** ((obj - l) / 20 * 0.95)
f = int(0.05 * SR)
y[-f:] *= np.linspace(1, 0, f)[:, None]
wavfile.write(
    D + 'gameplay.wav',
    SR,
    (np.clip(y, -1, 1) * 32767 + np.random.default_rng(1).triangular(-1, 0, 1, y.shape)).astype(
        np.int16
    ),
)
up = np.abs(np.stack([signal.resample_poly(y[:, c], 4, 1) for c in (0, 1)], 1)).max()
print(
    f'sonoridad {met.integrated_loudness(y):.1f} LUFS · pico real {20 * np.log10(up):.2f} dBTP · {len(y) / SR:.3f} s · limitador máx {20 * np.log10(red.min()):.1f} dB · ganancia {20 * np.log10(gk):.1f} dB · {time.time() - t00:.0f} s'
)
g60 = lambda q: (q[:TF] * gk).astype(np.float32)
np.savez(D + 'gameplay_buses.npz', mus=g60(MUS), gol=g60(GOL), fx=g60(FXR), amb=g60(AMB))
c = acum(y)
print('por tramos', ' '.join(f'{a}:{nivel(c, a, min(b, FIN - 1)):.1f}' for a, b, *_ in TR))
