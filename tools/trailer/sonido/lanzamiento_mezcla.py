"""Mezcla y máster del vídeo de lanzamiento (60,000 s) → sonido/lanzamiento.wav: cada capa a su nivel en cada tramo, y silencios de verdad."""

import time
from base import *
import pyloudnorm as pyln
from scipy.ndimage import minimum_filter1d, uniform_filter1d

t00 = time.time()
T60 = int(60 * SR)
E = np.load(D + 'lanzamiento_efectos.npz')
FX, AMB = E['fx'].astype(np.float64), E['amb'].astype(np.float64)
P = {k: v.astype(np.float64) for k, v in dict(np.load(D + 'lanzamiento_pistas.npz')).items()}
HALL, CORTA = sala(2.7, 0.024, 0.6, 3), sala(0.9, 0.008, 0.9, 5)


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


# ───────── instrumentos: limpieza, nivel relativo (LUFS medios a tope) y sala
#            nivel   sala  mojado  ecualización
CAN = dict(
    metal=(
        -15.0,
        HALL,
        0.30,
        lambda x: shelf(campana(campana(hp(x, 95), 380, -2.5, 0.9), 2700, 4.0, 0.7), 6000, 3),
    ),
    coro=(-19.0, HALL, 0.45, lambda x: shelf(campana(hp(x, 200), 2800, 3.0, 0.8), 6000, 3)),
    perc=(
        -16.0,
        HALL,
        0.16,
        lambda x: shelf(campana(campana(hp(x, 45), 300, -4, 0.8), 95, 1.5, 1), 2500, 5),
    ),
    bombo=(-20.5, CORTA, 0.03, lambda x: campana(campana(hp(x, 38), 260, -4, 0.9), 3500, 6, 0.7)),
    cajas=(-20.0, HALL, 0.18, lambda x: shelf(hp(x, 150), 5000, 3)),
    graves=(
        -19.0,
        HALL,
        0.12,
        lambda x: campana(campana(campana(hp(x, 48), 110, 1.5, 0.9), 320, -2, 0.9), 2200, 7, 0.7),
    ),
    cuerdas=(-19.0, HALL, 0.28, lambda x: shelf(campana(hp(x, 210), 3200, 3.5, 0.7), 7000, 4)),
    violin=(-23.0, HALL, 0.32, lambda x: hp(x, 250)),
    guit=(-22.0, CORTA, 0.06, lambda x: campana(hp(x, 120), 1800, 3, 0.8)),
    platos=(-25.0, HALL, 0.15, lambda x: hp(x, 420)),
    timbal=(-26.0, HALL, 0.30, lambda x: hp(x, 45)),
)
REF = [(800, 1550), (2100, 2550), (2600, 3000)]
MUS, GOL = np.zeros((N, 2)), np.zeros((N, 2))
for k, (n, ir, m, eq) in CAN.items():
    x = eq(P[k])
    c = acum(x)
    l = 10 * np.log10(np.mean([10 ** (nivel(c, *q) / 10) for q in REF]))
    x = x * 10 ** ((n - l) / 20)
    if k in ('perc', 'cajas'):
        x = np.tanh(x * 1.3) / 1.3
    x = rev(x, ir, 1.0, m)
    if k in ('perc', 'bombo', 'cajas'):
        GOL += x
    else:
        MUS += x
extra = lambda k, g, m, eq=lambda x: x: rev(eq(P[k]) * g, HALL, 1.0, m)
SUAVE = extra(
    'laud', 1.0, 0.36, lambda x: shelf(campana(hp(x, 85), 2600, 4, 0.7), 5000, 3)
) + extra('pad', 0.55, 0.5, lambda x: hp(x, 60))
MUS += extra('campanas', 0.35, 0.5)
GOL += extra('perc2', 0.8, 0.3, lambda x: hp(x, 120))
# el bombo y los golpes hacen sitio
bom = np.clip(env_seg(P['bombo'][:, :1], 0.002, 0.12) / 0.8, 0, 1)
MUS *= (1 - 0.30 * bom)[:, None]
FXR = rev(shelf(campana(FX, 300, -2.5, 0.8), 3500, 2.5), HALL, 1.0, 0.13)
ll = np.clip(env_seg(FXR, 0.002, 0.16) / 0.9, 0, 1)
MUS *= (1 - 0.42 * ll)[:, None]
GOL *= (1 - 0.35 * ll)[:, None]

