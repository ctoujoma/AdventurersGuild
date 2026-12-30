import { Rng } from '../core/rng';
import { P, R, darker, type Ramp } from '../art/palette';
import { tinyMask, tinyTextWidth } from '../art/digits';
import { PixelBuffer, bayer, toHex } from '../art/pixel';
import { stoneWall } from './paint';

/**
 * Muebles y objetos de la taberna. Cada pieza se pinta en su propio búfer, recibe un
 * contorno selectivo (un tono más oscuro que su borde) y se coloca en el mundo.
 */

const W = R.wood; // [black, plum, bark, rust, oak, clay, tan]

/** Crea una pieza con contorno selectivo. */
export function piece(
  w: number,
  h: number,
  draw: (b: PixelBuffer) => void,
  outline: 'sel' | 'black' | 'none' = 'sel',
): PixelBuffer {
  const b = new PixelBuffer(w, h);
  draw(b);
  if (outline === 'none') return b;
  return b.outlined((n) => (outline === 'black' ? P.black : darker(toHex(n), 2)));
}

// ---------- Dormitorio y enfermería ----------

/** Colores de la manta de una litera según el nivel del dormitorio. */
export const bunkQuilt = (level: number): readonly [string, string, string, string] =>
  (
    [
      [P.plum, P.bark, P.rust, P.oak],
      [P.plum, P.bark, P.rust, P.oak],
      [P.plum, P.wine, P.red, P.coral],
      [P.navy, P.ocean, P.sky, P.mist],
      // Nivel 4: lana morada, apagada.
      [P.black, P.plum, P.grape, P.rose],
      // Nivel 5 (la alcoba): azul de noche.
      [P.navy, P.slate, P.ocean, P.steel],
    ] as const
  )[Math.max(0, Math.min(5, level))]!;

export function bunk(level: number): PixelBuffer {
  const quilt = bunkQuilt(level);
  return piece(24, 40, (b) => {
    for (const px of [0, 21]) {
      b.rect(px, 0, 3, 40, W[3]!);
      b.vline(px, 0, 40, W[4]!);
      b.vline(px + 2, 0, 40, W[2]!);
      b.rect(px, 0, 3, 2, W[5]!);
    }
    for (const my of [6, 26]) {
      // Somier y colchón.
      b.rect(3, my + 6, 18, 3, W[3]!);
      b.hline(3, my + 6, 18, W[4]!);
      b.hline(3, my + 8, 18, W[1]!);
      b.rect(3, my + 1, 18, 5, P.sand);
      b.hline(3, my + 5, 18, P.tan);
      // Almohada.
      b.rect(3, my - 1, 6, 4, P.white);
      b.hline(3, my + 2, 6, P.mist);
      b.set(8, my - 1, P.mist);
      // Manta.
      b.rect(8, my, 13, 6, quilt[2]!);
      b.hline(8, my, 13, quilt[3]!);
      b.hline(8, my + 5, 13, quilt[1]!);
      b.vline(8, my, 6, quilt[1]!);
      if (level >= 2) for (let x = 10; x < 21; x += 4) b.vline(x, my + 1, 4, quilt[1]!);
      if (level >= 3) {
        for (let x = 9; x < 21; x += 4)
          for (let y = my + 1; y < my + 5; y += 2) b.set(x + ((y / 2) % 2), y, P.gold);
      }
    }
    // Escalerilla.
    for (let y = 8; y < 30; y += 5) b.hline(21, y, 3, W[2]!);
  });
}

/** Catre con su sábana y una manta doblada a los pies (azul, o la que se le dé). */
export function cot(quilt: readonly string[] = [P.navy, P.ocean, P.sky, P.mist]): PixelBuffer {
  return piece(28, 14, (b) => {
    b.rect(1, 9, 2, 5, W[3]!);
    b.rect(25, 9, 2, 5, W[3]!);
    b.rect(0, 7, 28, 3, W[4]!);
    b.hline(0, 7, 28, W[5]!);
    b.hline(0, 9, 28, W[2]!);
    b.rect(0, 3, 28, 4, P.white);
    b.hline(0, 6, 28, P.mist);
    b.rect(1, 0, 7, 4, P.white);
    b.hline(1, 3, 7, P.fog);
    b.rect(20, 2, 8, 5, quilt[1]!);
    b.hline(20, 2, 8, quilt[2]!);
    b.hline(20, 6, 8, quilt[0]!);
  });
}

export function strawMat(): PixelBuffer {
  return piece(22, 5, (b) => {
    b.ellipse(11, 4, 11, 4, P.amber);
    b.ellipse(11, 4.5, 9, 2.5, P.gold);
    for (let x = 1; x < 21; x += 3) b.set(x, 1 + (x % 2), P.lemon);
  });
}

export function cabinet(glow: boolean): PixelBuffer {
  return piece(22, 30, (b) => {
    b.rect(0, 0, 22, 30, W[3]!);
    b.rect(2, 2, 18, 26, W[1]!);
    b.hline(0, 0, 22, W[5]!);
    for (const sy of [10, 19]) b.rect(2, sy, 18, 2, W[4]!);
    const colors: Ramp[] = [
      [P.forest, P.lime],
      [P.grape, P.rose],
      [P.ocean, P.cyan],
      [P.wine, P.coral],
      [P.rust, P.gold],
    ];
    let k = 0;
    for (const sy of [10, 19, 28]) {
      for (let x = 3; x < 19; x += 4) {
        const c = colors[k++ % colors.length]!;
        const tall = (x + sy) % 3 === 0;
        const h = tall ? 6 : 4;
        b.rect(x, sy - h, 3, h, glow ? c[1]! : c[0]!);
        b.set(x + 1, sy - h - 1, W[4]!);
        b.set(x, sy - h + 1, glow ? P.white : c[1]!);
      }
    }
  });
}

export function smallTable(): PixelBuffer {
  return piece(12, 12, (b) => {
    b.rect(0, 0, 12, 2, W[5]!);
    b.hline(0, 1, 12, W[3]!);
    b.rect(1, 2, 2, 10, W[3]!);
    b.rect(9, 2, 2, 10, W[3]!);
    b.rect(3, 6, 6, 1, W[2]!);
  });
}

export function washbasin(): PixelBuffer {
  return piece(12, 16, (b) => {
    b.rect(2, 6, 8, 10, W[3]!);
    b.rect(3, 7, 6, 4, W[2]!);
    b.ellipse(6, 5, 6, 2, P.mist);
    b.ellipse(6, 5, 4, 1, P.sky);
    b.rect(8, 0, 2, 5, P.fog);
    b.set(9, 0, P.white);
  });
}

// ---------- Sala común ----------

