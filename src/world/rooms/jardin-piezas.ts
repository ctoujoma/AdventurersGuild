/**
 * Más piezas, suelos y bordes del jardín (`GardenLook`), aparte de los de siempre (`jardin.ts`):
 * el cenador, el estanque, el invernadero, el arco de rosas, las colmenas, el cerezo, el seto
 * recortado y el reloj de sol; el ladrillo en espiga, la arena rastrillada y el damero; y la cerca
 * blanca, el murete con flores y la lavanda.
 */
import { P, R } from '../../art/palette';
import { PixelBuffer } from '../../art/pixel';
import { Rng } from '../../core/rng';
import { stoneWall } from '../paint';
import { piece } from '../props';

const W = R.wood;
const STONE = R.stone; // [black, navy, slate, steel, fog, mist]

/** Azar fijo por píxel (0–1). */
const speck = (x: number, y: number) => {
  let h = Math.imul(x * 374761393 + y * 668265263, 1274126177);
  h ^= h >>> 15;
  return ((Math.imul(h, 2246822519) >>> 0) % 1000) / 1000;
};

/** Una rosa abierta, de 3 × 3, con su luz arriba a la izquierda. */
function rose(b: PixelBuffer, x: number, y: number, [d, m, l]: readonly [string, string, string]) {
  b.rect(x, y, 3, 3, m);
  b.set(x, y, l);
  b.set(x + 1, y + 1, d);
  b.set(x + 2, y + 2, d);
}
const RED = [P.wine, P.red, P.coral] as const;
const PINK = [P.grape, P.rose, P.white] as const;

// ---------- Las piezas ----------

/** El cenador: tejadillo de escamas verdes con su veleta, columnas blancas, baranda y banco. */
export function gazebo(): PixelBuffer {
  return piece(76, 76, (b) => {
    const cx = 38;
    // Por dentro: el fondo en penumbra y las columnas de atrás.
    b.rect(12, 28, 52, 38, P.deep);
    for (const x of [24, 50]) b.rect(x, 28, 2, 36, STONE[3]!);
    b.rect(14, 50, 48, 3, W[3]!);
    b.hline(14, 50, 48, W[5]!);
    b.rect(28, 42, 20, 2, W[4]!);
    b.rect(36, 44, 4, 8, W[3]!);
    b.rect(35, 38, 6, 4, P.white);
    b.set(41, 39, P.white);
    b.set(37, 37, P.mist);
    // El techo, en gajos: escamas, cumbrera dorada y alero festoneado.
    for (let y = 6; y < 26; y++) {
      const hw = Math.round(3 + ((y - 6) / 20) ** 0.8 * 32);
      for (let x = -hw; x <= hw; x++) {
        const row = Math.floor(y / 3);
        const scale = y % 3 === 2 || (x + (row % 2) * 2 + 80) % 4 === 0;
        const u = x / hw;
        const rib = Math.abs(Math.abs(u) - 0.36) < 0.5 / hw || x === 0;
        b.set(
          cx + x,
          y,
          rib ? P.lemon : scale ? P.deep : u < -0.36 ? P.lime : u < 0.36 ? P.leaf : P.forest,
        );
      }
    }
    b.rect(2, 26, 72, 3, P.white);
    b.hline(2, 28, 72, P.fog);
    for (let x = 3; x < 73; x += 5) {
      b.hline(x, 29, 3, P.white);
      b.set(x + 1, 30, P.mist);
    }
    b.vline(cx, 0, 6, P.gold);
    b.hline(cx - 3, 2, 7, P.amber);
    b.ellipse(cx + 0.5, 5.5, 2, 2, P.gold);
    // Columnas de delante, con la enredadera subiendo por la primera.
    for (const x of [6, 22, 51, 67]) {
      b.rect(x, 29, 4, 37, P.white);
      b.vline(x + 3, 29, 37, P.fog);
      b.rect(x - 1, 31, 6, 2, P.mist);
      b.rect(x - 1, 62, 6, 4, P.mist);
    }
    for (let y = 31; y < 64; y++) {
      const x = 7 + Math.round(Math.sin(y * 0.5) * 2);
      b.set(x, y, P.leaf);
      b.set(x + 1, y, P.forest);
      if (y % 6 === 0) rose(b, x, y, PINK);
    }
    // La baranda, abierta por en medio, y la grada de piedra.
    for (const [x0, x1] of [
      [10, 22],
      [55, 67],
    ] as const) {
      b.hline(x0, 50, x1 - x0, P.white);
      b.hline(x0, 51, x1 - x0, P.fog);
      for (let x = x0 + 1; x < x1; x += 3) b.vline(x, 52, 11, P.mist);
      b.hline(x0, 63, x1 - x0, P.white);
    }
    b.rect(3, 66, 70, 5, STONE[4]!);
    b.hline(3, 66, 70, P.white);
    b.rect(24, 71, 28, 4, STONE[3]!);
    b.hline(24, 71, 28, STONE[5]!);
    b.hline(3, 70, 70, STONE[2]!);
    // El farolillo colgado.
    b.vline(cx, 29, 3, P.black);
    b.rect(cx - 2, 32, 5, 5, P.gold);
    b.rect(cx - 1, 33, 3, 3, P.lemon);
    b.hline(cx - 2, 32, 5, P.rust);
  });
}

