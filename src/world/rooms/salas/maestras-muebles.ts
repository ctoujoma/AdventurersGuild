/**
 * Muebles de las obras maestras (nivel 5): las piezas propias de cada sala grande, a juego con su
 * arquitectura (`maestras.ts`). Miden como las del nivel 4 a las que sustituyen, o un poco más:
 * bajo una ventana, nunca pasan del alféizar (`SILL`), y los que usa la gente (la olla, las
 * literas) tienen el borde o el colchón a la altura de siempre.
 */
import { P, type Ramp } from '../../../art/palette';
import type { PixelBuffer } from '../../../art/pixel';
import { stoneWall } from '../../paint';
import * as Prop from '../../props';
import { TURNS, W } from './kit';
import { gem, stamp } from './maestras-kit';
import { candleOn, copperPan } from './piezas';
import type { Cloth } from './tintes';

/** Pata torneada con su pie dorado. */
function leg(p: PixelBuffer, x: number, y0: number, y1: number) {
  p.rect(x, y0, 3, y1 - y0, W[3]!);
  p.vline(x, y0, y1 - y0, W[4]!);
  for (let y = y0 + 2; y < y1 - 2; y += 3) p.hline(x, y, 3, W[2]!);
  p.rect(x, y1 - 2, 3, 2, P.amber);
  p.set(x, y1 - 2, P.gold);
}

/** Tablero de mármol con el canto de oro. */
function marbleTop(p: PixelBuffer, y: number, w: number) {
  p.rect(0, y, w, 3, P.mist);
  p.hline(0, y, w, P.white);
  p.hline(0, y + 2, w, P.amber);
  for (let x = 3; x < w; x += 9) p.set(x, y + 1, P.fog);
}

/** La jarra del gremio en su medallón de oro (radio 6), con el campo de color. */
function medallion(p: PixelBuffer, cx: number, cy: number, [d, m]: Cloth) {
  p.ellipse(cx, cy, 6.5, 6.5, P.amber);
  p.ellipse(cx, cy, 6, 6, P.gold);
  p.ellipse(cx, cy, 4.8, 4.8, (x) => (x < cx ? m : d));
  p.rect(cx - 2, cy - 1, 3, 4, P.gold);
  p.hline(cx - 2, cy - 2, 3, P.white);
  p.set(cx + 1, cy, P.gold);
  p.set(cx + 1, cy + 1, P.gold);
  p.set(cx - 2, cy, P.lemon);
}

// ---------- Cocina ----------

/**
 * El hogar de palacio: la campana encalada que se abre en campanario, con el medallón de la casa
 * y su cenefa de azulejo, y debajo un arco entre pilastras pintadas donde giran el cordero y las
 * aves en dos espetones.
 */
export function royalHearth(c: Cloth): PixelBuffer {
  const w = 38;
  const h = 64;
  return Prop.piece(w, h, (p) => {
    const cx = 19;
    // El tiro, con su moldura.
    p.rect(cx - 7, 0, 14, 10, P.sand);
    p.vline(cx - 7, 0, 10, P.white);
    p.vline(cx + 6, 0, 10, P.skinS);
    p.rect(cx - 8, 7, 16, 2, P.gold);
    p.hline(cx - 8, 8, 16, P.amber);
    // La campana: se abre despacio y al final de golpe.
    for (let y = 9; y < 36; y++) {
      const t = (y - 9) / 26;
      const hw = Math.round(7 + 12 * t ** 2.1);
      for (let x = cx - hw; x < cx + hw; x++) {
        const u = (x - cx) / hw;
        p.set(x, y, u < -0.72 ? P.white : u > 0.78 ? P.skinS : u > 0.45 ? P.skin : P.sand);
      }
      p.set(cx - hw, y, P.mist);
    }
    medallion(p, cx, 19, c);
    // Dos ramas de laurel a los lados del medallón.
    for (const d of [-1, 1])
      for (let k = 0; k < 5; k++) p.set(cx + d * (7 + (k % 2)), 23 - k, k % 2 ? P.lime : P.leaf);
    // La cenefa de azulejo y la repisa de cobre con sus moldes.
    p.rect(1, 31, w - 2, 5, c[1]);
    p.hline(1, 31, w - 2, P.gold);
    p.hline(1, 35, w - 2, c[0]);
    for (let x = 4; x < w - 3; x += 5) {
      p.rect(x, 32, 2, 3, P.white);
      p.set(x - 1, 33, P.white);
      p.set(x + 2, 33, P.white);
      p.set(x, 33, P.gold);
    }
    p.rect(0, 36, w, 3, P.amber);
    p.hline(0, 36, w, P.gold);
    p.hline(0, 38, w, P.rust);
    // La obra: pilastras de azulejo y el arco de ladrillo vidriado.
    p.rect(0, 39, w, h - 39, P.white);
    for (let y = 40; y < h; y += 5) p.hline(0, y, w, P.mist);
    for (const x of [0, w - 6]) {
      p.rect(x, 39, 6, h - 39, c[1]);
      for (let y = 41; y < h - 2; y += 6) {
        p.rect(x + 2, y, 2, 4, P.white);
        p.rect(x + 1, y + 1, 4, 2, P.white);
        p.rect(x + 2, y + 1, 2, 2, P.gold);
      }
      p.vline(x, 39, h - 39, c[2]);
      p.vline(x + 5, 39, h - 39, c[0]);
    }
    p.ellipse(cx, 53, 13, 12, (x, y) =>
      Math.round(Math.atan2(y - 53, x - cx) * 6) % 2 ? P.brick : P.amber,
    );
    p.rect(6, 53, 26, 11, P.brick);
    for (let y = 54; y < h; y += 3) {
      p.hline(6, y, 3, P.amber);
      p.hline(29, y, 3, P.amber);
    }
    p.ellipse(cx, 53, 10, 9, P.black);
    p.rect(9, 53, 20, 11, P.black);
    // El fondo, con el resplandor en el ladrillo.
    p.ellipse(cx, 57, 7, 6, P.ebony);
    p.ellipse(cx, 60, 6, 3, P.wine);
    // Leños, brasas y los dos espetones: arriba las aves, abajo el cordero.
    p.hline(10, 63, 18, W[3]!);
    p.hline(11, 62, 7, W[2]!);
    p.hline(20, 62, 7, W[2]!);
    p.hline(12, 61, 14, P.orange);
    for (const x of [14, 18, 23]) p.set(x, 60, P.gold);
    p.hline(8, 49, 23, P.steel);
    for (const x of [14, 20, 25]) {
      p.ellipse(x, 49.5, 2.4, 2, P.amber);
      p.set(x - 1, 48, P.gold);
      p.set(x + 2, 50, P.sand);
    }
    p.hline(6, 55, 27, P.fog);
    p.ellipse(cx, 55.5, 7, 3, P.brick);
    p.ellipse(cx - 1, 54.5, 5.5, 1.8, P.amber);
    p.hline(cx - 5, 53, 6, P.gold);
    p.vline(33, 55, 3, P.gold);
    p.set(34, 57, P.gold);
    // Un filete de brasa por el canto del arco.
    p.set(9, 52, P.orange);
    p.set(28, 52, P.orange);
  });
}

/** La mesa del banquete: jabalí con su manzana, tarta de tres pisos, frutero y candelabro. */
export function feastTable(c: Cloth): PixelBuffer {
  return Prop.piece(34, 26, (p) => {
    marbleTop(p, 14, 34);
    for (const x of [2, 29]) leg(p, x, 17, 26);
    // El camino de mesa, que cae por delante con su fleco.
    p.rect(11, 14, 12, 7, c[1]);
    p.hline(11, 14, 12, c[2]);
    p.vline(11, 14, 7, c[2]);
    p.vline(22, 15, 6, c[0]);
    for (let x = 11; x < 23; x += 2) p.set(x, 21, P.gold);
    p.set(17, 17, P.gold);
    p.set(16, 18, P.gold);
    p.set(18, 18, P.gold);
    // El jabalí en su fuente de plata.
    p.ellipse(15.5, 13, 8, 1.6, P.white);
    p.ellipse(16, 10.5, 6, 3, P.brick);
    p.ellipse(15, 9.8, 4.5, 1.8, P.amber);
    p.hline(12, 8, 5, P.gold);
    p.rect(8, 10, 3, 3, P.brick);
    p.set(9, 9, P.rust);
    p.set(7, 12, P.red);
    p.set(8, 12, P.red);
    p.set(8, 13, P.white);
    p.set(21, 8, P.leaf);
    p.set(22, 9, P.lime);
    // La tarta.
    p.rect(24, 10, 9, 4, P.white);
    p.rect(25, 7, 7, 3, P.sand);
    p.rect(27, 4, 4, 3, P.white);
    p.hline(24, 12, 9, P.coral);
    for (let x = 24; x < 33; x += 2) p.set(x, 13, P.rose);
    p.hline(25, 9, 7, P.gold);
    p.set(28, 3, P.red);
    p.set(29, 2, P.lime);
    // El candelabro.
    p.vline(3, 7, 7, P.gold);
    p.hline(1, 8, 5, P.amber);
    p.hline(2, 13, 3, P.gold);
    for (const x of [1, 3, 5]) {
      p.vline(x, 5, 2, P.white);
      p.set(x, 4, P.lemon);
      p.set(x, 3, P.gold);
    }
  });
}

/** La olla del guiso, de cobre bruñido, en su aro de piedras (como la de siempre de alta). */
export function copperPot(): PixelBuffer {
  return Prop.piece(22, 14, (p) => {
    for (const x of [0, 4, 15, 19]) {
      p.rect(x, 11, 3, 3, P.mist);
      p.hline(x, 11, 3, P.white);
      p.hline(x, 13, 3, P.fog);
    }
    p.rect(3, 12, 16, 2, P.black);
    for (let x = 4; x < 18; x += 2) p.set(x, 12, x % 4 ? P.orange : P.gold);
    p.set(9, 11, P.lemon);
    p.set(13, 11, P.orange);
    p.ellipse(11, 8, 8, 4, P.rust);
    p.ellipse(11, 7.8, 7.4, 3.6, P.brick);
    p.ellipse(8.5, 7, 4, 2, P.amber);
    p.hline(5, 6, 4, P.gold);
    p.rect(3, 4, 16, 2, P.amber);
    p.hline(3, 4, 16, P.gold);
    p.rect(1, 5, 2, 2, P.gold);
    p.rect(19, 5, 2, 2, P.gold);
    p.hline(5, 4, 12, P.rust);
    p.hline(6, 3, 10, P.clay);
    p.set(8, 3, P.tan);
    p.set(11, 3, P.leaf);
    p.set(13, 3, P.orange);
    p.line(17, 0, 14, 4, P.fog);
    p.set(17, 0, P.white);
  });
}

