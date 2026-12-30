"""¿Caen los golpes de sonido del tráiler de juego en su corte? A cuántos fotogramas queda cada uno (y con qué fuerza entra): sincro.py <gameplay.wav>"""

import sys, numpy as np, scipy.io.wavfile as w

sr, y = w.read(sys.argv[1])
y = y.astype(np.float32).mean(1) / 32768
H = 200
e = np.sqrt(np.convolve(y**2, np.ones(480) / 480, 'same')[::H])
d = np.diff(np.log(e + 1e-3))
d = np.convolve(np.maximum(d, 0), np.ones(5) / 5, 'same')
fr = np.arange(len(d)) * H / sr * 60
for f in (
    420,
    540,
    570,
    600,
    690,
    720,
    750,
    780,
    930,
    960,
    1260,
    1770,
    1830,
    1920,
    2190,
    2220,
    2250,
    2430,
    2640,
    2829,
    2850,
    2970,
    3060,
    3120,
    3180,
    3240,
    3360,
    3450,
    3540,
    4173,
    4200,
    4411,
    4500,
    4560,
    4620,
    4680,
    4740,
    4810,
    4860,
    4880,
    5400,
    5490,
    5550,
    5670,
    5760,
    5835,
    5880,
    6240,
    6270,
    6300,
):
    m = (fr > f - 9) & (fr < f + 9)
    i = np.where(m)[0]
    k = i[np.argmax(d[i])]
    print(f'{f}:{fr[k]-f:+.1f}({d[k]*100:.0f})', end='  ')
print()
