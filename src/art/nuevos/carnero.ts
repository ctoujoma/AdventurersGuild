/**
 * El Carnero Peñasco (sierra): lana de nube, patas finas y dos cuernos de roca más grandes que la
 * cabeza. Escarba y baja la testuz (el aviso) y embiste. Al morir se queda panza arriba, tieso, con
 * los cuernos clavados.
 */
import type { PixelBuffer } from '../pixel';
import {
  Encogido,
  arte,
  azar,
  bulto,
  codo,
  modela,
  pieza,
  porColor,
  tono,
  tramo,
  type Pt,
} from '../pinceles';
import { aEscala, PI, vuelta } from './comun';

const W = 98;
const H = 49;
const X0 = 37;
/** Lo que encoge el dibujo entero, para que ande cerca de los demás corrientes. */
const K = 0.9;
const LANA = [
  ['#5a5460', '#8c8890', '#bcb8b8', '#e4e0d8', '#fffcf0'],
  ['#1c1a24', '#34303e', '#524c5c', '#787084', '#a8a0b0'],
] as const;
const ROCA = [
  ['#2a2018', '#544230', '#84694a', '#b4966c', '#e0c898'],
  ['#4c1408', '#8c2c0c', '#cc5818', '#f49838', '#ffe090'],
] as const;
const CARA = ['#17141c', '#2c2832', '#48424e', '#6c6470'] as const;

interface Pose {
  t?: number;
  dx?: number;
  dy?: number;
  /** La cabeza: dónde (desde la cruz) y cuánto agacha. */
  cab?: Pt;
  gacha?: number;
  /** Cada pata: lo que adelanta. */
  pies?: readonly [number, number, number, number];
  alza?: readonly [number, number, number, number];
  ojo?: number;
  polvo?: number;
  choque?: number;
}

/** El cuerno: una espiral de roca, a tramos que menguan. */
function cuerno(b: PixelBuffer, o: Pt, a: number, k: number, luz: number, e = 1): void {
  const R = ROCA[k]!;
  const pts: [Pt, number][] = [];
  for (let i = 0; i <= 26; i++) {
    const u = i / 26;
    const w = a - PI * 0.55 - u * PI * 1.75;
    const r = (8.8 - u * 5.4) * e;
    pts.push([[o[0] + Math.cos(w) * r, o[1] + Math.sin(w) * r], (4.4 - u * 3) * e]);
  }
  pieza(b, (q) => {
    for (const [i, [p, r]] of pts.entries())
      q.ellipse(p[0], p[1], r, r, (x, y, d) =>
        tono(
          R,
          0.7 +
            luz -
            ((x - p[0]) * 0.5 + (y - p[1]) * 0.8) * 0.09 -
            d * 0.12 -
            (i % 4 === 0 ? 0.24 : 0),
          x,
          y,
          0.35,
        ),
      );
  });
}

