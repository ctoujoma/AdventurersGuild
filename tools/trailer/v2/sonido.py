"""Los instrumentos y la mezcla de la música de los tráileres: todo sintetizado con numpy, sin muestras.

150 pulsos por minuto, re menor. Las partituras, en `musica.py` (un minuto) y `musica80.py` (1:20).
"""
import wave
import numpy as np
import scipy.signal as sg
from scipy.ndimage import maximum_filter1d, uniform_filter1d

SR = 48000
B = .4
rng = np.random.default_rng(11)
PISTAS = {}
DESFASE = 0.0


def empieza(dur):
    PISTAS.update({k: np.zeros((2, int(SR * dur))) for k in ('bat', 'bajo', 'mus', 'fx')})


def desde(d):
    """Lo que se ponga a partir de ahora, `d` segundos más tarde (para reutilizar un tramo)."""
    global DESFASE
    DESFASE = d


def t_(d):
    return np.arange(int(d * SR)) / SR


def pon(p, s, at, g=1.0, pan=0.0):
    M = PISTAS[p]
    N = M.shape[1]
    i = int(round((at + DESFASE) * SR))
    if i < 0:
        s = s[..., -i:]
        i = 0
    n = min(s.shape[-1], N - i)
    if n <= 0:
        return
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


# ---------- La mezcla ----------
def mezcla(ganancia, salida):
    """`ganancia`: instantes y volúmenes; los silencios antes de cada golpe van ahí."""
    tt = np.arange(PISTAS['bat'].shape[1]) / SR
    bat = PISTAS['bat']
    # Lo demás se agacha con el bombo.
    e = sg.sosfiltfilt(sg.butter(1, 9, fs=SR, output='sos'), np.abs(bat).max(0))
    duck = 1 / (1 + 1.1 * np.clip(e, 0, 1))
    mix = bat * .95 + PISTAS['bajo'] * .70 * duck + PISTAS['mus'] * .85 * duck + PISTAS['fx'] * .80
    # Los silencios antes de cada golpe, y el aire de cada tramo.
    g = np.interp(tt, *ganancia)
    mix = fil(mix * g, 30, 'high')
    # Menos subgrave y más filo, para que pegue también en un móvil.
    mix = mix - .45 * fil(mix, 65, o=1) + .55 * fil(mix, 1800, 'high', 1)
    # Pegamento: un compresor sencillo y un limitador con algo de anticipo.
    niv = np.sqrt(sg.sosfiltfilt(sg.butter(1, 6, fs=SR, output='sos'), (mix ** 2).mean(0)).clip(1e-9))
    u = .22
    mix = mix * np.where(niv > u, (niv / u) ** -.30, 1) * .80
    pico = np.abs(mix).max(0)
    w = int(.004 * SR)
    lim = np.minimum(1, .80 / maximum_filter1d(pico, 2 * w + 1).clip(1e-6))
    lim = uniform_filter1d(np.minimum.reduce([lim, np.roll(lim, w // 2), np.roll(lim, -w // 2)]), w)
    mix = np.clip(mix * lim, -.96, .96)
    print('limitado', round(float((lim < .7).mean()), 3), 'pico', round(float(np.abs(mix).max()), 3))
    with wave.open(salida, 'wb') as f:
        f.setnchannels(2)
        f.setsampwidth(2)
        f.setframerate(SR)
        f.writeframes((mix.T * 32767).astype(np.int16).tobytes())
