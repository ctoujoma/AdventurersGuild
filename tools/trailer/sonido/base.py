"""Herramientas de sonido: orquesta por fluidsynth, síntesis propia, salas y mezcla."""

import os, sys, subprocess, hashlib
import numpy as np, mido
from scipy import signal

sys.path[:0] = [
    os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), d)
    for d in ('', 'montar')
]
from rutas import OBRA, carpeta

SR = 48000
D = carpeta('sonido')
DUR = float(
    os.environ.get('DUR', 64.0)
)  # segundos que se preparan (los guiones del tráiler de juego piden 110)
N = int(SR * DUR)
SF = {
    'f': '/usr/share/sounds/sf2/FluidR3_GM.sf2',
    'm': '/usr/share/sounds/sf3/MuseScore_General_Full.sf3',
}
rng = np.random.default_rng(7)
F = lambda f: f / 60.0  # fotograma → segundo


def nota(n):
    """«F#4» → 66"""
    b = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}[n[0]]
    i = 1
    if n[1] in '#b':
        b += 1 if n[1] == '#' else -1
        i = 2
    return 12 * (int(n[i:]) + 1) + b


hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)


def orq(notas, prog, bank=0, sf='f', drum=False, gain=0.6, cc=None):
    """notas: [(t0, dur, nota, vel)] en segundos → estéreo (N, 2)."""
    notas = sorted(notas)
    clave = hashlib.md5(repr((notas, prog, bank, sf, drum, gain, cc)).encode()).hexdigest()[:16]
    wav = f'{D}tmp/{clave}.raw'
    os.makedirs(D + 'tmp', exist_ok=True)
    if not os.path.exists(wav):
        mid = mido.MidiFile(ticks_per_beat=480)
        tr = mido.MidiTrack()
        mid.tracks.append(tr)
        ch = 9 if drum else 0
        ev = [
            (
                0,
                0,
                mido.Message(
                    'control_change', channel=ch, control=0, value=bank if not drum else 0
                ),
            ),
            (0, 1, mido.Message('program_change', channel=ch, program=prog)),
            (0, 2, mido.Message('control_change', channel=ch, control=7, value=127)),
            (0, 2, mido.Message('control_change', channel=ch, control=11, value=127)),
        ]
        for t, c, v in cc or []:
            ev.append(
                (
                    int(t * 960),
                    3,
                    mido.Message(
                        'control_change', channel=ch, control=c, value=int(np.clip(v, 0, 127))
                    ),
                )
            )
        for t, d, n, v in notas:
            v = int(np.clip(v, 1, 127))
            n = int(n)
            ev.append((int(t * 960), 5, mido.Message('note_on', channel=ch, note=n, velocity=v)))
            ev.append(
                (int((t + d) * 960), 4, mido.Message('note_off', channel=ch, note=n, velocity=0))
            )
        ev.sort(key=lambda e: (e[0], e[1]))
        at = 0
        for t, _, m in ev:
            m.time = max(0, t - at)
            at = max(at, t)
            tr.append(m)
        tr.append(mido.Message('note_off', channel=15, note=0, velocity=0, time=int(960 * 3)))
        mf = f'{D}tmp/{clave}.mid'
        mid.save(mf)
        # (El banco, por mensaje al sintetizador: el estilo «mma» admite cualquiera.)
        subprocess.run(
            [
                'fluidsynth',
                '-niq',
                '-R',
                '0',
                '-C',
                '0',
                '-g',
                str(gain),
                '-r',
                str(SR),
                '-o',
                'synth.midi-bank-select=mma',
                '-o',
                'synth.polyphony=512',
                '-O',
                'float',
                '-T',
                'raw',
                '-F',
                wav,
                SF[sf],
                mf,
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
    a = np.fromfile(wav, '<f4').reshape(-1, 2).astype(np.float64)
    o = np.zeros((N, 2))
    k = min(N, len(a))
    o[:k] = a[:k]
    return o


# ───────────── filtros y dinámica
def bf(x, tipo, f, orden=2):
    return signal.sosfilt(signal.butter(orden, f, tipo, fs=SR, output='sos'), x, axis=0)


hp = lambda x, f, o=2: bf(x, 'highpass', f, o)
lp = lambda x, f, o=2: bf(x, 'lowpass', f, o)
bp = lambda x, a, b, o=2: bf(x, 'bandpass', [a, b], o)


def shelf(x, f, db, alto=True):
    """Estantería de graves o agudos (RBJ)."""
    A = 10 ** (db / 40)
    w = 2 * np.pi * f / SR
    c, s = np.cos(w), np.sin(w)
    al = s / 2 * np.sqrt(2)
    q = 2 * np.sqrt(A) * al
    if alto:
        b = [
            A * ((A + 1) + (A - 1) * c + q),
            -2 * A * ((A - 1) + (A + 1) * c),
            A * ((A + 1) + (A - 1) * c - q),
        ]
        a = [(A + 1) - (A - 1) * c + q, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - q]
    else:
        b = [
            A * ((A + 1) - (A - 1) * c + q),
            2 * A * ((A - 1) - (A + 1) * c),
            A * ((A + 1) - (A - 1) * c - q),
        ]
        a = [(A + 1) + (A - 1) * c + q, -2 * ((A - 1) + (A + 1) * c), (A + 1) + (A - 1) * c - q]
    return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x, axis=0)


def campana(x, f, db, q=1.0):
    A = 10 ** (db / 40)
    w = 2 * np.pi * f / SR
    al = np.sin(w) / (2 * q)
    c = np.cos(w)
    b = np.array([1 + al * A, -2 * c, 1 - al * A])
    a = np.array([1 + al / A, -2 * c, 1 - al / A])
    return signal.lfilter(b / a[0], a / a[0], x, axis=0)


sat = lambda x, k=2.0: np.tanh(x * k) / np.tanh(k)


def env_seg(x, atk=0.003, rel=0.15):
    """Envolvente de pico con suavizado (rápida: por bloques de 32)."""
    B = 32
    m = np.abs(x).max(axis=1) if x.ndim == 2 else np.abs(x)
    m = m[: len(m) // B * B].reshape(-1, B).max(1)
    o = np.empty_like(m)
    e = 0.0
    ka, kr = np.exp(-B / (atk * SR)), np.exp(-B / (rel * SR))
    for i, v in enumerate(m):
        e = v + (e - v) * (ka if v > e else kr)
        o[i] = e
    r = np.repeat(o, B)
    return np.pad(r, (0, len(x) - len(r)), 'edge')


def comp(x, thr=-18, ratio=3, atk=0.008, rel=0.12, makeup=0, llave=None):
    e = 20 * np.log10(env_seg(x if llave is None else llave, atk, rel) + 1e-9)
    g = np.minimum(0, (thr - e) * (1 - 1 / ratio)) + makeup
    g = np.convolve(g, np.ones(64) / 64, 'same')
    return x * (10 ** (g / 20))[:, None]


# ───────────── salas
def sala(t60=2.6, pre=0.018, brillo=0.55, semilla=3, dur=None):
    """Respuesta de una sala: ruido que se apaga, antes los agudos."""
    r = np.random.default_rng(semilla)
    L = int(SR * (dur or t60 * 1.3))
    t = np.arange(L) / SR
    o = np.zeros((L, 2))
    for lo, hi, k in [(40, 250, 1.12), (250, 1200, 1.0), (1200, 4000, 0.72), (4000, 12000, 0.42)]:
        n = bp(r.standard_normal((L, 2)), lo, hi)
        o += n * np.exp(-6.9 * t / (t60 * k))[:, None] * (brillo if hi > 4000 else 1)
    # primeras reflexiones
    for _ in range(14):
        i = int(SR * r.uniform(0.006, 0.075))
        c = r.integers(0, 2)
        o[i, c] += r.uniform(1.2, 3.0) * np.exp(-i / SR * 18)
    o *= (1 - np.exp(-t / 0.004))[:, None]
    p = int(pre * SR)
    o = np.vstack([np.zeros((p, 2)), o])
    return o / np.sqrt((o**2).sum(0)).mean()


def rev(x, ir, seco=1.0, mojado=0.3):
    w = np.stack([signal.fftconvolve(x[:, c], ir[:, c])[: len(x)] for c in (0, 1)], 1)
    return x * seco + w * mojado


# ───────────── síntesis
def pon(o, t, x, g=1.0, pan=0.0):
    """Suma `x` (mono o estéreo) en `o` a partir del segundo t."""
    i = int(round(t * SR))
    if x.ndim == 1:
        a = (pan + 1) * np.pi / 4
        x = np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.414
    if i < 0:
        x = x[-i:]
        i = 0
    k = min(len(x), len(o) - i)
    if k > 0:
        o[i : i + k] += x[:k] * g


def tt(d):
    return np.arange(int(SR * d)) / SR


def ruido(d, r=rng, est=False):
    return r.standard_normal((int(SR * d), 2) if est else int(SR * d))


def grave(d=2.2, f0=120, f1=34, cae=0.055, decae=0.7, k=2.2):
    """Bombazo: seno que cae de tono, saturado."""
    t = tt(d)
    f = f1 + (f0 - f1) * np.exp(-t / cae)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / decae)
    x = sat(x, k) * (1 - np.exp(-t / 0.0015))
    f = int(0.05 * SR)
    x[-f:] *= np.linspace(1, 0, f)
    return x


def golpe(tam=1.0, brillo=1.0, semilla=1):
    """Impacto de tráiler: bombazo + cuero + aire + metal. Estéreo."""
    r = np.random.default_rng(semilla)
    d = 3.2
    t = tt(d)
    o = np.zeros((len(t), 2))
    pon(o, 0, grave(2.6, 150, 32, 0.05, 0.62 * tam, 2.6), 0.95)
    pon(o, 0, grave(0.6, 320, 70, 0.018, 0.10, 3.0), 0.55)
    for i in range(6):  # cuero: varios tambores no del todo a la vez
        q = tt(0.9)
        f = r.uniform(52, 98)
        x = np.sin(2 * np.pi * np.cumsum(f * (1 + 0.9 * np.exp(-q / 0.02))) / SR) * np.exp(
            -q / r.uniform(0.12, 0.26)
        )
        pon(o, r.uniform(0, 0.014), sat(x, 1.6), 0.26, r.uniform(-0.7, 0.7))
    n = ruido(0.5, r, True)
    q = tt(0.5)
    pon(o, 0, bp(n, 900, 7000) * np.exp(-q / 0.035)[:, None], 0.42 * brillo)
    n = ruido(d, r, True)
    pon(o, 0, bp(n, 120, 900) * np.exp(-t / (0.28 * tam))[:, None], 0.30)
    n = ruido(d, r, True)
    pon(o, 0.004, hp(n, 3000) * np.exp(-t / (0.5 * tam))[:, None], 0.055 * brillo)
    for f in (211, 347, 523, 789, 1183, 1747):  # metal: parciales torcidos
        a = r.uniform(0.6, 1)
        q = tt(2.0)
        pon(
            o,
            0,
            np.sin(2 * np.pi * f * r.uniform(0.98, 1.02) * q + r.uniform(0, 6))
            * np.exp(-q / r.uniform(0.15, 0.6))
            * a,
            0.028 * brillo,
            r.uniform(-0.8, 0.8),
        )
    return o


def tambor(f=70, d=0.9, decae=0.22, golpea=0.35, n=5, semilla=2, sep=0.012):
    """Un grupo de taikos."""
    r = np.random.default_rng(semilla)
    o = np.zeros((int(SR * d), 2))
    for i in range(n):
        q = tt(d - 0.05)
        g = f * r.uniform(0.94, 1.07)
        x = np.sin(2 * np.pi * np.cumsum(g * (1 + 0.8 * np.exp(-q / 0.016))) / SR) * np.exp(
            -q / (decae * r.uniform(0.8, 1.2))
        )
        x += (
            0.35
            * np.sin(2 * np.pi * np.cumsum(g * 1.59 * (1 + 0.5 * np.exp(-q / 0.012))) / SR)
            * np.exp(-q / (decae * 0.45))
        )
        x += golpea * bp(ruido(d - 0.05, r), 300, 3800) * np.exp(-q / 0.014)
        pon(o, r.uniform(0, sep), sat(x, 1.8), 1.0 / np.sqrt(n), r.uniform(-0.75, 0.75))
    return o


def bramido(d=2.4, notas=(26, 38, 45), k=3.5, abre=2600, semilla=5, atk=0.03):
    """«Braam»: sierras graves saturadas con un filtro que se abre y se cierra."""
    r = np.random.default_rng(semilla)
    t = tt(d)
    o = np.zeros((len(t), 2))
    for m in notas:
        for i in range(6):
            f = hz(m) * 2 ** (r.uniform(-14, 14) / 1200)
            ph = (
                f * t * (1 + 0.0012 * np.sin(2 * np.pi * r.uniform(3, 5) * t)) + r.uniform()
            ) % 1.0
            pon(o, 0, 2 * ph - 1, 0.16, r.uniform(-0.8, 0.8))
    env = (1 - np.exp(-t / atk)) * np.exp(-t / (d * 0.42))
    o *= env[:, None]
    # filtro variable: mezcla de varios cortes según el momento
    cortes = [180, 420, 900, 1800, 3600]
    bandas = [lp(o, c, 3) for c in cortes]
    pos = np.interp(
        180 + (abre - 180) * np.exp(-t / (d * 0.25)) * (1 - np.exp(-t / 0.05)), cortes, range(5)
    )
    s = np.zeros_like(o)
    for i, b in enumerate(bandas):
        s += b * np.clip(1 - np.abs(pos - i), 0, 1)[:, None]
    s = sat(s * 1.3, k)
    s *= (1 + 0.22 * np.sin(2 * np.pi * 27 * t) * np.exp(-t / 0.7))[:, None]
    fin = int(0.08 * SR)
    s[-fin:] *= np.linspace(1, 0, fin)[:, None]
    return s


def sube(d, f0=300, f1=7000, semilla=6, tono=True, trem=(4, 18)):
    """Subida: ruido que se afila, tono que trepa y temblor cada vez más rápido."""
    r = np.random.default_rng(semilla)
    t = tt(d)
    k = t / d
    n = ruido(d, r, True)
    L = 24
    o = np.zeros((len(t), 2))
    H = len(t) // L
    for i in range(L):  # por tramos, con cruces
        a, b = max(0, i * H - H // 2), min(len(t), (i + 1) * H + H // 2)
        c = f0 * (f1 / f0) ** ((i + 0.5) / L)
        o[a:b] += bp(n[a:b], c * 0.6, min(c * 1.6, 20000)) * np.hanning(b - a)[:, None]
    if tono:
        for m, p in ((50, -0.5), (57, 0.5), (62, 0.0)):
            f = hz(m) * 2 ** (k**1.6 * 2)
            ph = np.cumsum(f) / SR % 1
            pon(o, 0, lp(2 * ph - 1, 3500) * 0.12, 1, p)
    te = 0.6 + 0.4 * np.sin(2 * np.pi * np.cumsum(trem[0] + (trem[1] - trem[0]) * k**2) / SR)
    o *= (k**2.2 * te)[:, None]
    fin = int(0.012 * SR)
    o[-fin:] *= np.linspace(1, 0, fin)[:, None]
    return o


def silbo(d=0.4, f0=500, f1=5200, pan=(-0.8, 0.8), semilla=8, pico=0.62):
    """Barrido de aire (latigazo de cámara)."""
    r = np.random.default_rng(semilla)
    t = tt(d)
    k = t / d
    n = ruido(d, r)
    L = 14
    H = len(t) // L
    o = np.zeros(len(t))
    for i in range(L):
        a, b = max(0, i * H - H // 2), min(len(t), (i + 1) * H + H // 2)
        u = (i + 0.5) / L
        c = f0 + (f1 - f0) * np.exp(-(((u - pico) / 0.22) ** 2))
        o[a:b] += bp(n[a:b], c * 0.55, min(c * 1.7, 20000)) * np.hanning(b - a)
    o *= np.where(k < pico, (k / pico) ** 2.4, np.exp(-(k - pico) / 0.13))
    p = pan[0] + (pan[1] - pan[0]) * k
    a = (p + 1) * np.pi / 4
    return np.stack([o * np.cos(a), o * np.sin(a)], 1) * 1.6


def alreves(x):
    return x[::-1].copy()


def sfx(n):
    return np.fromfile(f'{D}sfx/{n}.f32', '<f4').reshape(-1, 2).astype(np.float64)


def cuerda(m, d=2.2, amor=0.996, semilla=1):
    """El laúd del juego (cuerda pellizcada a un séptimo), afinado fino."""
    P = SR / hz(m)
    per = int(P + 0.5)
    an = np.arange(per)
    pk = per / 7
    ring = np.where(an < pk, an / pk, 1 - (an - pk) / (per - pk))
    ring = ring - ring.mean()
    L = int(SR * d)
    out = np.empty(L)
    r = ring.copy()
    i = 0
    while i < L:  # un periodo entero cada vez
        k = min(per, L - i)
        out[i : i + k] = r[:k]
        r = amor * 0.5 * (r + np.roll(r, -1))
        i += per
    # afinar por remuestreo
    paso = (hz(m) * (per - 0.5)) / SR
    q = np.arange(int(L / max(paso, 1)) - 2) * paso
    j = q.astype(int)
    fr = q - j
    x = out[j] * (1 - fr) + out[j + 1] * fr
    t = np.arange(len(x)) / SR
    x = x * (1 - np.exp(-t / 0.0015)) * np.exp(-t / (1.1 if m < 55 else 0.75))
    return x + 0.05 * bp(
        np.random.default_rng(semilla).standard_normal(len(x)), 1500, 5000
    ) * np.exp(-t / 0.006)
