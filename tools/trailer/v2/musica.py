"""Música del tráiler v2: todo sintetizado con numpy, sin muestras. 150 pulsos por minuto, re menor.

El hilo es un motivo de seis notas, una por color de respuesta: suena en las seis paradas, vuelve en el
tercer golpe y cierra el rótulo. `python3 musica.py <salida.wav>`
"""
import sys
import wave
import numpy as np
import scipy.signal as sg

SR = 48000
DUR = 61.6
N = int(SR * DUR)
B = .4
rng = np.random.default_rng(11)
PISTAS = {k: np.zeros((2, N)) for k in ('bat', 'bajo', 'mus', 'fx')}


def t_(d):
    return np.arange(int(d * SR)) / SR


def pon(p, s, at, g=1.0, pan=0.0):
    i = int(round(at * SR))
    if i < 0:
        s = s[..., -i:]
        i = 0
    n = min(s.shape[-1], N - i)
    if n <= 0:
        return
    M = PISTAS[p]
    if s.ndim == 2:
        M[:, i:i + n] += s[:, :n] * g
    else:
        M[0, i:i + n] += s[:n] * g * np.cos((pan + 1) * np.pi / 4) * 1.414
        M[1, i:i + n] += s[:n] * g * np.sin((pan + 1) * np.pi / 4) * 1.414


def hz(n):
    return 440 * 2 ** ((n - 69) / 12)


def fil(x, f, tipo='low', o=2):
    return sg.sosfilt(sg.butter(o, f, tipo, fs=SR, output='sos'), x)


def saw(f, t, ph=0.0):
    return 2 * ((f * t + ph) % 1) - 1


def env(t, a, d):
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / d)


def barre(x, fcs, q=4096):
    """Paso bajo que se mueve: `fcs(k)` da el corte en cada punto de 0 a 1."""
    out = np.zeros_like(x)
    w = np.hanning(2 * q)
    for i in range(-q, len(x), q):
        a, b = max(0, i), min(len(x), i + 2 * q)
        s = fil(x[max(0, a - 4096):b], min(20000, max(60, fcs(min(1, (i + q) / len(x))))))[-(b - a):]
        out[a:b] += s * w[a - i:b - i]
    return out


IRS = {}


def sala(x, seg=2.5, mez=.35, bri=6000):
    n = int(seg * SR)
    if (seg, bri) not in IRS:
        tt = np.arange(n) / SR
        IRS[seg, bri] = np.stack([fil(rng.standard_normal(n) * np.exp(-tt * 6.9 / seg), bri) for _ in range(2)])
    x = np.concatenate([x, np.zeros((*x.shape[:-1], int(seg * .6 * SR)))], -1)
    y = np.stack([x, x]) if x.ndim == 1 else x
    w = np.stack([sg.fftconvolve(y[c], IRS[seg, bri][c])[:y.shape[1]] for c in range(2)])
    return y * (1 - mez) + w * (np.abs(y).max() / (np.abs(w).max() + 1e-9)) * mez


# ---------- Instrumentos ----------
def bombo(largo=.22):
    t = t_(.6)
    f = 47 + 150 * np.exp(-t * 34)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(t, .001, largo)
    s += fil(rng.standard_normal(len(t)), [1500, 7000], 'band') * env(t, .0003, .006) * .9
    return np.tanh(s * 2.4)


def caja():
    t = t_(.5)
    n = fil(rng.standard_normal(len(t)), [900, 11000], 'band') * env(t, .0005, .10)
    c = (np.sin(2 * np.pi * (185 + 90 * np.exp(-t * 60)) * t) + .5 * np.sin(2 * np.pi * 330 * t)) * env(t, .0005, .07)
    return sala(np.tanh((n * 1.3 + c) * 2.0), 1.0, .22, 8000)


def plato(d=.03):
    t = t_(.25)
    m = sum(np.sign(np.sin(2 * np.pi * f * t)) for f in (3170, 4210, 5430, 6790, 8120)) * .15
    return fil(rng.standard_normal(len(t)) * .7 + m, 7500, 'high') * env(t, .0004, d)


