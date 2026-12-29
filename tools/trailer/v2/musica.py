"""La partitura del tráiler de un minuto. El hilo es un motivo de seis notas, una por color de respuesta: suena en
las seis paradas, vuelve en el tercer golpe y cierra el rótulo. `python3 musica.py <salida.wav>`
"""
import sys
import numpy as np
from sonido import (B, C, G1, G2, GRADOS, K, SEIS, T3, TAJO, acorde, ala, arpegio, aspira, braam, coro, empieza, fondo, golpe, latido,
                    metal, mezcla, pon, reese, ritmo, subida, tic)


def gancho():
    pon('fx', G1, 0, .8)
    pon('mus', braam(38, 1.4, .8), 0, .5)
    pon('mus', fondo(6.3), 0, .9)
    pon('mus', coro([50, 57, 62], 5.8, 2.0), .4, .5)
    for t in (.8, 1.6, 2.4, 3.2, 4.0, 4.8):
        pon('bat', latido(), t, 1.0)
        pon('bat', latido(), t + .2, .55)
    # El reloj del aviso, cada vez más deprisa.
    t = 3.2
    while t < 6.0:
        k = (t - 3.2) / 3.2
        pon('fx', tic(2200 + 2200 * k), t, .22 + .35 * k, .5 * np.sin(t * 9))
        t += max(.05, .4 * (1 - k) ** 1.1)
    pon('fx', subida(2.8), 3.4, .55)
    pon('fx', aspira(.9), 5.46, .8)
    pon('fx', metal(86, .8, 1.4), 3.2, .14)


def parada():
    pon('fx', G2, 6.4, 1.15)
    pon('fx', metal(50, 1.6, 2.6), 6.4, .6)
    pon('mus', braam(38, 1.8, 1.4), 6.4, .95)
    pon('bat', C, 7.2, .8)
    for i in range(4):
        pon('bat', T3[i], 7.6 + i * .1, .4 + .1 * i)


