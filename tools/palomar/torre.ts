/**
 * Boceto de El Palomar como **casa de postas** (no es código del juego): un edificio propio, en
 * corte, con una estancia para cada familia de cosas del online. De arriba abajo: los nidos (los
 * amigos), la posta (el tablón y la gaceta) y la mesa de la comarca (retos y lo que se hace
 * juntos); fuera, el muelle (regalos, visitas y caravanas).
 */
import { P } from '../../src/art/palette';
import { PixelBuffer } from '../../src/art/pixel';
import { cobweb } from '../../src/world/paint';
import * as Prop from '../../src/world/props';
import { roofAt } from '../../src/world/rooms/fachada';
import {
  FREE,
  FRONT,
  LANTERN,
  MID,
  WALL,
  at,
  candle,
  ceilingGlow,
  chandelier,
  hung,
  lantern,
  thick,
  type RoomArt,
  type Thing,
} from '../../src/world/rooms/salas/kit';
import { candleOn, jar, sack, shelf } from '../../src/world/rooms/salas/piezas';
import type { RoofId } from '../../src/data/custom';
import { CANDIL, veleta, type Hueco } from './dibujo';

/** El interior de cada planta: dos huecos. En la pared del fondo, 189 × 72. */
export const ANCHO = 236;

/** Escudos de los amigos de ejemplo: campo, símbolo. */
export const ESCUDOS: [string, string][] = [
  [P.red, P.sand],
  [P.sky, P.white],
  [P.leaf, P.lemon],
  [P.gold, P.wine],
  [P.grape, P.sand],
  [P.fog, P.navy],
  [P.orange, P.white],
  [P.ocean, P.gold],
];

/** Escudo pequeño (7 × 6): el color y una señal del símbolo. */
export function escudito(b: PixelBuffer, x: number, y: number, i: number) {
  const [c, s] = ESCUDOS[i % ESCUDOS.length]!;
  b.rect(x, y, 7, 4, c);
  b.hline(x + 1, y + 4, 5, c);
  b.hline(x + 2, y + 5, 3, c);
  b.hline(x, y, 7, P.sand);
  const k = i % 4;
  if (k === 0) b.vline(x + 3, y + 1, 4, s);
  if (k === 1) b.hline(x + 1, y + 2, 5, s);
  if (k === 2) {
    b.vline(x + 3, y + 1, 3, s);
    b.hline(x + 2, y + 2, 3, s);
  }
  if (k === 3) b.rect(x + 2, y + 2, 3, 2, s);
}

// ---------- Arriba: los nidos ----------

const PASO = { x: 13, y: 16 };
/** Los 40 nidos: dos paredes de 5 × 4 a los lados del gran arco, los primeros junto a él. */
export function nidos(): Hueco[] {
  const out: (Hueco & { d: number })[] = [];
  for (const lado of [0, 1])
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 5; i++) {
        const x = lado ? 119 + i * PASO.x : 57 - i * PASO.x;
        out.push({ x, y: 6 + j * PASO.y, d: i * 1.2 + Math.abs(j - 1.6) + lado * 0.1 });
      }
  return out.sort((a, c) => a.d - c.d).map(({ x, y }) => ({ x, y }));
}

/** Un nido: arco de 11 × 9 con paja, repisa y sitio para el escudo. */
export function nido(b: PixelBuffer, { x, y }: Hueco, roto = 0) {
  b.rect(x - 1, y - 1, 13, 16, P.clay);
  b.hline(x - 1, y - 1, 13, P.tan);
  b.vline(x + 11, y, 15, P.oak);
  b.rect(x, y, 11, 9, P.black);
  b.set(x, y, P.oak);
  b.set(x + 10, y, P.oak);
  b.hline(x + 1, y, 9, P.plum);
  if (roto > 1) {
    b.line(x, y + 2, x + 10, y + 6, P.oak);
    b.line(x, y + 3, x + 10, y + 7, P.bark);
  } else {
    b.hline(x + 1, y + 8, 9, P.clay);
    for (let i = 0; i < 9; i += 2) b.set(x + 1 + i, y + 8 - ((i / 2 + x) % 2), P.amber);
  }
  if (roto && (x + y) % 3 === 0) return;
  b.hline(x - 1, y + 9, 13, P.sand);
  b.hline(x - 1, y + 10, 13, P.rust);
}

/** La paloma en su nido: encendido si está jugando; debajo, su escudo. */
export function ocupa(
  b: PixelBuffer,
  h: Hueco,
  ave: PixelBuffer | null,
  despierta: boolean,
  escudo: number,
) {
  if (despierta) CANDIL.forEach((c, j) => b.hline(h.x + (j ? 0 : 1), h.y + j, j ? 11 : 9, c));
  if (ave) b.blit(ave, h.x + 2, h.y + 2);
  escudito(b, h.x + 2, h.y + 9, escudo);
}

