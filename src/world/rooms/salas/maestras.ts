/**
 * Obras maestras: el acabado del último nivel de cada sala (el 5 en estas siete; el 4 en las
 * demás, que están en `maestras-cuatro.ts`). Hasta entonces, el material lo pone la planta (yeso, madera, piedra o cueva: ver `acabados.ts`); aquí ya no: cada
 * sala tiene su propia arquitectura, esté en la planta que esté, para que se la reconozca de
 * lejos. La cocina, una galería de arcos con azulejo pintado; el dormitorio, un cielo de
 * estrellas; la bodega, una nave de arcos apuntados llena de barricas; la cámara del tesoro, de
 * lapislázuli y oro; la sala de armas, la de los campeones, con su friso de guerreros; la galería
 * de tiro, un bosque pintado entre troncos labrados; y la biblioteca, un muro de libros bajo un
 * cielo de constelaciones.
 *
 * El color del pintor va en lo que más se ve de cada una (`tone`): el azulejo, el cielo, las
 * telas, el lapislázuli… Por eso estas salas no llevan además la cenefa pintada (ver `bandRamp`).
 */
import { P } from '../../../art/palette';
import { PixelBuffer, bayer, rampAt } from '../../../art/pixel';
import type { Room } from '../../../core/model';
import type { RoomType } from '../../../data/rooms';
import { beam, planksV, plaster, stoneWall } from '../../paint';
import { ROOM_H, PITCH } from '../layout';
import { frame, goldCornice, goldPanels } from './acabados';
import { cellsOf } from './kit';
import { LAST } from './maestras-cuatro';
import {
  DARK,
  PALE,
  SANDY,
  GILT,
  speck,
  side,
  baysOf,
  arcade,
  column,
  edgesOf,
  stamp,
  talavera,
  whiteTile,
  lemons,
  sign,
  star,
  nightSky,
  moon,
  swags,
  painted,
  dado,
  caskHead,
  vine,
  lapis,
  gem,
  RUBY,
  EMERALD,
  FRIEZE,
  trunk,
  canopy,
  stag,
  books,
  masterLevel,
  tone,
  type Finish,
} from './maestras-kit';

/** Si la sala lleva ya su acabado de obra maestra. */
export const masterwork = (room: Room): Finish | undefined =>
  room.level >= masterLevel(room.type) ? (FINISH[room.type] ?? LAST[room.type]) : undefined;

export function masterSide(b: PixelBuffer, room: Room, seed: string) {
  const f = masterwork(room);
  for (let k = 0; f && k * PITCH < b.h; k++) {
    const yb = b.h - k * PITCH;
    f.side(b, yb - ROOM_H, yb, room, `${seed}${k}`);
  }
}

// ---------- La cocina: azulejo pintado y arcos encalados ----------

const cocina: Finish = {
  wall(b, room, wain, seed) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    const bays = baysOf(room, bw);
    plaster(b, 0, 0, bw, rail, seed, [P.skinS, P.skin, P.sand, P.white, P.white]);
    // Los arcos encalados, con las dovelas de azulejo: blanca y de color.
    arcade(b, bays, {
      top: 3,
      spring: 20,
      rise: 13,
      ring: 3,
      fill: (x, y) => (y < 5 ? P.mist : (x * 7 + y * 13) % 41 === 0 ? P.mist : P.white),
      stone: (k) => (k % 2 ? c[1] : P.white),
      edge: P.skinS,
    });
    whiteTile(b, 39, rail, bw, c);
    // La cenefa pintada, entre dos filetes amarillos.
    talavera(b, 39, 47, bw, c);
    for (const y of [38, 47]) {
      b.hline(0, y, bw, P.gold);
      b.hline(0, y + 1, bw, c[0]);
    }
    talavera(b, rail, b.h, bw, c);
    b.hline(0, rail - 1, bw, P.gold);
    b.hline(0, rail, bw, c[0]);
    for (const x of edgesOf(bays)) column(b, x, 18, rail - 1, PALE, [c[0], c[1], c[2], P.white]);
    for (const s of bays) if (!s.win && s.x1 - s.x0 > 20) lemons(b, s.x0 + 5, s.x1 - 4, 9, 4);
  },
  side(b, yt, yb, room, seed) {
    const c = tone(room);
    plaster(b, 0, yt, b.w, ROOM_H, seed, [P.skinS, P.skin, P.sand, P.white, P.white]);
    const y = yt + side(38);
    b.rect(0, y, b.w, yb - y, P.white);
    for (let x = 0; x < b.w; x += 10) b.vline(x, y, yb - y, P.mist);
    for (let j = y; j < yb; j += 8) b.hline(0, j, b.w, P.mist);
    for (const [y0, k] of [
      [y, 12],
      [yb - 18, 18],
    ] as const) {
      b.rect(0, y0, b.w, k, c[1]);
      b.hline(0, y0, b.w, P.gold);
      b.hline(0, y0 + 1, b.w, c[0]);
      for (let x = 4; x < b.w; x += 10) {
        b.rect(x, y0 + k / 2 - 1, 4, 3, P.white);
        b.set(x + 1, y0 + k / 2, P.gold);
      }
      b.hline(0, y0 + k - 1, b.w, c[0]);
    }
  },
  floor(b, room) {
    // Octógonos de barro claro con su taco de color en cada cruce.
    const c = tone(room);
    for (let y = 0; y < b.h; y++)
      for (let x = 0; x < b.w; x++) {
        const tx = x % 12;
        const ty = y % 6;
        const d = Math.min(tx, 12 - tx) + 2 * Math.min(ty, 6 - ty);
        const lit = (Math.floor(x / 12) + Math.floor(y / 6)) % 2 === 0;
        b.set(
          x,
          y,
          d < 3
            ? d < 1
              ? c[2]
              : c[1]
            : d === 3 || tx === 0 || ty === 0
              ? P.rust
              : lit
                ? P.sand
                : P.tan,
        );
      }
    frame(b, b.w, b.h, c[0], P.gold);
  },
};

