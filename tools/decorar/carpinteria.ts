/**
 * Prueba de arte, fuera del juego: el taller del pintor ampliado a dos huecos, con la carpintería en el
 * segundo. El primer hueco se queda como está; en el segundo, el banco de carpintero, el mueble a medio
 * hacer, los tablones y, en la pared, las herramientas. Cada nivel cambia el banco y lo que se fabrica.
 */
import { P } from '../../src/art/palette';
import type { PixelBuffer } from '../../src/art/pixel';
import * as Prop from '../../src/world/props';
import {
  FLOOR_D,
  FREE,
  MID,
  W,
  at,
  ceilingGlow,
  hung,
  lantern,
  thick,
  type RoomArt,
  type Thing,
} from '../../src/world/rooms/salas/kit';

/** Dónde empieza la carpintería, en el mundo y en la pared. */
const DESDE = 115;
const DESDE_PARED = 92;

const w = (i: number) => W[i]!;
/** Madera recién cortada, más clara que los muebles. */
const NUEVA = [P.clay, P.tan, P.sand] as const;

/** Una tabla tumbada, con su canto y su veta. */
function tabla(p: PixelBuffer, x: number, y: number, n: number, alto = 3) {
  p.rect(x, y, n, alto, NUEVA[1]);
  p.hline(x, y, n, NUEVA[2]);
  p.hline(x, y + alto - 1, n, NUEVA[0]);
  for (let i = x + 4; i < x + n - 3; i += 9) p.hline(i, y + 1, 3, NUEVA[0]);
}
/** Serrucho: la hoja en pico, con sus dientes, y el mango. */
function serrucho(p: PixelBuffer, x: number, y: number) {
  for (let i = 0; i < 12; i++) {
    const h = 2 + Math.floor(i / 4);
    p.vline(x + i, y + 4 - h, h, P.mist);
    p.set(x + i, y + 4 - h, P.white);
    p.set(x + i, y + 4, i % 2 ? P.fog : P.steel);
  }
  p.rect(x + 12, y - 1, 4, 6, w(4));
  p.rect(x + 13, y + 1, 2, 2, w(1));
  p.hline(x + 12, y - 1, 4, w(5));
}
function martillo(p: PixelBuffer, x: number, y: number) {
  p.rect(x, y, 7, 3, P.steel);
  p.hline(x, y, 7, P.fog);
  p.rect(x + 3, y + 3, 2, 9, w(5));
  p.vline(x + 4, y + 3, 9, w(3));
}
/** Cepillo de carpintero. */
function cepillo(p: PixelBuffer, x: number, y: number) {
  p.rect(x, y + 2, 9, 3, w(4));
  p.hline(x, y + 2, 9, w(5));
  p.hline(x, y + 4, 9, w(2));
  p.rect(x + 1, y, 2, 2, w(3));
  p.line(x + 6, y, x + 5, y + 2, P.mist);
}
/** Virutas rizadas. */
function viruta(p: PixelBuffer, x: number, y: number) {
  p.set(x, y, NUEVA[2]);
  p.set(x + 1, y - 1, NUEVA[2]);
  p.set(x + 2, y, NUEVA[1]);
}

