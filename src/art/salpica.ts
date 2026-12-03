/**
 * La salpicadura de un limo al caer de su salto (usuario, 3 de diciembre: «es como un salto hacia
 * adelante, debemos acompañar la animación con este movimiento, y los vfx»): gotas de su color que
 * saltan a los dos lados, caen y se quedan en el suelo un rato, y una mancha que se abre y se seca.
 * Como el aliento (`aliento.ts`), sin estado: del tiempo (`a`, 0–1) y una semilla. Sirve para la
 * tira (lienzo) y para el visor y el bestiario (PixelBuffer).
 */
import type { Mota } from './aliento';

function hash(n: number): number {
  const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return v - Math.floor(v);
}

export interface SalpicaOpts {
  /** Donde cae (centro) y la fila del suelo. */
  x: number;
  floor: number;
  a: number;
  seed: number;
  /** Sus colores, de oscuro a claro (el último, el brillo). */
  cols: readonly string[];
  /** Hacia dónde iba (±1): saltan más gotas hacia delante. */
  dir: number;
  /** Cuántas gotas. */
  n?: number;
}

export function salpicaMotas(o: SalpicaOpts): Mota[] {
  const { x, floor, a, seed, cols, dir } = o;
  if (a < 0 || a >= 1) return [];
  const out: Mota[] = [];
  const put = (px: number, py: number, c: string) =>
    out.push({ x: Math.round(px), y: Math.round(Math.min(floor, py)), c });
  const mid = cols[Math.floor(cols.length / 2)]!;
  const dark = cols[0]!;
  const light = cols[cols.length - 1]!;
  // La mancha: se abre deprisa y luego se seca (de los bordes adentro, en tramado).
  const open = Math.min(1, a / 0.15);
  const dry = a > 0.5 ? (a - 0.5) / 0.5 : 0;
  const half = Math.round(3 + open * 6);
  for (let j = -half; j <= half; j++) {
    const e = Math.abs(j) / half;
    if (hash(seed + j * 7.7) < dry * (0.4 + e)) continue;
    put(x + j, floor, e > 0.8 ? dark : mid);
    if (e < 0.6 && a < 0.6) put(x + j, floor - 1, e < 0.25 && a < 0.3 ? light : mid);
  }
  // Las gotas: cada una con su parábola; las de delante, más; en el suelo, quietas hasta secarse.
  const n = o.n ?? 24;
  for (let i = 0; i < n; i++) {
    const h1 = hash(seed * 3.1 + i * 5.3);
    const h2 = hash(seed * 1.9 + i * 9.7 + 1);
    const side = i % 3 === 0 ? -dir : dir;
    const vx = side * (10 + h1 * 22);
    const vy = -(30 + h2 * 25);
    const G = 90;
    const t = a * 0.9;
    let px = x + vx * t;
    let py = floor - 2 + vy * t + G * t * t;
    if (py >= floor) {
      // En el suelo: quieta donde cayó.
      const tl = (-vy + Math.sqrt(vy * vy + 8 * G)) / (2 * G);
      px = x + vx * tl;
      py = floor;
      if (a > 0.55 && hash(i * 13 + 3) < (a - 0.55) / 0.45) continue;
    }
    const c = i % 3 === 0 ? light : i % 2 ? mid : dark;
    put(px, py, c);
    // En el aire, de dos (alargadas por la caída); las gordas, también de ancho.
    if (py < floor) {
      put(px, py - 1, c);
      if (i % 3 === 0) put(px + 1, py, c);
    } else if (i % 2 === 0) put(px + 1, py, c);
  }
  return out;
}
