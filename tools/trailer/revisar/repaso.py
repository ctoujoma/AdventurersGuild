"""Hoja con fotogramas de los tramos ya montados, numerados: repaso.py <lanzamiento|gameplay> <salida.jpg> <desde> <hasta> <paso> <columnas> <ancho>"""

import sys, subprocess, glob, os, cv2, numpy as np

sys.path[:0] = [os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
from rutas import OBRA

out = sys.argv[2]
d, h, p, cols, w = map(int, sys.argv[3:8])
al = w * 9 // 16
T = []
for f in sorted(glob.glob(f'{OBRA}out/{sys.argv[1]}/*[0-9].mkv')):
    a, b = map(int, os.path.basename(f)[:-4].split('-'))
    fs = [x for x in range(a, b) if d <= x < h and (x - d) % p == 0]
    if not fs:
        continue
    r = subprocess.run(
        [
            'ffmpeg',
            '-v',
            'quiet',
            '-i',
            f,
            '-vf',
            f"select='not(mod(n+{a-d},{p}))',scale={w}:{al}:flags=area",
            '-vsync',
            'vfr',
            '-f',
            'rawvideo',
            '-pix_fmt',
            'bgr24',
            '-',
        ],
        stdout=subprocess.PIPE,
    ).stdout
    q = np.frombuffer(r, np.uint8).reshape(-1, al, w, 3)
    fs = [x for x in range(a, b) if (x - d) % p == 0]
    for x, t in zip(fs, q):
        if d <= x < h:
            t = t.copy()
            cv2.putText(t, str(x), (4, 13), 0, 0.42, (0, 0, 0), 3)
            cv2.putText(t, str(x), (4, 13), 0, 0.42, (0, 255, 255), 1)
            T.append(t)
while len(T) % cols:
    T.append(np.zeros((al, w, 3), np.uint8))
cv2.imwrite(out, np.vstack([np.hstack(T[i : i + cols]) for i in range(0, len(T), cols)]))
print(len(T))
