/**
 * Los efectos de las maestrías de arma (`core/maestrias.ts`) en el visor: saltan cada tres o cuatro
 * golpes, así que son cortos, sin palabra ni aro en el suelo (eso es de los especiales, R3). Lo que
 * dura (sangrar, veneno, aturdido, arder) se ve como siempre; aquí, el momento en que salta y las tres
 * marcas que no existían: sin defensa, deslumbrado y presa marcada.
 */
import type { PixelBuffer } from '../../art/pixel';
import type { EfectoId } from '../../core/maestrias';
import { hash } from './tonos';
import type { Fx } from './vfx';
import { cabeza } from './vfx-jefes';
import { clamp01, col, dith, dot, type Spr } from './vfx-util';

export interface FxMaestria {
  k: 'maestria';
  que: 'tajo' | 'escudo' | 'sin_defensa' | 'chispas' | 'orbe' | 'destello' | 'ciego' | 'diana';
  x: number;
  y: number;
  /** El orbe: de dónde sale. */
  x0?: number;
  y0?: number;
  dir: number;
  /** De 0 a 1. */
  a: number;
  /** De lo más claro a lo más oscuro. */
  tonos: readonly string[];
  seed: number;
}

const ACERO = ['#ffffff', '#c0cbdc', '#8b9bb4', '#3a4466'];
const ORO = ['#ffffff', '#fee761', '#feae34', '#b86f50'];
const ROJO = ['#ffffff', '#f6757a', '#e43b44', '#a22633'];
const VERDE = ['#ffffff', '#b4e86a', '#63c74d', '#3e8948'];
const FUEGO = ['#ffffff', '#fee761', '#f77622', '#a22633'];
const MAGIA = ['#ffffff', '#c8f0ff', '#5ab4e0', '#3a5fb0'];

/** Lo que se ve al saltar (s) y lo que tarda el segundo puñal en llegar tras el primero. */
const SALTA = 0.5;
const SEGUNDO = 0.14;
/** Lo que se ve antes el tiro medido (s): la diana se cierra sobre el blanco. */
export const MEDIDO_ANTES = 0.35;

/** Lo que pone la maestría `m` a `s` segundos de saltar; `a`, a quién da (o cura). */
export function maestriaFx(
  m: { efecto: EfectoId; s?: number; seed: number },
  s: number,
  de: Spr,
  a: Spr,
  dir: number,
  /** El primero al que dio (el rebote sale de él). */
  antes?: Spr,
): Fx[] {
  const cx = (x: Spr) => x.x;
  const cy = (x: Spr) => x.feet - Math.round(Math.min(x.fy * 0.5, 16));
  // (Desde la cabeza que se ve: el dibujo puede traer hueco por arriba.)
  const alto = (x: Spr) => cabeza(x)[1] - 6;
  const u = s / SALTA;
  const fx: Fx[] = [];
  const pon = (
    que: FxMaestria['que'],
    x: number,
    y: number,
    k: number,
    tonos: readonly string[],
  ) => {
    if (k >= 0 && k < 1) fx.push({ k: 'maestria', que, x, y, dir, a: k, tonos, seed: m.seed });
  };
  const dura = s >= 0 && s < (m.s ?? 0);
  const estado = (e: 'aturdido' | 'sangrado' | 'veneno') =>
    dura && fx.push({ k: 'estado', estado: e, spr: a, t: s, seed: m.seed });
  switch (m.efecto) {
    case 'contraataque':
      // Para el golpe (chispa de acero delante de él) y lo devuelve.
      pon('chispas', cx(de) + dir * 6, cy(de), u, ACERO);
      pon('tajo', cx(a) - dir * 4, cy(a), (s - 0.08) / 0.34, ORO);
      break;
    case 'aturde':
      pon('chispas', cx(a), alto(a) + 6, u, ORO);
      estado('aturdido');
      break;
    case 'rompe':
      pon('escudo', cx(a) - dir * 5, cy(a), s / 0.7, ACERO);
      if (dura && s > 0.5) pon('sin_defensa', cx(a), alto(a), (s - 0.5) / (m.s! - 0.5), ACERO);
      break;
    case 'sangra':
      pon('tajo', cx(a), cy(a), u, ROJO);
      estado('sangrado');
      break;
    case 'doble':
      pon('tajo', cx(a), cy(a), (s - SEGUNDO) / 0.32, ACERO);
      break;
    case 'veneno':
      pon('tajo', cx(a), cy(a), (s - SEGUNDO) / 0.32, VERDE);
      if (s > SEGUNDO) estado('veneno');
      break;
    case 'brasa':
      pon('chispas', cx(a), cy(a), s / 0.7, FUEGO);
      break;
    case 'rebote': {
      const o = antes ?? a;
      const k = s / 0.32;
      if (k >= 0 && k < 1)
        fx.push({
          k: 'maestria',
          que: 'orbe',
          x: cx(a),
          y: cy(a),
          x0: cx(o),
          y0: cy(o),
          dir,
          a: k,
          tonos: MAGIA,
          seed: m.seed,
        });
      pon('chispas', cx(a), cy(a), (s - 0.32) / 0.4, MAGIA);
      break;
    }
    case 'cura':
      if (de !== a) {
        const k = s / 0.35;
        if (k >= 0 && k < 1)
          fx.push({
            k: 'maestria',
            que: 'orbe',
            x: cx(a),
            y: cy(a),
            x0: cx(de) + dir * 4,
            y0: cy(de) - 10,
            dir,
            a: k,
            tonos: VERDE,
            seed: m.seed,
          });
      }
      pon('chispas', cx(a), cy(a), (s - (de === a ? 0 : 0.35)) / 0.6, VERDE);
      break;
    case 'deslumbra':
      pon('destello', cx(a), alto(a) + 9, s / 0.45, ORO);
      if (dura && s > 0.4) pon('ciego', cx(a), alto(a) + 13, (s - 0.4) / (m.s! - 0.4), ORO);
      break;
    case 'medido':
      pon('diana', cx(a), cy(a), (s + MEDIDO_ANTES) / (MEDIDO_ANTES + 0.3), ORO);
      break;
    case 'marca':
      if (dura) pon('diana', cx(a), alto(a) - 1, 0.6 + 0.399 * (s / m.s!), ROJO);
      break;
  }
  return fx;
}