/** Mesa redonda; con mantel, de los tonos `cloth` (de la sombra a la luz). */
export function roundTable(cloth?: readonly string[]): PixelBuffer {
  return piece(26, 14, (b) => {
    b.rect(11, 4, 4, 8, W[3]!);
    b.vline(11, 4, 8, W[4]!);
    b.vline(14, 4, 8, W[2]!);
    b.ellipse(13, 12.5, 7, 1.6, W[2]!);
    b.ellipse(13, 2.5, 13, 2.5, W[5]!);
    b.hline(1, 3, 24, W[3]!);
    b.hline(2, 4, 22, W[2]!);
    b.hline(4, 1, 18, W[6]!);
    if (cloth) {
      b.ellipse(13, 2.5, 13, 2.5, cloth[3]!);
      b.rect(0, 3, 26, 4, cloth[2]!);
      b.hline(0, 3, 26, cloth[3]!);
      for (let x = 0; x < 26; x += 4) b.rect(x, 7, 2, 1, cloth[2]!);
      b.hline(0, 6, 26, cloth[1]!);
    }
  });
}

export function stool(): PixelBuffer {
  return piece(9, 10, (b) => {
    b.rect(0, 0, 9, 3, W[4]!);
    b.hline(0, 0, 9, W[5]!);
    b.hline(0, 2, 9, W[2]!);
    b.rect(1, 3, 2, 7, W[3]!);
    b.rect(6, 3, 2, 7, W[3]!);
    b.hline(2, 7, 5, W[2]!);
  });
}

export function counter(level: number): PixelBuffer {
  return piece(66, 18, (b) => {
    b.rect(0, 3, 66, 15, W[2]!);
    // Paneles.
    for (let i = 0; i < 4; i++) {
      const x = 3 + i * 16;
      b.rect(x, 6, 13, 9, W[1]!);
      b.rect(x + 1, 7, 11, 7, W[3]!);
      b.hline(x + 1, 7, 11, W[4]!);
      b.vline(x + 1, 7, 7, W[4]!);
      b.rect(x + 3, 9, 7, 3, W[2]!);
      b.hline(x + 3, 11, 7, W[4]!);
    }
    // Tablero.
    b.rect(0, 0, 66, 4, W[5]!);
    b.hline(0, 0, 66, W[6]!);
    b.hline(0, 3, 66, W[3]!);
    for (let x = 4; x < 62; x += 9) b.hline(x, 2, 4, W[4]!);
    // Gran salón: tablero y molduras con remate dorado.
    if (level >= 4) {
      b.hline(0, 0, 66, P.lemon);
      b.hline(0, 4, 66, P.gold);
      for (let i = 0; i < 4; i++) b.rect(3 + i * 16 + 5, 9, 3, 3, P.gold);
    }
    // Barra de latón para los pies.
    if (level >= 2) {
      b.hline(0, 15, 66, P.gold);
      b.hline(0, 16, 66, P.orange);
    } else b.hline(0, 16, 66, W[1]!);
    b.hline(0, 17, 66, W[1]!);
  });
}

/** Botella pequeña de estantería. */
export function bottleOn(b: PixelBuffer, x: number, base: number, kind: number): void {
  const colors: Ramp[] = [
    [P.deep, P.forest, P.leaf],
    [P.plum, P.wine, P.red],
    [P.navy, P.ocean, P.sky],
    [P.rust, P.amber, P.gold],
    [P.plum, P.grape, P.rose],
    [P.steel, P.fog, P.mist],
  ];
  const c = colors[kind % colors.length]!;
  const shape = kind % 4;
  if (shape === 0) {
    // Vino: alta y estrecha.
    b.rect(x, base - 8, 3, 8, c[1]!);
    b.rect(x + 1, base - 10, 1, 2, c[1]!);
    b.set(x + 1, base - 11, W[4]!);
    b.vline(x, base - 7, 5, c[2]!);
    b.rect(x, base - 5, 3, 2, P.sand);
  } else if (shape === 1) {
    // Redonda.
    b.ellipse(x + 2, base - 3, 2.5, 3, c[1]!);
    b.rect(x + 1, base - 8, 2, 3, c[1]!);
    b.set(x + 1, base - 9, W[4]!);
    b.set(x + 1, base - 4, c[2]!);
  } else if (shape === 2) {
    // Cuadrada.
    b.rect(x, base - 6, 4, 6, c[1]!);
    b.rect(x + 1, base - 8, 2, 2, c[1]!);
    b.vline(x, base - 6, 5, c[2]!);
    b.set(x + 1, base - 9, P.mist);
  } else {
    // Jarra de barro.
    b.ellipse(x + 2.5, base - 3, 3, 3, P.clay);
    b.rect(x + 1, base - 7, 3, 2, P.clay);
    b.set(x + 4, base - 5, P.clay);
    b.set(x + 1, base - 4, P.tan);
  }
}

export function shelf(w: number, items: number, seed: string, mugs = false): PixelBuffer {
  return piece(w, 14, (b) => {
    const rng = new Rng(seed);
    b.rect(0, 11, w, 3, W[4]!);
    b.hline(0, 11, w, W[5]!);
    b.hline(0, 13, w, W[2]!);
    let x = 2;
    for (let i = 0; i < items && x < w - 5; i++) {
      if (mugs) {
        b.rect(x, 5, 4, 6, P.oak);
        b.hline(x, 5, 4, P.sand);
        b.vline(x + 4, 6, 3, P.oak);
        b.set(x, 6, P.tan);
        x += 6;
      } else {
        bottleOn(b, x, 11, rng.int(0, 11));
        x += rng.int(4, 6);
      }
    }
  });
}

export function noticeBoard(papers: number, wanted: boolean): PixelBuffer {
  return piece(38, 28, (b) => {
    b.rect(0, 0, 38, 28, W[3]!);
    b.rect(0, 0, 38, 2, W[5]!);
    b.vline(0, 0, 28, W[4]!);
    b.hline(0, 27, 38, W[1]!);
    b.rect(2, 2, 34, 24, P.clay);
    const rng = new Rng('corcho');
    for (let i = 0; i < 120; i++)
      b.set(2 + rng.int(0, 33), 2 + rng.int(0, 23), rng.chance(0.5) ? P.oak : P.tan);
    const slots = [
      [4, 4],
      [15, 3],
      [26, 5],
      [6, 15],
      [17, 14],
      [27, 15],
    ];
    for (let i = 0; i < Math.min(papers, slots.length); i++) {
      const [px, py] = slots[i]!;
      const tilt = i % 2;
      b.rect(px!, py!, 8, 9, P.sand);
      b.rect(px! + 1, py! + 1, 8, 9, P.tan);
      b.rect(px!, py!, 8, 9, P.sand);
      b.hline(px!, py! + 8, 8, P.tan);
      for (let l = 0; l < 3; l++) b.hline(px! + 1, py! + 3 + l * 2, 6 - ((l + tilt) % 3), P.oak);
      b.set(px! + 4, py!, P.red);
      b.set(px! + 4, py! - 1, P.wine);
    }
    if (wanted) {
      // Cartel de «Se busca» con una cara dibujada.
      b.rect(27, 14, 9, 11, P.sand);
      b.hline(28, 15, 7, P.wine);
      b.ellipse(31.5, 19.5, 2, 2, P.oak);
      b.rect(29, 22, 5, 1, P.oak);
      b.set(31, 13, P.slate);
    }
    // Daga clavada.
    b.line(2, 24, 7, 19, P.fog);
    b.set(1, 25, W[2]!);
    b.set(0, 26, W[2]!);
  });
}

