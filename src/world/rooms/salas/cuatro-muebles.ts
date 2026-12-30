/**
 * Muebles de las obras maestras de las salas que acaban en el nivel 4 (ver `maestras-cuatro.ts`).
 * Miden como los del nivel 3 a los que sustituyen y tienen en el mismo sitio lo que usa la gente
 * (la boca de la fragua, el borde del caldero, los colchones): quien trabaja con ellos, las luces
 * y los vapores siguen cayendo donde deben.
 */
import { P, type Ramp } from '../../../art/palette';
import type { PixelBuffer } from '../../../art/pixel';
import { TINTS, TINT_IDS } from '../../../data/custom';
import { stoneWall } from '../../paint';
import * as Prop from '../../props';
import { W } from './kit';
import { gem, stamp } from './maestras-kit';
import { candleOn, cheese, jar, loaf, folkPatch, patchwork } from './piezas';
import type { Cloth } from './tintes';

const RAINBOW: readonly Cloth[] = TINT_IDS.map((id) => TINTS[id].ramp);

/** Pata de león dorada bajo un tablero. */
function paw(p: PixelBuffer, x: number, y0: number, y1: number) {
  p.rect(x, y0, 3, y1 - y0, P.amber);
  p.vline(x, y0, y1 - y0, P.gold);
  p.hline(x - 1, y1 - 1, 5, P.rust);
}

// ---------- Recibidor y armería ----------

/** El banco de respeto: madera dorada, asiento de terciopelo y dos cojines. */
export function velvetBench(c: Cloth): PixelBuffer {
  return Prop.piece(26, 11, (p) => {
    p.rect(1, 2, 24, 4, c[1]);
    p.hline(1, 2, 24, c[2]);
    p.hline(0, 6, 26, P.gold);
    p.hline(0, 7, 26, P.rust);
    for (const x of [2, 12, 21]) paw(p, x, 7, 11);
    for (const x of [2, 17]) {
      p.rect(x, 0, 7, 4, c[2]);
      p.hline(x, 0, 7, c[3]);
      p.set(x + 3, 2, P.gold);
    }
  });
}

/** El atril dorado con el libro de honor. */
export function honorLectern(c: Cloth): PixelBuffer {
  return Prop.piece(16, 26, (p) => {
    p.rect(0, 1, 7, 5, P.white);
    p.rect(9, 1, 7, 5, P.white);
    p.rect(7, 1, 2, 5, P.fog);
    for (const y of [2, 4]) {
      p.hline(1, y, 5, c[1]);
      p.hline(10, y, 5, P.fog);
    }
    p.rect(1, 2, 2, 2, P.gold);
    p.hline(0, 6, 16, c[1]);
    p.rect(0, 7, 16, 2, P.amber);
    p.hline(0, 7, 16, P.lemon);
    // El paño que cuelga, con la jarra bordada.
    p.rect(4, 9, 8, 9, c[1]);
    p.vline(4, 9, 9, c[2]);
    p.rect(6, 11, 3, 4, P.gold);
    p.set(9, 12, P.gold);
    p.hline(6, 11, 3, P.white);
    for (let x = 4; x < 12; x += 2) p.set(x, 18, P.gold);
    p.rect(6, 18, 4, 5, P.amber);
    p.vline(6, 18, 5, P.gold);
    p.rect(2, 23, 12, 3, W[3]!);
    p.hline(2, 23, 12, P.gold);
    p.line(14, 0, 15, 3, P.white);
  });
}

/** La armadura de gala: acero bruñido con filos de latón viejo, penacho y faldón del color. */
export function paradeArmor(c: Cloth): PixelBuffer {
  return Prop.piece(18, 32, (p) => {
    p.rect(4, 29, 10, 3, W[3]!);
    p.hline(4, 29, 10, P.tan);
    p.rect(8, 22, 2, 7, W[4]!);
    // El faldón, de dos colores.
    for (let y = 19; y < 27; y++) {
      const hw = 4 + Math.floor((y - 19) / 3);
      p.hline(9 - hw, y, hw, c[1]);
      p.hline(9, y, hw, c[0]);
    }
    p.hline(3, 26, 12, P.tan);
    // El peto y las hombreras.
    p.ellipse(9, 15, 5.5, 5.5, P.steel);
    p.ellipse(7.8, 13.8, 3.6, 4, P.fog);
    p.set(6, 12, P.white);
    p.vline(9, 11, 8, P.tan);
    p.hline(5, 19, 8, P.tan);
    for (const x of [3, 15]) {
      p.ellipse(x, 11.5, 3, 2.4, x < 9 ? P.mist : P.fog);
      p.hline(x - 2, 13, 5, P.tan);
    }
    // El yelmo con el penacho.
    p.ellipse(9, 6, 3.8, 4.2, P.steel);
    p.ellipse(8, 5, 2.4, 2.8, P.mist);
    p.hline(6, 6, 7, P.black);
    p.vline(9, 6, 4, P.tan);
    p.hline(6, 9, 7, P.tan);
    for (let k = 0; k < 6; k++) {
      p.set(9 + k, Math.round(0.6 + k * k * 0.2), c[2]);
      p.set(9 + k, Math.round(1.6 + k * k * 0.2), c[1]);
    }
    p.set(9, 0, c[3]);
  });
}

/** Marco dorado encima de un estante o de un armero ya dibujado. */
export function gild(img: PixelBuffer, c: Cloth): PixelBuffer {
  const [w, h] = [img.w, img.h];
  img.hline(1, 1, w - 2, P.lemon);
  img.hline(1, 2, w - 2, P.amber);
  img.hline(1, h - 2, w - 2, P.gold);
  img.vline(1, 1, h - 2, P.gold);
  img.vline(w - 2, 1, h - 2, P.amber);
  for (const [x, y] of [
    [0, 0],
    [w - 4, 0],
    [0, h - 4],
    [w - 4, h - 4],
  ] as const)
    gem(img, x, y, [c[0], c[1], c[2]]);
  return img;
}

// ---------- Enfermería ----------