def tambor(n=0):
    t = t_(1.3)
    f = (62 + 6 * n) + 80 * np.exp(-t * 20)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(t, .002, .30)
    s += fil(rng.standard_normal(len(t)), [90, 1400], 'band') * env(t, .0008, .05) * 1.6
    return sala(np.tanh(s * 1.8), 2.2, .32)


def golpe(k=1.0):
    t = t_(3.6)
    f = 30 + 95 * np.exp(-t * 11)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(t, .002, .9 * k)
    s += fil(rng.standard_normal(len(t)), 6500) * env(t, .0005, .10) * 1.1
    s += fil(rng.standard_normal(len(t)), [200, 2500], 'band') * env(t, .001, .5) * .25
    return sala(np.tanh(s * 1.7), 3.6, .38)


def braam(n=38, d=1.6, bri=1.0):
    t = t_(d + .8)
    s = np.zeros((2, len(t)))
    for m, g in [(n, 1), (n + 12, .8), (n + 7, .45), (n - 12, .8), (n + 24, .2)]:
        for j, c in enumerate((-.13, -.04, .05, .14)):
            s[j % 2] += g * saw(hz(m) * 2 ** (c / 12), t, rng.random())
    e = np.minimum(1, t / .02) * np.exp(-t / (d * .6))
    s = np.stack([barre(x, lambda k: 220 + bri * 3600 * np.exp(-k * 4.5)) for x in s])
    s = np.tanh(s * e * .9)
    return sala(s + np.sin(2 * np.pi * hz(n - 12) * t) * e * .6, 3.0, .28)


def reese(n, d, bri=1.0):
    """El bajo: tres sierras que se pelean, mordido y con el filtro que habla."""
    t = t_(d)
    s = sum(saw(hz(n) * 2 ** (c / 12), t, rng.random()) for c in (-.14, 0, .15))
    s = np.tanh(s * 1.6)
    s = barre(s, lambda k: 260 + 1700 * bri * (1 - k) ** 1.5, 1024)
    e = np.minimum(1, t / .004) * np.minimum(1, (d - t) / .02)
    return np.tanh(s * 1.8) * e * .7 + np.sin(2 * np.pi * hz(n) * t) * e * .7


def pulsa(n, d=.16, corte=2200):
    t = t_(d + .1)
    s = saw(hz(n), t) + saw(hz(n) * 1.006, t, .3) + .6 * np.sign(np.sin(2 * np.pi * hz(n - 12) * t))
    return np.tanh(fil(s, corte) * env(t, .002, d * .5) * 1.1)


def acorde(ns, d, corte=5000, a=.005):
    t = t_(d)
    s = np.zeros((2, len(t)))
    for n in ns:
        for j in range(6):
            s[j % 2] += saw(hz(n) * 2 ** ((j - 2.5) * .055 / 12), t, rng.random())
    e = np.minimum(1, t / a) * np.minimum(1, np.maximum(0, d - t) / .06)
    s = np.stack([fil(fil(x, corte), 160, 'high') for x in s]) / (len(ns) * 2.2)
    return sala(s * e, 2.0, .3)


def coro(ns, d, a=.5):
    t = t_(d)
    s = np.zeros((2, len(t)))
    for n in ns:
        for j in range(4):
            v = hz(n) * 2 ** ((j - 1.5) * .11 / 12) * (1 + .005 * np.sin(2 * np.pi * (4.6 + .3 * j) * t + rng.random() * 6))
            f = 2 * np.pi * np.cumsum(v) / SR
            s[j % 2] += np.sin(f) + .5 * np.sin(2 * f) + .25 * np.sin(3 * f)
    e = np.minimum(1, t / a) * np.minimum(1, np.maximum(0, d - t) / .3)
    s = np.stack([fil(x, [220, 3200], 'band') for x in s]) * e / (len(ns) * 3)
    return sala(s, 3.2, .5)