/** El vasar de la loza fina: puertas de cristal, copete dorado y platos pintados. */
export function royalDresser(c: Cloth): PixelBuffer {
  return Prop.piece(32, 50, (p) => {
    // Copete curvo con la venera.
    for (let x = 0; x < 32; x++) {
      const k = Math.round(5 * Math.sin((x / 31) * Math.PI));
      p.vline(x, 6 - k, k + 1, W[4]!);
      p.set(x, 6 - k, P.gold);
    }
    p.ellipse(16, 4, 3, 2.4, P.gold);
    p.set(15, 3, P.lemon);
    p.rect(0, 6, 32, 3, W[4]!);
    p.hline(0, 6, 32, P.gold);
    p.hline(0, 8, 32, W[2]!);
    // Las vitrinas.
    p.rect(1, 9, 30, 20, W[3]!);
    for (const x of [3, 17]) {
      p.rect(x, 10, 12, 18, c[0]);
      for (const y of [18, 27]) p.hline(x, y, 12, W[5]!);
      for (const dx of [1, 7]) {
        p.ellipse(x + dx + 2, 14.5, 2.4, 2.8, P.white);
        p.ellipse(x + dx + 2, 14.5, 1.2, 1.5, c[2]);
        p.set(x + dx + 2, 14, P.gold);
      }
      p.rect(x + 1, 22, 3, 5, P.white);
      p.hline(x + 1, 24, 3, c[1]);
      p.ellipse(x + 8, 25, 2.6, 1.8, P.white);
      p.hline(x + 6, 24, 5, c[2]);
      p.set(x + 8, 22, P.gold);
      p.line(x, 13, x + 3, 10, P.mist);
    }
    // Encimera de mármol y cajones con su tirador.
    p.rect(0, 29, 32, 3, P.mist);
    p.hline(0, 29, 32, P.white);
    p.hline(0, 31, 32, P.amber);
    p.rect(1, 32, 30, 16, W[3]!);
    for (const x of [3, 17]) {
      p.rect(x, 33, 12, 13, W[4]!);
      p.rect(x + 1, 34, 10, 4, W[3]!);
      p.rect(x + 1, 40, 10, 5, W[3]!);
      p.hline(x + 1, 34, 10, W[5]!);
      p.hline(x + 1, 40, 10, W[5]!);
      p.hline(x + 5, 36, 2, P.gold);
      p.hline(x + 5, 42, 2, P.gold);
    }
    p.rect(1, 48, 4, 2, P.amber);
    p.rect(27, 48, 4, 2, P.amber);
  });
}

/** La pila de mármol, con los grifos de latón en forma de pez y la espuma. */
export function marbleSink(c: Cloth): PixelBuffer {
  return Prop.piece(30, 22, (p) => {
    // El frontal de azulejo de donde salen los caños.
    p.rect(3, 0, 24, 10, P.white);
    p.hline(3, 0, 24, P.gold);
    for (let x = 4; x < 27; x += 4) {
      p.set(x, 3, c[1]);
      p.set(x + 1, 2, c[2]);
      p.set(x + 1, 4, c[2]);
      p.set(x + 2, 3, c[1]);
    }
    for (const x of [9, 19]) {
      p.rect(x, 5, 4, 2, P.gold);
      p.set(x - 1, 4, P.amber);
      p.set(x - 1, 7, P.amber);
      p.set(x + 3, 5, P.black);
      p.vline(x + 3, 7, 4, P.cyan);
      p.set(x + 3, 9, P.white);
    }
    p.rect(0, 10, 30, 8, P.mist);
    p.hline(0, 10, 30, P.white);
    p.hline(0, 17, 30, P.fog);
    p.rect(3, 10, 24, 2, P.sky);
    p.hline(5, 10, 6, P.white);
    p.hline(17, 10, 5, P.white);
    p.set(12, 9, P.white);
    p.set(21, 9, P.white);
    for (let x = 4; x < 27; x += 5) {
      p.vline(x, 13, 4, P.fog);
      p.vline(x + 1, 13, 4, P.white);
    }
    p.rect(3, 18, 4, 4, P.gold);
    p.rect(23, 18, 4, 4, P.gold);
    p.hline(3, 21, 4, P.rust);
    p.hline(23, 21, 4, P.rust);
  });
}

/** El horno de cúpula alicatada, con la puerta de cobre abierta y el pan dorándose. */
export function royalOven(c: Cloth): PixelBuffer {
  return Prop.piece(36, 38, (p) => {
    for (let y = 4; y <= 22; y++) {
      const t = (22 - y) / 18;
      const hw = Math.round(16 * Math.sqrt(Math.max(0, 1 - t * t)));
      for (let x = 18 - hw; x < 18 + hw; x++) {
        // Azulejo en gajos: blanco y de color, con la llaga clara.
        const lon = Math.asin(Math.max(-1, Math.min(1, (x + 0.5 - 18) / Math.max(1, hw))));
        const g = Math.floor((lon / Math.PI + 0.5) * 9);
        const row = Math.floor(y / 4);
        p.set(x, y, y % 4 === 0 ? P.mist : (g + row) % 2 ? c[1] : x < 14 ? P.white : P.mist);
      }
      p.set(18 - hw, y, c[2]);
      p.set(17 + hw, y, c[0]);
    }
    p.ellipse(18, 4, 3, 2, P.gold);
    p.vline(18, 0, 3, P.gold);
    // La boca, con su aro de cobre y el fuego.
    p.ellipse(18, 21, 8, 7, P.amber);
    p.rect(10, 21, 16, 2, P.amber);
    p.ellipse(18, 21, 6.5, 5.5, P.black);
    p.rect(12, 20, 13, 3, P.black);
    p.hline(13, 22, 10, P.orange);
    p.set(15, 21, P.gold);
    p.set(21, 21, P.lemon);
    p.ellipse(18, 20.5, 2.5, 1.2, P.amber);
    p.set(17, 19, P.gold);
    // El poyo, de azulejo con la encimera de mármol.
    p.rect(0, 23, 36, 3, P.mist);
    p.hline(0, 23, 36, P.white);
    p.hline(0, 25, 36, P.gold);
    p.rect(1, 26, 34, 12, P.white);
    for (let x = 1; x < 35; x++)
      for (let y = 26; y < 38; y++) {
        const d = Math.abs(((x - 1) % 8) - 4) + Math.abs(((y - 26) % 8) - 4);
        if (d === 3) p.set(x, y, c[1]);
        else if (d === 0) p.set(x, y, P.gold);
        else if (d === 1) p.set(x, y, c[2]);
      }
    p.hline(1, 37, 34, c[0]);
  });
}

/** La batería de cobre, en columna: cabe entre la campana y la ventana. */
export function copperColumn(b: PixelBuffer, x: number, y: number) {
  b.hline(x, y, 9, P.gold);
  b.hline(x, y + 1, 9, P.rust);
  copperPan(b, x, y + 2);
  copperPan(b, x + 3, y + 8);
}

// ---------- Dormitorio ----------

/**
 * La litera con dosel de corona: columnillas de oro, el techo bordado de estrellas y las cortinas
 * recogidas. Los colchones, a la altura de siempre (contando desde el suelo).
 */
export function canopyBunk(quilt: Ramp): PixelBuffer {
  const up = 8;
  const h = 40 + up;
  return Prop.piece(24, h, (b) => {
    // Columnas torneadas, con anillos de oro.
    for (const px of [0, 21]) {
      b.rect(px, 4, 3, h - 4, W[2]!);
      b.vline(px, 4, h - 4, W[4]!);
      b.vline(px + 2, 4, h - 4, W[1]!);
      for (let y = 8; y < h; y += 6) b.hline(px, y, 3, P.amber);
      b.rect(px, h - 3, 3, 3, P.gold);
      b.hline(px, h - 1, 3, P.rust);
    }
    // El fondo del cabecero: la noche, con sus estrellas.
    b.rect(3, 8, 18, h - 12, P.navy);
    for (const [x, y] of [
      [5, 11],
      [12, 10],
      [18, 12],
      [15, 28],
      [6, 29],
      [19, 30],
    ] as const)
      b.set(x, y, P.lemon);
    for (const my of [6 + up, 26 + up]) {
      b.rect(3, my + 6, 18, 3, W[3]!);
      b.hline(3, my + 6, 18, P.gold);
      b.hline(3, my + 8, 18, W[1]!);
      b.rect(3, my + 1, 18, 5, P.white);
      b.hline(3, my + 5, 18, P.mist);
      // Dos almohadas, la de atrás de color.
      b.rect(3, my - 2, 5, 4, quilt[2]!);
      b.rect(4, my - 1, 5, 4, P.white);
      b.hline(4, my + 2, 5, P.mist);
      b.rect(9, my, 12, 6, quilt[1]!);
      b.hline(9, my, 12, quilt[3]!);
      b.hline(9, my + 1, 12, quilt[2]!);
      b.hline(9, my + 5, 12, P.gold);
      // Una luna bordada.
      b.set(14, my + 2, P.gold);
      b.set(13, my + 3, P.gold);
      b.set(14, my + 4, P.gold);
      b.set(18, my + 3, P.lemon);
    }
    // El dosel: la corona de tela con su remate y los festones.
    for (let y = 0; y < 7; y++) {
      const hw = Math.round(3 + 9 * (y / 6) ** 0.6);
      b.hline(12 - hw, y, hw * 2, quilt[1]!);
      b.hline(12 - hw, y, Math.round(hw * 0.7), quilt[2]!);
      b.hline(12 + Math.round(hw * 0.5), y, hw - Math.round(hw * 0.5), quilt[0]!);
    }
    b.hline(9, 0, 6, P.gold);
    b.set(12, 0, P.lemon);
    b.hline(0, 6, 24, P.gold);
    for (let x = 0; x < 24; x++) {
      const k = 1 + Math.round(1.6 * Math.sin(((x % 8) / 7) * Math.PI));
      b.vline(x, 7, k, quilt[2]!);
      b.set(x, 7 + k, P.gold);
    }
    // Las cortinas, recogidas a los lados con su lazo de oro.
    for (const [x, d] of [
      [3, 1],
      [20, -1],
    ] as const) {
      b.vline(x, 9, h - 14, quilt[2]!);
      b.vline(x + d, 9, 8, quilt[1]!);
      b.hline(Math.min(x, x + d), 18, 2, P.gold);
      b.set(x + d, 20, quilt[1]!);
    }
  });
}