// ---------- El dormitorio: el cielo de estrellas ----------

const dormitorio: Finish = {
  wall(b, room, wain) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    const bays = baysOf(room, bw);
    nightSky(b, 3, rail - 3, [P.black, P.navy, c[0], c[1]]);
    // Montes a lo lejos, sobre el listón: dos sierras, la de atrás más clara.
    for (let x = 0; x < bw; x++) {
      const far = Math.round(7 + Math.sin(x * 0.11) * 3 + Math.sin(x * 0.29 + 1) * 2);
      const near = Math.round(4 + Math.sin(x * 0.17 + 2) * 2 + Math.sin(x * 0.41) * 1.4);
      b.vline(x, rail - 3 - far, far, P.slate);
      b.vline(x, rail - 3 - near, near, P.navy);
    }
    let k = 0;
    for (const s of bays) {
      if (s.win || s.x1 - s.x0 < 26) continue;
      const mid = Math.round((s.x0 + s.x1) / 2);
      if (k % 2 === 0 && s.x1 - s.x0 > 40) moon(b, s.x0 + 9, 20, 5);
      sign(b, mid - (s.x1 - s.x0 > 40 ? 5 : 12), 14, k++);
    }
    // Paneles pintados del color, con su filete de oro.
    painted(b, rail - 3, bw, wain + 3, c);
    for (const x of edgesOf(bays))
      column(b, x, 6, rail - 2, [P.steel, P.mist, P.white, P.white], GILT);
    goldCornice(b, 2, bw);
    swags(b, 6, [0, ...edgesOf(bays), bw], c, 6);
  },
  side(b, yt, yb, room) {
    const c = tone(room);
    const y = yb - 21;
    for (let j = yt; j < y; j++)
      for (let x = 0; x < b.w; x++)
        b.set(x, j, rampAt([P.black, P.navy, c[0], c[1]], ((j - yt) / (y - yt)) * 0.95, x, j, 0.8));
    for (let k = 0; k < 14; k++)
      star(b, (k * 23 + 7) % b.w, yt + 16 + ((k * 17) % 44), k % 4 === 0);
    b.rect(0, yt + 6, b.w, 7, c[1]);
    b.hline(0, yt + 6, b.w, c[2]);
    b.hline(0, yt + 13, b.w, P.gold);
    goldCornice(b, yt + 2, b.w);
    dado(b, y, yb, c);
  },
  floor(b) {
    // Tarima oscura con estrellas de taracea.
    planksV(b, 0, 0, b.w, b.h, 'estrellas', [P.black, P.plum, P.bark, P.umber], 6);
    for (let y = 5; y < b.h - 3; y += 6)
      for (let x = 10 + ((y - 5) % 12 ? 12 : 0); x < b.w - 6; x += 24) {
        b.hline(x - 2, y, 5, P.amber);
        b.vline(x, y - 1, 3, P.amber);
        b.set(x, y, P.lemon);
      }
    frame(b, b.w, b.h, P.black, P.gold);
  },
};

// ---------- La bodega: la nave del vino ----------