export function fireplace(level: number): PixelBuffer {
  return piece(56, 54, (b) => {
    // Cuerpo de piedra.
    stoneWall(b, 0, 14, 56, 40, 'hogar', {
      bw: 8,
      bh: 5,
      ramp: [P.black, P.navy, P.slate, P.steel, P.fog],
    });
    // Boca en arco.
    for (let y = 24; y < 54; y++) {
      for (let x = 12; x < 44; x++) {
        const dx = (x + 0.5 - 28) / 16;
        const dy = (y + 0.5 - 38) / 14;
        if (y >= 38 || dx * dx + dy * dy <= 1) b.set(x, y, y > 50 ? P.plum : P.black);
      }
    }
    // Hollín y piedras del arco.
    for (let x = 12; x < 44; x++) {
      const dx = (x + 0.5 - 28) / 16.6;
      const yy = Math.round(38 - Math.sqrt(Math.max(0, 1 - dx * dx)) * 14.6);
      b.set(x, yy - 1, P.fog);
      b.set(x, yy, P.steel);
    }
    for (let y = 28; y < 38; y++) b.set(28 + ((y * 7) % 5) - 2, y, P.navy);
    // Morillos de hierro.
    b.rect(16, 46, 2, 8, P.slate);
    b.rect(38, 46, 2, 8, P.slate);
    b.set(16, 45, P.steel);
    b.set(38, 45, P.steel);
    if (level > 0) {
      // Troncos.
      b.rect(15, 49, 26, 4, W[2]!);
      b.hline(15, 49, 26, W[3]!);
      b.ellipse(16, 51, 2, 2, W[5]!);
      b.ellipse(40, 51, 2, 2, W[5]!);
      b.rect(19, 46, 18, 3, W[3]!);
      b.ellipse(36, 47.5, 1.5, 1.5, W[6]!);
    } else {
      b.ellipse(28, 52, 12, 2, P.steel);
      b.ellipse(28, 52.5, 8, 1.5, P.fog);
    }
    if (level >= 2) {
      // Caldero colgado.
      b.vline(28, 24, 8, P.slate);
      b.ellipse(28, 38, 7, 6, P.navy);
      b.ellipse(28, 37, 6, 5, P.slate);
      b.hline(21, 33, 15, P.steel);
      b.ellipse(28, 33, 6, 1, P.forest);
      b.set(25, 36, P.fog);
    }
    // Repisa.
    b.rect(-2, 10, 60, 5, W[4]!);
    b.hline(-2, 10, 60, W[5]!);
    b.hline(-2, 14, 60, W[2]!);
    // Tiro.
    stoneWall(b, 16, 0, 24, 10, 'tiro', { bw: 8, bh: 5 });
  });
}

export function antlers(): PixelBuffer {
  return piece(24, 16, (b) => {
    b.ellipse(12, 12, 5, 4, W[4]!);
    b.ellipse(12, 12.5, 3.5, 3, W[5]!);
    b.set(10, 11, P.black);
    b.set(14, 11, P.black);
    b.rect(9, 14, 6, 2, W[3]!);
    for (const s of [-1, 1]) {
      const cx = 12 + s * 4;
      b.line(cx, 9, cx + s * 6, 2, P.sand);
      b.line(cx + s * 3, 6, cx + s * 2, 1, P.sand);
      b.line(cx + s * 5, 4, cx + s * 8, 2, P.sand);
      b.line(cx + s * 6, 3, cx + s * 7, 0, P.tan);
    }
  });
}

export function lute(): PixelBuffer {
  return piece(12, 26, (b) => {
    b.ellipse(6, 19, 5.5, 6, W[5]!);
    b.ellipse(6, 19, 4, 4.5, W[4]!);
    b.ellipse(6, 17, 1.5, 1.5, P.black);
    b.rect(5, 3, 2, 12, W[2]!);
    b.rect(4, 0, 4, 4, W[3]!);
    b.vline(6, 4, 18, P.mist);
    b.rect(4, 22, 4, 1, W[1]!);
    b.set(3, 1, P.fog);
    b.set(8, 2, P.fog);
  });
}

/** Un dardo clavado: la punta, en su esquina de abajo a la izquierda. */
export function dart(): PixelBuffer {
  const b = new PixelBuffer(5, 5);
  b.set(0, 4, P.black);
  b.set(1, 3, P.white);
  b.set(2, 2, P.white);
  b.rect(3, 0, 2, 2, P.leaf);
  b.set(4, 0, P.lime);
  return b;
}

export function dartboard(): PixelBuffer {
  return piece(13, 13, (b) => {
    b.ellipse(6.5, 6.5, 6.5, 6.5, P.black);
    b.ellipse(6.5, 6.5, 5.5, 5.5, P.sand);
    b.ellipse(6.5, 6.5, 4, 4, P.wine);
    b.ellipse(6.5, 6.5, 2.5, 2.5, P.sand);
    b.ellipse(6.5, 6.5, 1, 1, P.red);
    b.line(8, 4, 11, 1, P.fog);
    b.set(11, 0, P.red);
    b.line(4, 7, 1, 9, P.fog);
  });
}

export function sconce(): PixelBuffer {
  return piece(7, 10, (b) => {
    b.rect(2, 4, 3, 2, P.slate);
    b.rect(1, 6, 5, 2, P.steel);
    b.rect(3, 8, 1, 2, P.slate);
    b.rect(2, 1, 3, 4, P.white);
    b.vline(4, 1, 4, P.mist);
  });
}

export function chandelier(): PixelBuffer {
  return piece(30, 16, (b) => {
    b.vline(15, 0, 8, P.slate);
    b.ellipse(15, 11, 13, 2.5, P.slate);
    b.ellipse(15, 11, 11, 1.5, P.black);
    for (const x of [3, 9, 15, 21, 27]) {
      b.rect(x - 1, 6, 3, 4, P.white);
      b.vline(x + 1, 6, 4, P.mist);
      b.rect(x - 1, 10, 3, 1, P.steel);
    }
    b.ellipse(15, 14, 2, 2, P.steel);
  });
}

// ---------- Bodega ----------

export function cask(): PixelBuffer {
  return piece(28, 30, (b) => {
    b.rect(2, 24, 4, 6, W[3]!);
    b.rect(22, 24, 4, 6, W[3]!);
    b.rect(0, 24, 28, 3, W[2]!);
    b.ellipse(14, 13, 13, 13, W[3]!);
    b.ellipse(14, 13, 11, 11, W[4]!);
    b.ellipse(12.5, 11.5, 6, 6, W[5]!);
    for (const r of [12, 8, 4.5]) {
      for (let a = 0; a < 90; a++) {
        const t = (a / 90) * Math.PI * 2;
        b.set(
          Math.round(14 + Math.cos(t) * r - 0.5),
          Math.round(13 + Math.sin(t) * r - 0.5),
          r > 11 ? P.slate : W[2]!,
        );
      }
    }
    b.rect(12, 21, 4, 3, P.steel);
    b.set(13, 24, P.fog);
    b.set(8, 7, W[6]!);
  });
}

