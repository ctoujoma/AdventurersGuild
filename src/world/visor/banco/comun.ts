/** Lo común a las muestras del banco: cómo se mueven y los dibujos que se repiten. */
import { P, darker } from '../../../art/palette';
import { PixelBuffer, toHex } from '../../../art/pixel';
import type { ColorR3 } from '../galeria';
import { CONTACTO, entre, suave, tramo } from '../gestos';
import { h, out, tono, velo, type Pieza } from '../piezas-fx';
import { putRot } from '../pintar';
import type { Fx } from '../vfx';
import type { EstadoR3 } from '../vfx-r3';
import { clamp01, col, dith, dot, eachEdge, eachSolid, type Spr } from '../vfx-util';
import { minionArt, saqueadorArt, trolArt } from '../../../art/expFoes';
import type { MinionKind } from '../../../data/rivales';
import type { Cuadro, Malo, Mov } from './escena';

export { CONTACTO, entre, suave, tramo };
export { cabeza, pecho, vaYVuelve } from '../gestos';

/** Lo que tarda en llegar el golpe que se para (s). */
export const PEGA = 0.25;

// ---------------- Quién sale ----------------
export const saq = (x = 0.66): Malo => ({ art: () => saqueadorArt(), x });
export const trol = (x = 0.7): Malo => ({ art: () => trolArt(), x });
export const bicho = (k: MinionKind, x = 0.66): Malo => ({ art: () => minionArt(k), x });

// ---------------- Cómo se mueven ----------------
export const tocado = (u: number, t0: number, d = 8, dura = 0.5): Mov =>
  entre(u, t0, t0 + dura)
    ? { foe: 'hurt', dx: Math.round(d * (1 - tramo(u, t0, t0 + dura)) ** 0.5) }
    : {};
/** El enemigo se lanza `corre` px y sale rebotado. */
export const embiste = (u: number, corre: number, rebota = 1, dura = 0.4): Mov => {
  if (u < PEGA)
    return { foe: 'strike', u: 0.2, dx: -Math.round(corre * tramo(u, 0.02, PEGA) ** 1.6) };
  const v = tramo(u, PEGA, PEGA + dura);
  return entre(u, PEGA, 1.05)
    ? { foe: 'hurt', dx: Math.round(-corre * (1 - suave(v)) + 9 * rebota * Math.sin(v * Math.PI)) }
    : {};
};
/** Llega, se queda `hasta` ese segundo (pegando o parado) y vuelve a su sitio. */
export const llegaYVuelve = (
  u: number,
  corre: number,
  hasta: number,
  foe: Mov['foe'] = 'strike',
): Mov =>
  u < hasta
    ? { foe, u: 0.5, dx: -Math.round(corre * tramo(u, 0.02, PEGA) ** 1.6) }
    : u < hasta + 0.35
      ? { foe: 'hurt', dx: -Math.round(corre * (1 - suave(tramo(u, hasta, hasta + 0.35)))) }
      : {};
export const suelta = (u: number): Mov => (u < PEGA ? { foe: 'strike', u: 0.4 } : {});

// ---------------- Efectos de siempre ----------------
export const golpe = (
  color: ColorR3,
  x: number,
  y: number,
  u: number,
  t0: number,
  big = false,
  seed = 3,
): Fx => ({ k: 'golpe', x, y, color, a: (u - t0) / 0.5, big, seed });
export const polvo = (c: Cuadro, x: number, t0: number, w = 14, d = 0.5): Fx => ({
  k: 'dust',
  x,
  y: c.floor,
  a: (c.u - t0) / d,
  w,
});
export const estado = (c: Cuadro, que: EstadoR3, spr: Spr, t0: number): Fx[] =>
  c.u > t0 ? [{ k: 'estado', estado: que, spr, t: c.u - t0, seed: 2 }] : [];
export const firma = (
  c: Cuadro,
  x: number,
  color: ColorR3,
  t0: number,
  d: number,
  rx = 10,
): Fx => ({
  k: 'firma',
  x,
  floor: c.floor,
  rx,
  color,
  a: (c.u - t0) / d,
});

