"""La partitura del tráiler de 1:20. El motivo de seis notas cuenta la historia: en la taberna suenan tres y se
cortan, en la caída se rompe, se aprende nota a nota con las respuestas y solo suena entero, una nota por
golpe, al acabar con el dragón. `python3 musica80.py <salida.wav>`
"""
import sys
import numpy as np
from musica import bandas, colores, especiales, asalto, leyendas, obra, recuerda, roble, rotulo
from sonido import (B, C, G1, G2, GRADOS, K, SEIS, T3, TAJO, acorde, ala, arpegio, aspira, braam, coro, desde, empieza, fondo, golpe,
                    latido, metal, mezcla, pon, reese, ritmo, subida, tic)


def reloj(a, b):
    """El tictac del aviso, cada vez más deprisa: igual en la caída y en la vuelta."""
    t = a
    while t < b - .1:
        k = (t - a) / (b - a)
        pon('fx', tic(2200 + 2200 * k), t, .22 + .35 * k, .5 * np.sin(t * 9))
        t += max(.05, .4 * (1 - k) ** 1.1)
    pon('fx', subida(b - a - .1), a, .6)
    pon('fx', aspira(.9), b - .94, .8)


def calma():
    r = np.random.default_rng(4)
    for t in np.cumsum(r.uniform(.05, .22, 40)):   # la lumbre
        if t < 5.5:
            pon('fx', tic(r.uniform(700, 1800)), t, r.uniform(.03, .10), r.uniform(-.2, .7))
    pon('mus', coro([50, 57, 62], 5.4, 1.5), 0, .38)
    for t, n, d in [(.8, 0, 1.4), (1.6, 1, 1.4), (2.4, 2, 1.8)]:   # tres notas, y no sigue
        pon('mus', metal(SEIS[n] + 12, d, 2.6), t, .24)
        pon('mus', metal(SEIS[n], d, 2.2), t, .12)
    for t, g in [(4.0, .55), (4.8, .8)]:
        pon('fx', golpe(.8), t, g)
        pon('fx', metal(98, .5, 1.2), t + .1, .08, .5)
    pon('fx', G1, 5.6, .7)
    pon('fx', aspira(.7), 5.62, .7)


def caida():
    pon('fx', G2, 6.4, 1.05)
    pon('mus', braam(38, 1.8, 1.3), 6.4, .9)
    pon('mus', fondo(5.5), 6.4, .9)
    for t in np.arange(7.2, 11.6, .8):
        pon('bat', latido(), t, 1.0)
        pon('bat', latido(), t + .2, .55)
    reloj(8.8, 12.0)
    # Nadie lo lee.
    pon('fx', G2, 12.02, 1.3)
    pon('mus', braam(37, 2.4, 1.7), 12.02, 1.0)
    pon('mus', braam(26, 2.4, .5), 12.02, .6)
    for t, n in [(12.8, 74), (13.2, 73), (13.8, 68)]:   # el motivo, roto y hacia abajo
        pon('mus', metal(n, 1.2, 2.4), t, .26)


def cara():
    pon('mus', fondo(3.0, 26), 14.4, .6)
    for t in (14.6, 15.4):
        pon('bat', latido(), t, .9)
        pon('bat', latido(), t + .2, .5)
    pon('fx', G1, 16.0, .8)
    pon('mus', braam(38, 1.4, .7), 16.0, .55)
    pon('mus', metal(62, 1.6, 2.4), 16.0, .3)
    pon('fx', subida(1.5, 300, 7000), 16.06, .4)


def evolucion():
    AC = [(62, 65, 69), (62, 65, 70), (64, 67, 72), (65, 69, 74), (69, 73, 76)]
    for i, a in enumerate(AC):
        t0 = 32.0 + i * B
        pon('fx', G1, t0, .45 + .08 * i)
        pon('fx', TAJO, t0 - .08 if i else t0, .35)
        pon('bat', T3[i % 4], t0 + .2, .5)
        pon('mus', acorde(a, .37, 3200 + 900 * i), t0, .55)
        pon('fx', metal(a[-1] + 12, .4, .9), t0, .22)


