/**
 * El Yeti (sierra): una mole de pelo blanco, con cuernos, la cara azul y los brazos hasta el suelo.
 * Arranca un bloque de hielo, lo alza con las dos zarpas (el aviso) y lo estampa. Al morir se sienta,
 * se vence hacia atrás y queda panza arriba.
 */
import type { PixelBuffer } from '../pixel';
import { arte, bulto, codo, girado, porColor, tramo, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, pelo, posa } from '../talla';
import { onda, polvo, salta, tajo } from '../efectos';
import { aEscala, PI, curva, vuelta } from './comun';
import { garras } from './partes';

const W = 128;
const H = 90;
const K = 0.86;
const X0 = 50;
const suelo = H - 2;
const PELO = [
  ['#33415e', '#566a8c', '#8499b4', '#b2c5d6', '#dbe8ee', '#ffffff'],
  ['#1e1a26', '#3a3240', '#5e5258', '#8a7a74', '#b6a694', '#ded2ba'],
] as const;
const CARA = [
  ['#16203e', '#27406c', '#3f6a98', '#6a9abc', '#a6cce0'],
  ['#2c1420', '#56262e', '#8a4440', '#b87060', '#dca890'],
] as const;
const C = {
  cuerno: ['#2c2630', '#5a4e50', '#94826e', '#c8b894', '#f0e6c4'],
  una: ['#14141e', '#2c2c3a', '#55566a', '#8f93a4'],
  hielo: ['#1f4a72', '#4384ac', '#86c2da', '#ccecf4', '#ffffff'],
} as const;
const NIEVE = ['#7c94b0', '#b2c8da', '#e2eff6', '#ffffff'];

interface Pose {
  t: number;
  dx: number;
  baja: number;
  torso: number;
  cab: readonly [number, number, number];
  /** Las zarpas, de cerca y de lejos: cuánto por delante y a qué altura del suelo. */
  mc: Pt;
  ml: Pt;
  boca: number;
  ojo: number;
  bloque: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  baja: 0,
  torso: 0.62,
  cab: [0, 0, 0],
  mc: [20, 5],
  ml: [36, 6],
  boca: 0.15,
  ojo: 1,
  bloque: 0,
};

/** El bloque de hielo, a caras. */
function bloque(s: Talla, x: number, y: number, n: number): void {
  s.tela(
    [
      [x - n, y - n * 0.4],
      [x - n * 0.3, y - n],
      [x + n * 0.2, y - n * 0.2],
      [x - n * 0.5, y + n * 0.6],
    ],
    C.hielo,
    0.86,
  );
  s.tela(
    [
      [x - n * 0.3, y - n],
      [x + n * 0.8, y - n * 0.8],
      [x + n, y],
      [x + n * 0.2, y - n * 0.2],
    ],
    C.hielo,
    0.62,
    { sombra: 0 },
  );
  s.tela(
    [
      [x + n * 0.2, y - n * 0.2],
      [x + n, y],
      [x + n * 0.6, y + n * 0.8],
      [x - n * 0.5, y + n * 0.6],
    ],
    C.hielo,
    0.36,
    { sombra: 0 },
  );
}