// ---------------- Dibujos sueltos ----------------
/** Un dibujo por filas, con su contorno. */
export function dibujo(
  rows: readonly string[],
  pal: Record<string, string>,
  contorno = true,
): PixelBuffer {
  const b = new PixelBuffer(Math.max(...rows.map((r) => r.length)), rows.length);
  rows.forEach((r, y) =>
    [...r].forEach((q, x) => {
      const k = pal[q];
      if (k) b.set(x, y, k);
    }),
  );
  return contorno ? b.outlined((n) => darker(toHex(n), 3)) : b;
}
/** Lo pega por su centro, girado (grados) y, si se quiere, en espejo. */
export const pon = (
  b: PixelBuffer,
  img: PixelBuffer,
  x: number,
  y: number,
  deg = 0,
  left = false,
) => putRot(b, img, Math.round(x), Math.round(y), img.w >> 1, img.h >> 1, deg, left);

export function linea(
  b: PixelBuffer,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  c: number,
  k = 1,
): void {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= n; i++) dith(b, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c, k);
}

/** Un aro tumbado en el suelo, de radio `r`. */
export function aro(
  b: PixelBuffer,
  f: Pieza,
  x: number,
  r: number,
  k: number,
  i0 = 1,
  achata = 0.2,
): void {
  if (k <= 0 || r <= 0) return;
  for (let g = 0; g < 360; g += Math.max(1.5, 90 / r)) {
    const an = (g * Math.PI) / 180;
    const Y = f.floor + 1 + Math.sin(an) * r * achata;
    dith(b, x + Math.cos(an) * r, Y, tono(f, i0), k);
    dith(b, x + Math.cos(an) * (r - 1.2), Y, tono(f, i0 + 1.4), k * 0.7);
  }
}
/** La onda que se abre por el suelo (`t` de 0 a 1). */
export const onda = (b: PixelBuffer, f: Pieza, x: number, R: number, t: number): void => {
  if (t >= 0 && t < 1) aro(b, f, x, 4 + R * out(t), 1.3 - t, 0.6 + t * 2.4);
};
/** Un charco de luz (o de lo que sea) en el suelo. */
export function charco(b: PixelBuffer, f: Pieza, x: number, r: number, k: number, i0 = 2): void {
  const ry = Math.max(1.5, r * 0.2);
  for (let v = -ry; v <= ry; v++)
    for (let w = -r; w <= r; w++) {
      const d = Math.hypot(w / r, v / ry);
      if (d < 1) velo(b, x + w, f.floor + 1 + v, tono(f, i0 + d * 1.2), k * (1.1 - d * 0.5));
    }
}
/** Chispas que saltan y caen (`t`, en s). */
export function chispas(
  b: PixelBuffer,
  f: Pieza,
  x: number,
  y: number,
  t: number,
  n = 14,
  v = 34,
  g = 90,
): void {
  if (t < 0 || t > 0.8) return;
  for (let i = 0; i < n; i++) {
    if (t > 0.35 + 0.45 * h(f.seed, i + 5)) continue;
    const an = -Math.PI * (0.02 + 0.96 * h(f.seed, i));
    const s = v * (0.5 + 0.8 * h(f.seed, i + 30));
    const X = x + Math.cos(an) * s * t * 1.5;
    const Y = Math.min(f.floor + 1, y + Math.sin(an) * s * t * 1.5 + g * t * t);
    dot(b, X, Y, tono(f, t * 3.5));
    if (i % 3 === 0) dot(b, X - Math.cos(an), Y - Math.sin(an), tono(f, 2 + t * 2));
  }
}
/** Bocanadas redondas que crecen y se deshacen (`t` de 0 a 1). */
export function bocanadas(
  b: PixelBuffer,
  x: number,
  y: number,
  t: number,
  R: number,
  cols: readonly [string, string, string],
  n = 9,
  seed = 1,
  sube = 10,
): void {
  if (t < 0 || t >= 1) return;
  for (let i = 0; i < n; i++) {
    const an = h(seed, i) * Math.PI * 2;
    const q = R * (0.25 + 0.75 * h(seed, i + 20)) * out(t * 1.6);
    const X = x + Math.cos(an) * q;
    const Y = y + Math.sin(an) * q * 0.6 - t * sube * h(seed, i + 40);
    const r = (1.6 + 2.6 * h(seed, i + 60)) * (0.6 + out(t * 2) * 0.7);
    for (let v = -r; v <= r; v++)
      for (let w = -r; w <= r; w++) {
        const d = Math.hypot(v, w) / r;
        if (d > 1) continue;
        const luz = (-w - v * 1.4) / r;
        dith(
          b,
          X + w,
          Y + v,
          col(cols[luz > 0.5 ? 0 : luz > -0.4 ? 1 : 2]!),
          (1.1 - t * 1.1) * (d > 0.75 ? 0.5 : 0.95),
        );
      }
  }
}
export const HUMO = ['#f4f0f8', '#c0cbdc', '#8b9bb4'] as const;
export const TIERRA3 = ['#e0c49a', '#b08a5c', '#7c5a3c'] as const;
export const SOMBRA3 = ['#5a4a7c', '#3a2c58', '#201838'] as const;