def leyenda():
    pon('fx', G2, 35.6, 1.15)
    pon('mus', braam(38, 1.2, 1.4), 35.6, .7)
    pon('mus', coro([50, 57, 62, 66, 69, 74], 1.2, .03), 35.6, .9)
    pon('mus', acorde([62, 66, 69, 74], 1.1, 7000), 35.6, .55)
    pon('fx', aspira(.4), 36.38, .5)


def mas_asalto():
    ritmo(48.0, 50.4, 1.0, cuatro=True)
    arpegio(48.0, 50.4, 4000, 7000, .22, 1)
    for t0, a in [(48.0, (58, 62, 65)), (48.4, (58, 62, 65)), (49.2, (60, 65, 69)), (49.8, (61, 64, 69))]:
        pon('fx', G1, t0, .45)
        pon('mus', acorde(a, .5, 5000), t0, .45)


def vuelven():
    pon('fx', G2, 52.0, 1.2)
    pon('mus', braam(38, 1.5, 1.8), 52.0, .9)
    ritmo(52.0, 53.6, 1.0, cuatro=True)
    for i in range(1, 4):
        pon('fx', G1, 52.0 + i * B, .45)
        pon('fx', TAJO, 51.92 + i * B, .4)
        pon('mus', acorde([(58, 62, 65), (60, 65, 69), (61, 64, 69)][i - 1], .36, 5000), 52.0 + i * B, .5)


def amigos():
    for t0, n, d in [(53.6, 74, 1.4), (54.4, 72, 1.0), (54.8, 69, 1.0), (55.2, 65, 1.4), (56.0, 67, 1.0), (56.4, 69, 1.0), (56.8, 72, 1.4)]:
        pon('mus', metal(n + 12, d, 2.4), t0, .26)
    pon('mus', coro([53, 60, 65, 69], 2.5, .3), 53.6, .65)
    pon('mus', coro([55, 60, 64, 67], 1.7, .3), 56.0, .6)
    for i in range(14):
        pon('fx', ala(), 53.8 + i * .16, .30, -.8 + 1.6 * i / 14)
    arpegio(56.0, 57.6, 900, 2600, .25)
    for i in range(4):
        pon('bat', K, 56.0 + i * B, .55)
    pon('fx', TAJO, 57.52, .6)
    pon('fx', G1, 57.6, .6)
    pon('fx', G2, 58.0, .9)
    pon('mus', braam(38, 1.0, 1.0), 58.0, .8)
    for i in range(8):
        pon('bat', C, 58.4 + i * .1, .15 + .06 * i)
    pon('fx', aspira(.7), 58.44, .8)


def duelo():
    pon('fx', G2, 59.2, 1.2)
    ritmo(59.2, 62.0, 1.0, cuatro=True)
    arpegio(59.2, 62.0, 5000, 8000, .20, 1)
    for i, d in enumerate((4, 3)):
        r = GRADOS[i]
        pon('mus', acorde(r[1] + (r[0] + 12,), d * B * .97, 4600), 59.2 + i * 4 * B, .45)
        pon('mus', coro(r[1], d * B, .05), 59.2 + i * 4 * B, .55)
    for t0, n in [(59.2, 62), (60.0, 69), (61.2, 65)]:
        pon('fx', metal(n, .6), t0, .32)
        pon('fx', G1, t0, .4)
    pon('fx', aspira(.4), 62.0, .7)
    pon('fx', G2, 62.42, 1.15)
    pon('mus', braam(34, 1.4, 1.2), 62.42, .85)
    pon('mus', coro([58, 62, 65, 70], 1.3, .05), 62.42, .6)


def cara_de_nuevo():
    for t in (64.0, 64.4):
        pon('bat', latido(), t, 1.0)
    pon('mus', fondo(1.6, 26), 64.0, .6)
    pon('fx', G1, 64.8, .85)
    pon('mus', metal(62, 1.6, 2.4), 64.8, .3)
    pon('mus', acorde([50, 57, 62], .75, 1800), 64.8, .5)