/** El estanque: brocal de cantos, nenúfares, un par de carpas y los juncos del fondo. */
export function pond(): PixelBuffer {
  return piece(84, 34, (b) => {
    // Los juncos y los lirios, detrás.
    for (const [x, h] of [
      [8, 16],
      [11, 20],
      [14, 14],
      [68, 18],
      [72, 22],
      [75, 15],
    ] as const) {
      b.vline(x, 24 - h, h, P.leaf);
      b.vline(x + 1, 26 - h, h - 2, P.forest);
      b.rect(x, 22 - h, 2, 5, P.rust);
      b.set(x, 22 - h, P.oak);
    }
    for (const x of [18, 64]) {
      b.vline(x, 12, 11, P.leaf);
      b.rect(x - 1, 9, 3, 4, P.rose);
      b.set(x, 8, P.white);
      b.set(x, 11, P.gold);
    }
    // El agua, con las ondas y el brillo.
    b.ellipse(42, 24, 40, 9, STONE[2]!);
    b.ellipse(42, 23.5, 36, 6.6, P.ocean);
    b.ellipse(38, 22.5, 28, 4, P.sky);
    b.ellipse(44, 24, 24, 3, P.ocean);
    b.hline(22, 21, 9, P.white);
    b.hline(50, 26, 11, P.cyan);
    b.hline(34, 27, 7, P.cyan);
    // Las carpas y los nenúfares.
    for (const [x, y, d] of [
      [36, 24, 1],
      [54, 22, -1],
    ] as const) {
      b.rect(x, y, 5, 2, P.orange);
      b.set(x + (d > 0 ? 4 : 0), y, P.white);
      b.set(x + (d > 0 ? -1 : 5), y - 1, P.red);
      b.set(x + (d > 0 ? -1 : 5), y + 2, P.red);
    }
    for (const [x, y, f] of [
      [18, 25, true],
      [28, 27, false],
      [46, 20, false],
      [64, 25, true],
    ] as const) {
      b.ellipse(x, y, 4, 1.6, P.leaf);
      b.hline(x - 2, y - 1, 4, P.lime);
      if (!f) continue;
      b.rect(x - 1, y - 3, 3, 2, P.rose);
      b.set(x, y - 4, P.white);
      b.set(x, y - 2, P.lemon);
    }
    // Los cantos de delante, uno a uno.
    for (let k = 0; k < 17; k++) {
      const a = Math.PI * (0.03 + (k / 16) * 0.94);
      const x = 42 + Math.cos(a) * 39;
      const y = 24 + Math.sin(a) * 7;
      b.ellipse(x, y, 3, 2.2, k % 3 ? STONE[3]! : STONE[4]!);
      b.hline(Math.round(x - 1), Math.round(y - 2), 3, STONE[5]!);
      if (k % 4 === 1) b.set(Math.round(x), Math.round(y), P.leaf);
    }
    // Una rana en la piedra.
    b.rect(26, 28, 4, 2, P.lime);
    b.set(26, 27, P.lime);
    b.set(29, 27, P.lime);
    b.set(27, 29, P.forest);
  });
}

