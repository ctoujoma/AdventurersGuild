"""Fotogramas sueltos de una escena grabada (cap/ui2x) que no pegan con los de al lado, de 1 a 4 seguidos: parpadeo.py <escena…>"""

import os, sys, json, subprocess, numpy as np

sys.path[:0] = [os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
from rutas import OBRA

C = OBRA + 'cap/ui2x/'
w, h = 160, 90
for id in sys.argv[1:]:
    R = json.load(open(C + id + '.json'))['rangos']
    J = [f for x, y in R for f in range(x, y)]
    p = subprocess.Popen(
        [
            'ffmpeg',
            '-v',
            'quiet',
            '-threads',
            '1',
            '-i',
            C + id + '.mkv',
            '-vf',
            f'scale={w}:{h}:flags=area',
            '-f',
            'rawvideo',
            '-pix_fmt',
            'gray',
            '-',
        ],
        stdout=subprocess.PIPE,
    )
    b = p.stdout.read()
    q = np.frombuffer(b[: len(b) // (w * h) * w * h], np.uint8).reshape(-1, h, w).astype(np.float32)
    o = []
    for L in (1, 2, 3):
        for i in range(1, len(q) - L):
            a, z = q[i - 1], q[i + L]
            m = q[i : i + L]
            da = np.abs(m[0] - a).mean()
            dz = np.abs(m[-1] - z).mean()
            az = np.abs(a - z).mean()
            if min(da, dz) > 6 and az < 0.45 * min(da, dz) and J[i + L] - J[i - 1] == L + 1:
                o.append(
                    (L, i, J[i], round(float(da), 1), round(float(dz), 1), round(float(az), 1))
                )
    M = q.mean((1, 2))
    for L in (1, 2, 3, 4):
        for i in range(1, len(q) - L):
            c = M[i : i + L]
            lo, hi = min(M[i - 1], M[i + L]), max(M[i - 1], M[i + L])
            if (c.max() < lo * 0.72 and lo - c.max() > 5) or (
                c.min() > hi * 1.35 and c.min() - hi > 10
            ):
                o.append(
                    (
                        'luz',
                        L,
                        i,
                        J[i],
                        round(float(M[i - 1])),
                        round(float(c.mean())),
                        round(float(M[i + L])),
                    )
                )
    print(id, len(q), o, flush=True)