/** El gran arco por el que salen y entran: se ve el cielo. */
export const ARCO = { cx: 94, x0: 73, x1: 116, y0: 6, y1: 60 };
function arco(b: PixelBuffer) {
  const { cx, x0, x1, y0, y1 } = ARCO;
  const r = (x1 - x0) / 2;
  const dentro = (x: number, y: number, m: number) => {
    const cy = y0 + r;
    if (y > y1) return false;
    const dx = x - cx;
    return y >= cy ? Math.abs(dx) <= r + m : dx * dx + (y - cy) ** 2 <= (r + m) ** 2;
  };
  for (let y = 0; y <= y1 + 4; y++)
    for (let x = x0 - 6; x <= x1 + 6; x++) {
      if (dentro(x, y, 0)) b.clear(x, y);
      else if (dentro(x, y, 4)) {
        // Dovelas de piedra.
        const a = Math.atan2(y - (y0 + r), x - cx);
        const k = y >= y0 + r ? Math.floor(y / 7) : Math.floor(a * 4.2);
        const filo = !dentro(x, y, 3) || dentro(x, y, 1);
        b.set(x, y, filo ? P.slate : k % 2 ? P.fog : P.steel);
      }
    }
  // La repisa de piedra y, encima, la barandilla en la que se posan.
  b.rect(x0 - 6, y1 + 1, x1 - x0 + 13, 4, P.steel);
  b.hline(x0 - 6, y1 + 1, x1 - x0 + 13, P.mist);
  b.hline(x0 - 6, y1 + 4, x1 - x0 + 13, P.navy);
  b.hline(x0, y1 - 8, x1 - x0 + 1, P.tan);
  b.hline(x0, y1 - 7, x1 - x0 + 1, P.rust);
  for (let x = x0 + 4; x < x1; x += 7) b.vline(x, y1 - 6, 7, P.oak);
}

const comedero = () =>
  Prop.piece(26, 9, (p) => {
    p.rect(0, 2, 26, 4, P.oak);
    p.hline(0, 2, 26, P.tan);
    p.hline(1, 1, 24, P.gold);
    for (let x = 2; x < 24; x += 3) p.set(x, 0, P.lemon);
    p.rect(3, 6, 3, 3, P.rust);
    p.rect(20, 6, 3, 3, P.rust);
  });
const grano = () =>
  Prop.piece(22, 15, (p) => {
    sack(p, 0, 4);
    sack(p, 11, 5, [P.rust, P.clay, P.tan]);
    p.ellipse(4, 5, 3, 1.5, P.gold);
    p.set(3, 4, P.lemon);
    p.set(9, 14, P.gold);
    p.set(20, 14, P.gold);
  });
/** Escalera de mano hacia la planta de abajo, con su trampilla. */
const escala = (alto = 76) =>
  Prop.piece(14, alto, (p) => {
    p.rect(1, 0, 2, alto, P.oak);
    p.vline(1, 0, alto, P.tan);
    p.rect(11, 0, 2, alto, P.oak);
    p.vline(11, 0, alto, P.tan);
    for (let y = 4; y < alto - 2; y += 7) {
      p.rect(3, y, 8, 2, P.clay);
      p.hline(3, y + 1, 8, P.rust);
    }
  });
/** Percha colgada con dos cuerdas. */
export const percha = (w = 40) =>
  Prop.piece(w, 22, (p) => {
    p.vline(3, 0, 20, P.tan);
    p.vline(w - 4, 0, 20, P.tan);
    p.rect(0, 19, w, 2, P.oak);
    p.hline(0, 19, w, P.tan);
  });

