/**
 * El arma en la mano, en la pelea: el mismo dibujo que en su tarjeta (`art/items.ts`), girado. Las
 * de serie, los enemigos y lo de sin Beta siguen con los suyos (`weapons.ts`).
 *
 * El icono está en diagonal: aquí se dice por dónde se agarra, hacia dónde apunta y a qué tamaño
 * va. Para girarlo sin romper los píxeles se agranda por 8 con Scale2x (respeta los bordes) y se
 * recoge un punto por píxel, como RotSprite.
 */
import { itemIcon } from '../art/items';
import { PixelBuffer, alpha } from '../art/pixel';
import type { ArmaId } from '../core/armas';
import { deLeyenda } from '../core/hilos';
import type { Rarity } from '../core/model';
import { HILOS, LEYENDAS, type ArmaReal, type HiloId, type LeyendaId } from '../data/hilos';
import { idText } from '../textos';
import { manoDe } from './armaMano';
import { putRot } from './visor/pintar';
import { WEAPONS } from './weapons';

/** Agarre en el icono (16 × 16), giro que lo pone derecho (grados) y tamaño. */
const AGARRE: Readonly<Record<ArmaReal, { x: number; y: number; giro: number; k: number }>> = {
  espada: { x: 3.5, y: 11.5, giro: -45, k: 0.9 },
  punal: { x: 4, y: 11, giro: -45, k: 0.65 },
  hacha: { x: 4, y: 11, giro: -45, k: 0.9 },
  maza: { x: 4, y: 11, giro: -45, k: 0.85 },
  // El arco: apunta hacia su panza, arriba a la izquierda del icono.
  arco: { x: 4, y: 4, giro: 135, k: 0.9 },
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
const R = 22;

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

function girado(key: string, icono: () => PixelBuffer, arma: ArmaReal, deg: number): PixelBuffer {
  const g = Math.round(deg / 5) * 5;
  const k = `${key}:${g}`;
  const hit = girados.get(k);
  if (hit) return hit;
  let big = grandes.get(key);
  if (!big) grandes.set(key, (big = doble(doble(doble(icono())))));
  const m = AGARRE[arma];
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

/** Pega en (`x`, `y`) lo que lleva en la mano, girado `deg` (0: hacia arriba); con `left`, en espejo. */
export function pegaMano(
  b: PixelBuffer,
  h: ConMano,
  x: number,
  y: number,
  deg: number,
  left = false,
  map?: (c: number) => number,
): void {
  const { hilo, leyenda } = h;
  if (hilo || leyenda) {
    const arma = leyenda ? LEYENDAS[leyenda].arma : HILOS[hilo!].arma;
    const r = h.rareza ?? 0;
    const img = leyenda
      ? girado(leyenda, () => itemIcon('espada', 4, 0, idText(deLeyenda(leyenda).name)), arma, deg)
      : girado(`${hilo}:${r}`, () => itemIcon(hilo!, r), arma, deg);
    putRot(b, img, x, y, R, R, 0, left, map);
    return;
  }
  const id = manoDe(h);
  if (!id) return;
  const w = WEAPONS[id];
  putRot(b, w.img, x, y, w.px, w.py, deg, left, map);
}
