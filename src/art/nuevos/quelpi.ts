/**
 * El Quelpi (marismas): un caballo negro que sale del agua, con las crines de algas y dientes de lobo.
 * Se pone de manos chorreando (el aviso) y cae con los dos cascos: levanta una ola. Al morir se dobla
 * y se deshace en agua; quedan las algas y el cráneo.
 */
import type { PixelBuffer } from '../pixel';
import { arte, bulto, codo, girado, porColor, tramo, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, posa, serpentina } from '../talla';
import { ola, onda, polvo, salta } from '../efectos';
import { aEscala, PI, aparta, curva, ese, vuelta } from './comun';

const W = 156;
const H = 84;
const K = 0.8;
const X0 = 62;
const suelo = H - 2;
const PIEL = [
  ['#0a1214', '#142428', '#213c3e', '#365c58', '#5c8a7a', '#9cc4a8'],
  ['#0c1026', '#18224a', '#263c74', '#3c60a0', '#6494c8', '#a8d0ec'],
] as const;
const ALGA = [
  ['#142c14', '#285420', '#48802c', '#84b444', '#c8e07c'],
  ['#0c3440', '#186070', '#2c98a0', '#68d0c4', '#c0f8e4'],
] as const;
const OJO = [
  ['#c8e838', '#f8ffb0'],
  ['#58e8f0', '#e8ffff'],
] as const;
const C = {
  casco: ['#0a0a0e', '#20222a', '#40444c', '#70767a'],
  diente: ['#b8b494', '#f4f0d8'],
  boca: ['#1c0810', '#4c1424', '#88303c'],
  hueso: ['#5a5648', '#9c987c', '#d4d0ac', '#f8f4d8'],
} as const;
const AGUA = ['#1c5060', '#3c8c98', '#88ccc8', '#e0fff4', '#ffffff'];

interface Pose {
  t: number;
  dx: number;
  alto: number;
  torso: number;
  cab: readonly [number, number, number];
  boca: number;
  ojo: number;
  /** Los cascos, desde los pies: detrás lejos, detrás cerca, delante lejos, delante cerca. */
  patas: readonly [Pt, Pt, Pt, Pt];
  crin: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  alto: 0,
  torso: 0,
  cab: [0, 0, 0],
  boca: 0.1,
  ojo: 1,
  patas: [
    [-12, 0],
    [-18, 0],
    [16, 0],
    [10, 0],
  ],
  crin: 0,
};

