/**
 * El Títere Sin Dueño (encargos: «un brujo de feria»; ruinas): un muñeco de madera que cuelga de una
 * cruceta que flota sola. La cruceta sube y tira de los hilos (el aviso) y el muñeco cae de tijera.
 * Al morir se cortan los hilos y queda hecho un montón, con la cruceta encima.
 */
import type { PixelBuffer } from '../pixel';
import {
  Encogido,
  arte,
  bulto,
  codo,
  girado,
  modela,
  pieza,
  porColor,
  rama,
  tono,
  tramo,
  type Pt,
} from '../pinceles';
import { aEscala, PI, vuelta } from './comun';

const W = 74;
const H = 73;
const X0 = 31;
/** Lo que encoge el dibujo entero, para que ande cerca de los demás corrientes. */
const K = 0.78;
const TRAJE = [
  [
    ['#3c0c1c', '#7c1c30', '#c03c44', '#f07860'],
    ['#2c2410', '#8c6c1c', '#e0b838', '#fff0a0'],
  ],
  [
    ['#0c1c3c', '#1c3c74', '#3870b4', '#78b4e4'],
    ['#28182c', '#5c3c6c', '#a878b8', '#e4c0ec'],
  ],
] as const;
const PALO = ['#2a1a12', '#5c3a22', '#946438', '#c89858', '#ecc88c'] as const;
const CARA = ['#8c6c4c', '#c8a47c', '#ecd4a8', '#fff4d8'] as const;
const HILO = '#e8e0d0';

type P2 = readonly [number, number];
interface Pose {
  t?: number;
  dx?: number;
  y?: number;
  /** La cruceta: dónde (desde la cabeza) y cómo se inclina. */
  cruz?: readonly [number, number, number];
  /** Los puños de tijera y los pies, desde el cuerpo. */
  mc?: P2;
  ml?: P2;
  pc?: P2;
  pl?: P2;
  cab?: number;
  boca?: number;
  tijera?: number;
  /** Los hilos, cortados. */
  corta?: boolean;
  ojo?: number;
}

/** Una mano que es media tijera. */
function cuchilla(b: PixelBuffer, o: Pt, a: number, luz: number): void {
  const g = girado(o, a);
  pieza(b, (q) => {
    q.poly(
      [g(-1, -1.6), g(10, -2), g(16, 0.6), g(9, 1.8), g(-1, 1.4)],
      (x, y) =>
        ['#5c606c', '#9ca2ac', '#e8ecf0'][
          y < o[1] + Math.sin(a) * (x - o[0]) ? 2 : luz < 0 ? 0 : 1
        ]!,
    );
    q.ellipse(o[0], o[1], 2.6, 2.6, PALO[luz < 0 ? 1 : 3]);
  });
}

