/**
 * El Palomar por dentro: una estancia para cada familia de cosas del online. De arriba abajo, los nidos
 * (los amigos), la posta (el tablón y la gaceta) y la mesa (los retos y lo que se hace juntos). La torre
 * que las envuelve está en `forma.ts`.
 */
import { P } from '../../../art/palette';
import { PixelBuffer } from '../../../art/pixel';
import { cobweb } from '../../paint';
import * as Prop from '../../props';
import { CREST_COLORS, type CrestColor } from '../../../data/custom';
import { memo } from '../memo';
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
} from '../salas/kit';
import { candleOn, jar, sack, shelf } from '../salas/piezas';

export interface Hueco {
  x: number;
  y: number;
}
/** El fondo de un nido con su paloma despierta: el candil encendido, de arriba abajo. */
export const CANDIL = [P.orange, P.gold, P.gold, P.lemon, P.gold, P.gold, P.orange, P.rust];

/** Las tres estancias, de arriba abajo. */
export type Estancia = 'nidos' | 'posta' | 'mesa';

/** El interior de cada planta: la de los nidos, volada y más alta (pared de 152 × 86) y las de abajo
 * (138 × 72). */
export const ARRIBA = { w: 190, h: 108 };
export const ABAJO = { w: 172, h: 90 };

/** El escudo de una taberna: su color y su símbolo (`data/custom.ts`). */
export type Escudo = readonly [color: string, simbolo: string];
const campoDe = (color: string) => CREST_COLORS[color as CrestColor] ?? CREST_COLORS.vino;

/** Los símbolos en pequeño (5 × 4): arena, blanco, oro o limón. */
const SIMBOLOS: Record<string, readonly string[]> = {
  jarra: ['ssss.', 'sss.s', 'sss.s', 'ssss.'],
  espada: ['..w..', '..w..', '.ooo.', '..s..'],
  llave: ['.sss.', '.s.s.', '..s..', '..ss.'],
  estrella: ['..l..', 'lllll', '.lll.', '.l.l.'],
  dragon: ['s..ss', '.ssss', '.sss.', 's..s.'],
  luna: ['.sss.', 'ss...', 'ss...', '.sss.'],
};
const TINTA: Record<string, string> = { s: P.sand, w: P.white, o: P.gold, l: P.lemon };

/** Los de los gremios de la comarca, pintados en el tablón y en el mapa (adorno). */
const GREMIOS: readonly Escudo[] = [
  ['oro', 'llave'],
  ['vino', 'espada'],
  ['mar', 'luna'],
  ['bosque', 'estrella'],
  ['noche', 'dragon'],
];

/** Escudo pequeño (7 × 6). */
export function escudito(b: PixelBuffer, x: number, y: number, [color, simbolo]: Escudo) {
  const c = campoDe(color).field;
  b.rect(x, y, 7, 4, c);
  b.hline(x + 1, y + 4, 5, c);
  b.hline(x + 2, y + 5, 3, c);
  b.hline(x, y, 7, P.gold);
  (SIMBOLOS[simbolo] ?? SIMBOLOS.jarra!).forEach((fila, j) =>
    [...fila].forEach((k, i) => TINTA[k] && b.set(x + 1 + i, y + 1 + j, TINTA[k])),
  );
}
/** El escudo entero (14 × 14), donde cabe. */
export const escudoGrande = ([color, simbolo]: Escudo): PixelBuffer =>
  memo(`palomar:escudo:${color}:${simbolo}`, () => {
    const c = campoDe(color);
    return Prop.shield(c.field, c.dark, simbolo);
  });

// ---------- Arriba: los nidos ----------

