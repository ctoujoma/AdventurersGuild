/**
 * Las obras maestras de las salas que acaban en el nivel 4 (ver `maestras.ts`): como en las siete
 * grandes, cada una con su propia arquitectura sea cual sea su planta. El recibidor, un vestíbulo
 * de honor con escudos; la enfermería, un jardín de botica pintado tras una pérgola; la capilla,
 * una nave de oro bajo la bóveda de estrellas; los mapas, una carta de marear de lado a lado; la
 * armería, un arsenal de hornacinas de terciopelo; la forja, de basalto con ríos de lava; los
 * veteranos, un salón de tartán; el servicio, una casa pintada con flores; la despensa, un
 * mercado bajo bóvedas de ladrillo; la sastrería, seda capitoné; la alquimia, tubos encendidos y
 * un círculo en el suelo; el pintor, un fresco a medio acabar; y el almacén, un depósito de hierro.
 */
import { P, type Ramp } from '../../../art/palette';
import { type PixelBuffer, bayer, rampAt } from '../../../art/pixel';
import { TINTS, TINT_IDS } from '../../../data/custom';
import type { RoomType } from '../../../data/rooms';
import { planksV, plaster, stoneWall } from '../../paint';
import { ROOM_H } from '../layout';
import { frame, goldCornice, goldPanels } from './acabados';
import {
  GILT,
  PALE,
  SANDY,
  arcade,
  baysOf,
  column,
  dado,
  edgesOf,
  gem,
  nightSky,
  painted,
  side,
  speck,
  stamp,
  star,
  talavera,
  tone,
  type Finish,
} from './maestras-kit';
import type { Cloth } from './tintes';

/** Alto de la pared de una planta, a la escala del fondo. */
const WALL_H = 72;
/** Hierro oscuro, de la sombra a la luz. */
const IRON: Ramp = [P.navy, P.slate, P.steel, P.fog];

/** Baldosas en damero, de `s` de lado, con su brillo en diagonal. */
function checker(b: PixelBuffer, s: number, [d1, l1]: string[], [d2, l2]: string[]) {
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++) {
      const dark = (Math.floor(x / s) + Math.floor((y * 2) / s)) % 2 === 0;
      const edge = x % s === 0 || (y * 2) % s === 0;
      b.set(x, y, dark ? (edge ? l1! : d1!) : edge ? l2! : d2!);
    }
}

// ---------- El recibidor: el vestíbulo de honor ----------

/** Escudos de armas de 9 × 10: de los nobles y los gremios que han pasado por la casa. */
const BLAZONS: [string, string, string][] = [
  [P.wine, P.red, P.gold],
  [P.navy, P.ocean, P.white],
  [P.forest, P.leaf, P.lemon],
  [P.slate, P.steel, P.coral],
  [P.rust, P.gold, P.wine],
  [P.grape, P.rose, P.white],
];

function blazon(b: PixelBuffer, x: number, y: number, k: number) {
  const [d, m, c] = BLAZONS[k % BLAZONS.length]!;
  for (let j = 0; j < 10; j++) {
    const hw = j < 5 ? 4 : Math.round(4 * Math.sqrt(Math.max(0, 1 - ((j - 4) / 6) ** 2)));
    b.hline(x - hw, y + j, hw * 2 + 1, P.amber);
    if (hw < 1) continue;
    const kind = k % 4;
    for (let i = 1 - hw; i < hw; i++) {
      const on =
        kind === 0
          ? Math.abs(i) < 1 || j === 3
          : kind === 1
            ? Math.abs(i) === j - 4 || Math.abs(i) === j - 5
            : kind === 2
              ? i + j > 3 && i + j < 6
              : (i + 4 + j) % 4 < 2 && j % 4 < 2;
      b.set(x + i, y + j, on ? c : i < 0 ? m : d);
    }
  }
  b.hline(x - 4, y, 9, P.gold);
}

const recibidor: Finish = {
  wall(b, room, wain, seed) {
    const c = tone(room);
    const bw = b.w;
    for (let top = b.h - WALL_H; top > -WALL_H; top -= WALL_H) {
      const y0 = Math.max(0, top);
      const rail = top + WALL_H - (top === b.h - WALL_H ? wain : 0);
      stoneWall(b, 0, y0, bw, rail - y0, seed + top, {
        ramp: [P.tan, P.sand, P.white, P.white, P.white],
        bw: 16,
        bh: 8,
      });
      // La faja de los escudos: el fondo del color, entre dos molduras doradas.
      if (top + 5 < 0) continue;
      b.rect(0, top + 3, bw, 14, c[1]);
      for (let x = 0; x < bw; x++) if (x % 4 === 0) b.vline(x, top + 5, 10, c[0]);
      for (const [y, l, d] of [
        [top + 3, P.lemon, P.amber],
        [top + 16, P.gold, P.rust],
      ] as const) {
        b.hline(0, y, bw, l);
        b.hline(0, y + 1, bw, d);
      }
      for (let x = 7, k = 0; x < bw - 4; x += 13, k++) blazon(b, x, top + 5, k);
    }
    // El arrimadero de nogal, con cuarterones y rosetas de oro.
    const rail = b.h - wain;
    b.rect(0, rail - 3, bw, wain + 3, P.bark);
    b.hline(0, rail - 3, bw, P.gold);
    b.hline(0, rail - 2, bw, P.rust);
    for (let x = 1; x < bw; x += 13) {
      b.rect(x, rail + 1, 11, wain - 4, P.umber);
      b.hline(x, rail + 1, 11, P.oak);
      b.vline(x, rail + 1, wain - 4, P.oak);
      b.hline(x, b.h - 4, 11, P.plum);
      b.rect(x + 4, rail + 4, 3, 3, P.amber);
      b.set(x + 5, rail + 5, P.lemon);
    }
    for (const x of edgesOf(baysOf(room, bw)))
      column(b, x, b.h - WALL_H + 17, rail - 2, PALE, GILT);
  },
  side(b, yt, yb, room, seed) {
    const c = tone(room);
    stoneWall(b, 0, yt, b.w, ROOM_H, seed, {
      ramp: [P.tan, P.sand, P.white, P.white, P.white],
      bw: 20,
      bh: 10,
    });
    const y = yt + side(3);
    b.rect(0, y, b.w, 17, c[1]);
    b.hline(0, y, b.w, P.gold);
    b.hline(0, y + 16, b.w, P.gold);
    b.hline(0, y + 17, b.w, P.rust);
    dado(b, yb - 21, yb, [P.plum, P.bark, P.oak]);
  },
  floor(b, room) {
    // Mármol en damero, blanco y negro, con la cenefa del color.
    checker(b, 12, [P.ebony, P.slate], [P.mist, P.white]);
    const c = tone(room);
    for (const y of [1, b.h - 3]) b.rect(0, y, b.w, 2, c[1]);
    frame(b, b.w, b.h, P.black, P.gold);
  },
};

// ---------- La enfermería: el jardín de la botica ----------

/** Un ciprés del jardín pintado, con la base en `y`. */
function cypress(b: PixelBuffer, x: number, y: number, h: number) {
  for (let j = 0; j < h; j++) {
    const hw = Math.round(3 * Math.sin(Math.min(1, (j + 1) / (h * 0.75)) * 1.7));
    for (let i = -hw; i <= hw; i++)
      b.set(x + i, y - h + j, i < 0 ? (speck(x + i, j) < 0.4 ? P.lime : P.leaf) : P.forest);
  }
}

