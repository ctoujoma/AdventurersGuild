"""El tráiler de juego, plano a plano: 6420 fotogramas, 120 pulsos por minuto (un tiempo = 30 fotogramas, un compás = 120).
U = escena de la interfaz, T = toma de la taberna, N = negro. El primer fotograma de cada plano (s0) es el del borrador;
los encuadres, en px de la interfaz (1280×720): [(fotograma, (x, y, aumento), suavizado)…]."""

# (Una línea por plano: es una tabla.)
# fmt: off
import json, os, sys
sys.path[:0] = [os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
from rutas import OBRA
C0 = (640, 360, 1.0)
def U(a, b, id, s0, cam=None, **o): return dict(a=a, b=b, tipo='u', id=id, s0=s0, cam=[(0, C0)] if cam is None else cam, **o)
def T(a, b, id, s0, **o): return dict(a=a, b=b, tipo='t', id=id, s0=s0, **o)
def N(a, b, **o): return dict(a=a, b=b, tipo='n', id='negro', s0=0, **o)
def pelea(a, b, id, s0, z0=1.10, z1=1.16, cx=640, cy=395, **o): return U(a, b, 'jefe-' + id, s0, [(0, (cx, cy, z0)), (b - a, (cx, cy, z1), 'lin')], **o)
SALON = (690, 425)
def asalto(a, b, s0, z0=1.62, z1=1.72, c=SALON, **o): return U(a, b, 'asalto', s0, [(0, (*c, z0)), (b - a, (*c, z1), 'lin')], **o)

EDL = [
    # 1 · la carta
    U(0, 480, 'carta', 30, [(0, (636, 262, 2.55)), (150, (632, 282, 2.86), 'io'), (174, (632, 284, 2.88), 'lin'), (198, (628, 304, 3.0), 'io'), (296, (628, 310, 3.08), 'lin'), (318, (590, 394, 3.0), 'io'), (384, (594, 398, 3.08), 'lin'), (412, (640, 392, 1.7), 'io'), (421, (640, 390, 1.72), 'lin'), (450, C0, 'out')],
      lee=[(24, 192, [(458, 257, 802, 283)]), (178, 320, [(541, 302, 780, 325)]), (306, 396, [(454, 374, 673, 399)])], entra=18, zums=[(420, .05)]),
    # 2 · día 1: se arregla lo que se puede
    U(480, 660, 'arregla', 0, [(0, C0), (34, (420, 320, 1.5), 'io'), (92, (410, 340, 1.56), 'lin'), (106, (640, 360, 1.8), 'io'), (121, (640, 362, 1.86), 'lin'), (138, (700, 372, 1.5), 'io'), (180, (724, 376, 1.42), 'lin')], zums=[(60, .03), (90, .03), (120, .06)]),
    U(660, 840, 'arregla2', 0, [(0, (640, 360, 1.10)), (180, (640, 360, 1.0), 'lin')], zums=[(30, .02), (60, .02), (90, .02), (120, .02)]),
    # 3 · contratar
    U(840, 1080, 'contrata', 0, [(0, C0), (28, (560, 320, 1.12), 'io'), (50, (950, 290, 1.72), 'io'), (150, (950, 300, 1.80), 'lin'), (172, (900, 330, 1.5), 'io'), (206, (660, 380, 1.12), 'io'), (240, (650, 380, 1.10), 'lin')], zums=[(30, .02), (60, .02), (90, .03), (120, .03), (150, .02)]),
    # 4 · el tablón, y a la calle
    U(1080, 1290, 'tablon', 0, [(0, C0), (27, (560, 320, 1.10), 'io'), (48, (1010, 330, 1.62), 'io'), (62, (1010, 332, 1.66), 'lin'), (80, (1000, 440, 2.05), 'io'), (170, (1000, 446, 2.14), 'lin'), (181, (1000, 460, 2.0), 'io'), (200, C0, 'io'), (210, C0)], zums=[(30, .02), (60, .02), (90, .03), (120, .03), (180, .04)]),
    U(1290, 1440, 'salen', 14, [(0, (430, 340, 2.25)), (150, (392, 350, 2.5), 'lin')]),
    # 5 · la noche, y Merlo
    U(1440, 1620, 'noche', 6, [(0, C0), (180, (650, 385, 1.16), 'lin')]),
    U(1620, 1800, 'merlo', 59, [(0, (640, 300, 1.35)), (60, (640, 300, 1.62), 'io'), (150, (640, 296, 1.78), 'lin'), (180, (640, 296, 1.84), 'lin')], tope=235, zums=[(150, .06)], golpes=[(150, 9)]),
    # 6 · crece
    U(1800, 1905, 'construye', 82, [(0, (640, 380, 1.12)), (28, (560, 470, 1.5), 'io'), (36, (560, 470, 1.5)), (62, C0, 'io'), (105, (520, 360, 1.12), 'io')], zums=[(30, .02), (90, .04)]),
    U(1905, 1935, 'construye', 213, [(0, (640, 520, 1.6)), (30, (660, 540, 1.7), 'lin')], zums=[(15, .03)]),
    U(1935, 1980, 'construye', 352, [(0, (470, 330, 1.6)), (45, (470, 330, 1.7), 'lin')], zums=[(24, .03)]),
    T(1980, 2220, 'crece', 0),
    T(2220, 2400, 'sprint', 0),
    # 7 · el mapa
    U(2400, 2520, 'mapa', 10, [(0, C0), (30, C0), (62, (640, 380, 1.12), 'io'), (120, (600, 400, 1.26), 'lin')], zums=[(30, .02)]),
    U(2520, 2640, 'mapa', 300, [(0, (640, 420, 1.42)), (120, (640, 455, 1.78), 'lin')]),
    # 8 · los jefes
    U(2640, 2730, 'jefe-sierpe', 6, [(0, (660, 370, 1.06)), (90, (700, 380, 1.20), 'lin')], golpes=[(0, 14)], punch=.05),
    U(2730, 2940, 'jefe-sierpe', 691, [(0, (640, 385, 1.08)), (60, (640, 385, 1.12), 'lin'), (74, (560, 440, 1.35), 'io'), (112, (560, 440, 1.38), 'lin'), (124, (600, 420, 1.24), 'out'), (210, (640, 410, 1.20), 'lin')], golpes=[(120, 20), (183, 12), (197, 14)], zums=[(71, .03)]),
    pelea(2940, 3030, 'sierpe', 1016, 1.12, 1.22, 660, 400, golpes=[(30, 18)], punch=.04),
    pelea(3030, 3090, 'bestia', 295, golpes=[(20, 10), (30, 14)], punch=.05),
    pelea(3090, 3150, 'ahogado', 352, golpes=[(18, 9), (30, 14)], punch=.05),
    pelea(3150, 3210, 'reina', 503, 1.0, 1.05, 670, 372, golpes=[(30, 18)], punch=.05),
    pelea(3210, 3270, 'jabali', 443, golpes=[(30, 18)], punch=.05),
    pelea(3270, 3330, 'archivero', 265, golpes=[(14, 8), (22, 10), (30, 14)], punch=.05),
    pelea(3330, 3420, 'dragona', 820, 1.10, 1.18, golpes=[(21, 10), (30, 16), (39, 10)], punch=.05),
    pelea(3420, 3510, 'sierpe', 2180, 1.14, 1.24, 660, 400, golpes=[(30, 20)], punch=.05),
    pelea(3510, 3600, 'sierpe', 2540, 1.42, 1.50, 604, 396, golpes=[(30, 24)], punch=.03),
    pelea(3600, 3720, 'sierpe', 2676, 1.42, 1.54, 530, 398),
    # 9 · el acero
    U(3720, 3780, 'forja', 122, [(0, (560, 330, 1.12)), (24, (860, 370, 1.55), 'io'), (60, (880, 380, 1.62), 'lin')], zums=[(30, .03)]),
    U(3780, 3840, 'forja', 176, [(0, (960, 520, 1.75)), (30, (960, 520, 1.82), 'lin'), (46, (660, 380, 1.2), 'io'), (60, (640, 380, 1.18), 'lin')], zums=[(30, .05)]),
    U(3840, 3900, 'forja2', 352, [(0, (960, 400, 1.45)), (60, (960, 400, 1.6), 'lin')]),
    U(3900, 3960, 'heroe', 42, [(0, (1040, 320, 1.7)), (60, (1040, 345, 1.95), 'lin')], vel=.65, sale=8),
    # 10 · el asalto
    N(3960, 4050),
    U(4050, 4200, 'asalto', 16, [(0, (560, 330, 1.62)), (96, (590, 332, 1.72), 'lin'), (150, (760, 342, 1.8), 'io')], entra=16, golpes=[(104, 5), (120, 6), (135, 7)]),
    U(4200, 4260, 'asalto', 206, [(0, (640, 340, 1.66)), (60, (720, 345, 1.72), 'lin')], golpes=[(0, 22)], punch=.08),
    U(4260, 4350, 'asalto', 318, [(0, (690, 350, 1.56)), (90, (720, 380, 1.62), 'lin')], golpes=[(0, 8)]),
    asalto(4350, 4470, 734, 1.58, 1.66, golpes=[(60, 16)], zums=[(38, .03)], punch=.03),
    asalto(4470, 4530, 918, 1.70, 1.80, (640, 430), golpes=[(30, 18)], punch=.05),
    asalto(4530, 4590, 1082, 1.64, 1.72, golpes=[(30, 20)], punch=.04),
    asalto(4590, 4650, 1254, 1.70, 1.80, (640, 430), golpes=[(6, 8), (30, 16)], punch=.05),
    asalto(4650, 4710, 1450, 1.70, 1.78, (660, 430), golpes=[(30, 18)], punch=.04),
    asalto(4710, 4770, 1656, 1.76, 1.86, (620, 435), golpes=[(30, 20)], punch=.05),
    asalto(4770, 4860, 1848, 1.58, 1.70, golpes=[(40, 14), (60, 10)], zums=[(30, .03)], punch=.03),
    U(4860, 4890, 'asaltofin', 2576, [(0, (545, 428, 2.4)), (20, (552, 428, 2.5), 'lin'), (30, (660, 436, 2.35), 'io')], golpes=[(0, 10), (20, 5)]),
    T(4890, 4950, 'salon', 0),
    # 11 · amanece
    T(4950, 5040, 'alba', 0, entra=10),
    # 12 · los vecinos
    U(5040, 5130, 'visita', 16, [(0, (700, 330, 1.12)), (90, (720, 320, 1.24), 'lin')], zums=[(30, .02)]),
    U(5130, 5250, 'visita', 150, [(0, (690, 400, 1.10)), (120, (690, 420, 1.42), 'io')]),
    U(5250, 5400, 'visita', 400, [(0, (520, 345, 1.7)), (34, (440, 356, 2.2), 'io'), (150, (430, 352, 2.45), 'lin')]),
    # 13 · todo a la vez
    T(5400, 5460, 'salon', 38, golpes=[(0, 8), (22, 6)], punch=.05),
    U(5460, 5490, 'tablon', 172, [(0, (1000, 530, 1.9)), (10, (1000, 530, 1.95), 'lin'), (30, (620, 380, 1.25), 'io')], zums=[(8, .05)]),
    pelea(5490, 5520, 'bestia', 493, 1.14, 1.2, golpes=[(4, 16)], punch=.06),
    U(5520, 5550, 'construye', 215, [(0, (640, 560, 1.5)), (30, (640, 560, 1.6), 'lin')], zums=[(13, .05)]),
    T(5550, 5580, 'sprint', 90, golpes=[(0, 8), (15, 5)], punch=.05),
    U(5580, 5610, 'mapa', 330, [(0, (640, 440, 1.6)), (30, (640, 445, 1.7), 'lin')]),
    pelea(5610, 5640, 'dragona', 446, 1.12, 1.2, golpes=[(6, 16)], punch=.06),
    U(5640, 5670, 'forja', 199, [(0, (960, 540, 1.8)), (30, (960, 540, 1.9), 'lin')], zums=[(7, .05)]),
    asalto(5670, 5700, 1588, 1.7, 1.8, golpes=[(2, 18)], punch=.06),
    pelea(5700, 5730, 'ahogado', 518, 1.14, 1.2, golpes=[(4, 16)], punch=.06),
    T(5730, 5760, 'crece', 96, golpes=[(9, 10), (24, 10)]),
    pelea(5760, 5775, 'jabali', 473, 1.2, 1.24, golpes=[(0, 14)], punch=.08), T(5775, 5790, 'sprint', 36, punch=.08), pelea(5790, 5805, 'reina', 533, 1.12, 1.16, 760, 380, golpes=[(0, 14)], punch=.08), pelea(5805, 5820, 'archivero', 291, 1.2, 1.24, golpes=[(0, 14)], punch=.08),
    asalto(5820, 5835, 1816, 1.8, 1.9, (620, 435), golpes=[(0, 14)], punch=.08), pelea(5835, 5850, 'sierpe', 2217, 1.25, 1.4, 680, 400, golpes=[(0, 18)], punch=.10),
    N(5850, 5880),
    # 14 · el nombre, y el gato
    dict(a=5880, b=6120, tipo='titulo', id='titulo', s0=0),
    U(6120, 6420, 'gato', 0, [(0, (820, 400, 1.12)), (300, (850, 430, 1.42), 'lin')], entra=20, sale=36),
]
# (nota, entra, sale, sitio[, fotogramas por letra])
NOTAS = [
    ('obra', 484, 568, 'bd', 1.5), ('contrata', 850, 1006, 'b0'), ('manda', 1306, 1434, 'ai'), ('cerveza', 1466, 1614, 'ai'), ('merlo', 1632, 1764, 'bi'),
    ('crece', 1812, 1906, 'ai'), ('escudo', 2730, 2836, 'ai', 1), ('acero', 3734, 3880, 'b0'), ('puerta', 3964, 4056, 'ce', 1.6), ('vecinos', 5052, 5200, 'bi'), ('gato', 6150, 6400, 'ai'),
]
FIN = EDL[-1]['b']
for x, y in zip(EDL, EDL[1:]): assert x['b'] == y['a'], (x['a'], x['b'], y['a'])


def rangos(margen=12):
    """Los trozos de cada escena que hacen falta, en fotogramas del juego (los del borrador más su comienzo)."""
    C = OBRA + 'cap/ui/'; R = {}
    for x in EDL:
        if x['tipo'] != 'u': continue
        j = C + x['id'] + '.json'; q = json.load(open(j)) if os.path.exists(j) else {'desde': 0, 'n': 10 ** 6}; d = q.get('desde') or 0; f = min(x['s0'] + x['b'] - x['a'], x.get('tope', 10 ** 9) + 1)
        R.setdefault(x['id'], []).append([max(d, x['s0'] + d - margen), x['s0'] + d + (f - x['s0']) + margen])
    for k, v in R.items():
        v.sort(); o = [v[0]]
        for a, b in v[1:]:
            if a <= o[-1][1] + 20: o[-1][1] = max(o[-1][1], b)
            else: o.append([a, b])
        R[k] = o
    return R


if __name__ == '__main__':
    # (Para grabar/interfaz/rangos.json. A los jefes y al final del asalto hubo que darles más margen a mano.)
    print(json.dumps(rangos(), indent=2))