function bicho(p: Pose, k: number): Talla {
  const s = new Talla(W, H, K);
  const r = PELO[k]!;
  const X = X0 + p.dx;
  const P: Pt = [X - 8, suelo - 20 + p.baja];
  const zarpa = (q: Pt): Pt => [X + q[0], suelo - q[1]];
  const g = girado(P, p.torso);
  const lana = pelo(1.35, 0.1, P, 5, 1.8);
  const mechon = (o: Pt, a: number, l: number, luz: number, w = 4) =>
    s.trazo(
      [
        o,
        [o[0] + Math.cos(a) * l * 0.6, o[1] + Math.sin(a) * l * 0.6],
        [o[0] + Math.cos(a + 0.2) * l, o[1] + Math.sin(a + 0.2) * l],
      ],
      [w, 0.7],
      r,
      { luz, sombra: 0.5 },
    );

  const pierna = (a: Pt, x: number, luz: number) => {
    const z: Pt = [X + x, suelo];
    s.masa([...tramo(a, [z[0] - 1, z[1] - 7], 7.4, 5.4)], r, {
      luz,
      tex: lana,
      une: junta([a[0], a[1] - 2], 7),
    });
    s.masa([bulto(z[0] + 1, z[1] - 2.6, 5.6, 3)], CARA[k]!, { luz: luz - 0.05 });
    for (const q of [2, 4.6])
      s.trazo(
        [
          [z[0] + q, z[1] - 2],
          [z[0] + q + 3, z[1] - 0.6],
        ],
        [2, 0.8],
        C.una,
        { luz: luz + 0.2, sombra: 0.4 },
      );
    for (const q of [-4, -1, 2]) mechon([z[0] + q, z[1] - 7], PI / 2 + 0.1, 5, luz - 0.04, 3.4);
  };
  const brazo = (h: Pt, q: Pt, lado: number, luz: number) => {
    const z = zarpa(q);
    const c = codo(h, z, 17, 17, lado);
    s.masa([bulto(h[0], h[1], 8, 7.6), ...tramo(h, c, 6.8, 5.6), ...tramo(c, z, 6.6, 5)], r, {
      luz,
      tex: lana,
      une: junta([h[0] - 2, h[1] - 3], 7),
    });
    const a = Math.atan2(z[1] - c[1], z[0] - c[0]);
    for (const [u, l] of [
      [0.25, 7],
      [0.5, 8],
      [0.75, 7],
    ] as const) {
      const o: Pt = [
        c[0] + (z[0] - c[0]) * u - Math.sin(a) * -2.5,
        c[1] + (z[1] - c[1]) * u + Math.cos(a) * 1,
      ];
      mechon(o, a + 0.75 * (lado > 0 ? 1 : 1), l, luz - 0.1, 4);
    }
    s.masa([bulto(z[0], z[1], 4.6, 4.3)], CARA[k]!, { luz: luz + 0.02 });
    garras(s, [z[0] + Math.cos(a) * 2.6, z[1] + Math.sin(a) * 2.6], a - 0.15, 7, C.una, {
      n: 3,
      abre: 0.42,
      g: 2.8,
      luz: luz + 0.22,
      gancho: -0.4,
    });
  };

  brazo(g(8, -25), p.ml, p.ml[1] > 30 ? 1 : -1, -0.16);
  pierna(g(5, 2), 6, -0.2);
  if (p.bloque > 0.5) {
    const [a, b] = [zarpa(p.mc), zarpa(p.ml)];
    bloque(s, (a[0] + b[0]) / 2 + 2, (a[1] + b[1]) / 2 - 7, 11);
  }
  // El cuerpo: barriga, joroba y hombros.
  s.masa(
    [
      bulto(...g(-1, 0), 9.6, 8.6),
      bulto(...g(0, -9), 11, 10),
      bulto(...g(1, -20), 13.6, 11, p.torso),
      bulto(...g(-6, -22), 9.6, 9),
    ],
    r,
    { tex: lana, luz: -0.07 },
  );
  for (const [x, y, a, l] of [
    [-13, -18, 2.3, 8],
    [-11, -11, 2.1, 8],
    [-9, -3, 1.9, 8],
    [-11, -25, 2.8, 7],
    [3, -2, 1.6, 7],
    [-3, 0, 1.7, 8],
  ] as const)
    mechon(g(x, y), a + p.torso * 0.5 + Math.sin(p.t + y) * 0.05, l, -0.02, 4.4);
  pierna(g(-3, 2), -13, -0.04);

  // La cabeza, hundida entre los hombros.
  const gh = girado(g(12 + p.cab[0], -32 + p.cab[1]), p.cab[2]);
  s.trazo(
    curva(gh(-1, -5), gh(3, -13), gh(10, -13), 7),
    (u) => 4 * (1 - u) ** 0.7 + 0.7,
    C.cuerno,
    { luz: -0.14 },
  );
  s.masa([bulto(...gh(-3, 0), 8, 8), bulto(...gh(0, 4), 7, 6)], r, {
    luz: 0.02,
    tex: lana,
    une: junta(gh(-8, 2), 6),
  });
  s.masa([bulto(...gh(3, -0.4), 5, 4.6), bulto(...gh(4, 4), 5, 3.8)], CARA[k]!, {
    luz: 0.06,
    sombra: 0.5,
  });
  const ab = p.boca;
  s.forma(
    [gh(3, 3)[0] - 6, gh(3, 3)[1] - 4, gh(3, 3)[0] + 9, gh(3, 3)[1] + 9],
    ['#1a0812', '#3a1020', '#6a2030'],
    (x, y) => {
      const o = gh(5, 4.6 + ab);
      const q = ((x - o[0]) / 3.6) ** 2 + ((y - o[1]) / (0.8 + ab * 2.6)) ** 2;
      return q < 1 ? 0.3 : undefined;
    },
    { sombra: 0 },
  );
  for (const x of [2.6, 7])
    s.trazo([gh(x, 5.6 + ab * 2.6), gh(x + 0.4, 2.2 + ab * 1.6)], [2, 0.8], C.cuerno, {
      luz: 0.3,
      sombra: 0,
    });
  s.trazo([gh(-0.6, -3), gh(4, -1.6), gh(8, -2.6)], [2.8, 2.2], r, { luz: -0.06, sombra: 0.7 });
  for (const x of [2.4, 6.4]) s.punto(...gh(x, -0.2), p.ojo > 0.5 ? '#ffe25a' : CARA[k]![0]!);
  s.trazo(
    curva(gh(-4, -5), gh(-3, -15), gh(6, -16), 8),
    (u) => 4.6 * (1 - u) ** 0.7 + 0.7,
    C.cuerno,
    { luz: 0.04 },
  );
  for (const [x, y, a, l] of [
    [-3, -7, -2.4, 5],
    [-6, -5, 2.8, 6],
    [-7, 2, 2.3, 7],
    [-3, 8, 1.7, 6],
    [1, 8.4, 1.5, 5],
  ] as const)
    mechon(gh(x, y), a, l, 0.04, 3.6);
  brazo(g(-2, -22), p.mc, p.mc[1] > 30 ? 1 : -1, 0.1);
  return s;
}