def metal(n, d=1.2, dur=1.8):
    """La parada: un yunque afinado."""
    t = t_(dur)
    s = sum(g * np.sin(2 * np.pi * hz(n) * r * t + rng.random()) * env(t, .0006, d * k)
            for r, g, k in [(1, 1, 1), (2.0, .7, .6), (2.76, .55, .4), (5.4, .4, .2), (8.93, .25, .1)])
    s += fil(rng.standard_normal(len(t)), 5000, 'high') * env(t, .0003, .015)
    return sala(np.tanh(s * .9), 2.6, .35, 9000)


def subida(d, f0=300, f1=11000):
    t = t_(d)
    k = t / d
    n = barre(rng.standard_normal(len(t)), lambda q: f0 + (f1 - f0) * q ** 2, 2048)
    n = fil(n, 250, 'high')
    f = 90 * 2 ** (k * 3.2)
    s = fil(saw(1, np.cumsum(f) / SR) + saw(1, np.cumsum(f * 1.007) / SR), 5000) * .22
    trem = .6 + .4 * np.sign(np.sin(2 * np.pi * np.cumsum(5 + 25 * k ** 2) / SR))
    return sala((n * .9 + s * trem) * k ** 1.8, 1.2, .25)


def aspira(d=.8):
    """Todo hacia dentro, justo antes del golpe."""
    t = t_(d)
    n = fil(rng.standard_normal(len(t)), [300, 9000], 'band') * (t / d) ** 3.5
    return np.stack([n, np.roll(n, 300)]) * .9


def corte():
    """El tajo de un cambio de plano."""
    t = t_(.28)
    n = rng.standard_normal(len(t))
    return barre(n, lambda k: 9000 * np.exp(-((k - .3) / .22) ** 2) + 300, 512) * np.exp(-((t - .08) / .06) ** 2)


def tic(f=3200):
    t = t_(.07)
    return fil(rng.standard_normal(len(t)), 3500, 'high') * env(t, .0002, .006) + np.sin(2 * np.pi * f * t) * env(t, .0002, .012) * .6


def latido():
    t = t_(.5)
    return np.tanh(np.sin(2 * np.pi * np.cumsum(38 + 45 * np.exp(-t * 22)) / SR) * env(t, .004, .11) * 1.8)


def fondo(d, n=26):
    t = t_(d)
    s = sum(g * (saw(hz(m), t, rng.random()) + saw(hz(m) * 1.004, t, rng.random())) for m, g in [(n, 1), (n + 7, .4), (n + 12, .6), (n + 24, .15)])
    s = barre(s, lambda k: 220 + 700 * k) * .25 * np.minimum(1, t / .3)
    return sala(s, 2.5, .4)


def ala():
    t = t_(.12)
    return fil(rng.standard_normal(len(t)), [500, 2600], 'band') * np.sin(np.pi * t / .12) ** 2


print('instrumentos')
K, C, T3 = bombo(), caja(), [tambor(i) for i in range(4)]
PC, PA = plato(.025), plato(.10)
G1, G2 = golpe(1.0), golpe(1.5)
TAJO = corte()
SEIS = [62, 65, 67, 69, 72, 74]   # el motivo: re fa sol la do re
GRADOS = [(38, (62, 65, 69)), (34, (62, 65, 70)), (41, (60, 65, 69)), (36, (60, 64, 67))]   # rem Sib Fa Do