const bodega: Finish = {
  wall(b, room, wain, seed) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    const bays = baysOf(room, bw);
    // El fondo de cada arco: penumbra y barricas apiladas hasta donde se pierden.
    b.rect(0, 0, bw, b.h, P.black);
    for (const s of bays) {
      const r = 6;
      for (let j = 0, y = rail + 3; y > 14; j++, y -= 10)
        for (let x = s.x0 + 6 + (j % 2) * 6; x < s.x1 + 4; x += 12)
          caskHead(b, x, y, r, y > 40 ? P.amber : P.rust);
    }
    // Cuanto más arriba, más oscuro.
    for (let y = 8; y < 36; y++)
      for (let x = 0; x < bw; x++) if (bayer(x, y) < (36 - y) / 30) b.set(x, y, P.black);
    stoneWall(b, 0, rail, bw, wain, `${seed}z`, {
      ramp: [P.plum, P.umber, P.cocoa, P.clay, P.tan],
      bw: 14,
      bh: 7,
    });
    b.hline(0, rail, bw, P.tan);
    b.hline(0, rail + 1, bw, P.umber);
    arcade(b, bays, {
      top: 3,
      spring: 32,
      rise: 24,
      ring: 3,
      pointed: true,
      fill: (x, y) =>
        y % 4 === 0 || (x + (Math.floor(y / 4) % 2) * 4) % 8 === 0
          ? P.plum
          : speck(x >> 2, y >> 2) < 0.3
            ? P.rust
            : P.umber,
      stone: (k) => (k % 3 ? P.sand : P.tan),
      edge: P.rust,
    });
    // Haces de tres columnillas, con el capitel de hojas doradas.
    for (const x of edgesOf(bays)) {
      column(b, x, 30, b.h - 1, SANDY, GILT);
      b.vline(x, 34, b.h - 40, P.umber);
    }
    // En la clave de cada arco ancho, el escudete del color de la sala; por las enjutas, la vid.
    for (const s of bays) {
      if (s.x1 - s.x0 < 20) continue;
      const cx = Math.round((s.x0 + s.x1) / 2) - 1;
      b.rect(cx - 2, 4, 5, 5, c[2]);
      b.vline(cx + 2, 4, 5, c[1]);
      b.hline(cx - 1, 9, 3, c[1]);
      b.set(cx, 10, c[0]);
      b.set(cx, 6, P.gold);
    }
    for (const x of [...edgesOf(bays)])
      vine(b, Math.max(0, x - 9), Math.min(bw, x + 10), (q) =>
        Math.round(20 - Math.abs(q - x) * 1.1),
      );
    beam(b, 0, 0, bw, 3, DARK);
  },
  side(b, yt, yb, _room, seed) {
    stoneWall(b, 0, yt, b.w, ROOM_H, seed, {
      ramp: [P.ebony, P.plum, P.umber, P.rust, P.cocoa],
      bw: 10,
      bh: 5,
    });
    // Medias columnas de los nervios y la imposta.
    for (const x of [8, 34]) {
      b.rect(x, yt, 6, ROOM_H, P.tan);
      b.vline(x + 1, yt, ROOM_H, P.sand);
      b.vline(x + 5, yt, ROOM_H, P.cocoa);
      b.rect(x - 1, yt + side(30), 8, 4, P.gold);
      b.hline(x - 1, yt + side(30) + 3, 8, P.rust);
    }
    b.hline(0, yb - 18, b.w, P.tan);
    b.hline(0, yb - 17, b.w, P.umber);
  },
  floor(b) {
    // Losas de arenisca con una vid de taracea a lo largo.
    stoneWall(b, 0, 0, b.w, b.h, 'nave', {
      ramp: [P.plum, P.umber, P.cocoa, P.clay, P.clay],
      bw: 14,
      bh: 5,
    });
    const y = (x: number) => Math.round(b.h / 2 + Math.sin(x * 0.22) * 2);
    for (let x = 6; x < b.w - 6; x++) {
      b.set(x, y(x), P.plum);
      if (x % 14 === 4) {
        b.hline(x, y(x) - 2, 3, P.forest);
        b.hline(x + 1, y(x) - 3, 2, P.leaf);
      }
      if (x % 14 === 10) {
        b.hline(x - 1, y(x) + 1, 4, P.wine);
        b.hline(x, y(x) + 2, 2, P.grape);
      }
    }
    frame(b, b.w, b.h, P.plum, P.tan);
  },
};

// ---------- La cámara del tesoro: lapislázuli y oro ----------

const tesoro: Finish = {
  wall(b, room, wain) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    const bays = baysOf(room, bw);
    lapis(b, 0, 0, bw, rail, c);
    // Cada tramo, una losa enmarcada en oro con gemas en las esquinas de arriba.
    b.level = 2;
    for (const s of bays) {
      const w = s.x1 - s.x0;
      if (w < 16) continue;
      const [x0, x1] = [s.x0 + 5, s.x1 - 5];
      for (const y of [12, rail - 6]) {
        b.hline(x0, y, x1 - x0, P.gold);
        b.hline(x0, y + 1, x1 - x0, P.rust);
      }
      b.vline(x0, 12, rail - 17, P.gold);
      b.vline(x1 - 1, 12, rail - 17, P.amber);
      for (const x of [x0 + 2, x1 - 5]) {
        b.set(x + 1, 15, P.gold);
        b.hline(x, 16, 3, P.gold);
        b.set(x + 1, 17, P.gold);
      }
    }
    b.level = 0;
    // El zócalo, de mármol negro con vetas y la moldura de oro.
    for (let y = rail - 3; y < b.h; y++)
      for (let x = 0; x < bw; x++) {
        const vein = (x + y * 2) % 19 === 0 || (x * 2 - y + 90) % 31 === 0;
        b.set(x, y, x % 24 === 0 ? P.ebony : vein ? P.slate : P.black);
      }
    b.hline(0, rail - 3, bw, P.lemon);
    b.hline(0, rail - 2, bw, P.gold);
    b.hline(0, rail - 1, bw, P.rust);
    b.hline(0, b.h - 4, bw, P.amber);
    // Columnas de oro macizo y, en la cornisa, rubíes y esmeraldas engastados.
    for (const x of edgesOf(bays)) column(b, x, 9, rail - 2, GILT, GILT);
    goldCornice(b, 3, bw);
    b.rect(0, 7, bw, 3, P.rust);
    b.hline(0, 9, bw, P.gold);
    for (let x = 6, k = 0; x < bw - 5; x += 14, k++) gem(b, x, 4, k % 2 ? EMERALD : RUBY);
  },
  side(b, yt, yb, room) {
    const c = tone(room);
    lapis(b, 0, yt, b.w, ROOM_H, c);
    goldCornice(b, yt + side(3), b.w);
    b.hline(0, yt + side(9), b.w, P.gold);
    for (const x of [6, 32]) {
      b.rect(x, yt + 12, 6, ROOM_H - 30, P.gold);
      b.vline(x + 1, yt + 12, ROOM_H - 30, P.lemon);
      b.vline(x + 5, yt + 12, ROOM_H - 30, P.rust);
    }
    dado(b, yb - 21, yb, [P.ebony, P.black, P.navy]);
  },
  floor(b, room) {
    // Mármol negro con una red de oro y, en cada cuadro, una losa del color.
    const c = tone(room);
    for (let y = 0; y < b.h; y++)
      for (let x = 0; x < b.w; x++) {
        const u = (x + y * 2) % 20;
        const v = (x - y * 2 + 400) % 20;
        const e = Math.min(u, v);
        const in2 = u > 4 && u < 16 && v > 4 && v < 16;
        b.set(
          x,
          y,
          e === 0 ? P.amber : in2 ? ((u + v) % 7 === 0 ? c[2] : c[1]) : e < 2 ? P.black : P.navy,
        );
      }
    frame(b, b.w, b.h, P.black, P.gold);
  },
};