const enfermeria: Finish = {
  wall(b, room, wain) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    const bays = baysOf(room, bw);
    // El cielo claro, los montes y los setos del jardín.
    for (let y = 3; y < rail; y++)
      for (let x = 0; x < bw; x++) {
        const t = (y - 3) / 40;
        b.set(x, y, rampAt([P.sky, P.mist, P.mist, P.white], t, x, y, 0.9));
      }
    for (let x = 0; x < bw; x++) {
      const far = Math.round(38 + Math.sin(x * 0.08) * 3 + Math.sin(x * 0.21) * 2);
      b.vline(x, far, rail - far, P.fog);
      const near = Math.round(44 + Math.sin(x * 0.13 + 2) * 2);
      for (let y = near; y < rail; y++) b.set(x, y, bayer(x, y) < 0.35 ? P.lime : P.leaf);
      // Arriates de lavanda, salvia y caléndula, por franjas.
      if (x % 2 === 0) {
        const bed = Math.floor(x / 14) % 3;
        const f = [P.rose, P.white, P.gold][bed]!;
        b.set(x, 52 + (x % 4 ? 1 : 0), f);
        b.set(x + 1, 54, f);
      }
      b.set(x, 51, P.forest);
      if (x % 3 === 0) b.set(x, 55, P.forest);
    }
    for (const s of bays) {
      const w = s.x1 - s.x0;
      if (w < 20) continue;
      cypress(b, s.x0 + 7, 51, 21);
      cypress(b, s.x1 - 6, 51, 17);
      if (s.win || w < 26) continue;
      // En medio, la fuente de la salud.
      const x = Math.round((s.x0 + s.x1) / 2);
      b.rect(x - 4, 48, 9, 3, P.white);
      b.hline(x - 5, 47, 11, P.mist);
      b.vline(x, 41, 6, P.fog);
      b.hline(x - 2, 42, 5, P.white);
      for (const d of [-1, 1]) {
        b.set(x + d, 40, P.cyan);
        b.set(x + d * 2, 41, P.white);
        b.vline(x + d * 3, 43, 4, P.cyan);
      }
      b.set(x, 39, P.white);
    }
    // La pérgola: arcos encalados con la enredadera.
    arcade(b, bays, {
      top: 3,
      spring: 20,
      rise: 12,
      ring: 2,
      fill: (x, y) =>
        y < 6 ? P.mist : (x + y) % 6 === 0 || (x - y + 300) % 6 === 0 ? c[2] : P.white,
      stone: (k) => (k % 2 ? P.mist : P.white),
      edge: P.fog,
    });
    for (let x = 0; x < bw; x++) {
      const y = 6 + Math.round(Math.sin(x * 0.4) * 1.5 + speck(x, 3) * 2);
      b.set(x, y, P.leaf);
      if (speck(x, 1) < 0.5) b.set(x, y + 1, P.forest);
      if (speck(x, 2) < 0.4) b.set(x, y - 1, P.lime);
      if (x % 11 === 5) {
        b.set(x, y + 1, P.rose);
        b.set(x + 1, y + 1, P.white);
      }
    }
    talavera(b, rail, b.h, bw, c);
    b.rect(0, rail - 3, bw, 3, P.white);
    b.hline(0, rail - 3, bw, c[2]);
    b.hline(0, rail - 1, bw, c[0]);
    for (const x of edgesOf(bays)) column(b, x, 19, rail - 2, PALE, [c[0], c[1], c[2], P.white]);
  },
  side(b, yt, yb, room) {
    const c = tone(room);
    for (let y = yt; y < yb; y++)
      for (let x = 0; x < b.w; x++)
        b.set(x, y, rampAt([P.mist, P.white, P.white], (y - yt) / 50, x, y, 0.8));
    // La celosía con la enredadera, arriba, y el zócalo de azulejo.
    for (let y = yt; y < yt + 24; y++)
      for (let x = 0; x < b.w; x++)
        if ((x + y) % 8 === 0 || (x - y + 800) % 8 === 0) b.set(x, y, c[2]);
    for (let x = 0; x < b.w; x++) {
      const y = yt + 24 + Math.round(Math.sin(x * 0.5) * 2);
      b.vline(x, y, 2 + (x % 3), x % 2 ? P.leaf : P.forest);
    }
    const y = yb - 20;
    b.rect(0, y, b.w, 20, P.white);
    b.hline(0, y, b.w, c[2]);
    b.hline(0, y + 1, b.w, c[0]);
    b.rect(0, y + 5, b.w, 9, c[1]);
    for (let x = 3; x < b.w; x += 10) {
      b.rect(x, y + 8, 4, 3, P.white);
      b.set(x + 1, y + 9, P.gold);
    }
    b.hline(0, yb - 1, b.w, c[0]);
  },
  floor(b, room) {
    // Hexágonos blancos con florones del color.
    const c = tone(room);
    for (let y = 0; y < b.h; y++)
      for (let x = 0; x < b.w; x++) {
        const row = Math.floor(y / 4);
        const tx = (x + (row % 2) * 6) % 12;
        const edge = tx === 0 || y % 4 === 0;
        const flower = (Math.floor((x + (row % 2) * 6) / 12) + row) % 3 === 0;
        b.set(
          x,
          y,
          edge ? P.fog : flower ? (tx === 6 ? P.white : c[2]) : tx < 4 ? P.white : P.mist,
        );
      }
    frame(b, b.w, b.h, c[0], c[2]);
  },
};

// ---------- La capilla: oro y estrellas ----------

/** Un santo del retablo pintado: el nimbo, el manto y lo que lleva en la mano. */
const SAINTS = [
  [
    '...ggg...',
    '..glllg..',
    '.glfffLg.',
    '.glfffLg.',
    '..gfffg..',
    '..mmMmm..',
    '.mMwwwMm.',
    '.mMwgwMm.',
    'mMMwwwMMm',
    'mMfwwwfMm',
    'mMMfffMMm',
    '.mMMwMMm.',
    '.mMMwMMm.',
    '.mMwwwMm.',
    '.mMwwwMm.',
    '.dMwwwMd.',
    '.dMwwwMd.',
    '.dMwwwMd.',
    '..dwwwd..',
    '..dfwfd..',
  ],
  [
    '...ggg..s',
    '..glllg.s',
    '.glfffLgs',
    '.glfffLgs',
    '..gbbbg.s',
    '..mbbbm.s',
    '.mMMbMMms',
    '.mMMMMMfs',
    'mMMwwwMMs',
    'mMfwwwMms',
    'mMfooowms',
    '.mMoooMms',
    '.mMwwwMms',
    '.mMwwwMms',
    '.mMwwwMms',
    '.dMwwwMds',
    '.dMwwwMds',
    '.dMwwwMds',
    '..dwwwd.s',
    '..dfwfd.s',
  ],
];

const capilla: Finish = {
  wall(b, room, wain) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    const bays = baysOf(room, bw);
    nightSky(b, 3, 26, [P.navy, P.navy, P.ocean, P.ocean]);
    for (let x = 4, k = 0; x < bw; x += 8, k++) star(b, x, 6 + ((k * 5) % 9), k % 3 === 0);
    // Dentro de cada arco, el fondo de oro labrado con un santo.
    let k = 0;
    for (const s of bays) {
      for (let y = 14; y < rail; y++)
        for (let x = s.x0; x < s.x1; x++) {
          const fret = (x + y) % 6 === 0 || (x - y + 600) % 6 === 0;
          b.set(x, y, fret ? P.amber : bayer(x, y) < (y - 14) / 90 ? P.orange : P.gold);
        }
      if (s.win || s.x1 - s.x0 < 20) continue;
      const mid = Math.round((s.x0 + s.x1) / 2);
      const robes: Cloth[] = [c, TINTS.mar.ramp, TINTS.bosque.ramp, TINTS.morado.ramp];
      for (const dx of s.x1 - s.x0 > 32 ? [-9, 9] : [0]) {
        const [d, m, l] = robes[k % robes.length]!;
        stamp(b, mid + dx - 4, 23, SAINTS[k % 2]!, {
          g: P.lemon,
          l: P.white,
          L: P.white,
          f: P.skinS,
          b: P.fog,
          m: m,
          M: l,
          d: d,
          w: P.white,
          s: P.rust,
          o: P.wine,
        });
        b.hline(mid + dx - 5, 43, 11, P.rust);
        b.hline(mid + dx - 5, 44, 11, P.amber);
        k++;
      }
    }
    arcade(b, bays, {
      top: 3,
      spring: 24,
      rise: 17,
      ring: 2,
      pointed: true,
      fill: (x, y) => {
        const v = speck(x, y);
        return v < 0.03 ? P.lemon : v < 0.05 ? P.white : y < 9 ? P.navy : P.ocean;
      },
      stone: (q) => (q % 2 ? P.white : P.mist),
      edge: P.rust,
    });
    // Haces de tres columnillas, con el capitel de oro, y la clave de cada arco.
    for (const x of edgesOf(bays)) {
      column(b, x, 22, rail - 1, PALE, GILT);
      b.vline(x - 4, 26, rail - 29, P.fog);
      b.vline(x + 4, 26, rail - 29, P.steel);
    }
    for (const s of bays)
      if (s.x1 - s.x0 > 20) gem(b, Math.round((s.x0 + s.x1) / 2) - 2, 4, [c[0], c[1], c[2]]);
    painted(b, rail - 3, bw, wain + 3, c);
  },
  side(b, yt, yb, room) {
    const c = tone(room);
    for (let y = yt; y < yb; y++)
      for (let x = 0; x < b.w; x++) b.set(x, y, bayer(x, y) < (y - yt) / 60 ? P.ocean : P.navy);
    for (let k = 0; k < 18; k++) star(b, (k * 19 + 5) % b.w, yt + 8 + ((k * 23) % 40), k % 3 === 0);
    for (const x of [4, 28, 52]) {
      b.rect(x, yt, 6, ROOM_H, P.mist);
      b.vline(x, yt, ROOM_H, P.white);
      b.vline(x + 5, yt, ROOM_H, P.steel);
      b.rect(x - 1, yt + 28, 8, 3, P.gold);
    }
    dado(b, yb - 21, yb, c);
  },
  floor(b, room) {
    // Mármol con una estrella de taracea delante de cada ventana.
    const c = tone(room);
    checker(b, 8, [P.steel, P.fog], [P.mist, P.white]);
    for (const s of baysOf(room, Math.round(b.w * 0.8))) {
      if (!s.win) continue;
      const cx = (s.x0 + s.x1) / 2 / 0.8;
      const cy = b.h / 2;
      for (let y = 2; y < b.h - 2; y++)
        for (let x = Math.floor(cx - 26); x < cx + 26; x++) {
          const [dx, dy] = [(x + 0.5 - cx) / 24, (y + 0.5 - cy) / (cy - 3)];
          const r = Math.hypot(dx, dy);
          const a = Math.atan2(dy, dx);
          const ray = Math.abs(((a / Math.PI) * 4 + 8) % 1) < 0.5;
          if (r > 1) continue;
          b.set(x, y, r > 0.9 ? P.gold : r > 0.8 ? c[0] : r < 0.22 ? P.gold : ray ? c[1] : P.white);
        }
    }
    frame(b, b.w, b.h, c[0], P.gold);
  },
};

