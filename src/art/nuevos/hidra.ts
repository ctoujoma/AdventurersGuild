/**
 * La Hidra, guardiana de las marismas: un corpachón de escamas con tres cuellos que no se están
 * quietos y una cresta de espinas encendidas. Tres ataques: el mordisco (la cabeza de delante se
 * encoge y sale disparada), las tres bocas (se echan atrás a la vez y muerden una detrás de otra) y
 * la bilis (se hinchan los buches y escupen las tres). Al morir se van cayendo una a una.
 */
import type { PixelBuffer } from '../pixel';
import {
  arte,
  azar,
  bulto,
  codo,
  girado,
  mezcla,
  porColor,
  tramo,
  type Pt,
  type Rampa,
} from '../pinceles';
import { Talla, entre, escamas, hacia, junta, serpentina } from '../talla';
import { chorro, polvo, salta, tajo } from '../efectos';
import { aparta, curva, ese, vuelta } from './comun';

const W = 178;
const H = 102;
const X0 = 58;
const suelo = H - 2;
const C = {
  piel: ['#0d1d22', '#153236', '#1e4c48', '#2d6c59', '#4b9069', '#7fb578', '#bdd88f'],
  panza: ['#3d3020', '#6e5631', '#a68850', '#d3ba7c', '#f2e6b4'],
  espina: ['#47121f', '#85282b', '#c64c2c', '#ee8638', '#ffc768'],
  hueso: ['#5a4a34', '#a08a60', '#e0d0a0', '#fff8dc'],
  boca: ['#2a0a14', '#5c1626', '#962c38', '#cc5650'],
} as const;
const BILIS = ['#24521c', '#4f9a28', '#9cdc38', '#e8ff8c'];
const LUZ = ['#4b9069', '#a8d890', '#eaffd0', '#ffffff'];
const AGUA = ['#1e4c48', '#4b9069', '#9ad0b0', '#dff4e0'];

/** Una cabeza: dónde está (respecto al pecho), hacia dónde mira y cuánto abre la boca. */
type Cab = readonly [number, number, number, number];
interface Pose {
  t: number;
  dx: number;
  baja: number;
  /** De lejos a cerca. */
  c: readonly [Cab, Cab, Cab];
  /** Los buches, hinchados (0–1). */
  buche: number;
  /** Los ojos de cada una (1, abiertos). */
  ojo: readonly [number, number, number];
  cola: number;
  garra: number;
}
const QUIETA: Pose = {
  t: 0,
  dx: 0,
  baja: 0,
  c: [
    [-4, -46, 0.1, 0.1],
    [19, -37, 0, 0.35],
    [35, -14, 0.12, 0.15],
  ],
  buche: 0,
  ojo: [1, 1, 1],
  cola: 0,
  garra: 0,
};