/** Panza arriba en la nieve. */
function caido(k: number): PixelBuffer {
  const s = new Talla(W, H, K);
  const r = PELO[k]!;
  const y = suelo;
  const X = X0 - 4;
  const lana = pelo(0.2, 0.1, [X, y], 5, 1.8);
  s.masa([...tramo([X - 4, y - 5], [X - 24, y - 4], 6, 4.4)], r, { luz: -0.16, tex: lana });
  s.masa([bulto(X + 14, y - 8, 12, 8), bulto(X, y - 10, 13, 10), bulto(X - 9, y - 8, 10, 8)], r, {
    tex: lana,
  });
  s.masa([...tramo([X + 20, y - 7], [X + 32, y - 10], 6.6, 5.4)], r, { luz: 0.02, tex: lana });
  s.masa([bulto(X + 35, y - 13, 3, 5.6)], CARA[k]!);
  for (const q of [0, 3])
    s.trazo(
      [
        [X + 35 + q * 0.6, y - 17 + q],
        [X + 37 + q * 0.8, y - 20 + q],
      ],
      [2, 0.8],
      C.una,
      { luz: 0.2, sombra: 0.4 },
    );
  s.trazo(
    curva([X - 20, y - 12], [X - 28, y - 17], [X - 33, y - 11], 7),
    (u) => 4.4 * (1 - u) ** 0.7 + 0.7,
    C.cuerno,
  );
  s.masa([bulto(X - 18, y - 8, 7.6, 7.4)], r, {
    luz: 0.03,
    tex: lana,
    une: junta([X - 11, y - 8], 5),
  });
  s.masa([bulto(X - 18, y - 11, 5, 4)], CARA[k]!, { luz: 0.05, sombra: 0.5 });
  for (const q of [-21, -20, -17, -16]) s.punto(X + q, y - 11, CARA[k]![0]!);
  s.trazo(
    [
      [X - 19, y - 14],
      [X - 15, y - 14],
    ],
    [1, 1],
    ['#1a0812'],
    { sombra: 0 },
  );
  for (const q of [-20, -14])
    s.trazo(
      [
        [X + q, y - 13],
        [X + q, y - 16],
      ],
      [1.8, 0.7],
      C.cuerno,
      { luz: 0.3, sombra: 0 },
    );
  s.masa(
    [
      ...tramo([X - 6, y - 14], [X + 4, y - 17], 6.4, 5),
      ...tramo([X + 4, y - 17], [X + 12, y - 13], 5, 4.4),
    ],
    r,
    {
      luz: 0.06,
      tex: lana,
      une: junta([X - 6, y - 12], 6),
    },
  );
  s.masa([bulto(X + 14, y - 12, 4.2, 4)], CARA[k]!, { luz: 0.05 });
  garras(s, [X + 16, y - 11], 0.5, 6, C.una, { n: 3, abre: 0.4, g: 2.6, luz: 0.2 });
  return s.revela();
}