// ---------- Los mapas: la carta de marear ----------

const SHIP = [
  '.....g.......',
  '.....gww.....',
  '..g.wwwww....',
  '..gwwwwwww...',
  '.wwgwwwwww.g.',
  'wwwgwwwwwwwgw',
  '.wwg.wwww.wgw',
  '...g..g....g.',
  'oooooooooooog',
  '.ooooooooooo.',
  '..ooooooooo..',
];
const SERPENT = [
  '..mm............',
  '.mlkm...........',
  'mmllm...mm......',
  '..mlm..mllm...mm',
  '..mlm.mlmmlm.mlm',
  '...mlmlm..mlmlm.',
  '....mmm....mmm..',
];

const mapas: Finish = {
  wall(b, room, wain) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    // La mar, con las líneas de rumbo que salen de la rosa de los vientos.
    for (let y = 3; y < rail; y++)
      for (let x = 0; x < bw; x++) {
        const t = (y - 3) / (rail - 3);
        b.set(x, y, rampAt([c[0], c[0], c[1], c[1]], t, x, y, 0.8));
        if (y % 7 === 3 && (x + y * 3) % 17 < 3) b.set(x, y, c[2]);
      }
    const roses: number[] = [];
    for (const s of baysOf(room, bw)) if (!s.win && s.x1 - s.x0 > 24) roses.push(s.x1 - 6);
    for (const rx of roses)
      for (let k = 0; k < 12; k++) {
        const a = (k * Math.PI) / 6;
        for (let r = 9; r < 60; r += 2) {
          const x = Math.round(rx + Math.cos(a) * r);
          const y = Math.round(47 + Math.sin(a) * r * 0.9);
          if (x >= 0 && x < bw && y > 3 && y < rail) b.set(x, y, P.amber);
        }
      }
    // Las costas: tierra de pergamino por arriba y por abajo, con sus montes y bosques.
    for (let x = 0; x < bw; x++) {
      const up = Math.round(9 + Math.sin(x * 0.07 + 1) * 5 + Math.sin(x * 0.23) * 2);
      const low = Math.round(rail - 6 - Math.sin(x * 0.06 + 3) * 5 - Math.sin(x * 0.31) * 1.6);
      for (let y = 3; y < up; y++) b.set(x, y, speck(x >> 1, y >> 1) < 0.2 ? P.tan : P.sand);
      for (let y = low; y < rail; y++) b.set(x, y, speck(x >> 1, y >> 1) < 0.2 ? P.tan : P.sand);
      b.set(x, up, P.clay);
      b.set(x, low, P.clay);
      b.set(x, up + 1, c[2]);
      b.set(x, low - 1, c[2]);
      if (x % 13 === 6 && low < rail - 6) {
        b.line(x - 2, low + 4, x, low + 2, P.rust);
        b.line(x, low + 2, x + 2, low + 4, P.rust);
      }
      if (x % 13 === 0 && low < rail - 5) b.rect(x, low + 3, 2, 2, P.leaf);
    }
    let k = 0;
    for (const s of baysOf(room, bw)) {
      const mid = Math.round((s.x0 + s.x1) / 2);
      if (s.x1 - s.x0 < 24 || s.win) continue;
      if (k++ % 2) stamp(b, mid - 12, 42, SERPENT, { m: P.leaf, l: P.lime, k: P.red });
      else stamp(b, mid - 14, 38, SHIP, { g: P.gold, w: P.white, o: P.oak });
    }
    for (const rx of roses) {
      b.ellipse(rx, 47, 7, 7, P.gold);
      b.ellipse(rx, 47, 6, 6, P.sand);
      for (let q = 0; q < 8; q++) {
        const a = (q * Math.PI) / 4;
        const r = q % 2 ? 3.4 : 6;
        b.line(
          rx,
          47,
          Math.round(rx - 0.5 + Math.cos(a) * r),
          Math.round(46.5 + Math.sin(a) * r),
          q % 2 ? P.clay : q === 6 ? P.red : c[1],
        );
      }
      b.set(rx, 47, P.lemon);
    }
    goldCornice(b, 2, bw);
    // El arrimadero son los planeros: cajones anchos con su tirador de latón y su rótulo.
    b.rect(0, rail - 3, bw, wain + 3, P.rust);
    b.hline(0, rail - 3, bw, P.gold);
    b.hline(0, rail - 2, bw, P.bark);
    for (let y = rail; y < b.h - 2; y += 4)
      for (let x = 1; x < bw; x += 22) {
        b.rect(x, y, 20, 3, P.oak);
        b.hline(x, y, 20, P.clay);
        b.hline(x + 6, y + 1, 3, P.gold);
        b.hline(x + 12, y + 1, 4, P.sand);
      }
    for (let x = 0; x < bw; x += 22) b.vline(x, rail - 1, wain + 1, P.bark);
  },
  side(b, yt, yb, room) {
    const c = tone(room);
    const y1 = yb - 21;
    for (let y = yt; y < y1; y++)
      for (let x = 0; x < b.w; x++) {
        b.set(x, y, rampAt([c[0], c[0], c[1], c[1]], (y - yt) / (y1 - yt), x, y, 0.8));
        if ((x * 2 + y) % 34 === 0 || (x * 2 - y + 600) % 34 === 0) b.set(x, y, P.amber);
      }
    goldCornice(b, yt + 2, b.w);
    b.rect(0, y1, b.w, 21, P.rust);
    b.hline(0, y1, b.w, P.gold);
    for (let y = y1 + 4; y < yb - 2; y += 5) {
      b.rect(0, y, b.w, 4, P.oak);
      b.hline(0, y, b.w, P.clay);
      for (let x = 8; x < b.w; x += 20) b.hline(x, y + 2, 4, P.gold);
    }
  },
  floor(b, room) {
    // Tarima de barco, con la rosa de los vientos de taracea.
    const c = tone(room);
    planksV(b, 0, 0, b.w, b.h, 'cubierta', [P.bark, P.rust, P.oak, P.clay], 8);
    for (const s of baysOf(room, Math.round(b.w * 0.8))) {
      if (!s.win) continue;
      const cx = (s.x0 + s.x1) / 2 / 0.8 - 26;
      const cy = b.h / 2;
      for (let y = 2; y < b.h - 2; y++)
        for (let x = Math.floor(cx - 26); x < cx + 26; x++) {
          const [dx, dy] = [(x + 0.5 - cx) / 24, (y + 0.5 - cy) / (cy - 3)];
          const r = Math.hypot(dx, dy);
          if (r > 1) continue;
          const a = ((Math.atan2(dy, dx) / Math.PI) * 4 + 8) % 1;
          const tip = 0.95 - Math.min(a, 1 - a) * 1.7;
          b.set(
            x,
            y,
            r > 0.92 ? P.gold : r > 0.84 ? c[0] : r < tip ? (a < 0.5 ? P.lemon : P.amber) : c[1],
          );
        }
    }
    frame(b, b.w, b.h, P.bark, P.gold);
  },
};

// ---------- La armería: el arsenal ----------

/** Trofeos dorados de las hornacinas: yelmo, hacha doble y corona de laurel con espada. */
const TROPHIES = [
  [
    '.....r.......',
    '....rrr......',
    '...rrrrr.....',
    '....ggg......',
    '..ggggggg....',
    '.gglggggga...',
    '.glggggggaa..',
    '.gkkkkgkkka..',
    '.gggggggaaa..',
    '..gkgkgkga...',
    '..gkgkgkga...',
    '..ggggggaa...',
    '.gggggggaaa..',
  ],
  [
    '......g......',
    '.ll...w...ll.',
    'lggl..w..lgga',
    'lgggl.w.lggga',
    'lgggggwggggga',
    'lgggggwggggga',
    'lggga.w.agg a',
    '.gga..w..aga.',
    '..a...w...a..',
    '......w......',
    '......w......',
    '......w......',
    '......g......',
  ],
  [
    '......w......',
    '......w......',
    '.f....w....f.',
    'ff....w....ff',
    'f.f...w...f.f',
    'ff....w....ff',
    'f.f...w...f.f',
    '.ff...w...ff.',
    '.f.f.ggg.f.f.',
    '..ff..o..ff..',
    '...ff.o.ff...',
    '....ffgff....',
    '.....fff.....',
  ],
];

