/**
 * El Tótem Parlanchín (encargos: «un culto de aficionados»; bosque y marismas): tres caras de madera
 * pintada, una encima de otra, y cada una va a lo suyo. Se separan y giran (el aviso) y caen dando
 * saltos. Al morir se desmonta y las tres se quedan discutiendo por el suelo.
 */
import type { PixelBuffer } from '../pixel';
import { Encogido, arte, azar, girado, pieza, porColor, tono, type Pt } from '../pinceles';
import { aEscala, cristal, vuelta } from './comun';

const W = 87;
const H = 70;
const X0 = 30;
/** Lo que encoge el dibujo entero, para que ande cerca de los demás corrientes. */
const K = 0.8;
const MADERA = [
  ['#22130c', '#4a2c18', '#7c4e2a', '#ac7842', '#d8a868'],
  ['#1a1c1c', '#363c3a', '#5c6660', '#8a958a', '#bcc4b4'],
] as const;
const TINTE = [
  [
    ['#8c2018', '#e04c30', '#ff9068'],
    ['#0c5c5c', '#20a49c', '#7ce8d4'],
    ['#8c5c0c', '#ecac24', '#ffe48c'],
  ],
  [
    ['#4c1c7c', '#8c48d0', '#c89cf8'],
    ['#6c1c40', '#d04470', '#ff9cb4'],
    ['#1c4c84', '#3c90dc', '#9cd4ff'],
  ],
] as const;

interface Bloque {
  x: number;
  y: number;
  a?: number;
  ojo?: number;
  boca?: number;
}
interface Pose {
  t?: number;
  /** De abajo arriba. */
  b: readonly [Bloque, Bloque, Bloque];
  polvo?: number;
}

const ALTO = [15, 14, 13];