export function wineRack(): PixelBuffer {
  return piece(40, 32, (b) => {
    b.rect(0, 0, 40, 32, W[2]!);
    for (let y = 2; y < 30; y += 7) {
      for (let x = 2; x < 38; x += 7) {
        b.ellipse(x + 2.5, y + 2.5, 3, 3, W[0]!);
        if ((x * 3 + y) % 5 !== 0) {
          b.ellipse(x + 2.5, y + 2.5, 2, 2, (x + y) % 3 ? P.deep : P.wine);
          b.set(x + 2, y + 2, (x + y) % 3 ? P.leaf : P.coral);
        }
      }
    }
    b.hline(0, 0, 40, W[4]!);
  });
}

export function chest(open = false): PixelBuffer {
  return piece(16, 12, (b) => {
    b.rect(0, 4, 16, 8, W[3]!);
    b.rect(0, 0, 16, 5, W[4]!);
    b.hline(0, 0, 16, W[5]!);
    b.hline(0, 4, 16, P.gold);
    b.hline(0, 11, 16, W[1]!);
    for (const x of [2, 13]) b.vline(x, 0, 12, P.orange);
    b.rect(7, 4, 2, 3, P.gold);
    b.set(7, 6, P.black);
    if (open) b.hline(2, 3, 12, P.lemon);
  });
}

export function sack(): PixelBuffer {
  return piece(12, 11, (b) => {
    b.ellipse(6, 7, 6, 4.5, P.tan);
    b.ellipse(5, 6, 4, 3, P.sand);
    b.rect(4, 0, 4, 3, P.tan);
    b.hline(3, 3, 6, P.clay);
  });
}

export function crate(): PixelBuffer {
  return piece(14, 12, (b) => {
    b.rect(0, 0, 14, 12, W[4]!);
    b.rect(0, 0, 14, 2, W[5]!);
    b.rect(0, 10, 14, 2, W[3]!);
    b.line(1, 2, 12, 9, W[3]!);
    b.vline(0, 0, 12, W[3]!);
    b.vline(13, 0, 12, W[3]!);
  });
}

export function barrel(): PixelBuffer {
  return piece(12, 15, (b) => {
    b.ellipse(6, 7.5, 6, 7.5, W[3]!);
    b.rect(1, 2, 10, 11, W[4]!);
    b.vline(3, 2, 11, W[5]!);
    b.hline(0, 3, 12, P.slate);
    b.hline(0, 11, 12, P.slate);
    b.ellipse(6, 1.5, 5, 1.5, W[5]!);
  });
}

export function cheeseShelf(): PixelBuffer {
  return piece(30, 24, (b) => {
    for (const y of [10, 22]) {
      b.rect(0, y, 30, 2, W[4]!);
      b.hline(0, y, 30, W[5]!);
    }
    b.rect(0, 0, 2, 24, W[3]!);
    b.rect(28, 0, 2, 24, W[3]!);
    for (const [x, y] of [
      [4, 10],
      [13, 10],
      [6, 22],
      [17, 22],
    ]) {
      b.ellipse(x! + 3.5, y! - 2.5, 4, 2.5, P.gold);
      b.hline(x!, y! - 3, 8, P.lemon);
      b.hline(x!, y! - 1, 8, P.orange);
    }
  });
}

// ---------- Desván ----------

export function desk(): PixelBuffer {
  return piece(48, 22, (b) => {
    b.rect(2, 6, 4, 16, W[3]!);
    b.rect(42, 6, 4, 16, W[3]!);
    b.rect(28, 6, 14, 12, W[2]!);
    b.rect(30, 8, 10, 3, W[3]!);
    b.rect(30, 12, 10, 3, W[3]!);
    b.set(35, 9, P.gold);
    b.set(35, 13, P.gold);
    b.rect(0, 3, 48, 4, W[5]!);
    b.hline(0, 3, 48, W[6]!);
    b.hline(0, 6, 48, W[3]!);
    // Libro de cuentas abierto.
    b.rect(10, 0, 16, 3, P.sand);
    b.vline(18, 0, 3, P.tan);
    for (let x = 11; x < 26; x += 2) if (x !== 17 && x !== 19) b.set(x, 1, P.oak);
    b.hline(9, 2, 18, P.rust);
    // Tintero y pluma.
    b.rect(29, 0, 3, 3, P.black);
    b.line(31, -1, 35, -6, P.white);
    b.set(34, -5, P.mist);
    // Monedas.
    b.rect(38, 1, 3, 2, P.gold);
    b.rect(39, -1, 3, 2, P.lemon);
    b.rect(43, 1, 3, 2, P.orange);
  });
}

export function chair(): PixelBuffer {
  return piece(10, 22, (b) => {
    b.rect(7, 0, 2, 22, W[3]!);
    b.rect(0, 12, 9, 3, W[4]!);
    b.hline(0, 12, 9, W[5]!);
    b.rect(0, 15, 2, 7, W[3]!);
    for (let y = 2; y < 12; y += 4) b.hline(5, y, 3, W[2]!);
  });
}

export function wallMap(): PixelBuffer {
  return piece(40, 24, (b) => {
    b.rect(0, 0, 40, 24, P.sand);
    for (let y = 0; y < 24; y++)
      for (let x = 0; x < 40; x++) if (bayer(x, y) < 0.18 && (x + y) % 3 === 0) b.set(x, y, P.tan);
    // Costa y mar.
    for (let y = 0; y < 24; y++) {
      const cx = 27 + Math.round(Math.sin(y * 0.5) * 3 + Math.sin(y * 1.3) * 1.5);
      for (let x = cx; x < 40; x++)
        b.set(x, y, x === cx ? P.ocean : (x + y) % 4 === 0 ? P.sky : P.mist);
    }
    // Montañas, bosque, río y camino.
    for (const [x, y] of [
      [6, 6],
      [11, 4],
      [15, 7],
    ]) {
      b.line(x! - 3, y! + 3, x!, y!, P.rust);
      b.line(x!, y!, x! + 3, y! + 3, P.rust);
    }
    for (const [x, y] of [
      [5, 16],
      [8, 18],
      [11, 15],
      [7, 13],
    ])
      b.ellipse(x!, y!, 1.6, 1.6, P.forest);
    b.line(14, 10, 27, 17, P.sky);
    for (let x = 2; x < 26; x += 2) b.set(x, 21 - Math.floor(x / 6), P.clay);
    // La X y alfileres.
    b.line(19, 13, 21, 15, P.wine);
    b.line(21, 13, 19, 15, P.wine);
    b.set(10, 9, P.red);
    b.set(23, 5, P.gold);
    b.rect(0, 0, 40, 1, P.tan);
    b.rect(0, 23, 40, 1, P.clay);
    // Esquinas enrolladas.
    b.rect(0, 0, 2, 24, P.tan);
    b.rect(38, 0, 2, 24, P.clay);
  });
}