def ritmo(a, b, lleno=1.0, bajo=True, cuatro=False):
    """La batería del tráiler: roto a 150, con la caja en el dos y el cuatro."""
    n = int(round((b - a) / (B / 4)))
    for i in range(n):
        t, p = a + i * B / 4, i % 16
        if (p in (0, 6, 10) or (cuatro and p % 4 == 0)):
            pon('bat', K, t, .95)
        if p in (4, 12):
            pon('bat', C, t, .72)
        if p in (7, 15) and lleno > .6:
            pon('bat', C, t, .16)
        if p % 2 == 0:
            pon('bat', PA if p % 8 == 2 else PC, t, .20 * lleno, .3)
        else:
            pon('bat', PC, t, .10 * lleno, -.35)
        if p in (0, 3, 6, 8, 11, 14) and lleno > .4:
            pon('bat', T3[(p * 3) % 4], t, .22 * lleno, .5 * (-1) ** p)
    if bajo:
        for i in range(int(round((b - a) / (4 * B)))):
            r = GRADOS[i % 4][0]
            for p, d in [(0, 2), (3, 2), (6, 1.5), (8, 1.5), (10, 2), (13, 1), (14, 2)]:
                t = a + i * 4 * B + p * B / 4
                if t < b - .01:
                    pon('bajo', reese(r + (12 if p in (6, 13) else 0), d * B / 4 * .92, lleno), t, .62)


def arpegio(a, b, c0, c1, g, oct_=0):
    P = [0, 1, 2, 1, 0, 2, 1, 2]
    for i in range(int(round((b - a) / (B / 4)))):
        t = a + i * B / 4
        ns = GRADOS[int((t - a + 1e-6) / (4 * B)) % 4][1]
        k = (t - a) / (b - a)
        pon('mus', pulsa(ns[P[i % 8]] + 12 * oct_ + (12 if i % 8 == 7 else 0), .15, c0 + (c1 - c0) * k), t, g, .55 * (-1) ** i)


# ---------- 0. El gancho ----------
pon('fx', G1, 0, .8)
pon('mus', braam(38, 1.4, .8), 0, .5)
pon('mus', fondo(6.3), 0, .9)
pon('mus', coro([50, 57, 62], 5.8, 2.0), .4, .5)
for t in (.8, 1.6, 2.4, 3.2, 4.0, 4.8):
    pon('bat', latido(), t, 1.0)
    pon('bat', latido(), t + .2, .55)
# El reloj del aviso, cada vez más deprisa.
t = 3.2
while t < 6.0:
    k = (t - 3.2) / 3.2
    pon('fx', tic(2200 + 2200 * k), t, .22 + .35 * k, .5 * np.sin(t * 9))
    t += max(.05, .4 * (1 - k) ** 1.1)
pon('fx', subida(2.8), 3.4, .55)
pon('fx', aspira(.9), 5.46, .8)
pon('fx', metal(86, .8, 1.4), 3.2, .14)

# ---------- 1. Primer golpe: la parada ----------
pon('fx', G2, 6.4, 1.15)
pon('fx', metal(50, 1.6, 2.6), 6.4, .6)
pon('mus', braam(38, 1.8, 1.4), 6.4, .95)
pon('bat', C, 7.2, .8)
for i in range(4):
    pon('bat', T3[i], 7.6 + i * .1, .4 + .1 * i)