/** El catre bueno: cabecero de tablas con la hoja tallada, dos almohadas y colcha gruesa. */
export function carvedCot(q: readonly string[]): PixelBuffer {
  return Prop.piece(28, 16, (b) => {
    for (const x of [2, 24]) b.rect(x, 12, 2, 4, W[3]!);
    b.rect(2, 9, 25, 3, W[4]!);
    b.hline(2, 9, 25, W[5]!);
    b.hline(2, 11, 25, W[2]!);
    b.rect(3, 5, 23, 4, P.white);
    b.hline(3, 8, 23, P.mist);
    b.rect(3, 1, 7, 5, P.white);
    b.hline(3, 5, 7, P.fog);
    b.hline(3, 3, 7, P.mist);
    // La colcha, hasta media cama, con el embozo vuelto.
    b.rect(14, 4, 12, 5, q[1]!);
    b.hline(14, 4, 12, q[2]!);
    b.hline(14, 8, 12, q[0]!);
    b.rect(13, 4, 2, 5, P.white);
    b.vline(14, 5, 4, P.mist);
    for (const x of [17, 21, 25]) b.set(x, 6, q[2]!);
    // El cabecero y los pies, por delante.
    b.rect(0, 0, 3, 15, W[4]!);
    b.vline(0, 0, 15, W[5]!);
    b.vline(2, 0, 15, W[3]!);
    b.set(1, 3, P.leaf);
    b.set(1, 4, P.forest);
    b.rect(26, 5, 2, 10, W[4]!);
    b.vline(26, 5, 10, W[5]!);
  });
}

/** La mesa del boticario mayor: nogal con tapa de mármol, alambique chico, ramo y el libro. */
export function healerMarble(c: Cloth): PixelBuffer {
  return Prop.piece(24, 21, (p) => {
    p.rect(0, 11, 24, 3, P.mist);
    p.hline(0, 11, 24, P.white);
    p.hline(0, 13, 24, W[4]!);
    p.rect(2, 14, 20, 5, W[3]!);
    p.hline(2, 14, 20, W[2]!);
    p.rect(10, 15, 4, 3, P.white);
    p.rect(11, 14, 2, 5, P.white);
    for (const x of [2, 19]) p.rect(x, 14, 3, 7, W[4]!);
    candleOn(p, 1, 11, 4);
    p.ellipse(8, 8, 3, 3, P.mist);
    p.ellipse(8, 8.6, 2.2, 1.8, c[2]);
    p.rect(7, 3, 2, 3, P.white);
    p.line(9, 3, 13, 7, P.fog);
    p.rect(12, 7, 3, 4, P.mist);
    p.rect(12, 9, 3, 2, P.cyan);
    // El ramo de manzanilla.
    p.rect(18, 7, 4, 4, P.sky);
    p.vline(18, 7, 4, P.mist);
    for (const [x, y] of [
      [17, 4],
      [20, 2],
      [22, 5],
    ] as const) {
      p.line(20, 7, x, y, P.leaf);
      p.rect(x - 1, y - 1, 3, 2, P.white);
      p.set(x, y - 1, P.gold);
    }
  });
}

/** El botiquín de vitrina: arco de nogal con la cruz y tarros de loza con luz dentro. */
export function apothecaryCase(c: Cloth): PixelBuffer {
  return Prop.piece(24, 38, (p) => {
    for (let x = 0; x < 24; x++) {
      const k = Math.round(6 * Math.sin((x / 23) * Math.PI));
      p.vline(x, 7 - k, k + 2, W[4]!);
      p.set(x, 7 - k, W[5]!);
    }
    p.rect(11, 3, 2, 5, c[2]);
    p.rect(9, 4, 6, 2, c[2]);
    p.rect(0, 8, 24, 30, W[4]!);
    p.rect(3, 9, 18, 25, W[1]!);
    p.hline(0, 8, 24, W[5]!);
    p.vline(0, 8, 30, W[5]!);
    p.vline(23, 8, 30, W[2]!);
    const tones = [P.lime, P.rose, P.cyan, P.gold, P.coral];
    let k = 0;
    for (const y of [16, 25, 33]) {
      p.hline(3, y, 18, W[5]!);
      for (let x = 4; x < 19; x += 4, k++) {
        if (k % 3 === 0) {
          p.rect(x, y - 5, 3, 5, P.white);
          p.hline(x, y - 3, 3, P.ocean);
          p.set(x + 1, y - 6, P.tan);
        } else {
          p.rect(x, y - 4, 3, 4, tones[k % 5]!);
          p.set(x, y - 3, P.white);
          p.set(x + 1, y - 5, P.tan);
        }
      }
    }
    p.rect(0, 35, 24, 3, W[3]!);
    p.hline(0, 35, 24, W[5]!);
  });
}

/** La fuente de lavarse: la concha de mármol con su caño de estaño. */
export function shellBasin(c: Cloth): PixelBuffer {
  return Prop.piece(14, 20, (p) => {
    p.ellipse(7, 4, 5, 4.5, P.white);
    for (const x of [4, 7, 10]) p.vline(x, 1, 6, P.mist);
    p.rect(6, 4, 3, 2, P.steel);
    p.vline(7, 6, 4, P.cyan);
    p.ellipse(7, 10, 7, 2.6, P.white);
    p.ellipse(7, 9.6, 5, 1.3, P.sky);
    p.rect(5, 12, 4, 6, P.mist);
    p.vline(5, 12, 6, P.white);
    p.hline(4, 14, 6, c[2]);
    p.rect(3, 18, 8, 2, P.steel);
  });
}

// ---------- Capilla ----------

/** El altar mayor: retablillo de oro con el sol, y el frontal bordado. */
export function goldAltar(c: Cloth): PixelBuffer {
  return Prop.piece(32, 31, (p) => {
    // El sol, entre dos ramos de velas.
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6;
      p.line(
        16,
        8,
        Math.round(16 + Math.cos(a) * 7),
        Math.round(8 + Math.sin(a) * 7),
        k % 2 ? P.amber : P.gold,
      );
    }
    p.ellipse(16.5, 8.5, 4, 4, P.gold);
    p.ellipse(16, 8, 2.6, 2.6, P.white);
    p.rect(15, 13, 3, 3, P.amber);
    for (const [x, h] of [
      [3, 6],
      [8, 4],
      [23, 4],
      [28, 6],
    ] as const) {
      p.rect(x - 1, 15, 4, 1, P.gold);
      candleOn(p, x, 15, h);
    }
    p.rect(0, 16, 32, 3, P.white);
    p.hline(0, 18, 32, P.gold);
    p.rect(1, 19, 30, 12, c[1]);
    p.hline(1, 19, 30, c[0]);
    for (const x of [1, 11, 20, 29]) {
      p.rect(x, 19, 2, 12, P.amber);
      p.vline(x, 19, 12, P.gold);
    }
    for (const x of [6, 16, 25]) {
      p.rect(x - 1, 22, 3, 6, P.gold);
      p.rect(x - 2, 24, 5, 2, P.gold);
      p.set(x, 25, P.white);
    }
    for (let x = 3; x < 30; x += 2) p.set(x, 30, P.gold);
  });
}

