/**
 * Lo que hay dentro de El Roble, pintado pieza a pieza a su tamaño en la vista: velas, el atril con
 * el libro del cronista, cuencos, farolillos, cojines, cintas, las marcas de la corteza y lo poco
 * que hay en estantes. Y lo de su patio: el camino de losas, los faroles de piedra y el banco.
 */
import { Rng } from '../../../core/rng';
import { PixelBuffer, alpha } from '../../../art/pixel';
import { CREAM, TIMBER, brace, deckArt, timber } from './casa';

const STONE = ['#3b3738', '#565150', '#746d67', '#928a7e', '#b3a994'] as const;
const GRASS = ['#24372a', '#33492f', '#456137', '#5d7a3f', '#7d9448'] as const;
const GOLD = ['#5a3a1c', '#8f6228', '#c9973c', '#f0cf74'] as const;

const FLAME = [
  ['..a..', '.aba.', '.bcb.', '.bcb.', '..c..'],
  ['.a...', '.ab..', '.bcb.', '.bcb.', '..c..'],
  ['..a..', '..ba.', '.bcb.', '.bcb.', '..c..'],
  ['.....', '..a..', '.aba.', '.bcb.', '..c..'],
];
const FIRE: Record<string, string> = { a: '#f08a3c', b: '#ffc65a', c: '#fff3c4' };
export const CANDLE_FRAMES = FLAME.length;

/** La llama de una vela: su tira de fotogramas (brilla sola). */
export function candleFlame(): PixelBuffer {
  const b = new PixelBuffer(5 * FLAME.length, 5);
  FLAME.forEach((f, i) =>
    f.forEach((line, y) => [...line].forEach((ch, x) => FIRE[ch] && b.set(i * 5 + x, y, FIRE[ch]))),
  );
  return b;
}

/** Un corro de velas de cera sobre su charco: cada una, con su sitio (`x`) y su alto. */
export function candlesArt(list: readonly (readonly [x: number, h: number])[]): PixelBuffer {
  const w = Math.max(...list.map(([x]) => x)) + 5;
  const h = Math.max(...list.map(([, y]) => y)) + 2;
  const b = new PixelBuffer(w, h);
  b.hline(1, h - 1, w - 2, '#b79c74');
  for (const [x, up] of list) {
    b.level = 4;
    b.rect(x, h - 1 - up, 3, up, '#ead9b0');
    b.vline(x + 2, h - 1 - up, up, '#b79c74');
    b.vline(x, h - 1 - up, up - 1, '#fbf0d0');
    b.set(x + 1, h - 2 - up, '#4a3226');
    if (up > 4) b.vline(x + 3, h - up, 3, '#d6c194');
  }
  b.level = 0;
  return b;
}

/** El atril: un pie de raíz retorcida, la tabla inclinada y el libro abierto. */
export function lecternArt(): PixelBuffer {
  const b = new PixelBuffer(32, 34);
  timber(b, 14, 12, 5, 18, 5, 0.06);
  brace(b, 16, 24, 6, 33, 4, 6);
  brace(b, 16, 24, 26, 33, 4, 7);
  b.level = 5;
  b.rect(8, 31, 17, 2, TIMBER[2]);
  // La tabla y el libro, vistos de tres cuartos.
  for (let y = 0; y < 10; y++) {
    const x0 = 3 + Math.floor(y * 0.2);
    b.hline(x0, 5 + y, 27, y > 7 ? TIMBER[2] : TIMBER[4]);
  }
  b.level = 8;
  for (let y = 0; y < 8; y++) {
    const bow = (x: number) => Math.round(Math.sin((Math.abs(x) / 11) * Math.PI) * 1.6);
    for (let x = -11; x <= 11; x++) {
      const yy = 4 + y - bow(x);
      b.set(16 + x, yy, x === 0 ? '#a88a5e' : x > 0 ? '#f6ead0' : '#e6d5b0');
      if (Math.abs(x) > 2 && Math.abs(x) < 10 && y % 2 === 1 && (x * 7 + y * 3) % 5)
        b.set(16 + x, yy, '#8a7458');
    }
  }
  for (let x = -12; x <= 12; x++) b.set(16 + x, 12, '#6e2f34');
  b.level = 9;
  b.vline(19, 10, 7, '#a8393f'); // la cinta
  b.level = 0;
  return b;
}