function bicho(p: Pose, k: number): Talla {
  const s = new Talla(W, H, K);
  const r = PIEL[k]!;
  const al = ALGA[k]!;
  const X = X0 + p.dx;
  const P: Pt = [X, suelo - 32.4 - p.alto];
  const g = girado(P, p.torso);

  /** Una mata de algas: cuelga de `o`, hacia `a`, de largo `l`. */
  const alga = (o: Pt, a: number, l: number, luz: number, w = 3.4) => {
    const v = Math.sin(p.t + o[0] * 0.3) * 1.6;
    const z: Pt = [
      o[0] + Math.cos(a) * l * 0.66 + v - p.crin * 6,
      o[1] + Math.sin(a) * l * 0.5 + l * 0.5,
    ];
    s.trazo(
      ese(
        o,
        [o[0] + Math.cos(a) * l * 0.5, o[1] + Math.sin(a) * l * 0.5],
        [z[0] - 2 - v, z[1] - l * 0.3],
        z,
        8,
      ),
      (u) => w * (1 - u) ** 0.6 + 0.7,
      al,
      { luz, sombra: 0.6 },
    );
    if (l > 11 && Math.sin(p.t * 2 + o[0]) > 0.2)
      s.punto(z[0], z[1] + 2.4, AGUA[2]!).punto(z[0], z[1] + 3.4, AGUA[1]!);
  };
  const pata = (i: number, luz: number) => {
    const del = i > 1;
    const a = g(del ? 11 - (i - 2) * 2.4 : -12 - i * 2, del ? 3 : 1);
    const [x, y] = p.patas[i]!;
    const z: Pt = [X + x, suelo - 1.6 + y];
    if (del) {
      const c = codo(a, [z[0], z[1] - 4], 13, 11.4, -1);
      const t: Pt = [z[0] - 0.8, z[1] - 4];
      s.masa(
        [
          bulto(a[0], a[1], 5.4, 6.4),
          ...tramo(a, c, 4.6, 2.7),
          ...tramo(c, t, 2.5, 1.9),
          ...tramo(t, z, 2.1, 2.6),
        ],
        r,
        { luz, une: junta([a[0], a[1] - 3], 6) },
      );
    } else {
      const t: Pt = [z[0] - 1.6, z[1] - 4.4];
      const h: Pt = [t[0] - 2.4, t[1] - 9.6];
      const c = codo(a, h, 9, 9, -1);
      s.masa(
        [
          bulto(a[0], a[1], 7, 7.6),
          ...tramo(a, c, 6.6, 4.2),
          ...tramo(c, h, 3.8, 2.5),
          ...tramo(h, t, 2.4, 1.9),
          ...tramo(t, z, 2.1, 2.6),
        ],
        r,
        { luz, une: junta([a[0], a[1] - 3], 7) },
      );
    }
    s.tela(
      [
        [z[0] - 2.6, z[1] - 1.4],
        [z[0] + 1.8, z[1] - 1.8],
        [z[0] + 4, z[1] + 2],
        [z[0] - 3, z[1] + 2],
      ],
      C.casco,
      (X1) => 0.66 - (X1 - z[0]) * 0.06,
      { luz },
    );
    // Aletas en las cuartillas.
    for (const d of [0, 2.4])
      s.trazo(
        [
          [z[0] - 1.6, z[1] - 4 - d],
          [z[0] - 6, z[1] - 3 - d + 2.4],
        ],
        [2, 0.6],
        al,
        { luz, sombra: 0.4 },
      );
  };

  pata(0, -0.2);
  pata(2, -0.2);
  // La cola.
  const c0 = g(-20, -5);
  for (const [a, l, z] of [
    [2.9, 25, -0.1],
    [2.5, 27, 0.06],
    [2.2, 23, -0.04],
    [3.2, 20, 0.02],
  ] as const)
    alga(c0, a, l, z, 4.6);
  s.masa(
    [
      bulto(...g(-13, -1.4), 9.2, 8.8),
      bulto(...g(-3, -0.8), 10.6, 6.8),
      bulto(...g(7, -1), 9.4, 8.8),
      bulto(...g(12, -2), 6.4, 7.4),
    ],
    r,
    { luz: 0.02 },
  );
  // El lomo mojado.
  s.trazo(
    curva(g(-19, -6), g(-6, -9.4), g(5, -8), 8),
    (u) => 2.2 * Math.sin(PI * (0.1 + u * 0.8)),
    r,
    {
      luz: 0.3,
      sombra: 0,
      trama: 0.1,
    },
  );
  pata(1, 0);
  pata(3, 0.02);

  // El cuello y la cabeza.
  const a = p.cab[2] + p.torso * 0.5;
  const gh = girado(g(27 + p.cab[0], -16.6 + p.cab[1]), a);
  const cuello = ese(g(10, -4), g(17, -12), gh(-9, 4), gh(-2, -0.4), 12);
  s.masa(
    serpentina(cuello, (u) => 8.8 - u * 4.2),
    r,
    { luz: 0.02, une: junta(g(10, -3), 9) },
  );
  for (const [x, l] of [
    [1.4, -0.14],
    [-1.6, 0.06],
  ] as const)
    s.tela([gh(x - 2, -3), gh(x - 2.4, -9.6), gh(x + 1.6, -4)], r, 0.56, { luz: l });
  const ab = p.boca;
  const gj = girado(gh(3, 3), a + 0.5 + ab * 0.55);
  if (ab > 0.2) s.tela([gh(3, 2), gh(13.4, 7.6), gj(9.4, 1), gj(0, 1)], C.boca, 0.5, { sombra: 0 });
  s.masa([...tramo(gj(-0.6, 1), gj(9, 1.4), 2.5, 1.7)], r, { luz: -0.1 });
  for (const x of [5, 7.4, 9.4])
    s.trazo([gj(x, 0.6), gj(x + 0.2, -1.8)], [1.4, 0.6], C.diente, { luz: 0.2, sombra: 0 });
  s.masa(
    [
      bulto(...gh(0, 0), 5.6, 5),
      ...tramo(gh(2, 1), gh(11.4, 6), 4.6, 3),
      bulto(...gh(12.4, 6.6), 3.2, 2.8),
    ],
    r,
    { luz: 0.07, une: junta(gh(-3, 1), 5) },
  );
  for (const [x, y] of [
    [7, 7],
    [9.4, 8.2],
    [11.8, 9.2],
  ] as const)
    s.trazo([gh(x, y - 0.6), gh(x - 0.4, y + 1.8)], [1.5, 0.6], C.diente, { luz: 0.2, sombra: 0 });
  s.punto(...gh(14, 5.4), r[0]).punto(...gh(13, 5), r[0]);
  // Las crines: nacen en lo alto del cuello y le caen por delante, cada mechón a su aire.
  const nuca = aparta(cuello, (u) => -(8.8 - u * 4.2) * 0.8);
  for (let i = 0; i < 12; i++) {
    const q = nuca[12 - i]!;
    const l = 9 + ((i * 5) % 4) * 2.4 + Math.sin(i * 0.3) * 4;
    alga(q, 1.5 + ((i * 7) % 5) * 0.14, l, ((i * 3) % 4) * 0.07 - 0.12, 3.2);
  }
  for (const [x, a1, l] of [
    [-3, 2.6, 9],
    [-1, 2, 8],
  ] as const)
    alga(gh(x, -5), a1, l, 0.1, 3);
  if (p.ojo > 0.5) {
    s.masa([bulto(...gh(2.4, -0.8), 2.3, 1.9)], [r[0]], { sombra: 0 });
    s.punto(...gh(2, -0.9), OJO[k]![0])
      .punto(...gh(3, -0.7), OJO[k]![1])
      .punto(...gh(4, -0.3), OJO[k]![0]);
  } else s.trazo([gh(0.6, -0.8), gh(4, 0)], [1.1, 1], [r[0]], { sombra: 0 });
  return s;
}