# ───────── niveles por tramo (LUFS medios de cada capa; None: como venga del tramo anterior)
TR = [  # a, b, música, golpes, suave, efectos, ambiente
    (0, 100, None, None, None, -10.0, -26),
    (100, 200, None, None, None, -8.6, -30),
    (200, 400, None, None, -23.0, -18.5, -34),
    (400, 600, None, None, -22.5, -21, -35),
    (600, 700, -21, -21, -26, -19, None),
    (700, 775, -15.5, -16, None, -14.5, None),
    (775, 800, -26, -26, None, -17, None),
    (800, 900, -13, -15, None, -15.5, None),
    (900, 1100, -13.2, -15, None, -14.8, None),
    (1100, 1200, -12.6, -15, None, -20, None),
    (1200, 1400, -13, -14.5, None, -13.5, None),
    (1400, 1600, -12.6, -14.2, None, -13.5, None),
    (1600, 1800, -34, -30, -26, -36, -37),
    (1800, 1900, -23, -23, None, -25, -33),
    (1900, 2000, -20, -21, None, -20.5, -33),
    (2000, 2050, -24, -34, None, -26, -36),
    (2050, 2100, -20, -19, None, -11.5, None),
    (2100, 2200, -13.5, -14.5, None, -11.5, None),
    (2200, 2400, -13, -14, None, -14, None),
    (2400, 2600, -12.6, -14, None, -12, None),
    (2600, 2800, -11.6, -13.2, None, -14, None),
    (2800, 3000, -11.2, -13, None, -14, None),
    (3000, 3100, -11.5, -12.5, None, -12.5, None),
    (3100, 3170, -31, -25, None, -28, -31),
    (3170, 3200, -29, -22, None, -20, -31),
    (3200, 3250, -11, -13, None, -8.2, None),
    (3250, 3300, -24, -24, None, -20, None),
    (3300, 3400, -10.8, -13, -24, -11, None),
    (3400, 3475, -21, None, -20.5, -27, -40),
    (3475, 3600, -36, None, -21, -33, -38),
]


def reparte(x, col, nom):
    """Lleva la capa a su nivel tramo a tramo; el cambio, justo antes de cada corte."""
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
    pts.append((3600, g))
    return db(x, pts)