/** Un cuenco: de ofrendas (fruta, monedas, una pluma) o de agua. */
export function bowlArt(kind: 'fruta' | 'monedas' | 'agua'): PixelBuffer {
  const b = new PixelBuffer(15, 11);
  const ramp = kind === 'agua' ? STONE : ['#4a2a20', '#7d4a2c', '#ab6e3c', '#d69a58', '#f0c684'];
  for (let y = 0; y < 5; y++) {
    const half = [7, 7, 6, 5, 3][y]!;
    for (let x = -half; x <= half; x++) {
      b.level = 5;
      const v = 0.75 - (x + half) / (half * 2 + 1) / 1.6 - y * 0.05;
      b.set(7 + x, 6 + y, ramp[Math.max(0, Math.floor(v * 5))]!);
    }
  }
  b.level = 6;
  if (kind === 'agua') {
    b.hline(1, 5, 13, STONE[4]);
    b.hline(2, 5, 11, '#5f9fc0');
    b.hline(4, 5, 4, '#cfeaf2');
  } else if (kind === 'monedas') {
    for (const [x, y] of [
      [3, 5],
      [5, 4],
      [7, 5],
      [8, 3],
      [10, 4],
      [11, 5],
    ] as const) {
      b.rect(x, y, 2, 2, GOLD[2]);
      b.set(x, y, GOLD[3]);
    }
  } else {
    for (const [x, y, c, d] of [
      [2, 3, '#c9473c', '#f08a6a'],
      [6, 2, '#d99a3a', '#ffd27a'],
      [9, 3, '#8a9e3c', '#c4d66a'],
    ] as const) {
      b.rect(x, y, 4, 3, c);
      b.set(x + 1, y, d);
    }
  }
  b.level = 0;
  return b;
}

/** Un farolillo colgado de su cadena (`drop`: lo que baja). El cristal va aparte (`lanternGlow`). */
export function lanternArt(drop: number): PixelBuffer {
  const b = new PixelBuffer(9, drop + 13);
  for (let y = 0; y < drop; y++) b.set(4, y, y % 2 ? '#3d2c22' : '#8f6b3c');
  const y = drop;
  b.level = 5;
  b.hline(3, y, 3, GOLD[2]);
  b.hline(2, y + 1, 5, GOLD[1]);
  b.hline(1, y + 2, 7, GOLD[2]);
  b.rect(1, y + 3, 7, 7, GOLD[0]);
  b.hline(1, y + 10, 7, GOLD[2]);
  b.hline(2, y + 11, 5, GOLD[0]);
  b.set(4, y + 12, GOLD[1]);
  b.level = 0;
  return b;
}
/** El cristal encendido de un farolillo (brilla solo). */
export function lanternGlow(): PixelBuffer {
  const b = new PixelBuffer(5, 6);
  b.rect(0, 0, 5, 6, '#ffb84e');
  b.rect(1, 1, 3, 4, '#ffe08a');
  b.rect(2, 2, 1, 3, '#fffbe0');
  b.vline(0, 0, 6, '#e08a34');
  return b;
}

export function cushionArt(color: 0 | 1 | 2): PixelBuffer {
  const [d, m, l] = (
    [
      ['#5a2438', '#93394e', '#c45d68'],
      ['#22405a', '#356a86', '#5f9bb0'],
      ['#6a4a1c', '#a87a30', '#dcb258'],
    ] as const
  )[color];
  const b = new PixelBuffer(20, 8);
  b.level = 4;
  b.rect(1, 2, 18, 5, m);
  b.hline(2, 1, 16, l);
  b.hline(3, 2, 10, l);
  b.hline(2, 7, 16, d);
  b.vline(0, 3, 3, d);
  b.vline(19, 3, 3, d);
  for (const x of [0, 19]) b.set(x, 7, GOLD[3]);
  for (let x = 4; x < 17; x += 4) b.set(x, 4, GOLD[2]);
  b.level = 0;
  return b;
}

/** Cintas atadas a una rama: tres largos y tres colores. */
export function ribbonsArt(seed: number): PixelBuffer {
  const b = new PixelBuffer(16, 30);
  const rng = new Rng(`cintas${seed}`);
  const inks = rng.chance(0.5)
    ? ['#c9525a', '#e9dcb8', '#5f8fb0']
    : ['#d8a243', '#7f5fa0', '#e9dcb8'];
  inks.forEach((c, k) => {
    const len = 16 + rng.int(0, 12);
    for (let y = 0; y < len; y++) {
      const x = 2 + k * 5 + Math.round(Math.sin(y / 4 + k * 2) * 1.2);
      b.level = 3;
      b.set(x, y, c);
      b.set(x + 1, y, y % 7 < 4 ? c : '#3b2a34');
    }
  });
  b.level = 0;
  return b;
}