/** El arcón de las estrellas: lacado, con herrajes de oro y una colcha doblada encima. */
export function starChest(q: Ramp): PixelBuffer {
  return Prop.piece(24, 19, (p) => {
    p.rect(0, 9, 24, 8, P.navy);
    p.ellipse(12, 9, 12, 4.5, P.navy);
    p.ellipse(11, 8, 9, 3, P.slate);
    p.rect(0, 9, 24, 8, P.navy);
    p.hline(0, 9, 24, P.gold);
    p.hline(0, 10, 24, P.rust);
    for (const x of [0, 5, 18, 23]) p.vline(x, 7, 10, P.amber);
    p.rect(10, 8, 4, 5, P.gold);
    p.set(11, 10, P.black);
    p.set(12, 10, P.black);
    for (const [x, y] of [
      [3, 13],
      [8, 14],
      [16, 13],
      [20, 14],
    ] as const) {
      p.set(x, y, P.lemon);
    }
    p.rect(0, 17, 3, 2, P.gold);
    p.rect(21, 17, 3, 2, P.gold);
    p.rect(5, 1, 14, 4, q[2]!);
    p.hline(5, 1, 14, q[3]!);
    p.hline(5, 3, 14, P.gold);
    p.hline(5, 4, 14, q[1]!);
  });
}

/** La mesilla redonda con su mantel y el candelabro de plata de tres velas. */
export function moonTable(q: Ramp): PixelBuffer {
  return Prop.piece(11, 21, (p) => {
    p.ellipse(5.5, 11, 5.5, 1.6, q[2]!);
    for (let y = 11; y < 20; y++) {
      p.hline(0, y, 11, q[1]!);
      for (const x of [1, 5, 9]) p.set(x, y, q[2]!);
      for (const x of [3, 7]) p.set(x, y, q[0]!);
    }
    for (let x = 0; x < 11; x += 2) p.set(x, 20, P.gold);
    p.hline(0, 11, 11, q[3]!);
    p.hline(0, 18, 11, P.gold);
    p.vline(5, 5, 5, P.fog);
    p.hline(4, 9, 3, P.white);
    p.hline(1, 6, 9, P.fog);
    p.set(1, 5, P.white);
    p.set(9, 5, P.white);
    for (const [x, y] of [
      [1, 5],
      [5, 4],
      [9, 5],
    ] as const) {
      p.vline(x, y - 2, 2, P.white);
      p.set(x, y - 3, P.lemon);
      p.set(x, y - 4, P.gold);
    }
  });
}

/** El armario de luna: dos espejos altos y el copete con el cielo tallado. */
export function mirrorWardrobe(): PixelBuffer {
  return Prop.piece(26, 48, (p) => {
    for (let x = 0; x < 26; x++) {
      const k = Math.round(6 * Math.sin((x / 25) * Math.PI));
      p.vline(x, 7 - k, k + 1, W[2]!);
      p.set(x, 7 - k, P.gold);
    }
    p.ellipse(13, 5, 2.5, 2.5, P.lemon);
    p.ellipse(14.2, 4.4, 2, 2, W[2]!);
    p.set(7, 6, P.lemon);
    p.set(19, 6, P.lemon);
    p.rect(0, 7, 26, 39, W[2]!);
    p.hline(0, 7, 26, P.gold);
    p.hline(0, 8, 26, P.rust);
    p.vline(0, 9, 37, W[4]!);
    for (const x of [2, 14]) {
      p.rect(x, 10, 10, 32, P.amber);
      p.rect(x + 1, 11, 8, 30, P.fog);
      p.rect(x + 1, 11, 8, 12, P.mist);
      p.line(x + 2, 20, x + 7, 13, P.white);
      p.line(x + 2, 22, x + 8, 14, P.white);
      p.line(x + 3, 36, x + 7, 30, P.mist);
      p.hline(x + 1, 40, 8, P.steel);
    }
    p.vline(12, 24, 4, P.gold);
    p.vline(13, 24, 4, P.lemon);
    p.rect(0, 44, 26, 2, P.amber);
    p.rect(1, 46, 4, 2, P.gold);
    p.rect(21, 46, 4, 2, P.gold);
  });
}

/** La chimenea de mármol, con dos columnillas, el reloj en la repisa y el tiro pintado. */
export function marbleHearth(c: Cloth): PixelBuffer {
  return Prop.piece(26, 50, (p) => {
    // El tiro, con un cuadro redondo del sol.
    p.rect(5, 0, 16, 25, P.mist);
    p.vline(5, 0, 25, P.white);
    p.vline(20, 0, 25, P.fog);
    for (let y = 6; y < 25; y += 8) p.hline(5, y, 16, P.fog);
    p.ellipse(13, 11, 6, 6, P.gold);
    p.ellipse(13, 11, 4.8, 4.8, c[1]);
    p.ellipse(13, 11, 2.4, 2.4, P.lemon);
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      p.set(Math.round(12.5 + Math.cos(a) * 4), Math.round(10.5 + Math.sin(a) * 4), P.gold);
    }
    // La repisa, con el reloj entre dos velas.
    p.rect(0, 25, 26, 3, P.white);
    p.hline(0, 27, 26, P.amber);
    p.rect(11, 20, 5, 5, P.gold);
    p.rect(12, 21, 3, 3, P.white);
    p.set(13, 21, P.black);
    p.set(13, 22, P.black);
    candleOn(p, 2, 25, 3);
    candleOn(p, 22, 25, 3);
    // El cuerpo y las columnillas.
    p.rect(1, 28, 24, 22, P.mist);
    for (const x of [1, 21]) {
      p.rect(x, 28, 4, 22, P.white);
      p.vline(x + 3, 28, 22, P.fog);
      p.rect(x, 28, 4, 2, P.gold);
      p.rect(x, 48, 4, 2, P.gold);
    }
    p.ellipse(13, 36, 7, 5, P.amber);
    p.ellipse(13, 36.5, 6, 4.5, P.black);
    p.rect(7, 36, 12, 14, P.black);
    p.hline(8, 48, 10, W[3]!);
    p.hline(9, 47, 8, P.orange);
    p.set(12, 46, P.gold);
    p.set(15, 46, P.lemon);
  });
}

/** El tocador bajo la ventana: jofaina de plata y jarra sobre mármol. */
export function silverBasin(): PixelBuffer {
  return Prop.piece(22, 18, (p) => {
    marbleTop(p, 7, 22);
    for (const x of [2, 17]) leg(p, x, 10, 18);
    p.hline(5, 14, 12, W[2]!);
    p.ellipse(9, 5.5, 6, 2, P.fog);
    p.ellipse(9, 5, 4.5, 1.2, P.sky);
    p.hline(5, 4, 5, P.white);
    p.rect(17, 1, 3, 6, P.mist);
    p.vline(17, 1, 6, P.white);
    p.set(20, 2, P.fog);
    p.set(20, 3, P.fog);
    p.hline(17, 0, 3, P.gold);
  });
}

// ---------- Bodega ----------

/** El alambique mayor: la cúpula de cobre en cebolla con aros de oro sobre su horno labrado. */
export function royalStill(): PixelBuffer {
  return Prop.piece(34, 64, (p) => {
    // El tiro de latón, con sus aros.
    p.rect(14, 0, 6, 22, P.amber);
    p.vline(14, 0, 22, P.gold);
    p.vline(15, 0, 22, P.lemon);
    p.vline(19, 0, 22, P.rust);
    for (const y of [5, 13]) {
      p.hline(13, y, 8, P.gold);
      p.hline(13, y + 1, 8, P.rust);
    }
    // La cebolla: se estrecha arriba, panzuda abajo.
    for (let y = 18; y < 46; y++) {
      const t = (y - 18) / 27;
      const hw = Math.round(3 + 12.5 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.62) ** 1.6);
      for (let x = 17 - hw; x < 17 + hw; x++) {
        const u = (x + 0.5 - 17) / hw;
        const v = u + t * 0.25;
        p.set(
          x,
          y,
          v < -0.62
            ? P.brick
            : v < -0.42
              ? P.amber
              : v < -0.2
                ? P.gold
                : v < 0.1
                  ? P.amber
                  : v < 0.6
                    ? P.brick
                    : P.rust,
        );
      }
    }
    p.ellipse(10, 34, 1.4, 3, P.lemon);
    for (const y of [27, 38]) {
      p.hline(y === 27 ? 7 : 2, y, y === 27 ? 20 : 30, P.gold);
      p.hline(y === 27 ? 7 : 2, y + 1, y === 27 ? 20 : 30, P.rust);
    }
    // La mirilla de cristal y el grifo.
    p.ellipse(17, 33, 3, 3, P.gold);
    p.ellipse(17, 33, 2, 2, P.grape);
    p.set(16, 32, P.rose);
    p.rect(30, 42, 4, 2, P.gold);
    p.set(33, 44, P.gold);
    // El horno de piedra clara con su arco y la rejilla.
    p.rect(1, 46, 32, 2, P.gold);
    p.hline(1, 47, 32, P.rust);
    stoneWall(p, 1, 48, 32, 16, 'horno-real', {
      ramp: [P.cocoa, P.clay, P.tan, P.sand],
      bw: 6,
      bh: 4,
    });
    p.ellipse(17, 56, 8, 6.5, P.amber);
    p.rect(9, 56, 16, 8, P.amber);
    p.ellipse(17, 56.5, 6.5, 5.5, P.black);
    p.rect(11, 56, 13, 8, P.black);
    p.hline(12, 63, 11, W[3]!);
    p.hline(13, 62, 9, P.orange);
    p.set(15, 61, P.gold);
    p.set(19, 61, P.lemon);
    for (const x of [13, 17, 21]) p.vline(x, 53, 6, P.slate);
    // Racimos labrados a los lados.
    for (const x of [4, 28]) {
      p.rect(x, 53, 3, 3, P.grape);
      p.set(x, 53, P.rose);
      p.set(x + 1, 56, P.grape);
      p.hline(x, 52, 3, P.leaf);
    }
  });
}

/** Alto y ancho del gran tonel, para el cilindro de verdad que lleva detrás. */
export const TUN = { cx: 17, cy: 15.5, r: 14.5 };