/** El invernadero: armazón blanco de cristal a dos aguas, con naranjos y flores dentro. */
export function greenhouse(): PixelBuffer {
  return piece(80, 68, (b) => {
    const top = (x: number) => Math.round(6 + Math.abs(x - 39.5) * 0.52);
    // Lo de dentro se ve a través: verde en penumbra, macetas y naranjas.
    for (let x = 4; x < 76; x++)
      for (let y = top(x); y < 54; y++)
        b.set(
          x,
          y,
          y < 26 ? ((x + y) % 7 < 2 ? P.white : P.mist) : speck(x, y) < 0.3 ? P.mist : P.sky,
        );
    for (const [cx, cy, r, fruit] of [
      [15, 34, 7, P.orange],
      [64, 33, 8, P.orange],
      [30, 40, 5, P.rose],
      [50, 41, 5, P.red],
    ] as const) {
      b.rect(cx - 1, cy + r - 2, 2, 50 - cy - r + 2, P.rust);
      b.ellipse(cx, cy, r, r, (x, y) =>
        x + y < cx + cy - 3 ? P.lime : y > cy + 2 ? P.forest : P.leaf,
      );
      for (let k = 0; k < 5; k++)
        b.rect(
          Math.round(cx - r + 2 + speck(k, cx) * (2 * r - 5)),
          Math.round(cy - r + 2 + speck(cx, k) * (2 * r - 5)),
          2,
          2,
          fruit,
        );
      b.rect(cx - 4, 48, 8, 6, P.brick);
      b.hline(cx - 5, 48, 10, P.clay);
    }
    // La puerta de en medio, con su arco.
    b.rect(34, 26, 12, 28, P.sky);
    b.line(36, 44, 43, 32, P.white);
    b.line(36, 48, 44, 36, P.white);
    b.rect(43, 40, 1, 3, P.gold);
    // El armazón.
    for (let x = 2; x < 78; x++) {
      b.vline(x, top(x) - 2, 2, P.white);
      b.set(x, top(x), P.fog);
    }
    for (const x of [3, 13, 23, 33, 46, 56, 66, 76]) {
      b.vline(x, top(x), 54 - top(x), P.white);
      b.set(x, 54, P.fog);
    }
    for (const y of [26, 40])
      for (let x = 4; x < 76; x++) if (y === 26 || x < 33 || x > 46) b.set(x, y, P.white);
    b.hline(4, 27, 72, P.fog);
    // El remate dorado de la cumbrera y el zócalo de piedra.
    for (let x = 34; x < 46; x += 2) b.vline(x, 1, 2, P.gold);
    b.hline(33, 3, 14, P.amber);
    b.vline(39, 0, 3, P.lemon);
    stoneWall(b, 2, 54, 32, 13, 'inv1', { ramp: STONE, bw: 8, bh: 4, moss: 3 });
    stoneWall(b, 46, 54, 32, 13, 'inv2', { ramp: STONE, bw: 8, bh: 4, moss: 3 });
    b.hline(1, 54, 33, STONE[5]!);
    b.hline(46, 54, 33, STONE[5]!);
    b.rect(34, 54, 12, 9, P.sky);
    b.vline(39, 28, 35, P.white);
    b.rect(33, 63, 14, 4, STONE[3]!);
    b.hline(33, 63, 14, STONE[5]!);
  });
}

/** El arco de rosas, de hierro blanco, con el camino que lo cruza y dos rosales a los lados. */
export function roseArch(): PixelBuffer {
  return piece(56, 64, (b) => {
    const rng = new Rng('rosaleda');
    const inner = (x: number, y: number) => {
      const u = (x - 27.5) / 15;
      return Math.abs(u) < 1 && y > 22 - Math.sqrt(1 - u * u) * 14;
    };
    // La espesura de la enredadera por el arco y los pies.
    for (let y = 1; y < 62; y++)
      for (let x = 2; x < 54; x++) {
        if (inner(x, y)) continue;
        const u = (x - 27.5) / (23 + Math.sin(y * 0.6) * 1.5);
        if (Math.abs(u) > 1 || y < 24 - Math.sqrt(1 - u * u) * 22 + rng.next() * 2) continue;
        const n = speck(x, y);
        const lit = x < 20 || y < 10;
        b.set(x, y, n < 0.2 ? P.deep : n < 0.5 ? P.forest : lit && n > 0.88 ? P.lime : P.leaf);
      }
    // El hierro blanco que asoma por dentro.
    for (let y = 8; y < 62; y++)
      for (let x = 10; x < 46; x++)
        if (!inner(x, y) && (inner(x + 1, y) || inner(x - 1, y) || inner(x, y + 1)))
          b.set(x, y, P.white);
    // Las rosas.
    for (let k = 0; k < 110; k++) {
      const x = rng.int(3, 50);
      const y = rng.int(2, 56);
      if (inner(x, y) || inner(x + 2, y + 2) || !b.get(x, y) || !b.get(x + 2, y + 2)) continue;
      rose(b, x, y, k % 3 ? RED : PINK);
    }
    // Pétalos en el camino.
    for (let k = 0; k < 7; k++) b.set(16 + k * 4, 61 - (k % 2), k % 2 ? P.coral : P.rose);
  });
}