/** El ángel de mármol y oro, con las alas abiertas y la lámpara en las manos. */
export function angel(): PixelBuffer {
  return Prop.piece(22, 42, (p) => {
    p.rect(5, 33, 12, 9, P.mist);
    p.hline(4, 32, 14, P.gold);
    p.vline(5, 33, 9, P.white);
    p.hline(4, 41, 14, P.fog);
    p.rect(9, 35, 4, 4, P.gold);
    // Las alas, pluma a pluma.
    for (const d of [-1, 1])
      for (let k = 0; k < 7; k++) {
        const x = 11 + d * (3 + k);
        const y = 13 - Math.round(k * 1.5);
        const n = 14 - Math.abs(k - 3) * 2;
        p.vline(x, y, n, k % 2 ? P.white : P.mist);
        p.set(x, y + n, P.gold);
        p.set(x, y, P.gold);
      }
    // La túnica.
    for (let y = 12; y < 32; y++) {
      const hw = 3 + Math.floor((y - 12) / 6);
      p.hline(11 - hw, y, hw * 2, P.white);
      p.set(10 + hw, y, P.fog);
      p.set(9 + hw, y, P.mist);
      if (y > 18) p.set(11 - (y % 2), y, P.mist);
    }
    p.hline(8, 18, 6, P.gold);
    p.hline(5, 31, 12, P.gold);
    p.ellipse(11, 8, 2.8, 3.2, P.skin);
    p.hline(8, 5, 6, P.gold);
    p.vline(8, 5, 4, P.gold);
    p.vline(13, 5, 4, P.amber);
    p.hline(8, 1, 6, P.lemon);
    p.set(7, 2, P.gold);
    p.set(14, 2, P.gold);
    p.rect(9, 14, 4, 4, P.lemon);
    p.rect(10, 15, 2, 2, P.white);
  });
}

/** El órgano: los tubos en tres torres, el teclado y la caja tallada del color. */
export function pipeOrgan(c: Cloth): PixelBuffer {
  return Prop.piece(34, 50, (p) => {
    p.rect(1, 6, 32, 28, P.umber);
    for (let x = 2; x < 32; x += 3) {
      const u = Math.abs(((x - 2) % 15) - 6) / 7;
      const top = Math.round(3 + (x > 11 && x < 22 ? 0 : 5) + u * 7);
      p.rect(x, top, 2, 32 - top, P.gold);
      p.vline(x, top, 32 - top, P.lemon);
      p.vline(x + 1, top + 1, 31 - top, P.amber);
      p.hline(x, 28, 2, P.black);
      p.set(x, top, P.white);
    }
    for (const x of [0, 11, 22, 32]) {
      p.rect(x, 2, 2, 33, W[3]!);
      p.vline(x, 2, 33, W[5]!);
      p.rect(x, 0, 2, 2, P.gold);
    }
    p.rect(0, 33, 34, 3, c[1]);
    p.hline(0, 33, 34, P.gold);
    p.rect(6, 36, 22, 2, P.white);
    for (let x = 7; x < 28; x += 2) p.set(x, 36, P.black);
    p.rect(4, 38, 26, 2, W[5]!);
    p.rect(2, 40, 30, 10, W[3]!);
    for (const x of [4, 14, 24]) {
      p.rect(x, 42, 7, 6, c[0]);
      p.hline(x, 42, 7, P.gold);
      p.set(x + 3, 45, P.lemon);
    }
    p.hline(1, 49, 32, P.amber);
  });
}

// ---------- Mapas ----------

/** La mesa del almirante: el globo, la carta con sus fichas y el sextante. */
export function admiralTable(c: Cloth): PixelBuffer {
  return Prop.piece(26, 22, (p) => {
    p.rect(0, 12, 26, 3, W[4]!);
    p.hline(0, 12, 26, P.gold);
    p.rect(3, 12, 17, 1, P.white);
    p.rect(3, 13, 17, 3, P.sand);
    p.set(6, 14, P.leaf);
    p.hline(9, 14, 5, c[2]);
    p.set(16, 13, P.red);
    p.rect(1, 15, 24, 3, W[3]!);
    p.hline(6, 16, 3, P.gold);
    p.hline(17, 16, 3, P.gold);
    paw(p, 2, 18, 22);
    paw(p, 21, 18, 22);
    // El barquito, la vela y el globo.
    p.hline(8, 11, 7, W[5]!);
    p.hline(9, 12, 5, W[3]!);
    p.vline(11, 4, 7, P.gold);
    p.rect(9, 5, 5, 4, P.white);
    p.hline(9, 8, 5, P.mist);
    p.set(12, 4, P.red);
    candleOn(p, 2, 12, 4);
    p.ellipse(21, 7, 3.6, 3.6, P.gold);
    p.ellipse(21, 7, 2.8, 2.8, P.sky);
    p.rect(20, 6, 2, 2, P.leaf);
    p.vline(21, 10, 2, P.amber);
  });
}

/** El gran catalejo de latón, sobre un trípode de tres patas labradas. */
export function brassScope(c: Cloth): PixelBuffer {
  return Prop.piece(12, 31, (p) => {
    p.line(6, 13, 0, 30, W[4]!);
    p.line(6, 13, 11, 30, W[4]!);
    p.line(6, 13, 6, 30, W[2]!);
    p.hline(3, 22, 7, P.gold);
    for (let k = 0; k < 4; k++) p.line(1, 9 + k, 9, 3 + k, [P.lemon, P.gold, P.amber, P.rust][k]!);
    p.rect(8, 1, 4, 6, P.gold);
    p.vline(11, 1, 6, P.cyan);
    p.hline(8, 1, 4, P.lemon);
    p.rect(4, 6, 3, 5, c[1]);
    p.rect(0, 9, 3, 4, P.amber);
    p.rect(5, 11, 3, 3, P.gold);
  });
}