/** El gran tonel de la casa: aros de latón y, tallado en la tapa, un racimo bajo la corona. */
export function greatTun(c: Cloth): PixelBuffer {
  return Prop.piece(32, 31, (p) => {
    const [cx, cy] = [16, 14.5];
    // El caballete, tallado en garras.
    p.rect(1, 25, 30, 3, W[2]!);
    p.hline(1, 25, 30, W[4]!);
    for (const x of [1, 25]) {
      p.rect(x, 26, 6, 5, W[3]!);
      p.hline(x, 26, 6, W[5]!);
      p.hline(x - 1, 30, 8, P.amber);
    }
    p.ellipse(cx, cy, 14.5, 14.5, P.amber);
    p.ellipse(cx, cy, 13.4, 13.4, P.rust);
    // Las duelas de la tapa.
    p.ellipse(cx, cy, 12.6, 12.6, (x, y, d) =>
      x % 5 === 1 ? P.bark : d < 0.6 && x + y < cx + cy - 4 ? P.clay : x % 5 === 2 ? P.clay : P.oak,
    );
    p.hline(5, 14, 23, P.bark);
    for (let a = 0; a < 90; a++) {
      const t = (a / 90) * Math.PI * 2;
      const at = (r: number, k: string) =>
        p.set(Math.round(cx + Math.cos(t) * r - 0.5), Math.round(cy + Math.sin(t) * r - 0.5), k);
      at(14, a > 45 && a < 75 ? P.lemon : P.gold);
      at(10.5, P.amber);
      if (a % 15 === 0) at(13, P.gold);
    }
    // La corona y el racimo con sus dos pámpanos.
    stamp(
      p,
      9,
      6,
      [
        '...g..g..g...',
        '...gg.g.gg...',
        '...ggrgrgg...',
        '...aaaaaaa...',
        '.LL...s...LL.',
        'LllL..s..LllL',
        'lLlLvVvVvLlLl',
        '.lLvVvVvVvLl.',
        '...dvVvVvd...',
        '....dvVvd....',
        '.....dvd.....',
        '......d......',
      ],
      { g: P.gold, a: P.amber, r: c[2], L: P.leaf, l: P.lime, s: W[2]!, v: c[1], V: c[2], d: c[0] },
    );
    // La espita, de latón.
    p.rect(14, 21, 5, 2, P.gold);
    p.hline(14, 22, 5, P.amber);
    p.vline(16, 23, 3, P.gold);
    p.set(16, 26, c[2]);
  });
}

/** La mesa de cata con mantel: decantador, copas de oro, queso y candelabro. */
export function sommelierTable(c: Cloth): PixelBuffer {
  return Prop.piece(18, 22, (p) => {
    p.rect(0, 11, 18, 2, c[2]);
    p.hline(0, 11, 18, c[3]);
    for (let y = 13; y < 20; y++)
      for (let x = 0; x < 18; x++) p.set(x, y, x % 5 === 0 ? c[0] : x % 5 === 1 ? c[2] : c[1]);
    p.hline(0, 18, 18, P.gold);
    for (let x = 0; x < 18; x += 2) p.set(x, 20, P.gold);
    p.rect(1, 20, 2, 2, W[3]!);
    p.rect(15, 20, 2, 2, W[3]!);
    // El candelabro de dos brazos.
    p.vline(3, 6, 5, P.gold);
    p.hline(1, 7, 5, P.amber);
    for (const x of [1, 5]) candleOn(p, x, 7, 3);
    // El decantador y las copas.
    p.rect(9, 7, 4, 4, P.wine);
    p.set(9, 7, P.mist);
    p.set(10, 8, P.red);
    p.rect(10, 4, 2, 3, P.mist);
    p.set(10, 3, P.gold);
    for (const x of [7, 14]) {
      p.rect(x, 7, 2, 2, P.gold);
      p.set(x, 7, P.lemon);
      p.set(x, 9, P.amber);
      p.hline(x, 10, 2, P.gold);
    }
    p.hline(15, 9, 3, P.lemon);
    p.hline(15, 10, 3, P.gold);
  });
}

/** El botellero mayor: de arco, con rombos y una botella tumbada en cada uno. */
export function archRack(c: Cloth): PixelBuffer {
  return Prop.piece(40, 44, (p) => {
    for (let x = 0; x < 40; x++) {
      const k = Math.round(9 * Math.sin((x / 39) * Math.PI));
      p.vline(x, 11 - k, k + 2, W[3]!);
      p.set(x, 11 - k, P.gold);
      p.set(x, 12 - k, W[5]!);
    }
    p.ellipse(20, 8, 4, 3.5, P.gold);
    p.ellipse(20, 8, 2.8, 2.4, c[1]);
    p.set(19, 7, c[3]);
    p.rect(0, 12, 40, 32, W[2]!);
    p.rect(2, 14, 36, 27, P.black);
    // La celosía de rombos (12 × 9) y, en cada hueco, el culo de una botella.
    for (let y = 14; y < 41; y++)
      for (let x = 2; x < 38; x++) {
        const u = (x - 2 + ((y - 14) * 4) / 3) % 12;
        const v = (((x - 2 - ((y - 14) * 4) / 3) % 12) + 12) % 12;
        if (u < 1.3 || v < 1.3) p.set(x, y, W[4]!);
      }
    for (let r = 0; r < 6; r++)
      for (let q = 0; q < 4; q++) {
        const x = 8 + q * 12 - (r % 2 ? 6 : 0);
        const y = 14 + r * 4.5 + 4.5;
        if (x < 4 || x > 36 || y > 39) continue;
        const k = (r * 3 + q) % 4;
        p.ellipse(x, y, 2, 2, k === 0 ? P.wine : k === 1 ? P.gold : P.forest);
        p.set(x - 1, Math.round(y) - 1, k === 0 ? P.coral : k === 1 ? P.lemon : P.lime);
      }
    p.hline(0, 12, 40, P.gold);
    p.rect(0, 41, 40, 3, W[3]!);
    p.hline(0, 41, 40, P.gold);
    p.vline(0, 12, 32, P.amber);
    p.vline(39, 12, 32, P.rust);
  });
}

/** La tina de cobre: aros de latón, la mirilla con el mosto y la escalerilla. */
export function copperVat(): PixelBuffer {
  return Prop.piece(34, 42, (p) => {
    for (let x = 1; x < 29; x++) {
      const u = (x - 1) / 27;
      p.vline(
        x,
        8,
        31,
        u < 0.1 ? P.brick : u < 0.2 ? P.gold : u < 0.36 ? P.amber : u < 0.72 ? P.brick : P.rust,
      );
    }
    p.ellipse(15, 8, 14, 3.2, P.amber);
    p.ellipse(15, 7.8, 12.5, 2.2, P.grape);
    for (let x = 5; x < 26; x += 3) p.set(x, 7 + (x % 2), P.rose);
    p.hline(9, 7, 4, P.coral);
    for (const y of [13, 25, 35]) {
      p.hline(0, y, 30, P.gold);
      p.hline(0, y + 1, 30, P.rust);
      for (let x = 2; x < 29; x += 5) p.set(x, y, P.lemon);
    }
    // La mirilla alta de cristal, con el vino a media altura.
    p.rect(12, 16, 5, 8, P.gold);
    p.rect(13, 17, 3, 6, P.mist);
    p.rect(13, 19, 3, 4, P.wine);
    p.set(13, 19, P.coral);
    p.rect(12, 30, 5, 2, P.gold);
    p.vline(14, 32, 2, P.gold);
    for (const x of [2, 24]) p.rect(x, 39, 4, 3, W[2]!);
    // La escalerilla.
    p.line(27, 2, 33, 41, W[5]!);
    p.line(24, 4, 30, 41, W[4]!);
    for (let y = 8; y < 40; y += 5) p.hline(25 + Math.floor(y / 7), y, 4, W[5]!);
  });
}

// ---------- Cámara del tesoro ----------

/** La puerta de runas: anillo de oro sobre obsidiana, ocho runas encendidas y el ojo de rubí. */
export function runeDoor(c: Cloth): PixelBuffer {
  return Prop.piece(28, 32, (p) => {
    p.rect(0, 0, 28, 32, P.amber);
    p.hline(0, 0, 28, P.lemon);
    p.vline(0, 0, 32, P.gold);
    p.rect(2, 2, 24, 28, P.black);
    for (const [x, y] of [
      [2, 2],
      [21, 2],
      [2, 25],
      [21, 25],
    ] as const)
      gem(p, x, y, [P.wine, P.red, P.coral]);
    const [cx, cy] = [14, 16];
    p.ellipse(cx, cy, 12.5, 12.5, P.amber);
    p.ellipse(cx, cy, 11.8, 11.8, P.gold);
    p.ellipse(cx, cy, 10, 10, P.navy);
    p.ellipse(cx, cy, 9.2, 9.2, P.black);
    p.ellipse(cx, cy, 6.4, 6.4, P.gold);
    p.ellipse(cx, cy, 5.4, 5.4, c[0]);
    p.ellipse(cx, cy, 4.2, 4.2, c[1]);
    // Las runas del cerco.
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4 + Math.PI / 8;
      const x = Math.round(cx + Math.cos(a) * 7.9 - 0.5);
      const y = Math.round(cy + Math.sin(a) * 7.9 - 0.5);
      p.set(x, y, P.white);
      p.set(x + (k % 2 ? 1 : 0), y + (k % 2 ? 0 : 1), P.cyan);
      p.set(x + (k % 3 ? -1 : 1), y - (k % 2), P.sky);
    }
    for (let k = 0; k < 24; k++) {
      const a = (k * Math.PI) / 12;
      p.set(
        Math.round(cx + Math.cos(a) * 11.2 - 0.5),
        Math.round(cy + Math.sin(a) * 11.2 - 0.5),
        k % 3 ? P.gold : P.lemon,
      );
    }
    // El ojo.
    p.ellipse(cx, cy, 3.2, 2.2, P.lemon);
    p.ellipse(cx, cy, 1.6, 2, P.red);
    p.vline(14, 15, 2, P.black);
    p.set(13, 15, P.white);
  });
}

