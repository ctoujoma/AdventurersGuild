/**
 * Los muñecos de paja de «Practicar», en el Palomar: los mismos dibujos de los héroes (así valen todos sus
 * gestos), con cabeza de saco, briznas que asoman, la banda del color de su clase y las armas de madera.
 */
import type { PixelBuffer } from '../pixel';

export const SACO = ['#5a4030', '#856048', '#b08a64', '#d2b088', '#ead2ac'] as const;
export const PAJA = ['#7a4a1e', '#a86a2c', '#d49a44', '#f0c668', '#fbe39a'] as const;
export const PALO = ['#3a2318', '#5c3a26', '#80522f', '#a6713f', '#c9965a'] as const;
const HILO = '#2e1c16';

/** Las semillas de los muñecos empiezan así (`generateLook`): su cara no sale al azar. */
export const SEMILLA_PAJA = 'muneco-de-paja';

/** Las tintas del sprite: todo de paja, con la banda del color de su clase (`tela`). */
export const tintasPaja = (tela: { field: string; dark: string }): Record<string, string> => ({
  x: SACO[3],
  X: SACO[1],
  q: PAJA[3],
  Q: PAJA[1],
  c: PAJA[3],
  C: PAJA[2],
  p: PAJA[2],
  P: PAJA[1],
  a: tela.field,
  A: tela.dark,
  o: SACO[2],
  O: SACO[1],
  m: PALO[3],
  M: PALO[4],
  v: PALO[2],
  V: PALO[3],
});

/** Lo de madera: cada tono de un arma, al suyo del palo. */
export function deMadera(c: number): number {
  if (!(c >>> 24)) return c;
  const l = ((c & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + ((c >> 16) & 255) * 0.11) / 255;
  const h = PALO[Math.max(0, Math.min(4, Math.floor(l * 5.4)))]!;
  const n = parseInt(h.slice(1), 16);
  return ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
}

type Punto = readonly [number, number, number];
/** De perfil (sin el cabeceo): briznas del cuello, del puño y del bajo. `y`, desde la cabeza. */
const BRIZNAS_LADO: readonly Punto[] = [
  [5, 10, 3],
  [7, 10, 4],
  [9, 10, 3],
  [11, 10, 2],
  [6, 11, 2],
  [10, 11, 3],
  [4, 17, 3],
  [6, 17, 2],
  [8, 17, 4],
  [11, 17, 3],
];
const BRIZNAS_FRENTE: readonly Punto[] = [
  [4, 10, 3],
  [6, 10, 4],
  [8, 10, 3],
  [10, 10, 4],
  [11, 10, 2],
  [5, 11, 2],
  [9, 11, 3],
  [2, 14, 4],
  [3, 14, 2],
  [12, 14, 3],
  [13, 14, 4],
  [4, 16, 3],
  [6, 16, 2],
  [9, 16, 4],
  [11, 16, 3],
];

export function pajaLado(b: PixelBuffer, y0: number): void {
  // La boca, puntadas; los ojos (de siempre), dos botones.
  b.set(9, y0 + 8, SACO[0]);
  b.set(11, y0 + 8, SACO[0]);
  briznas(b, BRIZNAS_LADO, y0);
}
export function pajaFrente(b: PixelBuffer, y0: number): void {
  for (const x of [6, 7, 8, 9]) b.set(x, y0 + 7, SACO[3]);
  for (const x of [5, 7, 8, 10]) b.set(x, y0 + 8, SACO[0]);
  briznas(b, BRIZNAS_FRENTE, y0);
}
function briznas(b: PixelBuffer, xs: readonly Punto[], y0: number) {
  for (const [x, y, c] of xs) b.set(x, y0 + y, PAJA[c]!);
}

/** El retrato: la cabeza, un saco redondo atado al cuello, con botones por ojos y la boca cosida. */
export function pajaCara(b: PixelBuffer, top: number): void {
  const p = (x: number, y: number, c: string) => b.set(x, y + top, c);
  const [cx, cy, rx, ry] = [19, 19.5, 9.6, 11];
  for (let y = 7; y <= 31; y++)
    for (let x = 7; x <= 30; x++) {
      const [i, j] = [(x - cx) / rx, (y - cy) / (y > cy ? ry - 0.5 : ry)];
      const d = i * i + j * j;
      if (d > 1) {
        // Fuera del saco no queda nada de la cara de debajo (la oreja, la barbilla).
        if (y > 12 && y < 31 && (d < 1.75 || x > 27)) b.clear(x, y + top);
        continue;
      }
      const luz = -i * 0.8 - j * 0.9 - d * 0.7 + (((x + y) & 1) - 0.5) * 0.3;
      p(x, y, SACO[Math.max(1, Math.min(4, Math.round(luz * 1.5 + 2.9)))]!);
    }
  // Los botones, distintos: uno rojo y grande; el otro, azul y pequeño.
  for (const [x0, g, c, c2] of [
    [12, 5, '#a83038', '#d84a48'],
    [21, 4, '#3a4466', '#5a6988'],
  ] as const) {
    const y0 = 21 - g;
    for (let y = 0; y < g; y++)
      for (let x = 0; x < g; x++) {
        if ((x === 0 || x === g - 1) && (y === 0 || y === g - 1)) continue;
        const borde = x === 0 || y === 0 || x === g - 1 || y === g - 1;
        p(x0 + x, y0 + y, borde ? (y === 0 ? c2 : c) : c2);
      }
    p(x0 + 1, y0 + 1, HILO);
    p(x0 + g - 2, y0 + g - 2, HILO);
  }
  // La boca, una sonrisa a puntadas.
  for (let x = 13; x <= 24; x++) {
    const y = 26 - (Math.abs(x - 18.5) > 4 ? 1 : 0);
    p(x, y, SACO[0]);
    if (x % 3 === 1) {
      p(x, y - 1, HILO);
      p(x, y + 1, HILO);
    }
  }
  // Un remiendo en la mejilla y la cuerda del cuello, con su paja.
  for (let y = 22; y < 25; y++) p(27 - (y - 22), y, HILO);
  for (let x = 12; x < 27; x++) {
    p(x, 30, x % 3 ? PALO[4] : PALO[2]);
    p(x, 31, x % 3 ? PALO[3] : PALO[1]);
    p(x, 32, PAJA[1 + ((x * 5) % 4)]!);
    p(x, 33, PAJA[(x * 7) % 5]!);
    if (x % 3) p(x, 34, PAJA[1 + ((x * 3) % 3)]!);
    if (x % 4 === 1) p(x, 35, PAJA[2]);
  }
}