function carnero(p: Pose, k: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const L = LANA[k]!;
  const suelo = H - 2;
  const t = p.t ?? 0;
  const X = X0 + (p.dx ?? 0);
  const cy = suelo - 21 - (p.dy ?? 0);
  const pies = p.pies ?? [0, 0, 0, 0];
  const alza = p.alza ?? [0, 0, 0, 0];
  const pata = (i: number, x: number, atras: boolean, lejos: boolean) =>
    pieza(b, (q) => {
      const h: Pt = [X + x, cy + 6];
      const z: Pt = [X + x + 1 + pies[i]!, suelo - 1.4 - alza[i]!];
      const c = codo(h, z, 7.6, 8, atras ? 1 : -1);
      const luz = lejos ? -0.16 : 0.08;
      modela(q, [...tramo(h, c, 2.8, 1.5), ...tramo(c, z, 1.4, 1.2)], CARA, { luz });
      q.poly(
        [
          [z[0] - 2, z[1] - 1],
          [z[0] + 2, z[1] - 1],
          [z[0] + 3.4, z[1] + 1.6],
          [z[0] - 2, z[1] + 1.6],
        ],
        '#0c0a10',
      );
    });
  pata(0, -7, true, true);
  pata(1, 9, false, true);
  // La cabeza, detrás de la lana del pecho.
  const cab = p.cab ?? [21, -3 + Math.sin(t) * 0.7];
  const h: Pt = [X + cab[0], cy + cab[1]];
  const ga = p.gacha ?? 0;
  const g = (x: number, y: number): Pt => [
    h[0] + x * Math.cos(ga) - y * Math.sin(ga),
    h[1] + x * Math.sin(ga) + y * Math.cos(ga),
  ];
  cuerno(b, g(0, -4), ga, k, -0.24, 0.9);
  // El cuerpo: bolas de lana.
  pieza(b, (q) =>
    modela(
      q,
      [
        bulto(X - 2, cy, 15, 10),
        ...Array.from({ length: 12 }, (_, i) => {
          const w = (i / 12) * PI * 2 + 0.2;
          return bulto(
            X - 2 + Math.cos(w) * 12.5,
            cy + Math.sin(w) * 7.4 + Math.sin(t + i) * 0.3,
            5,
            4.6,
          );
        }),
        bulto(X + 11, cy - 1, 7.4, 8),
        bulto((X + 11 + h[0]) / 2, (cy - 1 + h[1]) / 2, 6, 6.4),
        bulto(X - 19, cy - 3 + Math.sin(t * 2) * 0.8, 3.4, 3),
      ],
      L,
      {
        luz: 0.02,
        tex: (x, y) =>
          Math.cos(((x - X) % 7) * 0.9) * 0.05 +
          (azar(Math.floor((x - X) / 3) * 7 + Math.floor((y - cy) / 3) * 5) > 0.8 ? -0.14 : 0),
      },
    ),
  );
  pata(2, -11, true, false);
  pata(3, 6, false, false);
  // La cara, larga y negra.
  pieza(b, (q) => {
    modela(q, [bulto(...g(0, 0), 5.4, 5), ...tramo(g(2, 1), g(10, 5), 4.2, 2.8)], CARA, {
      luz: 0.1,
    });
    q.poly([g(-1, 1), g(-6, 6), g(1, 4)], CARA[2]);
  });
  // El copete de lana.
  pieza(b, (q) =>
    modela(q, [bulto(...g(0, -5), 4.4, 3), bulto(...g(4, -4), 3, 2.4)], L, { luz: 0.1 }),
  );
  const ojo = p.ojo ?? 1;
  const e = g(4.4, 0.4);
  if (ojo > 0.2) {
    b.rect(Math.round(e[0]) - 1, Math.round(e[1]) - 1, 3, 2, ROCA[1][3]);
    b.rect(Math.round(e[0]), Math.round(e[1]) - 1, 1, 2, '#100808');
  } else
    b.line(Math.round(e[0]) - 1, Math.round(e[1]), Math.round(e[0]) + 1, Math.round(e[1]), CARA[3]);
  b.set(...g(11.6, 4.4), CARA[3]);
  b.line(
    ...(g(7, 7).map(Math.round) as [number, number]),
    ...(g(11, 7).map(Math.round) as [number, number]),
    CARA[0],
  );
  cuerno(b, g(-4.4, -2), ga, k, 0.04);
  // El vaho del morro.
  if (p.polvo !== undefined)
    for (let i = 0; i < 14; i++)
      b.rect(
        Math.round(X - 14 - azar(i * 3) * 16 * p.polvo),
        Math.round(suelo - 1 - azar(i * 5) * 9 * p.polvo),
        2,
        2,
        i % 3 ? '#b0a48c' : '#8c806c',
      );
  if (p.choque !== undefined)
    for (let i = 0; i < 10; i++) {
      const w = -PI * 0.7 + (i / 9) * PI * 1.4;
      const r = 5 + p.choque * 8;
      const [x, y] = [h[0] + 14 + Math.cos(w) * r, h[1] + 1 + Math.sin(w) * r];
      if (x < W - 5 && y < suelo)
        b.line(
          Math.round(x),
          Math.round(y),
          Math.round(x + Math.cos(w) * 3),
          Math.round(y + Math.sin(w) * 3),
          i % 2 ? '#fff8e0' : ROCA[k]![3],
        );
    }
  return b;
}