// ---------- La sala de armas: la de los campeones ----------

const armas: Finish = {
  wall(b, room, wain) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    const bays = baysOf(room, bw);
    const dadoY = rail - 3;
    // Terciopelo del color, con pliegues verticales que caen de la barra de oro.
    for (let y = 18; y < dadoY; y++)
      for (let x = 0; x < bw; x++) {
        const f = x % 7;
        const deep = y < 22 && f > 1;
        b.set(
          x,
          y,
          deep ? c[0] : f === 0 ? c[0] : f === 1 ? c[2] : f === 2 ? c[1] : f === 5 ? c[0] : c[1],
        );
        if (y === dadoY - 3) b.set(x, y, P.gold);
        if (y === dadoY - 2) b.set(x, y, x % 2 ? P.gold : P.rust);
      }
    // El friso: guerreros en relieve sobre piedra azulada, entre dos molduras.
    b.rect(0, 3, bw, 15, P.steel);
    b.level = 2;
    for (let x = 3, k = 0; x < bw - 6; x += 11, k++)
      stamp(
        b,
        x,
        7,
        FRIEZE[(k * 3 + (k >> 2)) % 4]!,
        { h: P.white, m: P.mist, s: P.fog, o: P.fog },
        k % 2 === 1,
      );
    for (const y of [3, 16]) {
      b.hline(0, y, bw, P.white);
      b.hline(0, y + 1, bw, P.fog);
      b.hline(0, y + 2, bw, P.slate);
    }
    b.level = 0;
    b.hline(0, 19, bw, P.gold);
    b.hline(0, 20, bw, P.rust);
    goldPanels(b, dadoY, bw, wain + 3);
    b.hline(0, dadoY, bw, P.lemon);
    b.hline(0, dadoY + 1, bw, P.amber);
    for (const x of edgesOf(bays)) column(b, x, 16, b.h - 1, PALE, GILT);
  },
  side(b, yt, yb, room) {
    const c = tone(room);
    b.rect(0, yt, b.w, ROOM_H, c[1]);
    for (let x = 0; x < b.w; x += 9) {
      b.vline(x, yt, ROOM_H, c[0]);
      b.vline(x + 2, yt, ROOM_H, c[2]);
      b.vline(x + 6, yt, ROOM_H, c[0]);
    }
    b.rect(0, yt, b.w, side(18), P.steel);
    for (const y of [3, 16]) {
      b.hline(0, yt + side(y), b.w, P.white);
      b.hline(0, yt + side(y) + 1, b.w, P.fog);
    }
    b.hline(0, yt + side(19), b.w, P.gold);
    dado(b, yb - 21, yb, [P.ebony, P.umber, P.rust]);
  },
  floor(b, room) {
    // Tarima oscura con el ruedo de los duelos: arena en un óvalo con cerco de latón.
    const c = tone(room);
    planksV(b, 0, 0, b.w, b.h, 'ruedo', [P.plum, P.bark, P.rust, P.oak], 7);
    for (const cell of cellsOf(room, b.w)) {
      const cx = Math.round((cell.x0 + cell.x1) / 2);
      b.ellipse(cx, b.h / 2, 46, 12, c[0]);
      b.ellipse(cx, b.h / 2, 45, 11.4, P.gold);
      b.ellipse(cx, b.h / 2, 43, 10.6, (x, y) => (speck(x, y) < 0.13 ? P.clay : P.tan));
      b.ellipse(cx, b.h / 2, 12, 3, P.clay);
      b.ellipse(cx, b.h / 2, 11, 2.4, P.tan);
    }
    frame(b, b.w, b.h, P.plum, P.gold);
  },
};

