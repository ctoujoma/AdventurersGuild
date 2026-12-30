"""Fotosensibilidad: destellos de luz (criterio ITU-R BT.1702 / WCAG, como lo hace EA IRIS). Es un control propio, no un certificado. destellos.py <vídeo|lista.txt> [-v]
Un destello = dos cambios opuestos de luz de ≥10 % (lo oscuro por debajo del 80 %) a la vez en ≥25 % del cuadro; tope: 3 por segundo.
"""

import subprocess, sys, numpy as np, os

v = sys.argv[1]
w, h = 96, 54
c = v + '.lum.npy'
if not os.path.exists(c) or os.path.getmtime(c) < os.path.getmtime(v):
    e = ['-f', 'concat', '-safe', '0'] if v.endswith('.txt') else []
    p = subprocess.run(
        [
            'ffmpeg',
            '-v',
            'error',
            *e,
            '-i',
            v,
            '-fps_mode',
            'passthrough',
            '-vf',
            f'scale={w}:{h}:flags=area',
            '-f',
            'rawvideo',
            '-pix_fmt',
            'rgb24',
            '-',
        ],
        capture_output=True,
    )
    print(p.stderr.decode()[:300])
    b = np.frombuffer(p.stdout, np.uint8).reshape(-1, h, w, 3).astype(np.float32) / 255
    lin = np.where(b <= 0.04045, b / 12.92, ((b + 0.055) / 1.055) ** 2.4)
    np.save(c, (lin @ np.array([0.2126, 0.7152, 0.0722], np.float32)).astype(np.float32))
L = np.load(c)
n = len(L)
eps = 0.004
ac = 0.0
hecha = 0
ev = []
for t in range(1, n):
    D = L[t] - L[t - 1]
    s = D > eps
    b = D < -eps
    d = 0.0
    if s.mean() >= 0.25:
        d = float(D[s].mean())
    if b.mean() >= 0.25 and abs(float(D[b].mean())) * b.mean() > d * s.mean():
        d = float(D[b].mean())
    if d == 0:
        continue
    if ac * d < 0:
        ac, hecha = 0.0, 0
    ac += d
    osc = min(float(L[t].mean()), float(L[t - 1].mean()))
    if abs(ac) >= 0.10 and not hecha and osc < 0.80:
        ev.append((t, 1 if ac > 0 else -1))
        hecha = 1
T = np.zeros(n)
[T.__setitem__(t, 1) for t, _ in ev]
k = np.convolve(T, np.ones(60), 'full')[:n]
print(
    'fotogramas',
    n,
    '· cambios',
    len(ev),
    '· máx cambios en 1 s:',
    int(k.max()),
    f'= {k.max()/2:.1f} destellos/s (tope 3) en el fotograma',
    int(k.argmax()),
)
A = np.zeros(n)
u = 0
for t, q in ev:
    if q != u:
        A[t] = 1
        u = q
z = np.convolve(A, np.ones(60), 'full')[:n]
print(
    '  contando solo los opuestos: máx',
    int(z.max()),
    f'= {z.max()/2:.1f} destellos/s en',
    int(z.argmax()),
    '· fotogramas por encima:',
    int((z > 6).sum()),
    [
        (int(a), int(b))
        for a, b in zip(
            *(
                lambda w: (
                    (w[np.r_[True, np.diff(w) > 1]], w[np.r_[np.diff(w) > 1, True]])
                    if len(w)
                    else ([], [])
                )
            )(np.where(z > 6)[0])
        )
    ],
)
mal = np.where(k > 6)[0]
print('fotogramas por encima del tope:', len(mal), (int(mal[0]), int(mal[-1])) if len(mal) else '')
if '-v' in sys.argv:
    print(ev)
