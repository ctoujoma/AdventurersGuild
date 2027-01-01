/**
 * El Guiverno (sierra): el primo flaco del dragón, con dos patas, las alas por brazos y un dardo en la
 * cola. Abre las alas de golpe y encoge el cuello (el aviso) y muerde a lo largo. Al morir se le
 * doblan las patas y las alas le caen encima.
 */
import type { PixelBuffer } from '../pixel';
import { arte, bulto, codo, girado, porColor, tramo, type Pt } from '../pinceles';
import { Talla, entre, escamas, hacia, junta, posa, serpentina } from '../talla';
import { polvo, salta, tajo } from '../efectos';
import { aEscala, PI, aparta, curva, ese, vuelta } from './comun';
import { alaPiel, garras } from './partes';

const W = 156;
const H = 92;
const K = 0.82;
const X0 = 68;
const suelo = H - 2;
const PIEL = [
  ['#0d1a1c', '#173432', '#25564a', '#3d7c5c', '#6aa874', '#a8d49a'],
  ['#220a12', '#48141c', '#782424', '#aa4030', '#d66c44', '#f4a878'],
  ['#121a34', '#20325c', '#345488', '#5480b0', '#84b0d0', '#c0e0ec'],
] as const;
const MEMB = [
  ['#2a1a10', '#58361c', '#8c5c2a', '#c08a42', '#e6ba6c'],
  ['#180c1c', '#361a38', '#5e2c50', '#8a466a', '#b86a86'],
  ['#141024', '#2c2448', '#4c406e', '#756896', '#a498bc'],
] as const;
const C = {
  panza: ['#4a3626', '#86663e', '#c09c62', '#e8cf96', '#fdf2c8'],
  cuerno: ['#2a2226', '#5c4e4a', '#98866c', '#d0c094', '#f6ecc4'],
  boca: ['#2a0812', '#5e1420', '#a03038'],
} as const;
const LUZ = ['#8a7c68', '#d0c8b0', '#f8f4e4', '#ffffff'];
const POLVO = ['#54504c', '#847e74', '#b4ac9c', '#dcd6c6'];

interface Pose {
  t: number;
  dx: number;
  baja: number;
  torso: number;
  /** El cuello: los dos tirones de la curva y la cabeza, desde el pecho; y lo que gira esta. */
  cu: readonly [Pt, Pt, Pt];
  gira: number;
  boca: number;
  ojo: number;
  /** Las alas: 0 plegadas, 1 abiertas del todo. */
  ala: number;
  cola: Pt;
  pc: number;
  pl: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  baja: 0,
  torso: 0,
  cu: [
    [12, 0],
    [3, -16],
    [17, -17],
  ],
  gira: 0.12,
  boca: 0.1,
  ojo: 1,
  ala: 0.25,
  cola: [-40, -13],
  pc: -4,
  pl: 8,
};

