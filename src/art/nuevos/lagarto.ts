/**
 * El Lagarto lancero (marismas): encorvado, con cresta de espinas, una lanza de hueso y un caparazón
 * de tortuga por escudo. Se tapa con el escudo y echa atrás la lanza (el aviso); luego se tira a
 * fondo. Al morir suelta el escudo y cae de morros sobre la lanza.
 */
import type { PixelBuffer } from '../pixel';
import { arte, bulto, codo, girado, porColor, tramo, type Pt } from '../pinceles';
import { Talla, entre, escamas, hacia, junta, posa, serpentina } from '../talla';
import { polvo, rayas, salta } from '../efectos';
import { aEscala, aparta, curva, ese, vuelta } from './comun';
import { garras } from './partes';

const W = 146;
const H = 74;
const K = 0.82;
const X0 = 56;
const suelo = H - 2;
const PIEL = [
  ['#0e2018', '#1e4028', '#366a36', '#5c9a44', '#94c85c', '#d4ee9c'],
  ['#0c1c30', '#18385c', '#286090', '#4490bc', '#80c4dc', '#c8f0f4'],
  ['#2a140c', '#542c14', '#8a5020', '#c0803a', '#e4b468', '#fce4ac'],
] as const;
const CRESTA = [
  ['#5c1410', '#a8301c', '#ec6c2c', '#ffbc60'],
  ['#5c2c08', '#b06410', '#f0a82c', '#fff08c'],
  ['#10304c', '#1c6484', '#34a4b4', '#98e8dc'],
] as const;
const C = {
  panza: ['#6a5c38', '#a4945c', '#d8c888', '#f8f0c0'],
  hueso: ['#5c4c3c', '#a49474', '#e0d4ac', '#fffae0'],
  palo: ['#24160e', '#4a2e1c', '#7a5030', '#a87c4c'],
  concha: ['#1c1810', '#3e3820', '#686034', '#988c50', '#c8bc7c', '#f0e8b4'],
  trapo: ['#34141a', '#6a2828', '#a04838', '#cc7450'],
  una: ['#1a1620', '#4a4450', '#948c90', '#e4dcd0'],
} as const;
const POLVO = ['#3c4430', '#66704c', '#94a070', '#c4cc9c'];
const LUZ = ['#8c9c70', '#d4dcac', '#f8fce0', '#ffffff'];

interface Pose {
  t: number;
  dx: number;
  baja: number;
  torso: number;
  cab: readonly [number, number, number];
  boca: number;
  ojo: number;
  /** La zarpa de la lanza (desde el hombro), el ángulo de la lanza y el escudo (desde el otro hombro). */
  mano: Pt;
  lanza: number;
  esc: Pt;
  pies: readonly [number, number];
  cola: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  baja: 0,
  torso: 0.3,
  cab: [0, 0, 0],
  boca: 0.05,
  ojo: 1,
  mano: [4, 11],
  lanza: -0.95,
  esc: [15, 7],
  pies: [-7, 8],
  cola: 0,
};

/** El caparazón, con sus placas. */
function escudo(s: Talla, o: Pt, a: number, luz = 0): void {
  const g = girado(o, a);
  s.masa([bulto(...g(0, 0), 7.4, 10.6, a)], C.concha, {
    luz,
    tex: (x, y) => {
      const [dx, dy] = [x - o[0], y - o[1]];
      const [u, v] = [dx * Math.cos(a) + dy * Math.sin(a), -dx * Math.sin(a) + dy * Math.cos(a)];
      const d = Math.hypot(u / 7.4, v / 10.6);
      if (d > 0.82) return -0.06;
      if (d > 0.72) return -0.3;
      const rayo = Math.abs(Math.sin(Math.atan2(v / 10.6, u / 7.4) * 3));
      if (d > 0.46 ? rayo < 0.24 : d > 0.34) return -0.32;
      return d < 0.34 ? 0.16 : 0.06;
    },
  });
}

