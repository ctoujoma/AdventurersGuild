/**
 * Las telas que solo salen al pintar una sala: sin tema de color, `pintura` no da tonos y la sala
 * se queda como siempre; con él, cada una pone la suya además de la cenefa. Así se nota aunque
 * el color elegido se parezca al que ya tenía.
 */
import { P } from '../../../art/palette';
import type { PixelBuffer } from '../../../art/pixel';
import type { Room } from '../../../core/model';
import { TINTS } from '../../../data/custom';
import { FLOOR_D, bx, type Cell } from './kit';
import { tintOf, type Cloth } from './tintes';

/** Los tonos con que está pintada la sala, si lo está. */
export function pintura(room: Room): Cloth | undefined {
  const t = tintOf(room);
  return t && TINTS[t].ramp;
}

/** Tono de una tela con pliegues, según la columna desde su borde. */
const pliegue = (k: number, c: Cloth) => (k % 4 === 1 ? c[2] : k % 4 === 3 ? c[0] : c[1]);

/** Alfombra a lo largo de la sala, con dos filetes de oro y flecos en las puntas. */
export function alfombraLarga(b: PixelBuffer, c: Cloth, y0 = 7, h = FLOOR_D - 14): void {
  const w = b.w - 12;
  b.rect(6, y0, w, h, c[0]);
  b.rect(7, y0 + 1, w - 2, h - 2, P.gold);
  b.rect(8, y0 + 2, w - 4, h - 4, c[1]);
  const y = y0 + Math.floor(h / 2);
  for (let x = 14; x < w; x += 10) {
    b.rect(x, y, 3, 1, c[2]);
    b.set(x + 1, y - 1, P.gold);
    b.set(x + 1, y + 1, P.gold);
  }
  for (let k = y0 + 1; k < y0 + h - 1; k += 2) {
    b.set(5, k, P.sand);
    b.set(6 + w, k, P.sand);
  }
}

/** Estera a lo largo, lisa y con costuras (para las salas de faena). */
export function estera(b: PixelBuffer, c: Cloth): void {
  const w = b.w - 12;
  const h = FLOOR_D - 15;
  b.rect(6, 8, w, h, c[0]);
  b.rect(7, 9, w - 2, h - 2, c[1]);
  for (let x = 13; x < w; x += 7) b.vline(x, 9, h - 2, c[0]);
  b.hline(7, 9, w - 2, c[2]);
}

/** Una alfombra redonda en cada hueco de la sala, con su aro de oro y una estrella. */
export function alfombrasRedondas(b: PixelBuffer, cells: Cell[], c: Cloth): void {
  for (const s of cells) {
    const x = Math.round((s.x0 + s.x1) / 2);
    const y = FLOOR_D / 2;
    b.ellipse(x, y, 30, 11, c[0]);
    b.ellipse(x, y, 28, 10, P.gold);
    b.ellipse(x, y, 26, 9, c[1]);
    b.ellipse(x, y, 16, 5.5, c[2]);
    b.ellipse(x, y, 14, 4.5, c[1]);
    b.hline(x - 8, y, 17, P.gold);
    b.vline(x, y - 3, 7, P.gold);
  }
}

/** Cortinillas en cada ventana: su barra, la cenefa de arriba y un paño a cada lado. */
export function cortinillas(b: PixelBuffer, cells: Cell[], c: Cloth): void {
  for (const s of cells) {
    if (!s.glass) continue;
    const x0 = bx(s.win) - 11;
    for (let k = 0; k < 22; k++) {
      const lado = Math.min(k, 21 - k);
      // Recogidas hacia los lados: más largas cuanto más afuera.
      const hasta = lado < 5 ? 32 - lado : 17 + (k % 3 === 1 ? 1 : 0);
      for (let y = 12; y <= hasta; y++) b.set(x0 + k, y, y === hasta ? c[3] : pliegue(k, c));
    }
    b.hline(x0 - 1, 11, 24, P.oak);
    b.set(x0 - 2, 11, P.gold);
    b.set(x0 + 23, 11, P.gold);
  }
}