/** El arcón del capitán, con bandas de latón y las cartas enrolladas. */
export function captainChest(c: Cloth): PixelBuffer {
  return Prop.piece(26, 21, (p) => {
    for (const [x, y] of [
      [4, 1],
      [9, 0],
      [14, 2],
      [18, 0],
    ] as const) {
      p.rect(x, y, 3, 8, P.sand);
      p.vline(x, y, 8, P.white);
      p.hline(x, y + 3, 3, c[2]);
    }
    p.rect(0, 7, 26, 13, W[3]!);
    p.hline(0, 7, 26, P.gold);
    p.rect(1, 9, 24, 9, c[1]);
    p.hline(1, 9, 24, c[2]);
    for (const x of [0, 7, 17, 24]) {
      p.rect(x, 7, 2, 13, P.amber);
      p.vline(x, 7, 13, P.gold);
    }
    p.rect(11, 9, 4, 5, P.gold);
    p.set(12, 11, P.black);
    p.hline(0, 19, 26, P.rust);
  });
}

/** El galeón en su vitrina de mesa: tres palos, velas y el castillo de popa dorado. */
export function shipModel(c: Cloth): PixelBuffer {
  return Prop.piece(36, 40, (p) => {
    p.rect(0, 30, 36, 3, W[4]!);
    p.hline(0, 30, 36, P.gold);
    paw(p, 3, 33, 40);
    paw(p, 30, 33, 40);
    for (const x of [9, 24]) p.rect(x, 27, 3, 3, P.amber);
    // El casco.
    p.poly(
      [
        [2, 17],
        [8, 21],
        [28, 21],
        [35, 15],
        [31, 28],
        [7, 28],
      ],
      W[4]!,
    );
    p.line(3, 19, 32, 22, P.gold);
    p.hline(7, 26, 24, W[2]!);
    for (let x = 10; x < 28; x += 4) p.set(x, 24, P.black);
    p.rect(28, 15, 6, 5, P.amber);
    p.hline(28, 15, 6, P.lemon);
    p.line(2, 17, 0, 14, W[5]!);
    // Los palos y las velas hinchadas.
    for (const [x, y, w] of [
      [9, 7, 6],
      [17, 2, 8],
      [25, 7, 6],
    ] as const) {
      p.vline(x, y - 2, 22 - y, W[3]!);
      for (const [dy, hw] of [
        [0, w - 2],
        [6, w],
      ] as const) {
        p.rect(x - hw / 2, y + dy, hw, 5, P.white);
        p.vline(x + hw / 2 - 1, y + dy, 5, P.mist);
        p.hline(x - hw / 2, y + dy + 2, hw, c[2]);
      }
      p.hline(x + 1, y - 2, 3, c[2]);
    }
  });
}

// ---------- Forja ----------

/**
 * La fragua de los enanos: una cara de basalto con barba, los ojos encendidos y la boca llena de
 * brasas. El hueco del fuego, en el mismo sitio que en la de siempre.
 */
export function dwarfForge(c: Cloth): PixelBuffer {
  return Prop.piece(30, 64, (p) => {
    stoneWall(p, 0, 0, 30, 64, 'cara', {
      ramp: [P.black, P.navy, P.slate, P.slate, P.steel],
      bw: 8,
      bh: 6,
    });
    // El yelmo de bronce, con cuernos y una gema.
    p.rect(1, 4, 28, 9, P.brick);
    p.hline(1, 4, 28, P.gold);
    p.hline(1, 5, 28, P.amber);
    p.rect(1, 11, 28, 2, P.gold);
    p.hline(1, 12, 28, P.rust);
    p.rect(13, 0, 4, 14, P.amber);
    p.vline(13, 0, 14, P.gold);
    gem(p, 13, 5, [c[0], c[1], c[2]]);
    for (const x of [4, 8, 20, 24]) p.set(x, 8, P.lemon);
    // Cejas, ojos y nariz.
    for (const x of [4, 18]) {
      p.rect(x, 15, 8, 2, P.steel);
      p.hline(x, 15, 8, P.fog);
      p.rect(x + 1, 17, 6, 3, P.black);
      p.rect(x + 2, 17, 4, 2, P.orange);
      p.rect(x + 3, 17, 2, 2, P.lemon);
    }
    p.rect(13, 16, 4, 8, P.steel);
    p.vline(13, 16, 8, P.fog);
    p.rect(12, 22, 6, 2, P.slate);
    p.hline(3, 25, 24, P.fog);
    // Los bigotes, a los lados de la boca.
    p.rect(1, 26, 28, 12, P.black);
    for (const x of [0, 27]) {
      p.rect(x, 24, 3, 16, P.steel);
      p.vline(x, 24, 16, P.fog);
    }
    p.hline(3, 33, 24, P.plum);
    p.hline(3, 34, 24, P.wine);
    p.hline(3, 35, 24, P.brick);
    for (let x = 4; x < 26; x += 2) p.set(x, 36, x % 4 ? P.orange : P.gold);
    p.hline(3, 37, 24, P.orange);
    p.set(13, 35, P.lemon);
    p.set(18, 35, P.lemon);
    p.rect(0, 38, 30, 3, P.amber);
    p.hline(0, 38, 30, P.lemon);
    p.hline(0, 40, 30, P.rust);
    // La barba trenzada, con anillas de oro y la lava que baja entre las trenzas.
    for (let k = 0; k < 5; k++) {
      const x = 1 + k * 6;
      const n = 23 - Math.abs(k - 2) * 2;
      for (let y = 0; y < n; y++) {
        const s = Math.floor(y / 3) % 2;
        p.hline(x, 41 + y, 4, P.steel);
        p.hline(x + s, 41 + y, 2, P.fog);
      }
      p.rect(x, 48, 4, 2, P.gold);
      p.rect(x, 57, 4, 2, P.amber);
      if (k < 4) {
        p.vline(x + 4, 41, 22, P.orange);
        p.vline(x + 5, 41, 22, P.wine);
        for (let y = 43 + k; y < 62; y += 6) p.set(x + 4, y, P.lemon);
      }
    }
  });
}

/** El yunque de las runas, sobre un tocón de piedra con aros de oro. */
export function runeAnvil(c: Cloth): PixelBuffer {
  return Prop.piece(18, 16, (p) => {
    p.rect(4, 9, 11, 7, P.slate);
    p.vline(4, 9, 7, P.steel);
    p.hline(4, 9, 11, P.gold);
    p.hline(4, 14, 11, P.amber);
    p.set(7, 12, c[3]);
    p.set(9, 11, c[3]);
    p.set(11, 12, c[3]);
    p.rect(3, 2, 14, 3, P.steel);
    p.hline(3, 2, 14, P.white);
    p.poly(
      [
        [0, 2],
        [3, 2],
        [3, 5],
      ],
      P.fog,
    );
    p.rect(7, 5, 6, 2, P.slate);
    p.rect(4, 7, 11, 2, P.steel);
    for (const x of [5, 9, 13]) p.set(x, 4, c[3]);
    p.hline(6, 1, 9, P.orange);
    p.hline(7, 1, 5, P.lemon);
    p.set(16, 1, W[4]!);
  });
}