/** Las colmenas: tres campanas de paja en su banco, con las abejas y un macizo delante. */
export function hives(): PixelBuffer {
  return piece(70, 38, (b) => {
    const skep = (cx: number, base: number, r: number, h: number) => {
      for (let y = 0; y < h; y++) {
        const hw = Math.round(r * Math.sqrt(1 - ((h - 1 - y) / h) ** 2.4));
        for (let x = -hw; x <= hw; x++) {
          const ring = y % 3 === 2;
          b.set(
            cx + x,
            base - h + y,
            ring ? P.rust : x < -hw * 0.3 ? P.lemon : x > hw * 0.5 ? P.amber : P.gold,
          );
        }
      }
      b.rect(cx - 2, base - 4, 4, 4, P.black);
      b.hline(cx - 3, base - 1, 6, P.oak);
      b.set(cx, base - h - 1, P.amber);
    };
    skep(14, 24, 9, 17);
    skep(56, 24, 9, 17);
    skep(35, 24, 11, 22);
    b.rect(2, 24, 66, 3, W[4]!);
    b.hline(2, 24, 66, W[6]!);
    b.hline(2, 26, 66, W[2]!);
    for (const x of [6, 33, 60]) b.rect(x, 27, 4, 9, W[3]!);
    // El macizo de lavanda y manzanilla de delante.
    const rng = new Rng('colmenar');
    for (let x = 3; x < 67; x++) {
      const t = 31 + rng.int(-1, 1);
      b.vline(x, t, 37 - t, x % 3 ? P.leaf : P.forest);
      if (x % 3 === 0) b.vline(x, t - 3, 3, x % 2 ? P.rose : P.grape);
      else if (x % 7 === 1) {
        b.rect(x, t - 1, 2, 2, P.white);
        b.set(x, t - 1, P.gold);
      }
    }
    // Las abejas, cada una con sus alas.
    for (const [x, y] of [
      [24, 6],
      [46, 3],
      [5, 4],
      [64, 12],
      [27, 17],
      [44, 14],
    ] as const) {
      b.set(x, y, P.lemon);
      b.set(x + 1, y, P.black);
      b.set(x, y - 1, P.white);
    }
  });
}