export function drawMaestria(b: PixelBuffer, f: FxMaestria): void {
  const c = f.tonos.map(col) as [number, number, number, number];
  const { a } = f;
  const fuera = clamp01((1 - a) / 0.4);
  const P = (x: number, y: number, v: number, k = 1) =>
    k >= 1 ? dot(b, x, y, v) : dith(b, x, y, v, k);
  switch (f.que) {
    case 'tajo': {
      // Al revés que el tajo de siempre: de abajo atrás a arriba adelante, recto y fino.
      const L = 9;
      const cab = clamp01(a / 0.45);
      const cola = clamp01((a - 0.35) / 0.65);
      for (let i = 0; i <= L * 2; i++) {
        const v = i / (L * 2);
        if (v > cab || v < cola) continue;
        const x = f.x + f.dir * (i - L);
        const y = f.y + L - i + Math.round(Math.sin(v * Math.PI) * -2);
        const g = Math.sin(v * Math.PI);
        if (g > 0.3) dot(b, x, y + 1, c[2]);
        if (g > 0.6) dot(b, x, y + 2, c[3]);
        dot(b, x, y, v > cab - 0.3 ? c[0] : c[1]);
      }
      break;
    }
    case 'escudo': {
      // El escudo del que se queda sin defensa: se parte en dos y las mitades caen.
      const abre = a < 0.25 ? 0 : (a - 0.25) / 0.75;
      const filas = ['1111111', '1222221', '1222221', '1222221', '.12221.', '..121..', '...1...'];
      filas.forEach((r, j) =>
        [...r].forEach((q, i) => {
          if (q === '.' || (abre > 0 && i === 3 - (j % 2))) return;
          const lado = i < 3 ? -1 : 1;
          const x = f.x + (i - 3) * 1 + lado * Math.round(abre * 7);
          const y = f.y - 4 + j + Math.round(abre * abre * 14 - Math.sin(abre * Math.PI) * 4);
          P(x, y, a < 0.18 ? c[0] : q === '1' ? c[3] : i < 3 ? c[1] : c[2], fuera);
        }),
      );
      break;
    }
    case 'sin_defensa': {
      // Un escudo pequeño, partido, sobre la cabeza; parpadea cuando se acaba.
      if (a > 0.75 && Math.floor(a * 40) % 2) return;
      const filas = ['33333.33', '3122.123', '312.1223', '.312.23.', '..3.23..', '...33...'];
      filas.forEach((r, j) =>
        [...r].forEach((q, i) => q !== '.' && dot(b, f.x - 4 + i, f.y - 5 + j, c[+q as 1 | 2 | 3])),
      );
      break;
    }
    case 'chispas': {
      const r = 2 + 9 * (1 - (1 - a) ** 2);
      if (a < 0.2) {
        for (let d = -3; d <= 3; d++) {
          dot(b, f.x + d, f.y, c[0]);
          dot(b, f.x, f.y + d, c[0]);
        }
      }
      for (let i = 0; i < 9; i++) {
        const an = (i / 9) * Math.PI * 2 + hash(f.seed + i) * 0.6;
        const k = 0.7 + hash(f.seed + i * 7) * 0.5;
        const x = f.x + Math.cos(an) * r * k;
        const y = f.y + Math.sin(an) * r * k * 0.8 + a * a * 5;
        P(x, y, c[a < 0.35 ? 1 : 2], fuera);
        P(x - Math.cos(an), y - Math.sin(an), c[a < 0.35 ? 2 : 3], fuera);
      }
      break;
    }
    case 'orbe': {
      const x0 = f.x0 ?? f.x;
      const y0 = f.y0 ?? f.y;
      // (Al mismo del que sale: da la vuelta por arriba.)
      const h = Math.abs(f.x - x0) < 4 ? 18 : 10;
      for (let i = 5; i >= 0; i--) {
        const v = a - i * 0.05;
        if (v < 0) continue;
        const x = x0 + (f.x - x0) * v;
        const y = y0 + (f.y - y0) * v - Math.sin(v * Math.PI) * h;
        if (i) P(x, y, c[i < 3 ? 2 : 3], 1 - i * 0.12);
        else {
          for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ] as const)
            dot(b, x + dx, y + dy, c[1]);
          dot(b, x, y, c[0]);
        }
      }
      break;
    }
    case 'destello': {
      const r = 4 + Math.round(9 * Math.sin(clamp01(a * 1.4) * Math.PI * 0.5));
      for (let i = 0; i < 8; i++) {
        const an = (i / 8) * Math.PI * 2;
        const l = i % 2 ? r * 0.6 : r;
        for (let d = Math.round(l * clamp01((a - 0.3) / 0.7)); d <= l; d++)
          P(f.x + Math.cos(an) * d, f.y + Math.sin(an) * d, c[d < l * 0.5 ? 0 : 1], fuera);
      }
      if (a < 0.35)
        for (let y = -3; y <= 3; y++)
          for (let x = -3; x <= 3; x++) if (x * x + y * y < 12) dot(b, f.x + x, f.y + y, c[0]);
      break;
    }
    case 'ciego': {
      // Luces que le bailan delante de los ojos.
      for (let i = 0; i < 4; i++) {
        const q = (a * 9 + i / 4) % 1;
        if (q > 0.6 || (a > 0.85 && i % 2)) continue;
        const x = f.x - 6 + i * 4;
        const y = f.y + (i % 2 ? 1 : -1) * 2;
        dot(b, x, y, c[0]);
        if (q > 0.12 && q < 0.45)
          for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ] as const)
            dot(b, x + dx, y + dy, c[1]);
      }
      break;
    }
    case 'diana': {
      // Se cierra sobre el blanco (hasta 0.54) y se queda; la de la presa marcada, ya cerrada.
      const r = Math.round(4 + 8 * (1 - clamp01(a / 0.54)));
      if (a > 0.92 && Math.floor(a * 200) % 2) return;
      for (const [sx, sy] of [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ] as const) {
        for (let d = 0; d < 3; d++) {
          dot(b, f.x + sx * r, f.y + sy * (r - d), c[2]);
          dot(b, f.x + sx * (r - d), f.y + sy * r, c[2]);
        }
        dot(b, f.x + sx * r, f.y + sy * r, c[1]);
      }
      dot(b, f.x, f.y, c[0]);
      dot(b, f.x + 1, f.y, c[1]);
      dot(b, f.x, f.y + 1, c[1]);
      break;
    }
  }
}

/** Su luz: la del fuego, la magia y el destello. */
export function luzMaestria(f: FxMaestria): { color: string; r: number; k: number } | null {
  const v = Math.max(0, 1 - f.a);
  if (f.que === 'destello') return { color: '#fff1a8', r: 52, k: v * 0.9 };
  if (f.que === 'orbe') return { color: f.tonos[1]!, r: 26, k: 0.5 };
  if (f.que === 'chispas') return { color: f.tonos[1]!, r: 30, k: v * 0.5 };
  return null;
}
