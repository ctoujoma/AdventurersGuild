/**
 * Arder (Beta): el fuego que lleva encima un muñeco mientras le dura la quemadura (`llamitas`: lenguas
 * cortas en la cabeza y la espalda) y el de la Dragona de Ceniza, que va siempre en llamas
 * (`entera`: solo adorno, no pierde vida). Decidido en `tools/fuego.html`.
 */
import type { PixelBuffer } from '../../art/pixel';
import { hash } from './tonos';
import { col, dot, eachEdge, type Spr } from './vfx-util';

export type FxFuego = {
  k: 'arde';
  spr: Spr;
  /** Segundos (las llamas se mecen con él). */
  t: number;
  /** Fuerza (0–1): al prender crece y al apagarse mengua. */
  f: number;
  seed: number;
  entera?: boolean;
};

/** De lo más caliente a lo que se apaga. */
const LLAMA = ['#fff1a8', '#fee761', '#feae34', '#f77622', '#e43b44'].map(col);
const HUMO = col('#5a6988');

/** Una lengua: ancha abajo, en punta arriba, que se mece. */
function lengua(b: PixelBuffer, x: number, y: number, h: number, t: number, i: number): void {
  const alto = Math.max(1, Math.round(h * (0.65 + 0.35 * Math.sin(t * 11 + i * 2.3))));
  for (let k = 0; k <= alto; k++) {
    const u = k / alto;
    const ancho = Math.round((1 - u) * (h > 5 ? 1.6 : 0.6));
    const mece = Math.round(Math.sin(t * 9 + i + k * 0.7) * u * 1.4);
    for (let d = -ancho; d <= ancho; d++) {
      const borde = Math.abs(d) === ancho && ancho > 0 ? 2 : 0;
      dot(b, x + d + mece, y - k, LLAMA[Math.min(4, Math.floor(u * 3.2) + borde)]!);
    }
  }
}

export function drawFuego(b: PixelBuffer, { spr: s, t, f, seed, entera }: FxFuego): void {
  if (f <= 0) return;
  const w = s.img.w;
  const arriba: [number, number][] = [];
  eachEdge(s, (x, y, up) => up && arriba.push([x, y]));
  if (!arriba.length) return;
  // Repartidas por lo que mira arriba (hombros, espalda, alas).
  const n = entera ? Math.max(7, Math.round(w / 5)) : Math.max(4, Math.round(w / 7));
  const alto = (entera ? 9 : 4) * f;
  for (let i = 0; i < n; i++) {
    const [x, y] = arriba[Math.floor(((i + 0.5) / n) * arriba.length)]!;
    lengua(b, x, y + 1, alto, t, i + seed);
  }
  // Las chispas, que suben y se vuelven humo.
  const chispas = Math.round((entera ? Math.max(12, w / 4) : 6) * f);
  for (let i = 0; i < chispas; i++) {
    const u = (t * (0.8 + hash(i + seed) * 0.5) + hash(i + 9)) % 1;
    const x = s.x + (hash(i + 3) - 0.5) * w * 0.8 + Math.sin(u * 6 + i) * 2;
    const y = s.feet - s.fy * (0.3 + hash(i + 5) * 0.6) - u * (entera ? 20 : 12);
    dot(b, x, y, u > 0.75 ? HUMO : LLAMA[Math.min(4, 1 + Math.floor(u * 5))]!);
  }
}
