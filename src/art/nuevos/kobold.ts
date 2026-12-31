/**
 * El Kobold Velero (encargos: «un nido de kobolds»; sierra y ruinas): lagarto con cara de perro que
 * mina a oscuras con una vela pegada en la cabeza. Echa atrás el pico (el aviso) y pica. Al morir cae
 * de morros y la vela rueda y se apaga.
 */
import type { PixelBuffer } from '../pixel';
import {
  Encogido,
  arte,
  bulto,
  codo,
  girado,
  llama,
  modela,
  pieza,
  porColor,
  rama,
  tramo,
  type Pt,
} from '../pinceles';
import { aEscala, curva, vuelta } from './comun';

const W = 72;
const H = 49;
const X0 = 29;
/** Lo que encoge el dibujo entero, para que ande cerca de los demás corrientes. */
const K = 0.82;
const PIEL = [
  ['#2a0f12', '#5c2020', '#9a3c2a', '#d4683c', '#f6a868'],
  ['#14202a', '#24404c', '#3c6c74', '#68a09c', '#b0d8c0'],
  ['#1e2410', '#40501e', '#6c8230', '#a0b04c', '#d8dc8c'],
] as const;
const C = {
  panza: ['#7a5a3c', '#b89468', '#e8cc98', '#fdf0cc'],
  trapo: ['#1c1a2c', '#38345a', '#5c5888', '#8c88b4'],
  hierro: ['#22242e', '#4a4e5c', '#80868f', '#c8ccd0'],
  palo: ['#2a1a10', '#573820', '#8a6038', '#b88c58'],
  cera: ['#a8987c', '#e4d8b8', '#fffbe8'],
  fuego: ['#a83010', '#f08020', '#ffd048', '#fffbd0'],
} as const;

interface Pose {
  t?: number;
  dx?: number;
  baja?: number;
  /** La cabeza: cuánto se ladea y cuánto abre la boca. */
  cab?: number;
  boca?: number;
  ojo?: number;
  /** El pico: la garra que lo lleva (desde el hombro) y su ángulo. */
  pico?: readonly [number, number, number];
  vela?: number;
}