const armeria: Finish = {
  wall(b, room, wain, seed) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    const bays = baysOf(room, bw);
    // Terciopelo en las hornacinas, con su caída.
    for (let y = 3; y < rail; y++)
      for (let x = 0; x < bw; x++)
        b.set(x, y, x % 7 === 0 ? c[0] : x % 7 === 3 && bayer(x, y) < 0.6 ? c[2] : c[1]);
    let k = 0;
    for (const s of bays) {
      if (s.win || s.x1 - s.x0 < 24) continue;
      const mid = Math.round((s.x0 + s.x1) / 2);
      stamp(b, mid - 6, 20, TROPHIES[k++ % 3]!, {
        g: P.gold,
        l: P.lemon,
        a: P.amber,
        k: P.black,
        r: P.red,
        w: P.white,
        f: P.gold,
        o: P.rust,
      });
      b.rect(mid - 8, 35, 17, 2, P.gold);
      b.hline(mid - 8, 36, 17, P.rust);
    }
    arcade(b, bays, {
      top: 3,
      spring: 21,
      rise: 12,
      ring: 3,
      fill: (x, y) => ((x * 3 + y * 5) % 23 === 0 ? P.steel : y < 6 ? P.navy : P.slate),
      stone: (q) => (q % 3 === 0 ? P.gold : q % 2 ? P.fog : P.steel),
      edge: P.black,
    });
    for (const x of edgesOf(bays)) column(b, x, 19, rail - 1, IRON, GILT);
    // Remaches de oro bajo la viga y el zócalo de planchas.
    b.hline(0, 3, bw, P.steel);
    for (let x = 2; x < bw; x += 6) b.set(x, 5, P.gold);
    stoneWall(b, 0, rail - 2, bw, wain + 2, seed, {
      ramp: [P.black, P.navy, P.slate, P.slate, P.steel],
      bw: 20,
      bh: 16,
    });
    b.hline(0, rail - 3, bw, P.lemon);
    b.hline(0, rail - 2, bw, P.amber);
    for (let x = 3; x < bw; x += 5) {
      b.set(x, rail + 1, P.fog);
      b.set(x, b.h - 3, P.fog);
    }
  },
  side(b, yt, yb, room) {
    const c = tone(room);
    for (let y = yt; y < yb; y++)
      for (let x = 0; x < b.w; x++) b.set(x, y, x % 9 === 0 ? c[0] : x % 9 === 4 ? c[2] : c[1]);
    b.rect(0, yt, b.w, 16, P.slate);
    b.hline(0, yt + 15, b.w, P.gold);
    b.hline(0, yt + 16, b.w, P.rust);
    for (let x = 3; x < b.w; x += 8) b.rect(x, yt + 8, 2, 2, P.gold);
    dado(b, yb - 20, yb, [P.navy, P.slate, P.steel]);
  },
  floor(b) {
    checker(b, 12, [P.navy, P.slate], [P.steel, P.fog]);
    for (let x = 6; x < b.w; x += 24) b.rect(x - 1, Math.round(b.h / 2) - 1, 2, 1, P.gold);
    frame(b, b.w, b.h, P.black, P.gold);
  },
};

// ---------- La forja: basalto y lava ----------

const RUNES = [
  ['#..', '##.', '#.#', '##.', '#..'],
  ['#.#', '#.#', '###', '#.#', '#.#'],
  ['.#.', '###', '.#.', '.#.', '.#.'],
  ['#.#', '.#.', '.#.', '#.#', '#.#'],
  ['##.', '#.#', '##.', '#.#', '##.'],
  ['..#', '.#.', '#..', '.#.', '..#'],
];

const forja: Finish = {
  wall(b, room, wain) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    // Columnas de basalto, de caras a tres tonos y altas a distinta altura.
    for (let x = 0; x < bw; x++) {
      const col = Math.floor(x / 6);
      const f = x % 6;
      const lift = Math.floor(speck(col, 5) * 6);
      for (let y = 3; y < b.h; y++) {
        const joint = (y + lift * 3) % 17 === 0;
        b.set(
          x,
          y,
          f === 0
            ? P.black
            : joint
              ? P.navy
              : f < 3
                ? P.slate
                : f === 3
                  ? bayer(x, y) < 0.5
                    ? P.slate
                    : P.navy
                  : P.navy,
        );
      }
    }
    // Las grietas por las que se ve la lava: bajan de la viga al canalón.
    const flow = (x0: number, y0: number, y1: number) => {
      let x = x0;
      for (let y = y0; y < y1; y++) {
        const s = speck(x0, y >> 1);
        x += s < 0.25 ? -1 : s > 0.75 ? 1 : 0;
        b.set(x - 1, y, P.wine);
        b.set(x, y, y % 5 ? P.orange : P.gold);
        b.set(x + 1, y, P.red);
        if (y % 9 === 4) b.set(x + 1, y, P.gold);
      }
    };
    const bays = baysOf(room, bw);
    for (const s of bays)
      if (!s.win && s.x1 - s.x0 > 16) flow(Math.round((s.x0 + s.x1) / 2), 15, 50);
    // El friso de runas encendidas.
    b.rect(0, 3, bw, 12, P.black);
    b.hline(0, 4, bw, P.steel);
    b.hline(0, 14, bw, P.steel);
    b.hline(0, 15, bw, P.black);
    for (let x = 3, k = 0; x < bw - 3; x += 7, k++)
      RUNES[(k * 5 + 2) % 6]!.forEach((r, j) => {
        for (let i = 0; i < 3; i++) if (r[i] === '#') b.set(x + i, 7 + j, j < 2 ? c[3] : c[2]);
      });
    // Pilares labrados con su anillo de bronce.
    for (const x of edgesOf(bays)) {
      column(b, x, 15, b.h, [P.black, P.slate, P.steel, P.fog], GILT);
      for (let y = 24; y < rail - 10; y += 8) b.rect(x - 1, y, 3, 1, c[2]);
    }
    // El canalón de lava, de lado a lado, sobre el zócalo de bronce.
    b.rect(0, rail - 9, bw, 7, P.black);
    b.hline(0, rail - 9, bw, P.steel);
    b.hline(0, rail - 3, bw, P.slate);
    for (let x = 0; x < bw; x++) {
      const w = Math.sin(x * 0.35) + Math.sin(x * 0.13 + 1);
      b.set(x, rail - 7, w > 0.6 ? P.gold : P.orange);
      b.set(x, rail - 6, w > 0 ? P.lemon : P.gold);
      b.set(x, rail - 5, w < -0.6 ? P.red : P.orange);
    }
    b.rect(0, rail - 2, bw, wain + 2, P.rust);
    b.hline(0, rail - 2, bw, P.gold);
    b.hline(0, rail - 1, bw, P.brick);
    for (let x = 0; x < bw; x += 16) {
      b.rect(x + 1, rail + 2, 14, wain - 5, P.brick);
      b.hline(x + 1, rail + 2, 14, P.amber);
      b.vline(x + 14, rail + 2, wain - 5, P.bark);
      b.line(x + 4, rail + 8, x + 8, rail + 4, P.bark);
      b.line(x + 8, rail + 4, x + 12, rail + 8, P.bark);
      b.set(x + 8, rail + 7, P.gold);
    }
    b.hline(0, b.h - 2, bw, P.bark);
  },
  side(b, yt, yb, room) {
    const c = tone(room);
    for (let x = 0; x < b.w; x++)
      for (let y = yt; y < yb; y++) {
        const f = x % 8;
        b.set(x, y, f === 0 ? P.black : (y + x * 3) % 41 === 0 ? P.navy : f < 4 ? P.slate : P.navy);
      }
    b.rect(0, yt + 4, b.w, 14, P.black);
    for (let x = 3; x < b.w; x += 10) b.rect(x, yt + 8, 4, 6, x % 20 === 3 ? c[2] : c[3]);
    const y = yb - 33;
    b.rect(0, y, b.w, 8, P.black);
    b.rect(0, y + 2, b.w, 4, P.orange);
    b.hline(0, y + 3, b.w, P.lemon);
    b.rect(0, yb - 22, b.w, 22, P.brick);
    b.hline(0, yb - 22, b.w, P.gold);
    for (let x = 0; x < b.w; x += 20) b.vline(x, yb - 20, 18, P.bark);
    b.hline(0, yb - 2, b.w, P.bark);
  },
  floor(b) {
    // Losas de hierro con la lava por las juntas.
    for (let y = 0; y < b.h; y++)
      for (let x = 0; x < b.w; x++) {
        const row = Math.floor(y / 7);
        const tx = (x + (row % 2) * 10) % 20;
        const seam = y % 7 === 0 || tx === 0;
        const hot = speck(Math.floor(x / 5), row) < 0.55;
        b.set(
          x,
          y,
          seam
            ? hot
              ? speck(x, y) < 0.4
                ? P.gold
                : P.orange
              : P.wine
            : tx === 1 || y % 7 === 1
              ? P.steel
              : (tx === 4 || tx === 17) && y % 7 === 3
                ? P.fog
                : speck(x, y) < 0.08
                  ? P.navy
                  : P.slate,
        );
      }
    frame(b, b.w, b.h, P.black, P.amber);
  },
};

// ---------- Los veteranos: el salón de tartán ----------

/** Un punto del tartán: dos anchos de banda cruzados, en sarga, con su hilo de oro. */
function tartan(x: number, y: number, [d, m, l]: Cloth): string {
  const [u, v] = [((x % 16) + 16) % 16, ((y % 16) + 16) % 16];
  if (u === 12 || v === 12) return (x + y) % 2 ? P.gold : m;
  const [a, b] = [u < 7, v < 7];
  if (a && b) return d;
  if (a || b) return (x + y) % 2 ? d : m;
  return u === 9 && v === 9 ? l : m;
}

