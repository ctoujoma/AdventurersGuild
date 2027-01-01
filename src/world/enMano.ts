/**
 * El arma en la mano, en la pelea: el mismo dibujo que en su tarjeta (`art/items.ts`), girado. Las
 * de serie, los enemigos y lo de sin Beta siguen con los suyos (`weapons.ts`).
 *
 * El icono está en diagonal: aquí se dice por dónde se agarra, hacia dónde apunta y a qué tamaño
 * va. Para girarlo sin romper los píxeles se agranda por 8 con Scale2x (respeta los bordes) y se
 * recoge un punto por píxel, como RotSprite.
 */
import { arcoSinCuerda, itemIcon } from '../art/items';
import { PixelBuffer, alpha, rgba } from '../art/pixel';
import type { ArmaId } from '../core/armas';
import { deLeyenda } from '../core/hilos';
import type { Rarity } from '../core/model';
import { HILOS, LEYENDAS, type ArmaReal, type HiloId, type LeyendaId } from '../data/hilos';
import { P } from '../art/palette';
import { idText } from '../textos';
import { manoDe } from './armaMano';
import { putRot } from './visor/pintar';
import { WEAPONS, type WeaponId } from './weapons';
import { HAND, type FightPose } from '../art/heroes/hero';
import { isBeta } from '../core/motor/beta';

/** Agarre en el icono (16 × 16), giro que lo pone derecho (grados) y tamaño. */
export interface Agarre {
  x: number;
  y: number;
  giro: number;
  k: number;
}
export const AGARRE: Readonly<Record<ArmaReal, Agarre>> = {
  espada: { x: 3.5, y: 11.5, giro: -45, k: 0.9 },
  punal: { x: 4, y: 11, giro: -45, k: 0.65 },
  hacha: { x: 4, y: 11, giro: -45, k: 0.9 },
  maza: { x: 4, y: 11, giro: -45, k: 0.85 },
  // El arco: apunta hacia su panza, arriba a la izquierda del icono.
  arco: { x: 4, y: 4, giro: 135, k: 0.75 },
  baculo: { x: 6.5, y: 8.5, giro: -45, k: 1.1 },
  varita: { x: 4.5, y: 10.5, giro: -45, k: 0.65 },
};

export interface ConMano {
  cls: string;
  arma?: ArmaId;
  hilo?: HiloId;
  rareza?: Rarity;
  leyenda?: LeyendaId;
}

/** Scale2x: agranda al doble respetando los bordes. */
function doble(s: PixelBuffer): PixelBuffer {
  const o = new PixelBuffer(s.w * 2, s.h * 2);
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++) {
      const p = s.get(x, y);
      const a = s.get(x, y - 1);
      const d = s.get(x, y + 1);
      const c = s.get(x - 1, y);
      const b = s.get(x + 1, y);
      const i = y * 2 * o.w + x * 2;
      o.data[i] = c === a && c !== d && a !== b ? a : p;
      o.data[i + 1] = a === b && a !== c && b !== d ? b : p;
      o.data[i + o.w] = d === c && d !== b && c !== a ? c : p;
      o.data[i + o.w + 1] = b === d && b !== a && d !== c ? b : p;
    }
  return o;
}

const grandes = new Map<string, PixelBuffer>();
/** Los girados, por arma y ángulo: el agarre queda en el centro. */
const girados = new Map<string, PixelBuffer>();
/** Medio lado de los girados (px). */
export const R = 22;

/** Cada píxel se mira en nueve puntos. */
const TERCIOS = [-1 / 3, 0, 1 / 3];
const claridad = (c: number) => (c & 255) + ((c >> 8) & 255) + ((c >> 16) & 255);
/** El color más claro que ocupe un tercio: una hoja de un píxel no se pierde en su contorno. */
function elige(cs: readonly number[]): number {
  const n = new Map<number, number>();
  for (const c of cs) n.set(c, (n.get(c) ?? 0) + 1);
  const orden = [...n].sort((a, z) => z[1] - a[1]);
  const claros = orden.filter(([, k]) => k >= 3).sort((a, z) => claridad(z[0]) - claridad(a[0]));
  return (claros[0] ?? orden[0]!)[0];
}

/** Un icono girado por su agarre, que queda en el centro (también, los del banco de muestras). */
export function girado(key: string, icono: () => PixelBuffer, m: Agarre, deg: number): PixelBuffer {
  const g = Math.round(deg / 5) * 5;
  const k = `${key}:${g}`;
  const hit = girados.get(k);
  if (hit) return hit;
  let big = grandes.get(key);
  if (!big) grandes.set(key, (big = doble(doble(doble(icono())))));
  const a = ((g + m.giro) * Math.PI) / 180;
  const cos = Math.cos(a) / m.k;
  const sin = Math.sin(a) / m.k;
  const o = new PixelBuffer(R * 2 + 1, R * 2 + 1);
  for (let y = -R; y <= R; y++)
    for (let x = -R; x <= R; x++) {
      const vistos: number[] = [];
      for (const v of TERCIOS)
        for (const u of TERCIOS) {
          const sx = Math.floor((m.x + 0.5 + (x + u) * cos + (y + v) * sin) * 8);
          const sy = Math.floor((m.y + 0.5 - (x + u) * sin + (y + v) * cos) * 8);
          const c = big.get(sx, sy);
          if (alpha(c)) vistos.push(c);
        }
      if (vistos.length >= 4) o.data[(y + R) * o.w + x + R] = elige(vistos);
    }
  girados.set(k, o);
  return o;
}