/** La repisa de las coronas: tres, cada una en su cojín. */
export function crownShelf(): PixelBuffer {
  return Prop.piece(30, 15, (p) => {
    p.rect(0, 12, 30, 3, P.amber);
    p.hline(0, 12, 30, P.lemon);
    p.hline(0, 14, 30, P.rust);
    const crowns: [number, string, string, string][] = [
      [1, P.fog, P.white, P.sky],
      [11, P.gold, P.lemon, P.red],
      [21, P.amber, P.gold, P.lime],
    ];
    crowns.forEach(([x, m, l, g], k) => {
      const up = k === 1 ? 2 : 0;
      p.rect(x, 9, 8, 3, P.wine);
      p.hline(x, 9, 8, P.red);
      p.set(x, 11, P.gold);
      p.set(x + 7, 11, P.gold);
      p.rect(x + 1, 6 - up, 6, 3 + up, m);
      p.hline(x + 1, 8, 6, l);
      for (const dx of [1, 3, 4, 6]) p.vline(x + dx, 4 - up, 2, m);
      for (const dx of [1, 6]) p.set(x + dx, 3 - up, l);
      p.rect(x + 3, 3 - up, 2, 1, l);
      p.rect(x + 3, 6, 2, 2, g);
      p.set(x + 1, 6, l);
      if (k === 1) {
        p.set(x + 3, 0, P.lemon);
        p.set(x + 4, 0, P.lemon);
        p.hline(x + 2, 5, 4, P.wine);
      }
    });
  });
}

/** El arcón lacado: esquinas de oro, gemas en la tapa y el oro que asoma según `amount`. */
export function lacquerChest(amount: number, c: Cloth): PixelBuffer {
  const open = amount > 0;
  return Prop.piece(20, 18, (p) => {
    const lid = open ? 0 : 5;
    p.rect(0, 9, 20, 7, c[1]);
    p.hline(0, 9, 20, c[2]);
    p.hline(0, 15, 20, c[0]);
    if (open) {
      p.rect(1, lid, 18, 7, c[0]);
      p.rect(2, lid + 1, 16, 5, P.wine);
      p.hline(1, lid, 18, P.lemon);
      p.vline(1, lid, 7, P.gold);
      p.vline(18, lid, 7, P.amber);
      const top = 9 - Math.round(amount * 4);
      p.ellipse(10, top + 2, 8, 1.8 + amount * 1.6, P.gold);
      p.rect(2, top + 2, 16, 9 - top - 2, P.gold);
      for (let x = 3; x < 18; x += 3) p.set(x, top + (x % 2), P.lemon);
      if (amount >= 0.4) {
        p.rect(5, top, 2, 2, P.red);
        p.rect(12, top + 1, 2, 2, P.cyan);
        p.set(5, top, P.white);
        p.set(12, top + 1, P.white);
      }
      if (amount >= 1) {
        p.vline(4, 9, 5, P.gold);
        p.vline(14, 9, 6, P.gold);
        p.hline(2, 17, 4, P.gold);
        p.hline(13, 17, 5, P.gold);
        p.set(14, 16, P.lemon);
      }
    } else {
      p.ellipse(10, 9, 10, 4.5, c[1]);
      p.ellipse(9, 8, 7, 2.6, c[2]);
      p.rect(0, 9, 20, 7, c[1]);
      p.hline(0, 9, 20, P.gold);
    }
    p.hline(0, 10, 20, P.gold);
    for (const x of [0, 5, 14, 19]) p.vline(x, 9, 7, P.amber);
    p.rect(8, 9, 4, 5, P.gold);
    p.set(9, 11, P.black);
    p.set(10, 11, P.black);
    p.set(8, 9, P.lemon);
    p.rect(0, 16, 3, 2, P.gold);
    p.rect(17, 16, 3, 2, P.gold);
  });
}

/** El dragón de oro, sentado en su pedestal con las alas abiertas y una perla en la garra. */
export function goldDragon(): PixelBuffer {
  return Prop.piece(24, 42, (p) => {
    // El pedestal de mármol negro.
    p.rect(4, 30, 16, 12, P.ebony);
    p.vline(4, 30, 12, P.slate);
    p.line(9, 40, 15, 32, P.slate);
    p.rect(3, 28, 18, 2, P.gold);
    p.hline(3, 28, 18, P.lemon);
    p.rect(3, 40, 18, 2, P.amber);
    p.rect(10, 34, 4, 3, P.red);
    p.set(10, 34, P.coral);
    stamp(
      p,
      0,
      0,
      [
        '........l.....l.........',
        '........ll...ll.........',
        '.........lg.gg..........',
        'o........lggga.......o..',
        'oo......lggggga.....oo..',
        'ogo....lgkgggga....ogo..',
        'ogbo..llggggggaa..obgo..',
        'ogbbo.lgggggbaa..obbgo..',
        'ogbbbo.wrrw.ggaaobbbgo..',
        'ogbbbbo.....ggaobbbbgo..',
        '.ogbbbbo...lggaobbbbgo..',
        '.ogbbbgbo.lggaobgbbgo...',
        '..ogbggbbolggobbggbgo...',
        '..oggo.gblllggabg.ogo...',
        '...o....llyygga....o....',
        '.......llyyyygga........',
        '......llgyyyyggga.......',
        '......lggyyyygggaa......',
        '.....llggyyyyggggaa.....',
        '...wwlggggyyyggggga..a..',
        '..wccggaggyyygggggaa.ga.',
        '..wccgaagggyyggaaggaa.g.',
        '...ccaa.gggyyga.agga..ga',
        '......lgggggggaa.gga..ga',
        '.....lggggaggggaagga.gga',
        '.....lgggaaaggggaaggggaa',
        '....llgggaalgggggaaaaaa.',
        '....gwgwg.gwgwggaaa.....',
      ],
      {
        g: P.gold,
        l: P.lemon,
        a: P.amber,
        o: P.amber,
        b: P.brick,
        k: P.red,
        r: P.wine,
        w: P.white,
        c: P.cyan,
        y: P.sand,
      },
    );
  });
}

/** El huevo de dragón en su trípode de oro, encendido por dentro. */
export function dragonEgg(c: Cloth): PixelBuffer {
  return Prop.piece(16, 34, (p) => {
    p.ellipse(8, 10, 6.5, 9, c[0]);
    p.ellipse(7.5, 9.5, 5.5, 8, c[1]);
    p.ellipse(6, 7, 3, 4.5, c[2]);
    // Las escamas y las grietas por las que sale la luz.
    for (let y = 3; y < 18; y += 3)
      for (let x = 3 + (y % 2) * 2; x < 13; x += 4) {
        p.setIfFilled(x, y, c[0]);
        p.setIfFilled(x + 1, y + 1, c[0]);
        p.setIfFilled(x + 2, y, c[0]);
      }
    p.line(9, 4, 7, 8, P.lemon);
    p.line(7, 8, 10, 11, P.gold);
    p.line(10, 11, 8, 15, P.lemon);
    p.set(7, 8, P.white);
    p.set(10, 11, P.white);
    // El trípode, con cabezas de garra.
    p.hline(2, 18, 12, P.gold);
    p.hline(3, 19, 10, P.amber);
    p.line(3, 19, 1, 33, P.gold);
    p.line(12, 19, 14, 33, P.amber);
    p.vline(8, 20, 12, P.amber);
    p.hline(3, 27, 10, P.gold);
    p.hline(0, 33, 3, P.lemon);
    p.hline(13, 33, 3, P.gold);
    p.set(2, 16, P.gold);
    p.set(13, 16, P.gold);
    p.set(2, 17, P.gold);
    p.set(13, 17, P.gold);
  });
}

/** La mesa de contar con su balanza de oro y las pilas de monedas (más, cuanto más oro). */
export function countingDesk(amount: number, c: Cloth): PixelBuffer {
  return Prop.piece(32, 32, (p) => {
    p.rect(0, 20, 32, 3, W[3]!);
    p.hline(0, 20, 32, P.gold);
    p.rect(2, 20, 28, 1, c[1]);
    p.hline(0, 22, 32, W[1]!);
    for (const x of [2, 27]) leg(p, x, 23, 32);
    p.rect(10, 23, 12, 4, W[3]!);
    p.hline(15, 25, 2, P.gold);
    // La balanza: el platillo del oro pesa más.
    p.vline(23, 4, 15, P.gold);
    p.hline(20, 19, 7, P.amber);
    p.set(23, 3, P.lemon);
    p.line(16, 5, 30, 8, P.gold);
    for (const [x, y] of [
      [16, 5],
      [30, 8],
    ] as const) {
      p.line(x, y, x - 2, y + 5, P.amber);
      p.line(x, y, x + 1, y + 5, P.amber);
      p.hline(x - 3, y + 6, 6, P.gold);
      p.hline(x - 2, y + 7, 4, P.amber);
    }
    p.rect(27, 12, 4, 2, P.lemon);
    p.rect(15, 9, 2, 2, P.cyan);
    const n = Math.round(amount * 4);
    for (let k = 0; k < n; k++) {
      const x = 1 + k * 4;
      const hh = 4 + ((k * 5) % 4) + Math.round(amount * 4);
      p.rect(x, 20 - hh, 3, hh, P.gold);
      for (let y = 20 - hh; y < 20; y += 2) p.hline(x, y, 3, P.orange);
      p.hline(x, 20 - hh, 3, P.lemon);
    }
  });
}

/** El sol de oro repujado, con cara y rayos (radio 11), pintado en la pared. */
export function sunDisc(b: PixelBuffer, cx: number, cy: number) {
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8;
    const r = k % 2 ? 9 : 11;
    b.line(
      cx,
      cy,
      Math.round(cx + Math.cos(a) * r),
      Math.round(cy + Math.sin(a) * r),
      k % 2 ? P.amber : P.gold,
    );
  }
  b.ellipse(cx + 0.5, cy + 0.5, 7, 7, P.amber);
  b.ellipse(cx + 0.5, cy + 0.5, 6.2, 6.2, P.gold);
  b.ellipse(cx - 0.5, cy - 0.5, 4, 4, P.lemon);
  for (const x of [-2, 2]) b.set(cx + x, cy - 1, P.rust);
  b.hline(cx - 1, cy + 3, 3, P.rust);
  b.set(cx - 2, cy + 2, P.rust);
  b.set(cx + 2, cy + 2, P.rust);
}

// ---------- Sala de armas ----------