/** Estandarte colgado de su vara, acabado en pico, con una lista de oro. */
export function estandarte(b: PixelBuffer, x: number, y: number, c: Cloth, h = 20): void {
  b.hline(x - 7, y, 15, P.oak);
  b.set(x - 7, y, P.gold);
  b.set(x + 7, y, P.gold);
  for (let k = -5; k <= 5; k++) {
    const hasta = y + h - Math.abs(k);
    for (let j = y + 1; j <= hasta; j++)
      b.set(
        x + k,
        j,
        j === hasta ? P.gold : Math.abs(k) === 5 ? c[0] : Math.abs(k) < 2 ? c[2] : c[1],
      );
  }
}

/** Paño colgado en la pared (de `x0`, `w` de ancho), ribeteado de oro y con flecos. */
export function pano(b: PixelBuffer, x0: number, y0: number, w: number, h: number, c: Cloth): void {
  b.rect(x0, y0, w, h, c[0]);
  b.rect(x0 + 1, y0 + 1, w - 2, h - 2, P.gold);
  b.rect(x0 + 2, y0 + 2, w - 4, h - 4, c[1]);
  for (let y = y0 + 5; y < y0 + h - 4; y += 6)
    for (let x = x0 + 5 + (((y - y0 - 5) / 6) % 2) * 4; x < x0 + w - 4; x += 8) b.set(x, y, c[2]);
  for (let x = x0; x < x0 + w; x += 2) b.set(x, y0 + h, P.amber);
}

/** Cortina corrida: de su barra (`y0`) hasta `y1`, con pliegues. */
export function cortina(
  b: PixelBuffer,
  x0: number,
  y0: number,
  w: number,
  y1: number,
  c: Cloth,
): void {
  for (let k = 0; k < w; k++) {
    b.vline(x0 + k, y0 + 1, y1 - y0 - 1 - (k % 4 === 3 ? 1 : 0), pliegue(k, c));
    if (k % 4 === 1) b.set(x0 + k, y0, P.gold);
    else b.set(x0 + k, y0, P.oak);
  }
  b.hline(x0, y1 - 3, w, c[3]);
}

/** Toldo de cuero a listas, con la caída en ondas y sus tachuelas. */
export function toldo(b: PixelBuffer, x0: number, x1: number, y: number, c: Cloth): void {
  for (let x = x0; x < x1; x++) {
    const lista = Math.floor((x - x0) / 5);
    const lx = (x - x0) % 5;
    const [luz, tono] = lista % 2 ? [c[2], c[1]] : [P.tan, P.clay];
    b.vline(x, y, 3, luz);
    b.vline(x, y + 3, 5, tono);
    if (lx > 0 && lx < 4) b.set(x, y + 8, tono);
    b.set(x, y + 7, lx === 2 ? luz : tono);
  }
  b.hline(x0, y - 1, x1 - x0, P.bark);
  for (let x = x0 + 2; x < x1; x += 5) b.set(x, y, P.gold);
}

/** Mandil (o paño) colgado de su clavo por las cintas. */
export function mandil(b: PixelBuffer, x: number, y: number, c: Cloth): void {
  b.set(x, y, P.mist);
  b.line(x - 2, y + 3, x, y + 1, c[0]);
  b.line(x + 2, y + 3, x, y + 1, c[0]);
  b.rect(x - 2, y + 4, 5, 4, c[1]);
  b.rect(x - 4, y + 8, 9, 10, c[1]);
  b.vline(x - 4, y + 8, 10, c[2]);
  b.vline(x + 4, y + 8, 10, c[0]);
  b.rect(x - 2, y + 11, 5, 3, c[0]);
  b.hline(x - 4, y + 17, 9, c[0]);
}

/** Lona echada sobre las cajas de una balda (`base`), con sus bultos y la soga. */
export function lona(b: PixelBuffer, x0: number, base: number, w: number, c: Cloth): void {
  for (let k = 0; k < w; k++) {
    // Cae por los lados y marca las cajas de debajo.
    const lado = Math.min(k, w - 1 - k);
    const alto = lado < 2 ? 5 + lado : 8 + (Math.floor(k / 7) % 2);
    const caida = k % 6 < 4 ? 3 : 2;
    b.vline(x0 + k, base - alto, alto + caida, k % 7 === 6 ? c[0] : c[1]);
    b.set(x0 + k, base - alto, c[2]);
    b.set(x0 + k, base + caida - 1, c[0]);
  }
  b.hline(x0, base - 3, w, P.sand);
}