function bloque(b: PixelBuffer, p: Bloque, i: number, k: number, t: number): void {
  const [M, T] = [MADERA[k]!, TINTE[k]![i]!];
  const suelo = H - 2;
  const o: Pt = [X0 + p.x, suelo - p.y - ALTO[i]! / 2];
  const a = p.a ?? 0;
  const g = girado(o, a);
  const [hw, hh] = [[11, 10, 9][i]!, ALTO[i]! / 2];
  const viva = (p.ojo ?? 1) > 0.2;
  const e = (x: number, y: number) => g(x, y);
  // Los adornos de detrás: orejas, alas o plumas.
  if (i === 1)
    for (const s of [-1, 1])
      pieza(b, (q) => {
        const u = Math.sin(t * 1 + 1) * 1.6;
        q.poly(
          [
            e(s * 8, -4),
            e(s * 17, -8 - u),
            e(s * 20, -4 - u),
            e(s * 16, 0),
            e(s * 18, 3),
            e(s * 8, 5),
          ],
          (x, y) =>
            tono([...T, '#ffffff'], 0.5 - (y - o[1]) * 0.05 + (s < 0 ? 0.1 : -0.1), x, y, 0.5),
        );
        for (const d of [12, 15])
          q.line(
            Math.round(e(s * 8, 0)[0]),
            Math.round(e(s * 8, 0)[1]),
            Math.round(e(s * d, -6 - u)[0]),
            Math.round(e(s * d, -6 - u)[1]),
            T[0],
          );
      });
  if (i === 2)
    for (const [x, d, l] of [
      [-5, -5, 9],
      [5, 5, 9],
      [0, 0, 13],
    ] as const)
      pieza(b, (q) => {
        cristal(
          q,
          e(x, -4),
          e(x + d + Math.sin(t + x) * 0.8, -6 - l),
          2.8,
          [...TINTE[k]![Math.abs(x) ? 0 : 1]!, '#ffffff'],
          0,
        );
      });
  if (i === 0)
    for (const s of [-1, 1])
      pieza(b, (q) =>
        q.poly([e(s * 9, -3), e(s * 15, -5), e(s * 15, 3), e(s * 9, 4)], T[s < 0 ? 1 : 0]),
      );
  // El tronco, con vetas y los cantos pintados.
  pieza(b, (q) => {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    for (let y = -14; y <= 14; y += 0.5)
      for (let x = -14; x <= 14; x += 0.5) {
        if (
          Math.abs(x) > hw ||
          Math.abs(y) > hh ||
          (Math.abs(x) > hw - 1.6 && Math.abs(y) > hh - 1.6)
        )
          continue;
        const X = Math.floor(o[0] + x * c - y * s);
        const Y = Math.floor(o[1] + x * s + y * c);
        const n = x / hw;
        const veta = (azar(Math.floor((x + 20 + Math.sin(y * 0.4 + i)) / 2) * 7 + i) - 0.5) * 0.24;
        const franja = Math.abs(y) > hh - 2.6;
        q.set(
          X,
          Y,
          franja
            ? T[n > 0.35 ? 0 : Math.floor((x + 40) / 3) % 2 ? 1 : 2]!
            : tono(M, 0.64 - n * 0.24 - n * n * 0.12 + veta, X, Y, 0.35),
        );
      }
  });
  // La cara. Cada una, la suya: gruñona abajo, pasmada en medio, risueña arriba.
  const ne = '#140a0c';
  const ojo = (x: number, y: number, r: number) => {
    const [ex, ey] = g(x, y);
    if (!viva) {
      for (const d of [-1.4, 0, 1.4]) {
        b.set(ex + d, ey + d, ne);
        b.set(ex - d, ey + d, ne);
      }
      return;
    }
    b.ellipse(ex, ey, r + 1.2, r + 1.2, T[0]);
    b.ellipse(ex, ey, r, r * Math.min(1, p.ojo ?? 1), '#fff8dc');
    b.rect(Math.round(ex + 0.4), Math.round(ey) - 1, 2, 2, ne);
  };
  const bo = p.boca ?? 0.3;
  const boca = (pts: readonly (readonly [number, number])[]) => {
    b.poly(
      pts.map(([x, y]) => g(x, y)),
      ne,
    );
  };
  const diente = (x: number, y: number, s: number) => {
    b.poly([g(x - 1.3, y), g(x + 1.3, y), g(x, y + s)], '#fff8dc');
  };
  if (i === 0) {
    ojo(-2.4, -2.4, 2);
    ojo(6, -2.4, 2);
    b.line(
      ...(g(-6, -6).map(Math.round) as [number, number]),
      ...(g(0.6, -4).map(Math.round) as [number, number]),
      ne,
    );
    b.line(
      ...(g(9.4, -6).map(Math.round) as [number, number]),
      ...(g(3.4, -4).map(Math.round) as [number, number]),
      ne,
    );
    boca([
      [-6, 2.4],
      [9, 2.4],
      [9.6, 3.4 + bo * 3],
      [-6.4, 3.4 + bo * 3],
    ]);
    for (const x of [-4, -0.6, 3, 6.6]) {
      diente(x, 2.4, 2.4);
      if (x < 5) diente(x + 1.8, 3.6 + bo * 3, -2.2);
    }
  } else if (i === 1) {
    ojo(-2, -2, 2.6);
    ojo(5.4, -2, 2.6);
    b.ellipse(...g(1.8, 3), 2.4, 1 + bo * 2.6, ne);
    pieza(b, (q) => q.poly([g(0, -2.4), g(3.6, -2.4), g(2, 1.6)], T[1]));
  } else {
    ojo(-1.6, -1.6, 1.8);
    ojo(4.6, -1.6, 1.8);
    boca([
      [-5, 0.8],
      [1.4, 2.4],
      [8, 0.8],
      [5.6, 2.6 + bo * 3.4],
      [1.4, 3.4 + bo * 3.4],
      [-2.8, 2.6 + bo * 3.4],
    ]);
    for (const x of [-2, 1.4, 4.8]) diente(x, 1.6 + (x === 1.4 ? 0.6 : 0), 1.8);
  }
}

function totem(p: Pose, k: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const suelo = H - 2;
  p.b.forEach((q, i) => bloque(b, q, i, k, p.t ?? 0));
  if (p.polvo !== undefined)
    for (let i = 0; i < 18; i++) {
      const x = X0 + 12 + (azar(i * 3) - 0.5) * (26 + p.polvo * 34);
      b.rect(
        Math.round(x),
        Math.round(suelo - 1 - azar(i * 5) * 9 * p.polvo),
        2,
        2,
        i % 3 ? '#b0a080' : MADERA[k]![2],
      );
    }
  return b;
}