/** (El juego anima las palomas; aquí, `aves` las deja pintadas o no.) */
export const salaNidos = (pinta?: (b: PixelBuffer) => void): RoomArt => ({
  floor: (b, room, cells) => alfombra(b, room, cells),
  wall(b, room) {
    const ruina = room.level < 1;
    // Un zócalo de tabla encalada y los dos muebles de nidos.
    nidos().forEach((h, i) => nido(b, h, ruina && i ? (i * 5) % 4 : 0));
    for (const x of [3, 117]) {
      b.rect(x, 3, 68, 2, P.clay);
      b.hline(x, 3, 68, P.tan);
      b.hline(x, 5, 68, P.plum);
    }
    arco(b);
    if (ruina) {
      cobweb(b, 74, 8, 9, 1);
      cobweb(b, 114, 10, 8, -1);
    } else {
      // Un banderín sobre el arco.
      b.rect(88, 0, 13, 9, P.wine);
      b.hline(88, 0, 13, P.gold);
      b.hline(90, 9, 9, P.wine);
      b.hline(92, 10, 5, P.wine);
      b.hline(91, 4, 6, P.sand);
      b.set(97, 3, P.sand);
      b.line(92, 3, 94, 1, P.white);
    }
    if (room.level > 2) {
      // Los marcos de los nidos y el arco, con filo de oro.
      for (const x of [3, 117]) for (let j = 0; j < 5; j++) b.hline(x, 4 + j * 16, 66, P.gold);
      b.hline(ARCO.x0 - 6, ARCO.y1 + 1, 56, P.gold);
    }
    pinta?.(b);
  },
  things(room, w) {
    const t: Thing[] = [
      hung(lantern(), 52, MID, 0, { ...ceilingGlow(w, 1, 3), power: 1.25, r: 120 }),
      hung(lantern(), w - 52, MID, 0, { ...ceilingGlow(w, 1, 3), power: 1.25, r: 120 }),
      thick(at(comedero(), w / 2, MID), 6, 'madera'),
      thick(at(grano(), w - 30, FREE), 8),
      at(escala(), 14, FRONT + 8),
    ];
    if (room.level > 1)
      t.push(
        at(Prop.flowerPot('palomar'), w - 12, FRONT),
        at(Prop.flowerPot('posta'), 38, WALL - 8),
      );
    return t;
  },
  ruin: (_r, w) => [
    at(Prop.brokenChair(), w - 40, WALL - 6),
    at(escala(), 14, FRONT + 8),
    thick(at(grano(), 60, FREE), 8),
  ],
  ownLamp: true,
});

// ---------- En medio: la posta ----------

/** El tablón de renombre: cabecera con cinta, escudos con su barra y los tres primeros con copa. */
function tablon(b: PixelBuffer, x: number, y: number) {
  b.rect(x - 2, y - 2, 74, 60, P.plum);
  b.rect(x - 1, y - 1, 72, 58, P.gold);
  b.rect(x, y, 70, 56, P.rust);
  b.rect(x + 1, y + 1, 68, 54, P.skinS);
  b.rect(x + 2, y + 2, 66, 52, P.tan);
  b.rect(x + 2, y + 2, 66, 1, P.clay);
  // La cinta.
  b.rect(x + 8, y - 4, 54, 9, P.wine);
  b.hline(x + 8, y - 4, 54, P.red);
  b.hline(x + 8, y + 4, 54, P.plum);
  b.rect(x + 4, y - 1, 4, 7, P.wine);
  b.rect(x + 62, y - 1, 4, 7, P.wine);
  for (let i = 0; i < 7; i++) if (i !== 3) b.rect(x + 14 + i * 6, y - 1, 4, 2, P.sand);
  b.set(x + 34, y - 2, P.lemon);
  b.hline(x + 33, y - 1, 3, P.lemon);
  b.set(x + 34, y, P.gold);
  const barras = [40, 33, 29, 18, 11];
  barras.forEach((w, i) => {
    const fy = y + 8 + i * 9;
    escudito(b, x + 5, fy, [3, 0, 1, 2, 4][i]!);
    b.rect(x + 15, fy + 1, 42, 4, P.clay);
    b.rect(x + 15, fy + 1, w, 4, [P.gold, P.mist, P.orange, P.steel, P.steel][i]!);
    b.hline(x + 15, fy + 1, w, [P.lemon, P.white, P.tan, P.fog, P.fog][i]!);
    if (i < 3) b.ellipse(x + 62, fy + 3, 2.5, 2.5, [P.gold, P.fog, P.clay][i]!);
  });
}
/** El casillero de las cartas. */
function casillas(b: PixelBuffer, x: number, y: number, n: number, m: number, seed = 0) {
  b.rect(x - 2, y - 2, n * 9 + 3, m * 8 + 3, P.rust);
  b.hline(x - 2, y - 2, n * 9 + 3, P.tan);
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const [cx, cy] = [x + i * 9, y + j * 8];
      const k = (i * 7 + j * 5 + seed) % 6;
      b.rect(cx, cy, 8, 7, P.black);
      if (k > 3) continue;
      b.rect(cx + 1, cy + 3 - (k % 2), 6, 4 + (k % 2), P.sand);
      b.hline(cx + 1, cy + 3 - (k % 2), 6, P.white);
      b.set(cx + 4, cy + 5, [P.red, P.ocean, P.leaf, P.wine][k]!);
      b.set(cx + 3, cy + 5, [P.red, P.ocean, P.leaf, P.wine][k]!);
    }
}
/** La imprenta de la gaceta: el husillo, la plancha y un pliego recién hecho. */
const imprenta = () =>
  Prop.piece(40, 46, (p) => {
    p.rect(3, 0, 5, 46, P.rust);
    p.vline(3, 0, 46, P.clay);
    p.rect(30, 0, 5, 46, P.rust);
    p.vline(30, 0, 46, P.clay);
    p.rect(0, 2, 38, 6, P.oak);
    p.hline(0, 2, 38, P.tan);
    p.hline(0, 7, 38, P.bark);
    // El husillo y su palanca.
    p.rect(17, 8, 4, 12, P.steel);
    for (let y = 9; y < 20; y += 2) p.hline(17, y, 4, P.mist);
    p.line(21, 13, 38, 9, P.gold);
    p.line(21, 14, 38, 10, P.amber);
    p.ellipse(38, 10, 1.5, 1.5, P.wine);
    p.rect(9, 20, 20, 4, P.slate);
    p.hline(9, 20, 20, P.fog);
    // La cama, con el pliego.
    p.rect(5, 29, 30, 4, P.oak);
    p.hline(5, 29, 30, P.tan);
    p.rect(8, 26, 23, 3, P.white);
    p.hline(8, 28, 23, P.mist);
    for (let x = 10; x < 29; x += 2) p.set(x, 27, P.slate);
    p.rect(9, 36, 20, 3, P.bark);
    p.ellipse(35, 27, 2, 2.5, P.black);
  });