export function bookshelf(): PixelBuffer {
  return piece(26, 38, (b) => {
    b.rect(0, 0, 26, 38, W[2]!);
    b.rect(2, 2, 22, 34, W[1]!);
    const spines = [P.wine, P.ocean, P.forest, P.rust, P.grape, P.amber, P.slate, P.brick];
    let k = 0;
    for (const sy of [12, 24, 36]) {
      b.rect(0, sy, 26, 2, W[4]!);
      let x = 3;
      while (x < 22) {
        const h = 7 + ((k * 5) % 4);
        const w = 2 + (k % 2);
        b.rect(x, sy - h, w, h, spines[k % spines.length]!);
        b.set(x, sy - h + 2, P.gold);
        x += w + (k % 5 === 0 ? 2 : 0);
        k++;
      }
    }
    b.hline(0, 0, 26, W[4]!);
    b.ellipse(19, 23 - 1.5, 2.5, 1.5, P.mist);
  });
}

export function trunk(): PixelBuffer {
  return piece(22, 14, (b) => {
    b.rect(0, 4, 22, 10, W[3]!);
    b.ellipse(11, 4, 11, 4, W[4]!);
    b.rect(0, 4, 22, 1, P.slate);
    for (const x of [3, 18]) b.vline(x, 1, 13, P.slate);
    b.rect(10, 5, 2, 3, P.gold);
  });
}

export function sword(): PixelBuffer {
  return piece(26, 5, (b) => {
    b.hline(0, 2, 18, P.mist);
    b.hline(0, 1, 18, P.white);
    b.hline(2, 3, 16, P.fog);
    b.rect(18, 0, 2, 5, P.gold);
    b.rect(20, 1, 5, 3, W[2]!);
    b.set(25, 2, P.gold);
  });
}

export function brokenChair(): PixelBuffer {
  return piece(14, 12, (b) => {
    b.line(0, 11, 8, 3, W[3]!);
    b.line(1, 11, 9, 3, W[4]!);
    b.rect(4, 8, 9, 2, W[4]!);
    b.line(12, 10, 13, 2, W[3]!);
  });
}

export function rolledCarpet(): PixelBuffer {
  return piece(26, 7, (b) => {
    b.rect(3, 0, 20, 7, P.wine);
    b.hline(3, 0, 20, P.red);
    for (let x = 5; x < 23; x += 4) b.vline(x, 1, 5, P.gold);
    b.ellipse(3, 3.5, 3, 3.5, P.red);
    b.ellipse(3, 3.5, 1.5, 2, P.plum);
  });
}

export function armorStand(): PixelBuffer {
  return piece(16, 30, (b) => {
    b.rect(7, 18, 2, 10, W[3]!);
    b.rect(3, 28, 10, 2, W[3]!);
    b.ellipse(8, 4, 4, 4, P.steel);
    b.ellipse(7, 3, 2.5, 2.5, P.fog);
    b.rect(5, 5, 6, 1, P.black);
    b.rect(2, 9, 12, 10, P.steel);
    b.rect(3, 10, 4, 7, P.fog);
    b.ellipse(3, 9.5, 3, 2, P.mist);
    b.ellipse(13, 9.5, 3, 2, P.fog);
    b.hline(2, 18, 12, P.slate);
  });
}

// ---------- Exterior ----------

/** Donde empieza el brocal del pozo, desde arriba. */
export const WELL_RIM = 38;
/** El pozo; sin `bucket`, para ponerle el cubo aparte (`wellBucket`), que se balancea. */
export function well(bucket = true): PixelBuffer {
  return piece(40, 54, (b) => {
    // Tejadillo.
    b.poly(
      [
        [0, 12],
        [20, 0],
        [40, 12],
        [36, 14],
        [20, 4],
        [4, 14],
      ],
      R.roof[2]!,
    );
    for (let i = 0; i < 20; i += 3) {
      b.line(20 - i, i * 0.6 + 1, 20 - i - 2, i * 0.6 + 2, R.roof[3]!);
      b.line(20 + i, i * 0.6 + 1, 20 + i + 2, i * 0.6 + 2, R.roof[1]!);
    }
    // Postes y torno.
    b.rect(6, 10, 3, 30, W[3]!);
    b.rect(31, 10, 3, 30, W[3]!);
    b.vline(6, 10, 30, W[4]!);
    b.rect(8, 18, 24, 3, W[4]!);
    b.hline(8, 18, 24, W[5]!);
    b.rect(33, 16, 2, 6, P.slate);
    b.rect(34, 21, 4, 2, P.slate);
    // Cuerda y cubo.
    if (bucket) b.blit(wellBucket(), 0, 0);
    // Brocal de piedra.
    stoneWall(b, 2, 38, 36, 16, 'brocal', { bw: 7, bh: 4, moss: 6 });
    b.hline(2, 38, 36, P.fog);
  });
}

/** El cubo del pozo con su cuerda, en el mismo lienzo que `well`. */
export function wellBucket(): PixelBuffer {
  return piece(40, 54, (b) => {
    b.vline(20, 21, 9, P.tan);
    b.rect(17, 30, 7, 6, W[4]!);
    b.hline(17, 30, 7, W[5]!);
    b.hline(17, 33, 7, P.slate);
  });
}

/** Hoja de la puerta de la calle por fuera: más herrada cuanto más fuerte (`level`, la del recibidor). */
export function doorLeaf(level = 1): PixelBuffer {
  return piece(10, 46, (b) => {
    b.rect(0, 0, 10, 46, level === 0 ? W[2]! : W[3]!);
    for (let x = 0; x < 10; x += 3) b.vline(x, 0, 46, level === 0 ? W[1]! : W[2]!);
    b.vline(9, 0, 46, W[1]!);
    if (level === 0) {
      // Rota: falta una tabla y el herraje de abajo cuelga.
      b.rect(4, 8, 2, 26, P.black);
      b.rect(0, 6, 10, 2, P.slate);
      b.line(0, 36, 9, 40, P.slate);
      return;
    }
    const bands = level >= 2 ? [5, 16, 37] : [6, 38];
    for (const y of bands) {
      b.rect(0, y, 10, 3, P.slate);
      b.hline(0, y, 10, P.steel);
      if (level >= 2) for (let x = 1; x < 10; x += 3) b.set(x, y + 1, P.fog);
    }
    if (level >= 3)
      for (let y = 11; y < 36; y += 5)
        for (let x = 2 + (((y - 11) / 5) % 2) * 2; x < 9; x += 4) b.set(x, y, P.fog);
    b.rect(2, 22, 2, 3, P.gold);
  });
}

export function lanternBody(): PixelBuffer {
  return piece(9, 13, (b) => {
    b.rect(2, 0, 5, 2, P.slate);
    b.rect(1, 2, 7, 9, P.navy);
    b.rect(2, 3, 5, 7, P.gold);
    b.rect(3, 4, 3, 5, P.lemon);
    b.vline(4, 3, 7, P.slate);
    b.rect(1, 11, 7, 2, P.slate);
  });
}

export function signBoard(): PixelBuffer {
  return piece(30, 20, (b) => {
    b.rect(0, 0, 30, 20, W[4]!);
    b.rect(1, 1, 28, 18, W[3]!);
    b.hline(1, 1, 28, W[5]!);
    for (let y = 4; y < 18; y += 4) b.hline(1, y, 28, W[2]!);
    // Jarra partida pintada.
    b.rect(9, 6, 10, 10, P.sand);
    b.ellipse(14, 6, 5, 1.5, P.white);
    b.rect(19, 8, 3, 1, P.sand);
    b.rect(21, 9, 1, 4, P.sand);
    b.rect(19, 13, 3, 1, P.sand);
    b.line(13, 6, 15, 10, P.rust);
    b.line(15, 10, 12, 13, P.rust);
    b.line(12, 13, 14, 16, P.rust);
    b.hline(9, 15, 10, P.tan);
    b.rect(5, 2, 2, 2, P.gold);
    b.rect(23, 2, 2, 2, P.gold);
  });
}