const HOUND = [
  '.....................',
  '...kk.......kk....k..',
  '..kkkk.....kkkkkkkk..',
  'kkkkkkkkkkkkkkkk.....',
  '..kkkkkkkkkkkkkk.....',
  '...kkk....kkkkkkk....',
  '.kk..kk..kk.....kk...',
];

const veteranos: Finish = {
  wall(b, room, wain) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    const bays = baysOf(room, bw);
    for (let y = 3; y < rail; y++) for (let x = 0; x < bw; x++) b.set(x, y, tartan(x, y, c));
    // El friso de la cacería, de plata sobre roble oscuro.
    b.rect(0, 3, bw, 11, P.umber);
    b.hline(0, 3, bw, P.oak);
    b.hline(0, 13, bw, P.gold);
    b.hline(0, 14, bw, P.bark);
    for (let x = 2, k = 0; x < bw - 8; x += 25, k++)
      stamp(b, x, 5, HOUND, { k: k % 4 === 3 ? P.gold : P.tan }, true);
    // Pilastras de roble con volutas y el arrimadero de cuarterones.
    goldPanels(b, rail - 3, bw, wain + 3);
    for (const x of edgesOf(bays)) {
      column(b, x, 13, rail - 2, [P.black, P.bark, P.rust, P.oak], GILT);
      for (let y = 20; y < rail - 6; y += 6) b.set(x, y, P.gold);
    }
  },
  side(b, yt, yb, room) {
    const c = tone(room);
    for (let y = yt; y < yb; y++) for (let x = 0; x < b.w; x++) b.set(x, y, tartan(x, y, c));
    b.rect(0, yt, b.w, 17, P.umber);
    b.hline(0, yt + 16, b.w, P.gold);
    b.hline(0, yt + 17, b.w, P.bark);
    dado(b, yb - 21, yb, [P.plum, P.bark, P.oak]);
  },
  floor(b) {
    // Parqué de espiga.
    for (let y = 0; y < b.h; y++)
      for (let x = 0; x < b.w; x++) {
        const col = Math.floor(x / 8);
        const k = col % 2 ? x % 8 : 7 - (x % 8);
        const s = (((y * 2 + k) % 8) + 8) % 8;
        b.set(
          x,
          y,
          x % 8 === 0 || s === 0
            ? P.plum
            : speck(col, Math.floor((y * 2 + k) / 8)) < 0.4
              ? P.rust
              : col % 2
                ? P.bark
                : P.umber,
        );
      }
    frame(b, b.w, b.h, P.plum, P.gold);
  },
};

// ---------- El servicio: la casa de las flores ----------

/** Un ramo pintado, de los de las casas de campo: corazón, dos pájaros y flores en espejo. */
const POSY = [
  '.....l.......l.....',
  '....lgl.....lgl....',
  '.....l...r...l.....',
  '..b..k..rcr..k..b..',
  '.bbb.k.rcwcr.k.bbb.',
  'bbwb.kk.rcr.kk.bwbb',
  '.bbbb.k..r..k.bbbb.',
  '..bb..kk.k.kk..bb..',
  '...k...kkkkk...k...',
  '....k...kkk...k....',
  '.....kk..k..kk.....',
  '.......krkrk.......',
  '.......rrrrr.......',
  '........rrr........',
  '.........r.........',
];

const servicio: Finish = {
  wall(b, room, wain, seed) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    const bays = baysOf(room, bw);
    plaster(b, 0, 0, bw, rail, seed, [P.tan, P.sand, P.white, P.white, P.white]);
    let k = 0;
    for (const s of bays) {
      if (s.win || s.x1 - s.x0 < 22) continue;
      const mid = Math.round((s.x0 + s.x1) / 2);
      const [q, h] = [k % 2 ? P.ocean : c[1], k % 2 ? P.sky : c[2]];
      k++;
      stamp(b, mid - 9, 14, POSY, {
        r: q,
        c: h,
        w: P.white,
        l: P.gold,
        g: P.brick,
        b: k % 2 ? P.ocean : P.rust,
        k: P.leaf,
      });
    }
    // Guirnalda pintada bajo la viga y zócalo de tablas del color, con sus flores.
    for (let x = 0; x < bw; x++) {
      const y = 7 + Math.round(Math.sin((x / 18) * Math.PI * 2) * 2);
      b.set(x, y, P.leaf);
      if (x % 3 === 0) b.set(x, y + (x % 6 ? 1 : -1), P.forest);
      if (x % 9 === 4) {
        b.rect(x - 1, y - 1, 3, 3, x % 18 === 4 ? c[2] : P.sky);
        b.set(x, y, P.gold);
      }
    }
    planksV(b, 0, rail - 2, bw, wain + 2, seed, [c[0], c[1], c[1], c[1]], 7);
    b.rect(0, rail - 4, bw, 3, P.white);
    b.hline(0, rail - 4, bw, P.sand);
    b.hline(0, rail - 2, bw, P.tan);
    // Encaje de la repisa y margaritas en las tablas.
    for (let x = 0; x < bw; x += 4) {
      b.hline(x, rail - 1, 3, P.white);
      b.set(x + 1, rail, P.white);
    }
    for (let x = 10; x < bw; x += 21) {
      b.set(x, rail + 6, P.gold);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const)
        b.set(x + dx, rail + 6 + dy, P.white);
      b.set(x + 2, rail + 8, P.lime);
      b.set(x - 2, rail + 8, P.lime);
    }
    for (const x of edgesOf(bays)) {
      // Postes pintados, con su cinta en espiral.
      b.level = 4;
      b.rect(x - 2, 3, 4, rail - 6, P.white);
      b.vline(x + 1, 3, rail - 6, P.tan);
      for (let y = 4; y < rail - 4; y++) b.set(x - 2 + (y % 4), y, y % 8 < 4 ? c[2] : P.ocean);
      b.level = 0;
    }
  },
  side(b, yt, yb, room, seed) {
    const c = tone(room);
    plaster(b, 0, yt, b.w, ROOM_H, seed, [P.tan, P.sand, P.white, P.white, P.white]);
    b.rect(0, yt + 8, b.w, 2, P.leaf);
    for (let x = 4; x < b.w; x += 10) b.rect(x, yt + 7, 4, 4, x % 20 === 4 ? c[2] : P.sky);
    planksV(b, 0, yb - 20, b.w, 20, seed, [c[0], c[1], c[1], c[1]], 9);
    b.rect(0, yb - 23, b.w, 4, P.white);
    b.hline(0, yb - 20, b.w, P.tan);
  },
  floor(b, room) {
    // Tarima clara de pino, con una jarapa de colores a lo largo.
    const c = tone(room);
    planksV(b, 0, 0, b.w, b.h, 'pino', [P.oak, P.clay, P.tan, P.sand], 8);
    const cols = [c[1], P.white, P.ocean, P.sand, P.leaf, P.white, c[2], P.gold];
    for (let x = 8; x < b.w - 8; x++)
      for (let y = 8; y < b.h - 9; y++)
        b.set(x, y, (x + y) % 5 === 0 ? P.tan : cols[Math.floor(x / 3) % cols.length]!);
    for (const x of [7, b.w - 8]) for (let y = 8; y < b.h - 9; y += 2) b.set(x, y, P.white);
  },
};

// ---------- La despensa: el mercado ----------

/** Lo que hay en las hornacinas: hogazas, quesos, tarros, calabazas y manzanas. */
function goods(b: PixelBuffer, x: number, y: number, k: number) {
  switch (k % 6) {
    case 0:
      b.ellipse(x + 3.5, y - 2, 3.6, 2.2, P.brick);
      b.hline(x + 1, y - 4, 4, P.amber);
      b.set(x + 2, y - 3, P.gold);
      b.set(x + 4, y - 3, P.gold);
      break;
    case 1:
      b.rect(x, y - 4, 7, 4, P.gold);
      b.hline(x, y - 4, 7, P.lemon);
      b.set(x + 2, y - 2, P.amber);
      b.set(x + 5, y - 3, P.amber);
      break;
    case 2:
      for (const [i, c] of [
        [0, P.red],
        [4, P.leaf],
      ] as const) {
        b.rect(x + i, y - 5, 3, 5, c);
        b.hline(x + i, y - 6, 3, P.tan);
        b.set(x + i, y - 4, P.white);
      }
      break;
    case 3:
      b.ellipse(x + 3.5, y - 2.5, 3.6, 2.8, P.orange);
      b.vline(x + 3, y - 5, 5, P.brick);
      b.set(x + 1, y - 4, P.gold);
      b.set(x + 3, y - 6, P.leaf);
      break;
    case 4:
      for (const [i, j] of [
        [0, 2],
        [3, 2],
        [5, 2],
        [1, 4],
        [4, 4],
      ] as const) {
        b.rect(x + i, y - j, 2, 2, j === 4 ? P.red : P.wine);
        b.set(x + i, y - j, P.coral);
      }
      break;
    default:
      b.rect(x + 1, y - 6, 5, 6, P.clay);
      b.vline(x + 1, y - 6, 6, P.tan);
      b.hline(x + 1, y - 7, 5, P.white);
      b.hline(x + 2, y - 3, 3, P.white);
  }
}

