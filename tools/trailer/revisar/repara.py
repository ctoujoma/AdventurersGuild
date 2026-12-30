"""Rebotes y apagones de un solo fotograma en las escenas grabadas: repara.py <escena…>. Los apunta en OBRA/cap/repara.json, y al montar se cambian por el anterior."""

import os, sys, json, subprocess, numpy as np

sys.path[:0] = [os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
from rutas import OBRA

C = OBRA + 'cap/ui2x/'
w, h = 160, 90
J0 = OBRA + 'cap/repara.json'
D = json.load(open(J0)) if os.path.exists(J0) else {}
for id in sys.argv[1:]:
    R = json.load(open(C + id + '.json'))['rangos']
    J = [f for x, y in R for f in range(x, y)]
    p = subprocess.Popen(
        [
            'ffmpeg',
            '-v',
            'quiet',
            '-threads',
            '2',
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
    M = q.mean((1, 2))
    o = []
    for i in range(1, len(q) - 1):
        if J[i + 1] - J[i - 1] != 2:
            continue
        da, dz, az = (
            np.abs(q[i] - q[i - 1]).mean(),
            np.abs(q[i] - q[i + 1]).mean(),
            np.abs(q[i - 1] - q[i + 1]).mean(),
        )
        lo = min(M[i - 1], M[i + 1])
        if (min(da, dz) > 4.5 and az < 0.5 * min(da, dz)) or (M[i] < lo * 0.72 and lo - M[i] > 5):
            o.append(i)
    D[id] = o
    print(id, len(o), [J[i] for i in o], flush=True)
json.dump(D, open(J0, 'w'))