/** La pila de templar: piedra tallada, agua encantada y las hojas metidas. */
export function runeTrough(c: Cloth): PixelBuffer {
  return Prop.piece(24, 20, (p) => {
    p.rect(0, 9, 24, 11, P.slate);
    p.hline(0, 9, 24, P.fog);
    p.hline(0, 19, 24, P.navy);
    p.rect(2, 10, 20, 2, P.cyan);
    p.hline(4, 10, 7, P.white);
    p.hline(0, 13, 24, P.gold);
    for (let x = 3; x < 22; x += 5) {
      p.vline(x, 15, 3, c[3]);
      p.set(x + 1, 15, c[3]);
      p.set(x + 1, 17, c[2]);
    }
    for (const [x, l] of [
      [14, 9],
      [18, 7],
    ] as const) {
      p.vline(x, 10 - l + 3, l - 3, P.mist);
      p.hline(x - 1, 10 - l + 3, 3, P.gold);
      p.vline(x, 10 - l, 3, W[4]!);
    }
    for (let k = 0; k < 3; k++) p.set(4 + k * 3, 7 - k * 2, P.mist);
  });
}

// ---------- Veteranos y servicio ----------

/**
 * La litera de los veteranos: roble oscuro con la cornamenta en el copete y, en cada piso, el
 * respaldo de tablas, el farolillo, la manta de lana y una piel a los pies.
 */
export function oakBunk(q: Ramp): PixelBuffer {
  const up = 6;
  const h = 40 + up;
  return Prop.piece(24, h, (b) => {
    for (const my of [6 + up, 26 + up]) {
      bedBack(b, my, W);
      lamplet(b, my);
      bedding(b, my, q);
      patchwork(b, 9, my + 1, 12, q);
      // La piel, con el pelo de punta.
      b.rect(16, my, 5, 5, P.umber);
      b.hline(16, my, 5, P.cocoa);
      for (let y = 1; y < 5; y++) b.set(16 + (y % 2), my + y, P.cocoa);
      b.set(18, my + 2, P.cocoa);
      b.set(20, my + 3, P.cocoa);
      plank(b, my, W);
    }
    for (const x of [0, 21]) {
      b.rect(x, 3, 3, h - 3, W[3]!);
      b.vline(x, 3, h - 3, W[4]!);
      b.vline(x + 2, 3, h - 3, W[2]!);
      b.rect(x, 2, 3, 2, W[5]!);
    }
    for (let y = 14; y < h - 10; y += 5) b.hline(21, y, 3, W[2]!);
    // El copete tallado, con la cornamenta.
    b.rect(3, 4, 18, 3, W[2]!);
    b.hline(3, 4, 18, W[4]!);
    for (const d of [-1, 1]) {
      const at = (n: number) => 12 + d * n - (d > 0 ? 1 : 0);
      b.line(at(1), 5, at(6), 3, P.tan);
      b.line(at(6), 3, at(7), 0, P.tan);
      b.set(at(4), 2, P.clay);
    }
    b.rect(11, 4, 2, 3, W[5]!);
  });
}

/** El respaldo de tablas de un piso de litera, contra la pared (`my`: la fila de la manta). */
function bedBack(b: PixelBuffer, my: number, wood: Ramp) {
  b.rect(3, my - 5, 18, 6, wood[2]!);
  b.hline(3, my - 5, 18, wood[3]!);
  for (const x of [8, 13, 18]) b.vline(x, my - 4, 4, wood[1]!);
}

/** El farolillo del que lee en la cama. */
function lamplet(b: PixelBuffer, my: number) {
  b.rect(15, my - 6, 3, 4, P.oak);
  b.rect(15, my - 5, 3, 2, P.tan);
  b.set(16, my - 5, P.lemon);
}

/** Colchón, almohada y manta de un piso (la manta, donde la de quien duerme). */
function bedding(b: PixelBuffer, my: number, q: Ramp) {
  b.rect(3, my + 1, 18, 5, P.sand);
  b.hline(3, my + 5, 18, P.tan);
  b.rect(3, my - 1, 6, 4, P.white);
  b.hline(3, my + 2, 6, P.mist);
  b.rect(8, my, 13, 6, q[2]!);
  b.hline(8, my, 13, q[3]!);
  b.hline(8, my + 5, 13, q[1]!);
  b.vline(8, my, 6, q[1]!);
}

/** La tabla de delante de un piso. */
function plank(b: PixelBuffer, my: number, wood: Ramp) {
  b.rect(3, my + 6, 18, 3, wood[3]!);
  b.hline(3, my + 6, 18, wood[4]!);
  b.hline(3, my + 8, 18, wood[1]!);
}

/** Pino claro del servicio, de la sombra a la luz. */
const PINE: Ramp = [P.bark, P.rust, P.oak, P.clay, P.tan, P.sand];

/** La litera de tres del servicio: la de pino de siempre, con un corazón tallado y retales. */
export function folkBunk(q: Ramp, c: Cloth): PixelBuffer {
  return Prop.piece(24, 60, (b) => {
    for (const my of [6, 26, 46]) {
      bedBack(b, my, PINE);
      // El corazón, en una tablilla clara del respaldo.
      const [x, y] = [14, my - 5];
      b.rect(x - 1, y, 7, 5, PINE[4]!);
      b.rect(x, y, 2, 1, c[1]);
      b.rect(x + 3, y, 2, 1, c[1]);
      b.hline(x, y + 1, 5, c[1]);
      b.hline(x + 1, y + 2, 3, c[1]);
      b.set(x + 2, y + 3, c[1]);
      bedding(b, my, q);
      folkPatch(b, 9, my + 1, 12);
      plank(b, my, PINE);
    }
    for (const x of [0, 21]) {
      b.rect(x, 0, 3, 60, PINE[3]!);
      b.vline(x, 0, 60, PINE[4]!);
      b.vline(x + 2, 0, 60, PINE[2]!);
      b.rect(x, 0, 3, 2, PINE[5]!);
    }
    for (let y = 8; y < 50; y += 5) b.hline(21, y, 3, PINE[2]!);
  });
}