/** El báculo (Beta) va derecho: se levanta y se inclina hacia delante, sin echarse atrás. */
const BACULO: Readonly<Record<FightPose, number>> = {
  ready: 12,
  windup: -5,
  strike: 40,
  up: 5,
  thrust: 55,
};

/** La postura con lo que lleva: con el báculo (Beta), coge impulso alzándolo. */
export const posturaDe = (wid: WeaponId | null, pose: FightPose): FightPose =>
  wid === 'baston' && pose === 'windup' && isBeta() ? 'up' : pose;

/** El ángulo de lo que lleva en cada postura: el arco, bajo mientras espera y al frente al tirar. */
export function giroDe(
  wid: WeaponId,
  pose: FightPose,
  swing: Readonly<Record<FightPose, number>>,
): number {
  if (wid === 'arco') return isBeta() && pose === 'ready' ? 35 : 0;
  if (wid === 'baston' && isBeta()) return BACULO[pose];
  return swing[pose];
}

/** El arco al disparar: cuánto se tensa (0–1), si lleva la flecha puesta y la mano que tira. */
export interface Tiro {
  tensa: number;
  flecha?: boolean;
  /** El color de la mano que tira de la cuerda. */
  piel?: number;
}

/** El tiro de un héroe pintado en `img`: la mano que tira, del color de la suya. */
export const tiroDe = (img: PixelBuffer, tensa = 0): Tiro => ({
  tensa,
  flecha: tensa > 0,
  piel: img.get(HAND.thrust.x - 1, HAND.thrust.y),
});

const CUERDA: Partial<Record<LeyendaId, string>> = {
  arco_de_la_luna_vieja: P.cyan,
  arco_de_los_dos_vientos: P.white,
};

/** El arco, con su cuerda y su flecha: `deg` 0 apunta al frente. */
function pegaArco(
  b: PixelBuffer,
  h: ConMano,
  x: number,
  y: number,
  deg: number,
  left: boolean,
  map: ((c: number) => number) | undefined,
  { tensa, flecha, piel }: Tiro,
): void {
  const { leyenda } = h;
  // El de serie (Beta) lleva el dibujo del Arco largo común.
  const hilo = h.hilo ?? 'arco_largo';
  const r = h.rareza ?? 0;
  const key = leyenda ?? `${hilo}:${r}`;
  const icono = () =>
    arcoSinCuerda(leyenda ? idText(deLeyenda(leyenda).name) : hilo, leyenda ? 4 : r);
  putRot(b, girado(key, icono, AGARRE.arco, deg), x, y, R, R, 0, left, map);
  const { k } = AGARRE.arco;
  const a = (deg * Math.PI) / 180;
  /** Un punto a `f` px por delante del agarre y `u` por encima. */
  const pon = (f: number, u: number, c: number) =>
    b.set(
      Math.round(x + (left ? -1 : 1) * (f * Math.cos(a) + u * Math.sin(a))),
      Math.round(y + f * Math.sin(a) - u * Math.cos(a)),
      map ? map(c) : c,
    );
  // De punta a punta, pasando por donde tira la mano.
  const atras = -4 * Math.SQRT2 * k;
  const alto = Math.round(5.5 * Math.SQRT2 * k);
  const mano = atras - tensa * 4;
  const cuerda = rgba((leyenda && CUERDA[leyenda]) || P.mist);
  for (let u = -alto; u <= alto; u++) pon(mano + (atras - mano) * (Math.abs(u) / alto), u, cuerda);
  if (flecha) {
    const punta = Math.max(mano + 11, 3);
    for (let f = mano; f < punta; f++) pon(f, 0, rgba(P.sand));
    pon(punta, 0, rgba(P.white));
    for (const s of [-1, 1]) {
      pon(punta - 1, s, rgba(P.mist));
      pon(mano + 1, s, rgba(P.white));
    }
  }
  // (La mano ya viene con la luz puesta.)
  if (piel && tensa > 0.1)
    for (const u of [0, 1])
      b.set(
        Math.round(x + (left ? -1 : 1) * ((mano - 1) * Math.cos(a) + u * Math.sin(a))),
        Math.round(y + (mano - 1) * Math.sin(a) - u * Math.cos(a)),
        piel,
      );
}

/** Pega en (`x`, `y`) lo que lleva en la mano, girado `deg` (0: hacia arriba); con `left`, en espejo. */
export function pegaMano(
  b: PixelBuffer,
  h: ConMano,
  x: number,
  y: number,
  deg: number,
  left = false,
  map?: (c: number) => number,
  tiro: Tiro = { tensa: 0 },
): void {
  const { hilo, leyenda } = h;
  const cual = leyenda ? LEYENDAS[leyenda].arma : hilo ? HILOS[hilo].arma : h.arma;
  if (cual === 'arco') return pegaArco(b, h, x, y, deg, left, map, tiro);
  if (hilo || leyenda) {
    const arma = leyenda ? LEYENDAS[leyenda].arma : HILOS[hilo!].arma;
    const r = h.rareza ?? 0;
    const img = leyenda
      ? girado(
          leyenda,
          () => itemIcon('espada', 4, 0, idText(deLeyenda(leyenda).name)),
          AGARRE[arma],
          deg,
        )
      : girado(`${hilo}:${r}`, () => itemIcon(hilo!, r), AGARRE[arma], deg);
    putRot(b, img, x, y, R, R, 0, left, map);
    return;
  }
  const id = manoDe(h);
  if (!id) return;
  const w = WEAPONS[id];
  putRot(b, w.img, x, y, w.px, w.py, deg, left, map);
}