def colores():
    ritmo(8.0, 12.8, .75)
    arpegio(8.0, 12.8, 900, 2600, .22)
    for i, n in enumerate(SEIS):
        t0 = 8.0 + i * 2 * B
        pon('fx', TAJO, t0 - .08, .35)
        pon('fx', metal(n, .9), t0 + .2, .5)
        pon('fx', metal(n - 12, .6), t0 + .2, .3)
        pon('fx', G1, t0 + .2, .30)
        r = GRADOS[(i // 2) % 4]
        pon('mus', acorde([x - 12 for x in r[1]], .5, 2600 + 500 * i), t0 + .2, .30)
    # Ahora, vosotros.
    pon('fx', G1, 12.8, .7)
    pon('fx', subida(.76, 600, 14000), 12.84, .7)
    for i in range(8):
        pon('bat', C, 12.8 + i * .1, .18 + .06 * i)


def especiales():
    pon('fx', G2, 13.6, .9)
    ritmo(13.6, 17.6, 1.0, cuatro=True)
    arpegio(13.6, 17.6, 3000, 6500, .24, 1)
    for i in range(10):
        t0 = 13.6 + i * B
        pon('fx', TAJO, t0 - .08, .4, .4 * (-1) ** i)
        pon('fx', G1, t0, .26)
        r = GRADOS[(i // 4) % 4]
        pon('mus', acorde(r[1] + (r[0] + 12,), .34, 5200 + 250 * i), t0, .50)
    pon('fx', aspira(.3), 17.6, .5)
    pon('fx', G2, 17.95, 1.15)
    pon('mus', braam(34, 1.6, 1.3), 17.95, .9)
    pon('mus', coro([58, 62, 65, 70], 1.3, .1), 17.95, .7)


def roble():
    pon('mus', coro([50, 57, 62, 65], 3.3, .5), 19.2, .9)
    pon('mus', fondo(3.2, 26), 19.2, .5)
    arpegio(19.2, 22.4, 700, 3200, .34, 1)
    for i in range(8):
        pon('bat', T3[i % 4], 19.2 + i * B, .25 + .03 * i)
    for i in range(4):
        pon('bat', K, 20.8 + i * B, .7)
    pon('fx', G1, 20.8, .55)
    for i in range(22):
        pon('fx', tic(1800 + 120 * i), 20.8 + i * .025, .28, .8 * (-1) ** i)


def leyendas():
    pon('fx', G1, 22.4, .7)
    ritmo(22.4, 24.0, .5, bajo=False)
    pon('mus', acorde([58, 62, 65, 70], 1.6, 2800), 22.4, .45)
    for i in range(14):
        pon('fx', metal([62, 65, 69, 74, 77, 81, 86][i % 7] + 12 * (i // 7), .12, .5), 22.4 + i * .1, .20, .5 * (-1) ** i)
    pon('fx', aspira(.5), 23.5, .6)


def obra():
    ritmo(24.0, 27.2, .8, cuatro=True)
    ESC = [(62, 65, 69), (62, 65, 70), (64, 67, 72), (65, 69, 74), (67, 70, 74), (69, 72, 77), (70, 74, 77, 82)]
    for i, a in enumerate(ESC):
        t0 = 24.0 + i * B
        pon('fx', T3[i % 4], t0, .7)
        pon('mus', acorde(a, .37 if i < 6 else .78, 3500 + 500 * i), t0, .55)
    pon('fx', G2, 26.4, .7)
    for i, q in enumerate([0, .4, .7, .9, 1.05, 1.15, 1.225]):
        n = [50, 53, 57, 60, 62, 65, 69][i]
        pon('fx', metal(n + 12, .9 if i == 6 else .3, 1.8 if i == 6 else .7), 27.2 + q, .42 + .03 * i)
        pon('fx', G1, 27.2 + q, .4 if i < 6 else .9)
    pon('mus', acorde([62, 66, 69, 74], .37, 7000), 28.42, .7)
    pon('fx', subida(1.2, 400, 9000), 27.2, .4)


def bandas():
    pon('mus', fondo(3.0, 26), 28.8, .9)
    for i in range(6):
        t0 = 28.8 + i * B
        pon('bat', T3[(3 * i) % 4], t0, .85)
        pon('bat', T3[(3 * i + 1) % 4], t0 + .2, .45)
        pon('bat', T3[(3 * i + 2) % 4], t0 + .3, .35)
        pon('fx', TAJO, t0 - .08, .4)
        pon('mus', braam(38 if i % 2 == 0 else 39, .35, .5 + .1 * i), t0, .42)
    pon('fx', G1, 31.2, .9)
    pon('bat', latido(), 31.6, 1.0)
    pon('fx', aspira(.7), 31.22, .8)


def asalto():
    pon('fx', G2, 32.0, 1.15)
    pon('mus', braam(38, 1.7, 1.6), 32.0, .8)
    ritmo(32.0, 35.2, 1.0)
    arpegio(32.0, 35.2, 2500, 5000, .22)
    pon('mus', coro([50, 57, 62, 65], 3.2, .1), 32.0, .55)
    for t0 in (32.8, 33.6, 34.4):
        pon('fx', G1, t0, .35)
        pon('mus', acorde([62, 65, 69] if t0 != 33.6 else [58, 62, 65], .5, 4200), t0, .4)


def recuerda():
    for i in range(4):
        pon('fx', golpe(.7), 35.2 + i * B, .75)
        pon('bat', latido(), 35.4 + i * B, .6)
        pon('mus', braam(26 + 12 + [0, 1, 0, -1][i], .3, .25), 35.2 + i * B, .45)
    pon('fx', aspira(.9), 35.86, .8)


def vuelven():
    pon('fx', G2, 36.8, 1.2)
    pon('mus', braam(38, 1.8, 1.8), 36.8, .9)
    ritmo(36.8, 40.0, 1.0, cuatro=True)
    arpegio(36.8, 40.0, 4000, 7000, .22, 1)
    for i, t0 in enumerate([37.6, 38.4, 38.8, 39.2, 39.6]):
        pon('fx', G1, t0, .4)
        pon('fx', TAJO, t0 - .08, .4)
        pon('mus', acorde([(62, 65, 69), (58, 62, 65), (60, 65, 69), (61, 64, 69), (61, 64, 69, 73)][i], .36, 5000), t0, .5)
    pon('fx', G2, 40.0, .9)
    pon('mus', braam(33, 1.4, .8), 40.0, .8)
    pon('bat', latido(), 40.8, .9)
    pon('bat', latido(), 41.0, .5)


def amigos():
    MEL = [(41.6, 69, 1.2), (42.4, 74, 1.2), (43.2, 72, 1.0), (43.6, 69, 1.0), (44.0, 65, 1.4), (44.8, 67, 1.0), (45.2, 69, 1.0), (45.6, 72, 1.4)]
    for t0, n, d in MEL:
        pon('mus', metal(n + 12, d, 2.4), t0, .26)
    pon('mus', coro([58, 62, 65], 1.7, .5), 41.6, .6)
    pon('mus', coro([53, 60, 65, 69], 1.7, .3), 43.2, .6)
    pon('mus', coro([55, 60, 64, 67], 1.7, .3), 44.8, .6)
    for i in range(16):
        pon('fx', ala(), 42.2 + i * .16, .30, -.8 + 1.6 * i / 16)
    arpegio(44.8, 46.4, 900, 2600, .25)
    for i in range(4):
        pon('bat', K, 44.8 + i * B, .55)
    pon('fx', TAJO, 46.32, .6)
    pon('fx', G1, 46.4, .6)
    pon('fx', G2, 46.8, .9)
    pon('mus', braam(38, 1.0, 1.0), 46.8, .8)
    for i in range(8):
        pon('bat', C, 47.2 + i * .1, .15 + .06 * i)
    pon('fx', aspira(.7), 47.24, .8)


def duelo():
    # Tercer golpe: el duelo, con el motivo a plena voz.
    pon('fx', G2, 48.0, 1.2)
    ritmo(48.0, 52.8, 1.0, cuatro=True)
    arpegio(48.0, 52.8, 5000, 8000, .20, 1)
    for i in range(3):
        r = GRADOS[i]
        pon('mus', acorde(r[1] + (r[0] + 12,), 4 * B * .97, 4600), 48.0 + i * 4 * B, .42)
        pon('mus', coro([x - 0 for x in r[1]], 4 * B, .05), 48.0 + i * 4 * B, .55)
    VOZ = [(0, 0), (1.5, 1), (3, 2), (4, 3), (5.5, 4), (7, 5), (8, 4), (9.5, 3), (11, 2)]
    for p, n in VOZ:
        pon('mus', acorde([SEIS[n] + 12, SEIS[n]], B * 1.35, 9000), 48.0 + p * B, .50)
    for t0, n in [(48.0, 62), (48.8, 69), (50.0, 65), (51.2, 72), (52.0, 74)]:
        pon('fx', metal(n, .6), t0, .32)
        pon('fx', G1, t0, .35)


def final():
    for i in range(16):
        t0 = 52.8 + i * B / 2
        pon('bat', K, t0, .9)
        pon('fx', TAJO, t0 - .06, .3, .6 * (-1) ** i)
        pon('mus', acorde([x + (i // 2) for x in (57, 61, 64, 69)], .17, 4000 + 400 * i), t0, .5)
        pon('bajo', reese(33 + i // 4, .18, 1.0), t0, .5)
    for i in range(32):
        pon('bat', C, 52.8 + i * B / 4, .10 + .018 * i)
    pon('fx', subida(3.1, 300, 14000), 52.8, .75)


def rotulo():
    pon('fx', G2, 56.0, 1.3)
    pon('mus', braam(38, 3.2, 1.8), 56.0, .95)
    pon('mus', acorde([50, 57, 62, 66, 69, 74], 3.2, 5200), 56.0, .55)
    pon('mus', coro([50, 57, 62, 66, 69], 4.4, .05), 56.0, 1.0)
    for i, n in enumerate(SEIS):
        n = 66 if n == 65 else n
        pon('mus', metal(n + 12, 1.2, 2.4), 56.8 + i * B / 2, .30)
    for i in range(6):
        pon('fx', ala(), 58.4 + i * .13, .34, -.7 + .06 * i)
    pon('fx', metal(86, .5, 1.2), 59.40, .3)
    pon('fx', metal(93, .7, 1.6), 59.52, .3)
    pon('fx', G1, 60.0, .35)


if __name__ == '__main__':
    empieza(61.6)
    for tramo in (gancho, parada, colores, especiales, roble, leyendas, obra, bandas, asalto, recuerda, vuelven, amigos, duelo, final, rotulo):
        tramo()
    mezcla(([0, 5.4, 6.30, 6.35, 6.399, 6.4, 18.94, 18.99, 19.19, 19.2, 24, 28.7, 28.8, 31.86, 31.92, 31.999, 32, 36.66, 36.72, 36.799, 36.8,
                   40.4, 41.55, 41.6, 46.4, 47.88, 47.94, 47.999, 48, 55.88, 55.94, 55.999, 56, 60.8, 61.5],
            [.75, .85, .9, 0, 0, 1, 1, 0, 0, .8, .9, 1, .85, .9, 0, 0, 1, .95, 0, 0, 1,
               1, .25, .8, .85, .95, 0, 0, 1.05, 1.1, 0, 0, 1.12, .8, 0]), sys.argv[1])