/** Pliegos puestos a secar en una cuerda. */
const tendedero = () =>
  Prop.piece(
    58,
    20,
    (p) => {
      for (let x = 0; x < 58; x++)
        p.set(x, 1 + Math.round(Math.sin((x / 57) * Math.PI) * 3), P.tan);
      [4, 23, 42].forEach((x, i) => {
        const y = [2, 4, 3][i]!;
        p.rect(x, y, 12, 14, P.white);
        p.rect(x, y + 13, 12, 1, P.mist);
        p.hline(x + 2, y + 2, 8, P.black);
        p.hline(x + 2, y + 3, 8, P.slate);
        p.rect(x + 2, y + 6, 4, 4, i === 1 ? P.coral : P.fog);
        for (let k = 0; k < 3; k++) p.hline(x + 7, y + 6 + k * 2, 3, P.fog);
        p.hline(x + 2, y + 11, 7, P.fog);
        p.set(x + 2, y - 1, P.rust);
        p.set(x + 9, y - 1, P.rust);
      });
    },
    'black',
  );
/** El mostrador de la posta: timbre, balanza, un paquete y la saca. */
const mostrador = () =>
  Prop.piece(72, 34, (p) => {
    p.rect(0, 13, 72, 4, P.oak);
    p.hline(0, 13, 72, P.tan);
    p.hline(0, 16, 72, P.bark);
    p.rect(2, 17, 68, 17, P.rust);
    for (let x = 4; x < 68; x += 16) {
      p.rect(x, 19, 14, 12, P.bark);
      p.rect(x + 1, 20, 12, 10, P.oak);
      p.hline(x + 1, 20, 12, P.clay);
    }
    p.rect(28, 20, 16, 10, P.wine);
    p.hline(28, 20, 16, P.gold);
    p.rect(33, 23, 6, 4, P.sand);
    p.line(33, 23, 36, 25, P.clay);
    p.line(38, 23, 36, 25, P.clay);
    // Encima: el timbre, la balanza y los paquetes.
    p.ellipse(9, 12, 4, 3, P.gold);
    p.rect(5, 12, 9, 1, P.rust);
    p.set(9, 8, P.lemon);
    p.vline(24, 4, 9, P.gold);
    p.hline(17, 4, 15, P.gold);
    p.hline(15, 9, 6, P.amber);
    p.hline(28, 8, 6, P.amber);
    p.set(17, 6, P.gold);
    p.set(31, 6, P.gold);
    p.rect(42, 5, 13, 8, P.tan);
    p.hline(42, 5, 13, P.sand);
    p.vline(48, 5, 8, P.red);
    p.hline(42, 8, 13, P.red);
    p.rect(57, 9, 9, 4, P.sand);
    p.hline(57, 9, 9, P.white);
    p.rect(61, 10, 2, 2, P.red);
    candleOn(p, 67, 13, 4);
  });