/** Panza arriba, con las cuatro patas tiesas. */
function tieso(k: number, u: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const L = LANA[k]!;
  const suelo = H - 2;
  const X = X0 - 4;
  const cy = suelo - 9 - (1 - u) * 6;
  const pata = (x: number, d: number, luz: number) =>
    pieza(b, (q) => {
      const z: Pt = [X + x + d, cy - 19];
      modela(q, tramo([X + x, cy - 5], z, 2.6, 1.7), CARA, { luz });
      q.poly(
        [
          [z[0] - 2, z[1] + 1],
          [z[0] + 2, z[1] + 1],
          [z[0] + 2, z[1] - 2],
          [z[0] - 2.6, z[1] - 2],
        ],
        '#0c0a10',
      );
    });
  pata(-5, 1, -0.1);
  pata(10, 3, -0.1);
  cuerno(b, [X + 23, suelo - 7], 2.4, k, -0.24, 0.8);
  pieza(b, (q) =>
    modela(
      q,
      [
        bulto(X, cy, 15, 8),
        ...Array.from({ length: 12 }, (_, i) =>
          bulto(
            X + Math.cos((i / 12) * PI * 2) * 12.5,
            cy + Math.sin((i / 12) * PI * 2) * 5,
            4.6,
            4,
          ),
        ),
        bulto(X + 13, cy + 1, 7, 7),
      ],
      L,
      {
        luz: 0.02,
        tex: (x, y) =>
          azar(Math.floor((x - X) / 3) * 7 + Math.floor((y - cy) / 3) * 5) > 0.8 ? -0.14 : 0,
      },
    ),
  );
  pata(-10, -3, 0.1);
  pata(5, 0, 0.1);
  const h: Pt = [X + 22, suelo - 6 - (1 - u) * 5];
  pieza(b, (q) => {
    modela(q, [bulto(h[0], h[1], 5.2, 4.8), ...tramo(h, [h[0] + 10, h[1] - 1], 4, 2.6)], CARA, {
      luz: 0.12,
    });
    q.poly(
      [
        [h[0] + 6, h[1] + 2],
        [h[0] + 13, h[1] + 5],
        [h[0] + 8, h[1] + 3.6],
      ],
      '#e06878',
    );
  });
  for (const [x, y] of [
    [3, -2],
    [5, 0],
    [5, -2],
    [3, 0],
    [4, -1],
  ] as const)
    b.set(h[0] + x, h[1] + y, '#f0e8d8');
  cuerno(b, [h[0] - 5, h[1]], 2.4, k, 0.04, 0.9);
  for (let y = suelo + 1; y < H; y++) for (let x = 0; x < W; x++) b.set(x, y, 0);
  return b;
}

export const carneroArt = porColor(2, (k) => {
  const a = (p: Pose) => carnero(p, k);
  return arte(
    'bestia',
    'carnero',
    {
      idle: vuelta(12, (t, i) => a({ t, dy: Math.sin(t) > 0.3 ? 1 : 0, ojo: i === 7 ? 0 : 1 })),
      windup: [
        a({ t: 1, dx: -1, cab: [18, -6], gacha: -0.15 }),
        a({
          t: 1.6,
          dx: -4,
          cab: [18, 2],
          gacha: 0.45,
          pies: [0, -5, 0, 4],
          alza: [0, 4, 0, 0],
          polvo: 0.4,
        }),
        a({ t: 2.2, dx: -6, dy: -1, cab: [18, 5], gacha: 0.7, pies: [-2, -7, -3, 3], polvo: 0.8 }),
        a({
          t: 2.6,
          dx: -7,
          dy: -1,
          cab: [18, 5],
          gacha: 0.75,
          pies: [-2, 3, -3, 3],
          alza: [0, 2, 0, 0],
          polvo: 1.1,
        }),
      ],
      strike: [
        a({
          t: 3,
          dx: 4,
          dy: 3,
          cab: [20, 3],
          gacha: 0.7,
          pies: [-7, 7, -8, 8],
          alza: [1, 4, 2, 5],
        }),
        a({
          t: 3.4,
          dx: 12,
          dy: 2,
          cab: [20, 2],
          gacha: 0.75,
          pies: [-8, 5, -9, 7],
          alza: [2, 0, 1, 0],
          choque: 0.3,
        }),
        a({ t: 3.8, dx: 11, cab: [18, 0], gacha: 0.5, pies: [-3, 3, -4, 4], choque: 0.9 }),
        a({ t: 4.2, dx: 5, cab: [18, -3], gacha: 0.1, pies: [2, -2, 2, -2], alza: [0, 1, 1, 0] }),
      ],
      hurt: [
        a({ t: 1, dx: -4, dy: 1, cab: [16, -9], gacha: -0.55, ojo: 0, pies: [3, 3, 2, 3] }),
        a({ t: 1.6, dx: -5, dy: -1, cab: [16, -5], gacha: -0.25, ojo: 0, pies: [3, 2, 2, 2] }),
        a({ t: 2.2, dx: -2, cab: [18, -4], gacha: -0.1 }),
      ],
      down: [
        a({ t: 1, dx: -4, dy: 1, cab: [16, -9], gacha: -0.55, ojo: 0, pies: [3, 3, 2, 3] }),
        a({ t: 1.6, dx: -5, dy: -4, cab: [16, 2], gacha: 0.3, ojo: 0, pies: [6, 7, 5, 8] }),
        tieso(k, 0),
        tieso(k, 0.7),
        tieso(k, 1),
      ],
    },
    aEscala(K, { foot: X0, chest: 20, span: 42 }),
  );
});