function bicho(p: Pose, k: number): Talla {
  const s = new Talla(W, H, K);
  const r = PIEL[k]!;
  const X = X0 + p.dx;
  const P: Pt = [X, suelo - 25 + p.baja];
  const g = girado(P, p.torso);
  const esc = escamas(3.4, 0.11, P);

  const ala = (cerca: boolean) => {
    const a = p.ala;
    const [ox, oy] = cerca ? [0, 0] : [7, -2];
    const h = g(5 + ox * 0.6, -9 + oy * 0.6);
    const en = (x0: number, y0: number, x1: number, y1: number): Pt => [
      h[0] + ox * 0.5 + x0 + (x1 - x0) * a,
      h[1] + y0 + (y1 - y0) * a + Math.sin(p.t) * (1.2 + a),
    ];
    alaPiel(
      s,
      h,
      en(-13, -3, -10, -18),
      en(-10, -8, -2, -40),
      [en(-31, -7, -34, -46), en(-35, 2, -45, -27), en(-28, 8, -40, -8)],
      g(-9 + ox * 0.5, -1),
      r,
      MEMB[k]!,
      cerca ? 0.04 : -0.18,
      4.4,
    );
  };
  const pata = (cerca: boolean) => {
    const a = g(cerca ? -3 : 3, 3);
    const z: Pt = [X + (cerca ? p.pc : p.pl), suelo - 1.6];
    const t: Pt = [z[0] - 5.4, z[1] - 7.4];
    const c = codo(a, t, 11, 9, -1);
    const luz = cerca ? 0 : -0.18;
    s.trazo([t, [z[0] - 1, z[1] - 1]], [3.8, 3.6], r, { luz: luz - 0.04 });
    s.masa([bulto(a[0], a[1], 7.4, 7), ...tramo(a, c, 7, 4.4), ...tramo(c, t, 4, 2.4)], r, {
      luz,
      tex: esc,
      une: junta([a[0], a[1] - 3], 7),
    });
    garras(s, [z[0] - 1, z[1] - 1], 0.02, 6.4, C.cuerno, {
      n: 3,
      abre: 0.3,
      g: 2.8,
      luz: luz - 0.06,
      gancho: 0.35,
    });
    garras(s, [z[0] - 2, z[1] - 1.4], PI - 0.3, 4, C.cuerno, {
      n: 1,
      g: 2.2,
      luz: luz - 0.1,
      gancho: -0.4,
    });
  };

  ala(false);
  // La cola, acabada en dardo.
  const c0 = g(-9, 1);
  const c1: Pt = [c0[0] + p.cola[0], c0[1] + p.cola[1] + Math.sin(p.t - 1) * 2];
  const cola = ese(c0, [c0[0] - 15, c0[1] + 9], [c1[0] - 4, c0[1] + 16], c1, 18);
  s.trazo(cola, (u) => 11 * (1 - u) ** 0.9 + 1.8, r, { luz: -0.05, tex: esc });
  const [q0, q1] = [cola[15]!, cola[18]!];
  const a = Math.atan2(q1[1] - q0[1], q1[0] - q0[0]);
  const gq = girado(q1, a);
  s.tela(
    [gq(-2, 0), gq(-3.4, -4.6), gq(10, 0), gq(-3.4, 4.6)],
    MEMB[k]!,
    (x, y) => 0.66 - (y - q1[1]) * 0.06 - (x - q1[0]) * 0.01,
  );
  pata(false);
  // El cuerpo.
  s.masa([bulto(...g(-7, 1), 9, 8), bulto(...g(1, -2), 10, 9), bulto(...g(8, -5), 9, 8.6)], r, {
    tex: esc,
    une: junta(c0, 6),
  });
  s.masa([bulto(...g(10, 0), 6, 5.6), bulto(...g(3, 4.4), 7, 3.6)], C.panza, {
    luz: -0.04,
    sombra: 0.3,
    tex: (x) => (Math.floor(x - P[0] + 60) % 3 === 0 ? -0.16 : 0),
  });

  // El cuello y la cabeza.
  const o = g(9, -6);
  const suma = (q: Pt): Pt => [o[0] + q[0], o[1] + q[1]];
  const F = suma(p.cu[2]);
  const gh = girado(F, p.gira);
  const pts = ese(o, suma(p.cu[0]), suma(p.cu[1]), gh(-3, 1), 16);
  s.masa(
    serpentina(pts, (u) => 7.4 - u * 3.4),
    r,
    { tex: esc, une: junta(o, 8) },
  );
  s.trazo(
    aparta(pts.slice(2), (u) => 3.6 - u * 2),
    (u) => 4.6 - u * 2.2,
    C.panza,
    {
      luz: -0.06,
      sombra: 0.2,
      tex: (x, y) => (Math.floor(x + y * 1.3 + 80) % 3 === 0 ? -0.18 : 0),
    },
  );
  // La cresta de púas, del cuello al lomo.
  for (let i = 3; i < 16; i += 3) {
    const [x, y] = aparta(pts, (u) => -6.4 + u * 3)[i]!;
    const [xa, ya] = pts[i - 1]!;
    const [xb, yb] = pts[i + 1]!;
    const q = Math.atan2(yb - ya, xb - xa) - 2.2;
    s.trazo(
      [
        [x, y],
        [x + Math.cos(q) * 5, y + Math.sin(q) * 5],
      ],
      [3, 0.6],
      MEMB[k]!,
      { luz: 0.06, sombra: 0.5 },
    );
  }
  const ab = p.boca;
  for (const [x, y, l, luz] of [
    [-2, -3, 11, -0.14],
    [-4, -2, 12, 0.04],
  ] as const)
    s.trazo(
      curva(gh(x, y), gh(x - l * 0.6, y - 2), gh(x - l, y - 6), 6),
      (u) => 3.4 * (1 - u) ** 0.6 + 0.7,
      C.cuerno,
      { luz },
    );
  const gj = girado(gh(1, 3), p.gira + ab * 0.62);
  if (ab > 0.2) s.tela([gh(0, 2), gh(11, 3), gj(10, 1.6), gj(1, 1)], C.boca, 0.3, { sombra: 0 });
  s.masa([...tramo(gj(1, 1), gj(9.6, 1.4), 2.6, 1.6)], r, { luz: -0.1 });
  if (ab > 0.2) for (const x of [4, 6.6, 9]) s.punto(...gj(x, -0.4), C.cuerno[4]);
  s.masa(
    [
      bulto(...gh(-1, -0.4), 5.6, 4.8),
      bulto(...gh(5, 0.6), 5, 3.4),
      bulto(...gh(9.4, 1.2), 3.2, 2.6),
    ],
    r,
    {
      luz: 0.06,
      tex: escamas(2.6, 0.08, F),
      une: junta(gh(-5, 1), 4),
    },
  );
  s.trazo([gh(-1, -4), gh(5, -2.4)], [2.4, 1.4], r, { luz: 0.16, sombra: 0.8 });
  for (const x of [5, 7.4, 9.8]) s.punto(...gh(x, 3.6), C.cuerno[4]);
  s.punto(...gh(11.4, 0.2), r[0]);
  if (p.ojo > 0.5)
    s.punto(...gh(3, -1), '#ffe060')
      .punto(...gh(4, -0.8), '#ff9a20')
      .punto(...gh(2, -1), r[0]);
  else s.punto(...gh(3, -0.8), r[0]).punto(...gh(4, -0.8), r[0]);
  pata(true);
  ala(true);
  return s;
}