MUS, GOL, SUAVE, FXR, AMB = (
    reparte(x, i + 2, '') for i, x in enumerate((MUS, GOL, SUAVE, FXR, AMB))
)
# dentro de algunos tramos, el nivel también cuenta algo
MUS = db(
    MUS,
    [
        (600, -4),
        (700, 3),
        (701, -3),
        (775, 2),
        (776, 0),
        (1800, -3),
        (1899, 2),
        (1900, 1),
        (1960, -1),
        (2000, 0),
        (3600, 0),
    ],
)
GOL = db(
    GOL,
    [
        (600, -4),
        (700, 3),
        (701, -3),
        (775, 2),
        (776, 0),
        (1800, -4),
        (1899, 2),
        (1900, 0),
        (3600, 0),
    ],
)
FXR = db(
    FXR,
    [
        (600, -3),
        (700, 2),
        (701, -2),
        (775, 1.5),
        (776, 0),
        (1800, -3),
        (1899, 1),
        (1900, 0),
        (3600, 0),
    ],
)
mus = comp(MUS + GOL, -9, 1.7, 0.015, 0.18, 0.0)
mez = mus + SUAVE + FXR + AMB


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
for a, b, dbc in (
    (174.6, 199, -15),
    (1599.6, 1614, -17),
    (3250, 3281, -16),
):  # calla todo; queda la sala, sorda y lejos
    i0, i1 = int(F(a) * SR), int(F(b) * SR)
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
mez = mez[:T60]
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
    [mez[int(F(a) * SR) : int(F(b) * SR)] for a, b in ((800, 1600), (2100, 2600), (2600, 3100))]
).mean(1)
fw, Pw = signal.welch(trozo, SR, nperseg=16384)
v = np.array([10 * np.log10(Pw[(fw >= f / 1.122) & (fw < f * 1.122)].sum() + 1e-14) for f in fb])
dif = np.array(list(REFE.values())) - v
dif -= dif[(fb >= 250) & (fb <= 3150)].mean()
dif = np.convolve(np.pad(dif, 1, 'edge'), [0.25, 0.5, 0.25], 'valid')
dif = np.clip(dif * 0.85, -10, 7)
print('ajuste', ' '.join(f'{f:g}:{d:+.0f}' for f, d in zip(fb, dif)))
fr = np.concatenate([[0], fb, [20000, SR / 2]])
ga = 10 ** (np.concatenate([[dif[0]], dif, [dif[-1], dif[-1]]]) / 20)
fir = signal.firwin2(4097, fr, ga, fs=SR)
x = np.stack([signal.fftconvolve(mez[:, c], fir, 'same') for c in (0, 1)], 1)
x = hp(x, 30)
M, Sd = x.mean(1), (x[:, 0] - x[:, 1]) / 2
Sd = hp(Sd, 130) * 1.15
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


obj = float(sys.argv[1]) if len(sys.argv) > 1 else -12.5
gk = 1.0
for _ in range(6):
    z = x * gk
    y = np.where(np.abs(z) < 0.7, z, np.sign(z) * (0.7 + 0.45 * np.tanh((np.abs(z) - 0.7) / 0.45)))
    y, red = limita(y)
    l = met.integrated_loudness(y)
    gk *= 10 ** ((obj - l) / 20 * 0.9)
f = int(0.05 * SR)
y[-f:] *= np.linspace(1, 0, f)[:, None]
from scipy.io import wavfile

wavfile.write(
    D + 'lanzamiento.wav',
    SR,
    (np.clip(y, -1, 1) * 32767 + np.random.default_rng(1).triangular(-1, 0, 1, y.shape)).astype(
        np.int16
    ),
)
up = np.abs(np.stack([signal.resample_poly(y[:, c], 4, 1) for c in (0, 1)], 1)).max()
print(
    f'sonoridad {met.integrated_loudness(y):.1f} LUFS · pico real {20 * np.log10(up):.2f} dBTP · {len(y) / SR:.3f} s · limitador máx {20 * np.log10(red.min()):.1f} dB · ganancia {20 * np.log10(gk):.1f} dB · {time.time() - t00:.0f} s'
)
g60 = lambda q: (q[:T60] * gk).astype(np.float32)
np.savez(
    D + 'lanzamiento_buses.npz', mus=g60(MUS + GOL), fx=g60(FXR), suave=g60(SUAVE), amb=g60(AMB)
)
# espectro medio por tercios frente a una curva de referencia de tráiler
ref = {
    k: REFE[k] for k in (40, 50, 80, 125, 200, 315, 500, 800, 1250, 2000, 3150, 5000, 8000, 12500)
}
for a, b, n in ((800, 1200, 'D1'), (1200, 1600, 'D3'), (2100, 2600, 'F2'), (2600, 3100, 'G')):
    s = y[int(F(a) * SR) : int(F(b) * SR)].mean(1)
    v = {f: 10 * np.log10((bp(s, f / 1.122, f * 1.122) ** 2).mean() + 1e-12) for f in ref}
    o = np.mean([v[f] - ref[f] for f in ref])
    print(n, ' '.join(f'{f}:{v[f] - ref[f] - o:+.0f}' for f in ref))