// ---------- La galería de tiro: el bosque pintado ----------

const tiro: Finish = {
  wall(b, room, wain) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    const bays = baysOf(room, bw);
    const horizon = rail - 3;
    // El mural: luz de la tarde entre los árboles, en tres planos cada vez más oscuros.
    for (let y = 3; y < horizon; y++)
      for (let x = 0; x < bw; x++)
        b.set(
          x,
          y,
          rampAt([P.forest, P.leaf, P.leaf, P.lime, P.sand, P.sand], (y - 3) / (horizon - 3), x, y),
        );
    const wood = (n: number, gap: number, w: number, color: string, floor: number, off: number) => {
      for (let i = 0; i < n; i++) {
        const x = i * gap + off + ((i * 7) % 5);
        b.rect(x, 3, w, horizon - 3, color);
        if (i % 2) b.line(x + w, 22 + (i % 3) * 4, x + w + 5, 15 + (i % 3) * 4, color);
        else b.line(x, 26, x - 5, 19, color);
      }
      for (let x = 0; x < bw; x++) {
        const k = Math.round(floor + Math.sin(x * 0.31 + off) * 1.6 + Math.sin(x * 0.83) * 1);
        b.vline(x, horizon - k, k, color);
      }
    };
    wood(Math.ceil(bw / 9), 9, 1, P.leaf, 12, 3);
    wood(Math.ceil(bw / 15), 15, 2, P.forest, 8, 8);
    wood(Math.ceil(bw / 29), 29, 3, P.deep, 4, 20);
    // Un ciervo que mira, en cada tramo ancho (en el primero y uno sí y otro no).
    bays
      .filter((s) => !s.win && s.x1 - s.x0 > 24)
      .forEach((s, k) => {
        if (k % 2 === 0) stag(b, Math.round((s.x0 + s.x1) / 2) + 2, horizon - 5);
      });
    // El zócalo de tablas del color, con flechas de latón.
    painted(b, rail - 3, bw, wain + 3, [c[0], c[1], c[2], c[3]]);
    const xs = edgesOf(bays);
    for (const x of xs) trunk(b, x, 6, b.h);
    canopy(b, xs, 3);
  },
  side(b, yt, yb, room) {
    const c = tone(room);
    for (let y = yt; y < yb; y++)
      for (let x = 0; x < b.w; x++)
        b.set(x, y, rampAt([P.deep, P.forest, P.leaf, P.lime], ((y - yt) / ROOM_H) * 0.9, x, y));
    for (const [x, w, k] of [
      [4, 6, P.deep],
      [22, 4, P.forest],
      [34, 6, P.deep],
      [50, 5, P.forest],
    ] as const)
      b.rect(x, yt, w, ROOM_H, k);
    b.rect(0, yt, b.w, 10, P.forest);
    for (let x = 0; x < b.w; x += 3) b.vline(x, yt + 8, 2 + (x % 4), P.leaf);
    dado(b, yb - 21, yb, c);
  },
  floor(b, room) {
    // Tarima clara con las marcas de la distancia en latón y una flecha de taracea.
    const c = tone(room);
    planksV(b, 0, 0, b.w, b.h, 'tiro', [P.umber, P.rust, P.oak, P.clay], 8);
    for (let x = 14; x < b.w - 6; x += 24) {
      b.vline(x, 3, b.h - 6, P.gold);
      b.vline(x + 1, 3, b.h - 6, P.rust);
    }
    for (const cell of cellsOf(room, b.w)) {
      const x = Math.round((cell.x0 + cell.x1) / 2);
      const y = Math.floor(b.h / 2);
      b.rect(x - 30, y - 3, 60, 7, c[0]);
      b.rect(x - 29, y - 2, 58, 5, c[1]);
      b.hline(x - 22, y, 42, P.gold);
      for (let k = 0; k < 3; k++) b.vline(x + 20 - k, y - k, 1 + 2 * k, P.lemon);
      for (let k = 0; k < 3; k++) {
        b.set(x - 22 + k * 2, y - 1, P.sand);
        b.set(x - 22 + k * 2, y + 1, P.sand);
      }
    }
    frame(b, b.w, b.h, P.umber, P.gold);
  },
};

// ---------- La biblioteca: el muro de libros ----------