const despensa: Finish = {
  wall(b, room, wain, seed) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    const bays = baysOf(room, bw);
    stoneWall(b, 0, 0, bw, rail, seed, {
      ramp: [P.umber, P.cocoa, P.mocha, P.clay, P.clay],
      bw: 6,
      bh: 3,
    });
    // Las hornacinas con sus dos baldas, llenas.
    let k = 1;
    for (const s of bays) {
      if (s.win || s.x1 - s.x0 < 24) continue;
      const [x0, x1] = [s.x0 + 5, s.x1 - 4];
      b.rect(x0, 20, x1 - x0, 36, P.umber);
      b.hline(x0, 20, x1 - x0, P.plum);
      b.vline(x0, 20, 36, P.plum);
      for (const y of [32, 44, 55]) {
        b.hline(x0, y, x1 - x0, P.tan);
        b.hline(x0, y + 1, x1 - x0, P.plum);
        for (let x = x0 + 2; x + 8 <= x1; x += 9) goods(b, x, y, k++ * 5 + (y >> 3));
      }
    }
    // La bóveda tabicada: el ladrillo en espiga y las nervaduras claras.
    arcade(b, bays, {
      top: 3,
      spring: 22,
      rise: 13,
      ring: 2,
      fill: (x, y) => {
        const s = (x + (Math.floor(y / 3) % 2 ? y : -y) + 300) % 6;
        return s === 0 ? P.rust : (x + y * 2) % 11 < 3 ? P.amber : P.brick;
      },
      stone: (q) => (q % 2 ? P.sand : P.white),
      edge: P.rust,
    });
    // Ristras de ajos, guindillas y laurel de columna a columna.
    for (const s of bays) {
      if (s.x1 - s.x0 < 24) continue;
      for (let x = s.x0 + 3; x < s.x1 - 2; x++) {
        const u = (x - s.x0 - 3) / (s.x1 - s.x0 - 6);
        const y = 6 + Math.round(12 * u * (1 - u));
        b.set(x, y, P.forest);
        const q = (x - s.x0) % 8;
        if (q === 1) b.rect(x, y, 2, 2, P.white);
        else if (q === 4) b.vline(x, y, 3, P.red);
        else if (q === 6) b.set(x, y + 1, P.lime);
      }
    }
    talavera(b, rail, b.h, bw, c);
    b.hline(0, rail - 2, bw, P.white);
    b.hline(0, rail - 1, bw, c[0]);
    for (const x of edgesOf(bays)) column(b, x, 20, rail - 1, SANDY, [c[0], c[1], c[2], c[3]]);
  },
  side(b, yt, yb, room, seed) {
    const c = tone(room);
    stoneWall(b, 0, yt, b.w, ROOM_H, seed, {
      ramp: [P.umber, P.cocoa, P.mocha, P.clay, P.clay],
      bw: 8,
      bh: 4,
    });
    b.rect(0, yt, b.w, 14, P.brick);
    for (let x = 0; x < b.w; x += 4) b.line(x, yt + 13, x + 6, yt, P.rust);
    b.hline(0, yt + 14, b.w, P.sand);
    const y = yb - 20;
    b.rect(0, y, b.w, 20, P.white);
    b.hline(0, y, b.w, c[3]);
    b.hline(0, y + 1, b.w, c[0]);
    b.rect(0, y + 5, b.w, 9, c[2]);
    for (let x = 3; x < b.w; x += 10) b.rect(x, y + 8, 4, 3, P.white);
    b.hline(0, yb - 1, b.w, c[0]);
  },
  floor(b, room) {
    // Barro cocido en espiga, con olambrillas del color.
    const c = tone(room);
    for (let y = 0; y < b.h; y++)
      for (let x = 0; x < b.w; x++) {
        const [tx, ty] = [x % 14, (y * 2) % 14];
        const tile = tx > 10 && ty > 10;
        const edge = tx === 0 || ty === 0 || tx === 10 || ty === 10;
        b.set(
          x,
          y,
          tile
            ? (tx + ty) % 2
              ? c[1]
              : P.white
            : edge
              ? P.rust
              : speck(Math.floor(x / 14), Math.floor(y / 7)) < 0.4
                ? P.amber
                : P.clay,
        );
      }
    frame(b, b.w, b.h, P.rust, c[3]);
  },
};

// ---------- La sastrería: seda y carretes ----------

/** Los colores de los carretes, en arco iris. */
const THREADS: [string, string][] = [
  [P.wine, P.red],
  [P.brick, P.orange],
  [P.amber, P.gold],
  [P.gold, P.lemon],
  [P.forest, P.leaf],
  [P.leaf, P.lime],
  [P.ocean, P.sky],
  [P.navy, P.ocean],
  [P.grape, P.rose],
  [P.rose, P.coral],
];

const sastreria: Finish = {
  wall(b, room, wain) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    const bays = baysOf(room, bw);
    // Seda capitoné: rombos mullidos con su botón de oro.
    for (let y = 3; y < rail; y++)
      for (let x = 0; x < bw; x++) {
        const u = (((x + y) % 12) + 12) % 12;
        const v = (((x - y) % 12) + 12) % 12;
        const seam = u === 0 || v === 0;
        const puff = Math.hypot(u - 4, v - 8) / 8;
        b.set(x, y, seam ? c[0] : puff < 0.42 ? c[2] : puff < 0.62 && (x + y) % 2 ? c[2] : c[1]);
      }
    for (let y = 6; y < rail - 4; y += 6)
      for (let x = (y / 6) % 2 ? 6 : 0; x < bw; x += 12) {
        b.set(x, y, P.lemon);
        b.set(x, y + 1, P.amber);
      }
    // La repisa de los carretes, de lado a lado, en arco iris.
    b.rect(0, 3, bw, 10, P.plum);
    b.hline(0, 3, bw, P.gold);
    for (let x = 1, k = 0; x < bw - 3; x += 5, k++) {
      const [d, l] = THREADS[k % THREADS.length]!;
      b.hline(x, 5, 4, P.sand);
      b.rect(x, 6, 4, 5, d);
      b.vline(x, 6, 5, l);
      b.set(x + 1, 7, l);
      b.set(x + 1, 9, l);
      b.hline(x, 11, 4, P.tan);
    }
    b.hline(0, 12, bw, P.gold);
    b.hline(0, 13, bw, P.amber);
    b.hline(0, 14, bw, c[0]);
    // Boiserie blanca con filetes de oro.
    b.rect(0, rail - 3, bw, wain + 3, P.white);
    b.hline(0, rail - 3, bw, P.gold);
    b.hline(0, rail - 2, bw, P.amber);
    b.hline(0, b.h - 1, bw, P.fog);
    for (let x = 2; x + 14 <= bw; x += 18) {
      frameBox(b, x, rail + 1, 14, wain - 4, P.gold, P.mist);
      b.set(x + 7, rail + 5, c[2]);
      b.set(x + 6, rail + 6, P.leaf);
      b.set(x + 8, rail + 6, P.leaf);
    }
    for (const x of edgesOf(bays)) column(b, x, 13, rail - 1, PALE, GILT);
  },
  side(b, yt, yb, room) {
    const c = tone(room);
    for (let y = yt; y < yb; y++)
      for (let x = 0; x < b.w; x++) {
        const seam = (x + y) % 15 === 0 || (((x - y) % 15) + 15) % 15 === 0;
        b.set(x, y, seam ? c[0] : (x + y) % 15 < 8 ? c[2] : c[1]);
      }
    b.rect(0, yt, b.w, 15, P.plum);
    for (let x = 1, k = 0; x < b.w; x += 7, k++) b.rect(x, yt + 7, 5, 6, THREADS[k % 10]![1]);
    b.hline(0, yt + 14, b.w, P.gold);
    b.rect(0, yb - 21, b.w, 21, P.white);
    b.hline(0, yb - 21, b.w, P.gold);
    b.hline(0, yb - 20, b.w, P.amber);
    b.hline(0, yb - 15, b.w, P.gold);
    b.hline(0, yb - 5, b.w, P.gold);
    b.hline(0, yb - 1, b.w, P.fog);
  },
  floor(b, room) {
    // Parqué claro en cuadros y, alrededor, la cinta de medir.
    const c = tone(room);
    for (let y = 0; y < b.h; y++)
      for (let x = 0; x < b.w; x++) {
        const alt = (Math.floor(x / 12) + Math.floor(y / 6)) % 2;
        const line = alt ? x % 3 === 0 : (y * 2) % 4 === 0;
        b.set(x, y, x % 12 === 0 || y % 6 === 0 ? P.rust : line ? P.clay : alt ? P.tan : P.oak);
      }
    for (let x = 0; x < b.w; x++)
      for (const y0 of [2, b.h - 5]) {
        b.vline(x, y0, 3, P.lemon);
        if (x % 4 === 0) b.vline(x, y0, x % 20 === 0 ? 3 : 2, P.black);
      }
    frame(b, b.w, b.h, c[0], P.gold);
  },
};

/** Un recuadro hundido: el filete `l` por dentro y la sombra `d`. */
function frameBox(
  b: PixelBuffer,
  x: number,
  y: number,
  w: number,
  h: number,
  l: string,
  d: string,
) {
  b.rect(x, y, w, h, d);
  b.hline(x, y, w, l);
  b.hline(x, y + h - 1, w, l);
  b.vline(x, y, h, l);
  b.vline(x + w - 1, y, h, l);
}