/** Letrero con el escudo del gremio: campo de color y símbolo pintado. */
export function crestBoard(
  field: string,
  dark: string,
  symbol: string,
  rango?: RangoEscudo,
): PixelBuffer {
  if (rango)
    return piece(30, 25, (b) => {
      b.rect(0, 0, 30, 25, W[4]!);
      b.rect(1, 1, 28, 23, W[3]!);
      b.hline(1, 1, 28, W[5]!);
      for (let y = 6; y < 24; y += 6) b.hline(1, y, 28, W[2]!);
      b.blit(rankShield(field, dark, symbol, rango), 7, 2);
      b.rect(3, 2, 2, 2, P.gold);
      b.rect(25, 2, 2, 2, P.gold);
    });
  if (symbol === 'jarra' && field === '#a22633') return signBoard();
  return piece(30, 20, (b) => {
    b.rect(0, 0, 30, 20, W[4]!);
    b.rect(1, 1, 28, 18, W[3]!);
    b.hline(1, 1, 28, W[5]!);
    b.blit(shield(field, dark, symbol), 8, 3);
    b.rect(4, 2, 2, 2, P.gold);
    b.rect(24, 2, 2, 2, P.gold);
  });
}

/** El brazo de madera del que cuelga el tablero: una viga que sale de la pared, con su tornapunta. */
export function signBeam(): PixelBuffer {
  return piece(46, 16, (b) => {
    // La tornapunta, de la viga a la pared.
    for (let k = 0; k < 3; k++) b.line(43, 13 - k, 33, 3 - k + 1, k ? W[3]! : W[2]!);
    // La viga, con su cabeza rematada.
    b.rect(1, 1, 43, 4, W[3]!);
    b.hline(1, 1, 43, W[5]!);
    b.hline(1, 4, 43, W[2]!);
    b.rect(1, 1, 2, 4, W[4]!);
    // La placa de hierro en la pared y las argollas de las cadenas.
    b.rect(43, 0, 2, 15, P.slate);
    b.set(43, 2, P.fog);
    b.set(43, 12, P.fog);
    for (const x of [6, 25]) b.rect(x, 4, 3, 2, P.slate);
  });
}

/** Un tablero con las dos cadenas de las que cuelga, para balancearse entero. */
export function chained(board: PixelBuffer): PixelBuffer {
  const b = new PixelBuffer(board.w, board.h + 5);
  for (const x of [5, board.w - 6])
    for (let y = 0; y < 6; y++) b.set(x, y, y % 2 ? P.fog : P.slate);
  b.blit(board, 0, 5);
  return b;
}

/**
 * Rótulo de hierro: un brazo de forja con su voluta, que sale de la pared (a la derecha), y el
 * escudo en una tabla colgada de dos cadenas.
 */
export function ironSign(
  field: string,
  dark: string,
  symbol: string,
  rango?: RangoEscudo,
): PixelBuffer {
  // Con el rango, la tabla es más larga: caben los remaches de debajo.
  const mas = rango ? 6 : 0;
  return piece(34, 32 + mas, (b) => {
    // El brazo, con su arandela en la pared y la voluta de debajo.
    b.hline(1, 2, 33, P.slate);
    b.hline(1, 3, 33, P.black);
    b.rect(31, 0, 3, 7, P.slate);
    b.set(32, 1, P.fog);
    b.line(30, 4, 22, 10, P.slate);
    b.ellipse(19, 9, 3, 2, P.slate);
    b.ellipse(19, 9, 1.5, 1, P.black);
    b.set(1, 1, P.fog);
    // Cadenas.
    for (const x of [6, 26]) for (let y = 4; y < 10; y++) b.set(x, y, y % 2 ? P.fog : P.slate);
    // La tabla con el escudo, de borde dorado y con la punta de abajo en pico.
    b.rect(3, 10, 27, 18 + mas, W[3]!);
    b.rect(4, 11, 25, 16 + mas, W[2]!);
    b.hline(3, 10, 27, P.gold);
    b.hline(3, 27 + mas, 27, P.gold);
    b.vline(3, 10, 18 + mas, P.gold);
    b.vline(29, 10, 18 + mas, P.gold);
    for (let k = 0; k < 4; k++) b.hline(9 + k * 2, 28 + mas + k, 15 - k * 4, P.gold);
    if (rango) b.blit(rankShield(field, dark, symbol, rango), 9, 12);
    else b.blit(shield(field, dark, symbol), 10, 12);
  });
}

/**
 * El rótulo de hierro en dos partes, para que la tabla se balancee: el brazo (fijo, con su
 * voluta) y lo que cuelga (las cadenas y la tabla, desde donde se enganchan: 4 píxeles por
 * debajo de arriba). `hook`: dónde se cuelga, en x del dibujo entero.
 */
export function ironSignParts(
  field: string,
  dark: string,
  symbol: string,
  rango?: RangoEscudo,
): { arm: PixelBuffer; board: PixelBuffer; hook: number } {
  const full = ironSign(field, dark, symbol, rango);
  const arm = new PixelBuffer(full.w, full.h);
  const board = new PixelBuffer(full.w, full.h - 4);
  if (full.relief) {
    arm.relief = new Uint8Array(arm.w * arm.h);
    board.relief = new Uint8Array(board.w * board.h);
  }
  for (let y = 0; y < full.h; y++)
    for (let x = 0; x < full.w; x++) {
      const i = y * full.w + x;
      const hangs = y >= 10 || (y >= 4 && (x === 6 || x === 26));
      const [to, j] = hangs ? [board, (y - 4) * full.w + x] : [arm, i];
      to.data[j] = full.data[i]!;
      if (to.relief && full.relief) to.relief[j] = full.relief[i]!;
    }
  return { arm, board, hook: 16 };
}

/** Chimenea de piedra sobre el tejado, con su sombrerete. */
export function chimneyStack(h = 26): PixelBuffer {
  return piece(12, h, (b) => {
    for (let y = 3; y < h; y++)
      for (let x = 1; x < 11; x++) {
        const row = Math.floor((y - 3) / 3);
        const joint = y % 3 === 2 || (x + (row % 2 ? 2 : 0)) % 5 === 0;
        b.set(x, y, joint ? P.navy : x < 3 ? P.fog : x > 8 ? P.slate : P.steel);
      }
    b.rect(0, 1, 12, 2, P.slate);
    b.hline(0, 1, 12, P.fog);
    b.rect(2, 0, 8, 1, P.black);
  });
}

