/**
 * Los acechadores (usuario, 25 de diciembre; colores elegidos en la maqueta): el lobo pardo de cada
 * manada, el trasgo amarillento del cuchillo y el degollador de capa morada. Son los dibujos de los
 * suyos con otro tono (y el trasgo, con cuchillo en vez de garrote).
 */
import type { FoeId } from '../data/enemigos';
import { WEAPONS } from '../world/weapons';
import { putRot } from '../world/visor/pintar';
import { avispaArt, espectroArt, murcielagoArt } from './bichos';
import { contrabandistaArt, expFoeArt } from './expFoes';
import type { FoeArt } from './foes';
import { PixelBuffer } from './pixel';

/** Un color: el tono, la saturación y cuánta de su luz se queda. */
interface Tono {
  hue: number;
  sat: number;
  luz: number;
}

function hsl(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l - (c / 2) * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return [f(0), f(8), f(4)];
}

/** El dibujo con los píxeles que dice `si` pasados a ese color. */
function tinte(
  b: PixelBuffer,
  t: Tono,
  si: (r: number, g: number, b: number) => boolean,
): PixelBuffer {
  const out = b.clone();
  for (let i = 0; i < out.data.length; i++) {
    const c = out.data[i]!;
    if (!(c >>> 24)) continue;
    const [r, g, bl] = [c & 255, (c >> 8) & 255, (c >> 16) & 255];
    if (!si(r, g, bl)) continue;
    const l = (Math.max(r, g, bl) + Math.min(r, g, bl)) / 510;
    const [R, G, B] = hsl(t.hue, t.sat, Math.min(0.95, l * t.luz));
    out.data[i] = ((c >>> 24) << 24) | (B << 16) | (G << 8) | R;
  }
  return out;
}

/** El enemigo con todos sus fotogramas pasados por `f` (cada uno, una vez). */
function cada(a: FoeArt, f: (b: PixelBuffer) => PixelBuffer): FoeArt {
  const m = new Map<PixelBuffer, PixelBuffer>();
  const g = (b: PixelBuffer) => {
    let x = m.get(b);
    if (!x) m.set(b, (x = f(b)));
    return x;
  };
  const poses = Object.fromEntries(Object.entries(a.poses).map(([k, b]) => [k, g(b)]));
  const seq = Object.fromEntries(Object.entries(a.seq ?? {}).map(([k, bs]) => [k, bs!.map(g)]));
  return {
    ...a,
    poses: poses as FoeArt['poses'],
    seq,
    ...(a.downAlt ? { downAlt: a.downAlt.map((bs) => bs.map(g)) } : {}),
  };
}

/** El pelo (la boca y la sangre se quedan como están). */
const pelo = (r: number, g: number) => !(r > 115 && r > g * 1.8);
const verde = (r: number, g: number, b: number) => g > r + 6 && g > b;

/** Lo que se borra del garrote (x0, y0, x1, y1) y dónde y cómo va la hoja, en un fotograma. */
interface Corte {
  r: [number, number, number, number][];
  x: number;
  y: number;
  deg: number;
}
// prettier-ignore
const QUIETO: Corte = { r: [[25, 0, 31, 12], [26, 13, 31, 14]], x: 26, y: 12, deg: 25 };
// prettier-ignore
const CARGA: Corte[] = [
  { r: [[12, 0, 20, 5], [17, 6, 20, 6]], x: 21, y: 6, deg: -50 },
  { r: [[2, 3, 13, 5], [2, 6, 10, 6], [2, 7, 9, 8]], x: 14, y: 4, deg: -75 },
];
const PEGA: Corte[] = [
  { r: [[32, 4, 44, 16]], x: 32, y: 12, deg: 92 },
  { r: [[34, 7, 44, 17]], x: 34, y: 12, deg: 98 },
  { r: [[23, 13, 31, 22]], x: 23, y: 16, deg: 115 },
  { r: [[27, 10, 34, 18]], x: 27, y: 13, deg: 95 },
];
/** Las filas del calco de cada fotograma (los cortes se cuentan desde ellas, a ras de abajo). */
const FILAS = 22;
const FILAS_CARGA = [27, 25];

function conCuchillo(a: FoeArt): FoeArt {
  const pon = (src: PixelBuffer, c: Corte | undefined, filas = FILAS) => {
    if (!c) return src;
    const b = src.clone();
    const oy = src.h - filas;
    for (const [x0, y0, x1, y1] of c.r)
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) if (b.inside(x, y + oy)) b.clear(x, y + oy);
    const d = WEAPONS.daga;
    putRot(b, d.img, c.x, c.y + oy, d.px, d.py, c.deg);
    return b;
  };
  const s = a.seq!;
  const idle = s.idle!.map((b) => pon(b, QUIETO));
  const windup = s.windup!.map((b, i) => pon(b, CARGA[i], FILAS_CARGA[i]));
  const strike = s.strike!.map((b, i) => pon(b, PEGA[i]));
  return {
    ...a,
    seq: { ...s, idle, windup, strike },
    poses: {
      ...a.poses,
      idle: idle[0]!,
      idle2: idle[2]!,
      windup: windup[1]!,
      strike: strike[1]!,
    },
  };
}

const HACER: Partial<Record<FoeId, () => FoeArt>> = {
  lobo_acechador: () =>
    cada(expFoeArt('bosque', 0).art, (b) => tinte(b, { hue: 28, sat: 0.38, luz: 1 }, pelo)),
  lobo_gris_acechador: () =>
    cada(expFoeArt('sierra', 0).art, (b) => tinte(b, { hue: 32, sat: 0.3, luz: 1 }, pelo)),
  trasgo_cuchillero: () =>
    cada(conCuchillo(expFoeArt('sierra', 1).art), (b) =>
      tinte(b, { hue: 62, sat: 0.5, luz: 1.05 }, verde),
    ),
  degollador: () =>
    cada(contrabandistaArt(0), (b) => tinte(b, { hue: 275, sat: 0.35, luz: 0.8 }, verde)),
  // Los que vuelan, ya dibujados en su color: el rojizo y la naranja (solo ellos los llevan).
  murcielago_acechador: () => murcielagoArt(2),
  avispa_acechadora: () => avispaArt(1),
  // El espectro violeta no acecha: tira su rayo desde detrás.
  espectro_violeta: () => ({ ...espectroArt(1), rayo: true }),
};

const hechos = new Map<string, FoeArt>();

/** El dibujo de un acechador (o del espectro violeta) por su ficha (nada, si no lo es). */
export function acechadorArt(foe: string | undefined): FoeArt | undefined {
  const hacer = foe ? HACER[foe as FoeId] : undefined;
  if (!foe || !hacer) return undefined;
  let a = hechos.get(foe);
  if (!a) hechos.set(foe, (a = hacer()));
  return a;
}
