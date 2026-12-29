/**
 * Arder (Beta): el fuego que lleva encima un muñeco mientras le dura la quemadura (`llamitas`: lenguas
 * cortas en la cabeza y la espalda) y el de la Dragona de Ceniza, que va siempre en llamas
 * (`entera`: solo adorno, no pierde vida) y con las brasas del cuerpo latiendo. Decidido en `tools/fuego.html`.
 */
import type { PixelBuffer } from '../../art/pixel';
import { unpack } from './luz';
import { sinTenir } from './pintar';
import { hash } from './tonos';
import { col, dot, eachEdge, eachSolid, origin, solid, type Spr } from './vfx-util';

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

/** Una lengua: ancha abajo, en punta arriba, que se mece. `tras`: por detrás de ese dibujo. */
function lengua(
  b: PixelBuffer,
  x: number,
  y: number,
  h: number,
  t: number,
  i: number,
  tras?: Spr,
): void {
  const [ox, oy] = tras ? origin(tras) : [0, 0];
  const alto = Math.max(1, Math.round(h * (0.65 + 0.35 * Math.sin(t * 11 + i * 2.3))));
  for (let k = 0; k <= alto; k++) {
    const u = k / alto;
    const ancho = Math.round((1 - u) * (h > 5 ? 1.6 : 0.6));
    const mece = Math.round(Math.sin(t * 9 + i + k * 0.7) * u * 1.4);
    for (let d = -ancho; d <= ancho; d++) {
      if (tras && solid(tras, x + d + mece - ox, y - k - oy)) continue;
      const borde = Math.abs(d) === ancho && ancho > 0 ? 2 : 0;
      dot(b, x + d + mece, y - k, LLAMA[Math.min(4, Math.floor(u * 3.2) + borde)]!);
    }
  }
}

/** Las ascuas del cuerpo, de casi apagada a viva. */
const ASCUA = ['#6b1a12', '#9d3514', '#d76420', '#f77622', '#feae34', '#fee761', '#fff1a8'].map(
  col,
);
/** Los píxeles de brasa de cada dibujo (los naranjas; ni el gris ni el ojo): 0, no; 1–3, lo viva. */
const brasas = new WeakMap<PixelBuffer, Uint8Array>();
function brasasDe(img: PixelBuffer): Uint8Array {
  let m = brasas.get(img);
  if (!m) {
    m = new Uint8Array(img.data.length);
    img.data.forEach((c, i) => {
      if (!(c >>> 24)) return;
      const [r, g, b] = unpack(c);
      if (r - b > 90 && g < r * 0.6) m![i] = r > 200 ? 3 : r > 170 ? 2 : 1;
    });
    brasas.set(img, m);
  }
  return m;
}

/**
 * Las brasas del cuerpo (la Dragona de Ceniza) laten por zonas, como un rescoldo al que le da el
 * aire, y de vez en cuando una chisporrotea. Brillan: van por encima de la luz.
 */
function rescoldo(b: PixelBuffer, s: Spr, t: number, f: number): void {
  const m = brasasDe(sinTenir(s.img));
  const w = s.img.w;
  eachSolid(s, (X, Y, u, v) => {
    const x = s.left ? w - 1 - u : u;
    const k = m[v * w + x]!;
    if (!k) return;
    const i = v * w + x;
    const zona = Math.sin(t * 2.1 + x * 0.21 + v * 0.13) + Math.sin(t * 1.3 - x * 0.09 + v * 0.24);
    const suya = Math.sin(t * (2.5 + hash(i) * 3) + hash(i + 7) * 6.28);
    const chispa = hash(i * 3 + Math.floor(t * 9) * 131) < 0.02 ? 2.5 : 0;
    const c = 0.4 + k * 0.7 + (zona * 0.75 + suya * 0.8) * f + chispa;
    b.set(X, Y, ASCUA[Math.max(0, Math.min(6, Math.round(c)))]!);
  });
}

export function drawFuego(b: PixelBuffer, { spr: s, t, f, seed, entera }: FxFuego): void {
  if (f <= 0) return;
  if (entera) rescoldo(b, s, t, f);
  const w = s.img.w;
  const arriba: [number, number][] = [];
  eachEdge(s, (x, y, up) => up && arriba.push([x, y]));
  if (!arriba.length) return;
  const [ox, oy] = origin(s);
  const n = Math.round((entera ? Math.max(7, w / 5) : Math.max(4, w / 7)) * 1.8);
  const alto = (entera ? 9 : 4) * f;
  for (let i = 0; i < n; i++) {
    // Cada una nace, crece, mengua y vuelve a salir en otro punto, a su ritmo.
    const q = t / (1.1 + hash(i + seed) * 0.9) + hash(i * 5 + seed);
    const vez = Math.floor(q);
    const u = q - vez;
    const k = Math.min(1, u / 0.3, (1 - u) / 0.4);
    const crece = k * k * (3 - 2 * k);
    // Su punto del cuerpo: una columna de su tramo y, en ella, el contorno o algo de más abajo.
    const X = ox + ((i + hash(vez * 17 + i * 3 + seed)) / n) * w;
    const alta = hash(vez * 29 + i * 7 + seed) < 0.6;
    const Y = oy + (alta ? 0 : hash(vez * 31 + i * 11) * s.img.h);
    let mejor: [number, number] | undefined;
    let d = Infinity;
    for (const p of arriba) {
      const e = Math.abs(p[0] - X) * 8 + Math.abs(p[1] - Y);
      if (e < d) [d, mejor] = [e, p];
    }
    const [x, y] = mejor!;
    // La que arde entera: en el contorno (aire por encima, también la cola bajo el ala), por
    // detrás y con la base metida en el cuerpo, que no se vea; las de dentro, delante.
    let fuera = !!entera;
    for (let v = y - oy - 1; fuera && v >= y - oy - 2; v--) fuera = !solid(s, x - ox, v);
    const h = (alto + (fuera ? 2 : 0)) * crece;
    if (h < 1) continue;
    if (fuera) lengua(b, x, y + 3, h, t, i + seed, s);
    else lengua(b, x, y + 1, h, t, i + seed);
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