/** El escudo del gremio solo (14 × 14, sin contorno): campo de color, filete dorado y símbolo. */
export function shield(field: string, dark: string, symbol: string): PixelBuffer {
  // (Se dibuja en las medidas del letrero y se recorta.)
  const b = new PixelBuffer(30, 20);
  b.rect(8, 3, 14, 11, dark);
  b.rect(9, 3, 12, 11, field);
  b.rect(10, 14, 10, 2, field);
  b.rect(12, 16, 6, 1, field);
  b.hline(9, 3, 12, P.gold);
  const s = P.sand;
  switch (symbol) {
    case 'jarra':
      b.rect(12, 6, 5, 6, s);
      b.rect(17, 7, 2, 1, s);
      b.rect(18, 8, 1, 2, s);
      b.line(14, 6, 15, 9, dark);
      break;
    case 'espada':
      b.vline(15, 4, 9, P.white);
      b.hline(12, 11, 7, P.gold);
      b.vline(15, 12, 3, s);
      break;
    case 'llave':
      b.ellipse(15, 7, 2.5, 2.5, s);
      b.set(15, 7, field);
      b.vline(15, 9, 6, s);
      b.hline(15, 12, 3, s);
      b.hline(15, 14, 2, s);
      break;
    case 'estrella':
      b.vline(15, 4, 11, P.lemon);
      b.hline(10, 9, 11, P.lemon);
      b.line(12, 6, 18, 12, P.gold);
      b.line(18, 6, 12, 12, P.gold);
      break;
    case 'dragon':
      b.rect(12, 8, 7, 4, s);
      b.rect(17, 6, 3, 3, s);
      b.set(19, 7, dark);
      b.line(11, 7, 14, 5, s);
      b.line(12, 12, 11, 14, s);
      b.line(17, 12, 18, 14, s);
      break;
    case 'luna':
      b.ellipse(15, 9, 4.5, 4.5, s);
      b.ellipse(17, 8, 3.5, 3.5, field);
      break;
  }
  return b.crop(8, 3, 14, 14);
}

/** El metal de cada rango (claro y oscuro), por índice de `RANKS`. */
export const METAL_RANGO: readonly (readonly [string, string])[] = [
  ['#b86f50', '#733e39'],
  ['#8b9bb4', '#3a4466'],
  ['#c0cbdc', '#5a6988'],
  ['#feae34', '#be4a2f'],
  ['#8be9ff', '#124e89'],
  ['#63c7c0', '#193c3e'],
  ['#e06fd0', '#68386c'],
];

/** El rango que enseña el escudo: índice de `RANKS` y escalón (1, 2, 3…). */
export interface RangoEscudo {
  rango: number;
  paso: number;
}

/**
 * El escudo con el marco del metal de su rango y, debajo, los remaches del escalón (usuario, 25
 * dic): 16 × 21, sin contorno. Más de tres escalones, tres remaches.
 */
export function rankShield(
  field: string,
  dark: string,
  symbol: string,
  { rango, paso }: RangoEscudo,
): PixelBuffer {
  const [claro, oscuro] = METAL_RANGO[rango] ?? METAL_RANGO[0]!;
  const s = shield(field, dark, symbol);
  const dentro = (x: number, y: number) => x >= 0 && y >= 0 && x < s.w && y < s.h && !!s.get(x, y);
  const b = new PixelBuffer(16, 21);
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const [i, j] = [x - 1, y - 1];
      const junto = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].map(([dx, dy]) => dentro(i + dx!, j + dy!));
      if (dentro(i, j)) {
        if (junto.every(Boolean)) continue;
        b.set(x, y, claro);
      } else if (junto.some(Boolean)) b.set(x, y, oscuro);
    }
  // Lo de dentro, sin su filete (es el marco).
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++) {
      const c = s.get(x, y);
      if (c && !b.get(x + 1, y + 1)) b.set(x + 1, y + 1, c);
    }
  const n = Math.min(3, Math.max(1, paso));
  const x0 = 8 - (n * 5 - 1) / 2;
  for (let k = 0; k < n; k++) {
    const x = Math.floor(x0 + k * 5);
    b.rect(x, 17, 4, 4, oscuro);
    b.rect(x + 1, 18, 2, 2, claro);
  }
  return b;
}

export function bush(seed: string, w = 22, h = 12): PixelBuffer {
  return piece(w, h, (b) => {
    const rng = new Rng(seed);
    for (let i = 0; i < 9; i++) {
      const cx = rng.int(4, w - 4);
      const cy = rng.int(4, h - 3);
      b.ellipse(cx, cy, rng.int(3, 5), rng.int(3, 4), (x, y, t) =>
        t < 0.35 && (x + y) % 2 ? P.leaf : y < cy ? P.forest : P.deep,
      );
    }
    for (let i = 0; i < 4; i++)
      b.set(rng.int(2, w - 3), rng.int(2, h - 4), rng.chance(0.5) ? P.coral : P.lemon);
  });
}

/**
 * Un pino: pisos de ramas cada vez más anchos hacia abajo, con la luz por la izquierda, y el
 * tronco asomando por debajo. `h` es el alto total.
 */
export function pine(seed: string, h = 80): PixelBuffer {
  const w = Math.round(h * 0.5);
  return piece(w, h, (b) => {
    const rng = new Rng(seed);
    const cx = Math.floor(w / 2);
    const trunk = Math.round(h * 0.12);
    b.rect(cx - 1, h - trunk, 3, trunk, P.bark);
    b.vline(cx - 1, h - trunk, trunk, P.rust);
    const tiers = 5;
    for (let t = 0; t < tiers; t++) {
      // Cada piso empieza un poco por encima del final del anterior.
      const top = Math.round(((h - trunk) * t) / (tiers + 0.6));
      const bottom = Math.round(((h - trunk) * (t + 1.6)) / (tiers + 0.6));
      const half = (w / 2 - 1) * ((t + 1.4) / (tiers + 0.4));
      for (let y = top; y < Math.min(bottom, h - trunk + 2); y++) {
        const k = (y - top) / Math.max(1, bottom - top);
        const hw = Math.max(1, Math.round(half * (0.25 + 0.75 * k) + (rng.chance(0.3) ? 1 : 0)));
        for (let x = cx - hw; x <= cx + hw; x++) {
          const side = (x - cx) / hw;
          const edge = y >= bottom - 2;
          const c = side < -0.45 && !edge ? P.leaf : edge || side > 0.35 ? P.deep : P.forest;
          b.set(x, y, c);
        }
      }
    }
  });
}