function kobold(p: Pose, k: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const R = PIEL[k]!;
  const suelo = H - 2;
  const t = p.t ?? 0;
  const X = X0 + (p.dx ?? 0);
  const cy = suelo - 12 + (p.baja ?? 0);
  // La cola.
  pieza(b, (q) =>
    rama(
      q,
      curva([X - 5, cy + 3], [X - 14, cy + 10], [X - 20, cy - 1 + Math.sin(t) * 2], 9),
      6,
      1.4,
      R,
      -0.04,
    ),
  );
  // Las patas, de lagarto.
  const pata = (x: number, px: number, luz: number) =>
    pieza(b, (q) => {
      const h: Pt = [X + x, cy + 4];
      const z: Pt = [X + px, suelo - 2];
      const c = codo(h, [z[0] - 2, z[1] - 1], 5.5, 5.5, -1);
      modela(q, [...tramo(h, c, 3.6, 2.6), ...tramo(c, z, 2.4, 1.8)], R, { luz });
      for (const i of [0, 2.4, 4.8])
        q.poly(
          [
            [z[0] - 1 + i, z[1] - 1],
            [z[0] + 1.6 + i, z[1] + 1.6],
            [z[0] - 1.6 + i, z[1] + 1.6],
          ],
          C.panza[3],
        );
    });
  pata(4, 5, -0.2);
  // La garra de atrás.
  const garra = (o: Pt, z: Pt, luz: number) =>
    pieza(b, (q) => {
      const c = codo(o, z, 6, 6, 1);
      modela(q, [...tramo(o, c, 2.4, 2), ...tramo(c, z, 2, 1.8)], R, { luz });
      for (const d of [-0.7, 0.1, 0.9])
        q.line(
          Math.round(z[0]),
          Math.round(z[1]),
          Math.round(z[0] + Math.cos(d) * 3.4),
          Math.round(z[1] + Math.sin(d) * 3.4),
          C.panza[3],
        );
    });
  const [px, py, pa] = p.pico ?? [8, 1.5 + Math.sin(t) * 0.5, 2.5];
  const mano: Pt = [X + 3 + px, cy - 5 + py];
  const m = girado(mano, pa);
  garra([X + 5, cy - 5], m(0, 6), -0.2);
  // El cuerpo: panza de rana y un trapo a la cintura.
  pieza(b, (q) => {
    modela(q, [bulto(X, cy + 1, 7.4, 6.6), bulto(X + 2, cy - 6, 6, 6)], R, { luz: 0.02 });
    q.ellipse(X + 4, cy, 4, 5.4, (_x, y, d) =>
      d > 1 ? undefined! : C.panza[(y & 1) === 0 ? 2 : 1]!,
    );
    for (let i = -7; i <= 7; i++)
      for (let j = 0; j < 4 + (i % 3 === 0 ? 2 : 0); j++)
        q.set(X + i, cy + 4 + j, C.trapo[j === 0 ? 3 : i % 3 ? 2 : 1]!);
  });
  pata(-3, -4, 0.04);
  // La cabeza: hocico largo, orejas de murciélago y la vela.
  const h = girado([X + 4, cy - 13], (p.cab ?? 0) + Math.sin(t) * 0.03);
  const boca = p.boca ?? 0.15;
  const oreja = (s: number, luz: number) =>
    pieza(b, (q) => {
      q.poly([h(-3 + s, -3), h(-14 + s * 2, -9 + s), h(-9 + s, 2)], R[luz > 0 ? 3 : 1]);
      q.poly([h(-4 + s, -2), h(-11 + s * 2, -6.6 + s), h(-8 + s, 0.6)], C.panza[luz > 0 ? 1 : 0]);
    });
  oreja(4, -1);
  pieza(b, (q) => {
    // La mandíbula.
    const j = girado(h(3, 3), (p.cab ?? 0) + boca * 0.7);
    modela(q, tramo(j(0, 0), j(9, 1), 2.8, 1.6), R, { luz: -0.12 });
    for (const i of [4, 7, 9]) q.poly([j(i - 1, 0), j(i + 1, 0), j(i, -2.4)], C.panza[3]);
  });
  pieza(b, (q) => {
    modela(q, [bulto(...h(0, 0), 7, 6.2, p.cab ?? 0), ...tramo(h(3, 0.4), h(13, 1), 4.4, 2.4)], R, {
      luz: 0.06,
    });
    q.ellipse(...h(14.4, -0.8), 1.6, 1.4, '#1a0c10');
    for (const i of [6, 9, 12]) q.poly([h(i - 1, 3), h(i + 1, 3), h(i, 5.4)], C.panza[3]);
  });
  oreja(0, 1);
  const ojo = p.ojo ?? 1;
  const e = h(4, -1.8);
  if (ojo > 0.2) {
    b.ellipse(e[0], e[1], 3, 3 * ojo, '#ffe860');
    b.rect(Math.round(e[0]) + 1, Math.round(e[1]) - 1, 1, 3, '#1a0c10');
  } else
    b.line(Math.round(e[0] - 1), Math.round(e[1]), Math.round(e[0] + 2), Math.round(e[1]), R[0]);
  b.line(
    ...(h(1.6, -5.4).map(Math.round) as [number, number]),
    ...(h(6.6, -3.4).map(Math.round) as [number, number]),
    R[0],
  );
  if ((p.vela ?? 1) >= 0) {
    const v = h(-0.6, -6);
    pieza(b, (q) => {
      q.ellipse(v[0], v[1] + 0.6, 4, 1.8, C.cera[1]);
      for (let i = 0; i < 6; i++) q.hline(Math.round(v[0]) - 2, Math.round(v[1]) - i, 4, C.cera[1]);
      q.vline(Math.round(v[0]) - 2, Math.round(v[1]) - 5, 6, C.cera[2]);
      q.vline(Math.round(v[0]) + 1, Math.round(v[1]) - 5, 7, C.cera[0]);
    });
    if ((p.vela ?? 1) > 0) llama(b, v[0], v[1] - 6, Math.round(8 * (p.vela ?? 1)), t * 2, C.fuego);
  }
  // El pico, y la garra que lo agarra.
  pieza(b, (q) => rama(q, [m(0, 10), m(0, -13)], 2.4, 2.4, C.palo, 0.1));
  pieza(b, (q) => {
    q.poly(
      [
        m(-9, -9),
        m(-4, -13.4),
        m(2, -14.6),
        m(8, -13),
        m(13, -8),
        m(7, -10),
        m(1, -11),
        m(-4, -10.4),
      ],
      (_x, y) => C.hierro[y < m(0, -12.4)[1] ? 3 : 2]!,
    );
    q.rect(Math.round(m(-1, -14)[0]) - 1, Math.round(m(0, -14)[1]), 3, 4, C.hierro[1]);
  });
  garra([X + 1, cy - 6], mano, 0.06);
  return b;
}