/** El cerezo en flor: tronco retorcido y la copa rosa, en nubes, con los pétalos por el suelo. */
export function cherryTree(seed: string, h = 88): PixelBuffer {
  const w = 84;
  return piece(w, h, (b) => {
    const rng = new Rng(`cerezo-${seed}`);
    const cx = 40;
    for (let y = 40; y < h; y++) {
      const x = cx + Math.round(Math.sin((y - 40) * 0.09) * 4);
      const t = 3 + Math.floor((y - 40) / 16) + (y > h - 4 ? 2 : 0);
      b.rect(x - t + 1, y, t * 2, 1, P.bark);
      b.set(x - t + 1, y, P.rust);
      b.set(x + t, y, P.plum);
      if (y % 5 === 0) b.hline(x - 1, y, 3, P.plum);
    }
    for (const [x0, y0, x1, y1] of [
      [40, 46, 20, 26],
      [41, 44, 62, 24],
      [40, 42, 40, 20],
      [28, 36, 12, 34],
      [54, 34, 72, 34],
    ] as const) {
      b.line(x0, y0, x1, y1, P.bark);
      b.line(x0, y0 + 1, x1, y1 + 1, P.plum);
    }
    // Las nubes de flor, de atrás a delante, a la luz por arriba a la izquierda.
    const puffs: [number, number, number][] = [
      [40, 14, 14],
      [22, 20, 13],
      [60, 19, 13],
      [12, 33, 10],
      [71, 33, 10],
      [30, 30, 12],
      [52, 31, 12],
    ];
    for (const [px, py, r] of puffs)
      b.ellipse(px, py, r, r * 0.74, (x, y) => {
        const k = (x - px + (y - py) * 1.6) / r;
        const n = speck(x, y);
        if (n > 0.965) return P.grape;
        return k < -0.8
          ? n < 0.6
            ? P.white
            : P.coral
          : k < 0.35
            ? n < 0.2
              ? P.white
              : P.coral
            : n < 0.35
              ? P.coral
              : P.rose;
      });
    for (let k = 0; k < 26; k++) {
      const x = rng.int(4, w - 6);
      const y = rng.int(4, 40);
      if (b.get(x, y)) b.rect(x, y, 2, 1, P.white);
    }
    // Pétalos que caen y los del suelo.
    for (let k = 0; k < 9; k++)
      b.set(rng.int(8, 76), rng.int(48, h - 8), k % 2 ? P.coral : P.white);
    for (let k = 0; k < 14; k++) b.set(rng.int(14, 70), h - 1 - (k % 2), k % 3 ? P.coral : P.rose);
  });
}

/** El dragón recortado en boj, en su cajón de piedra. */
export function topiary(): PixelBuffer {
  return piece(66, 58, (b) => {
    const mass = new PixelBuffer(66, 48);
    const add = (x: number, y: number, rx: number, ry = rx) => mass.ellipse(x, y, rx, ry, P.leaf);
    // La cola en ese, el lomo, el pecho, el cuello y la cabeza.
    for (let t = 0; t <= 1; t += 0.03)
      add(4 + t * 24, 36 - Math.sin(t * Math.PI * 1.3) * 10 + t * 2, 1.6 + t * 6);
    add(34, 34, 14, 10);
    add(42, 30, 9, 11);
    for (let t = 0; t <= 1; t += 0.05) add(44 + Math.sin(t * 2.6) * 6, 24 - t * 14, 5.5 - t * 1.6);
    add(50, 9, 6, 4);
    add(56, 11, 5, 2.6);
    // El ala levantada, en tres puntas, y las patas.
    mass.poly(
      [
        [30, 28],
        [14, 4],
        [23, 9],
        [27, 1],
        [32, 9],
        [38, 5],
        [40, 27],
      ],
      P.leaf,
    );
    mass.rect(25, 40, 7, 8, P.leaf);
    mass.rect(41, 38, 7, 10, P.leaf);
    mass.poly(
      [
        [46, 6],
        [43, 0],
        [50, 5],
      ],
      P.leaf,
    );
    // El recorte: hojas a la luz por arriba, sombra por abajo.
    for (let y = 0; y < 48; y++)
      for (let x = 0; x < 66; x++) {
        if (!mass.get(x, y)) continue;
        let up = 0;
        while (up < 9 && y - up > 0 && mass.get(x, y - up)) up++;
        const n = speck(x, y);
        b.set(
          x,
          y,
          up <= 3
            ? n < 0.7
              ? P.lime
              : P.leaf
            : n < 0.06
              ? P.deep
              : n < 0.3
                ? P.forest
                : n > 0.94
                  ? P.lime
                  : P.leaf,
        );
      }
    b.rect(52, 8, 2, 1, P.lemon);
    // Las varillas del ala y su canto, para que se despegue del lomo.
    b.line(30, 27, 23, 10, P.deep);
    b.line(28, 28, 41, 28, P.deep);
    b.line(40, 27, 38, 8, P.deep);
    b.line(41, 27, 39, 8, P.forest);
    b.line(33, 27, 32, 10, P.deep);
    // El fuego, de flores rojas.
    for (const [x, y] of [
      [61, 11],
      [63, 13],
      [62, 9],
      [64, 11],
    ] as const)
      b.rect(x, y, 2, 2, (x + y) % 2 ? P.orange : P.red);
    // El cajón de piedra, con la guirnalda labrada.
    b.rect(14, 47, 44, 11, STONE[4]!);
    b.rect(12, 46, 48, 3, STONE[5]!);
    b.hline(12, 46, 48, P.white);
    b.hline(12, 49, 48, STONE[2]!);
    for (let x = 18; x < 56; x += 9) {
      b.rect(x, 52, 4, 3, STONE[3]!);
      b.set(x + 1, 52, STONE[5]!);
    }
    b.hline(14, 57, 44, STONE[2]!);
  });
}

