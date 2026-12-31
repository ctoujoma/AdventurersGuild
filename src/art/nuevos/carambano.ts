/**
 * El Duende Carámbano (sierra; encargos: «un duende rencoroso»): un trozo de hielo con mala cara que
 * flota sobre su propia escarcha, con dos carámbanos sueltos por garras. Los pone en fila (el aviso)
 * y los lanza. Al morir se derrite: queda un charco con la nariz.
 */
import type { PixelBuffer } from '../pixel';
import { Encogido, arte, azar, girado, pieza, porColor, rama, tono, type Pt } from '../pinceles';
import { aEscala, PI, cristal, facetas, vuelta } from './comun';

const W = 83;
const H = 61;
const X0 = 32;
/** Lo que encoge el dibujo entero, para que ande cerca de los demás corrientes. */
const K = 0.76;
const HIELO = [
  ['#16305c', '#2c5c9c', '#5494cc', '#94ccec', '#d4f4fc', '#ffffff'],
  ['#2c1c5c', '#50389c', '#8468d0', '#b8a4f0', '#e4dcff', '#ffffff'],
] as const;
const NARIZ = ['#7c2c10', '#d06020', '#ffa050'] as const;

interface Pose {
  t?: number;
  dx?: number;
  y?: number;
  a?: number;
  boca?: number;
  ojo?: number;
  /** Los carámbanos: dónde (desde el centro) y hacia dónde apuntan. */
  uno?: readonly [number, number, number];
  dos?: readonly [number, number, number];
  funde?: number;
  nieve?: number;
}

function carambano(p: Pose, k: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const R = HIELO[k]!;
  const suelo = H - 2;
  const t = p.t ?? 0;
  const X = X0 + (p.dx ?? 0);
  const fu = p.funde ?? 0;
  const cy = suelo - 23 - (p.y ?? 0) + fu * 10;
  const g = girado([X, cy], p.a ?? 0);
  // La escarcha del suelo.
  for (let i = 0; i < 26; i++) {
    const x = X - 15 + azar(i * 3) * 30;
    b.rect(Math.round(x), suelo - (i % 4 === 0 ? 1 : 0), 2, 1, R[3 + (i % 3)]!);
  }
  const garra = ([x, y, a]: readonly [number, number, number], luz: number) => {
    const o: Pt = [X + x, cy + y];
    const [c, s] = [Math.cos(a), Math.sin(a)];
    if (o[0] < W - 14)
      pieza(b, (q) => {
        pico(q, [o[0] - c * 4, o[1] - s * 4], [o[0] + c * 13, o[1] + s * 13], 4, R, luz);
        pico(
          q,
          [o[0] - c * 3 - s * 2.4, o[1] - s * 3 + c * 2.4],
          [o[0] + c * 5 - s * 4, o[1] + s * 5 + c * 4],
          2.2,
          R,
          luz,
        );
      });
  };
  garra(p.dos ?? [15, 0 + Math.sin(t + 2) * 1.6, 1.2], -0.14);
  // El cuerpo: un carámbano gordo, con caras.
  const l = 1 - fu * 0.55;
  pieza(b, (q) => {
    facetas(
      q,
      g(-2, -4),
      [
        g(-10, -9),
        g(-3, -13),
        g(6, -12),
        g(12, -6),
        g(10, 4),
        g(4, 11 * l),
        g(1, 20 * l),
        g(-4, 11 * l),
        g(-10, 3),
      ],
      R,
      0.52,
    );
  });
  // La corona: picos anchos y desiguales, vencidos hacia atrás como por el viento.
  for (const [x, d, h, w, luz] of [
    [9, -1, 7, 3.4, -0.12],
    [-9, -9, 8, 3.6, -0.02],
    [5, -3, 13, 4, 0],
    [-5, -8, 13, 4, 0.04],
    [0, -6, 19, 4.6, 0.08],
  ] as const)
    pieza(b, (q) => pico(q, g(x, -8), g(x + d, -11 - h * (1 - fu * 0.6)), w, R, luz));
  for (const [x, y] of [
    [-6, -6],
    [-5, -7],
    [7, 1],
    [-7, 1],
  ] as const)
    b.set(...g(x, y), R[5]);
  // La cara.
  const ojo = p.ojo ?? 1;
  const bo = p.boca ?? 0.2;
  if (ojo > 0.2)
    for (const s of [-1, 1]) {
      const x = 3 + s * 4.2;
      b.poly(
        [g(x - s * 3, -3 - 0.4), g(x + s * 3, -6.6), g(x + s * 3, -2), g(x - s * 1.6, -0.8)],
        R[0],
      );
      b.rect(Math.round(g(x, -3)[0]), Math.round(g(x, -3)[1]) - 1, 2, 2, '#ffffff');
    }
  else
    for (const s of [-1, 1])
      b.line(
        ...(g(3 + s * 6, -4).map(Math.round) as [number, number]),
        ...(g(3 + s * 2, -2).map(Math.round) as [number, number]),
        R[0],
      );
  const yb = 2.6;
  b.poly(
    [
      g(-3, yb),
      g(3, yb + 1),
      g(9, yb - 0.4),
      g(7, yb + 2 + bo * 5),
      g(3, yb + 3 + bo * 5),
      g(-1, yb + 2 + bo * 5),
    ],
    R[0],
  );
  for (const x of [-1, 2, 5])
    b.poly([g(x - 1, yb + 0.4), g(x + 2, yb + 0.6), g(x + 0.5, yb + 2.6 + bo * 1.4)], R[5]);
  if (fu < 1) nariz(b, g(4, 0), (p.a ?? 0) + 0.12);
  garra(p.uno ?? [-14, 2 + Math.sin(t) * 1.6, 1.9], 0.04);
  // Los copos.
  const n = p.nieve ? 16 : 6;
  for (let i = 0; i < n; i++) {
    const w = (t / (PI * 2) + azar(i * 3)) % 1;
    const x = X - 18 + azar(i * 7) * 38 + Math.sin(w * 6 + i) * 2 + (p.nieve ?? 0) * 12 * w;
    const y = cy - 16 + w * 34;
    if (y < suelo - 2 && y > 2) b.set(x, y, R[4 + (i % 2)]!);
  }
  // Las gotas al fundirse.
  if (fu)
    for (let i = 0; i < 6; i++)
      b.rect(Math.round(X - 8 + i * 3.4), Math.round(cy + 8 + azar(i * 3) * 10), 1, 3, R[3]);
  return b;
}