/** El arca de pino del servicio, con su tabla pintada: un corazón entre dos pájaros. */
export function folkChest(c: Cloth): PixelBuffer {
  return Prop.piece(24, 17, (p) => {
    p.ellipse(12, 5, 12, 4.5, PINE[3]!);
    p.hline(3, 1, 16, PINE[4]!);
    p.rect(0, 5, 24, 11, PINE[3]!);
    p.hline(0, 5, 24, PINE[1]!);
    p.hline(0, 15, 24, PINE[2]!);
    p.rect(2, 7, 20, 7, P.sand);
    p.rect(10, 8, 2, 2, c[1]);
    p.rect(13, 8, 2, 2, c[1]);
    p.rect(10, 9, 5, 2, c[1]);
    p.hline(11, 11, 3, c[1]);
    p.set(12, 12, c[1]);
    for (const [x, d] of [
      [5, 1],
      [19, -1],
    ] as const) {
      p.rect(x - 1, 9, 3, 2, P.ocean);
      p.set(x + d * 2, 8, P.ocean);
      p.set(x - d * 2, 11, P.steel);
      p.set(x, 12, P.forest);
    }
    p.rect(1, 16, 3, 1, PINE[2]!);
    p.rect(20, 16, 3, 1, PINE[2]!);
  });
}

// ---------- Despensa ----------

/** El aparador del mercado: toldo de rayas y cuatro baldas a rebosar. */
export function marketShelf(c: Cloth): PixelBuffer {
  return Prop.piece(32, 50, (p) => {
    p.rect(1, 8, 30, 42, W[3]!);
    p.rect(3, 10, 26, 37, W[1]!);
    for (const [r, y] of [19, 28, 37, 46].entries()) {
      p.hline(2, y, 28, W[5]!);
      p.hline(2, y + 1, 28, W[2]!);
      if (r === 0) for (let k = 0; k < 4; k++) cheese(p, 3 + k * 6, y);
      if (r === 1) for (let k = 0; k < 4; k++) loaf(p, 4 + k * 6, y);
      if (r === 2) for (let k = 0; k < 6; k++) jar(p, 4 + k * 4, y, k, k % 2 === 0);
      if (r === 3)
        for (let x = 4; x < 27; x += 3) {
          p.rect(x, y - 3, 2, 3, x % 2 ? P.red : P.orange);
          p.rect(x + 1, y - 5, 2, 2, x % 2 ? P.lime : P.red);
        }
    }
    p.vline(1, 8, 42, P.amber);
    p.vline(30, 8, 42, P.amber);
    for (let x = 0; x < 32; x++) {
      const on = Math.floor(x / 4) % 2 === 0;
      p.vline(x, 1, 7, on ? c[2] : P.white);
      p.set(x, 1, on ? c[3] : P.sand);
      if (x % 4 === 1 || x % 4 === 2) p.set(x, 8, on ? c[1] : P.mist);
    }
    p.hline(0, 0, 32, P.gold);
  });
}

/** El cuerno de la abundancia, sobre una caja: uvas, calabaza, maíz, manzanas. */
export function plenty(): PixelBuffer {
  return Prop.piece(30, 29, (p) => {
    p.rect(1, 20, 28, 9, W[4]!);
    p.hline(1, 20, 28, W[6]!);
    p.hline(1, 24, 28, W[2]!);
    for (const x of [1, 14, 27]) p.rect(x, 20, 2, 9, W[3]!);
    // El cuerno de mimbre.
    for (let k = 0; k < 14; k++) {
      const r = 1 + k * 0.42;
      p.ellipse(3 + k, 6 + k * 0.55, r, r, k % 2 ? P.tan : P.clay);
    }
    p.set(1, 4, P.clay);
    p.ellipse(18, 14, 5, 6, P.umber);
    // Lo que se derrama.
    p.ellipse(22.5, 15.5, 5, 4.2, P.orange);
    p.vline(20, 13, 6, P.brick);
    p.vline(24, 13, 6, P.brick);
    p.set(22, 11, P.leaf);
    p.set(23, 10, P.leaf);
    for (const [x, y] of [
      [14, 15],
      [16, 16],
      [13, 17],
      [15, 18],
      [17, 14],
    ] as const) {
      p.rect(x, y, 2, 2, P.grape);
      p.set(x, y, P.rose);
    }
    for (const x of [6, 9]) {
      p.rect(x, 17, 3, 3, P.red);
      p.set(x, 17, P.coral);
      p.set(x + 1, 16, P.lime);
    }
    p.line(18, 9, 25, 5, P.gold);
    p.line(18, 10, 25, 6, P.lemon);
    p.line(24, 7, 28, 7, P.leaf);
  });
}

// ---------- Sastrería ----------

/** El vestido de baile en su maniquí: corpiño, falda de vuelo con guirnaldas y lazo. */
export function ballGown(c: Cloth): PixelBuffer {
  return Prop.piece(20, 40, (p) => {
    p.rect(9, 0, 3, 3, P.gold);
    p.rect(9, 3, 3, 3, P.sand);
    p.rect(6, 5, 9, 3, P.sand);
    for (let y = 7; y < 16; y++) {
      const hw = y < 11 ? 5 : 4;
      p.hline(10 - hw, y, hw * 2 + 1, c[2]);
      p.set(10 - hw, y, c[3]);
      p.set(10 + hw, y, c[1]);
    }
    for (let y = 8; y < 15; y += 2) p.set(10, y, P.gold);
    p.hline(6, 7, 9, P.white);
    for (let y = 16; y < 38; y++) {
      const hw = Math.min(9, Math.round(4 + (y - 16) * 0.5));
      for (let x = -hw; x <= hw; x++) {
        const f = Math.round((x / hw) * 6 + 6) % 3;
        p.set(10 + x, y, f === 0 ? c[1] : f === 1 ? c[2] : x < 0 ? c[3] : c[2]);
      }
    }
    // Las guirnaldas de encaje.
    for (const y0 of [24, 32])
      for (let x = 1; x < 20; x++) {
        const y = y0 + Math.round(Math.abs(Math.sin(((x + 2) / 6) * Math.PI)) * 2);
        p.setIfFilled(x, y, P.white);
        if ((x + 2) % 6 === 0) p.setIfFilled(x, y - 1, P.gold);
      }
    p.hline(1, 37, 19, P.gold);
    p.rect(7, 15, 3, 3, P.gold);
    p.rect(11, 15, 3, 3, P.gold);
    p.set(10, 16, P.lemon);
    p.rect(9, 38, 3, 2, W[3]!);
  });
}