// ---------- La alquimia: tubos y círculos ----------

/** Un círculo de transmutación de radio `r`, con el triángulo y los astros. */
export function sigil(b: PixelBuffer, cx: number, cy: number, r: number, k: number, ink: string) {
  const ring = (q: number, dash: number, c: string) => {
    const n = Math.round(q * 8);
    for (let i = 0; i < n; i++) {
      if (dash && i % dash === 0) continue;
      const a = (i / n) * Math.PI * 2;
      b.set(Math.round(cx + Math.cos(a) * q), Math.round(cy + Math.sin(a) * q), c);
    }
  };
  ring(r, 0, ink);
  ring(r - 2, 4, P.amber);
  const pts = [0, 1, 2].map((i) => {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 3 + (k % 2 ? Math.PI : 0);
    return [
      Math.round(cx + Math.cos(a) * (r - 1)),
      Math.round(cy + Math.sin(a) * (r - 1)),
    ] as const;
  });
  pts.forEach(([x, y], i) => {
    const [u, v] = pts[(i + 1) % 3]!;
    b.line(x, y, u, v, ink);
  });
  ring(r * 0.36, 0, P.gold);
  b.set(cx, cy, P.lemon);
}

const alquimia: Finish = {
  wall(b, room, wain) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    const bays = baysOf(room, bw);
    // Azulejo negro en rombos, con brillos violeta que suben de los fuegos.
    for (let y = 3; y < rail; y++)
      for (let x = 0; x < bw; x++) {
        const row = Math.floor(y / 6);
        const tx = (x + (row % 2) * 5) % 10;
        const edge = tx === 0 || y % 6 === 0;
        const t = (y - 20) / 60;
        b.set(
          x,
          y,
          edge ? P.black : tx === 1 || y % 6 === 1 ? P.grape : bayer(x, y) < t ? P.grape : P.plum,
        );
      }
    let k = 0;
    for (const s of bays) {
      if (s.win || s.x1 - s.x0 < 26) continue;
      const mid = Math.round((s.x0 + s.x1) / 2);
      // Detrás de los estantes, el círculo de oro.
      sigil(b, mid, 40, 14, k++, c[3]);
    }
    // Las cañerías de vidrio que recorren la sala, con el líquido encendido y sus burbujas.
    const pipe = (y: number, [d, m, l]: readonly string[]) => {
      b.hline(0, y, bw, P.mist);
      b.hline(0, y + 1, bw, l!);
      b.hline(0, y + 2, bw, m!);
      b.hline(0, y + 3, bw, d!);
      for (let x = 3; x < bw; x += 11) b.set(x, y + 1, P.white);
      for (let x = 9; x < bw; x += 27) {
        b.rect(x, y - 1, 3, 6, P.amber);
        b.vline(x, y - 1, 6, P.gold);
      }
    };
    pipe(9, c);
    pipe(rail - 9, TINTS.mar.ramp);
    // Los bajantes, de espiral, junto a cada columna.
    for (const x of edgesOf(bays)) {
      column(b, x, 3, rail - 1, [P.black, P.slate, P.steel, P.fog], GILT);
      for (let y = 13; y < rail - 9; y++) {
        const dx = Math.round(Math.sin(y * 0.7) * 3);
        b.set(x + dx, y, dx > 0 ? c[3] : c[2]);
        if (Math.abs(dx) < 2) b.set(x + dx + 1, y, c[1]);
      }
    }
    // Los siete metales, en medallones, y el zócalo de cobre.
    for (let x = 5, q = 0; x < bw - 3; x += 10, q++) {
      b.rect(x - 1, 4, 3, 3, [P.gold, P.white, P.brick, P.steel, P.fog, P.lime, P.rose][q % 7]!);
      b.set(x, 5, P.black);
    }
    b.rect(0, rail - 3, bw, wain + 3, P.black);
    b.hline(0, rail - 3, bw, P.gold);
    b.hline(0, rail - 2, bw, P.rust);
    for (let x = 0; x < bw; x += 12) {
      b.rect(x + 1, rail, 10, wain - 3, P.navy);
      b.hline(x + 1, rail, 10, P.slate);
      b.line(x + 2, rail + 5, x + 6, rail + 2, c[1]);
      b.line(x + 6, rail + 2, x + 10, rail + 5, c[1]);
      b.line(x + 2, rail + 5, x + 6, rail + 8, c[1]);
      b.line(x + 6, rail + 8, x + 10, rail + 5, c[1]);
      b.set(x + 6, rail + 5, c[3]);
    }
  },
  side(b, yt, yb, room) {
    const c = tone(room);
    for (let y = yt; y < yb; y++)
      for (let x = 0; x < b.w; x++) {
        const row = Math.floor(y / 8);
        const edge = (x + (row % 2) * 6) % 12 === 0 || y % 8 === 0;
        b.set(x, y, edge ? P.black : bayer(x, y) < (y - yt - 30) / 70 ? P.grape : P.plum);
      }
    for (const [y, r] of [
      [yt + 11, c],
      [yb - 30, TINTS.mar.ramp],
    ] as const) {
      b.hline(0, y, b.w, P.mist);
      b.rect(0, y + 1, b.w, 2, r[3]);
      b.rect(0, y + 3, b.w, 2, r[2]);
      for (let x = 10; x < b.w; x += 26) b.rect(x, y - 1, 4, 7, P.gold);
    }
    dado(b, yb - 21, yb, [P.black, P.navy, P.slate]);
  },
  floor(b, room) {
    // Baldosa negra con el círculo encendido delante del tramo del alambique.
    const c = tone(room);
    checker(b, 10, [P.ebony, P.plum], [P.plum, P.bark]);
    const n = Math.max(1, Math.round(b.w / 120));
    for (let k = 0; k < n; k++) {
      const cx = (b.w * (k + 0.5)) / n;
      const cy = b.h / 2 - 0.5;
      const [rx, ry] = [30, cy - 3];
      const put = (a: number, r: number, q: string) =>
        b.set(Math.round(cx + Math.cos(a) * rx * r), Math.round(cy + Math.sin(a) * ry * r), q);
      for (let i = 0; i < 260; i++) {
        const a = (i / 260) * Math.PI * 2;
        put(a, 1, c[3]);
        put(a, 0.97, c[2]);
        put(a, 0.76, c[2]);
        put(a, 0.3, P.gold);
        if (i % 13 < 4) put(a, 0.87, P.gold);
      }
      for (let i = 0; i < 6; i++) {
        const [a, d] = [(i * Math.PI) / 3, ((i + 2) * Math.PI) / 3];
        b.line(
          Math.round(cx + Math.cos(a) * rx * 0.76),
          Math.round(cy + Math.sin(a) * ry * 0.76),
          Math.round(cx + Math.cos(d) * rx * 0.76),
          Math.round(cy + Math.sin(d) * ry * 0.76),
          i % 2 ? c[2] : c[3],
        );
      }
    }
    frame(b, b.w, b.h, P.black, P.gold);
  },
};

// ---------- El pintor: el fresco a medio acabar ----------

const CASTLE = [
  '....r.......r....',
  '....rr......rr...',
  '....s.......s....',
  '...sss..s..sss...',
  '...sds.sss.sds...',
  '...ssssssssssss..',
  '...sssssdsssss...',
  '...sssssdsssss...',
];