function titere(p: Pose, k: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const [A, B] = TRAJE[k]!;
  const suelo = H - 2;
  const t = p.t ?? 0;
  const X = X0 + (p.dx ?? 0);
  const cy = suelo - 19 - (p.y ?? 0);
  const cab: Pt = [X + 2 + Math.sin(t) * 0.6, cy - 14];
  const [ux, uy, ua] = p.cruz ?? [1 + Math.sin(t) * 1.6, -21 + Math.sin(t + 1), Math.sin(t) * 0.12];
  const cz: Pt = [cab[0] + ux, cab[1] + uy];
  const u = girado(cz, ua);
  const mc: Pt = [X + (p.mc?.[0] ?? -9), cy + (p.mc?.[1] ?? 3 + Math.sin(t) * 1.6)];
  const ml: Pt = [X + (p.ml?.[0] ?? 13), cy + (p.ml?.[1] ?? 1 - Math.sin(t) * 1.6)];
  const pie = (d: P2 | undefined, x: number, i: number): Pt => [
    X + (d?.[0] ?? x + Math.sin(t + i) * 0.8),
    Math.min(suelo - 2, cy + (d?.[1] ?? 17 - Math.max(0, Math.sin(t + i)) * 2)),
  ];
  const [pc, pl] = [pie(p.pc, -3, 0), pie(p.pl, 6, 2)];
  const hilo = (a: Pt, z: Pt) => {
    if (!p.corta)
      b.line(Math.round(a[0]), Math.round(a[1]), Math.round(z[0]), Math.round(z[1]), HILO);
    else
      b.line(Math.round(a[0]), Math.round(a[1]), Math.round(a[0] + 1), Math.round(a[1] + 6), HILO);
  };
  hilo(u(12, 0), ml);
  hilo(u(5, 1), pl);
  // Miembros de palo, con sus bolas en los codos.
  const palo = (o: Pt, z: Pt, l: number, s: number, luz: number) => {
    const c = codo(o, z, l, l, s);
    pieza(b, (q) => {
      rama(q, [o, c], 3.4, 3.4, PALO, luz);
      rama(q, [c, z], 3.2, 3, PALO, luz);
      q.ellipse(c[0], c[1], 2.3, 2.3, PALO[luz < 0 ? 2 : 4]);
    });
  };
  const zapato = (z: Pt, luz: number) =>
    pieza(b, (q) => {
      modela(q, tramo([z[0], z[1]], [z[0] + 5, z[1] + 0.4], 2.2, 1.8), B, { luz });
      rama(
        q,
        [
          [z[0] + 5, z[1]],
          [z[0] + 8, z[1] - 3],
        ],
        2.2,
        1.4,
        B,
        luz,
      );
    });
  palo([X + 3, cy + 5], pl, 6.8, -1, -0.2);
  zapato(pl, -0.24);
  cuchilla(b, ml, 0.15 - (p.tijera ?? 0.2) - Math.sin(t) * 0.05, -1);
  palo([X + 5, cy - 6], ml, 6.6, 1, -0.2);
  palo([X - 3, cy + 5], pc, 6.8, -1, 0.04);
  zapato(pc, 0.06);
  // El jubón, a cuadros, con su faldón de picos.
  pieza(b, (q) => {
    for (let y = -9; y <= 7; y++) {
      const l = y < 0 ? 6.6 - y * 0.02 : 6 + y * 0.35;
      for (let x = -l; x <= l; x++) {
        if (y > 4 && (Math.abs(x) % 4) * 0.9 > 7 - y + 1.6) continue;
        const rombo = (Math.floor((x + y + 40) / 5) + Math.floor((x - y + 40) / 5)) % 2;
        q.set(X + x, cy + y, tono(rombo ? A : B, 0.68 - x * 0.035 - y * 0.012, X + x, cy + y, 0.4));
      }
    }
  });
  for (const y of [-4, 1]) b.rect(X + 1, cy + y, 2, 2, '#fff8e0');
  // La cabeza: máscara de madera, sonrisa partida y gorro de dos puntas.
  const h = girado(cab, (p.cab ?? 0) + Math.sin(t - 0.6) * 0.06);
  const bo = p.boca ?? 0.1;
  pieza(b, (q) => {
    for (let i = -6; i <= 6; i += 2)
      q.poly([h(i - 1.6, 6), h(i + 1.6, 6), h(i * 1.3, 10)], B[i % 4 === 0 ? 3 : 2]);
  });
  // La mandíbula, suelta.
  pieza(b, (q) =>
    q.poly([h(-3, 4 + bo * 4), h(8, 4 + bo * 4), h(6, 8 + bo * 5), h(-1, 8 + bo * 5)], CARA[1]),
  );
  if (bo > 0.2) b.poly([h(-2.4, 4), h(7.4, 4), h(7, 4 + bo * 4.6), h(-2, 4 + bo * 4.6)], '#1a0a10');
  pieza(b, (q) => modela(q, [bulto(...h(0.6, 0), 8, 6.6)], CARA, { luz: 0.12 }));
  for (let i = -1; i < 7; i += 2)
    b.rect(Math.round(h(i, 4)[0]), Math.round(h(i, 4)[1]), 1, 2, '#ffffff');
  b.line(
    ...(h(-3, 3.4).map(Math.round) as [number, number]),
    ...(h(8, 3.4).map(Math.round) as [number, number]),
    CARA[0],
  );
  const ojo = p.ojo ?? 1;
  for (const x of [0.4, 6]) {
    const e = h(x, -1.4);
    if (ojo > 0.2) {
      b.ellipse(e[0], e[1], 2.2, 2.4, '#ffffff');
      b.rect(Math.round(e[0]), Math.round(e[1]) - 1, 2, 2, '#1a0a10');
    } else
      for (const d of [-1, 0, 1]) {
        b.set(e[0] + d, e[1] + d, '#1a0a10');
        b.set(e[0] - d, e[1] + d, '#1a0a10');
      }
  }
  // El borde del gorro, a dos colores.
  pieza(b, (q) => {
    for (let i = -7; i <= 8; i++)
      for (let v = 0; v < 3; v++)
        q.set(...h(i, -8.6 + v + (i / 8) ** 2 * 1.6), i < 1 ? A[2] : B[2]);
  });
  // Los coloretes y la nariz.
  b.rect(Math.round(h(-3, 1)[0]), Math.round(h(-3, 1)[1]), 2, 2, A[3]);
  pieza(b, (q) => rama(q, [h(4, 1.6), h(11, 2.4)], 2.2, 1.2, CARA, 0.1));
  for (const [s, R] of [
    [-1, A],
    [1, B],
  ] as const) {
    const z = h(s * 12.4, -6 + Math.sin(t + s) * 1);
    pieza(b, (q) =>
      rama(
        q,
        [h(s * 3, -9), h(s * 6.4, -13), h(s * 10.4, -12), z],
        6.4,
        2.4,
        R,
        s < 0 ? 0.08 : -0.02,
      ),
    );
    pieza(b, (q) => q.ellipse(z[0], z[1] + 1, 2, 2, '#ffe070'));
  }
  hilo(u(0, 1), h(0, -8));
  hilo(u(-5, 1), pc);
  palo([X - 5, cy - 6], mc, 6.6, -1, 0.06);
  cuchilla(b, mc, 0.5 - (p.tijera ?? 0.2) * 1.4 + Math.sin(t) * 0.05, 1);
  hilo(u(-12, 0), mc);
  cruceta(b, cz, ua);
  return b;
}