/** La cabeza, con su quijada, sus cuernos hacia atrás y sus colmillos. */
function cabeza(s: Talla, o: Pt, a: number, boca: number, luz: number, ojo: number): void {
  const g = girado(o, a);
  const j = girado(g(-1, 2), a + boca * 0.62);
  const tex = escamas(3, 0.07, o);
  // La quijada y lo de dentro.
  s.masa([...tramo(j(0, 1.4), j(8, 1.6), 3, 1.9)], C.piel, { luz: luz - 0.12, tex });
  if (boca > 0.12) {
    s.forma(
      [o[0] - 16, o[1] - 16, o[0] + 16, o[1] + 16],
      C.boca,
      (x, y) => {
        const q = g(-0.5, 1.6);
        const b = Math.atan2(y - q[1], x - q[0]) - a;
        const d = Math.hypot(x - q[0], y - q[1]);
        return d < 9 && d > 0.5 && b > -0.06 && b < boca * 0.62 + 0.02 ? 0.1 + d * 0.06 : undefined;
      },
      { sombra: 0 },
    );
    for (const x of [4.6, 7]) s.punto(...j(x, -0.5), C.hueso[3]);
  }
  // Los cuernos y la cresta, hacia atrás.
  for (const [x, y, l, d] of [
    [-3, -3, 9, -0.5],
    [-5, -0.5, 7, 0.1],
  ] as const) {
    const z = girado(g(x, y), a + Math.PI + d);
    s.trazo([z(0, 0), z(l * 0.6, 1), z(l, 2.4)], [2.8, 0.6], C.espina, {
      luz: luz + 0.1,
      sombra: 0.5,
    });
  }
  // La frente, el hocico y el arco de la ceja.
  s.masa(
    [
      bulto(...g(-1, -0.6), 5.4, 4.5, a),
      bulto(...g(4, -0.4), 4.6, 3.2, a),
      bulto(...g(8, 0), 3, 2.3, a),
    ],
    C.piel,
    {
      luz: luz + 0.05,
      tex,
      une: junta(g(-5, 1), 4),
    },
  );
  s.trazo([g(-1, -4), g(3, -3.2), g(5, -1.8)], [2, 1], C.piel, { luz: luz + 0.2, sombra: 0.6 });
  s.punto(...g(9.6, -0.9), C.piel[0]);
  for (const x of [3.6, 5.6, 8]) s.punto(...g(x, 2.4), C.hueso[3]);
  if (boca > 0.12) for (const x of [3.6, 8]) s.punto(...g(x, 3.4), C.hueso[2]);
  if (ojo > 0.5) {
    s.punto(...g(2, -1.4), '#ffd23c');
    s.punto(...g(3, -1.2), '#fff3a0');
    s.punto(...g(1, -1.4), C.piel[0]);
  } else for (const x of [1, 2, 3]) s.punto(...g(x, -1.2), C.piel[0]);
}