const PASO = { x: 13, y: 16 };
/** Los 40 nidos: dos paredes de 4 × 5 a los lados del gran arco, los primeros junto a él. */
export function nidos(): Hueco[] {
  const out: (Hueco & { d: number })[] = [];
  for (const lado of [0, 1])
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 4; i++) {
        const x = lado ? 100 + i * PASO.x : 41 - i * PASO.x;
        out.push({ x, y: 5 + j * PASO.y, d: i * 1.2 + Math.abs(j - 2.2) + lado * 0.1 });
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

/** Cuántos nidos hay puestos según los amigos: se amplían solos. */
export const TRAMOS = [8, 16, 40] as const;
export const tramo = (amigos: number) => TRAMOS.find((n) => amigos <= n) ?? 40;
/** Con 8 y con 16, nidos grandes: dos columnas a cada lado del arco. `cx`, `cy`: su centro. */
export function nidosDe(n: number): (Hueco & { cx: number; cy: number })[] {
  if (n > 16) return nidos().map((h) => ({ ...h, cx: 5, cy: 6 }));
  const filas = n / 4;
  const alto = 80 / filas;
  const out: (Hueco & { cx: number; cy: number; d: number })[] = [];
  for (const lado of [0, 1])
    for (let j = 0; j < filas; j++)
      for (let i = 0; i < 2; i++)
        out.push({
          x: lado ? 99 + i * 27 : 27 - i * 27,
          y: 5 + j * alto,
          cx: n > 8 ? 9 : 13,
          cy: 9,
          d: i * 1.2 + Math.abs(j - (filas - 1) / 2) + lado * 0.1,
        });
  return out.sort((a, c) => a.d - c.d);
}
/** Dónde va la paloma y dónde el escudo dentro de un nido grande. */
export const DENTRO = { 8: { ave: [8, 7], escudo: [6, 23] }, 16: { ave: [4, 3], escudo: [18, 6] } };
/** Los dos muebles de nidos grandes, vacíos, del tamaño de la pared (152 × 86). */
export function mueble(n: 8 | 16, oro: boolean): PixelBuffer {
  const b = new PixelBuffer(152, 86);
  for (const x of [0, 98]) b.rect(x, 4, 54, 81, P.clay);
  for (const { x, y } of nidosDe(n)) {
    const h = 80 / (n / 4);
    b.rect(x, y - 1, 27, h, P.clay);
    b.hline(x, y - 1, 27, oro ? P.gold : P.tan);
    b.vline(x + 26, y - 1, h, P.oak);
    const [w, a] = n > 8 ? [16, 14] : [21, 18];
    const x0 = x + (n > 8 ? 1 : 3);
    // El hueco, en arco, con su paja.
    b.rect(x0, y + 1, w, a, P.black);
    for (const [dx, dy] of [
      [0, 0],
      [1, 0],
      [0, 1],
    ] as const) {
      b.set(x0 + dx, y + 1 + dy, P.oak);
      b.set(x0 + w - 1 - dx, y + 1 + dy, P.oak);
    }
    b.hline(x0 + 2, y + 1, w - 4, P.plum);
    b.hline(x0 + 1, y + a, w - 2, P.clay);
    for (let i = 0; i < w - 2; i += 2) b.set(x0 + 1 + i, y + a - ((i / 2) % 2), P.amber);
    b.hline(x, y + a + 1, 26, P.sand);
    b.hline(x, y + a + 2, 26, P.rust);
    // Donde cuelga el escudo.
    if (n > 8) {
      b.rect(x + 17, y + 2, 9, 12, P.rust);
      b.set(x + 21, y + 3, P.gold);
    } else {
      b.rect(x + 3, y + 22, 21, 16, P.rust);
      b.hline(x + 3, y + 22, 21, P.bark);
    }
  }
  return b;
}

/** El gran arco por el que salen y entran: se ve el cielo. */
export const ARCO = { cx: 76, x0: 58, x1: 94, y0: 12, y1: 68 };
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
    for (const x of [0, 98]) {
      b.rect(x, 2, 54, 2, P.clay);
      b.hline(x, 2, 54, P.tan);
    }
    arco(b);
    if (ruina) {
      cobweb(b, 60, 16, 9, 1);
      cobweb(b, 92, 18, 8, -1);
    } else {
      // Un banderín sobre el arco.
      b.rect(70, 1, 13, 9, P.wine);
      b.hline(70, 1, 13, P.gold);
      b.hline(72, 10, 9, P.wine);
      b.hline(74, 11, 5, P.wine);
      b.hline(73, 5, 6, P.sand);
      b.set(79, 4, P.sand);
      b.line(74, 4, 76, 2, P.white);
    }
    if (room.level > 2) {
      // Los marcos de los nidos y el arco, con filo de oro.
      for (const x of [1, 99]) for (let j = 0; j < 5; j++) b.hline(x, 4 + j * 16, 52, P.gold);
      b.hline(ARCO.x0 - 6, ARCO.y1 + 1, 49, P.gold);
    }
    pinta?.(b);
  },
  things(room, w) {
    const t: Thing[] = [
      hung(lantern(), 46, MID, 0, { ...ceilingGlow(w, 1, 3), power: 1.25, r: 120 }),
      hung(lantern(), w - 46, MID, 0, { ...ceilingGlow(w, 1, 3), power: 1.25, r: 120 }),
      thick(at(comedero(), w / 2, MID), 6, 'madera'),
      thick(at(grano(), w - 28, FREE), 8),
      ...(room.level > 1 ? [at(escala(94), 9, FRONT + 8)] : []),
    ];
    if (room.level > 1) t.push(at(Prop.flowerPot('palomar'), w - 9, FRONT));
    return t;
  },
  ruin: (_r, w) => [at(Prop.brokenChair(), w - 40, WALL - 6), thick(at(grano(), 60, FREE), 8)],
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
    escudito(b, x + 5, fy, GREMIOS[i]!);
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
  const [x0, y0, w, h] = [36, 6, b.w - 72, b.h - 11];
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
      casillas(b, 96, 14, 4, 5, 3);
      b.rect(20, 10, 60, 44, P.bark);
      b.rect(22, 12, 56, 40, P.rust);
      b.line(22, 12, 77, 51, P.bark);
      cobweb(b, 22, 12, 12, 1);
      return;
    }
    tablon(b, 7, 14);
    // Tres copas en la repisa del rincón, y el ojo de buey.
    const r = 9;
    for (let y = -r - 3; y <= r + 3; y++)
      for (let x = -r - 3; x <= r + 3; x++) {
        const d = Math.hypot(x, y);
        if (d <= r && x && y) b.clear(92 + x, 24 + y);
        else if (d <= r) b.set(92 + x, 24 + y, P.rust);
        else if (d <= r + 3) b.set(92 + x, 24 + y, d > r + 2 ? P.plum : x + y < 0 ? P.tan : P.oak);
      }
    casillas(b, 107, 8, 3, 4);
    shelf(b, 105, 46, 30);
    [0, 1].forEach((k) => jar(b, 108 + k * 6, 46, k + 1, k % 2 === 0));
    b.rect(121, 41, 12, 5, P.wine);
    b.rect(122, 37, 10, 4, P.ocean);
    b.hline(121, 41, 12, P.red);
  },
  things: (_r, w) => [
    hung(chandelier(2), 96, MID, 0, { ...ceilingGlow(w, 1, 3), power: 1.15, r: 150 }),
    hung(tendedero(), 136, MID + 14, 2),
    thick(at(imprenta(), 146, FREE), 12, 'madera'),
    thick(at(mostrador(), 92, MID - 4, 0, candle(24, 60, 0.6)), 9, 'madera'),
    at(escala(), 9, FRONT + 8),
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
  ].forEach(([a, d, i]) => escudito(b, x + a!, y + d!, GREMIOS[i!]!));
  // La guarida: una calavera con cuernos.
  b.ellipse(x + 69, y + 12, 5, 4.5, P.wine);
  b.rect(x + 67, y + 10, 5, 4, P.white);
  b.set(x + 68, y + 11, P.black);
  b.set(x + 70, y + 11, P.black);
  b.line(x + 65, y + 6, x + 66, y + 9, P.white);
  b.line(x + 73, y + 6, x + 72, y + 9, P.white);
  for (let i = 0; i < w; i += 3) b.vline(x + i, y + h + 1, 2, P.gold);
}
function pendon(b: PixelBuffer, x: number, y: number, c: string, s: string, alto = 34) {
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

export const salaMesa: RoomArt = {
  floor: alfombra,
  wall(b, room) {
    if (room.level < 1) {
      b.rect(56, 14, 74, 34, P.bark);
      b.line(56, 14, 129, 47, P.rust);
      cobweb(b, 56, 14, 12, 1);
      return;
    }
    if (room.level > 2) guirnalda(b, 4, b.w - 6, 5);
    mapaTapiz(b, 29, 17);
    pendon(b, 8, 13, P.red, P.sand, 30);
    pendon(b, 117, 13, P.sky, P.white, 30);
  },
  things: (_r, w) => [
    hung(chandelier(2), w / 2, MID, 0, { ...ceilingGlow(w, 1, 3), color: LANTERN, r: 160 }),
    at(astillero(), 28, WALL - 2),
    at(gong(), w - 24, WALL - 4),
    thick(at(mesa(), w / 2, MID - 6, 0, candle(30, 70, 0.5)), 10, 'madera'),
    at(escala(), w - 8, FRONT + 8),
  ],
  ruin: (_r, w) => [
    at(Prop.brokenChair(), 60, WALL - 6),
    at(Prop.crate(), w - 40, FREE),
    at(bancoLargo(), w / 2, MID),
  ],
  ownLamp: true,
};

// ---------- La trampilla ----------

/** Dónde se abre, en el piso de más abajo: respecto al eje, y de delante a atrás. */
export const TRAMPILLA = { x: -50, w: 36, z0: 10, z1: 34 };
/** El hueco (visto desde arriba; la primera fila, la del fondo), la tapa abierta y la escala. */
export function trampilla(ruina: boolean) {
  const { w, z0, z1 } = TRAMPILLA;
  const h = z1 - z0;
  const hueco = new PixelBuffer(w, h);
  hueco.rect(0, 0, w, h, P.clay);
  hueco.hline(0, h - 1, w, P.sand);
  hueco.hline(0, 0, w, P.rust);
  hueco.rect(3, 2, w - 6, h - 5, P.black);
  if (!ruina) {
    // De abajo sube la luz de la escalera.
    hueco.rect(4, h - 9, w - 8, 5, P.plum);
    hueco.rect(9, h - 7, w - 18, 3, P.brick);
  }
  for (const x of [13, w - 15]) hueco.vline(x, 2, h - 5, P.clay);
  for (let y = 5; y < h - 3; y += 5) hueco.hline(13, y, w - 27, P.oak);
  const tapa = new PixelBuffer(w - 4, 23);
  tapa.rect(0, 0, tapa.w, 23, ruina ? P.rust : P.clay);
  for (let x = 0; x < tapa.w; x += 9) {
    tapa.vline(x, 0, 23, P.rust);
    tapa.vline(x + 1, 0, 23, ruina ? P.oak : P.tan);
  }
  tapa.hline(0, 0, tapa.w, P.sand);
  tapa.vline(tapa.w - 1, 0, 23, P.plum);
  for (const y of [5, 16]) {
    tapa.rect(0, y, tapa.w, 3, P.slate);
    tapa.hline(0, y, tapa.w, P.steel);
    for (let x = 3; x < tapa.w; x += 9) tapa.set(x, y + 1, P.mist);
  }
  // La argolla.
  const c = tapa.w >> 1;
  tapa.rect(c - 2, 9, 5, 5, P.fog);
  tapa.rect(c - 1, 10, 3, 3, P.bark);
  if (ruina) for (let y = 0; y < 14; y++) for (let x = 0; x < 13 - y; x++) tapa.clear(x, y);
  // Los dos largueros, que asoman para agarrarse.
  const escala = new PixelBuffer(14, 17);
  for (const x of [0, 11]) {
    escala.rect(x, 0, 3, 17, P.clay);
    escala.vline(x, 0, 17, P.tan);
    escala.vline(x + 2, 1, 16, P.rust);
  }
  for (const y of [5, 12]) {
    escala.hline(3, y, 8, P.tan);
    escala.hline(3, y + 1, 8, P.rust);
  }
  return { hueco, tapa, escala };
}

// ---------- Fuera ----------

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

// ---------- Las paredes de los lados, curvas ----------

/**
 * Lo pintado en la pared curva de cada estancia, de la esquina del fondo hacia fuera (`w` a lo largo;
 * `h`, lo mismo que la pared del fondo: sus filas casan con ella).
 */
export function paredCurva(type: Estancia, nivel: number, w: number, h: number): PixelBuffer {
  const b = new PixelBuffer(w, h);
  const ruina = nivel < 1;
  const oro = nivel > 2;
  for (let x = 0; x < w; x++) {
    const k = x % 6;
    b.vline(x, 0, h, k === 5 ? P.plum : k ? (ruina ? P.bark : P.rust) : ruina ? P.rust : P.oak);
  }
  // Los largueros, que marcan la curva.
  for (const y of [0, h - 9]) {
    b.rect(0, y, w, 3, P.oak);
    b.hline(0, y, w, oro ? P.gold : P.clay);
    b.hline(0, y + 3, w, P.plum);
  }
  if (type === 'nidos') {
    // Sin nidos: los de los amigos van todos en la pared del fondo. Aquí, lo de cuidarlos.
    b.rect(2, 13, w - 4, 3, P.oak);
    b.hline(2, 13, w - 4, P.tan);
    for (let x = 9, i = 0; x < w - 9; x += 15, i++) {
      b.set(x, 16, P.steel);
      if (ruina && i % 2) continue;
      if (i % 3 === 0) {
        // Un manojo de espigas, cabeza abajo.
        b.rect(x - 2, 17, 5, 5, P.amber);
        b.hline(x - 2, 19, 5, P.wine);
        for (let k = -3; k <= 3; k++) {
          b.vline(x + k, 22, 7 - Math.abs(k), k % 2 ? P.gold : P.amber);
          b.set(x + k, 29 - Math.abs(k), P.lemon);
        }
      } else if (i % 3 === 1) {
        // Un rollo de cuerda.
        b.ellipse(x, 23, 5, 6, P.tan);
        b.ellipse(x, 23, 3, 4, P.clay);
        b.ellipse(x, 23, 2, 3, P.bark);
      } else {
        // Una cesta de viaje, con su tapa.
        b.vline(x - 3, 17, 5, P.tan);
        b.vline(x + 3, 17, 5, P.tan);
        b.rect(x - 5, 21, 11, 9, P.clay);
        for (let y = 23; y < 30; y += 2) b.hline(x - 5, y, 11, P.oak);
        b.hline(x - 5, 21, 11, P.sand);
      }
    }
    shelf(b, 2, 48, w - 4);
    for (let x = 6, i = 0; x < w - 8; x += 9, i++)
      if (!ruina || i % 3 === 0) jar(b, x, 48, i % 4, i % 2 === 0);
    // Los sacos de grano, contra el zócalo.
    for (let x = 3, i = 0; x < w - 12 && !ruina; x += 17, i++) {
      b.ellipse(x + 7, 69, 7, 8, P.clay);
      b.rect(x, 69, 15, 9, P.clay);
      b.ellipse(x + 6, 68, 5, 6, P.tan);
      b.rect(x + 4, 58, 6, 4, P.sand);
      b.hline(x + 4, 62, 6, i % 2 ? P.wine : P.ocean);
      b.rect(x, 77, 15, 1, P.bark);
    }
    if (oro) b.hline(2, 13, w - 4, P.gold);
  } else if (type === 'posta') {
    casillas(b, 4, 10, Math.floor((w - 8) / 9), 4, 2);
    shelf(b, 2, 50, w - 4);
    for (let x = 6, i = 0; x < w - 10; x += 11, i++) {
      b.rect(x, 45, 8, 5, [P.wine, P.ocean, P.forest][i % 3]!);
      b.hline(x, 45, 8, [P.red, P.sky, P.leaf][i % 3]!);
    }
  } else {
    // Pendones y, debajo, las armas romas en su astillero.
    for (let x = 6, i = 0; x < w - 12; x += 17, i++) {
      const [c, l] = [
        [P.wine, P.red],
        [P.ocean, P.sky],
        [P.forest, P.leaf],
      ][i % 3]! as [string, string];
      b.rect(x, 8, 12, 22, c);
      b.hline(x - 1, 7, 14, P.gold);
      b.vline(x + 1, 8, 22, l);
      for (let k = 0; k < 5; k++) b.hline(x + k, 30 + k, 12 - 2 * k, c);
      b.rect(x + 4, 15, 4, 5, P.sand);
    }
    b.rect(2, 44, w - 4, 3, P.oak);
    b.hline(2, 44, w - 4, P.tan);
    for (let x = 7; x < w - 6; x += 9) {
      b.vline(x, 38, 24, P.clay);
      b.vline(x + 1, 38, 24, P.oak);
    }
  }
  return b;
}
