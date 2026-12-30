"""suaviza.py <a-b>: funde cada fotograma de [a, b) con el anterior en su tramo ya renderizado del tráiler de juego\n(desenfoque de movimiento leve, donde el corte de la fragua y el asalto parpadeaban: 4230-4260 y 4560-4590)."""

import subprocess as sp, sys, os, numpy as np

sys.path[:0] = [os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
from rutas import OBRA

R = OBRA + 'out/gameplay/'
W, H = 1920, 1080
T = W * H * 3


def lee(f):
    p = sp.Popen(
        ['ffmpeg', '-v', 'error', '-i', f, '-f', 'rawvideo', '-pix_fmt', 'yuv444p', '-'],
        stdout=sp.PIPE,
    )
    while len(b := p.stdout.read(T)) == T:
        yield np.frombuffer(b, np.uint8)
    p.wait()


a, b = map(int, sys.argv[1].split('-'))
s = a // 120 * 120
f = f'{R}{s:04d}-{s+120:04d}.mkv'
assert b <= s + 120
ant = None
if a == s:
    for ant in lee(f'{R}{s-120:04d}-{s:04d}.mkv'):
        pass
o = sp.Popen(
    [
        'ffmpeg',
        '-y',
        '-v',
        'error',
        '-f',
        'rawvideo',
        '-pix_fmt',
        'yuv444p',
        '-s',
        f'{W}x{H}',
        '-r',
        '60',
        '-i',
        '-',
        '-c:v',
        'libx264',
        '-preset',
        'ultrafast',
        '-qp',
        '0',
        '-pix_fmt',
        'yuv444p',
        f + '.tmp.mkv',
    ],
    stdin=sp.PIPE,
)
n = 0
for i, g in enumerate(lee(f), s):
    q = ((g.astype(np.uint16) + ant + 1) >> 1).astype(np.uint8) if a <= i < b else g
    o.stdin.write(q.tobytes())
    ant = g
    n += 1
o.stdin.close()
assert o.wait() == 0 and n == 120, n
os.replace(f + '.tmp.mkv', f)
print('listo', f, n)