/** La silueta de un muñeco hecha de luz (o de sombra), en otro sitio. */
export function silueta(b: PixelBuffer, s: Spr, f: Pieza, k: number, i0 = 1, i1 = 3.4): void {
  if (k <= 0) return;
  const H = s.img.h;
  eachSolid(s, (X, Y, _u, v) => dith(b, X, Y, tono(f, i0 + (v / H) * (i1 - i0)), k));
  eachEdge(s, (X, Y, up) => up && dith(b, X, Y, tono(f, 0), k * 0.8));
}
/** Un muñeco pegado en otro sitio, medio transparente (las imágenes del ilusionista). */
export function copia(b: PixelBuffer, s: Spr, k: number, f: Pieza): void {
  if (k <= 0) return;
  eachSolid(s, (X, Y, u, v) => {
    const c = s.img.data[v * s.img.w + (s.left ? s.img.w - 1 - u : u)]!;
    velo(b, X, Y, c, k);
  });
  eachEdge(s, (X, Y) => dith(b, X, Y, tono(f, 2), k * 0.55));
}
/** El contorno encendido de un muñeco. */
export const contorno = (b: PixelBuffer, s: Spr, f: Pieza, k: number): void => {
  if (k > 0) eachEdge(s, (X, Y, up) => dith(b, X, Y, tono(f, up ? 0.6 : 2), k * (up ? 1.2 : 0.75)));
};

/** Lo que tira el enemigo: una flecha (o un orbe), de `x0` a `x1` en `a` (0–1). */
export const tiroMalo = (x0: number, x1: number, y: number, a: number, orbe = false): Fx => ({
  k: 'bolt',
  what: orbe ? 'orbe' : 'flecha',
  x0,
  x1,
  y,
  a,
});
/** Motas que suben en torno a alguien. */
export function motas(
  b: PixelBuffer,
  f: Pieza,
  x: number,
  t: number,
  k: number,
  n = 10,
  ancho = 18,
  alto = 30,
): void {
  if (k <= 0) return;
  for (let i = 0; i < n; i++) {
    const z = (t * 0.8 + h(f.seed, i)) % 1;
    const X = x + (h(f.seed, i + 9) - 0.5) * ancho + Math.sin(t * 4 + i) * 1.5;
    dith(b, X, f.floor - z * alto, tono(f, z * 2.4), k * Math.sin(z * Math.PI) * 1.5);
    if (i % 2) dith(b, X, f.floor - z * alto - 1, tono(f, 1), k * Math.sin(z * Math.PI));
  }
}
/** Entra, se queda y se va. */
export const ventana = (u: number, a: number, b: number, e = 0.15) =>
  clamp01((u - a) / e) * clamp01((b - u) / e);
export const luzEn = (x: number, y: number, color: string, r: number, k: number) => [
  { x, y, color, r, k: clamp01(k) },
];
export { P };