function hidra(p: Pose): Talla {
  const s = new Talla(W, H);
  const X = X0 + p.dx;
  const B: Pt = [X, suelo - 17 + p.baja];
  const pecho: Pt = [X + 12, suelo - 30 + p.baja];
  const tex = escamas(4, 0.1, B);
  const ola = Math.sin(p.t);

  // ---- La cola, que da la vuelta por detrás, con sus púas.
  const cola = ese(
    [B[0] - 14, B[1] + 5],
    [B[0] - 34, B[1] + 16],
    [B[0] - 46 - p.cola * 6, B[1] - 2 + ola * 2],
    [B[0] - 31 - p.cola * 14, B[1] - 20 + ola * 3 - p.cola * 8],
    16,
  );
  for (const i of [5, 8, 11, 13]) {
    const [a, z] = [cola[i]!, aparta(cola, 8 - i * 0.3)[i]!];
    s.trazo([a, [(a[0] + z[0]) / 2 - 1, (a[1] + z[1]) / 2], z], [4, 0.6], C.espina, { luz: -0.06 });
  }
  s.masa(
    serpentina(cola, (u) => mezcla(8.5, 1.6, u ** 0.8)),
    C.piel,
    { luz: -0.06, tex },
  );

  const pata = (h: Pt, fx: number, alza: number, luz: number, gordo = 1) => {
    const F: Pt = [X + fx, suelo - 2 - alza];
    const c = codo(h, F, 9, 9, 1);
    s.masa(
      [
        bulto(h[0], h[1], 7.4 * gordo, 7 * gordo),
        ...tramo(h, c, 6.6 * gordo, 5),
        ...tramo(c, F, 4.8, 3.9),
        bulto(F[0] + 2.4, F[1] + 0.2, 4.6, 2.2),
      ],
      C.piel,
      {
        luz,
        tex,
        une: junta([h[0], h[1] - 2], 9),
      },
    );
    for (const d of [0, 2.8, 5.4])
      s.trazo(
        [
          [F[0] + d + 0.6, F[1] + 0.4],
          [F[0] + d + 2.8, F[1] + 2],
        ],
        [2, 1],
        C.hueso,
        { luz: luz + 0.1, sombra: 0.6 },
      );
  };
  pata([B[0] + 15, B[1] + 2], 26, 0, -0.2, 0.9);
  pata([B[0] - 4, B[1] + 4], 2, 0, -0.22);

  // ---- Los cuellos: el de lejos va detrás del cuerpo.
  const cuello = (n: 0 | 1 | 2) => {
    const [hx, hy, a, boca] = p.c[n];
    const late = Math.sin(p.t + n * 2.1);
    const z: Pt = [
      pecho[0] + hx + Math.sin(p.t * 1 + n * 1.7) * 1.1,
      Math.min(suelo - 4.5, pecho[1] + hy + late * 1.3),
    ];
    const base: Pt = [pecho[0] + [-9, -1, 5][n]!, pecho[1] + [-1, -2, 4][n]!];
    const nuca: Pt = [z[0] - Math.cos(a) * 5, z[1] - Math.sin(a) * 5 + 0.5];
    const l = Math.hypot(nuca[0] - base[0], nuca[1] - base[1]);
    // Cuanto más cerca tiene la cabeza, más se dobla en ese.
    const dobla = Math.max(4, 30 - l * 0.45);
    const eje = ese(
      base,
      [base[0] + [-3, 3, 9][n]! - dobla * 0.25, base[1] - 10 - dobla * 0.5],
      [nuca[0] - Math.cos(a) * (8 + dobla * 0.55), nuca[1] - Math.sin(a) * 8 - dobla * 0.1],
      nuca,
    );
    const luz = [-0.17, -0.05, 0.04][n]!;
    const ancho = (u: number) =>
      mezcla(7.2, 4.2, u) + p.buche * 3 * Math.exp(-(((u - 0.72) / 0.16) ** 2));
    // Las espinas de la cresta.
    const lomo = aparta(eje, (u) => -ancho(u) - 3.4 + u);
    for (const i of [2, 4, 6, 8, 10, 12]) {
      const u = i / 14;
      const [q, r] = [aparta(eje, -ancho(u) * 0.5)[i]!, lomo[i]!];
      s.trazo([q, [r[0] - 0.8, r[1] + 0.8]], [3.6, 0.7], C.espina, {
        luz: luz + 0.06,
        sombra: 0.5,
      });
    }
    s.masa(serpentina(eje, ancho), C.piel, {
      luz,
      tex: escamas(3.4, 0.09, z),
      une: n ? junta(base, 9) : [],
    });
    // La panza del cuello, a franjas.
    const pz = aparta(eje, (u) => ancho(u) * 0.52);
    s.trazo(
      pz.slice(n === 2 ? 2 : 3),
      (u) => mezcla(6, 3.6, u) + p.buche * 2.4 * Math.exp(-(((u - 0.66) / 0.2) ** 2)),
      C.panza,
      {
        luz: luz + 0.04,
        sombra: 0.35,
        tex: (x, y) =>
          Math.floor(Math.hypot(x - base[0], y - base[1]) / 1.5) % 3 === 0 ? -0.2 : 0.03,
      },
    );
    cabeza(s, z, a, boca, luz, p.ojo[n]);
  };
  cuello(0);

  // ---- El cuerpo: lomo, grupa y pecho.
  for (const [x, y, l] of [
    [-16, -9, 6],
    [-10, -13, 8],
    [-3, -15, 8],
  ] as const)
    s.trazo(
      [
        [B[0] + x, B[1] + y + 3],
        [B[0] + x - 2, B[1] + y - 2],
        [B[0] + x - 4, B[1] + y - l],
      ],
      [5, 0.7],
      C.espina,
      { luz: -0.02 },
    );
  s.masa(
    [
      bulto(B[0] - 8, B[1] + 1, 17, 13.5),
      bulto(B[0] + 4, B[1] - 2, 16, 14),
      bulto(B[0] + 11, B[1] - 7, 11, 12),
    ],
    C.piel,
    {
      tex: (x, y) =>
        tex(x, y) +
        (azar(Math.floor(x / 3) * 7 + Math.floor(y / 3) * 31) > 0.9 && y < B[1] ? 0.14 : 0),
    },
  );
  s.forma(
    [B[0] + 2, B[1] - 12, B[0] + 26, suelo],
    C.panza,
    (x, y) => {
      const [u, v] = [(x - B[0] - 16) / 7.5, (y - B[1] - 1) / 12];
      const d = u * u + v * v;
      return d < 1
        ? 0.66 - u * 0.24 - v * 0.2 - (Math.floor(y - B[1] + 60) % 4 === 0 ? 0.2 : 0)
        : undefined;
    },
    { sombra: 0.4 },
  );
  cuello(1);
  pata([B[0] - 11, B[1] + 3], -13, 0, 0.02, 1.15);
  pata([B[0] + 12, B[1] + 1], 14, p.garra, 0.05);
  cuello(2);
  return s;
}