/** La cabeza y la cresta. */
function cabeza(
  s: Talla,
  gh: (x: number, y: number) => Pt,
  a: number,
  k: number,
  p: Pick<Pose, 'boca' | 'ojo'>,
): void {
  const r = PIEL[k]!;
  const esc = escamas(2.8, 0.13, gh(0, 0));
  // La cresta: una vela de espinas de la frente a la nuca.
  const puntas: readonly Pt[] = [
    [1, -12],
    [-6, -12.6],
    [-12, -8.6],
    [-14.6, -2.4],
  ];
  const pie = (i: number): Pt => [[2, -1, -3.6, -5][i]!, [-3.4, -3.8, -2, 1.4][i]!];
  const borde: Pt[] = [];
  puntas.forEach((q, i) => {
    borde.push(gh(...q));
    const n = puntas[i + 1];
    if (n) borde.push(gh((q[0] + n[0]) * 0.36, (q[1] + n[1]) * 0.36));
  });
  s.tela([gh(3, -2), ...borde, gh(-5, 4)], CRESTA[k]!, (x, y) => {
    const o = gh(0, 0);
    return 0.28 + Math.min(0.5, Math.hypot(x - o[0], y - o[1]) * 0.04);
  });
  puntas.forEach((q, i) =>
    s.trazo([gh(...pie(i)), gh(...q)], [1.8, 0.7], r, { luz: 0.1, sombra: 0.4 }),
  );
  const ab = p.boca;
  const gj = girado(gh(-1, 2.4), a + ab * 0.55);
  if (ab > 0.2)
    s.tela(
      [gh(0, 1), gh(12, 1.8), gj(11, 1.2), gj(0, 1.6)],
      ['#2a0812', '#6e1c28', '#b04448'],
      0.5,
      {
        sombra: 0,
      },
    );
  s.masa([...tramo(gj(0, 1.6), gj(10.6, 1.2), 2.7, 1.5)], C.panza, { luz: -0.16 });
  s.masa(
    [
      bulto(...gh(-1, -0.2), 5.8, 4.8),
      bulto(...gh(5, 0.6), 5.4, 3.1),
      bulto(...gh(10, 0.8), 3.2, 2.3),
    ],
    r,
    { luz: 0.06, tex: esc, une: junta(gh(-4, 1), 5) },
  );
  for (const x of [5, 7.8, 10.6])
    s.trazo([gh(x, 2.4), gh(x + 0.4, 4.6)], [1.5, 0.6], C.hueso, { luz: 0.2, sombra: 0 });
  s.trazo([gh(-1, -3.6), gh(4, -2.6)], [2.2, 1.2], r, { luz: -0.06, sombra: 0.7 });
  if (p.ojo > 0.5) {
    s.masa([bulto(...gh(2, -1), 2.2, 1.8)], [r[0]], { sombra: 0 });
    s.punto(...gh(1.4, -1.4), '#fffbc0')
      .punto(...gh(2.4, -1.4), '#ffd040')
      .punto(...gh(1.4, -0.5), '#f0b020');
  } else s.punto(...gh(1.4, -1), r[0]).punto(...gh(2.4, -1), r[0]);
  s.punto(...gh(12, -0.4), r[0]);
}

