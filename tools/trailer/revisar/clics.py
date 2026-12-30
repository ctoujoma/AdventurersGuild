"""Chasquidos, saltos y saturación de una mezcla: clics.py <mezcla.wav> (en fotogramas, a 60 por segundo)"""

import sys, numpy as np, scipy.io.wavfile as w, scipy.signal as s

sr, y = w.read(sys.argv[1])
y = y.astype(np.float64) / 32768
print(sr, y.shape, 'pico', np.abs(y).max().round(3))
b = s.sosfilt(s.butter(4, 9000, 'hp', fs=sr, output='sos'), y, axis=0)
e = np.abs(b).max(1)
m = s.convolve(e, np.ones(480) / 480, 'same')
r = e / (m + 2e-4)
q = np.where((r > 9) & (e > 0.02))[0]
g = []
for i in q:
    if not g or i - g[-1][0] > 2400:
        g.append([i, r[i], e[i]])
    elif r[i] > g[-1][1]:
        g[-1] = [i, r[i], e[i]]
print('picos sueltos', [(round(i / sr * 60), round(a, 1), round(c, 3)) for i, a, c in g][:40])
c = [
    np.corrcoef(y[int(a / 60 * sr) : int((a + 100) / 60 * sr)].T)[0, 1]
    for a in range(0, len(y) * 60 // sr - 100, 200)
]
print('correlación L/R', ' '.join(f'{x:.2f}' for x in c))
d = np.abs(np.diff(y, axis=0)).max(1)
k = np.argsort(d)[-1]
print('mayor salto entre muestras', d[k].round(3), 'en fot', round(k / sr * 60))
print(
    'desfase continuo',
    y.mean(0).round(5),
    'principio',
    np.abs(y[:200]).max().round(4),
    'final',
    np.abs(y[-200:]).max().round(5),
)
sat = (np.abs(y) > 0.858).sum(0)
print('muestras al techo', sat)