/** Un pico de hielo: ancho en la base `a` y en punta en `z`, con su arista. */
function pico(q: PixelBuffer, a: Pt, z: Pt, g: number, r: readonly string[], luz: number): void {
  const l = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1;
  const n: Pt = [(-(z[1] - a[1]) / l) * g, ((z[0] - a[0]) / l) * g];
  const s = n[0] < 0 ? 1 : -1;
  const lado = (u: number, k: number) =>
    q.poly([[a[0] + n[0] * u, a[1] + n[1] * u], a, z], (x, y) =>
      tono(r, k + luz + ((a[1] - y) / l) * 0.16, x, y, 0.3),
    );
  lado(s, 0.74);
  lado(-s, 0.36);
}

function nariz(b: PixelBuffer, o: Pt, a: number): void {
  const g = girado(o, a);
  pieza(b, (q) => rama(q, [g(0, 0), g(11, 0.6)], 4.4, 1, NARIZ, 0.16));
  b.set(...g(3, -1), NARIZ[0]);
  b.set(...g(6, 0), NARIZ[0]);
}

/** El charco, con la nariz y los pinchos que quedan. */
function charco(k: number, u: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const R = HIELO[k]!;
  const suelo = H - 2;
  const X = X0 - 1;
  const e = 1 - u;
  pieza(b, (q) => {
    const l = 14 + u * 9;
    for (let x = -l; x <= l; x++) {
      const v = Math.sqrt(1 - (x / (l + 0.5)) ** 2);
      const h = 1.6 + v * (2.4 + e * 7) + Math.sin(x * 0.5) * 0.7;
      for (let j = 0; j < h; j++)
        q.set(X + x, suelo - j, tono(R, 0.36 + (j / h) * 0.5 - (x / l) * 0.14, X + x, j, 0.5));
    }
  });
  for (const [x, d, h] of [
    [-9, -3, 9],
    [-3, 1, 7],
    [11, 3, 7],
  ] as const)
    pieza(b, (q) =>
      cristal(q, [X + x, suelo - 2], [X + x + d, suelo - 3 - h * (0.7 + e * 0.5)], 2.6, R, 0),
    );
  pieza(b, (q) => cristal(q, [X + 27, suelo - 1.4], [X + 40, suelo - 1.8], 2.6, R, 0));
  for (const x of [-15, 6, 15]) b.rect(X + x, suelo - 1, 4, 1, R[5]);
  nariz(b, [X + 2, suelo - 4 - e * 6], 0.18 + e * 0.5);
  return b;
}

