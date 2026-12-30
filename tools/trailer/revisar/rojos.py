"""Destellos en rojo saturado (WCAG / ITU-R BT.1702, como EA IRIS). rojos.py <vídeo|lista.txt> [-v]
Rojo saturado: R/(R+G+B) ≥ 0,8 en luz lineal; cuenta el cambio de (R−G−B)·320 mayor que 20 a la vez en ≥25 % del cuadro; tope: 3 por segundo.
"""

import subprocess, sys, numpy as np, os

v = sys.argv[1]
w, h = 96, 54
c = v + '.rojo.npy'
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
            '-an',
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
    s = lin.sum(3)
    sat = lin[..., 0] >= 0.8 * np.maximum(s, 1e-6)
    val = np.maximum(0, (lin[..., 0] - lin[..., 1] - lin[..., 2]) * 320) * sat
    np.save(c, val.astype(np.float32))
    y = (lin @ np.array([0.2126, 0.7152, 0.0722], np.float32)).astype(np.float32)
    np.save(v + '.lum.npy', y)
L = np.load(c)
n = len(L)
eps = 0.8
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
    if abs(ac) >= 20 and not hecha:
        ev.append((t, 1 if ac > 0 else -1))
        hecha = 1
A = np.zeros(n)
u = 0
for t, q in ev:
    if q != u:
        A[t] = 1
        u = q
z = np.convolve(A, np.ones(60), 'full')[:n]
area = (L > 0).mean((1, 2))
print(
    f'rojo saturado · fotogramas {n} · área máx {area.max()*100:.0f} % · fotogramas con ≥25 %: {(area >= .25).sum()} · cambios {len(ev)} · máx opuestos en 1 s {int(z.max())} = {z.max()/2:.1f} destellos/s en {int(z.argmax())} · por encima del tope: {int((z > 6).sum())}'
)
if '-v' in sys.argv:
    print(ev)