/** Un árbol de copa redonda (roble o castaño): racimos de hojas con luz por la izquierda. */
export function oakTree(seed: string, h = 70): PixelBuffer {
  const w = Math.round(h * 0.8);
  return piece(w, h, (b) => {
    const rng = new Rng(seed);
    const cx = Math.floor(w / 2);
    const trunk = Math.round(h * 0.38);
    // Tronco con dos ramas.
    b.rect(cx - 2, h - trunk, 5, trunk, P.bark);
    b.vline(cx - 2, h - trunk, trunk, P.rust);
    b.line(cx, h - trunk + 2, cx - 7, h - trunk - 6, P.bark);
    b.line(cx + 1, h - trunk + 4, cx + 8, h - trunk - 4, P.bark);
    const crown = h - trunk + 4;
    // Racimos de hojas: más grandes en el centro de la copa y más pequeños por fuera.
    for (let i = 0; i < 30; i++) {
      const a = rng.next() * Math.PI * 2;
      const d = Math.sqrt(rng.next());
      const x = cx + Math.cos(a) * d * w * 0.34;
      const y = crown * 0.5 + Math.sin(a) * d * crown * 0.36;
      const r = (1.15 - d * 0.5) * w * 0.11;
      b.ellipse(x, y, r, r * 0.9, (px, py) => {
        const k = (px - x + (py - y)) / r;
        return k < -0.9 ? P.leaf : py > y + r * 0.35 ? P.deep : P.forest;
      });
    }
    // Brillos de hoja nueva, solo donde ya hay luz.
    for (let i = 0; i < 40; i++) {
      const x = rng.int(2, w - 3);
      const y = rng.int(2, crown);
      if (b.get(x, y) && toHex(b.get(x, y)) === P.leaf && rng.chance(0.5)) b.set(x, y, P.lime);
    }
  });
}

// ---------- Fachada ----------

/** Maceta de barro con geranios. */
export function flowerPot(seed: string): PixelBuffer {
  return piece(12, 14, (b) => {
    const rng = new Rng(seed);
    b.rect(2, 8, 8, 6, P.rust);
    b.hline(1, 8, 10, P.clay);
    b.hline(2, 13, 8, P.bark);
    for (let i = 0; i < 5; i++) b.ellipse(rng.int(3, 8), rng.int(3, 6), 2, 2, P.forest);
    for (let i = 0; i < 4; i++) {
      const x = rng.int(2, 9);
      const y = rng.int(1, 5);
      b.set(x, y, rng.chance(0.5) ? P.red : P.coral);
      b.set(x + 1, y, P.red);
    }
  });
}

/**
 * Farol de camino: un poste fino de hierro con un brazo hacia la derecha, su voluta y, colgando
 * de él (`roadLantern`), un farol como el de la entrada.
 */
export function lampPost(): PixelBuffer {
  return piece(17, 50, (b) => {
    // El poste, con luz por la izquierda, su remate y la basa.
    b.rect(3, 2, 2, 46, P.slate);
    b.vline(3, 2, 46, P.steel);
    b.rect(3, 0, 2, 2, P.fog);
    b.rect(2, 26, 4, 1, P.steel);
    b.rect(2, 43, 4, 2, P.slate);
    b.rect(1, 45, 6, 5, P.slate);
    b.hline(1, 45, 6, P.steel);
    b.hline(1, 49, 6, P.navy);
    // El brazo y la voluta que lo sujeta.
    b.hline(5, 4, 9, P.steel);
    b.set(14, 3, P.steel);
    b.line(5, 10, 9, 5, P.slate);
  });
}

/**
 * El farol que cuelga del brazo de `lampPost`, en su mismo lienzo (se balancea aparte, desde
 * `ROAD_LANTERN_HOOK`): el centro del cristal, a 4 a la derecha del centro y a 35 del suelo.
 */
export const ROAD_LANTERN_HOOK = 5;
export function roadLantern(): PixelBuffer {
  return piece(17, 50, (b) => {
    b.set(12, 5, P.fog);
    b.set(12, 6, P.slate);
    b.rect(11, 7, 3, 1, P.slate);
    b.rect(10, 8, 5, 2, P.slate);
    b.rect(9, 10, 7, 9, P.navy);
    b.rect(10, 11, 5, 7, P.gold);
    b.rect(11, 12, 3, 5, P.lemon);
    b.vline(12, 11, 7, P.slate);
    b.rect(10, 19, 5, 1, P.slate);
  });
}

/** Ristra de banderines de dos colores, de `len` píxeles de largo, colgando en curva. */
export function bunting(len: number, a: string, c: string): PixelBuffer {
  return piece(
    len,
    12,
    (b) => {
      const sag = (x: number) => Math.round(Math.sin((Math.PI * x) / (len - 1)) * 4);
      for (let x = 0; x < len; x++) b.set(x, sag(x), P.bark);
      for (let x = 3, i = 0; x < len - 5; x += 7, i++) {
        const y = sag(x + 2) + 1;
        const col = i % 2 ? c : a;
        for (let k = 0; k < 5; k++)
          b.hline(x + Math.floor(k / 2), y + k, 5 - 2 * Math.floor(k / 2), col);
      }
    },
    'none',
  );
}

/** El nombre en una línea o, si es largo, en dos lo más parejas posible (se corta en un espacio). */
export function signLines(name: string): string[] {
  const words = name.trim().split(/\s+/);
  const whole = words.join(' ');
  if (tinyTextWidth(whole) <= 42 || words.length < 2) return [whole];
  const wide = (l: string[]) => Math.max(...l.map(tinyTextWidth));
  return words
    .slice(1)
    .map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')])
    .reduce((a, b) => (wide(b) < wide(a) ? b : a));
}

/**
 * Letrero de pie con el nombre de la taberna en letras doradas, en dos partes para que la tabla se
 * balancee: el marco (dos postes y el travesaño) y lo que cuelga de él (`hang` píxeles por debajo
 * de arriba): las cadenas y la tabla.
 */
export function nameSign(name: string): { frame: PixelBuffer; board: PixelBuffer; hang: number } {
  const lines = signLines(name);
  const w = Math.max(40, Math.max(...lines.map(tinyTextWidth)) + 10);
  // Cada línea, 5 de letra y 3 de aire (ahí va la virgulilla de la eñe).
  const h = lines.length * 8 + 5;
  const top = 3;
  const hang = 5;
  const board = piece(w, top + h, (b) => {
    for (const x of [5, w - 6]) for (let y = 0; y < top; y++) b.set(x, y, y % 2 ? P.slate : P.fog);
    b.rect(0, top, w, h, W[3]!);
    b.rect(1, top + 1, w - 2, h - 2, W[1]!);
    b.hline(0, top, w, W[4]!);
    lines.forEach((line, n) => {
      const mask = tinyMask(line);
      const x0 = Math.floor((w - mask.w) / 2);
      const y0 = top + 4 + n * 8;
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < mask.w; i++)
          if (mask.on(i, j)) b.set(x0 + i, y0 + j, j < 2 ? P.lemon : P.gold);
      [...line].forEach((ch, i) => {
        if (/ñ/i.test(ch)) b.hline(x0 + tinyTextWidth(line.slice(0, i)) + 1, y0 - 2, 3, P.lemon);
      });
    });
  });
  // Los postes, a los lados de la tabla (sin rozarla), y 8 de aire por debajo de ella.
  const fw = w + 12;
  const fh = hang + top + h + 8;
  const frame = piece(fw, fh, (b) => {
    for (const x of [1, fw - 4]) {
      b.rect(x, 0, 3, fh, W[3]!);
      b.vline(x, 0, fh, W[4]!);
      b.vline(x + 2, 0, fh, W[2]!);
      b.hline(x, 0, 3, W[5]!);
    }
    b.rect(0, 2, fw, 3, W[3]!);
    b.hline(0, 2, fw, W[5]!);
    b.hline(0, 4, fw, W[2]!);
  });
  return { frame, board, hang };
}