export const carambanoArt = porColor(2, (k) => {
  const a = (p: Pose) => carambano(p, k);
  return arte(
    'trasgo',
    'carambano',
    {
      idle: vuelta(12, (t, i) =>
        a({ t, y: 2 + Math.sin(t) * 1.8, a: Math.sin(t + 1) * 0.04, ojo: i === 6 ? 0 : 1 }),
      ),
      windup: [
        a({ t: 1, dx: -1, y: 3, a: -0.06, uno: [-12, -10, -0.8], dos: [14, -9, -0.6], boca: 0.4 }),
        a({
          t: 1.6,
          dx: -3,
          y: 4,
          a: -0.14,
          uno: [-4, -21, -0.2],
          dos: [13, -17, -0.1],
          boca: 0.7,
          nieve: 1,
        }),
        a({
          t: 2.2,
          dx: -4,
          y: 5,
          a: -0.18,
          uno: [-9, -23, 0.1],
          dos: [9, -21, 0.1],
          boca: 1,
          nieve: 1,
        }),
        a({
          t: 2.6,
          dx: -5,
          y: 5,
          a: -0.2,
          uno: [-11, -23, 0.12],
          dos: [7, -21, 0.12],
          boca: 1.1,
          nieve: 1,
        }),
      ],
      strike: [
        a({
          t: 3,
          dx: 1,
          y: 3,
          a: 0.1,
          uno: [6, -20, 0.35],
          dos: [22, -12, 0.45],
          boca: 1,
          nieve: 1,
        }),
        a({
          t: 3.4,
          dx: 3,
          y: 2,
          a: 0.18,
          uno: [20, -8, 0.4],
          dos: [34, 3, 0.5],
          boca: 1,
          nieve: 1,
        }),
        a({ t: 3.8, dx: 3, y: 2, a: 0.14, uno: [32, 4, 0.45], dos: [60, 0, 0], boca: 0.6 }),
        a({ t: 4.2, dx: 1, y: 2, a: 0.05, uno: [-10, -6, 1.2], dos: [14, -5, 0.8] }),
      ],
      hurt: [
        a({
          t: 1,
          dx: -4,
          y: 5,
          a: -0.3,
          ojo: 0,
          boca: 0.9,
          uno: [-15, -4, 2.6],
          dos: [14, -6, 0.4],
        }),
        a({
          t: 1.6,
          dx: -4,
          y: 1,
          a: 0.12,
          ojo: 0,
          boca: 0.5,
          uno: [-14, 0, 2.2],
          dos: [14, 0, 0.9],
        }),
        a({ t: 2.2, dx: -2, y: 2, a: -0.04 }),
      ],
      down: [
        a({
          t: 1,
          dx: -4,
          y: 5,
          a: -0.3,
          ojo: 0,
          boca: 0.9,
          uno: [-15, -4, 2.6],
          dos: [14, -6, 0.4],
        }),
        a({
          t: 1.6,
          dx: -3,
          y: 0,
          a: 0.05,
          ojo: 0,
          boca: 0.8,
          funde: 0.5,
          uno: [-14, 6, 1.6],
          dos: [15, 6, 1.4],
        }),
        charco(k, 0),
        charco(k, 0.6),
        charco(k, 1),
      ],
    },
    aEscala(K, { foot: X0, chest: 25, span: 24, vuela: 11 }),
  );
});