const biblioteca: Finish = {
  wall(b, room, wain) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    const bays = baysOf(room, bw);
    // Arriba, la bóveda pintada: noche del color de la sala, con su constelación y órbitas.
    nightSky(b, 3, 20, [P.black, P.navy, c[0], c[1]]);
    bays.forEach((s, k) => {
      const w = s.x1 - s.x0;
      if (s.win) return;
      if (w > 20) {
        const cx = (s.x0 + s.x1) / 2;
        for (let q = 0; q < 3; q++)
          for (let a = 0; a < 40; a++) {
            const t = Math.PI + (a / 39) * Math.PI;
            const r = 8 + q * 5;
            if ((a + q) % 2 === 0)
              b.set(
                Math.round(cx + Math.cos(t) * r),
                Math.round(21 + Math.sin(t) * r * 0.75),
                P.amber,
              );
          }
        b.ellipse(cx, 20, 3.5, 3.5, P.gold);
        b.ellipse(cx - 0.5, 19.5, 2, 2, P.lemon);
        b.set(Math.round(cx - 11), 13, P.coral);
        b.set(Math.round(cx + 9), 14, P.cyan);
        b.set(Math.round(cx + 4), 8, P.white);
      }
      // Debajo, el muro de libros hasta el zócalo.
      for (let y = 30, j = 0; y <= rail; y += 9, j++) books(b, s.x0, s.x1, y, 8, k * 40 + j * 13);
    });
    for (const s of bays) if (s.win) books(b, s.x0, s.x1, rail - 7, 8, s.x0);
    for (const s of bays) if (s.win) books(b, s.x0, s.x1, rail + 2, 8, s.x0 + 9);
    // La cornisa de las estanterías y su zócalo.
    for (const s of bays) {
      if (s.win) continue;
      b.level = 3;
      b.rect(s.x0, 20, s.x1 - s.x0, 3, P.rust);
      b.hline(s.x0, 20, s.x1 - s.x0, P.gold);
      b.hline(s.x0, 22, s.x1 - s.x0, P.plum);
      b.level = 0;
    }
    goldPanels(b, rail + 2, bw, wain - 2);
    b.hline(0, rail + 2, bw, P.gold);
    for (const x of edgesOf(bays))
      column(b, x, 18, b.h - 1, [P.black, P.bark, P.rust, P.oak], GILT);
    goldCornice(b, 2, bw);
  },
  side(b, yt, yb, room) {
    const c = tone(room);
    for (let y = yt; y < yb; y++)
      for (let x = 0; x < b.w; x++)
        b.set(x, y, rampAt([P.black, P.navy, c[0], c[1]], ((y - yt) / 30) * 0.9, x, y));
    for (let y = yt + 38, j = 0; y < yb - 14; y += 11, j++) books(b, 0, b.w, y, 9, j * 31 + 5);
    b.rect(0, yt + 25, b.w, 3, P.rust);
    b.hline(0, yt + 25, b.w, P.gold);
    goldCornice(b, yt + 2, b.w);
    dado(b, yb - 14, yb, [P.ebony, P.umber, P.rust]);
  },
  floor(b, room) {
    // Tarima casi negra con un círculo arcano de latón en cada hueco.
    const c = tone(room);
    planksV(b, 0, 0, b.w, b.h, 'arcana', [P.black, P.ebony, P.plum, P.bark], 6);
    for (const cell of cellsOf(room, b.w)) {
      const cx = Math.round((cell.x0 + cell.x1) / 2);
      const cy = b.h / 2;
      b.ellipse(cx, cy, 40, 11.5, P.gold);
      b.ellipse(cx, cy, 38.5, 10.8, c[0]);
      b.ellipse(cx, cy, 32, 8.6, P.amber);
      b.ellipse(cx, cy, 30.5, 8, c[1]);
      // La estrella de siete puntas y las runas del cerco.
      for (let k = 0; k < 7; k++) {
        const p = (q: number): [number, number] => {
          const a = (q * 6 * Math.PI) / 7 - Math.PI / 2;
          return [cx + Math.cos(a) * 29, cy + Math.sin(a) * 7.4];
        };
        b.line(...p(k), ...p(k + 1), P.gold);
      }
      for (let k = 0; k < 16; k++) {
        const a = (k * Math.PI) / 8;
        b.hline(
          Math.round(cx + Math.cos(a) * 35) - 1,
          Math.round(cy + Math.sin(a) * 9.6),
          2,
          P.lemon,
        );
      }
    }
    frame(b, b.w, b.h, P.black, P.gold);
  },
};

/** Las siete del nivel 5. */
const FINISH: Partial<Record<RoomType, Finish>> = {
  cocina,
  dormitorio,
  bodega,
  tesoro,
  armas,
  tiro,
  biblioteca,
};

// ---------- Ventanas ----------

/**
 * El marco de ventana de cada obra maestra, encima del de siempre (`x`, `y`: la esquina del
 * cristal, de 16 × 20): el remate de arriba (hasta 9 píxeles), el filete, el alféizar y, en las que
 * llevan telas, las cortinas recogidas a los lados. No toca el cristal.
 */
