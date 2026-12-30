"""Graves, medios y agudos del tráiler de juego, por tramos, frente a una curva de referencia (dB; 0 = igual): tono.py <gameplay.wav>"""

import numpy as np, scipy.io.wavfile as w, scipy.signal as s, sys

R = {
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
}
sr, y = w.read(sys.argv[1])
y = y.astype(np.float32).mean(1) / 32768
fb = np.array(list(R))
r = np.array(list(R.values()))
print('            ' + ' '.join(f'{int(f) if f<1000 else str(round(f/1000,1))+"k":>4}' for f in fb))
for n, a, b in (
    ('carta', 0, 480),
    ('arreglar', 480, 840),
    ('contratar', 840, 1290),
    ('salen', 1290, 1440),
    ('noche', 1440, 1620),
    ('merlo', 1620, 1800),
    ('crece', 1800, 2100),
    ('salas', 2220, 2400),
    ('mapa', 2400, 2640),
    ('jefes', 2850, 3330),
    ('final j', 3330, 3540),
    ('fragua', 3720, 3960),
    ('espera', 4050, 4150),
    ('asalto', 4350, 4860),
    ('alba', 4950, 5040),
    ('vecinos', 5040, 5400),
    ('montaje', 5400, 5820),
    ('título', 5880, 6100),
    ('gato', 6120, 6400),
):
    x = y[int(a / 60 * sr) : int(b / 60 * sr)]
    f, P = s.welch(x, sr, nperseg=8192)
    v = (
        np.array([10 * np.log10(P[(f >= q / 1.122) & (f < q * 1.122)].sum() + 1e-14) for q in fb])
        - r
    )
    v -= v[(fb >= 250) & (fb <= 3150)].mean()
    print(f'{n:10s}  ' + ' '.join(f'{q:+4.0f}' for q in v))