ritmo(8.0, 12.8, .75)
arpegio(8.0, 12.8, 900, 2600, .22)
for i, n in enumerate(SEIS):
    t0 = 8.0 + i * 2 * B
    pon('fx', TAJO, t0 - .08, .35)
    pon('fx', metal(n, .9), t0 + .2, .5)
    pon('fx', metal(n - 12, .6), t0 + .2, .3)
    pon('fx', G1, t0 + .2, .30)
    r = GRADOS[(i // 2) % 4]
    pon('mus', acorde([x - 12 for x in r[1]], .5, 2600 + 500 * i), t0 + .2, .30)
# Ahora, vosotros.
pon('fx', G1, 12.8, .7)
pon('fx', subida(.76, 600, 14000), 12.84, .7)
for i in range(8):
    pon('bat', C, 12.8 + i * .1, .18 + .06 * i)

# ---------- 2. Los especiales ----------
pon('fx', G2, 13.6, .9)
ritmo(13.6, 17.6, 1.0, cuatro=True)
arpegio(13.6, 17.6, 3000, 6500, .24, 1)
for i in range(10):
    t0 = 13.6 + i * B
    pon('fx', TAJO, t0 - .08, .4, .4 * (-1) ** i)
    pon('fx', G1, t0, .26)
    r = GRADOS[(i // 4) % 4]
    pon('mus', acorde(r[1] + (r[0] + 12,), .34, 5200 + 250 * i), t0, .50)
pon('fx', aspira(.3), 17.6, .5)
pon('fx', G2, 17.95, 1.15)
pon('mus', braam(34, 1.6, 1.3), 17.95, .9)
pon('mus', coro([58, 62, 65, 70], 1.3, .1), 17.95, .7)

# ---------- 3. El gremio ----------
pon('mus', coro([50, 57, 62, 65], 3.3, .5), 19.2, .9)
pon('mus', fondo(3.2, 26), 19.2, .5)
arpegio(19.2, 22.4, 700, 3200, .34, 1)
for i in range(8):
    pon('bat', T3[i % 4], 19.2 + i * B, .25 + .03 * i)
for i in range(4):
    pon('bat', K, 20.8 + i * B, .7)
pon('fx', G1, 20.8, .55)
for i in range(22):
    pon('fx', tic(1800 + 120 * i), 20.8 + i * .025, .28, .8 * (-1) ** i)
pon('fx', G1, 22.4, .7)
ritmo(22.4, 24.0, .5, bajo=False)
pon('mus', acorde([58, 62, 65, 70], 1.6, 2800), 22.4, .45)
for i in range(14):
    pon('fx', metal([62, 65, 69, 74, 77, 81, 86][i % 7] + 12 * (i // 7), .12, .5), 22.4 + i * .1, .20, .5 * (-1) ** i)
pon('fx', aspira(.5), 23.5, .6)
ritmo(24.0, 27.2, .8, cuatro=True)
ESC = [(62, 65, 69), (62, 65, 70), (64, 67, 72), (65, 69, 74), (67, 70, 74), (69, 72, 77), (70, 74, 77, 82)]
for i, a in enumerate(ESC):
    t0 = 24.0 + i * B
    pon('fx', T3[i % 4], t0, .7)
    pon('mus', acorde(a, .37 if i < 6 else .78, 3500 + 500 * i), t0, .55)
pon('fx', G2, 26.4, .7)
for i, q in enumerate([0, .4, .7, .9, 1.05, 1.15, 1.225]):
    n = [50, 53, 57, 60, 62, 65, 69][i]
    pon('fx', metal(n + 12, .9 if i == 6 else .3, 1.8 if i == 6 else .7), 27.2 + q, .42 + .03 * i)
    pon('fx', G1, 27.2 + q, .4 if i < 6 else .9)
pon('mus', acorde([62, 66, 69, 74], .37, 7000), 28.42, .7)
pon('fx', subida(1.2, 400, 9000), 27.2, .4)

# ---------- 4. La noche ----------
pon('mus', fondo(3.0, 26), 28.8, .9)
for i in range(6):
    t0 = 28.8 + i * B
    pon('bat', T3[(3 * i) % 4], t0, .85)
    pon('bat', T3[(3 * i + 1) % 4], t0 + .2, .45)
    pon('bat', T3[(3 * i + 2) % 4], t0 + .3, .35)
    pon('fx', TAJO, t0 - .08, .4)
    pon('mus', braam(38 if i % 2 == 0 else 39, .35, .5 + .1 * i), t0, .42)
pon('fx', G1, 31.2, .9)
pon('bat', latido(), 31.6, 1.0)
pon('fx', aspira(.7), 31.22, .8)
pon('fx', G2, 32.0, 1.15)
pon('mus', braam(38, 1.7, 1.6), 32.0, .8)
ritmo(32.0, 35.2, 1.0)
arpegio(32.0, 35.2, 2500, 5000, .22)
pon('mus', coro([50, 57, 62, 65], 3.2, .1), 32.0, .55)
for t0 in (32.8, 33.6, 34.4):
    pon('fx', G1, t0, .35)
    pon('mus', acorde([62, 65, 69] if t0 != 33.6 else [58, 62, 65], .5, 4200), t0, .4)
for i in range(4):
    pon('fx', golpe(.7), 35.2 + i * B, .75)
    pon('bat', latido(), 35.4 + i * B, .6)
    pon('mus', braam(26 + 12 + [0, 1, 0, -1][i], .3, .25), 35.2 + i * B, .45)
pon('fx', aspira(.9), 35.86, .8)
pon('fx', G2, 36.8, 1.2)
pon('mus', braam(38, 1.8, 1.8), 36.8, .9)
ritmo(36.8, 40.0, 1.0, cuatro=True)
arpegio(36.8, 40.0, 4000, 7000, .22, 1)
for i, t0 in enumerate([37.6, 38.4, 38.8, 39.2, 39.6]):
    pon('fx', G1, t0, .4)
    pon('fx', TAJO, t0 - .08, .4)
    pon('mus', acorde([(62, 65, 69), (58, 62, 65), (60, 65, 69), (61, 64, 69), (61, 64, 69, 73)][i], .36, 5000), t0, .5)
pon('fx', G2, 40.0, .9)
pon('mus', braam(33, 1.4, .8), 40.0, .8)
pon('bat', latido(), 40.8, .9)
pon('bat', latido(), 41.0, .5)

# ---------- 5. Los amigos ----------
MEL = [(41.6, 69, 1.2), (42.4, 74, 1.2), (43.2, 72, 1.0), (43.6, 69, 1.0), (44.0, 65, 1.4), (44.8, 67, 1.0), (45.2, 69, 1.0), (45.6, 72, 1.4)]
for t0, n, d in MEL:
    pon('mus', metal(n + 12, d, 2.4), t0, .26)
pon('mus', coro([58, 62, 65], 1.7, .5), 41.6, .6)
pon('mus', coro([53, 60, 65, 69], 1.7, .3), 43.2, .6)
pon('mus', coro([55, 60, 64, 67], 1.7, .3), 44.8, .6)
for i in range(16):
    pon('fx', ala(), 42.2 + i * .16, .30, -.8 + 1.6 * i / 16)
arpegio(44.8, 46.4, 900, 2600, .25)
for i in range(4):
    pon('bat', K, 44.8 + i * B, .55)
pon('fx', TAJO, 46.32, .6)
pon('fx', G1, 46.4, .6)
pon('fx', G2, 46.8, .9)
pon('mus', braam(38, 1.0, 1.0), 46.8, .8)
for i in range(8):
    pon('bat', C, 47.2 + i * .1, .15 + .06 * i)
pon('fx', aspira(.7), 47.24, .8)
# Tercer golpe: el duelo, con el motivo a plena voz.
pon('fx', G2, 48.0, 1.2)
ritmo(48.0, 52.8, 1.0, cuatro=True)
arpegio(48.0, 52.8, 5000, 8000, .20, 1)
for i in range(3):
    r = GRADOS[i]
    pon('mus', acorde(r[1] + (r[0] + 12,), 4 * B * .97, 4600), 48.0 + i * 4 * B, .42)
    pon('mus', coro([x - 0 for x in r[1]], 4 * B, .05), 48.0 + i * 4 * B, .55)
VOZ = [(0, 0), (1.5, 1), (3, 2), (4, 3), (5.5, 4), (7, 5), (8, 4), (9.5, 3), (11, 2)]
for p, n in VOZ:
    pon('mus', acorde([SEIS[n] + 12, SEIS[n]], B * 1.35, 9000), 48.0 + p * B, .50)
for t0, n in [(48.0, 62), (48.8, 69), (50.0, 65), (51.2, 72), (52.0, 74)]:
    pon('fx', metal(n, .6), t0, .32)
    pon('fx', G1, t0, .35)

# ---------- 6. Todo a la vez y el rótulo ----------
for i in range(16):
    t0 = 52.8 + i * B / 2
    pon('bat', K, t0, .9)
    pon('fx', TAJO, t0 - .06, .3, .6 * (-1) ** i)
    pon('mus', acorde([x + (i // 2) for x in (57, 61, 64, 69)], .17, 4000 + 400 * i), t0, .5)
    pon('bajo', reese(33 + i // 4, .18, 1.0), t0, .5)
for i in range(32):
    pon('bat', C, 52.8 + i * B / 4, .10 + .018 * i)
pon('fx', subida(3.1, 300, 14000), 52.8, .75)
pon('fx', G2, 56.0, 1.3)
pon('mus', braam(38, 3.2, 1.8), 56.0, .95)
pon('mus', acorde([50, 57, 62, 66, 69, 74], 3.2, 5200), 56.0, .55)
pon('mus', coro([50, 57, 62, 66, 69], 4.4, .05), 56.0, 1.0)
for i, n in enumerate(SEIS):
    n = 66 if n == 65 else n
    pon('mus', metal(n + 12, 1.2, 2.4), 56.8 + i * B / 2, .30)
for i in range(6):
    pon('fx', ala(), 58.4 + i * .13, .34, -.7 + .06 * i)
pon('fx', metal(86, .5, 1.2), 59.40, .3)
pon('fx', metal(93, .7, 1.6), 59.52, .3)
pon('fx', G1, 60.0, .35)

# ---------- La mezcla ----------
print('mezcla')
tt = np.arange(N) / SR
bat = PISTAS['bat']
# Lo demás se agacha con el bombo.
e = sg.sosfiltfilt(sg.butter(1, 9, fs=SR, output='sos'), np.abs(bat).max(0))
duck = 1 / (1 + 1.1 * np.clip(e, 0, 1))
mix = bat * .95 + PISTAS['bajo'] * .70 * duck + PISTAS['mus'] * .85 * duck + PISTAS['fx'] * .80
# Los silencios antes de cada golpe, y el aire de cada tramo.
g = np.interp(tt, [0, 5.4, 6.30, 6.35, 6.399, 6.4, 18.94, 18.99, 19.19, 19.2, 24, 28.7, 28.8, 31.86, 31.92, 31.999, 32, 36.66, 36.72, 36.799, 36.8,
                   40.4, 41.55, 41.6, 46.4, 47.88, 47.94, 47.999, 48, 55.88, 55.94, 55.999, 56, 60.8, 61.5],
              [.75, .85, .9, 0, 0, 1, 1, 0, 0, .8, .9, 1, .85, .9, 0, 0, 1, .95, 0, 0, 1,
               1, .25, .8, .85, .95, 0, 0, 1.05, 1.1, 0, 0, 1.12, .8, 0])
mix = fil(mix * g, 30, 'high')
# Menos subgrave y más filo, para que pegue también en un móvil.
mix = mix - .45 * fil(mix, 65, o=1) + .55 * fil(mix, 1800, 'high', 1)
# Pegamento: un compresor sencillo y un limitador con algo de anticipo.
niv = np.sqrt(sg.sosfiltfilt(sg.butter(1, 6, fs=SR, output='sos'), (mix ** 2).mean(0)).clip(1e-9))
u = .22
mix = mix * np.where(niv > u, (niv / u) ** -.30, 1) * .80
pico = np.abs(mix).max(0)
w = int(.004 * SR)
from scipy.ndimage import maximum_filter1d, uniform_filter1d
lim = np.minimum(1, .80 / maximum_filter1d(pico, 2 * w + 1).clip(1e-6))
lim = uniform_filter1d(np.minimum.reduce([lim, np.roll(lim, w // 2), np.roll(lim, -w // 2)]), w)
mix = np.clip(mix * lim, -.96, .96)
print('limitado', round(float((lim < .7).mean()), 3), 'pico', round(float(np.abs(mix).max()), 3))
with wave.open(sys.argv[1], 'wb') as f:
    f.setnchannels(2)
    f.setsampwidth(2)
    f.setframerate(SR)
    f.writeframes((mix.T * 32767).astype(np.int16).tobytes())
