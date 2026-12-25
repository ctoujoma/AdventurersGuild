/**
 * El equipo sin dueño (ver `gearRoom` en furniture.ts): colgado en estantes de pared en la
 * armería y, lo que no cabe o no se puede colgar, en arcones apilados contra la pared.
 */
import { rackIcon } from '../../../art/items';
import { P } from '../../../art/palette';
import type { PixelBuffer } from '../../../art/pixel';
import { isBeta } from '../../../core/motor/beta';
import { planksV } from '../../paint';
import * as Prop from '../../props';
import type { GearView } from '../../scene';
import { W, WALL, at, worldW, type Thing } from './kit';

/** Huecos para colgar equipo en cada estante de la armería, por nivel (filas de tres). */
export const RACK_SLOTS = [0, 3, 6, 9] as const;
/** A qué altura del suelo va el estante (debajo caben los arcones). */
export const RACK_Y = 22;

/** Un color hacia otro (`c` y `a`, en el orden de `PixelBuffer`), tanto como `k`. */
function hacia(c: number, a: readonly [number, number, number], k: number): number {
  const m = (d: number, v: number) => Math.round(((c >>> d) & 0xff) * (1 - k) + v * k) << d;
  return (((c >>> 24) << 24) | m(16, a[2]) | m(8, a[1]) | m(0, a[0])) >>> 0;
}
const CLARO = [255, 222, 170] as const;
const MADERA = [122, 72, 50] as const;
const OSCURO = [20, 12, 28] as const;

/**
 * Cuelga un icono con cuerpo, sin gastar luces: su sombra en las tablas, el canto claro del lado de
 * la lámpara (`lado`: 1, a la derecha) y el oscuro del otro.
 */
function cuelga(b: PixelBuffer, icono: PixelBuffer, x: number, y: number, lado: 1 | -1): void {
  const lleno = (u: number, v: number) =>
    u >= 0 && v >= 0 && u < icono.w && v < icono.h && !!(icono.data[v * icono.w + u]! >>> 24);
  // El dibujo sin su contorno.
  const dentro = (u: number, v: number) =>
    lleno(u, v) && lleno(u - 1, v) && lleno(u + 1, v) && lleno(u, v - 1) && lleno(u, v + 1);
  const pinta = (X: number, Y: number, f: (c: number) => number) => {
    if (X < 0 || Y < 0 || X >= b.w || Y >= b.h) return;
    b.data[Y * b.w + X] = f(b.data[Y * b.w + X]!);
  };
  for (let v = 0; v < icono.h + 1; v++)
    for (let u = -1; u <= icono.w; u++)
      if (lleno(u + lado, v - 1)) pinta(x + u, y + v, (c) => hacia(c, OSCURO, 0.6));
  b.blit(icono, x, y);
  for (let v = 0; v < icono.h; v++)
    for (let u = 0; u < icono.w; u++) {
      if (!dentro(u, v)) continue;
      const luz = !dentro(u + lado, v) || !dentro(u, v - 1);
      const sombra = !dentro(u - lado, v) || !dentro(u, v + 1);
      if (luz && !sombra) pinta(x + u, y + v, (c) => hacia(c, CLARO, 0.7));
      else if (sombra && !luz) pinta(x + u, y + v, (c) => hacia(c, OSCURO, 0.35));
    }
}

/**
 * Estante de pared con el equipo colgado (con su rareza) y clavijas en los huecos libres. `lado`:
 * hacia dónde queda la lámpara (con Beta, el equipo lleva relieve).
 */
export function gearRack(items: readonly GearView[], slots: number, lado: 1 | -1 = 1): PixelBuffer {
  const cols = 3;
  const rows = Math.max(1, Math.ceil(slots / cols));
  const w = cols * 14 + 4;
  const h = rows * 15 + 4;
  return Prop.piece(w, h, (b) => {
    // Marco con remate y tablero de tablas oscuras.
    planksV(b, 1, 2, w - 2, h - 3, 'estante', [P.black, P.plum, P.bark, P.bark], 5);
    // Con Beta, las tablas más lisas y con la luz de la lámpara de ese lado: se ve la sombra del equipo.
    if (isBeta())
      for (let y = 2; y < h - 1; y++)
        for (let x = 1; x < w - 1; x++) {
          const cerca = (lado > 0 ? x : w - x) / w + (h - y) / h;
          const i = y * b.w + x;
          b.data[i] = hacia(b.data[i]!, MADERA, 0.3 + 0.2 * Math.round(cerca * 2));
        }
    b.rect(0, 0, w, 2, W[4]!);
    b.hline(0, 0, w, W[5]!);
    b.vline(0, 0, h, W[3]!);
    b.vline(w - 1, 0, h, W[2]!);
    b.hline(0, h - 1, w, W[2]!);
    for (let r = 0; r < rows; r++) {
      const y = 2 + r * 15 + 13;
      b.hline(1, y, w - 2, W[4]!);
      b.hline(1, y + 1, w - 2, W[2]!);
    }
    for (let i = 0; i < slots; i++) {
      const x = 2 + (i % cols) * 14;
      const y = 2 + Math.floor(i / cols) * 15;
      const it = items[i];
      // Dos clavijas por hueco (se ven cuando está vacío).
      b.set(x + 3, y + 3, W[5]!);
      b.set(x + 9, y + 3, W[5]!);
      if (!it) continue;
      const icono = rackIcon(it.icon, it.rarity, it.plus, it.hilo, it.unique);
      if (isBeta()) cuelga(b, icono, x + 1, y, lado);
      else b.blit(icono, x + 1, y);
    }
  });
}

/**
 * Arcones con el equipo que no se cuelga (uno por cada tres), en filas de hasta tres contra la
 * pared desde `x0` hacia `dir`, y una segunda fila encima.
 */
export function gearChests(n: number, x0: number, dir: 1 | -1, z = WALL): Thing[] {
  const count = Math.min(6, Math.ceil(n / 3));
  const step = worldW(Prop.chest(), z) + 1;
  return Array.from({ length: count }, (_, i) => {
    const row = i < 3 ? 0 : 1;
    const k = row ? i - 3 : i;
    return at(Prop.chest(), x0 + dir * (k * step + row * step * 0.5), z, row * 11);
  });
}