/** Un estante bajo con rollos, tarros y dos libros (poco: aquí se aprende del roble). */
export function shelfArt(): PixelBuffer {
  const b = new PixelBuffer(34, 26);
  timber(b, 0, 2, 34, 3, 3, 0.05);
  timber(b, 0, 13, 34, 3, 4, 0);
  timber(b, 0, 23, 34, 3, 5, -0.05);
  timber(b, 0, 2, 3, 24, 6);
  timber(b, 31, 2, 3, 24, 7, -0.1);
  b.rect(3, 5, 28, 8, '#1d1215');
  b.rect(3, 16, 28, 7, '#1d1215');
  b.level = 4;
  for (const [x, y] of [
    [4, 9],
    [8, 9],
    [6, 6],
  ] as const) {
    b.rect(x, y, 4, 4, '#d9c594');
    b.rect(x + 1, y + 1, 2, 2, '#8a7048');
  }
  for (const [x, c] of [
    [17, '#6e2f34'],
    [20, '#3f5a6e'],
    [23, '#5d6e3a'],
  ] as const) {
    b.rect(x, 6, 3, 7, c);
    b.set(x + 1, 8, GOLD[3]);
  }
  for (const [x, c] of [
    [5, '#4f7d5a'],
    [11, '#a8763a'],
    [24, '#7a5a8a'],
  ] as const) {
    b.rect(x, 18, 5, 5, c);
    b.hline(x + 1, 17, 3, '#d9c594');
    b.vline(x + 1, 19, 3, '#e8e0c8');
  }
  // Encima, una vela y un cuenco.
  b.level = 0;
  return b;
}

/** Las señas de cada héroe que ha aprendido aquí, talladas en la corteza (dibujos de 5 × 5). */
const MARKS = [
  ['..x..', '.x.x.', 'x...x', '.x.x.', '..x..'],
  ['x...x', '.x.x.', '..x..', '..x..', '..x..'],
  ['.xxx.', 'x...x', 'x.x.x', 'x...x', '.xxx.'],
  ['..x..', '.xxx.', 'x.x.x', '..x..', '..x..'],
  ['xxxxx', '..x..', '.xxx.', '..x..', 'xxxxx'],
  ['x.x.x', 'x.x.x', '.xxx.', '..x..', '..x..'],
  ['.x.x.', 'xxxxx', '.x.x.', 'xxxxx', '.x.x.'],
];
/** `n` marcas en la corteza, en dos columnas que siguen el tronco. */
export function marksArt(n: number): PixelBuffer {
  const b = new PixelBuffer(30, 80);
  for (let k = 0; k < Math.min(n, 14); k++) {
    const m = MARKS[(k * 3) % MARKS.length]!;
    const x = 3 + (k % 2) * 13 + ((k * 5) % 4);
    const y = 70 - Math.floor(k / 2) * 10 - (k % 2) * 4;
    m.forEach((line, j) =>
      [...line].forEach((ch, i) => {
        if (ch !== 'x') return;
        if (!alpha(b.get(x + i, y + j + 1))) b.set(x + i, y + j + 1, '#1c1218');
        b.set(x + i, y + j, '#ecc98c');
      }),
    );
  }
  return b;
}

/** Un forjado hundido: del de verdad, los muñones de los lados con las tablas partidas. */
export function brokenDeckArt(w: number, d: number, seed: number, under: boolean): PixelBuffer {
  const b = deckArt(w, d, under);
  const rng = new Rng(`hundido${seed}`);
  const reach = Array.from({ length: Math.ceil(d / 5) }, () => [rng.int(14, 54), rng.int(10, 46)]);
  for (let y = 0; y < d; y++) {
    const [a, c] = reach[Math.floor(y / 5)]!;
    for (let x = a!; x < w - c!; x++) b.clear(x, y);
  }
  return b;
}