const m = (p: Partial<Pose>, a: Pose = QUIETA): Pose => ({ ...a, ...p });
const d = (p: Pose): PixelBuffer => hidra(p).revela();
const con = (p: Pose, f: (b: PixelBuffer) => void): PixelBuffer => {
  const b = d(p);
  f(b);
  return b;
};
/** La boca de una cabeza, en el lienzo (para lo que escupe). */
const boca = (p: Pose, n: 0 | 1 | 2): Pt => [
  X0 + p.dx + 12 + p.c[n][0] + Math.cos(p.c[n][2]) * 8,
  suelo - 30 + p.baja + p.c[n][1] + Math.sin(p.c[n][2]) * 8 + 2,
];

// ---- Poses clave.
const ENCOGE = m({
  dx: -3,
  c: [
    [-8, -44, 0, 0.3],
    [14, -38, 0.05, 0.5],
    [13, -26, 0.2, 0.9],
  ],
  cola: 0.4,
  garra: 0,
});
const MUERDE = m({
  dx: 4,
  baja: 1,
  c: [
    [-3, -42, 0.15, 0.5],
    [22, -34, 0.2, 0.7],
    [70, -8, 0.14, 1],
  ],
  cola: 0.8,
});
const CIERRA = m({
  dx: 5,
  baja: 2,
  c: [
    [-3, -42, 0.15, 0.5],
    [22, -34, 0.2, 0.7],
    [73, -5, 0.2, 0.05],
  ],
  cola: 0.8,
});
const TRES = m({
  dx: -5,
  baja: -1,
  c: [
    [-20, -43, -0.25, 1],
    [-2, -41, -0.15, 1],
    [14, -27, 0, 1],
  ],
  cola: 1,
  garra: 6,
});
const UNA = m({
  dx: 3,
  baja: 1,
  c: [
    [-16, -43, 0, 1],
    [14, -40, 0.1, 1],
    [62, -2, 0.3, 0.1],
  ],
});
const DOS = m({
  dx: 6,
  baja: 2,
  c: [
    [2, -45, 0.2, 1],
    [61, -21, 0.25, 0.1],
    [56, 4, 0.1, 0.7],
  ],
});
const TERCERA = m({
  dx: 8,
  baja: 3,
  c: [
    [50, -37, 0.35, 0.1],
    [57, -16, 0.1, 0.8],
    [48, 6, 0, 0.5],
  ],
});
const HINCHA = m({
  dx: -3,
  c: [
    [-10, -47, -0.5, 0.1],
    [12, -42, -0.45, 0.1],
    [25, -24, -0.4, 0.1],
  ],
  buche: 1,
  cola: 0.6,
});
const ESCUPE = m({
  dx: 2,
  baja: 1,
  c: [
    [4, -42, 0.5, 1],
    [26, -32, 0.42, 1],
    [40, -14, 0.24, 1],
  ],
  buche: 0.3,
  cola: 0.4,
});
const DUELE = m({
  dx: -6,
  baja: 1,
  c: [
    [-22, -42, -0.7, 1],
    [4, -42, -0.6, 1],
    [22, -22, -0.5, 1],
  ],
  cola: 1,
});
const CAE1 = m({
  dx: -4,
  baja: 3,
  c: [
    [-16, -40, -0.3, 0.8],
    [14, -36, 0, 0.8],
    [39, 21, 0.3, 0.5],
  ],
  ojo: [1, 1, 0],
});
const CAE2 = m({
  dx: -4,
  baja: 5,
  c: [
    [2, -40, 0.3, 0.9],
    [57, 17, 0.35, 0.5],
    [39, 21, 0.1, 0.4],
  ],
  ojo: [1, 0, 0],
});
const CAE3 = m({
  dx: -4,
  baja: 8,
  c: [
    [24, 15, 0.6, 0.5],
    [58, 15, 0.05, 0.4],
    [39, 18, 0.05, 0.35],
  ],
  ojo: [0, 0, 0],
  cola: -0.4,
});

