/**
 * El Espantapájaros (bosque; encargos: «una maldición vieja»): la calabaza encendida, el palo por
 * pierna y una hoz atada a cada manga. Gira sobre el palo con las hoces en alto (el aviso) y siega.
 * Al morir se deshace en paja y la calabaza rueda, apagada.
 */
import type { PixelBuffer } from '../pixel';
import {
  Encogido,
  arte,
  azar,
  bulto,
  girado,
  modela,
  pieza,
  porColor,
  rama,
  tono,
  type Pt,
} from '../pinceles';
import { aEscala, PI, curva, ovalo, sega, vuelta } from './comun';

const W = 103;
const H = 69;
const X0 = 52;
/** Lo que encoge el dibujo entero, para que ande cerca de los demás corrientes. */
const K = 0.82;
const ROPA = [
  ['#1c1622', '#382a42', '#5a4468', '#80668c', '#a890b0'],
  ['#14201c', '#263e34', '#406450', '#648c70', '#94b494'],
] as const;
const CAL = [
  ['#4c1a08', '#943a0c', '#d86a18', '#f89c38', '#ffd080'],
  ['#28301c', '#506034', '#889858', '#bcc488', '#ecead0'],
] as const;
const C = {
  paja: ['#5c4018', '#9c7428', '#d8ac44', '#f8e08c'],
  palo: ['#241810', '#4c3420', '#785638', '#a47c50'],
  hoz: ['#2a2c36', '#5c606c', '#9ca2ac', '#e8ecf0'],
  luz: ['#c04808', '#ffa820', '#fff0a0'],
} as const;

interface Pose {
  t?: number;
  dx?: number;
  dy?: number;
  a?: number;
  /** Las mangas (ángulo desde el hombro) y las hoces (ángulo propio). */
  cerca?: readonly [number, number];
  lejos?: readonly [number, number];
  cab?: number;
  fuego?: number;
  tajo?: number;
}

function hoz(b: PixelBuffer, o: Pt, a: number, luz: number): void {
  const g = girado(o, a);
  pieza(b, (q) => rama(q, [g(-3, 0), g(7, 0)], 2.4, 2.4, C.palo, 0.1 + luz));
  // La hoja: una media luna.
  pieza(b, (q) => {
    const fuera: Pt[] = [];
    const dentro: Pt[] = [];
    for (let i = 0; i <= 10; i++) {
      const w = -PI * 0.5 + (i / 10) * PI * 1.05;
      fuera.push(g(9 + Math.cos(w) * 9, 8 + Math.sin(w) * 9));
      dentro.unshift(g(8 + Math.cos(w) * (6 + i * 0.24), 8.6 + Math.sin(w) * (6 + i * 0.24)));
    }
    q.poly([...fuera, ...dentro], (x, y) => C.hoz[(x + y) % 5 < 1 ? 3 : luz < 0 ? 1 : 2]!);
    for (let i = 0; i < 10; i++)
      q.line(
        Math.round(fuera[i]![0]),
        Math.round(fuera[i]![1]),
        Math.round(fuera[i + 1]![0]),
        Math.round(fuera[i + 1]![1]),
        C.hoz[luz < 0 ? 2 : 3],
      );
  });
}

function calabaza(b: PixelBuffer, o: Pt, a: number, k: number, fuego: number): void {
  const K = CAL[k]!;
  const g = girado(o, a);
  pieza(b, (q) => {
    ovalo(q, o, 9.6, 8, a, (u, v, _d, x, y) =>
      tono(
        K,
        0.66 - u * 0.16 - v * 0.26 - (Math.abs(Math.sin(u * 5.2 - 0.4)) < 0.24 ? 0.26 : 0),
        x,
        y,
        0.4,
      ),
    );
    rama(q, [g(0, -7), g(-1, -10), g(-4, -11.5)], 3.4, 2, C.palo, 0.1);
  });
  const c = ['#3a1004', C.luz[2]];
  const hueco = (pts: readonly (readonly [number, number])[]) => {
    b.poly(
      pts.map(([x, y]) => g(x, y)),
      c[0]!,
    );
  };
  hueco([
    [-4.4, -5],
    [1.4, -1.6],
    [-3.6, 0.6],
  ]);
  hueco([
    [8.4, -5],
    [3.4, -1.6],
    [7.8, 0.6],
  ]);
  hueco([
    [-5, 1.6],
    [-2.4, 3],
    [-0.6, 1.8],
    [1.4, 3.4],
    [3.4, 1.8],
    [5.4, 3],
    [8, 1.2],
    [6.4, 5],
    [1.6, 6.4],
    [-3, 5],
  ]);
  if (fuego > 0.15) {
    // La vela de dentro: el centro de cada hueco, encendido.
    b.ellipse(...g(-2.2, -1.8), 1.3, 1.3, c[1]!);
    b.ellipse(...g(6.6, -1.8), 1.2, 1.3, c[1]!);
    b.poly(
      [g(-2.6, 3.6), g(1.6, 4), g(5.6, 3.4), g(4.6, 4.8), g(1.4, 5.4), g(-1.6, 4.8)],
      C.luz[1],
    );
    b.poly([g(-1, 4), g(1.6, 4.2), g(4.4, 3.9), g(1.6, 5)], c[1]!);
  }
}