/** Tumbado de morros, con el pico al lado y la vela rodando. */
function caido(k: number, u: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const R = PIEL[k]!;
  const suelo = H - 2;
  const X = X0 - 6;
  pieza(b, (q) =>
    rama(
      q,
      curva([X - 5, suelo - 5], [X - 13, suelo - 7], [X - 18, suelo - 2], 7),
      5,
      1.4,
      R,
      -0.1,
    ),
  );
  pieza(b, (q) => {
    rama(
      q,
      [
        [X + 2, suelo - 2],
        [X + 24, suelo - 3],
      ],
      2.4,
      2.4,
      C.palo,
    );
  });
  pieza(b, (q) =>
    q.poly(
      [
        [X + 22, suelo - 10],
        [X + 27, suelo - 8],
        [X + 28, suelo - 3],
        [X + 26, suelo],
        [X + 24, suelo - 4],
      ],
      C.hierro[2],
    ),
  );
  pieza(b, (q) => {
    modela(q, [bulto(X, suelo - 6, 9, 5.4), bulto(X + 9, suelo - 5.4, 6, 4.6)], R, { luz: 0.04 });
    for (let i = -8; i <= -1; i++)
      for (let j = 0; j < 8; j++) q.setIfFilled(X + i, suelo - 11 + j, C.trapo[i % 3 ? 2 : 1]!);
  });
  pieza(b, (q) => {
    modela(
      q,
      [
        bulto(X + 16, suelo - 5.4, 6.4, 5),
        ...tramo([X + 19, suelo - 4], [X + 29, suelo - 2.6], 3.4, 2),
      ],
      R,
      { luz: 0.08 },
    );
    q.poly(
      [
        [X + 13, suelo - 8],
        [X + 4, suelo - 14],
        [X + 9, suelo - 5],
      ],
      R[3],
    );
  });
  b.line(X + 18, suelo - 7, X + 21, suelo - 6, R[0]);
  const v = X + 30 + u * 7;
  pieza(b, (q) => {
    q.rect(Math.round(v), suelo - 3, 7, 3, C.cera[1]);
    q.hline(Math.round(v), suelo - 3, 7, C.cera[2]);
  });
  if (u >= 1)
    for (let i = 0; i < 5; i++) b.set(v + 8 + Math.sin(i) * 1.4, suelo - 3 - i * 2, '#c4c4c8');
  else llama(b, v + 8, suelo - 1, 6, u * 9, C.fuego);
  return b;
}

export const koboldArt = porColor(3, (k) => {
  const a = (p: Pose) => kobold(p, k);
  return arte(
    'trasgo',
    'kobold',
    {
      idle: vuelta(12, (t, i) => a({ t, baja: Math.sin(t) > 0.3 ? 1 : 0, ojo: i === 7 ? 0.1 : 1 })),
      windup: [
        a({ t: 1, dx: -1, pico: [6, 0, 1.2], boca: 0.3 }),
        a({ t: 1.6, dx: -3, baja: 1, pico: [-4, -6, -1.3], cab: -0.1, boca: 0.5 }),
        a({ t: 2.2, dx: -4, baja: 1, pico: [-7, -7, -1.6], cab: -0.16, boca: 0.6, vela: 1.3 }),
        a({ t: 2.6, dx: -4, baja: 1, pico: [-7, -7, -1.65], cab: -0.17, boca: 0.6, vela: 1.3 }),
      ],
      strike: [
        a({ t: 3, dx: 2, pico: [8, -5, 0.5], cab: 0.05, boca: 0.8 }),
        a({ t: 3.4, dx: 6, baja: 2, pico: [11, 4, 1.35], cab: 0.18, boca: 0.9 }),
        a({ t: 3.8, dx: 6, baja: 2, pico: [11, 5, 1.45], cab: 0.16, boca: 0.5 }),
        a({ t: 4.2, dx: 3, baja: 1, pico: [10, 4, 2] }),
      ],
      hurt: [
        a({ t: 1, dx: -4, baja: 1, cab: -0.35, boca: 0.9, ojo: 0, pico: [10, -1, 2.2], vela: 0.5 }),
        a({ t: 1.6, dx: -4, baja: 2, cab: -0.15, boca: 0.6, ojo: 0, pico: [9, 0, 2.4], vela: 0.6 }),
        a({ t: 2.2, dx: -2, baja: 1, vela: 0.8 }),
      ],
      down: [
        a({ t: 1, dx: -4, baja: 1, cab: -0.35, boca: 0.9, ojo: 0, pico: [10, -1, 2.2], vela: 0.5 }),
        a({ t: 1.6, dx: -5, baja: 4, cab: 0.4, boca: 0.4, ojo: 0, pico: [10, 3, 2], vela: 0.4 }),
        caido(k, 0.2),
        caido(k, 0.7),
        caido(k, 1),
      ],
    },
    aEscala(K, { foot: X0, chest: 16, span: 26 }),
  );
});