/** El reloj de sol: pedestal labrado, disco de bronce con sus horas y cuatro bolas de boj. */
export function sundial(): PixelBuffer {
  return piece(58, 40, (b) => {
    for (const x of [8, 49]) {
      b.ellipse(x + 0.5, 25, 7, 7, (px, py) =>
        px + py < x + 21 ? P.lime : py > 28 ? P.forest : speck(px, py) < 0.15 ? P.deep : P.leaf,
      );
      b.rect(x - 4, 31, 9, 8, P.brick);
      b.hline(x - 5, 31, 11, P.clay);
      b.vline(x + 4, 32, 7, P.rust);
    }
    b.rect(20, 34, 18, 5, STONE[4]!);
    b.hline(20, 34, 18, P.white);
    b.hline(20, 38, 18, STONE[2]!);
    for (let y = 16; y < 34; y++) {
      const hw = 4 + Math.round(((y - 25) / 9) ** 2 * 2);
      b.hline(29 - hw, y, hw * 2, STONE[4]!);
      b.set(29 - hw, y, P.white);
      b.set(28 + hw, y, STONE[2]!);
    }
    b.hline(25, 25, 8, P.gold);
    b.ellipse(29, 13, 15, 4.6, P.rust);
    b.ellipse(29, 12, 15, 4.6, P.amber);
    b.ellipse(29, 12, 13, 3.6, P.gold);
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6;
      b.set(Math.round(28.5 + Math.cos(a) * 11), Math.round(11.5 + Math.sin(a) * 2.8), P.umber);
    }
    b.poly(
      [
        [27, 12],
        [35, 12],
        [35, 1],
      ],
      P.brick,
    );
    b.line(27, 12, 35, 1, P.lemon);
    b.line(26, 13, 18, 14, P.umber);
  });
}

// ---------- Los suelos ----------

/** Un punto del ladrillo en espiga (a media resolución en el fondo). */
export function brickAt(x: number, y: number): string {
  // Cada ladrillo, dos casillas de 6 × 3: tumbado o de pie, según la diagonal en que cae.
  const [i, j] = [Math.floor(x / 6), Math.floor(y / 3)];
  const [u, v] = [x % 6, y % 3];
  const k = (((i - j) % 4) + 4) % 4;
  const flat = k < 2;
  const joint = flat ? v === 0 || (u === 0 && k === 0) : u === 0 || (v === 0 && k === 3);
  if (joint) return speck(x, y) < 0.08 ? P.forest : P.umber;
  const n = flat ? speck(i - k, j) : speck(i, j - (3 - k) + 90);
  const [d, l] = n < 0.35 ? [P.brick, P.amber] : n < 0.6 ? [P.rust, P.brick] : [P.mocha, P.clay];
  return (flat ? u === 1 && k === 0 : v === 1 && k === 3) ? l : d;
}

/** La arena rastrillada: surcos en ondas que rodean cada pieza. */
export function sandAt(x: number, y: number, slots: readonly number[], row: number): string {
  let near = Infinity;
  for (const s of slots) near = Math.min(near, Math.hypot(x - s, (y - row) * 3));
  const wave = near < 62 ? near : y * 3 + Math.sin(x * 0.045) * 4;
  const k = ((wave % 7) + 7) % 7;
  if (speck(x, y) < 0.02) return P.white;
  return k < 1.4 ? P.tan : k > 6 ? P.white : P.sand;
}

/** El damero de mármol, con estrellas de taracea cada cuatro losas. */
export function checkAt(x: number, y: number): string {
  const [i, j] = [Math.floor(x / 16), Math.floor(y / 4)];
  const [u, v] = [x % 16, y % 4];
  if (u === 0 || v === 0) return STONE[2]!;
  if (i % 4 === 2 && j % 4 === 2) {
    const d = Math.abs(u - 8) / 8 + Math.abs(v - 2) / 2;
    return d < 0.6 ? P.gold : P.ocean;
  }
  const n = speck(x, y);
  if ((i + j) % 2) return n < 0.06 ? STONE[4]! : u < 3 && v === 1 ? P.white : STONE[5]!;
  return n < 0.06 ? STONE[1]! : u < 3 && v === 1 ? STONE[3]! : STONE[2]!;
}