function mata(b: PixelBuffer, o: Pt, a: number, n: number, l: number, s: number): void {
  for (let i = 0; i < n; i++) {
    const w = a + (i / (n - 1) - 0.5) * 1.5;
    const d = l * (0.7 + azar(i * 3 + s) * 0.6);
    b.line(
      Math.round(o[0]),
      Math.round(o[1]),
      Math.round(o[0] + Math.cos(w) * d),
      Math.round(o[1] + Math.sin(w) * d),
      C.paja[1 + (i % 3)]!,
    );
  }
}

function espanta(p: Pose, k: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const R = ROPA[k]!;
  const t = p.t ?? 0;
  const suelo = H - 2;
  const g = girado([X0 + (p.dx ?? 0), suelo - (p.dy ?? 0)], p.a ?? 0);
  const h = (x: number, y: number): Pt => g(x + Math.sin(t) * 0.5, y);
  // El palo.
  pieza(b, (q) => rama(q, [h(0, -26), g(0, -0.6)], 3.4, 2.4, C.palo, 0.06));
  const manga = (x: number, [w, wh]: readonly [number, number], luz: number) => {
    const o = h(x, -27);
    const z: Pt = [o[0] + Math.cos(w) * 13, o[1] + Math.sin(w) * 13];
    hoz(b, [z[0] + Math.cos(w) * 3, z[1] + Math.sin(w) * 3], wh, luz);
    mata(b, z, w, 7, 6, x + 3);
    pieza(b, (q) => {
      rama(q, curva(o, [(o[0] + z[0]) / 2, (o[1] + z[1]) / 2 + 1.5], z, 6), 6, 8.4, R, luz);
      for (const s of [-1, 1])
        q.poly(
          [
            [z[0] - Math.sin(w) * 4 * s, z[1] + Math.cos(w) * 4 * s],
            [z[0] - Math.sin(w) * 1 * s, z[1] + Math.cos(w) * s],
            [
              z[0] + Math.cos(w) * 4 - Math.sin(w) * 3 * s,
              z[1] + Math.sin(w) * 4 + Math.cos(w) * 3 * s,
            ],
          ],
          R[luz < 0 ? 1 : 2],
        );
    });
  };
  manga(5, p.lejos ?? [0.25 + Math.sin(t) * 0.06, 0.1], -0.24);
  // El gabán, roto por abajo, con paja y un remiendo.
  mata(b, h(0, -13), PI / 2, 13, 8, 40);
  pieza(b, (q) => {
    modela(q, [bulto(...h(0, -24), 8, 7.4), bulto(...h(-0.5, -17), 8.6, 7)], R, {
      luz: 0.04,
      tex: (x, y) => (Math.sin((x - X0) * 0.8 + y * 0.1) > 0.75 ? -0.18 : 0),
    });
    for (let i = -9; i <= 8; i++) {
      const [x, y] = h(i, -13);
      const l = 2 + azar(Math.floor(i / 2) * 5 + 60) * 7;
      for (let j = 0; j < l; j++)
        q.set(x + Math.sin(t + i * 0.4) * (j / 8), y + j, R[i % 4 === 0 ? 1 : 2]!);
    }
  });
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 5; x++)
      b.setIfFilled(...h(-6 + x, -21 + y), (x + y) % 2 ? CAL[k]![1] : CAL[k]![2]);
  for (const y of [-26, -21, -16]) b.set(...h(4, y), C.paja[3]);
  // La bufanda de paja y la cabeza.
  mata(b, h(1, -31), PI * 0.5, 15, 6, 10);
  const c = h(1.5, -37.5);
  calabaza(b, c, (p.a ?? 0) + (p.cab ?? 0) + Math.sin(t - 0.7) * 0.05, k, p.fuego ?? 1);
  // El sombrero.
  const s = girado(c, (p.a ?? 0) + (p.cab ?? 0) - 0.12 + Math.sin(t - 0.7) * 0.05);
  pieza(b, (q) => {
    q.poly([s(-6, -6), s(-5, -12), s(-8, -17), s(-1, -14), s(5, -12), s(6, -6)], (x, y) =>
      tono(C.paja, 0.5 - (x - s(0, 0)[0]) * 0.03, x, y, 0.8),
    );
    q.poly([s(-14, -4.4), s(-6, -7.4), s(6, -7.4), s(14, -5.4), s(6, -4.4), s(-6, -4)], (x, y) =>
      tono(C.paja, 0.74 - (y - s(0, -6)[1]) * 0.12, x, y, 0.8),
    );
    for (let i = -5; i <= 5; i++) q.set(...s(i, -8), R[1]);
  });
  if (p.tajo !== undefined) {
    const o = h(0, -22);
    for (let i = 0; i < 60; i++) {
      const v = i / 59;
      const w = -1.5 + v * 2.5 + (p.tajo - 0.5) * 0.7;
      const gr = 5 * Math.sin(v * PI);
      for (let j = 0; j < gr; j++)
        b.set(
          o[0] + Math.cos(w) * (33 - j),
          o[1] + Math.sin(w) * (27 - j),
          j < 1 ? '#fffbe0' : C.hoz[2],
        );
    }
  }
  manga(-4, p.cerca ?? [2.6 + Math.sin(t + 1) * 0.06, 1.9], 0.05);
  return sega(b, suelo + 1);
}