/** El espejo de tocador grande, con marco dorado de volutas. */
export function giltMirror(c: Cloth): PixelBuffer {
  return Prop.piece(14, 42, (p) => {
    p.ellipse(7, 5, 5.5, 4.5, P.gold);
    p.rect(5, 2, 4, 4, c[2]);
    p.set(6, 3, P.white);
    p.rect(0, 6, 14, 30, P.amber);
    p.vline(0, 6, 30, P.gold);
    p.hline(0, 6, 14, P.lemon);
    for (let y = 9; y < 35; y += 5) {
      p.set(1, y, P.lemon);
      p.set(12, y, P.rust);
    }
    p.rect(3, 9, 8, 24, P.mist);
    p.rect(3, 9, 8, 8, P.white);
    p.rect(3, 27, 8, 6, P.fog);
    p.line(4, 17, 9, 11, P.white);
    p.line(4, 22, 10, 15, P.white);
    p.rect(1, 36, 4, 6, P.gold);
    p.rect(9, 36, 4, 6, P.amber);
  });
}

/** La tina de cobre del tinte, con el agua de dos colores y la seda que se levanta. */
export function copperDye(c: Cloth): PixelBuffer {
  return Prop.piece(26, 21, (p) => {
    for (let x = 1; x < 25; x++) {
      const u = (x - 1) / 23;
      p.vline(x, 7, 12, u < 0.12 ? P.brick : u < 0.25 ? P.gold : u < 0.6 ? P.amber : P.brick);
    }
    p.hline(0, 9, 26, P.lemon);
    p.hline(0, 16, 26, P.rust);
    p.ellipse(13, 7, 12, 2.4, P.gold);
    p.ellipse(13, 7, 10.5, 1.6, c[1]);
    p.hline(5, 6, 9, c[2]);
    p.rect(15, 1, 5, 7, c[2]);
    p.vline(15, 1, 7, c[3]);
    p.vline(18, 1, 7, c[1]);
    p.line(12, 0, 23, 2, W[5]!);
    for (const x of [3, 20]) p.rect(x, 19, 3, 2, P.rust);
  });
}

/** La mesa de cortar, con brocado, el busto pequeño y la caja de los botones. */
export function silkTable(c: Cloth): PixelBuffer {
  return Prop.piece(34, 24, (p) => {
    p.rect(0, 11, 34, 3, P.white);
    p.hline(0, 11, 34, P.gold);
    p.hline(0, 13, 34, P.amber);
    paw(p, 2, 14, 24);
    paw(p, 29, 14, 24);
    p.hline(5, 19, 24, P.gold);
    p.rect(5, 9, 21, 2, c[2]);
    p.hline(5, 9, 21, c[3]);
    for (let y = 11; y < 20; y++) {
      p.hline(18, y, 8, c[1]);
      p.vline(18, 11, 9, c[2]);
      if (y % 3 === 0) p.set(20 + (y % 2) * 3, y, P.gold);
    }
    p.hline(18, 20, 8, P.gold);
    // Tijeras de oro, carretes y la caja.
    p.line(8, 5, 13, 8, P.gold);
    p.line(8, 8, 13, 5, P.lemon);
    for (const [x, q] of [
      [15, P.red],
      [18, P.sky],
      [21, P.lime],
    ] as const) {
      p.rect(x, 5, 2, 4, q);
      p.hline(x, 4, 2, P.sand);
    }
    p.rect(27, 6, 6, 5, c[1]);
    p.hline(27, 6, 6, P.gold);
    p.set(29, 5, P.white);
    p.set(31, 5, P.coral);
    p.set(0, 10, P.lemon);
    p.rect(1, 8, 3, 3, P.lemon);
    p.set(2, 9, P.amber);
  });
}

// ---------- Alquimia ----------

/** El laboratorio de vidrio: el matraz grande, el serpentín de oro y tres redomas de color. */
export function grandStill(c: Cloth): PixelBuffer {
  return Prop.piece(33, 38, (p) => {
    p.rect(0, 26, 33, 3, P.slate);
    p.hline(0, 26, 33, P.gold);
    p.hline(0, 28, 33, P.black);
    paw(p, 2, 29, 38);
    paw(p, 28, 29, 38);
    p.hline(5, 34, 23, P.amber);
    p.rect(9, 31, 5, 3, P.grape);
    p.rect(17, 30, 3, 4, P.sand);
    p.rect(23, 31, 5, 3, P.wine);
    // El hornillo y el matraz.
    p.rect(3, 22, 12, 4, P.brick);
    p.hline(3, 22, 12, P.gold);
    p.rect(6, 23, 6, 3, P.black);
    p.hline(7, 25, 4, P.orange);
    p.set(8, 24, P.lemon);
    p.ellipse(9, 15.5, 6.5, 6.5, P.mist);
    p.ellipse(9, 16.5, 5.4, 4.8, c[1]);
    p.ellipse(9, 15.6, 4.6, 3.2, c[2]);
    p.ellipse(8, 14.8, 2.4, 1.4, c[3]);
    p.set(6, 12, P.white);
    p.set(5, 13, P.white);
    p.rect(8, 5, 3, 5, P.mist);
    p.vline(8, 5, 5, P.white);
    // El serpentín, que baja a la redoma del final.
    p.ellipse(9.5, 4, 3, 2.4, P.gold);
    p.line(12, 3, 18, 6, P.gold);
    p.line(12, 4, 18, 7, P.amber);
    for (let y = 6; y < 20; y++) {
      const dx = Math.round(Math.sin(y * 0.9) * 3);
      p.set(21 + dx, y, dx > 0 ? P.lemon : P.amber);
      p.set(22 + dx, y, P.gold);
    }
    for (const [x, q, l, h] of [
      [17, P.rose, P.coral, 6],
      [23, P.sky, P.cyan, 8],
      [29, P.amber, P.lemon, 7],
    ] as const) {
      p.ellipse(x, 23, 3, 3, P.mist);
      p.ellipse(x, 23.4, 2.2, 2, q);
      p.set(x - 1, 22, l);
      p.rect(x - 1, 26 - h - 1, 2, 3, P.white);
    }
    candleOn(p, 28, 18, 3);
  });
}

