"""El vídeo de lanzamiento, plano a plano: 3600 fotogramas, 144 pulsos por minuto (un tiempo = 25 fotogramas).
T = toma de la taberna, P = pelea, N = negro: (inicio, fin sin incluir, cuál, su primer fotograma, opciones)."""

# (Una línea por plano: es una tabla.)
# fmt: off
B = 25
def T(a, b, n, s0, **o): return dict(a=a, b=b, tipo='t', id=n, s0=s0, **o)
def P(a, b, n, s0, cam, **o): return dict(a=a, b=b, tipo='p', id=n, s0=s0, cam=cam, **o)
def N(a, b): return dict(a=a, b=b, tipo='n', id='negro', s0=0)

EDL = [
    # A · la dragona, sin aviso
    P(0, 25, 'A1', 2, [(0, (322, 172, 15, -4)), (25, (318, 171, 16.5, -3), 'lin')], fondo=.42, aire='nieve', entra=0),
    P(25, 50, 'A1', 26, [(0, (196, 197, 13.5, 4)), (25, (200, 196, 14.6, 3), 'lin')], fondo=.42, aire='nieve', punch=.10),
    P(50, 100, 'A1', 44, [(0, (262, 182, 9.2, -3)), (10, (268, 180, 10.2, -2), 'out'), (50, (276, 180, 10.8, 1), 'lin')], fondo=.42, aire='nieve', punch=.16, golpes=[(0, 26)], ab=.010),
    P(100, 125, 'A2', 2, [(0, (250, 186, 10.5, 5)), (25, (246, 186, 12, 2), 'out')], fondo=.40, aire='nieve', golpes=[(3, 30)], flash=[(3, .55)], ab=.012, brillo=.75),
    P(125, 150, 'A3', 6, [(0, (216, 176, 9.6, -6)), (25, (222, 182, 11, -2), 'out')], fondo=.40, aire='nieve', golpes=[(0, 16)], brillo=.7),
    P(150, 162, 'A4', 8, [(0, (196, 192, 12.5, 6)), (12, (200, 192, 13.5, 4), 'lin')], fondo=.40, aire='nieve', golpes=[(0, 18)], brillo=.7),
    P(162, 175, 'A5', 6, [(0, (250, 184, 10, -4)), (13, (252, 183, 10.8, -3), 'lin')], fondo=.5, golpes=[(0, 14), (8, 30)], impacto=[(8, 11, 'bn'), (11, 13, 'nb')]),
    N(175, 200),
    # B · la herencia
    T(200, 400, 'ruinaFuera', 0, barras=1, luz=1.36, gam=1.14, lluvia=1),
    T(400, 600, 'ruinaDentro', 0, barras=1, luz=1.0, brillo=.36, umbral=190),
    # C · crece a golpes
    T(600, 800, 'crece', 0, luz=1.05),
    # D · la casa llena, y a por ellos
    T(800, 900, 'salon', 0, luz=1.06, barrido=1, brillo=.36, umbral=190, golpes=[(0, 10)], flash=[(0, .35)]),
    T(900, 1100, 'sprint', 0, salas=[(0, 25, 1.12, .34), (25, 50, .90, .20), (50, 100, 1.16, .40), (100, 125, .93, .28), (125, 150, .86, .18), (150, 200, 1.06, .30)], luz=1.0, gam=1.08, barrido=1, estela=.88, brillo=.28, umbral=212),
    T(1100, 1200, 'alba', 0, luz=1.05, quema=(.33, .02, .72), brillo=.40, umbral=190, golpes=[(0, 8)], punch=.06),
    # …y a por ellos: cada golpe, otro sitio
    P(1200, 1250, 'K0', 4, [(0, (262, 160, 7.2, -4)), (20, (286, 168, 11.4, 0), 'io3'), (50, (272, 172, 12.4, 3), 'lin')], fondo=.9, luz=1.12, golpes=[(0, 26), (25, 14)], flash=[(0, .4)], punch=.16, ab=.010, aire='pavesa'),
    P(1250, 1275, 'K3', 3, [(0, (232, 184, 11, 4)), (25, (250, 182, 12.6, 1), 'out')], fondo=.75, golpes=[(1, 24)], punch=.10, brillo=.75, aire='pavesa'),
    P(1275, 1300, 'G4', 10, [(0, (238, 176, 10.6, -5)), (25, (232, 186, 12.4, -1), 'out')], fondo=.85, luz=1.1, golpes=[(0, 8), (8, 30)], punch=.08, ab=.008),
    P(1300, 1325, 'N1', 10, [(0, (238, 176, 10.4, 5)), (25, (230, 186, 12.4, 1), 'out')], fondo=.8, luz=1.0, golpes=[(0, 10), (8, 32)], punch=.08, ab=.008, aire='nieve'),
    P(1325, 1350, 'N2', 6, [(0, (230, 186, 11, -4)), (25, (244, 184, 12.8, -1), 'out')], fondo=.72, luz=.90, golpes=[(2, 14)], punch=.10, brillo=.4, aire='nieve'),
    P(1350, 1400, 'H1', 0, [(0, (268, 176, 9.6, -3)), (24, (238, 186, 10.6, 3), 'io'), (50, (262, 184, 11.8, 0), 'io')], fondo=.7, golpes=[(0, 14), (36, 30)], punch=.10, brillo=.5, ab=.008),
    P(1400, 1425, 'B1', 5, [(0, (252, 184, 11.6, -7)), (25, (258, 184, 13, -3), 'out')], fondo=.7, golpes=[(0, 20)], punch=.14, brillo=.7),
    P(1425, 1450, 'S2', 11, [(0, (246, 186, 11, 4)), (25, (256, 184, 12.6, 1), 'out')], fondo=.5, golpes=[(5, 26)], flash=[(6, .35)], punch=.10, brillo=.8),
    P(1450, 1475, 'C1', 4, [(0, (244, 188, 11, -5)), (25, (256, 188, 12.8, -1), 'out')], fondo=.7, golpes=[(0, 14), (7, 28)], punch=.10, brillo=.7),
    P(1475, 1500, 'K1', 3, [(0, (230, 184, 10.8, 5)), (25, (250, 180, 12.4, 1), 'out')], fondo=.78, luz=1.06, golpes=[(2, 24)], punch=.12, brillo=.6, aire='pavesa'),
    P(1500, 1525, 'R1', 4, [(0, (268, 174, 10, -5)), (25, (272, 174, 11.4, -2), 'out')], fondo=.8, luz=1.4, golpes=[(0, 24)], punch=.14, brillo=.6, ab=.008),
    P(1525, 1550, 'T1', 3, [(0, (238, 192, 12, 5)), (25, (250, 192, 13.6, 2), 'out')], fondo=.8, luz=1.12, golpes=[(1, 24)], punch=.10, brillo=.7, aire='pavesa'),
    P(1550, 1562, 'B4', 5, [(0, (252, 186, 12, -4)), (12, (254, 186, 13, -3), 'lin')], fondo=.6, golpes=[(0, 26)], brillo=.8),
    P(1562, 1575, 'H3', 2, [(0, (228, 184, 11, 5)), (13, (232, 184, 12, 4), 'lin')], fondo=.6, golpes=[(0, 22)], brillo=.75),
    P(1575, 1600, 'A4', 5, [(0, (206, 188, 11.4, -6)), (25, (204, 190, 14, -2), 'in2')], fondo=.40, aire='nieve', golpes=[(0, 24)], brillo=.7, ab=.010),
    # E · silencio
    T(1600, 1800, 'silencio', 0, barras=1, luz=1.45, gam=1.14, entra=1),
    # F · vienen a casa
    T(1800, 1900, 'horda1', 2, barras=1, luz=.86, gam=1.04, brillo=.24, umbral=215, lluvia=1),
    T(1900, 2000, 'horda3', 0, barras=1, luz=.86, gam=1.04, brillo=.24, umbral=215, lluvia=1, golpes=[(0, 12)]),
    T(2000, 2050, 'linea', 0, barras=1, luz=1.0),
    T(2050, 2175, 'puerta', 0, luz=1.28, gam=1.10, brillo=.42, umbral=185, golpes=[(0, 16), (25, 22), (50, 44)], flash=[(50, .6)], ab=.010),
    T(2175, 2200, 'linea', 96, luz=1.05, brillo=.34, golpes=[(0, 8)], punch=.10),
    T(2200, 2250, 'carga', 42, luz=1.22, gam=1.08, brillo=.30, umbral=205, domina=(.55, 84), golpes=[(0, 12)], punch=.06),
    T(2250, 2300, 'rayos', 10, luz=1.25, gam=1.12, brillo=.45, golpes=[(0, 20)], punch=.10),
    T(2300, 2350, 'escudo', 11, luz=1.1, gam=1.08, brillo=.40, golpes=[(1, 26)], punch=.10, ab=.008),
    T(2350, 2400, 'melee2', 0, luz=1.08, gam=1.06, brillo=.30, umbral=205, domina=(.42, 90), golpes=[(0, 14), (25, 20)], punch=.10),
    T(2400, 2475, 'bola', 0, luz=1.12, gam=1.08, brillo=.34, umbral=200, golpes=[(50, 40)], flash=[(50, .5)], punch=.06, ab=.010),
    T(2475, 2500, 'melee', 25, luz=1.22, gam=1.08, brillo=.30, umbral=205, domina=(.55, 84), golpes=[(0, 18)], punch=.12),
    T(2500, 2550, 'remate', 0, luz=1.04, gam=1.05, brillo=.32, umbral=205, domina=(.34, 96, 22), golpes=[(0, 12), (25, 40)], flash=[(25, .4)], punch=.08, ab=.010),
    T(2550, 2600, 'ultima', 0, luz=1.06, gam=1.05, brillo=.32, umbral=205, domina=(.34, 96, 22), golpes=[(0, 12), (25, 36)], punch=.10, ab=.008),
    # G · todo a la vez
    P(2600, 2625, 'G1', 3, [(0, (232, 184, 10.8, 4)), (25, (242, 182, 12.8, 1), 'out')], fondo=.75, luz=1.05, golpes=[(1, 36)], flash=[(2, .5)], punch=.16, brillo=.8, ab=.010, aire='pavesa'),
    T(2625, 2650, 'melee2', 50, luz=1.08, gam=1.06, brillo=.30, umbral=205, domina=(.42, 90), golpes=[(0, 20)], punch=.12),
    P(2650, 2675, 'K2', 8, [(0, (240, 172, 9.8, -5)), (25, (250, 178, 11.4, -2), 'out')], fondo=.78, luz=1.06, golpes=[(0, 18)], punch=.12, brillo=.6, aire='pavesa'),
    P(2675, 2700, 'B3', 8, [(0, (252, 180, 10.8, 5)), (25, (254, 180, 12.2, 2), 'out')], fondo=.6, golpes=[(0, 22)], punch=.12, brillo=.75),
    T(2700, 2725, 'ultima', 50, luz=1.06, gam=1.05, brillo=.30, umbral=205, domina=(.34, 96), golpes=[(0, 9)], punch=.07),
    P(2725, 2750, 'H2', 9, [(0, (226, 184, 10.6, -4)), (25, (222, 184, 12, -1), 'out')], fondo=.6, golpes=[(0, 9)], punch=.07, brillo=.34, luz=.95),
    P(2750, 2775, 'S4', 5, [(0, (240, 186, 11.4, 4)), (25, (248, 184, 13, 1), 'out')], fondo=.5, golpes=[(0, 30)], punch=.14, brillo=.8),
    T(2775, 2800, 'escudo', 50, luz=1.1, gam=1.08, brillo=.40, golpes=[(0, 18)], punch=.12),
    P(2800, 2825, 'J2', 5, [(0, (246, 188, 11.6, -5)), (25, (264, 188, 13.4, -2), 'out')], fondo=.7, golpes=[(0, 11)], punch=.07, brillo=.75),
    T(2825, 2850, 'salon', 74, luz=1.08, brillo=.36, umbral=190, punch=.05),
    P(2850, 2875, 'T2', 3, [(0, (232, 194, 12, 5)), (25, (240, 192, 13.8, 2), 'out')], fondo=.8, luz=1.1, golpes=[(0, 12)], punch=.07, brillo=.75, aire='pavesa'),
    T(2875, 2900, 'rayos', 58, luz=1.25, gam=1.12, golpes=[(0, 16)], punch=.12),
    P(2900, 2925, 'C2', 4, [(0, (262, 190, 12, 6)), (25, (258, 190, 13.4, 3), 'out')], fondo=.65, golpes=[(0, 18)], punch=.12, brillo=.65),
    P(2925, 2950, 'G3', 6, [(0, (240, 180, 10.6, -4)), (25, (240, 188, 12.8, -1), 'out')], fondo=.75, luz=1.05, golpes=[(2, 30)], punch=.12, brillo=.7, aire='pavesa'),
    P(2950, 2975, 'K4', 3, [(0, (246, 184, 11.4, 5)), (25, (248, 188, 13.4, 1), 'out')], fondo=.8, luz=1.2, golpes=[(2, 30)], punch=.12, brillo=.7, aire='pavesa'),
    T(2975, 3000, 'melee', 50, luz=1.22, gam=1.08, brillo=.30, umbral=205, domina=(.55, 84), golpes=[(0, 20)], punch=.12),
    # las caras
    P(3000, 3012, 'J1', 12, [(0, (290, 184, 19, -5)), (12, (286, 185, 21, -4), 'lin')], fondo=.9, luz=1.5, gam=1.2, golpes=[(0, 14)], punch=.16),
    P(3012, 3025, 'H2', 20, [(0, (256, 164, 20, 5)), (13, (256, 163, 22, 4), 'lin')], fondo=.6, golpes=[(0, 7)], punch=.10),
    P(3025, 3037, 'N0', 20, [(0, (286, 166, 18, -5)), (12, (285, 165, 20, -4), 'lin')], fondo=.7, luz=1.0, golpes=[(0, 7)], punch=.10, aire='nieve'),
    P(3037, 3050, 'C2', 0, [(0, (262, 182, 21, 5)), (13, (262, 181, 23, 4), 'lin')], fondo=.6, golpes=[(0, 7)], punch=.10),
    P(3050, 3062, 'R1', 6, [(0, (294, 152, 19, -5)), (12, (294, 151, 21, -4), 'lin')], fondo=.7, luz=1.4, golpes=[(0, 7)], punch=.10),
    P(3062, 3075, 'K0', 14, [(0, (284, 158, 18, 5)), (13, (283, 157, 20, 4), 'lin')], fondo=.8, luz=1.1, golpes=[(0, 7)], punch=.10, aire='pavesa'),
    T(3075, 3087, 'linea', 112, luz=1.12, golpes=[(0, 7)], punch=.10),
    P(3087, 3100, 'A1', 52, [(0, (284, 176, 17, 4)), (13, (282, 176, 19, 3), 'lin')], fondo=.40, aire='nieve', golpes=[(0, 8)], punch=.10),
    # el aire contenido… y el golpe
    P(3100, 3200, 'Z1', 0, [(0, (212, 180, 11, -5)), (100, (222, 176, 13.4, 2), 'lin')], fondo=.36, aire='nieve', brillo=.75, lento=1),
    P(3200, 3250, 'Z2', 2, [(0, (244, 186, 10, 3)), (50, (242, 184, 13, 0), 'out')], fondo=.40, aire='nieve', golpes=[(0, 60)], flash=[(6, .8)], punch=.25, brillo=1.0, ab=.02, impacto=[(0, 3, 'bn'), (3, 6, 'nb')]),
    N(3250, 3300),
    # H · el nombre, y el gato
    dict(a=3300, b=3475, tipo='titulo', id='titulo', s0=0),
    T(3475, 3600, 'gato', 0, barras=1, luz=1.08, entra=1),
]
CARTAS = [(278, 392, 1, 860), (468, 592, 2, 896), (1652, 1792, 3, 860), (3510, 3600, 4, 880)]
for x, y in zip(EDL, EDL[1:]): assert x['b'] == y['a'], (x, y)
assert EDL[0]['a'] == 0 and EDL[-1]['b'] == 3600