// ---------- Los bordes ----------

/** La cerca de tablas blancas, de pico, con alguna flor que asoma. */
export function picket(w: number, h: number, step = 5): PixelBuffer {
  const b = new PixelBuffer(w, h);
  const t = step > 3 ? 3 : 2;
  b.hline(0, 4, w, P.mist);
  b.hline(0, h - 4, w, P.mist);
  b.hline(0, 5, w, P.steel);
  b.hline(0, h - 3, w, P.steel);
  for (let x = 0; x + t <= w; x += step) {
    b.rect(x, 1, t, h - 1, P.white);
    b.vline(x + t - 1, 1, h - 1, P.fog);
    b.set(x + (t > 2 ? 1 : 0), 0, P.white);
    b.set(x, h - 1, P.forest);
  }
  for (let x = 4; x < w - 4; x += step * 5) {
    b.vline(x, h - 6, 6, P.leaf);
    b.rect(x - 1, h - 8, 3, 3, (x / step) % 2 < 1 ? P.rose : P.gold);
    b.set(x, h - 7, P.white);
  }
  return b;
}

/** El murete de piedra seca, con plantas que cuelgan por la cara. */
export function lowWall(w: number, h: number, seed: string): PixelBuffer {
  const b = new PixelBuffer(w, h);
  const rng = new Rng(`murete-${seed}`);
  stoneWall(b, 0, 0, w, h, seed, {
    ramp: [STONE[2]!, STONE[3]!, STONE[4]!, STONE[4]!, STONE[5]!],
    bw: 9,
    bh: 4,
    moss: 3,
  });
  b.hline(0, 0, w, STONE[5]!);
  b.hline(0, h - 1, w, STONE[1]!);
  for (let x = 3; x < w - 8; x += rng.int(14, 26)) {
    const n = rng.int(5, 9);
    for (let i = 0; i < n; i++) {
      const drop = 1 + rng.int(0, Math.max(1, Math.floor(h * 0.6)));
      b.vline(x + i, 0, drop, i % 2 ? P.leaf : P.forest);
      if (rng.chance(0.4)) b.set(x + i, drop - 1, rng.chance(0.5) ? P.rose : P.white);
    }
  }
  return b;
}

/** El lomo del murete: la albardilla y las matas. */
export function lowWallTop(w: number, h: number, seed: string): PixelBuffer {
  const b = new PixelBuffer(w, h);
  const rng = new Rng(`albardilla-${seed}`);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) b.set(x, y, x % 13 === 0 ? STONE[2]! : STONE[y === 0 ? 5 : 4]!);
  for (let k = 0; k < w / 9; k++) {
    const x = rng.int(0, w - 3);
    b.rect(x, rng.int(0, h - 1), 3, 1, k % 2 ? P.leaf : P.lime);
  }
  return b;
}

/** Lavanda: matas verdes grises cuajadas de espigas moradas. `top`: vista de arriba. */
export function lavender(w: number, h: number, seed: string, top = false): PixelBuffer {
  const b = new PixelBuffer(w, h);
  const rng = new Rng(`lavanda-${seed}`);
  for (let x = 0; x < w; x++) {
    const bush = top ? 0 : Math.round(h * 0.45 + Math.sin(x * 0.45) * 1.2);
    for (let y = bush; y < h; y++) {
      const n = rng.next();
      b.set(x, y, n < 0.25 ? P.deep : n < 0.7 ? P.forest : P.leaf);
    }
    if (top) {
      for (let y = 0; y < h; y++)
        if (rng.chance(0.55)) b.set(x, y, rng.chance(0.5) ? P.grape : P.rose);
      continue;
    }
    if (x % 2) continue;
    const spike = Math.max(0, bush - rng.int(2, Math.max(2, Math.round(h * 0.45))));
    b.vline(x, spike, bush - spike + 1, P.grape);
    b.set(x, spike, P.rose);
    if (rng.chance(0.3)) b.set(x, spike + 1, P.coral);
    b.set(x, h - 1, P.black);
  }
  return b;
}
