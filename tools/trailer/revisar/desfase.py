"""Cuántos fotogramas se adelanta o se atrasa la grabación buena de una escena (cap/ui2x) frente a su borrador (cap/ui), con el que se decidió el montaje:
desfase.py <escena…>. Lo que salga distinto de 0 se apunta a mano en OBRA/cap/ofs.json: {"escena": [[desde, hasta, desfase]…]}, en fotogramas del borrador.
"""

import os, sys, json, subprocess, numpy as np

sys.path[:0] = [os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
from rutas import OBRA

C = OBRA + 'cap/'
M = 50
w, h = 160, 90


def lee(f, i, n):
    r = subprocess.run(
        [
            'ffmpeg',
            '-v',
            'quiet',
            '-ss',
            f'{max(0,i/60-0.004):.4f}',
            '-i',
            f,
            '-frames:v',
            str(n),
            '-vf',
            f'scale={w}:{h}:flags=area',
            '-f',
            'rawvideo',
            '-pix_fmt',
            'gray',
            '-',
        ],
        stdout=subprocess.PIPE,
    ).stdout
    return np.frombuffer(r, np.uint8).reshape(-1, h, w).astype(np.float32)


for id in sys.argv[1:]:
    g = json.load(open(C + f'ui2x/{id}.json'))
    d0 = json.load(open(C + f'ui/{id}.json')).get('desde') or 0
    n = 0
    o = []
    for a, b in g['rangos']:
        L = b - a
        q = lee(C + f'ui2x/{id}.mkv', n, L)
        j0 = max(0, a - d0 - M)
        e = lee(C + f'ui/{id}.mkv', j0, L + 2 * M)
        n += L
        R = {}
        for s in range(-M, M + 1):  # el definitivo f casa con el borrador f−d0−s
            ks = [k for k in range(0, len(q), 3) if 0 <= a + k - d0 - s - j0 < len(e)]
            if len(ks) > L / 6:
                R[s] = np.mean([np.abs(q[k] - e[a + k - d0 - s - j0]).mean() for k in ks])
        v = sorted(R.items(), key=lambda t: t[1])
        o.append(
            f'[{a-d0}-{b-d0}] {v[0][0]:+d} ({v[0][1]:.2f}; luego {next((x for x in v if abs(x[0]-v[0][0])>3),(0,0))[1]:.2f})'
        )
    print(id, ' · '.join(o), flush=True)