const pintor: Finish = {
  wall(b, room, wain, seed) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    // El yeso fresco, con la cuadrícula del dibujo.
    plaster(b, 0, 0, bw, rail, seed, [P.tan, P.sand, P.white, P.white, P.white]);
    for (let x = 0; x < bw; x += 9) for (let y = 14; y < rail; y += 2) b.set(x, y, P.tan);
    for (let y = 14; y < rail; y += 9) for (let x = 0; x < bw; x += 2) b.set(x, y, P.tan);
    const far = (x: number) => 41 + Math.round(Math.sin(x * 0.09) * 5 + Math.sin(x * 0.2 + 1) * 2);
    const near = (x: number) => 50 + Math.round(Math.sin(x * 0.06 + 2) * 3);
    // Hasta dónde ha llegado la brocha en cada fila: un borde de brochazos.
    const end = Math.round(bw * 0.64);
    const edge = (y: number) => end + Math.round(speck(y >> 1, 9) * 14 - 7 - (y - 30) * 0.25);
    for (let y = 14; y < rail; y++)
      for (let x = 0; x < bw; x++) {
        const wet = x < edge(y);
        const [f, n] = [far(x), near(x)];
        if (!wet) {
          // Lo que falta, a carboncillo.
          if (y === f || y === n) b.set(x, y, P.steel);
          else if (y > n && (x + y) % 7 === 0) b.set(x, y, P.fog);
          continue;
        }
        const t = (y - 14) / 30;
        let q = rampAt([c[1], c[2], P.rose, P.coral, P.gold, P.lemon], t, x, y, 0.9);
        if (y >= f) q = bayer(x, y) < (y - f) / 14 ? P.grape : P.rose;
        if (y >= n) q = bayer(x, y) < (y - n) / 10 ? P.leaf : P.forest;
        b.set(x, y, q);
      }
    // El arco iris, el sol y el castillo en su colina; y el mismo castillo, a lápiz, más allá.
    const sun = Math.round(end * 0.45);
    b.ellipse(sun, 36, 5, 5, (x, y) => (y < far(x) ? P.white : b.get(x, y)));
    [P.red, P.orange, P.lemon, P.lime, P.sky, P.grape].forEach((q, i) => {
      for (let a = 0; a < 200; a++) {
        const t = Math.PI + (a / 200) * Math.PI;
        const x = Math.round(end * 0.5 + Math.cos(t) * (end * 0.42 - i));
        const y = Math.round(48 + Math.sin(t) * (31 - i));
        if (y > 14 && x > 0 && x < edge(y) && y < far(x)) b.set(x, y, q);
      }
    });
    const castle = (x: number, d: string, l: string, r: string) =>
      stamp(b, x, near(x + 8) - 8, CASTLE, { s: l, d, r });
    castle(Math.round(end * 0.16), P.plum, P.sand, P.red);
    if (bw - end > 24) castle(end + 6, P.steel, P.mist, P.steel);
    // Las muestras de todos los colores, de lado a lado bajo la viga.
    b.rect(0, 3, bw, 11, P.white);
    b.hline(0, 13, bw, P.gold);
    b.hline(0, 14, bw, P.amber);
    for (let x = 2, k = 0; x < bw - 6; x += 9, k++) {
      const r = TINTS[TINT_IDS[k % TINT_IDS.length]!].ramp;
      b.rect(x, 5, 7, 7, r[1]);
      b.rect(x, 5, 7, 3, r[2]);
      b.hline(x, 5, 7, r[3]);
      b.vline(x + 6, 5, 7, r[0]);
    }
    // El arrimadero de tablas claras, con chorreones de pintura.
    planksV(b, 0, rail - 2, bw, wain + 2, seed, [P.oak, P.clay, P.tan, P.sand], 8);
    b.hline(0, rail - 3, bw, P.white);
    b.hline(0, rail - 2, bw, P.clay);
    for (let x = 3; x < bw; x += 6) {
      const k = Math.floor(speck(x, 4) * TINT_IDS.length);
      const r = TINTS[TINT_IDS[k]!].ramp;
      const h = 2 + Math.floor(speck(x, 8) * 8);
      b.rect(x, rail - 3, 2, h, r[2]);
      b.set(x, rail - 3 + h, r[1]);
      b.set(x, rail - 3, r[3]);
    }
  },
  side(b, yt, yb, room, seed) {
    const c = tone(room);
    plaster(b, 0, yt, b.w, ROOM_H, seed, [P.tan, P.sand, P.white, P.white, P.white]);
    for (let k = 0; k < 7; k++) {
      // Brochazos de prueba, de cada color.
      const r = k === 0 ? c : TINTS[TINT_IDS[k % TINT_IDS.length]!].ramp;
      const y = yt + 20 + k * 6;
      const w = 20 + Math.floor(speck(k, 2) * 26);
      b.rect(6, y, w, 4, r[2]);
      b.hline(6, y, w - 3, r[3]);
      for (let i = 0; i < 6; i++) b.set(6 + w + i, y + (i % 4), r[2]);
    }
    planksV(b, 0, yb - 20, b.w, 20, seed, [P.oak, P.clay, P.tan, P.sand], 10);
    b.hline(0, yb - 21, b.w, P.white);
    for (let x = 4; x < b.w; x += 9)
      b.vline(x, yb - 20, 4 + (x % 7), TINTS[TINT_IDS[(x >> 1) % TINT_IDS.length]!].ramp[2]);
  },
  floor(b) {
    planksV(b, 0, 0, b.w, b.h, 'estudio', [P.oak, P.clay, P.tan, P.sand], 8);
    frame(b, b.w, b.h, P.rust, P.clay);
  },
};

// ---------- El almacén: el gran depósito ----------

const almacen: Finish = {
  wall(b, room, wain, seed) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    const bays = baysOf(room, bw);
    // Ladrillo visto, y al fondo de cada nave, las baldas llenas en penumbra.
    stoneWall(b, 0, 0, bw, b.h, seed, {
      ramp: [P.plum, P.bark, P.rust, P.rust, P.brick],
      bw: 7,
      bh: 4,
    });
    for (const s of bays) {
      if (s.x1 - s.x0 < 20) continue;
      const [x0, x1] = [s.x0 + 3, s.x1 - 3];
      b.rect(x0, 12, x1 - x0, rail - 12, P.black);
      for (let y = 24, r = 0; y <= rail; y += 11, r++) {
        for (let x = x0 + 1, k = 0; x < x1 - 4; k++) {
          const v = speck(x, y);
          const w = 5 + Math.floor(v * 4);
          const h = 5 + Math.floor(speck(y, x) * 4);
          if (x + w > x1 - 1) break;
          const crate = v < 0.6;
          const [d, m, l] = crate ? [P.plum, P.umber, P.rust] : [P.ebony, P.slate, P.steel];
          b.rect(x, y - h, w, h, m);
          b.hline(x, y - h, w, l);
          b.vline(x + w - 1, y - h, h, d);
          if (crate) b.line(x, y - 1, x + w - 1, y - h + 1, d);
          x += w + 1;
        }
        b.hline(x0, y, x1 - x0, P.oak);
        b.hline(x0, y + 1, x1 - x0, P.plum);
      }
    }
    // Los arcos de hierro roblonado.
    arcade(b, bays, {
      top: 3,
      spring: 24,
      rise: 11,
      ring: 3,
      fill: (x, y) => ((x - y + 300) % 7 === 0 || (x + y) % 7 === 0 ? P.steel : P.navy),
      stone: (q) => (q % 2 ? P.steel : P.fog),
      edge: P.black,
    });
    for (const x of edgesOf(bays)) {
      column(b, x, 22, rail + 2, IRON, GILT);
      for (let y = 28; y < rail; y += 5) b.set(x, y, P.gold);
    }
    // El raíl del polipasto, de lado a lado, y las chapas numeradas del color.
    b.rect(0, 3, bw, 4, P.slate);
    b.hline(0, 3, bw, P.fog);
    b.hline(0, 6, bw, P.navy);
    for (let x = 3; x < bw; x += 6) b.set(x, 4, P.gold);
    let k = 1;
    for (const s of bays) {
      if (s.x1 - s.x0 < 20) continue;
      const mid = Math.round((s.x0 + s.x1) / 2);
      b.rect(mid - 5, 7, 11, 8, c[2]);
      frameBox(b, mid - 5, 7, 11, 8, P.gold, c[1]);
      for (let q = 0; q < Math.min(4, k); q++) b.vline(mid - 3 + q * 2, 9, 4, c[3]);
      k++;
    }
    b.rect(0, rail, bw, wain, P.slate);
    b.hline(0, rail, bw, P.fog);
    b.hline(0, rail + 1, bw, P.navy);
    // Franjas de aviso en el zócalo, del color de la sala.
    for (let y = rail + 4; y < rail + 9; y++)
      for (let x = 0; x < bw; x++) b.set(x, y, (x + y) % 8 < 4 ? c[2] : P.black);
    b.hline(0, b.h - 1, bw, P.black);
  },
  side(b, yt, yb, room, seed) {
    const c = tone(room);
    stoneWall(b, 0, yt, b.w, ROOM_H, seed, {
      ramp: [P.plum, P.bark, P.rust, P.rust, P.brick],
      bw: 9,
      bh: 5,
    });
    for (const x of [6, 44]) {
      b.rect(x, yt, 7, ROOM_H, P.slate);
      b.vline(x, yt, ROOM_H, P.fog);
      b.vline(x + 6, yt, ROOM_H, P.navy);
      for (let y = yt + 4; y < yb; y += 7) b.set(x + 3, y, P.gold);
    }
    b.rect(0, yt + 3, b.w, 6, P.steel);
    b.hline(0, yt + 3, b.w, P.mist);
    b.rect(0, yb - 18, b.w, 18, P.slate);
    b.hline(0, yb - 18, b.w, P.fog);
    for (let y = yb - 13; y < yb - 6; y++)
      for (let x = 0; x < b.w; x++) b.set(x, y, (x + y) % 12 < 6 ? c[2] : P.black);
  },
  floor(b) {
    // Losas gastadas con los raíles de la vagoneta.
    stoneWall(b, 0, 0, b.w, b.h, 'deposito', {
      ramp: [P.navy, P.slate, P.steel, P.steel, P.fog],
      bw: 18,
      bh: 7,
    });
    for (let x = 0; x < b.w; x += 9) b.rect(x, 7, 4, b.h - 14, P.umber);
    for (const y of [9, b.h - 11]) {
      b.hline(0, y, b.w, P.mist);
      b.hline(0, y + 1, b.w, P.slate);
    }
    frame(b, b.w, b.h, P.navy, P.amber);
  },
};

export const LAST: Partial<Record<RoomType, Finish>> = {
  recibidor,
  enfermeria,
  capilla,
  mapas,
  armeria,
  forja,
  veteranos,
  servicio,
  despensa,
  sastreria,
  alquimia,
  pintor,
  almacen,
};
