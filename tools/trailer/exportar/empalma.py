"""Cambia trozos del tráiler de juego ya exportado sin volver a exportarlo entero (de fotograma clave a fotograma clave, con los tramos nuevos de OBRA/out/gameplay):
empalma.py <completo.mp4> <crf> <maxrate> <bufsize> <g> <salida.mp4> <a-b>…      (los números, los de exporta.sh: 16 45M 60M 60 el máster, 21 13M 26M 120 la copia ligera)
"""

import subprocess as sp, sys, os

sys.path[:0] = [os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
from rutas import OBRA

TRAMOS = OBRA + 'out/gameplay/'
full, crf, mx, bf, g, sal = sys.argv[1:7]
b = os.path.abspath(full)[:-4]
TOT = 6420
d = 32 / 15360
r = sp.run(
    [
        'ffprobe',
        '-v',
        'error',
        '-select_streams',
        'v',
        '-show_entries',
        'packet=pts_time,dts_time,flags',
        '-of',
        'csv=p=0',
        full,
    ],
    capture_output=True,
    text=True,
).stdout
kf = {
    round(float(l.split(',')[0]) * 60): float(l.split(',')[1]) for l in r.splitlines() if ',K' in l
}
Z = []
for q in sys.argv[7:]:
    x, y = map(int, q.split('-'))
    k1 = max(k for k in kf if k <= x)
    k2 = min([k for k in kf if k >= y] + [TOT])
    Z.append((k1, k2))
Z = [z for i, z in enumerate(Z) if i == 0 or z != Z[i - 1]]
assert all(p[1] <= q[0] for p, q in zip(Z, Z[1:]))
print('trozos', Z)


def trozo(k1, k2):
    s = k1 // 120 * 120
    L = f'{b}.{k1}.txt'
    o = f'{b}.{k1}.mp4'
    open(L, 'w').write(
        ''.join(f"file '{f'{TRAMOS}{t:04d}-{t+120:04d}.mkv'}'\n" for t in range(s, k2, 120))
    )
    return o, sp.Popen(
        [
            'ffmpeg',
            '-y',
            '-v',
            'error',
            '-f',
            'concat',
            '-safe',
            '0',
            '-i',
            L,
            '-an',
            '-vf',
            f'select=between(n\\,{k1-s}\\,{k2-s-1}),settb=1/60000,setpts=N*1000,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
            '-frames:v',
            str(k2 - k1),
            '-c:v',
            'libx264',
            '-preset',
            'medium',
            '-crf',
            crf,
            '-maxrate',
            mx,
            '-bufsize',
            bf,
            '-g',
            g,
            '-pix_fmt',
            'yuv420p',
            '-profile:v',
            'high',
            '-level',
            '4.2',
            '-color_primaries',
            'bt709',
            '-color_trc',
            'bt709',
            '-colorspace',
            'bt709',
            '-bf',
            '2',
            '-r',
            '60',
            o,
        ]
    )


P = [(k1, k2, *trozo(k1, k2)) for k1, k2 in Z]
assert all(p[3].wait() == 0 for p in P)
sp.run(
    ['ffmpeg', '-y', '-v', 'error', '-i', full, '-map', '0:v', '-c', 'copy', b + '.v.mp4'],
    check=True,
)
F = os.path.abspath(b + '.v.mp4')
t = 'ffconcat version 1.0\n'
c = 0


def viejo(x, y):  # del vídeo completo, de la clave x a la clave y
    h = f"file '{F}'\n"
    h += f'inpoint {x/60 + d:.6f}\n' if x else ''
    h += f'outpoint {kf[y] - .004:.6f}\n' if y < TOT else ''
    return h + f'duration {(y - x)/60 - (d if x else 0):.6f}\n'


for k1, k2, o, _ in P:
    if k1 > c:
        t += viejo(c, k1)
    t += f"file '{os.path.abspath(o)}'\nduration {(k2 - k1)/60 + (d if k2 < TOT else 0):.6f}\n"
    c = k2
if c < TOT:
    t += viejo(c, TOT)
open(b + '.lista.txt', 'w').write(t)
sp.run(
    [
        'ffmpeg',
        '-y',
        '-v',
        'error',
        '-f',
        'concat',
        '-safe',
        '0',
        '-i',
        b + '.lista.txt',
        '-i',
        full,
        '-map',
        '0:v',
        '-map',
        '1:a',
        '-c',
        'copy',
        '-movflags',
        '+faststart',
        sal,
    ],
    check=True,
)
r = sp.run(
    [
        'ffprobe',
        '-v',
        'error',
        '-select_streams',
        'v',
        '-show_entries',
        'packet=pts_time',
        '-of',
        'csv=p=0',
        sal,
    ],
    capture_output=True,
    text=True,
).stdout
P = sorted(float(l.strip(',')) for l in r.split())
q = [round((y - x) * 60, 2) for x, y in zip(P, P[1:])]
print(
    'fotogramas',
    len(P),
    '· primero',
    P[0],
    '· último',
    round(P[-1] * 60, 2),
    '· saltos raros',
    [(i, x) for i, x in enumerate(q) if abs(x - 1) > 0.02][:8],
)
print('FIN', sal, os.path.getsize(sal) / 1e6, 'MB')
for f in [b + '.v.mp4', b + '.lista.txt'] + [f'{b}.{k}.{e}' for k, *_ in Z for e in ('txt', 'mp4')]:
    os.remove(f)