/** Con lujo (el último nivel): alfombra de la casa con cenefa de oro. */
const alfombra: NonNullable<RoomArt['floor']> = (b, room) => {
  if (room.level < 3) return;
  const [x0, y0, w, h] = [58, 6, b.w - 100, b.h - 11];
  b.rect(x0, y0, w, h, P.wine);
  b.rect(x0 + 2, y0 + 1, w - 4, h - 2, P.gold);
  b.rect(x0 + 3, y0 + 2, w - 6, h - 4, P.wine);
  for (let x = x0 + 8; x < x0 + w - 6; x += 10) {
    b.rect(x, y0 + (h >> 1) - 1, 4, 2, P.gold);
    b.set(x + 1, y0 + (h >> 1) - 2, P.red);
  }
};
/** …y guirnalda de banderines bajo la viga. */
function guirnalda(b: PixelBuffer, x0: number, x1: number, y: number) {
  const n = Math.round((x1 - x0) / 7);
  for (let i = 0; i < n; i++) {
    const x = x0 + i * 7;
    const d = Math.round(Math.sin((((i % 6) + 0.5) / 6) * Math.PI) * 4);
    b.hline(x, y + d, 7, P.tan);
    const c = [P.red, P.gold, P.sky, P.leaf][i % 4]!;
    b.hline(x + 1, y + d + 1, 5, c);
    b.hline(x + 2, y + d + 2, 3, c);
    b.set(x + 3, y + d + 3, c);
  }
}

export const salaPosta: RoomArt = {
  floor: alfombra,
  wall(b, room) {
    if (room.level < 1) {
      casillas(b, 118, 14, 7, 5, 3);
      b.rect(20, 10, 60, 44, P.bark);
      b.rect(22, 12, 56, 40, P.rust);
      b.line(22, 12, 77, 51, P.bark);
      cobweb(b, 22, 12, 12, 1);
      return;
    }
    tablon(b, 9, 14);
    // Tres copas en la repisa del rincón, y el ojo de buey.
    const r = 11;
    for (let y = -r - 3; y <= r + 3; y++)
      for (let x = -r - 3; x <= r + 3; x++) {
        const d = Math.hypot(x, y);
        if (d <= r && x && y) b.clear(97 + x, 24 + y);
        else if (d <= r) b.set(97 + x, 24 + y, P.rust);
        else if (d <= r + 3) b.set(97 + x, 24 + y, d > r + 2 ? P.plum : x + y < 0 ? P.tan : P.oak);
      }
    casillas(b, 119, 8, 7, 4);
    shelf(b, 117, 46, 66);
    [0, 1, 2, 3].forEach((k) => jar(b, 121 + k * 6, 46, k + 1, k % 2 === 0));
    b.rect(150, 41, 14, 5, P.wine);
    b.rect(152, 37, 12, 4, P.ocean);
    b.hline(150, 41, 14, P.red);
    b.rect(168, 40, 11, 6, P.tan);
    b.vline(173, 40, 6, P.red);
  },
  things: (_r, w) => [
    hung(chandelier(2), 121, MID, 0, { ...ceilingGlow(w, 1, 3), power: 1.15, r: 150 }),
    hung(tendedero(), 186, MID + 14, 2),
    thick(at(imprenta(), 206, FREE), 12, 'madera'),
    thick(at(mostrador(), 146, MID - 4, 0, candle(24, 60, 0.6)), 9, 'madera'),
    at(escala(), 14, FRONT + 8),
  ],
  ruin: (_r, w) => [
    at(Prop.brokenChair(), 70, WALL - 6),
    at(Prop.crate(), w - 40, FREE),
    at(escala(), 14, FRONT + 8),
  ],
  ownLamp: true,
};

// ---------- Abajo: la mesa de la comarca ----------