function cruceta(b: PixelBuffer, o: Pt, a: number): void {
  const u = girado(o, a);
  pieza(b, (q) => {
    rama(q, [u(-13, 0), u(13, 0)], 3.4, 3.4, PALO, 0.1);
    rama(q, [u(-4, -3), u(5, 3)], 3.2, 3.2, PALO, 0.24);
  });
  for (const x of [-12, 12]) b.set(...u(x, 0), PALO[0]);
}

/** El montón de palos. */
function monton(k: number, u: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const [A, B] = TRAJE[k]!;
  const suelo = H - 2;
  const X = X0;
  const e = 1 - u;
  cuchilla(b, [X + 17, suelo - 3], -0.05, -1);
  pieza(b, (q) => {
    rama(
      q,
      [
        [X - 16, suelo - 2],
        [X - 7, suelo - 9 - e * 4],
        [X, suelo - 3],
      ],
      3.2,
      3.2,
      PALO,
      -0.1,
    );
    rama(
      q,
      [
        [X + 6, suelo - 4],
        [X + 12, suelo - 10 - e * 4],
        [X + 17, suelo - 3],
      ],
      3.2,
      3.2,
      PALO,
      -0.1,
    );
  });
  pieza(b, (q) =>
    modela(q, tramo([X - 21, suelo - 2], [X - 16, suelo - 2], 2, 2.2), B, { luz: 0 }),
  );
  pieza(b, (q) => {
    for (let y = 0; y < 8 + e * 3; y++)
      for (let x = -10; x <= 9; x++)
        if (Math.abs(x) < 10.5 - y * 0.5)
          q.set(
            X + x,
            suelo - y,
            tono(
              (Math.floor((x + y + 40) / 5) + Math.floor((x - y + 40) / 5)) % 2 ? A : B,
              0.44 + y * 0.03 - x * 0.02,
              x,
              y,
              0.4,
            ),
          );
  });
  cuchilla(b, [X - 12, suelo - 3 - e * 3], PI + 0.1, 1);
  const c: Pt = [X + 5, suelo - 12 - e * 6];
  const h = girado(c, 0.5 + u * 0.3);
  pieza(b, (q) => q.poly([h(-3, 5), h(8, 5), h(6, 10), h(-1, 10)], CARA[1]));
  pieza(b, (q) => modela(q, [bulto(c[0], c[1], 8, 6.4, 0.7)], CARA, { luz: 0.1 }));
  for (const x of [0, 5])
    for (const d of [-1, 0, 1]) {
      b.set(h(x, -1)[0] + d, h(x, -1)[1] + d, '#1a0a10');
      b.set(h(x, -1)[0] - d, h(x, -1)[1] + d, '#1a0a10');
    }
  for (const [s, R] of [
    [-1, A],
    [1, B],
  ] as const) {
    pieza(b, (q) => rama(q, [h(s * 2, -4.6), h(s * 6, -9), h(s * 10, -7)], 7, 2.4, R, 0));
    pieza(b, (q) => q.ellipse(...h(s * 11, -6), 2, 2, '#ffe070'));
  }
  const o: Pt = [X - 6 - u * 6, suelo - 27 * e - 9];
  for (const [x, l] of [
    [-10, 6],
    [0, 8],
    [10, 5],
  ] as const) {
    const z = girado(o, -0.4 - u * 0.1)(x, 0);
    b.line(
      Math.round(z[0]),
      Math.round(z[1]),
      Math.round(z[0] + 2),
      Math.round(Math.min(suelo, z[1] + l)),
      HILO,
    );
  }
  cruceta(b, o, -0.4 - u * 0.1);
  return b;
}