def vuelta():
    # Lo mismo que en la caída, hasta el golpe.
    pon('mus', braam(38, 1.8, 1.0), 65.6, .7)
    pon('mus', fondo(4.8), 65.6, .9)
    for t in np.arange(65.6, 70.0, .8):
        pon('bat', latido(), t, 1.0)
        pon('bat', latido(), t + .2, .55)
    reloj(67.2, 70.4)
    pon('fx', G2, 70.42, 1.25)
    pon('fx', metal(74, 1.8, 2.8), 70.42, .55)
    pon('fx', metal(62, 1.8, 2.8), 70.42, .45)
    pon('mus', acorde([50, 57, 62, 65, 69], 1.15, 5200), 70.42, .6)
    pon('mus', coro([50, 57, 62, 65, 69], 1.15, .04), 70.42, .8)
    for i in range(8):
        pon('bat', C, 70.8 + i * .1, .18 + .07 * i)
    # El motivo, entero: una nota por golpe.
    for i, n in enumerate(SEIS):
        t0 = 71.6 + i * B / 2
        pon('bat', K, t0, 1.0)
        pon('bat', C, t0 + .1, .35 + .06 * i)
        pon('fx', G1, t0, .35 + .05 * i)
        pon('fx', TAJO, t0 - .06, .35, .6 * (-1) ** i)
        pon('mus', acorde([n, n + 12, n - 12], .19, 9000), t0, .75)
        pon('fx', metal(n + 12, .7, 1.4), t0, .34)
        pon('bajo', reese([38, 38, 34, 34, 36, 36][i], .18, 1.0), t0, .5)
    pon('fx', aspira(.38), 72.8, .8)
    pon('mus', acorde([57, 61, 64, 69, 73], .34, 9000), 72.8, .55)
    pon('fx', G2, 73.2, 1.35)
    pon('mus', braam(38, 1.1, 1.9), 73.2, .9)
    pon('mus', coro([50, 57, 62, 66, 69, 74], 1.1, .03), 73.2, .9)


if __name__ == '__main__':
    empieza(80)
    for d, tramos in [(0, (calma, caida, cara, evolucion, leyenda, mas_asalto, vuelven, amigos, duelo, cara_de_nuevo, vuelta)), (-1.6, (roble,)),
                      (12.8, (colores, especiales, obra, bandas, asalto)), (11.6, (leyendas,)), (15.2, (recuerda,)), (18.4, (rotulo,))]:
        desde(d)
        for tramo in tramos:
            tramo()
    mezcla(([0, 3.9, 6.30, 6.35, 6.399, 6.4, 11.94, 11.97, 12.019, 12.02, 14.35, 14.4, 15.95, 16.0, 17.55, 17.6, 20.8, 31.74, 31.79, 31.999, 32, 35.6, 41.5, 41.6,
             44.70, 44.75, 44.799, 44.8, 51.90, 51.94, 51.999, 52, 53.55, 53.6, 57.6, 59.10, 59.15, 59.199, 59.2, 62.37, 62.40, 62.419, 62.42, 63.8, 64.0,
             70.34, 70.37, 70.419, 70.42, 72.8, 73.14, 73.16, 73.199, 73.2, 74.28, 74.32, 74.399, 74.4, 79.2, 79.95],
            [.7, .75, .85, 0, 0, 1, 1, 0, 0, 1.12, .8, .7, .7, .85, .8, .8, .9, 1, 0, 0, .95, 1, 1, .88,
             .92, 0, 0, 1, .98, 0, 0, 1.02, 1, .8, .88, .95, 0, 0, 1.03, 1.03, 0, 0, 1.08, .8, .75,
             1, 0, 0, 1.12, 1.12, 1.1, 0, 0, 1.15, 1.05, 0, 0, 1.12, .8, 0]), sys.argv[1])