export const hidraArt = porColor(1, () => {
  const escupe = (p: Pose, u: number, t: number) =>
    con(p, (b) => {
      const z: Pt = [X0 + 100, suelo - 2];
      for (const n of [0, 1, 2] as const) {
        const o = boca(p, n);
        chorro(
          b,
          o,
          Math.atan2(z[1] - o[1], z[0] - 14 + n * 12 - o[0]),
          Math.hypot(z[0] - 14 + n * 12 - o[0], z[1] - o[1]),
          u,
          t + n,
          BILIS,
          0.07,
        );
      }
      if (u >= 1) {
        for (let i = 0; i < 46; i++)
          b.set(z[0] - 24 + azar(i) * 50, suelo - azar(i * 3) * 2, BILIS[1 + (i % 3)]!);
        salta(b, z, 0.3 + (t % 1) * 0.5, BILIS, { n: 14, lejos: 26, alto: 16 });
      }
    });
  return arte(
    'grande',
    'hidra',
    {
      idle: vuelta(12, (t) => d(m({ t, baja: 0.5 + Math.sin(t) * 0.7 }))),
      windup: hacia(QUIETA, ENCOGE, 4).map(d),
      strike: [
        con(MUERDE, (b) => tajo(b, [X0 + 62, suelo - 50], 44, 7, -0.5, 0.75, LUZ, 0.3)),
        con(CIERRA, (b) =>
          salta(b, [X0 + 100, suelo - 30], 0.3, LUZ, { n: 9, lejos: 12, alto: 10 }),
        ),
        d(entre(CIERRA, QUIETA, 0.35)),
        d(entre(CIERRA, QUIETA, 0.75)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETA, 0.4), entre(DUELE, QUIETA, 0.75)].map(d),
      down: [
        d(DUELE),
        con(CAE1, (b) => polvo(b, X0 + 52, suelo, 0.3, 16, AGUA, { n: 6 })),
        con(CAE2, (b) => polvo(b, X0 + 70, suelo, 0.3, 18, AGUA, { n: 6 })),
        d(entre(CAE2, CAE3, 0.55)),
        con(CAE3, (b) => polvo(b, X0 + 30, suelo, 0.35, 44, AGUA, { n: 10 })),
        d(CAE3),
      ],
    },
    {
      foot: X0,
      chest: 40,
      span: 78,
      big: true,
      ataques: [
        {
          que: 'tres-bocas',
          windup: hacia(QUIETA, TRES, 4).map(d),
          strike: [
            con(UNA, (b) => tajo(b, [X0 + 50, suelo - 44], 44, 7, -0.6, 0.7, LUZ, 0.3)),
            con(DOS, (b) => tajo(b, [X0 + 48, suelo - 62], 44, 7, -0.6, 0.7, LUZ, 0.3)),
            con(TERCERA, (b) => tajo(b, [X0 + 40, suelo - 76], 46, 7, -0.6, 0.7, LUZ, 0.3)),
            d(entre(TERCERA, QUIETA, 0.6)),
          ],
        },
        {
          que: 'bilis',
          windup: [...hacia(QUIETA, HINCHA, 3).map(d), d(m({ buche: 1.35, dx: -4 }, HINCHA))],
          strike: [
            escupe(ESCUPE, 0.6, 0.2),
            escupe(ESCUPE, 1, 1.3),
            escupe(m({ t: 0.5 }, ESCUPE), 1, 2.6),
            d(entre(ESCUPE, QUIETA, 0.6)),
          ],
        },
      ],
    },
  );
});

/** Para quien quiera otros colores. */
export type PielHidra = Record<keyof typeof C, Rampa>;
void curva;