/** La armadura del campeón: acero con filos de oro, penacho y capa del color de la sala. */
export function championArmor(c: Cloth): PixelBuffer {
  return Prop.piece(22, 42, (p) => {
    // La peana de mármol.
    p.rect(3, 37, 16, 5, P.mist);
    p.hline(3, 37, 16, P.white);
    p.hline(3, 41, 16, P.steel);
    p.rect(8, 38, 6, 3, P.gold);
    // La capa, por detrás.
    for (let y = 13; y < 37; y++) {
      const hw = 7 + Math.floor((y - 13) / 8);
      p.hline(11 - hw, y, hw * 2, c[1]);
      p.set(11 - hw, y, c[2]);
      p.set(11 - hw + 2, y, c[0]);
      p.set(10 + hw, y, c[0]);
    }
    p.hline(1, 36, 20, P.gold);
    // Piernas y falda de escamas.
    for (const x of [7, 12]) {
      p.rect(x, 27, 4, 10, P.steel);
      p.vline(x, 27, 10, P.fog);
      p.hline(x, 31, 4, P.gold);
      p.hline(x, 36, 4, P.slate);
    }
    p.rect(6, 23, 11, 4, P.slate);
    for (let x = 6; x < 17; x += 2) p.vline(x, 24, 3, P.steel);
    p.hline(6, 23, 11, P.gold);
    // El peto, con el sol en el pecho.
    p.ellipse(11.5, 18, 6, 6, P.steel);
    p.ellipse(10, 16.5, 3.5, 4, P.fog);
    p.set(8, 15, P.white);
    p.ellipse(11.5, 18, 1.8, 1.8, P.gold);
    p.set(11, 17, P.lemon);
    // Hombreras y guanteletes sobre el pomo de la espada.
    for (const [x, l] of [
      [4, P.white],
      [18, P.fog],
    ] as const) {
      p.ellipse(x + 0.5, 14, 3, 2.5, P.fog);
      p.hline(x - 2, 15, 5, P.gold);
      p.set(x - 1, 13, l);
    }
    // El yelmo, con la visera y el penacho.
    p.ellipse(11.5, 7, 4.2, 4.6, P.steel);
    p.ellipse(10.5, 6, 2.6, 3, P.fog);
    p.rect(8, 7, 7, 1, P.black);
    p.vline(11, 8, 4, P.gold);
    p.hline(8, 11, 7, P.gold);
    for (let k = 0; k < 7; k++) {
      p.set(11 + k, Math.round(1 + k * k * 0.16), c[2]);
      p.set(11 + k, Math.round(2 + k * k * 0.16), c[1]);
    }
    p.set(11, 0, c[3]);
    p.set(12, 0, c[2]);
    // El mandoble, plantado delante.
    p.vline(11, 20, 17, P.white);
    p.vline(12, 20, 17, P.mist);
    p.hline(8, 21, 8, P.gold);
    p.rect(11, 17, 2, 4, W[2]!);
    p.rect(11, 16, 2, 1, P.lemon);
  });
}

/** Las armas de leyenda: la espada de hielo, el martillo de oro y la lanza de fuego. */
export function legendRack(c: Cloth): PixelBuffer {
  return Prop.piece(22, 40, (p) => {
    // El armero, forrado de terciopelo y con el copete dorado.
    p.rect(0, 9, 22, 31, W[2]!);
    p.rect(2, 11, 18, 24, c[0]);
    for (let x = 3; x < 20; x += 4) p.vline(x, 11, 24, c[1]);
    p.rect(0, 7, 22, 3, P.amber);
    p.hline(0, 7, 22, P.lemon);
    p.ellipse(11, 7, 4, 3.4, P.gold);
    p.ellipse(11, 7, 2.4, 2, c[2]);
    p.rect(0, 35, 22, 5, W[3]!);
    p.hline(0, 35, 22, P.gold);
    p.hline(0, 39, 22, W[1]!);
    // La espada de hielo.
    p.vline(4, 12, 17, P.white);
    p.vline(5, 12, 17, P.cyan);
    p.set(4, 11, P.white);
    p.hline(2, 29, 6, P.fog);
    p.rect(4, 30, 2, 4, P.ocean);
    p.set(3, 15, P.sky);
    p.set(6, 20, P.sky);
    p.set(3, 24, P.sky);
    // El martillo de oro.
    p.vline(11, 13, 21, W[5]!);
    p.rect(8, 13, 7, 6, P.gold);
    p.hline(8, 13, 7, P.lemon);
    p.vline(14, 13, 6, P.amber);
    p.hline(8, 18, 7, P.rust);
    p.rect(10, 15, 3, 2, P.white);
    // La lanza de fuego.
    p.vline(18, 16, 18, W[4]!);
    p.set(18, 10, P.lemon);
    p.rect(17, 12, 3, 3, P.gold);
    p.set(18, 11, P.gold);
    p.set(16, 13, P.orange);
    p.set(20, 12, P.orange);
    p.set(19, 10, P.red);
    p.set(17, 9, P.red);
    p.hline(17, 15, 3, P.red);
  });
}

/** Pesas de bronce y mármol, con los cantos dorados. */
export function bronzeWeights(): PixelBuffer {
  return Prop.piece(30, 16, (p) => {
    for (const [x, r] of [
      [5, 4.5],
      [13, 3.4],
    ] as const) {
      p.ellipse(x, 16 - r, r, r, P.fog);
      p.ellipse(x - 0.5, 15.5 - r, r - 0.8, r - 0.8, P.mist);
      p.ellipse(x - 1.2, 14.8 - r, r / 2.4, r / 2.4, P.white);
      p.hline(Math.round(x - r), Math.round(16 - r), Math.round(r * 2), P.gold);
    }
    p.hline(15, 8, 15, P.mist);
    for (const x of [18, 27]) {
      p.ellipse(x, 8, 2.4, 6, P.rust);
      p.ellipse(x - 0.6, 7.6, 1.6, 4.8, P.amber);
      p.vline(x - 1, 5, 4, P.gold);
    }
    p.ellipse(22.5, 13.2, 3, 2.6, P.amber);
    p.ellipse(22, 12.6, 1.6, 1.3, P.gold);
    p.hline(21, 9, 4, P.rust);
    p.set(20, 10, P.rust);
    p.set(25, 10, P.rust);
  });
}

/** El campeón en mármol, con la espada en alto y el escudo, sobre su plinto con la placa. */
export function championStatue(): PixelBuffer {
  return Prop.piece(26, 52, (p) => {
    p.rect(4, 40, 18, 12, P.mist);
    p.vline(4, 40, 12, P.white);
    p.vline(21, 40, 12, P.fog);
    p.rect(3, 39, 20, 2, P.white);
    p.rect(3, 50, 20, 2, P.fog);
    p.rect(8, 43, 10, 5, P.gold);
    p.hline(9, 45, 8, P.rust);
    p.hline(10, 47, 6, P.rust);
    stamp(
      p,
      2,
      2,
      [
        '...w...................',
        '...w...................',
        '...w...................',
        '...w...................',
        '...w.......ll..........',
        '...w......wlll.........',
        '...w......wmlm.........',
        '...w......wmmd.........',
        '...w......lwmd.........',
        '...w.......md..........',
        '..www...wwlllmm........',
        '...ll..wwlllllmm.......',
        '...lm.wwllllllmmd......',
        '...wlwwlwllllmmdd......',
        '....wllmwllllmm.dwww...',
        '.....lm.wlllmmd.wwlmm..',
        '........wlllmmdwwlllmm.',
        '........gggggggwlggglm.',
        '........wlllmmdwlggglm.',
        '.......wwllmmmdwllglmd.',
        '.......wllwlmmddwllmmd.',
        '.......wlmwllmmd.lmmd..',
        '......wwlmwllmmd..dd...',
        '......wlm..wlmmdd......',
        '......wlm..wllmd.......',
        '......wlm...wlmd.......',
        '.....wwlm...wlmd.......',
        '.....wlm....wlmd.......',
        '.....wlm....wlmd.......',
        '.....wlmd...wlmd.......',
        '.....wlmd...wlmd.......',
        '....wllmd...wllmd......',
        '....lmmmd...lmmmd......',
        '...fffffffffffffff.....',
        '...ddddddddddddddd.....',
        '.......................',
        '.......................',
      ],
      { w: P.white, l: P.mist, m: P.fog, d: P.steel, g: P.gold, f: P.mist },
    );
  });
}

/** El estafermo: un caballero de madera que gira al golpearle el escudo y suelta la maza. */
export function quintain(c: Cloth): PixelBuffer {
  return Prop.piece(28, 40, (p) => {
    p.rect(8, 36, 13, 4, W[2]!);
    p.hline(8, 36, 13, P.gold);
    p.rect(13, 20, 3, 16, W[3]!);
    p.vline(13, 20, 16, W[5]!);
    // El sayo, partido de dos tonos.
    for (let y = 12; y < 25; y++) {
      const hw = 4 + Math.floor((y - 12) / 5);
      p.hline(14 - hw, y, hw, c[2]);
      p.hline(14, y, hw, c[1]);
      p.set(14 - hw, y, c[3]);
    }
    p.hline(8, 24, 13, P.gold);
    p.hline(3, 14, 22, W[4]!);
    p.hline(3, 15, 22, W[2]!);
    // La cabeza, con su yelmo de cubo y la cruz.
    p.rect(10, 2, 8, 10, P.steel);
    p.vline(10, 2, 10, P.fog);
    p.vline(11, 3, 8, P.mist);
    p.hline(10, 2, 8, P.fog);
    p.hline(10, 6, 8, P.black);
    p.vline(14, 5, 7, P.gold);
    p.hline(12, 9, 5, P.gold);
    p.set(14, 0, c[2]);
    p.set(14, 1, c[2]);
    // El escudo que se golpea y la bola con su cadena.
    p.ellipse(4, 17, 4, 5.5, P.gold);
    p.ellipse(4, 17, 3, 4.5, c[1]);
    p.vline(4, 13, 8, P.white);
    p.hline(1, 16, 6, P.white);
    for (let y = 15; y < 22; y++) p.set(25, y, y % 2 ? P.steel : P.fog);
    p.ellipse(25, 24, 2.5, 2.5, P.slate);
    p.set(24, 23, P.fog);
    for (const [x, y] of [
      [22, 24],
      [27, 24],
      [25, 27],
    ] as const)
      p.set(x, y, P.mist);
  });
}

/** El trofeo de la pared: el escudo del campeón sobre dos espadas cruzadas. */
export function crossedArms(c: Cloth): PixelBuffer {
  return Prop.piece(24, 24, (p) => {
    for (const [x0, x1] of [
      [2, 21],
      [21, 2],
    ] as const) {
      p.line(x0, 1, x1, 20, P.white);
      p.line(x0, 2, x1, 21, P.fog);
      const d = x1 > x0 ? 1 : -1;
      p.line(x1 - d * 5, 19, x1 - d, 15, P.gold);
      p.rect(x1 - (d > 0 ? 1 : 0), 20, 2, 3, P.amber);
    }
    for (let y = 4; y < 20; y++) {
      const hw = y < 12 ? 6 : Math.round(6 * Math.sqrt(Math.max(0, 1 - ((y - 12) / 8) ** 2)));
      p.hline(12 - hw, y, hw * 2, P.gold);
      if (hw > 1 && y > 4) {
        p.hline(13 - hw, y, hw - 1, c[2]);
        p.hline(12, y, hw - 1, c[1]);
      }
    }
    p.hline(6, 4, 12, P.lemon);
    stamp(p, 9, 7, ['g.gg.g', 'gggggg', 'agggga', '..gg..', '.gggg.', '..aa..'], {
      g: P.gold,
      a: P.amber,
    });
  });
}