/** El banco: dos borriquetas con un tablón (1), con tornillo y cajón (2), con cajonera y torno (3 y 4). */
function banco(nivel: number): PixelBuffer {
  if (nivel === 1)
    return Prop.piece(40, 24, (p) => {
      for (const x of [5, 29]) {
        p.line(x + 3, 11, x, 23, w(4));
        p.line(x + 3, 11, x + 6, 23, w(3));
        p.hline(x + 1, 18, 5, w(2));
        p.rect(x, 10, 7, 2, w(5));
      }
      tabla(p, 0, 7, 40);
      // El serrucho, a medio cortar.
      p.line(23, 0, 29, 9, P.mist);
      p.line(24, 0, 30, 9, P.fog);
      p.rect(20, 0, 4, 3, w(4));
      viruta(p, 33, 6);
    });
  const lujo = nivel >= 4;
  return Prop.piece(44, 28, (p) => {
    // El tablero, grueso, con el tornillo en la punta.
    p.rect(0, 11, 42, 4, w(5));
    p.hline(0, 11, 42, w(6));
    p.hline(0, 14, 42, w(3));
    p.rect(40, 12, 3, 8, w(4));
    p.hline(37, 16, 7, P.fog);
    p.rect(43, 14, 1, 5, P.steel);
    for (const x of [2, 35]) {
      p.rect(x, 15, 4, 13, w(4));
      p.vline(x, 15, 13, w(5));
      p.vline(x + 3, 15, 13, w(2));
      if (lujo) {
        p.hline(x, 17, 4, P.gold);
        p.hline(x, 26, 4, P.amber);
      }
    }
    if (nivel === 2) {
      // Un cajón y, debajo, el estante con recortes.
      p.rect(8, 15, 14, 5, w(3));
      p.hline(8, 15, 14, w(2));
      p.set(15, 17, P.mist);
      p.hline(6, 24, 29, w(3));
      tabla(p, 9, 21, 13);
      tabla(p, 24, 22, 8, 2);
    } else {
      // Cajonera entera.
      p.rect(6, 15, 29, 12, w(3));
      for (const [x, n] of [
        [7, 8],
        [16, 9],
        [26, 8],
      ] as const)
        for (const y of [16, 22]) {
          p.rect(x, y, n, 5, w(4));
          p.hline(x, y, n, w(5));
          p.hline(x, y + 4, n, w(2));
          p.rect(x + n / 2 - 1, y + 2, 2, 1, lujo ? P.gold : P.mist);
        }
    }
    // Encima: la tabla que se cepilla, el cepillo y las virutas; el bote de cola.
    tabla(p, 5, 8, 24);
    cepillo(p, 9, 3);
    viruta(p, 20, 7);
    viruta(p, 24, 7);
    if (nivel >= 3) {
      p.rect(33, 6, 5, 5, P.steel);
      p.hline(33, 6, 5, P.amber);
      p.vline(35, 1, 5, w(5));
    }
  });
}

/** Lo que se está haciendo: un taburete, una silla, un armario sin puerta y uno tallado. */
function aMedias(nivel: number): PixelBuffer {
  if (nivel === 1)
    return Prop.piece(14, 15, (p) => {
      tabla(p, 0, 3, 14);
      for (const x of [2, 10]) p.rect(x, 6, 2, 9, NUEVA[1]);
      p.hline(3, 11, 8, NUEVA[0]);
      // La maza, encima.
      p.rect(5, 0, 5, 3, w(3));
      p.hline(5, 0, 5, w(5));
    });
  if (nivel === 2)
    return Prop.piece(16, 28, (p) => {
      for (const x of [1, 12]) {
        p.rect(x, 0, 2, 28, NUEVA[1]);
        p.vline(x, 0, 28, NUEVA[2]);
      }
      for (const y of [2, 7]) tabla(p, 2, y, 11);
      tabla(p, 0, 15, 16);
      p.hline(3, 22, 9, NUEVA[0]);
      // Apretada con un sargento, mientras seca la cola.
      p.hline(0, 11, 16, P.steel);
      p.rect(0, 10, 2, 3, P.fog);
      p.rect(14, 10, 2, 3, P.fog);
    });
  const lujo = nivel >= 4;
  return Prop.piece(26, 44, (p) => {
    const y0 = lujo ? 5 : 2;
    if (lujo) {
      // Copete tallado.
      p.ellipse(12.5, 5, 8, 4, NUEVA[1]);
      p.ellipse(12.5, 5, 5, 2.5, NUEVA[2]);
      p.rect(11, 3, 4, 3, P.gold);
    }
    tabla(p, 0, y0, 26, 4);
    p.rect(2, y0 + 4, 22, 36 - y0, w(2));
    for (const x of [1, 23]) {
      p.rect(x, y0 + 4, 2, 36 - y0, NUEVA[1]);
      p.vline(x, y0 + 4, 36 - y0, NUEVA[2]);
    }
    // Un lado ya con puerta; el otro, abierto, con sus baldas.
    p.rect(3, y0 + 5, 10, 33 - y0, NUEVA[1]);
    for (const [y, h] of [
      [y0 + 7, 11],
      [y0 + 21, 35 - y0 - 20],
    ] as const) {
      p.rect(5, y, 6, h, NUEVA[0]);
      p.rect(6, y + 1, 4, h - 2, NUEVA[2]);
      if (lujo) p.rect(7, y + Math.floor(h / 2) - 1, 2, 2, P.leaf);
    }
    p.set(12, 22, lujo ? P.gold : P.steel);
    for (const y of [y0 + 13, y0 + 23]) tabla(p, 13, y, 10, 2);
    tabla(p, 0, 39, 26, 4);
    p.rect(1, 42, 3, 2, w(4));
    p.rect(22, 42, 3, 2, w(4));
  });
}