/** El mapa de la comarca, en tapiz, con los gremios amigos señalados y la guarida del jefe. */
function mapaTapiz(b: PixelBuffer, x: number, y: number) {
  const [w, h] = [80, 46];
  b.rect(x - 3, y - 4, w + 6, 3, P.gold);
  b.hline(x - 3, y - 4, w + 6, P.lemon);
  b.rect(x - 1, y - 1, w + 2, h + 2, P.wine);
  b.rect(x, y, w, h, P.tan);
  b.rect(x + 2, y + 2, w - 4, h - 4, P.sand);
  const m = (c: string, pts: [number, number][]) =>
    b.poly(
      pts.map(([a, d]) => [x + a, y + d]),
      c,
    );
  m(P.leaf, [
    [4, 26],
    [22, 20],
    [34, 30],
    [26, 41],
    [6, 42],
  ]);
  m(P.forest, [
    [8, 32],
    [16, 26],
    [24, 36],
    [10, 40],
  ]);
  for (const [a, d] of [
    [44, 16],
    [52, 13],
    [60, 17],
  ] as const) {
    m(P.steel, [
      [a - 6, d + 8],
      [a, d - 5],
      [a + 6, d + 8],
    ]);
    m(P.white, [
      [a - 2, d - 1],
      [a, d - 5],
      [a + 2, d - 1],
    ]);
  }
  b.line(x + 40, y + 24, x + 30, y + 34, P.sky);
  b.line(x + 41, y + 24, x + 31, y + 34, P.ocean);
  b.line(x + 30, y + 34, x + 38, y + 43, P.sky);
  // El camino de puntos y los escudos de cada gremio.
  for (let i = 0; i < 14; i++)
    b.set(x + 14 + i * 3, y + 24 + Math.round(Math.sin(i / 2) * 3), P.wine);
  [
    [8, 8, 0],
    [24, 7, 2],
    [48, 30, 1],
    [33, 20, 3],
    [66, 34, 4],
  ].forEach(([a, d, i]) => escudito(b, x + a!, y + d!, i!));
  // La guarida: una calavera con cuernos.
  b.ellipse(x + 69, y + 12, 5, 4.5, P.wine);
  b.rect(x + 67, y + 10, 5, 4, P.white);
  b.set(x + 68, y + 11, P.black);
  b.set(x + 70, y + 11, P.black);
  b.line(x + 65, y + 6, x + 66, y + 9, P.white);
  b.line(x + 73, y + 6, x + 72, y + 9, P.white);
  for (let i = 0; i < w; i += 3) b.vline(x + i, y + h + 1, 2, P.gold);
}
function pendon(b: PixelBuffer, x: number, y: number, i: number, alto = 34) {
  const [c, s] = ESCUDOS[i]!;
  b.rect(x - 1, y - 1, 15, 2, P.gold);
  b.rect(x, y + 1, 13, alto, c);
  b.vline(x, y + 1, alto, P.plum);
  b.vline(x + 12, y + 1, alto, P.plum);
  for (let k = 0; k < 7; k++) b.rect(x + k, y + alto + 1, 13 - 2 * k, 1, c);
  b.ellipse(x + 6, y + 13, 4, 4, s);
  b.ellipse(x + 6, y + 13, 2, 2, c);
  b.hline(x + 2, y + 23, 9, s);
}
/** Las armas romas, en su astillero. */
const astillero = () =>
  Prop.piece(34, 40, (p) => {
    p.rect(0, 12, 34, 3, P.oak);
    p.hline(0, 12, 34, P.tan);
    p.rect(0, 30, 34, 4, P.oak);
    p.hline(0, 30, 34, P.tan);
    p.rect(1, 10, 3, 30, P.rust);
    p.rect(30, 10, 3, 30, P.rust);
    [7, 13, 19, 25].forEach((x, i) => {
      p.vline(x, 2 + (i % 2) * 3, 28 - (i % 2) * 3, i % 2 ? P.clay : P.tan);
      p.vline(x + 1, 2 + (i % 2) * 3, 28 - (i % 2) * 3, P.oak);
      if (i === 0) p.ellipse(x + 0.5, 4, 3, 3, P.clay);
      if (i === 1) p.hline(x - 2, 23, 6, P.rust);
      if (i === 2) p.rect(x - 2, 0, 6, 6, P.fog);
      if (i === 3) p.hline(x - 2, 24, 6, P.rust);
    });
  });
/** La mesa: la comarca en relieve, con las figuras de los dos bandos y la dragona. */
const mesa = () =>
  Prop.piece(96, 38, (p) => {
    p.ellipse(48, 21, 48, 6, P.oak);
    p.ellipse(48, 19, 48, 6, P.clay);
    p.ellipse(48, 18.5, 45, 5, P.leaf);
    p.ellipse(30, 19, 22, 3, P.forest);
    p.hline(20, 18, 50, P.lime);
    p.line(50, 15, 60, 22, P.sky);
    p.line(51, 15, 61, 22, P.cyan);
    p.rect(12, 25, 6, 13, P.rust);
    p.vline(12, 25, 13, P.oak);
    p.rect(78, 25, 6, 13, P.rust);
    p.vline(78, 25, 13, P.oak);
    p.rect(44, 26, 8, 12, P.rust);
    p.vline(44, 26, 12, P.oak);
    for (const [x, h] of [
      [66, 10],
      [73, 14],
      [80, 9],
    ] as const) {
      p.poly(
        [
          [x - 6, 19],
          [x, 19 - h],
          [x + 6, 19],
        ],
        P.steel,
      );
      p.poly(
        [
          [x - 2, 19 - h + 4],
          [x, 19 - h],
          [x + 2, 19 - h + 4],
        ],
        P.white,
      );
    }
    // Las tabernas de los dos bandos y sus banderas.
    for (const [x, c, d] of [
      [16, P.red, P.wine],
      [40, P.sky, P.ocean],
    ] as const) {
      p.rect(x, 12, 9, 7, P.tan);
      p.poly(
        [
          [x - 2, 13],
          [x + 4, 7],
          [x + 11, 13],
        ],
        d,
      );
      p.rect(x + 3, 15, 3, 4, P.black);
      p.vline(x + 4, 1, 7, P.white);
      p.rect(x + 5, 1, 6, 4, c);
    }
    [27, 31, 35].forEach((x, i) => {
      p.vline(x, 14 + (i % 2), 4, i ? P.sky : P.red);
      p.set(x, 13 + (i % 2), P.skin);
    });
    // La dragona, sobre la montaña.
    p.rect(70, 2, 6, 4, P.red);
    p.rect(75, 0, 4, 3, P.red);
    p.set(78, 1, P.lemon);
    p.line(70, 2, 65, 0, P.wine);
    p.line(71, 3, 66, 3, P.wine);
    p.line(69, 5, 66, 8, P.red);
  });