// ---------- Galería de tiro ----------

/** La diana de los maestros: marco labrado con hojas de roble y la flecha de oro en el centro. */
export function masterTarget(arrows: number): PixelBuffer {
  return Prop.piece(24, 35, (p) => {
    // El caballete, de patas talladas.
    p.line(2, 34, 7, 16, W[4]!);
    p.line(3, 34, 8, 16, W[2]!);
    p.line(21, 34, 16, 16, W[4]!);
    p.line(20, 34, 15, 16, W[2]!);
    p.rect(4, 28, 16, 2, W[3]!);
    p.hline(4, 28, 16, P.gold);
    p.ellipse(12, 12, 11.5, 11.5, W[2]!);
    // La corona de hojas.
    for (let k = 0; k < 22; k++) {
      const a = (k * Math.PI) / 11;
      const x = Math.round(11.5 + Math.cos(a) * 10.8);
      const y = Math.round(11.5 + Math.sin(a) * 10.8);
      p.set(x, y, k % 2 ? P.leaf : P.lime);
      p.set(x + (k % 3 ? 1 : 0), y + (k % 3 ? 0 : 1), P.forest);
      if (k % 5 === 0) p.set(x, y, P.gold);
    }
    const rings: [number, string][] = [
      [9.4, P.gold],
      [8.7, P.white],
      [7.2, P.black],
      [5.7, P.sky],
      [4.2, P.red],
      [2.7, P.gold],
      [1.2, P.lemon],
    ];
    for (const [r, c] of rings) p.ellipse(12, 12, r, r, c);
    const spots: [number, number][] = [
      [15, 8],
      [8, 15],
      [15, 15],
      [8, 8],
    ];
    for (let k = 0; k < Math.min(arrows, spots.length); k++) {
      const [x, y] = spots[k]!;
      p.set(x, y, W[1]!);
      p.line(x, y, x + 2, y - 2, W[6]!);
      p.set(x + 2, y - 3, k % 2 ? P.white : P.red);
      p.set(x + 3, y - 2, k % 2 ? P.white : P.red);
    }
    // La de oro, clavada en el centro.
    p.line(12, 12, 16, 8, P.gold);
    p.set(17, 7, P.white);
    p.set(16, 6, P.lemon);
    p.set(18, 8, P.lemon);
  });
}

/** El ciervo de madera que corre por su raíl: la diana pintada en el costado y la manivela. */
export function runningStag(): PixelBuffer {
  return Prop.piece(20, 36, (p) => {
    stamp(
      p,
      0,
      0,
      [
        't..t...t..t.........',
        '.t.tt.tt.t..........',
        '.ttt.t.ttt..........',
        '...tt.tt............',
        '....tooT............',
        '...ooooo............',
        '.cooookoo...........',
        'kccoooooo...........',
        'cccooorr............',
        '...oooor............',
        '...coooor...........',
        '...cooooooooooor.w..',
        '...ccooowwwooooorw..',
        '...ccooWrrrWooorr...',
        '...ccoWrgggrWoorr...',
        '....cowrglgrwoorr...',
        '....ccWrgggrWoorr...',
        '.....cowrrrwooorr...',
        '.....ccoowwooorrr...',
        '.....coor....corr...',
        '.....cor......cor...',
        '.....cor......cor...',
        '.....cor.....cor....',
        '......cr.....cor....',
      ],
      {
        t: P.sand,
        T: P.tan,
        o: P.oak,
        c: P.clay,
        r: P.rust,
        k: P.black,
        w: P.white,
        W: P.white,
        g: P.gold,
        l: P.lemon,
      },
    );
    // El raíl con sus ruedas y la manivela.
    p.rect(4, 24, 13, 2, W[3]!);
    p.hline(4, 24, 13, W[5]!);
    for (const x of [6, 14]) {
      p.ellipse(x + 0.5, 28, 2.6, 2.6, P.slate);
      p.ellipse(x + 0.5, 28, 1.4, 1.4, P.gold);
    }
    p.rect(0, 31, 20, 2, W[4]!);
    p.hline(0, 31, 20, P.gold);
    p.hline(0, 32, 20, W[2]!);
    for (const x of [2, 9, 16]) p.rect(x, 33, 2, 3, W[3]!);
    p.vline(18, 27, 5, P.amber);
    p.set(19, 27, P.gold);
  });
}

/** El arco de la reina y su carcaj de plata, en un tocón vivo con brotes (bajo la ventana). */
export function elvenStand(): PixelBuffer {
  return Prop.piece(24, 32, (p) => {
    // El tocón, con raíces y setas.
    for (let y = 18; y < 32; y++) {
      const root = Math.max(0, y - 27);
      p.hline(4 - root, y, 15 + root * 2, W[3]!);
      p.set(4 - root, y, W[5]!);
      p.set(5 - root, y, W[4]!);
      p.set(18 + root, y, W[1]!);
      if (y % 3 === 0) p.hline(9 + (y % 4), y, 3, W[2]!);
    }
    p.ellipse(11.5, 18, 7.5, 2, W[5]!);
    p.ellipse(11.5, 18, 4.5, 1.1, W[4]!);
    p.set(11, 18, W[2]!);
    for (const [x, y] of [
      [3, 24],
      [5, 22],
      [19, 26],
    ] as const) {
      p.hline(x - 1, y, 3, P.leaf);
      p.set(x, y - 1, P.lime);
    }
    p.rect(20, 28, 3, 1, P.red);
    p.set(21, 29, P.sand);
    // El carcaj, con las flechas emplumadas en blanco y oro.
    p.rect(5, 8, 6, 10, P.fog);
    p.vline(5, 8, 10, P.white);
    p.vline(10, 8, 10, P.steel);
    p.hline(5, 10, 6, P.gold);
    p.hline(5, 15, 6, P.gold);
    p.set(7, 12, P.lime);
    p.set(8, 13, P.lime);
    for (const [x, y] of [
      [5, 3],
      [7, 1],
      [9, 2],
      [10, 4],
    ] as const) {
      p.vline(x, y + 2, 6 - (y > 3 ? 1 : 0), W[6]!);
      p.set(x, y, P.white);
      p.set(x, y + 1, P.gold);
      p.set(x - 1, y + 1, P.white);
    }
    // El arco, de madera viva con las puntas de oro, y su cuerda que brilla.
    for (let y = 0; y < 30; y++) {
      const dx = Math.round(Math.sin((y / 29) * Math.PI) * 5);
      p.set(15 + dx, y, y % 7 === 3 ? P.lime : P.leaf);
      p.set(16 + dx, y, P.forest);
    }
    p.vline(15, 1, 28, P.lemon);
    p.set(15, 0, P.gold);
    p.set(15, 29, P.gold);
    p.rect(19, 13, 3, 4, P.gold);
    p.set(23, 10, P.lime);
    p.set(23, 19, P.lime);
  });
}

/** La gran ballesta de asedio, en su carro, con el virote puesto. */
export function arbalest(): PixelBuffer {
  return Prop.piece(38, 34, (p) => {
    // La cureña, hacia arriba.
    p.line(6, 25, 32, 10, W[3]!);
    p.line(6, 24, 32, 9, W[5]!);
    p.line(6, 26, 32, 11, W[3]!);
    p.line(6, 27, 32, 12, W[1]!);
    // Las palas de acero y la cuerda tensa.
    for (let k = 0; k < 14; k++) {
      const y = k * 1.5;
      p.set(Math.round(31 - Math.abs(k - 7) * 0.9), Math.round(y), P.fog);
      p.set(Math.round(32 - Math.abs(k - 7) * 0.9), Math.round(y), P.mist);
      p.set(Math.round(33 - Math.abs(k - 7) * 0.9), Math.round(y), P.slate);
    }
    p.line(25, 0, 13, 19, P.sand);
    p.line(26, 20, 13, 19, P.sand);
    p.rect(29, 8, 5, 5, P.gold);
    p.set(29, 8, P.lemon);
    // El virote, con la punta de oro.
    p.line(13, 19, 36, 6, P.mist);
    p.set(37, 5, P.gold);
    p.set(36, 5, P.lemon);
    p.set(13, 18, P.red);
    p.set(14, 17, P.red);
    // El carro y las ruedas.
    p.line(12, 24, 9, 31, W[4]!);
    p.line(20, 18, 26, 31, W[4]!);
    p.rect(4, 28, 28, 2, W[3]!);
    p.hline(4, 28, 28, W[5]!);
    for (const x of [8, 28]) {
      p.ellipse(x, 29.5, 4.5, 4.5, W[2]!);
      p.ellipse(x, 29.5, 3.2, 3.2, W[4]!);
      p.line(x - 3, 29, x + 2, 29, W[2]!);
      p.line(x, 27, x, 32, W[2]!);
      p.set(x, 29, P.gold);
    }
    // El torno de la cuerda.
    p.ellipse(8, 23, 2.4, 2.4, P.slate);
    p.set(8, 22, P.fog);
    p.line(8, 23, 4, 20, P.steel);
  });
}

/** El armero de los tres arcos: el de oro, el de hueso y el de tejo. */
export function threeBows(): PixelBuffer {
  return Prop.piece(24, 40, (p) => {
    p.rect(0, 35, 24, 5, W[2]!);
    p.hline(0, 35, 24, P.gold);
    p.rect(0, 5, 24, 2, W[4]!);
    p.hline(0, 5, 24, P.gold);
    p.vline(0, 5, 31, W[3]!);
    p.vline(23, 5, 31, W[1]!);
    for (let x = 2; x < 23; x += 3) p.set(x, 3 + (x % 2), x % 2 ? P.lime : P.leaf);
    const bows: [number, string, string][] = [
      [4, P.gold, P.amber],
      [11, P.white, P.fog],
      [18, W[5]!, W[3]!],
    ];
    for (const [x, l, d] of bows) {
      for (let y = 0; y < 32; y++) {
        const dx = Math.round(Math.sin((y / 31) * Math.PI) * 3 - (y < 3 || y > 28 ? 1 : 0));
        p.set(x + dx, y + 3, l);
        p.set(x + dx + 1, y + 3, d);
      }
      p.vline(x, 4, 30, P.mist);
      p.rect(x + 3, 17, 2, 4, P.red);
    }
  });
}