/** Lo que queda: un charco, las algas y el cráneo. */
function restos(k: number, t: number, u: number): PixelBuffer {
  const s = new Talla(W, H, K);
  const y = suelo;
  const X = X0;
  s.masa([bulto(X - 2, y - 1, 24 + u * 8, 2.4), bulto(X + 14, y - 0.8, 14, 2)], PIEL[k]!, {
    luz: 0.14,
    tex: (x) => (Math.sin(x * 0.45 + t) > 0.72 ? 0.3 : 0),
  });
  if (u < 0.9)
    s.masa(
      [bulto(X - 6, y - 4, 15, 9 * (1 - u) + 1), bulto(X + 6, y - 4, 12, 7 * (1 - u) + 1)],
      PIEL[k]!,
      {
        luz: 0.04,
        une: junta([X, y - 2], 16),
      },
    );
  for (let i = 0; i < 9; i++) {
    const x = X - 19 + i * 4.4;
    s.trazo(
      ese(
        [x, y - 2],
        [x + 4, y - 7 + (i % 3) * 2],
        [x + 7, y + 1],
        [x + 12 - (i % 4) * 4, y - 1.4],
        7,
      ),
      [3.2, 0.8],
      ALGA[k]!,
      { luz: (i % 2) * 0.14 - 0.06, sombra: 0.6 },
    );
  }
  const gh = girado([X + 21, y - 5.6], 0.24);
  s.masa(
    [...tramo(gh(0, 0.6), gh(11, 2.6), 4, 2.4), bulto(...gh(-1, -0.4), 4.8, 4.4)],
    C.hueso,
    {},
  );
  s.masa([bulto(...gh(1.4, -0.4), 1.9, 1.7)], [C.casco[0], C.casco[1]], { sombra: 0 });
  s.masa([bulto(...gh(10.6, 2), 1.2, 1)], [C.casco[0]], { sombra: 0 });
  for (const x of [5, 7.4, 9.8]) s.punto(...gh(x, 5), C.diente[1]).punto(...gh(x, 6), C.diente[0]);
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

export const quelpiArt = porColor(2, (k) => {
  const { m, d, con } = posa<Pose>((p) => bicho(p, k), QUIETO);
  const MANOS = m({
    dx: -9,
    alto: 8,
    torso: -0.68,
    cab: [-7, 3, 0.1],
    boca: 1,
    patas: [
      [-14, 0],
      [-21, 0],
      [19, -38],
      [14, -31],
    ],
    crin: -0.8,
  });
  const CAE = m({
    dx: 8,
    alto: -4,
    torso: 0.2,
    cab: [-1, 4, 0.1],
    boca: 0.8,
    patas: [
      [-20, 0],
      [-26, 0],
      [21, 0],
      [15, 0],
    ],
    crin: 1.4,
  });
  const DUELE = m({
    dx: -6,
    alto: 1,
    torso: -0.16,
    cab: [-6, -2, -0.5],
    boca: 1,
    ojo: 0,
    patas: [
      [-10, 0],
      [-17, 0],
      [19, -5],
      [9, 0],
    ],
    crin: 0.8,
  });
  const agua = (b: PixelBuffer, u: number, t: number) => {
    onda(b, X0 + 28, suelo, u, 40, AGUA, [-1, 1], 9);
    ola(b, X0 + 42 + u * 22, suelo, 24 * (1 - u * 0.5), 24, t, AGUA, u);
    salta(b, [X0 + 34, suelo - 4], u, AGUA, { lejos: 30, alto: 30, n: 18, tam: 2 });
  };
  return arte(
    'bestia',
    `quelpi${k}`,
    {
      idle: vuelta(10, (t) =>
        d(
          m({
            t,
            alto: Math.sin(t) * 0.5,
            cab: [0, Math.sin(t - 0.6) * 1.2, Math.sin(t) * 0.05],
          }),
        ),
      ),
      windup: hacia(QUIETO, MANOS, 4).map((p, i) =>
        con({ ...p, t: i }, (b) => {
          if (i > 1)
            salta(b, [X0 + 14, suelo - 46], 0.2 + i * 0.16, AGUA, {
              lejos: 16,
              alto: 8,
              n: 10,
              cae: 34,
            });
        }),
      ),
      strike: [
        d(entre(MANOS, CAE, 0.55)),
        con(CAE, (b) => agua(b, 0.2, 1)),
        con(m({ t: 1, dx: 7 }, CAE), (b) => agua(b, 0.55, 2)),
        con(entre(CAE, QUIETO, 0.6), (b) => agua(b, 0.85, 3)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(
          m(
            {
              dx: -2,
              alto: -12,
              torso: 0.24,
              cab: [0, 5, 0.3],
              patas: [
                [-4, 0],
                [-11, 0],
                [4, 0],
                [0, 0],
              ],
            },
            DUELE,
          ),
        ),
        ...[0, 0.5].map((u, i) => {
          const b = restos(k, i, u);
          salta(b, [X0, suelo - 6], 0.3 + u * 0.7, AGUA, { lejos: 40, alto: 26, n: 18, tam: 2 });
          polvo(b, X0, suelo, 0.3 + u, 44, AGUA, { n: 6, r: 4 });
          return b;
        }),
        restos(k, 2, 1),
      ],
    },
    aEscala(K, { foot: X0, chest: 32, span: 46 }),
  );
});