export const titereArt = porColor(2, (k) => {
  const a = (p: Pose) => titere(p, k);
  return arte(
    'trasgo',
    'titere',
    {
      idle: vuelta(12, (t, i) => a({ t, y: 1 + Math.sin(t) * 1, ojo: i === 8 ? 0 : 1 })),
      windup: [
        a({
          t: 1,
          dx: -1,
          y: 2,
          cruz: [0, -21, -0.2],
          mc: [-11, -5],
          ml: [13, -6],
          tijera: 0.5,
          boca: 0.3,
        }),
        a({
          t: 1.6,
          dx: -3,
          y: 5,
          cruz: [-2, -21, -0.3],
          mc: [-11, -15],
          ml: [12, -16],
          pc: [-6, 13],
          pl: [7, 12],
          tijera: 0.9,
          boca: 0.7,
        }),
        a({
          t: 2.2,
          dx: -4,
          y: 8,
          cruz: [-3, -20, -0.36],
          mc: [-9, -19],
          ml: [11, -19],
          pc: [-7, 11],
          pl: [8, 9],
          tijera: 1.1,
          boca: 1,
        }),
        a({
          t: 2.6,
          dx: -4,
          y: 8,
          cruz: [-3, -20, -0.4],
          mc: [-9, -20],
          ml: [10, -20],
          pc: [-7, 11],
          pl: [8, 9],
          tijera: 1.15,
          boca: 1,
        }),
      ],
      strike: [
        a({
          t: 3,
          dx: 5,
          y: 5,
          cruz: [3, -21, 0.2],
          mc: [10, -10],
          ml: [16, -13],
          pc: [-9, 12],
          pl: [6, 14],
          tijera: 0.2,
          boca: 1,
        }),
        a({
          t: 3.4,
          dx: 10,
          y: 0,
          cruz: [5, -21, 0.45],
          mc: [13, -1],
          ml: [15, -5],
          pc: [-10, 17],
          pl: [8, 17],
          tijera: -0.1,
          boca: 0.9,
          cab: 0.15,
        }),
        a({
          t: 3.8,
          dx: 10,
          y: 0,
          cruz: [4, -21, 0.35],
          mc: [13, 0],
          ml: [15, -2],
          pc: [-9, 17],
          pl: [8, 17],
          tijera: 0.1,
          boca: 0.5,
          cab: 0.1,
        }),
        a({ t: 4.2, dx: 4, y: 1, cruz: [2, -21, 0.1], mc: [2, 4], ml: [14, 2] }),
      ],
      hurt: [
        a({
          t: 1,
          dx: -4,
          y: 4,
          cruz: [5, -21, 0.35],
          mc: [-13, -4],
          ml: [6, 4],
          pc: [2, 15],
          pl: [10, 13],
          cab: -0.5,
          boca: 0.9,
          ojo: 0,
        }),
        a({
          t: 1.6,
          dx: -5,
          y: 1,
          cruz: [3, -21, -0.2],
          mc: [-12, 2],
          ml: [9, 6],
          cab: 0.3,
          boca: 0.5,
          ojo: 0,
        }),
        a({ t: 2.2, dx: -2, y: 1 }),
      ],
      down: [
        a({
          t: 1,
          dx: -4,
          y: 4,
          cruz: [5, -21, 0.35],
          mc: [-13, -4],
          ml: [6, 4],
          pc: [2, 15],
          pl: [10, 13],
          cab: -0.5,
          boca: 0.9,
          ojo: 0,
        }),
        a({
          t: 1.6,
          dx: -3,
          y: 0,
          cruz: [-2, -22, -0.3],
          mc: [-10, 7],
          ml: [11, 8],
          cab: 0.4,
          boca: 0.8,
          ojo: 0,
          corta: true,
        }),
        monton(k, 0.2),
        monton(k, 0.75),
        monton(k, 1),
      ],
    },
    aEscala(K, { foot: X0, chest: 22, span: 24 }),
  );
});
