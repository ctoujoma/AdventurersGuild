"""El sonido del lanzamiento, dibujado (para quien no lo puede oír): sonoridad de cada capa y espectrograma. ojo.py <salida.png> [f0 f1]"""

import os, sys, numpy as np, cv2

sys.path[:0] = [os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
from rutas import OBRA
from scipy.io import wavfile
from scipy import signal

D = OBRA + 'sonido/'
sr, x = wavfile.read(D + 'lanzamiento.wav')
x = x.astype(np.float64) / 32768 if x.dtype == np.int16 else x.astype(np.float64)
f0 = int(sys.argv[2]) if len(sys.argv) > 2 else 0
f1 = int(sys.argv[3]) if len(sys.argv) > 3 else 3600


def kf(x):  # ponderación K
    b, a = [1.53512485958697, -2.69169618940638, 1.19839281085285], [
        1,
        -1.69065929318241,
        0.73248077421585,
    ]
    y = signal.lfilter(b, a, x, axis=0)
    return signal.lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], y, axis=0)


def mom(x, w=0.4, h=1 / 60):
    y = (kf(x) ** 2).sum(1)
    c = np.concatenate([[0], np.cumsum(y)])
    n = int(w * sr)
    i = (np.arange(3600) * h * sr).astype(int)
    a = np.clip(i - n // 2, 0, len(y))
    b = np.clip(i + n // 2, 0, len(y))
    return -0.691 + 10 * np.log10((c[b] - c[a]) / n + 1e-12)


W, HL, HS = 1900, 330, 620
S = np.zeros((HL + HS + 20, W, 3), np.uint8)
X = lambda f: int((f - f0) / (f1 - f0) * W)
for db in range(-50, 1, 5):
    y = int(-db / 50 * HL)
    cv2.line(S, (0, y), (W, y), (50, 50, 50) if db % 10 else (90, 90, 90), 1)
    cv2.putText(S, str(db), (2, y + 12), 0, 0.42, (150, 150, 150), 1)


def curva(v, c, g=1):
    p = np.array([[X(f), int(np.clip(-v[f] / 50 * HL, 0, HL))] for f in range(f0, f1)], np.int32)
    cv2.polylines(S, [p], False, c, g, cv2.LINE_AA)


B = np.load(D + 'lanzamiento_buses.npz')
for k, c in (
    ('mus', (255, 140, 60)),
    ('fx', (60, 90, 255)),
    ('suave', (90, 220, 90)),
    ('amb', (200, 200, 90)),
):
    curva(mom(B[k].astype(np.float64)), c)
M = mom(x)
curva(M, (255, 255, 255), 2)
sg = x[int(f0 / 60 * sr) : int(f1 / 60 * sr)].mean(1)
n = 4096 if f1 - f0 > 800 else 2048
hop = max(64, len(sg) // W)
fr, t, Z = signal.spectrogram(sg, sr, 'hann', n, n - hop, mode='magnitude')
Z = 20 * np.log10(Z + 1e-9)
fy = np.geomspace(25, 18000, HS)[::-1]
I = np.stack([np.interp(fy, fr, Z[:, j]) for j in range(Z.shape[1])], 1)
I = np.clip((I + 95) / 75, 0, 1)
I = cv2.resize((I * 255).astype(np.uint8), (W, HS))
S[HL + 20 :] = cv2.applyColorMap(I, cv2.COLORMAP_INFERNO)
for f in (50, 100, 200, 400, 1000, 2000, 5000, 10000):
    y = HL + 20 + int(np.argmin(np.abs(fy - f)))
    cv2.putText(S, str(f), (2, y), 0, 0.4, (200, 255, 200), 1)
    cv2.line(S, (0, y), (14, y), (200, 255, 200), 1)
for f, n in (
    (0, 'A'),
    (200, 'B'),
    (600, 'C'),
    (800, 'D'),
    (1100, 'alba'),
    (1200, 'J'),
    (1600, 'E'),
    (1800, 'F'),
    (2100, 'F2'),
    (2600, 'G'),
    (3000, 'caras'),
    (3100, 'aire'),
    (3200, '!'),
    (3250, '-'),
    (3300, 'H'),
    (3475, 'gato'),
):
    if f0 <= f < f1:
        cv2.line(S, (X(f), 0), (X(f), HL + HS + 20), (0, 200, 255), 1)
        cv2.putText(S, n, (X(f) + 3, HL + 14), 0, 0.5, (0, 220, 255), 1)
if f1 - f0 <= 1000:
    for f in range((f0 + 99) // 100 * 100, f1, 25):
        cv2.line(S, (X(f), HL + 5), (X(f), HL + 20), (120, 120, 120), 1)
cv2.imwrite(sys.argv[1], S)
for a, b, n in (
    (0, 175, 'A'),
    (175, 200, '·'),
    (200, 400, 'B1'),
    (400, 600, 'B2'),
    (600, 775, 'C'),
    (775, 800, '·'),
    (800, 1100, 'D1'),
    (1100, 1200, 'alba'),
    (1200, 1600, 'D3'),
    (1600, 1800, 'E'),
    (1800, 1900, 'F0'),
    (1900, 2050, 'F1'),
    (2050, 2200, 'puerta'),
    (2200, 2600, 'F2'),
    (2600, 3000, 'G'),
    (3000, 3100, 'caras'),
    (3100, 3200, 'aire'),
    (3200, 3250, 'golpe'),
    (3250, 3300, '·'),
    (3300, 3475, 'H'),
    (3475, 3600, 'gato'),
):
    print(
        f'{n:7s} media {10*np.log10((10**(M[a:b]/10)).mean()):6.1f}  máx {M[a:b].max():6.1f}  mín {M[a:b].min():6.1f}'
    )