export const yetiArt = porColor(2, (k) => {
  const { m, d, con } = posa<Pose>((p) => bicho(p, k), QUIETO);
  const COGE = m({ baja: 5, torso: 0.9, cab: [1, 2, 0.2], mc: [27, 3], ml: [38, 3], boca: 0.2 });
  const ALZA = m({
    dx: -3,
    baja: -2,
    torso: 0.02,
    cab: [-3, 4, -0.3],
    mc: [-6, 64],
    ml: [13, 65],
    boca: 1,
    bloque: 1,
  });
  const ESTAMPA = m({
    dx: 10,
    baja: 5,
    torso: 0.86,
    cab: [2, 1, 0],
    mc: [30, 7],
    ml: [38, 9],
    boca: 1,
  });
  const DUELE = m({
    dx: -6,
    baja: 1,
    torso: 0.3,
    cab: [-3, 2, -0.4],
    mc: [17, 14],
    ml: [30, 20],
    boca: 1,
    ojo: 0,
  });
  const CEDE = m({
    dx: -6,
    baja: 9,
    torso: 0,
    cab: [-3, 5, -0.3],
    mc: [14, 8],
    ml: [26, 10],
    boca: 0.7,
    ojo: 0,
  });
  const golpe = X0 + 47;
  return arte(
    'grande',
    `yeti${k}`,
    {
      idle: vuelta(10, (t) =>
        d(
          m({
            t,
            baja: 0.6 + Math.sin(t) * 0.9,
            mc: [20, 5 + Math.max(0, Math.sin(t)) * 1.2],
            ml: [36, 6 + Math.max(0, -Math.sin(t)) * 1.2],
            cab: [0, Math.sin(t - 0.6) * 0.7, 0],
          }),
        ),
      ),
      windup: [
        ...hacia(QUIETO, COGE, 2).map(d),
        con(entre(COGE, ALZA, 0.5), (b) =>
          salta(b, [X0 + 22, suelo - 2], 0.5, NIEVE, { lejos: 16, alto: 14 }),
        ),
        d(ALZA),
        d(m({ dx: -5, mc: [-9, 63], ml: [10, 66] }, ALZA)),
      ],
      strike: [
        con(entre(ALZA, ESTAMPA, 0.6), (b) =>
          tajo(b, [X0 + 10, suelo - 30], 42, 10, -1.5, 0.2, NIEVE),
        ),
        con(ESTAMPA, (b) => {
          salta(b, [golpe, suelo - 6], 0.3, [C.hielo[1], C.hielo[2], C.hielo[3]], {
            lejos: 24,
            alto: 24,
            n: 18,
            tam: 3,
          });
          onda(b, golpe, suelo, 0.3, 24, NIEVE, [-1, 1], 7);
        }),
        con(m({ t: 1 }, ESTAMPA), (b) => {
          salta(b, [golpe, suelo - 6], 0.65, [C.hielo[1], C.hielo[2], C.hielo[3]], {
            lejos: 24,
            alto: 24,
            n: 18,
            tam: 2,
          });
          polvo(b, golpe, suelo, 0.5, 30, NIEVE, { n: 9, r: 5 });
        }),
        con(entre(ESTAMPA, QUIETO, 0.55), (b) =>
          polvo(b, golpe, suelo, 0.85, 34, NIEVE, { n: 9, r: 5 }),
        ),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(CEDE),
        (() => {
          const b = caido(k);
          polvo(b, X0, suelo, 0.3, 64, NIEVE, { n: 12, r: 6 });
          return b;
        })(),
        (() => {
          const b = caido(k);
          polvo(b, X0, suelo, 0.7, 72, NIEVE, { n: 12, r: 6 });
          return b;
        })(),
        caido(k),
      ],
    },
    aEscala(K, { foot: X0, chest: 30, span: 40 }),
  );
});