/** Los tablones, de pie contra la pared, atados; con nivel, más y con listones. */
function tablones(nivel: number): PixelBuffer {
  return Prop.piece(20, 46, (p) => {
    const n = Math.min(5, 2 + nivel);
    for (let k = 0; k < n; k++) {
      const x = 1 + k * (nivel >= 3 ? 3.6 : 4);
      const top = [6, 0, 9, 3, 12][k]!;
      const c = k % 2 ? [w(3), w(5), w(6)] : NUEVA;
      const X = Math.round(x);
      p.rect(X, top, 4, 46 - top, c[1]!);
      p.vline(X, top, 46 - top, c[2]!);
      p.vline(X + 3, top, 46 - top, c[0]!);
      for (let y = top + 5; y < 44; y += 11) p.vline(X + 1 + (k % 2), y, 4, c[0]!);
    }
    p.hline(0, 30, Math.min(20, n * 4 + 2), P.bark);
    p.hline(0, 31, Math.min(20, n * 4 + 2), P.rust);
  });
}

/** El tablero de las herramientas (en el 1, colgadas de clavos). */
function tablero(nivel: number): PixelBuffer {
  return Prop.piece(
    46,
    24,
    (p) => {
      if (nivel >= 2) {
        p.rect(0, 0, 46, 24, w(1));
        p.rect(1, 1, 44, 22, w(3));
        for (let y = 5; y < 23; y += 6) p.hline(1, y, 44, w(2));
        p.hline(1, 1, 44, nivel >= 4 ? P.gold : w(4));
        if (nivel >= 4) p.hline(1, 22, 44, P.amber);
      }
      serrucho(p, 3, 5);
      martillo(p, 23, 3);
      if (nivel >= 2) {
        // Escuadra, formones y berbiquí.
        p.rect(4, 13, 2, 8, w(5));
        p.hline(4, 20, 9, P.mist);
        p.hline(4, 19, 9, P.fog);
        for (let k = 0; k < (nivel >= 3 ? 4 : 2); k++) {
          p.rect(33 + k * 3, 3, 2, 4, [P.red, w(5), P.sky, w(5)][k]!);
          p.vline(33 + k * 3, 7, 5, P.mist);
        }
      }
      if (nivel >= 3) {
        cepillo(p, 32, 15);
        p.line(17, 13, 17, 21, P.fog);
        p.rect(15, 12, 5, 2, w(5));
        p.hline(18, 16, 3, P.steel);
        p.vline(20, 16, 3, P.steel);
      }
    },
    'black',
  );
}

/** El taller del pintor con la carpintería en su segundo hueco. */
export const conCarpinteria = (pintor: RoomArt): RoomArt => ({
  ...pintor,
  wall(b, room, look, ctx) {
    const antes = room.w > 1 ? b.clone() : null;
    pintor.wall!(b, room, look, ctx);
    if (!antes) return;
    for (let y = 0; y < b.h; y++)
      for (let x = DESDE_PARED; x < b.w; x++) b.data[y * b.w + x] = antes.data[y * b.w + x]!;
    if (!ctx.ruin) b.blit(tablero(room.level), 93, 13);
  },
  floor(b, room, cells) {
    pintor.floor!(b, room, cells);
    if (room.w < 2) return;
    // Serrín y virutas bajo el banco y delante del mueble.
    for (let k = 0; k < 70; k++) {
      const x = 126 + ((k * 37) % 78);
      const y = 5 + ((k * 17) % (FLOOR_D - 9));
      b.set(x, y, k % 3 ? P.tan : P.sand);
      if (k % 9 === 0) viruta(b, x, y);
    }
  },
  things(room, ancho, look) {
    const todo = pintor.things!(room, ancho, look);
    if (room.w < 2) return todo;
    const n = room.level;
    const mio = (img: PixelBuffer, x: number, z: number, g: number): Thing =>
      thick(at(img, x, z), g, 'madera');
    return [
      ...todo.filter((t) => t.x < DESDE || t.x > ancho - 12),
      // Un farol para el segundo hueco: con la luz de la sala no llega.
      hung(lantern(), 180, MID, 0, ceilingGlow(110, Math.min(3, n), 3)),
      { ...mio(banco(n), 146, FREE, 9), poi: 'banco' },
      mio(aMedias(n), 189, FREE + 2, n >= 3 ? 8 : 5),
      mio(tablones(n), 212, FREE + 8, 4),
    ];
  },
});