export function masterWindow(b: PixelBuffer, x: number, y: number, room: Room): void {
  if (!masterwork(room)) return;
  const c = tone(room);
  const [L, T, W2, H] = [x - 3, y - 3, 22, 26];
  const rim = (k: string, l: string, d: string) => {
    b.hline(L, T + H - 1, W2, k);
    b.hline(L, T, W2, l);
    b.vline(L, T, H, l);
    b.vline(L + W2 - 1, T, H, d);
  };
  const sill = (l: string, m: string, d: string) => {
    b.rect(L - 2, y + 23, W2 + 4, 3, m);
    b.hline(L - 2, y + 23, W2 + 4, l);
    b.hline(L - 2, y + 25, W2 + 4, d);
  };
  /** Media luna (la mitad de arriba de una elipse) apoyada en el marco. */
  const lune = (rx: number, ry: number, k: string) => {
    for (let i = -Math.floor(rx); i <= rx; i++)
      b.vline(
        x + 8 + i,
        T - Math.round(ry * Math.sqrt(Math.max(0, 1 - (i / rx) ** 2))),
        Math.round(ry * Math.sqrt(Math.max(0, 1 - (i / rx) ** 2))) + 1,
        k,
      );
  };
  // Las cortinas, por fuera del marco: la caída y el recogido con su lazo de oro.
  const drape = () => {
    b.rect(L - 3, T - 2, W2 + 6, 3, c[1]);
    b.hline(L - 3, T - 2, W2 + 6, P.gold);
    for (let i = 0; i < W2 + 6; i++) {
      const k = Math.round(1.4 * Math.sin(((i % 7) / 6) * Math.PI));
      b.vline(L - 3 + i, T + 1, k + 1, i % 7 < 3 ? c[2] : c[1]);
      b.set(L - 3 + i, T + 1 + k, P.gold);
    }
    for (const s of [0, 1])
      for (let j = 0; j < 22; j++) {
        const w = j < 13 ? 4 - Math.floor(j / 6) : 2 + (j > 16 ? 1 : 0);
        const X = s ? L + W2 - 1 + (3 - w) : L - 2;
        for (let i = 0; i < w; i++)
          b.set(X + i, T + 2 + j, j === 13 ? P.gold : [c[2], c[1], c[0], c[1]][(i + s) % 4]!);
      }
  };
  switch (room.type) {
    case 'cocina': {
      // Azulejo alrededor y una venera encima.
      rim(P.white, P.white, P.mist);
      for (let i = 0; i < W2; i += 3) b.set(L + i, T, c[1]);
      for (let j = 0; j < H; j += 3) {
        b.set(L, T + j, c[1]);
        b.set(L + W2 - 1, T + j, c[1]);
      }
      sill(P.white, P.mist, c[1]);
      lune(5, 4, P.gold);
      lune(3, 2, c[1]);
      b.set(x + 8, T - 1, P.white);
      // Tiestos de albahaca y geranio.
      for (const [dx, f] of [
        [1, P.red],
        [11, P.lime],
      ] as const) {
        b.rect(x + dx, y + 20, 4, 3, P.brick);
        b.hline(x + dx, y + 20, 4, P.amber);
        b.set(x + dx, y + 19, P.leaf);
        b.set(x + dx + 1, y + 18, f);
        b.set(x + dx + 2, y + 19, P.lime);
        b.set(x + dx + 3, y + 18, f);
      }
      break;
    }
    case 'dormitorio':
      rim(P.amber, P.gold, P.rust);
      drape();
      sill(P.gold, P.amber, P.rust);
      break;
    case 'biblioteca': {
      // Arco de madera labrada con un sol naciente.
      rim(P.oak, P.amber, P.rust);
      lune(11, 6, P.amber);
      lune(10, 5, c[0]);
      for (let k = 0; k < 7; k++) {
        const a = Math.PI + (k * Math.PI) / 6;
        b.line(
          x + 8,
          T,
          Math.round(x + 7.5 + Math.cos(a) * 8),
          Math.round(T + Math.sin(a) * 4),
          k % 2 ? P.amber : P.gold,
        );
      }
      b.hline(L, T, W2, P.gold);
      b.ellipse(x + 8, T - 0.5, 2, 1.6, P.lemon);
      sill(P.gold, P.oak, P.bark);
      break;
    }
    case 'armas':
      // Mármol, con el escudo de la casa entre dos ramas de laurel.
      rim(P.mist, P.white, P.fog);
      drape();
      stamp(
        b,
        x + 4,
        T - 6,
        ['GgggggGa', 'gmmddmmg', 'gmdddddg', 'gmdddddg', '.gdddda.', '..gdda..', '...ga...'],
        {
          G: P.lemon,
          g: P.gold,
          a: P.amber,
          m: c[2],
          d: c[1],
        },
      );
      sill(P.white, P.mist, P.fog);
      break;
    case 'tiro': {
      // Ramas vivas que se cruzan encima, con sus hojas.
      rim(P.umber, P.oak, P.bark);
      b.line(L - 1, T + 2, x + 10, T - 4, P.umber);
      b.line(L + W2, T + 2, x + 6, T - 4, P.oak);
      for (let i = 0; i < 26; i++) {
        const k = speck(i, 7);
        const yy = T - 4 + Math.round(Math.abs(i - 13) / 2.4 + k * 3);
        b.set(L - 2 + i, yy, k < 0.35 ? P.lime : k < 0.75 ? P.leaf : P.forest);
        if (k > 0.5) b.set(L - 2 + i, yy - 1, P.leaf);
      }
      for (const [dx, dy] of [
        [-1, 8],
        [22, 5],
        [22, 14],
        [-1, 17],
      ] as const) {
        b.set(L + dx, T + dy, P.lime);
        b.set(L + dx, T + dy + 1, P.leaf);
      }
      sill(P.clay, P.oak, P.bark);
      break;
    }
    case 'bodega':
      rim(P.clay, P.sand, P.cocoa);
      b.rect(x + 6, T - 3, 4, 4, P.sand);
      b.vline(x + 9, T - 3, 4, P.cocoa);
      sill(P.sand, P.tan, P.cocoa);
      break;
    case 'tesoro':
      rim(P.amber, P.gold, P.rust);
      lune(5, 4, P.gold);
      gem(b, x + 6, T - 3, [P.wine, P.red, P.coral]);
      sill(P.lemon, P.gold, P.rust);
      break;
    case 'recibidor':
      drape();
      rim(P.amber, P.lemon, P.rust);
      sill(P.lemon, P.gold, P.rust);
      break;
    case 'enfermeria':
      rim(P.mist, P.white, P.fog);
      lune(8, 4, P.white);
      b.rect(x + 7, T - 3, 2, 4, c[2]);
      b.hline(x + 6, T - 2, 4, c[2]);
      sill(P.white, P.mist, P.fog);
      break;
    case 'capilla':
      rim(P.amber, P.gold, P.rust);
      for (let k = 0; k < 5; k++) b.hline(x + 3 + k, T - 1 - k, 10 - k * 2, k ? P.gold : P.amber);
      b.set(x + 7, T - 3, P.white);
      b.set(x + 8, T - 3, P.white);
      sill(P.lemon, P.gold, P.rust);
      break;
    case 'mapas':
      // El ojo de buey: cantoneras de latón con sus remaches.
      rim(P.amber, P.gold, P.rust);
      for (const [i, j] of [
        [0, 0],
        [W2 - 4, 0],
        [0, H - 7],
        [W2 - 4, H - 7],
      ] as const) {
        b.rect(L + i, T + j, 4, 4, P.gold);
        b.set(L + i + 1, T + j + 1, P.lemon);
        b.set(L + i + 3, T + j + 3, P.rust);
      }
      sill(P.lemon, P.gold, P.rust);
      break;
    case 'armeria':
      rim(P.slate, P.fog, P.navy);
      for (const j of [0, 6, 12, 18]) for (const i of [0, W2 - 1]) b.set(L + i, T + j, P.gold);
      gem(b, x + 6, T - 2, [c[0], c[1], c[2]]);
      sill(P.lemon, P.gold, P.rust);
      break;
    case 'forja':
      rim(P.brick, P.gold, P.rust);
      for (const j of [2, 8, 14, 20]) for (const i of [0, W2 - 1]) b.set(L + i, T + j, P.lemon);
      sill(P.gold, P.amber, P.rust);
      break;
    case 'veteranos':
      rim(P.rust, P.oak, P.bark);
      b.hline(L, T - 1, W2, P.gold);
      b.hline(L + 1, T - 2, W2 - 2, P.rust);
      sill(P.gold, P.rust, P.bark);
      break;
    case 'servicio':
      // Contraventanas pintadas, con su corazón.
      rim(P.sand, P.white, P.tan);
      for (const i of [L - 5, L + W2]) {
        b.rect(i, T, 5, H - 4, c[1]);
        b.vline(i, T, H - 4, c[2]);
        b.set(i + 1, T + 5, P.white);
        b.set(i + 3, T + 5, P.white);
        b.hline(i + 1, T + 6, 3, P.white);
        b.set(i + 2, T + 7, P.white);
        b.hline(i, T + 12, 5, c[0]);
      }
      sill(P.white, P.sand, P.tan);
      for (let i = 0; i < W2; i += 3) {
        b.vline(L + i, y + 20, 3, P.leaf);
        b.rect(L + i, y + 19, 2, 2, i % 2 ? P.white : c[2]);
      }
      break;
    case 'despensa':
      rim(P.sand, P.white, P.tan);
      for (let i = 0; i < W2; i += 4) b.rect(L + i, T, 2, 2, c[1]);
      sill(P.white, P.sand, P.clay);
      break;
    case 'sastreria':
      drape();
      rim(P.mist, P.white, P.fog);
      sill(P.lemon, P.gold, P.amber);
      break;
    case 'alquimia':
      rim(P.brick, P.amber, P.rust);
      for (const j of [1, 7, 13, 19]) for (const i of [0, W2 - 1]) b.set(L + i, T + j, c[3]);
      b.ellipse(x + 8, T, 3, 2.4, P.gold);
      b.rect(x + 7, T - 1, 2, 2, c[2]);
      sill(P.gold, P.amber, P.rust);
      break;
    case 'pintor':
      rim(P.tan, P.white, P.clay);
      for (let j = 0; j < H - 4; j += 4) {
        const q = [P.red, P.orange, P.lemon, P.lime, P.sky, P.rose][(j / 4) % 6]!;
        b.rect(L, T + j, 1, 3, q);
        b.rect(L + W2 - 1, T + j, 1, 3, q);
      }
      sill(P.white, P.tan, P.clay);
      break;
    case 'almacen':
      rim(P.slate, P.fog, P.navy);
      for (const j of [1, 7, 13, 19]) for (const i of [0, W2 - 1]) b.set(L + i, T + j, P.gold);
      sill(P.fog, P.steel, P.navy);
      break;
  }
}