function bicho(p: Pose, k: number): Talla {
  const s = new Talla(W, H, K);
  const r = PIEL[k]!;
  const X = X0 + p.dx;
  const P: Pt = [X, suelo - 20 + p.baja];
  const g = girado(P, p.torso);
  const esc = escamas(3.2, 0.13, P);

  const pierna = (i: number, luz: number) => {
    const a = g(i ? 2 : -1, 1);
    const z: Pt = [X + p.pies[i]!, suelo - 2];
    const t: Pt = [z[0] - 5, z[1] - 7.4];
    const c = codo(a, t, 9, 8.6, -1);
    s.masa(
      [
        bulto(a[0], a[1], 5.6, 6),
        ...tramo(a, c, 5.8, 3.9),
        ...tramo(c, t, 3.6, 2.4),
        ...tramo(t, z, 2.5, 2.3),
        bulto(z[0] + 2, z[1], 3.8, 2),
      ],
      r,
      { luz, tex: esc, une: junta([a[0], a[1] - 2], 6) },
    );
    garras(s, [z[0] + 4, z[1] - 0.2], 0.1, 4.4, C.una, { n: 3, abre: 0.4, g: 2, luz, gancho: 0.1 });
  };
  const brazo = (h: Pt, z: Pt, luz: number) => {
    const c = codo(h, z, 7.4, 7.2, 1);
    s.masa([...tramo(h, c, 3.6, 2.6), ...tramo(c, z, 2.7, 2.2)], r, {
      luz,
      tex: esc,
      une: junta(h, 4),
    });
    return c;
  };

  // La cola, gorda, con su hilera de púas.
  const c0 = g(-4, 1);
  const cola = ese(
    c0,
    [c0[0] - 11, c0[1] + 11],
    [c0[0] - 22, suelo + 3],
    [X - 42, suelo - 7 + Math.sin(p.t) * 2 + p.cola],
    18,
  );
  const gordo = (u: number) => 6.2 * (1 - u) ** 0.85 + 1.2;
  const [q0, q1] = [aparta(cola, (u) => gordo(u) * 0.7), aparta(cola, (u) => gordo(u) + 3.4)];
  for (let i = 1; i < 17; i += 2)
    s.trazo([q0[i]!, q1[i + 1]!], [3, 0.7], CRESTA[k]!, { luz: -0.05, sombra: 0.5 });
  s.masa(serpentina(cola, gordo), r, { tex: esc });
  pierna(1, -0.17);

  // El brazo del escudo, al otro lado.
  const hl = g(4, -14);
  const E: Pt = [hl[0] + p.esc[0], hl[1] + p.esc[1]];
  brazo(hl, E, -0.18);
  escudo(s, [E[0] + 2, E[1]], 0.12 + p.torso * 0.2, -0.02);

  // El tronco, echado adelante, y la panza clara.
  for (const [x, y] of [
    [-6, -4],
    [-7, -9],
    [-6.4, -14],
  ] as const)
    s.trazo([g(x + 2, y), g(x - 4, y - 2.6)], [3.4, 0.7], CRESTA[k]!, { sombra: 0.5 });
  s.masa(
    [
      bulto(...g(0, 0), 6.8, 5.8),
      bulto(...g(0.4, -6), 6.6, 6.4),
      bulto(...g(0.6, -12.6), 7.8, 6.8),
    ],
    r,
    { tex: esc, une: junta(c0, 6) },
  );
  s.masa(
    [bulto(...g(4, -3), 3.4, 4.4), bulto(...g(4.4, -8.6), 3.6, 4.6), bulto(...g(5, -13), 3.4, 3.6)],
    C.panza,
    {
      luz: 0.02,
      sombra: 0.2,
      tex: (x, y) => {
        const v = -(x - P[0]) * Math.sin(p.torso) + (y - P[1]) * Math.cos(p.torso);
        return (Math.round(v) + 90) % 3 === 0 ? -0.2 : 0;
      },
    },
  );
  pierna(0, 0.02);
  // El taparrabos, con su cinto.
  const v = Math.sin(p.t) * 0.8;
  s.tela(
    [
      g(-5.4, 0),
      g(6.4, 1),
      [g(6, 1)[0] + 1 + v, g(6, 1)[1] + 9],
      [g(2, 1)[0] + v, g(2, 1)[1] + 6.6],
      [g(0, 1)[0] - 1 + v, g(0, 1)[1] + 9.4],
      g(-4, 4),
    ],
    C.trapo,
    (x, y) => 0.6 - Math.abs(Math.sin(x * 0.7)) * 0.26 - (y - P[1]) * 0.01,
  );
  s.trazo([g(-6.4, -1), g(6.6, 0)], [3, 3], C.palo, { luz: 0.1 });
  s.trazo([g(-6, -12), g(5.6, -2)], [2, 2], C.palo, { luz: 0.06, sombra: 0.6 });
  s.masa([bulto(...g(2, 0), 2, 2)], C.hueso, { luz: 0.1 });

  // El cuello y la cabeza.
  const a = p.cab[2];
  const gh = girado(g(5 + p.cab[0], -25 + p.cab[1]), a);
  s.masa(serpentina(curva(g(2, -14), g(4, -20), gh(-3, 2), 6), [5.8, 4.4]), r, {
    tex: esc,
    une: junta(g(2, -14), 7),
  });
  cabeza(s, gh, a, k, p);

  // La lanza y el brazo que la lleva.
  const h = g(-2, -14);
  const M: Pt = [h[0] + p.mano[0], h[1] + p.mano[1]];
  const gl = girado(M, p.lanza);
  s.trazo([gl(-24, 0), gl(28, 0)], [2.2, 2.2], C.palo, { luz: 0.14 });
  s.trazo([gl(25, 0), gl(28.6, 0)], [3.6, 3.6], C.trapo, { luz: 0.1 });
  for (const [x, y] of [
    [25, 7],
    [22, 6],
  ] as const)
    s.trazo([gl(26, 1), gl(x, y + Math.sin(p.t + x) * 0.8)], [2.4, 0.9], CRESTA[k]!, { luz: 0.06 });
  s.tela([gl(28, -3.4), gl(33, -2.8), gl(42, 0), gl(33, 2.8), gl(28, 3.4)], C.hueso, (x, y) =>
    -(x - M[0]) * Math.sin(p.lanza) + (y - M[1]) * Math.cos(p.lanza) < 0 ? 0.9 : 0.5,
  );
  brazo(h, M, 0.05);
  s.masa([bulto(M[0], M[1], 2.9, 2.5)], r, { luz: 0.1 });
  for (const d of [-1.6, 0.6, 2.6])
    s.trazo([gl(d, -1.8), gl(d + 0.4, 1.6)], [1.5, 1], C.una, { luz: 0.1, sombra: 0.3 });
  return s;
}