/** Tendido, con un ala por encima. */
function caido(k: number, u: number): PixelBuffer {
  const s = new Talla(W, H, K);
  const r = PIEL[k]!;
  const y = suelo;
  const X = X0;
  const esc = escamas(3.4, 0.11, [X, y]);
  s.trazo(
    ese([X - 8, y - 6], [X - 24, y - 2], [X - 36, y - 1], [X - 50, y - 4], 16),
    (v) => 10 * (1 - v) ** 0.9 + 1.8,
    r,
    { luz: -0.05, tex: esc },
  );
  s.tela(
    [
      [X - 48, y - 3],
      [X - 46, y - 8],
      [X - 59, y - 5],
      [X - 47, y],
    ],
    MEMB[k]!,
    0.6,
  );
  s.masa([bulto(X - 6, y - 7, 11, 7), bulto(X + 5, y - 8, 11, 8)], r, { tex: esc });
  s.masa([...tramo([X - 8, y - 5], [X + 2, y - 2.6], 5, 3)], r, { luz: 0.02, tex: esc });
  garras(s, [X + 4, y - 2], 0.1, 6, C.cuerno, { n: 3, abre: 0.3, g: 2.6, gancho: 0.1 });
  const pts = ese(
    [X + 13, y - 8],
    [X + 24, y - 12 - u * 12],
    [X + 30, y - 3 - u * 14],
    [X + 42, y - 4 - u * 8],
    14,
  );
  s.masa(
    serpentina(pts, (v) => 7 - v * 3),
    r,
    { tex: esc, une: junta([X + 13, y - 8], 7) },
  );
  const gh = girado([X + 46, y - 4.6 - u * 9], 0.06 + u * 0.3);
  s.trazo(
    curva(gh(-4, -2), gh(-10, -4), gh(-15, -7), 6),
    (v) => 3.4 * (1 - v) ** 0.6 + 0.7,
    C.cuerno,
  );
  s.masa([...tramo(gh(1, 3.4), gh(9, 3.4), 2, 1.4)], r, { luz: -0.12 });
  s.masa(
    [bulto(...gh(-1, 0), 5.4, 4.4), bulto(...gh(5, 1), 5, 3), bulto(...gh(9, 1.6), 3, 2.2)],
    r,
    { luz: 0.05 },
  );
  s.punto(...gh(3, -0.6), r[0]).punto(...gh(4, -0.6), r[0]);
  alaPiel(
    s,
    [X + 6, y - 13],
    [X - 6, y - 19 - u * 12],
    [X + 8, y - 22 - u * 16],
    [
      [X - 22, y - 16 - u * 18],
      [X - 30, y - 6 - u * 12],
      [X - 20, y - 1],
    ],
    [X - 3, y - 3],
    r,
    MEMB[k]!,
    0.02,
    4.2,
  );
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

export const guivernoArt = porColor(3, (k) => {
  const { m, d, con } = posa<Pose>((p) => bicho(p, k), QUIETO);
  const ABRE = m({
    dx: -6,
    baja: -2,
    torso: -0.24,
    cu: [
      [9, -8],
      [-6, -22],
      [7, -25],
    ],
    gira: -0.1,
    boca: 0.9,
    ala: 1,
    cola: [-38, -20],
  });
  const MUERDE = m({
    dx: 11,
    baja: 4,
    torso: 0.2,
    cu: [
      [10, -9],
      [20, -6],
      [34, -2],
    ],
    gira: 0.16,
    boca: 0.1,
    ala: 0.75,
    cola: [-42, -20],
    pc: -11,
    pl: 9,
  });
  const ABIERTA = m({
    dx: 7,
    baja: 2,
    torso: 0.1,
    cu: [
      [9, -14],
      [18, -18],
      [28, -12],
    ],
    gira: 0.2,
    boca: 1,
    ala: 0.9,
    cola: [-42, -20],
    pc: -9,
    pl: 9,
  });
  const DUELE = m({
    dx: -6,
    baja: 2,
    torso: -0.16,
    cu: [
      [9, 2],
      [-3, -16],
      [3, -24],
    ],
    gira: -0.5,
    boca: 1,
    ojo: 0,
    ala: 0.55,
    cola: [-36, -2],
  });
  const CEDE = m({
    dx: -2,
    baja: 12,
    torso: 0.1,
    cu: [
      [10, -8],
      [14, -14],
      [24, -4],
    ],
    gira: 0.5,
    boca: 0.4,
    ojo: 0,
    ala: 0.5,
    cola: [-42, 2],
    pc: -7,
    pl: 10,
  });
  return arte(
    'bestia',
    `guiverno${k}`,
    {
      idle: vuelta(10, (t) =>
        d(
          m({
            t,
            baja: 0.5 + Math.sin(t) * 0.8,
            cu: [
              [12, 0],
              [3, -16],
              [17 + Math.sin(t - 0.7), -17 + Math.cos(t - 0.7)],
            ],
            ala: 0.25 + Math.sin(t) * 0.05,
          }),
        ),
      ),
      windup: hacia(QUIETO, ABRE, 4).map(d),
      strike: [
        d(ABIERTA),
        con(MUERDE, (b) => {
          tajo(b, [X0 + 46, suelo - 32], 22, 6, -1, 0.9, LUZ);
          polvo(b, X0 + 4, suelo, 0.35, 30, POLVO, { n: 7, dir: -1 });
        }),
        con(m({ t: 1, ala: 0.6 }, MUERDE), (b) => {
          salta(b, [X0 + 66, suelo - 30], 0.5, LUZ, { lejos: 12, alto: 8, n: 8 });
          polvo(b, X0 + 4, suelo, 0.7, 34, POLVO, { n: 7, dir: -1 });
        }),
        d(entre(MUERDE, QUIETO, 0.55)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(CEDE),
        caido(k, 0.8),
        (() => {
          const b = caido(k, 0.3);
          polvo(b, X0, suelo, 0.45, 60, POLVO, { n: 10 });
          return b;
        })(),
        caido(k, 0),
      ],
    },
    aEscala(K, { foot: X0, chest: 30, span: 52 }),
  );
});