/** El caldero de oro negro, con runas que arden y el brebaje de tres colores. */
export function runeCauldron(c: Cloth): PixelBuffer {
  return Prop.piece(24, 20, (p) => {
    for (const [x0, x1] of [
      [3, 6],
      [20, 17],
    ] as const)
      p.line(x0, 19, x1, 9, P.gold);
    p.ellipse(12, 18.5, 7, 1.5, P.black);
    for (let x = 7; x < 18; x += 2) p.set(x, 18, x % 4 === 1 ? P.lemon : P.orange);
    p.ellipse(12, 10.5, 10, 6.5, P.black);
    p.ellipse(12, 10.2, 9, 5.6, P.navy);
    p.ellipse(8.5, 9, 3, 2, P.slate);
    for (const [x, y] of [
      [6, 11],
      [10, 12],
      [14, 12],
      [18, 11],
    ] as const) {
      p.vline(x, y - 1, 3, c[3]);
      p.set(x + 1, y - 1 + (x % 3), c[2]);
    }
    p.rect(2, 5, 20, 2, P.amber);
    p.hline(2, 5, 20, P.lemon);
    p.rect(0, 6, 2, 3, P.gold);
    p.rect(22, 6, 2, 3, P.gold);
    p.hline(4, 4, 16, c[1]);
    p.hline(5, 3, 7, c[2]);
    p.hline(12, 3, 6, P.rose);
    p.set(8, 2, c[3]);
    p.set(13, 1, P.coral);
    p.set(10, 0, c[3]);
    p.line(17, 0, 14, 4, P.white);
  });
}

/** El grimorio encadenado sobre el dragón de bronce, con las páginas que alumbran. */
export function grimoire(c: Cloth): PixelBuffer {
  return Prop.piece(22, 31, (p) => {
    p.rect(1, 4, 9, 7, P.white);
    p.rect(12, 4, 9, 7, P.white);
    p.rect(10, 5, 2, 6, P.fog);
    p.rect(0, 11, 22, 2, P.grape);
    p.hline(0, 11, 22, P.gold);
    p.ellipse(5.5, 7.5, 2.8, 2.6, c[2]);
    p.ellipse(5.5, 7.5, 1.6, 1.4, P.white);
    for (const y of [5, 7, 9]) p.hline(13, y, 7, y === 7 ? c[2] : c[1]);
    p.set(4, 2, c[3]);
    p.set(8, 0, c[2]);
    p.set(15, 1, c[3]);
    // El pie: un dragón enroscado.
    stamp(
      p,
      3,
      13,
      [
        'g......g........',
        'ggg..gggg.......',
        '.gagggalgg......',
        '..aaggggkgg.....',
        '....aggglll.....',
        '....agg.........',
        '....aggg........',
        '.....aggg....g..',
        '......aggg...gg.',
        '.......agg....g.',
        '....ggagg...gg..',
        '...gggggggggg...',
        '...aaaaaaaaa....',
      ],
      { g: P.amber, l: P.gold, a: P.rust, k: P.red },
    );
    p.rect(3, 26, 16, 5, P.ebony);
    p.hline(3, 26, 16, P.gold);
    p.hline(3, 30, 16, P.rust);
  });
}

// ---------- Pintor ----------

/** El caballete del maestro: el retrato de la casa, en su marco de oro, a punto de terminar. */
export function masterEasel(c: Cloth): PixelBuffer {
  return Prop.piece(23, 42, (p) => {
    p.line(11, 0, 2, 41, W[4]!);
    p.line(12, 0, 20, 41, W[3]!);
    p.vline(12, 0, 40, W[2]!);
    p.rect(1, 4, 22, 27, P.amber);
    p.hline(1, 4, 22, P.lemon);
    p.vline(1, 4, 27, P.gold);
    p.rect(3, 6, 18, 23, c[1]);
    for (let y = 6; y < 18; y++)
      for (let x = 3; x < 21; x++) if ((x + y) % 3 === 0) p.set(x, y, c[0]);
    // Quien posa: sombrero de pluma, golilla y sonrisa.
    p.poly(
      [
        [6, 29],
        [8, 22],
        [16, 22],
        [19, 29],
      ],
      P.wine,
    );
    p.rect(8, 20, 9, 3, P.white);
    p.ellipse(12.5, 16, 3.6, 4.4, P.skin);
    p.vline(15, 14, 5, P.skinS);
    p.set(11, 15, P.black);
    p.set(14, 15, P.black);
    p.hline(12, 18, 2, P.red);
    p.rect(8, 10, 9, 2, P.black);
    p.rect(9, 8, 6, 3, P.black);
    p.line(14, 8, 19, 7, P.white);
    p.line(10, 25, 14, 25, P.gold);
    // El borde de abajo, aún en blanco.
    p.rect(15, 26, 6, 3, P.sand);
    p.rect(0, 31, 23, 2, W[5]!);
    p.hline(0, 32, 23, W[2]!);
    // La paleta, colgada.
    p.ellipse(18, 37, 4.5, 3, P.tan);
    for (const [x, y, q] of [
      [15, 36, P.red],
      [18, 35, P.gold],
      [21, 36, P.sky],
      [19, 38, P.lime],
    ] as const)
      p.set(x, y, q);
  });
}

/** El órgano de los colores: un tubo de vidrio por tinte, con sus grifos sobre los botes. */
export function colorOrgan(): PixelBuffer {
  return Prop.piece(30, 34, (p) => {
    p.rect(0, 0, 30, 2, P.gold);
    p.hline(0, 1, 30, P.rust);
    const n = Math.min(7, RAINBOW.length);
    for (let k = 0; k < n; k++) {
      const r = RAINBOW[k]!;
      const x = 1 + k * 4;
      const fill = 5 + ((k * 5) % 9);
      p.rect(x, 2, 3, 18, P.mist);
      p.vline(x, 2, 18, P.white);
      p.rect(x, 20 - fill, 3, fill, r[2]);
      p.vline(x, 20 - fill, fill, r[3]);
      p.vline(x + 2, 20 - fill, fill, r[1]);
      p.set(x + 1, 22, P.gold);
      p.vline(x + 1, 23, 3, r[2]);
      p.rect(x, 26, 4, 6, P.fog);
      p.vline(x, 26, 6, P.white);
      p.hline(x, 26, 4, r[2]);
      p.set(x + 1, 28, r[2]);
    }
    p.rect(0, 20, 30, 2, P.gold);
    p.hline(0, 21, 30, P.amber);
    p.rect(0, 32, 30, 2, W[3]!);
    p.hline(0, 32, 30, W[5]!);
    for (const x of [0, 29]) p.vline(x, 2, 30, P.amber);
  });
}