/** El gong de los retos. */
const gong = () =>
  Prop.piece(26, 38, (p) => {
    p.rect(1, 0, 3, 38, P.rust);
    p.vline(1, 0, 38, P.clay);
    p.rect(22, 0, 3, 38, P.rust);
    p.vline(22, 0, 38, P.clay);
    p.rect(0, 0, 26, 3, P.oak);
    p.hline(0, 0, 26, P.tan);
    p.vline(8, 3, 5, P.sand);
    p.vline(17, 3, 5, P.sand);
    p.ellipse(12.5, 17, 9, 9, P.amber);
    p.ellipse(12.5, 17, 7.5, 7.5, P.gold);
    p.ellipse(12.5, 17, 3, 3, P.orange);
    p.set(8, 12, P.lemon);
    p.set(9, 11, P.white);
  });
const bancoLargo = () =>
  Prop.piece(26, 10, (p) => {
    p.rect(0, 0, 26, 3, P.oak);
    p.hline(0, 0, 26, P.tan);
    p.rect(3, 3, 3, 7, P.rust);
    p.rect(20, 3, 3, 7, P.rust);
  });

export const salaRetos: RoomArt = {
  floor: alfombra,
  wall(b, room) {
    if (room.level < 1) {
      b.rect(56, 14, 74, 34, P.bark);
      b.line(56, 14, 129, 47, P.rust);
      cobweb(b, 56, 14, 12, 1);
      return;
    }
    if (room.level > 2) guirnalda(b, 4, b.w - 6, 5);
    mapaTapiz(b, 55, 17);
    pendon(b, 17, 13, 0, 30);
    pendon(b, 35, 13, 1, 30);
    pendon(b, 142, 13, 2, 30);
    pendon(b, 160, 13, 4, 30);
  },
  things: (_r, w) => [
    hung(chandelier(2), w / 2, MID, 0, { ...ceilingGlow(w, 1, 3), color: LANTERN, r: 160 }),
    at(astillero(), 38, WALL - 2),
    at(gong(), w - 28, WALL - 4),
    thick(at(mesa(), w / 2, MID - 6, 0, candle(30, 70, 0.5)), 10, 'madera'),
    at(bancoLargo(), w / 2 - 66, MID - 8),
    at(Prop.stool(), w / 2 + 62, MID - 10),
  ],
  ruin: (_r, w) => [
    at(Prop.brokenChair(), 60, WALL - 6),
    at(Prop.crate(), w - 40, FREE),
    at(bancoLargo(), w / 2, MID),
  ],
  ownLamp: true,
};

// ---------- Fuera ----------

/** El remate del tejado: una linterna con arcos por la que asoman, su cono y la veleta. */
export function linterna(tejado: RoofId = 'teja', ruina = false, oro = false): PixelBuffer {
  const [w, h, cx] = [58, 96, 29];
  const b = Prop.piece(
    w,
    h,
    (p) => {
      // El cuerpo, de tabla, con tres arcos.
      p.rect(cx - 17, 46, 34, 50, P.oak);
      for (let x = cx - 17; x < cx + 17; x += 5) p.vline(x, 46, 50, P.rust);
      p.vline(cx - 17, 46, 50, P.tan);
      for (const x of [cx - 13, cx - 4, cx + 5]) {
        p.rect(x, 52, 8, 13, P.black);
        p.set(x, 52, P.oak);
        p.set(x + 7, 52, P.oak);
        if (!ruina) {
          p.rect(x + 1, 58, 6, 7, P.orange);
          p.rect(x + 1, 60, 6, 5, P.gold);
        }
      }
      p.rect(cx - 21, 65, 42, 3, P.clay);
      p.hline(cx - 21, 65, 42, P.tan);
      p.hline(cx - 21, 68, 42, P.plum);
      // El cono de teja.
      for (let y = 16; y < 48; y++) {
        const m = 2 + (y - 16) * 0.68;
        for (let x = Math.round(cx - m); x < cx + m; x++) {
          const u = (x - cx) / m;
          if (ruina && u > 0.1 && y > 30 && y < 40) continue;
          let c = roofAt(ruina ? 'tablilla' : tejado, x, y, 5);
          if (u > 0.4) c = P.brick;
          if (ruina) c = u > 0.3 ? P.plum : P.rust;
          p.set(x, y, y % 5 === 4 ? P.wine : c);
        }
      }
      p.hline(cx - 24, 48, 48, oro ? P.gold : P.plum);
      if (oro) {
        p.hline(cx - 21, 65, 42, P.gold);
        for (let y = 20; y < 48; y += 1)
          for (const s of [-1, 1]) p.set(Math.round(cx + s * (1 + (y - 16) * 0.68)), y, P.gold);
      }
    },
    'black',
  );
  if (!ruina) b.blit(veleta(true), cx - 10, -1);
  return b;
}