export const totemArt = porColor(2, (k) => {
  const a = (p: Pose) => totem(p, k);
  /** En pie: `s` es lo que se separan. */
  const pila = (
    t: number,
    s: number,
    l: number,
    bo: readonly [number, number, number],
    dx = 0,
    ojo = 1,
  ): Pose => ({
    t,
    b: [
      { x: dx, y: 0, a: l * 0.1, boca: bo[0], ojo },
      { x: dx + l * 1.6, y: 14 + s, a: -l * 0.16, boca: bo[1], ojo },
      { x: dx + l * 3.4, y: 27 + s * 2, a: l * 0.24, boca: bo[2], ojo },
    ],
  });
  const suelto = (e: number): Pose => ({
    t: 1,
    b: [
      { x: -9, y: e * 3, a: -0.1 - e * 0.2, ojo: 0, boca: 0.2 },
      { x: 14, y: e * 9 + 1.6, a: 1.5 + e * 0.5, ojo: 0, boca: 0.8 },
      { x: 34 - e * 8, y: e * 16 + 1.4, a: 0.36 + e, ojo: 0, boca: 0.3 },
    ],
  });
  return arte(
    'grande',
    'totem',
    {
      // Hablan por turnos.
      idle: vuelta(12, (t, i) =>
        a({
          ...pila(t, Math.max(0, Math.sin(t)) * 1, Math.sin(t) * 0.35, [
            i % 6 < 2 ? 0.9 : 0.2,
            i % 6 === 2 || i % 6 === 3 ? 1 : 0.2,
            i % 6 > 3 ? 0.9 : 0.2,
          ]),
        }),
      ),
      windup: [
        a(pila(1, 0, -0.6, [0.4, 0.4, 0.4], -1)),
        a(pila(1.6, 3, -1.2, [0.8, 0.8, 0.8], -3)),
        a(pila(2.2, 6, -1.7, [1.1, 1.1, 1.1], -5)),
        a(pila(2.6, 6.6, -1.8, [1.2, 1.2, 1.2], -5)),
      ],
      strike: [
        a({
          t: 3,
          b: [
            { x: 0, y: 1, a: 0.1, boca: 0.8 },
            { x: 11, y: 20, a: 0.4, boca: 1 },
            { x: 24, y: 32, a: 0.7, boca: 1 },
          ],
        }),
        a({
          t: 3.4,
          b: [
            { x: 3, y: 0, a: 0.06, boca: 0.6 },
            { x: 16, y: 13, a: 0.6, boca: 1 },
            { x: 36, y: 3, a: 1.3, boca: 1 },
          ],
          polvo: 0.6,
        }),
        a({
          t: 3.8,
          b: [
            { x: 3, y: 0, boca: 0.4 },
            { x: 13, y: 14, a: 0.4, boca: 0.8 },
            { x: 34, y: 9, a: 0.9, boca: 0.7 },
          ],
          polvo: 1.1,
        }),
        a({
          t: 4.2,
          b: [
            { x: 1, y: 0, boca: 0.3 },
            { x: 5, y: 15, a: 0.1, boca: 0.5 },
            { x: 15, y: 29, a: 0.3, boca: 0.5 },
          ],
        }),
      ],
      hurt: [
        a(pila(1, 1.4, -2, [0.9, 0.9, 0.9], -4, 0)),
        a(pila(1.6, 0, 1.4, [0.5, 0.6, 0.5], -4, 0)),
        a(pila(2.2, 0, -0.5, [0.3, 0.3, 0.3], -2)),
      ],
      down: [
        a(pila(1, 1.4, -2, [0.9, 0.9, 0.9], -4, 0)),
        a({
          t: 1.6,
          b: [
            { x: -6, y: 0, a: -0.1, boca: 0.8, ojo: 0 },
            { x: 3, y: 16, a: 0.5, boca: 1, ojo: 0 },
            { x: 13, y: 29, a: 0.8, boca: 1, ojo: 0 },
          ],
        }),
        a({ ...suelto(1), polvo: 0.4 }),
        a({ ...suelto(0.25), polvo: 0.9 }),
        a(suelto(0)),
      ],
    },
    aEscala(K, { foot: X0, chest: 24, span: 26 }),
  );
});