/** El montón: paja, trapo y la calabaza que rueda. */
function monton(k: number, u: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const R = ROPA[k]!;
  const suelo = H - 2;
  const X = X0 - 2;
  pieza(b, (q) =>
    rama(
      q,
      [
        [X - 5, suelo - 2],
        [X - 12, suelo - 19],
      ],
      2.4,
      3.2,
      C.palo,
    ),
  );
  hoz(b, [X - 27, suelo - 2 - (1 - u) * 8], -0.62 - (1 - u), 0);
  mata(b, [X - 8, suelo - 1], PI * 1.4, 18, 14, 3);
  mata(b, [X + 9, suelo - 1], PI * 1.65, 18, 13, 31);
  pieza(b, (q) =>
    modela(q, [bulto(X - 3, suelo - 4, 14, 5 + (1 - u) * 5), bulto(X + 7, suelo - 3, 9, 3.6)], R, {
      luz: 0.05,
      tex: (x) => (Math.sin(x * 0.8) > 0.7 ? -0.18 : 0),
    }),
  );
  mata(b, [X - 2, suelo - 6], PI * 1.5, 14, 6, 70);
  calabaza(b, [X + 14 + u * 15, suelo - 7 - (1 - u) * 14], u * 1.9, k, 0);
  for (let i = 0; i < 12; i++)
    if (u < 1)
      b.rect(
        Math.round(X + (azar(i * 3) - 0.4) * 50),
        Math.round(suelo - 8 - azar(i * 5) * 34 * (1 - u)),
        3,
        1,
        C.paja[2],
      );
  return sega(b, suelo + 1);
}

export const espantapajarosArt = porColor(2, (k) => {
  const a = (p: Pose) => espanta(p, k);
  return arte(
    'muerto',
    'espantapajaros',
    {
      idle: vuelta(12, (t, i) => a({ t, a: Math.sin(t) * 0.035, fuego: i === 5 ? 0.1 : 1 })),
      windup: [
        a({ t: 1, dx: -1, a: -0.06, cerca: [3.1, 2.6], lejos: [-0.2, -0.4] }),
        a({ t: 1.6, dx: -3, a: -0.12, cerca: [3.8, 3.6], lejos: [-0.8, -1.1], cab: -0.1 }),
        a({ t: 2.2, dx: -4, dy: 2, a: -0.17, cerca: [4.2, 4.2], lejos: [-1.15, -1.7], cab: -0.15 }),
        a({
          t: 2.6,
          dx: -4,
          dy: 2,
          a: -0.18,
          cerca: [4.25, 4.3],
          lejos: [-1.2, -1.75],
          cab: -0.16,
        }),
      ],
      strike: [
        a({ t: 3, dx: 3, dy: 3, a: 0.06, cerca: [5.6, 5.6], lejos: [-0.5, -0.6], tajo: 0.1 }),
        a({ t: 3.4, dx: 7, a: 0.2, cerca: [0.4, 0.5], lejos: [0.3, 0.4], cab: 0.1, tajo: 0.7 }),
        a({ t: 3.8, dx: 7, a: 0.18, cerca: [0.55, 0.3], lejos: [0.4, 0.2], cab: 0.1 }),
        a({ t: 4.2, dx: 3, a: 0.06, cerca: [1, 0.2], lejos: [0.3, 0.2] }),
      ],
      hurt: [
        a({ t: 1, dx: -3, a: -0.24, cab: -0.3, fuego: 0.1, cerca: [2.9, 2.5], lejos: [0.5, -0.4] }),
        a({ t: 1.6, dx: -3, a: 0.14, cab: 0.2, fuego: 0.1, cerca: [2.7, 2.6], lejos: [0.6, -0.2] }),
        a({ t: 2.2, dx: -1, a: -0.05, cab: -0.05 }),
      ],
      down: [
        a({ t: 1, dx: -3, a: -0.24, cab: -0.3, fuego: 0.1, cerca: [2.9, 2.5], lejos: [0.5, -0.4] }),
        a({ t: 1.6, dx: -3, a: 0.22, cab: 0.4, cerca: [2.5, 2.8], lejos: [0.8, -0.3] }),
        monton(k, 0.15),
        monton(k, 0.65),
        monton(k, 1),
      ],
    },
    aEscala(K, { foot: X0, chest: 26, span: 24 }),
  );
});