function caido(k: number): PixelBuffer {
  const s = new Talla(W, H, K);
  const r = PIEL[k]!;
  const y = suelo;
  const X = X0;
  const esc = escamas(3.2, 0.13, [X, y]);
  const cola = ese([X - 8, y - 6], [X - 20, y - 8], [X - 30, y + 1], [X - 44, y - 3], 16);
  const gordo = (u: number) => 5.8 * (1 - u) ** 0.85 + 1.2;
  const [q0, q1] = [aparta(cola, (u) => gordo(u) * 0.7), aparta(cola, (u) => gordo(u) + 3)];
  for (let i = 1; i < 15; i += 2)
    s.trazo([q0[i]!, q1[i + 1]!], [2.8, 0.7], CRESTA[k]!, { luz: -0.05, sombra: 0.5 });
  s.masa(serpentina(cola, gordo), r, { tex: esc });
  escudo(s, [X + 39, y - 6.6], 1.3, -0.04);
  for (const x of [1, 6])
    s.trazo(
      [
        [X - 2 + x * 1.4, y - 10],
        [X - 8 + x * 1.4, y - 15],
      ],
      [3.2, 0.7],
      CRESTA[k]!,
      {
        sombra: 0.5,
      },
    );
  s.masa(
    [
      bulto(X - 6, y - 6, 7, 5.8),
      bulto(X + 2, y - 6.4, 7.4, 6),
      bulto(X + 10, y - 6, 7.4, 5.8),
      ...tramo([X - 8, y - 4], [X - 17, y - 2], 4.4, 2.4),
    ],
    r,
    { tex: esc, une: junta([X - 8, y - 6], 6) },
  );
  s.trazo(
    [
      [X - 8, y - 11],
      [X - 3, y - 2],
    ],
    [3, 3],
    C.palo,
    { luz: 0.1 },
  );
  const gh = girado([X + 23, y - 5], 0.1);
  s.masa([...tramo([X + 14, y - 6], gh(-3, 1), 5.2, 4.2)], r, {
    tex: esc,
    une: junta([X + 13, y - 6], 6),
  });
  cabeza(s, gh, 0.1, k, { boca: 0.3, ojo: 0 });
  s.trazo(
    [
      [X - 12, y - 1],
      [X + 42, y - 1],
    ],
    [2.2, 2.2],
    C.palo,
    { luz: 0.14 },
  );
  s.tela(
    [
      [X + 42, y - 4],
      [X + 56, y - 1],
      [X + 42, y + 1],
    ],
    C.hueso,
    0.74,
  );
  const M: Pt = [X + 21, y - 1.6];
  s.masa(
    [...tramo([X + 8, y - 6], [X + 15, y - 3], 3.4, 2.6), ...tramo([X + 15, y - 3], M, 2.5, 2.2)],
    r,
    {
      luz: 0.06,
      tex: esc,
      une: junta([X + 8, y - 6], 4),
    },
  );
  garras(s, M, 0.1, 4, C.una, { n: 3, abre: 0.4, g: 1.9, luz: 0.1, gancho: 0.1 });
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

export const lagartoArt = porColor(3, (k) => {
  const { m, d, con } = posa<Pose>((p) => bicho(p, k), QUIETO);
  const ATRAS = m({
    dx: -5,
    baja: 3,
    torso: 0.16,
    cab: [1, 1, 0.1],
    mano: [-6, 3],
    lanza: -0.06,
    esc: [16, 4],
    pies: [-11, 10],
    cola: -6,
  });
  const FONDO = m({
    dx: 13,
    baja: 4,
    torso: 0.72,
    cab: [0, 3, -0.02],
    boca: 0.9,
    mano: [15, 4],
    lanza: 0.06,
    esc: [8, 12],
    pies: [-19, 14],
    cola: -9,
  });
  const DUELE = m({
    dx: -6,
    baja: 1,
    torso: -0.12,
    cab: [-2, 1, -0.4],
    boca: 0.8,
    ojo: 0,
    mano: [3, 9],
    lanza: -0.5,
    esc: [13, 11],
  });
  return arte(
    'grande',
    `lagarto${k}`,
    {
      idle: vuelta(10, (t) =>
        d(
          m({
            t,
            baja: 0.3 + Math.sin(t) * 0.7,
            cab: [0, Math.sin(t - 0.5) * 0.5, Math.sin(t) * 0.04],
            lanza: -0.95 + Math.sin(t) * 0.02,
            esc: [15, 7 + Math.sin(t - 0.4) * 0.6],
          }),
        ),
      ),
      windup: hacia(QUIETO, ATRAS, 4).map((p, i) => d({ ...p, t: i })),
      strike: [
        con(entre(ATRAS, FONDO, 0.55), (b) =>
          rayas(b, X0 + 8, suelo - 38, suelo - 22, 22, LUZ, 3, 5),
        ),
        con(FONDO, (b) => {
          rayas(b, X0 + 34, suelo - 34, suelo - 18, 30, LUZ, 6, 6);
          salta(b, [X0 + 78, suelo - 25], 0.3, LUZ, { lejos: 8, alto: 9, n: 9 });
          polvo(b, X0 - 6, suelo, 0.35, 22, POLVO, { n: 6, dir: -1 });
        }),
        con(m({ t: 1, dx: 12 }, FONDO), (b) =>
          polvo(b, X0 - 8, suelo, 0.7, 26, POLVO, { n: 6, dir: -1 }),
        ),
        d(entre(FONDO, QUIETO, 0.6)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(
          m(
            {
              dx: -2,
              baja: 8,
              torso: 0.7,
              cab: [1, 4, 0.5],
              pies: [-10, 6],
              lanza: 0.3,
              esc: [12, 15],
            },
            DUELE,
          ),
        ),
        ...[0.35, 0.75].map((u) => {
          const b = caido(k);
          polvo(b, X0 + 6, suelo, u, 52, POLVO, { n: 9 });
          return b;
        }),
        caido(k),
      ],
    },
    aEscala(K, { foot: X0, chest: 24, span: 34 }),
  );
});