/** El carro de la posta, cargado: paquetes con lazo, un barril y la jaula. */
export const carro = () =>
  Prop.piece(74, 46, (p) => {
    // La carga.
    p.rect(8, 10, 16, 14, P.tan);
    p.hline(8, 10, 16, P.sand);
    p.vline(15, 10, 14, P.red);
    p.vline(16, 10, 14, P.wine);
    p.hline(8, 16, 16, P.red);
    p.ellipse(13, 8, 3, 2, P.red);
    p.ellipse(19, 8, 3, 2, P.red);
    p.rect(26, 14, 13, 10, P.ocean);
    p.hline(26, 14, 13, P.sky);
    p.vline(32, 14, 10, P.gold);
    p.hline(26, 18, 13, P.gold);
    p.rect(28, 5, 10, 9, P.leaf);
    p.hline(28, 5, 10, P.lime);
    p.vline(33, 5, 9, P.white);
    p.ellipse(46, 17, 5.5, 7, P.oak);
    p.hline(41, 13, 11, P.steel);
    p.hline(41, 20, 11, P.steel);
    // La jaula de las palomas.
    p.rect(53, 8, 12, 16, P.black);
    for (let x = 53; x < 66; x += 3) p.vline(x, 8, 16, P.gold);
    p.hline(53, 8, 12, P.gold);
    p.rect(57, 16, 5, 5, P.white);
    p.set(61, 17, P.orange);
    // La caja del carro y las ruedas.
    p.rect(3, 24, 66, 9, P.oak);
    p.hline(3, 24, 66, P.tan);
    p.hline(3, 28, 66, P.rust);
    p.hline(3, 32, 66, P.bark);
    p.rect(27, 25, 14, 7, P.wine);
    p.hline(27, 25, 14, P.gold);
    p.rect(31, 27, 6, 4, P.sand);
    p.line(68, 28, 73, 38, P.rust);
    for (const x of [16, 55]) {
      p.ellipse(x, 36, 9, 9, P.rust);
      p.ellipse(x, 36, 7, 7, P.bark);
      p.line(x - 6, 36, x + 6, 36, P.clay);
      p.line(x, 30, x, 42, P.clay);
      p.line(x - 4, 32, x + 4, 40, P.oak);
      p.line(x + 4, 32, x - 4, 40, P.oak);
      p.ellipse(x, 36, 2, 2, P.gold);
    }
  });
/** El buzón de la posta, con su paloma y la banderita levantada. */
export const buzon = () =>
  Prop.piece(20, 40, (p) => {
    p.rect(8, 18, 4, 22, P.rust);
    p.vline(8, 18, 22, P.clay);
    p.rect(2, 6, 16, 13, P.wine);
    p.ellipse(9.5, 7, 8, 5, P.red);
    p.rect(2, 8, 16, 1, P.gold);
    p.rect(5, 11, 10, 2, P.black);
    p.rect(6, 13, 6, 3, P.sand);
    p.vline(18, 1, 10, P.gold);
    p.rect(14, 1, 5, 4, P.lemon);
  });
/** La muestra de hierro de la posta: la paloma con su carta. */
export const muestra = () =>
  Prop.piece(30, 30, (p) => {
    p.rect(0, 1, 30, 2, P.slate);
    p.hline(0, 1, 30, P.fog);
    p.line(2, 3, 9, 9, P.slate);
    p.vline(8, 3, 4, P.steel);
    p.vline(24, 3, 4, P.steel);
    p.ellipse(16, 17, 12, 10, P.wine);
    p.ellipse(16, 17, 11, 9, P.red);
    p.ellipse(16, 17, 9.5, 7.5, P.wine);
    p.ellipse(15, 18, 5, 3, P.white);
    p.rect(18, 13, 4, 4, P.white);
    p.set(22, 14, P.orange);
    p.set(20, 14, P.black);
    p.line(13, 17, 9, 11, P.white);
    p.line(14, 17, 11, 11, P.mist);
    p.line(10, 18, 7, 20, P.mist);
    p.rect(14, 21, 5, 3, P.sand);
    p.set(16, 22, P.red);
  });