/** El camino hasta El Roble y, en los últimos `yard`, su patio de losas (`d`: a lo hondo). */
export function pathArt(w: number, d: number, yard: number): PixelBuffer {
  const b = new PixelBuffer(w, d);
  const rng = new Rng('camino-roble');
  // Losas sueltas del camino: piedras irregulares que se juntan hacia el patio.
  const cell = 13;
  const wave = (x: number) => Math.sin(x / 61) * 4 + Math.sin(x / 23) * 1.5;
  for (let cx = 0; cx * cell < w; cx++)
    for (let row = 0; row * 7 < d; row++) {
      const x0 = cx * cell + (row % 2) * 6 + rng.int(-1, 1);
      const y0 = row * 7 + rng.int(0, 1);
      const inYard = x0 > w - yard;
      const mid = d * 0.62 + wave(x0);
      const off = Math.abs(y0 + 3 - mid);
      const near = Math.min(1, (x0 - (w - yard)) / 40);
      const keep = inYard
        ? off < 14 + near * d
          ? 0.93
          : 0.2
        : off < 10
          ? 0.86
          : off < 15
            ? 0.3
            : 0;
      if (!rng.chance(keep)) continue;
      const rw = cell - 1 - rng.int(0, 2);
      const rh = 5 + rng.int(0, 1);
      const v = rng.int(1, 3);
      const warm = rng.chance(0.3);
      for (let y = 0; y < rh; y++)
        for (let x = 0; x < rw; x++) {
          if ((x === 0 || x === rw - 1) && (y === 0 || y === rh - 1)) continue;
          const edge = y === rh - 1 ? -1 : y === 0 ? 1 : 0;
          const c = Math.max(0, Math.min(4, v + edge));
          b.level = 3;
          b.set(x0 + x, y0 + y, warm ? CREAM[Math.min(3, c)]! : STONE[c]!);
        }
      if (rng.chance(0.4)) {
        b.level = 4;
        const gx = x0 + rng.int(0, rw);
        b.rect(gx, y0 + rh - 1, 3, 1, GRASS[rng.int(2, 4)]!);
      }
    }
  b.level = 0;
  return b;
}

/** Un farol de piedra del patio (el cristal va aparte, a `STONE_LAMP_UP` del suelo). */
export const STONE_LAMP_UP = 18;
export function stoneLampArt(): PixelBuffer {
  const b = new PixelBuffer(17, 32);
  const slab = (x: number, y: number, w: number, h: number, v: number) => {
    b.level = 5;
    b.rect(x, y, w, h, STONE[v]!);
    b.hline(x, y, w, STONE[Math.min(4, v + 1)]!);
    b.vline(x + w - 1, y, h, STONE[v - 1]!);
  };
  slab(6, 0, 5, 3, 2);
  slab(3, 3, 11, 2, 3);
  slab(1, 5, 15, 3, 2);
  slab(4, 8, 9, 7, 1);
  slab(3, 15, 11, 3, 3);
  slab(6, 18, 5, 9, 2);
  slab(3, 27, 11, 5, 2);
  b.level = 6;
  b.hline(1, 5, 5, GRASS[3]);
  b.hline(3, 27, 4, GRASS[3]);
  b.level = 0;
  return b;
}

/** Un banco hecho de un tronco partido. */
export function logBenchArt(): PixelBuffer {
  const b = new PixelBuffer(44, 15);
  timber(b, 5, 8, 6, 7, 8, -0.12);
  timber(b, 33, 8, 6, 7, 9, -0.12);
  timber(b, 0, 2, 44, 6, 12, 0.12);
  b.level = 7;
  b.hline(1, 1, 42, TIMBER[5]);
  b.level = 0;
  return b;
}

/** Una raíz del roble que asoma en el patio y levanta las losas. */
export function outRootArt(): PixelBuffer {
  const b = new PixelBuffer(58, 14);
  for (let x = 0; x < 58; x++) {
    const hump = Math.abs(Math.sin((x / 58) * Math.PI * 2)) * (4 + (x / 58) * 6);
    const top = Math.round(13 - hump);
    for (let y = top; y < 14; y++) {
      b.level = Math.min(8, y - top + 3);
      b.set(
        x,
        y,
        y === top ? '#98724b' : y < top + 3 ? '#7b583c' : y < top + 5 ? '#5f4231' : '#46302a',
      );
    }
    if (hump > 5 && (x * 7) % 3 === 0) b.set(x, top, '#66863a');
  }
  b.level = 0;
  return b;
}