// ---------- Biblioteca ----------

/**
 * La estantería arcana: copete de arco con el ojo que todo lo lee, puertas de rejilla y, entre los
 * libros de siempre, algunos que se encienden solos.
 */
export function arcaneCase(seed: number): PixelBuffer {
  return Prop.piece(26, 52, (p) => {
    for (let x = 0; x < 26; x++) {
      const k = Math.round(7 * Math.sin((x / 25) * Math.PI));
      p.vline(x, 8 - k, k + 2, W[2]!);
      p.set(x, 8 - k, P.gold);
      p.set(x, 9 - k, W[4]!);
    }
    p.ellipse(13, 6, 4, 2.4, P.white);
    p.ellipse(13, 6, 1.8, 2, seed % 2 ? P.cyan : P.lime);
    p.vline(13, 5, 2, P.black);
    p.rect(0, 9, 26, 43, W[2]!);
    p.rect(2, 11, 22, 38, P.black);
    p.vline(0, 9, 43, P.amber);
    p.vline(25, 9, 43, W[1]!);
    p.hline(0, 9, 26, P.gold);
    const spines = [P.wine, P.ocean, P.forest, P.grape, P.rust, P.slate, P.brick, P.deep];
    let k = seed * 5 + 1;
    [22, 34, 46].forEach((sy, row) => {
      p.rect(0, sy, 26, 2, W[4]!);
      p.hline(0, sy, 26, P.gold);
      p.hline(0, sy + 1, 26, W[2]!);
      let x = 3;
      while (x < 22) {
        const w = 2 + (k % 2);
        const h = 7 + ((k * 5) % 4);
        if (x + w > 23) break;
        const lit = (k + row) % 5 === 2;
        const c = lit ? [P.sky, P.rose, P.leaf][k % 3]! : spines[k % spines.length]!;
        p.rect(x, sy - h, w, h, c);
        p.vline(x, sy - h, h, lit ? [P.cyan, P.coral, P.lime][k % 3]! : c);
        p.hline(x, sy - h + 2, w, lit ? P.white : P.gold);
        p.hline(x, sy - 2, w, P.amber);
        if (lit) p.set(x + 1, sy - h - 1, P.white);
        x += w + (k % 6 === 0 ? 1 : 0);
        k++;
      }
    });
    p.rect(0, 49, 26, 3, W[3]!);
    p.hline(0, 49, 26, P.gold);
    p.rect(11, 50, 4, 1, P.gold);
  });
}

/** La escalera corredera, con sus ruedas y el raíl de latón. */
export function railLadder(): PixelBuffer {
  return Prop.piece(14, 54, (p) => {
    p.hline(0, 3, 14, P.gold);
    p.hline(0, 4, 14, P.rust);
    p.line(4, 1, 1, 51, W[5]!);
    p.line(9, 1, 12, 51, W[4]!);
    p.line(5, 1, 2, 51, W[3]!);
    for (let y = 8; y < 50; y += 6) {
      const k = y / 51;
      p.hline(Math.round(5 - 3 * k), y, Math.round(4 + 6 * k), W[5]!);
      p.hline(Math.round(5 - 3 * k), y + 1, Math.round(4 + 6 * k), W[2]!);
    }
    for (const x of [1, 12]) {
      p.ellipse(x + 0.5, 52.5, 1.6, 1.6, P.gold);
      p.set(x, 52, P.rust);
    }
    p.ellipse(4, 3.5, 1.5, 1.5, P.lemon);
    p.ellipse(10, 3.5, 1.5, 1.5, P.lemon);
  });
}

/** El escritorio del archimago: la bola de cristal, el tomo de runas y la pluma que escribe. */
export function archmageDesk(c: Cloth): PixelBuffer {
  return Prop.piece(30, 30, (p) => {
    p.rect(0, 17, 30, 3, W[3]!);
    p.hline(0, 17, 30, W[5]!);
    p.hline(1, 18, 28, c[1]);
    p.hline(0, 19, 30, P.amber);
    p.rect(1, 20, 9, 9, W[3]!);
    p.rect(20, 20, 9, 9, W[3]!);
    for (const x of [2, 21])
      for (const y of [21, 25]) {
        p.rect(x, y, 7, 3, W[4]!);
        p.hline(x, y, 7, W[5]!);
        p.set(x + 3, y + 1, P.gold);
      }
    for (const x of [1, 7, 20, 26]) p.rect(x, 29, 3, 1, P.gold);
    // El tomo abierto, con las runas encendidas y una hoja que se pasa.
    p.rect(11, 14, 12, 3, P.white);
    p.hline(10, 16, 14, c[0]);
    p.vline(17, 13, 4, P.fog);
    for (const x of [12, 14, 19, 21]) p.set(x, 15, P.cyan);
    p.line(17, 13, 20, 10, P.white);
    p.line(18, 13, 21, 11, P.mist);
    p.set(16, 11, P.cyan);
    p.set(14, 9, P.sky);
    p.set(19, 8, P.cyan);
    // La bola de cristal en su garra de oro.
    p.ellipse(5, 9, 4.6, 4.6, c[0]);
    p.ellipse(5, 9, 3.8, 3.8, P.ocean);
    p.ellipse(4.4, 8.6, 2.6, 2.6, P.sky);
    p.ellipse(5.5, 10, 1.6, 1.4, P.cyan);
    p.set(3, 7, P.white);
    p.hline(2, 14, 7, P.gold);
    p.hline(1, 16, 9, P.amber);
    p.set(2, 13, P.gold);
    p.set(8, 13, P.gold);
    p.rect(4, 14, 3, 2, P.gold);
    // El candelabro y la pluma.
    p.rect(25, 14, 3, 3, P.black);
    p.set(26, 14, P.grape);
    p.line(26, 13, 29, 6, P.white);
    p.line(27, 13, 29, 9, P.mist);
  });
}

/** El planetario de latón: los mundos dan vueltas a su sol (`turn`, de 0 a `TURNS` − 1). */
export function orrery(turn = 0): PixelBuffer {
  return Prop.piece(12, 38, (p) => {
    // El trípode.
    p.rect(2, 35, 8, 3, W[3]!);
    p.hline(2, 35, 8, P.gold);
    p.rect(5, 22, 2, 13, P.amber);
    p.vline(5, 22, 13, P.gold);
    p.rect(4, 28, 4, 2, P.gold);
    // El horizonte y el meridiano.
    for (let a = 0; a < 60; a++) {
      const t = (a / 60) * Math.PI * 2;
      p.set(Math.round(5.5 + Math.cos(t) * 5.4), Math.round(13 + Math.sin(t) * 8.6), P.amber);
      if (Math.sin(t) > -0.1)
        p.set(Math.round(5.5 + Math.cos(t) * 5.4), Math.round(14 + Math.sin(t) * 2), P.gold);
    }
    const a = (turn / TURNS) * Math.PI * 2;
    const worlds: [number, number, string, string][] = [
      [4.5, a, P.sky, P.leaf],
      [3.4, -a * 2 + 2, P.coral, P.red],
    ];
    const put = ([r, t, l, d]: [number, number, string, string]) => {
      const x = Math.round(5 + Math.cos(t) * r);
      const y = Math.round(13 + Math.sin(t) * r * 0.5);
      p.rect(x, y, 2, 2, l);
      p.set(x + 1, y + 1, d);
    };
    worlds.filter(([, t]) => Math.sin(t) < 0).forEach(put);
    p.ellipse(6, 13.5, 2.6, 2.6, P.gold);
    p.ellipse(5.6, 13, 1.7, 1.7, P.lemon);
    p.set(5, 12, P.white);
    worlds.filter(([, t]) => Math.sin(t) >= 0).forEach(put);
    p.set(5, 3, P.gold);
    p.rect(5, 1, 2, 2, P.lemon);
  });
}

/** El atril del águila, con el libro que se abre solo y su luz. */
export function eagleLectern(c: Cloth): PixelBuffer {
  return Prop.piece(26, 40, (p) => {
    p.rect(6, 36, 14, 4, W[3]!);
    p.hline(6, 36, 14, P.gold);
    p.rect(11, 22, 4, 14, P.amber);
    p.vline(11, 22, 14, P.gold);
    p.rect(10, 28, 6, 2, P.gold);
    // El águila, con las alas abiertas que sostienen el libro.
    stamp(
      p,
      0,
      9,
      [
        'g........................g',
        'gg......................gg',
        'aggg..................ggga',
        '.agggg....llll......gggga.',
        '..aggggg.lkllkl..gggggga..',
        '...agggggglyyglggggggga...',
        '....aagggggyygggggggaa....',
        '.....aaggglgglgggggaa.....',
        '.......aagglgggggaa.......',
        '........aaglgglga.........',
        '.........aglglga..........',
        '..........aggga...........',
        '..........y..y............',
      ],
      { g: P.gold, l: P.lemon, a: P.rust, k: P.black, y: P.orange },
    );
    // El libro, abierto encima, con las letras encendidas.
    p.rect(1, 3, 11, 6, P.white);
    p.rect(14, 3, 11, 6, P.white);
    p.hline(0, 9, 26, c[1]);
    p.hline(0, 10, 26, c[0]);
    p.vline(12, 2, 8, P.fog);
    p.vline(13, 2, 8, P.mist);
    for (const y of [4, 6]) {
      p.hline(3, y, 7, P.sky);
      p.hline(16, y, 7, P.sky);
    }
    p.set(4, 4, P.cyan);
    p.set(19, 6, P.cyan);
    p.set(9, 1, P.cyan);
    p.set(16, 0, P.white);
    p.set(20, 1, P.cyan);
  });
}

/** Un libro que vuela, con las tapas por alas (de color `k`). */
export function flyingBook(k: number): PixelBuffer {
  const c = [P.wine, P.ocean, P.grape][k % 3]!;
  const l = [P.red, P.sky, P.rose][k % 3]!;
  return Prop.piece(13, 8, (p) => {
    p.line(0, 1, 6, 5, c);
    p.line(12, 1, 6, 5, c);
    p.line(0, 2, 6, 6, c);
    p.line(12, 2, 6, 6, c);
    p.line(1, 0, 6, 4, P.white);
    p.line(11, 0, 6, 4, P.white);
    p.line(2, 0, 6, 3, P.mist);
    p.line(10, 0, 6, 3, P.mist);
    p.set(0, 1, l);
    p.set(12, 1, l);
    p.set(6, 6, P.gold);
    p.set(6, 7, P.amber);
  });
}
