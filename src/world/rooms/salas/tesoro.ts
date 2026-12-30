/**
 * Arte de la cámara del tesoro: guarda el oro del gremio y no tiene ventanas. En el primer
 * hueco, la puerta de la caja fuerte empotrada en la pared, que es su cerradura: de tablas con
 * un candado (nivel 1), de hierro con cerrojos (2) y redonda con su rueda (3). Delante y en los
 * demás huecos, arcones, sacos de monedas y montones de oro que crecen con el nivel; en el 3,
 * un ídolo de oro en su peana. El oro da su brillo. Sin armería, el equipo sin dueño también se
 * guarda aquí, en arcones.
 */
import { P } from '../../../art/palette';
import { PixelBuffer } from '../../../art/pixel';
import type { Room } from '../../../core/model';
import * as Prop from '../../props';
import type { SalonLook } from '../salon';
import { gearChests } from './equipo';
import {
  emits,
  mound,
  thick,
  GOLD,
  WALL,
  FREE,
  WIN_HALF,
  W,
  at,
  bx,
  cellsOf,
  row,
  stretchesOf,
  type Glow,
  type RoomArt,
  type Thing,
  type WallCtx,
} from './kit';
import { tone } from './maestras-kit';
import * as Grand from './maestras-muebles';
import { candleOn, sack, web } from './piezas';
import { alfombraLarga, pintura } from './telas';
import type { Cloth } from './tintes';

const SHINE = (r: number, power = 0.5): Glow => ({
  dy: 4,
  r,
  color: GOLD,
  power,
  flicker: 0.05,
});

// ---------- Piezas ----------

/** La puerta de la caja fuerte, empotrada en la pared (en el fondo): su cerradura es el nivel. */
function vaultDoor(level: number): PixelBuffer {
  return Prop.piece(26, 30, (p) => {
    // Marco de piedra.
    p.rect(0, 0, 26, 30, P.slate);
    p.rect(1, 1, 24, 28, P.steel);
    p.hline(1, 1, 24, P.fog);
    if (level >= 4) {
      // La de la cámara acorazada: de latón, con aro de oro, la rueda de seis radios y una gema.
      p.rect(2, 2, 22, 26, P.black);
      p.ellipse(13, 15, 11, 11, P.amber);
      p.ellipse(13, 15, 10, 10, P.gold);
      p.ellipse(13, 15, 8, 8, P.steel);
      p.ellipse(12, 14, 6, 6, P.fog);
      for (let a = 0; a < 6; a++) {
        const t = (a / 6) * Math.PI * 2;
        p.line(13, 15, Math.round(13 + Math.cos(t) * 6), Math.round(15 + Math.sin(t) * 6), P.amber);
      }
      for (let a = 0; a < 16; a++) {
        const t = (a / 16) * Math.PI * 2;
        p.set(Math.round(13 + Math.cos(t) * 9.5), Math.round(15 + Math.sin(t) * 9.5), P.lemon);
      }
      p.ellipse(13, 15, 2, 2, P.cyan);
      p.set(12, 14, P.white);
      return;
    }
    if (level >= 3) {
      // Redonda, con remaches dorados, la rueda y los cerrojos.
      p.rect(2, 2, 22, 26, P.black);
      p.ellipse(13, 15, 11, 11, P.slate);
      p.ellipse(13, 15, 10, 10, P.steel);
      p.ellipse(12, 14, 7, 7, P.fog);
      for (let a = 0; a < 12; a++) {
        const t = (a / 12) * Math.PI * 2;
        p.set(Math.round(13 + Math.cos(t) * 9.5), Math.round(15 + Math.sin(t) * 9.5), P.gold);
      }
      p.line(9, 11, 17, 19, P.slate);
      p.line(17, 11, 9, 19, P.slate);
      p.hline(8, 15, 11, P.slate);
      p.vline(13, 10, 11, P.slate);
      p.ellipse(13, 15, 2, 2, P.gold);
      p.set(12, 14, P.lemon);
      return;
    }
    if (level >= 2) {
      // De hierro, con remaches, dos cerrojos y una cerradura grande.
      p.rect(3, 3, 20, 24, P.slate);
      p.rect(4, 4, 18, 22, P.steel);
      for (let y = 6; y < 26; y += 5) for (const x of [5, 20]) p.set(x, y, P.mist);
      for (const y of [8, 20]) {
        p.rect(14, y, 9, 2, P.navy);
        p.hline(14, y, 9, P.fog);
      }
      p.rect(8, 11, 6, 8, P.gold);
      p.rect(9, 12, 4, 6, P.orange);
      p.rect(10, 13, 2, 3, P.black);
      p.set(10, 16, P.black);
      return;
    }
    // De tablas con dos herrajes y un candado.
    p.rect(3, 3, 20, 24, W[3]!);
    for (let x = 3; x < 23; x += 4) p.vline(x, 3, 24, W[2]!);
    for (const y of [7, 21]) {
      p.hline(3, y, 20, P.slate);
      p.hline(3, y + 1, 20, P.navy);
    }
    p.rect(16, 13, 4, 2, P.slate);
    p.ellipse(18, 17, 2.5, 2, P.steel);
    p.set(18, 17, P.black);
  });
}

/**
 * Montón de monedas: un cerro de perfil irregular (no una media luna), con la luz arriba a la
 * izquierda y la sombra abajo a la derecha, cubierto de monedas sueltas (cada una, un óvalo con
 * su brillo y su canto), alguna de pie, gemas en los grandes y monedas rodadas al pie. `amount`
 * (0–1) dice lo grande que es; `seed`, que no salgan todos iguales.
 */
export function goldPile(amount: number, wide = 1, seed = 0): PixelBuffer {
  const a = Math.max(0, Math.min(1, amount));
  const w = Math.round((14 + a * 16) * wide);
  const h = Math.round(3 + a * 13 * Math.min(1.4, wide));
  const rnd = (() => {
    let n = (seed * 9301 + Math.round(a * 1000) * 49297 + w * 233) % 233280;
    return () => (n = (n * 9301 + 49297) % 233280) / 233280;
  })();
  const W = w + 8;
  return Prop.piece(W, h + 4, (p) => {
    const cx = W / 2;
    const base = h + 1;
    // El perfil: un cerro con dos o tres jorobas (no una elipse).
    const bumps = [0, 1, 2].map(() => ({ x: (rnd() - 0.5) * w * 0.5, k: 0.15 + rnd() * 0.2 }));
    const raw = (x: number) => {
      const u = (x - cx) / (w / 2);
      if (Math.abs(u) >= 1) return 0;
      let v = Math.pow(1 - u * u, 0.65);
      for (const b of bumps)
        v += b.k * Math.exp(-(((x - cx - b.x) / (w * 0.18)) ** 2)) * (1 - u * u);
      return v;
    };
    // Que la cumbre llegue justo arriba (sin meseta).
    let peak = 0;
    for (let x = 0; x < W; x++) peak = Math.max(peak, raw(x));
    const topAt = (x: number) => base - (raw(x) / peak) * h;
    const RAMP = [P.brick, P.amber, P.orange, P.gold, P.gold, P.lemon];
    for (let x = 0; x < W; x++) {
      const t = topAt(x);
      for (let y = Math.ceil(t); y <= base; y++) {
        // La luz: más arriba y más a la izquierda, más clara; con trama en el paso.
        const lit = 0.6 - ((x - cx) / w) * 1.1 - ((y - t) / (h + 1)) * 0.45;
        const d = ((x * 7 + y * 13) % 5) / 5 - 0.4;
        let i = Math.round((lit + d * 0.2) * 4 + 1.6);
        // El borde de la derecha y el de abajo, en sombra (le da bulto).
        if (y >= base - 1 || x > cx + w * 0.38) i -= 1;
        i = Math.max(0, Math.min(RAMP.length - 1, i));
        p.set(x, y, RAMP[i]!);
      }
    }
    // Las monedas sueltas por encima: de atrás adelante, más brillantes arriba a la izquierda.
    const coins: [number, number][] = [];
    for (let i = 0; i < Math.round(w * h * 0.07) + 3; i++) {
      const x = Math.round(cx + (rnd() - 0.5) * w * 0.95);
      const t = topAt(x);
      if (t >= base - 1) continue;
      coins.push([x, Math.round(t + rnd() * (base - t - 1))]);
    }
    coins.sort((c, d) => c[1] - d[1]);
    for (const [x, y] of coins) {
      const lit = x < cx + w * 0.1 && y < base - h * 0.35;
      if (rnd() < 0.12) {
        // De canto: una rayita de pie.
        p.vline(x, y - 1, 2, lit ? P.lemon : P.gold);
        p.set(x + 1, y, P.amber);
        continue;
      }
      p.hline(x - 1, y, 3, lit ? P.lemon : P.gold);
      p.set(x - 1, y, lit ? P.gold : P.orange);
      p.hline(x - 1, y + 1, 3, P.amber);
      if (lit && rnd() < 0.4) p.set(x, y, P.white);
    }
    // Gemas en los montones grandes.
    if (a > 0.5)
      for (const c of [P.red, P.cyan, P.lime].slice(0, a > 0.8 ? 3 : 1)) {
        const x = Math.round(cx + (rnd() - 0.5) * w * 0.6);
        const y = Math.round(topAt(x) + 1 + rnd() * h * 0.3);
        p.rect(x, y, 2, 2, c);
        p.set(x, y, P.white);
      }
    // Monedas rodadas por el suelo, al pie.
    for (const dx of [-w / 2 - 2, w / 2 + 2, -w / 3, w / 2.4, -w / 1.7]) {
      const x = Math.round(cx + dx + (rnd() - 0.5) * 2);
      if (x < 1 || x > W - 3) continue;
      p.hline(x - 1, base + 1, 3, P.gold);
      p.set(x, base + 1, P.lemon);
      p.hline(x - 1, base + 2, 3, P.amber);
    }
  });
}

/** Saco de monedas atado, con unas cuantas por el suelo. */
function coinSack(): PixelBuffer {
  return Prop.piece(12, 11, (p) => {
    sack(p, 0, 1, [P.rust, P.clay, P.tan]);
    p.set(4, 3, P.gold);
    for (const x of [9, 11]) {
      p.hline(x - 1, 10, 2, P.gold);
      p.set(x, 9, P.lemon);
    }
  });
}

/** Arcón: cerrado si está vacío; abierto con el oro a la altura de `amount` (rebosando a 1). */
function goldChest(amount: number, gems: boolean): PixelBuffer {
  if (amount <= 0) return Prop.chest();
  return Prop.piece(18, 16, (p) => {
    p.blit(Prop.chest(true), 1, 4);
    // Tapa abierta hacia atrás.
    p.rect(1, 1, 16, 3, W[4]!);
    p.hline(1, 1, 16, W[5]!);
    // El oro de dentro (y, lleno, rebosando por delante).
    const top = 8 - Math.round(amount * 3);
    p.ellipse(9, top + 1, 7, 1.5 + amount, P.gold);
    for (let x = 4; x < 15; x += 3) p.set(x, top, P.lemon);
    if (amount >= 1) {
      p.vline(5, 9, 4, P.gold);
      p.vline(12, 9, 5, P.gold);
      p.set(12, 14, P.lemon);
      p.hline(3, 15, 3, P.gold);
    }
    if (gems && amount >= 0.5) {
      p.set(6, top, P.red);
      p.set(10, top - 1, P.cyan);
      p.set(13, top, P.lime);
    }
  });
}

/** Mesa con pilas de monedas contadas (más pilas cuanto más oro). */
function coinStacks(amount: number): PixelBuffer {
  return Prop.piece(28, 22, (p) => {
    p.rect(0, 12, 28, 3, W[4]!);
    p.hline(0, 12, 28, W[5]!);
    p.rect(2, 15, 3, 7, W[3]!);
    p.rect(23, 15, 3, 7, W[3]!);
    const n = Math.round(amount * 6);
    for (let k = 0; k < n; k++) {
      const x = 2 + k * 4;
      const hh = 3 + ((k * 5) % 4) + Math.round(amount * 3);
      p.rect(x, 12 - hh, 3, hh, P.gold);
      for (let y = 12 - hh; y < 12; y += 2) p.hline(x, y, 3, P.orange);
      p.hline(x, 12 - hh, 3, P.lemon);
    }
    // El libro de cuentas.
    p.rect(19, 9, 7, 3, P.wine);
    p.hline(19, 9, 7, P.white);
  });
}

/** Caja fuerte de hierro con remaches (en el tramo de en medio). */
function strongbox(): PixelBuffer {
  return Prop.piece(20, 16, (p) => {
    p.rect(0, 2, 20, 14, P.slate);
    p.rect(1, 3, 18, 12, P.steel);
    p.hline(0, 2, 20, P.fog);
    for (let x = 2; x < 19; x += 4) {
      p.set(x, 4, P.mist);
      p.set(x, 13, P.mist);
    }
    p.rect(8, 6, 4, 5, P.gold);
    p.set(9, 8, P.black);
  });
}

/** Ídolo de oro en su peana de piedra. */
function idol(): PixelBuffer {
  return Prop.piece(14, 28, (p) => {
    p.rect(1, 18, 12, 10, P.steel);
    p.hline(1, 18, 12, P.fog);
    p.rect(0, 17, 14, 2, P.mist);
    // Figura sentada.
    p.ellipse(7, 5, 3, 3, P.gold);
    p.set(6, 4, P.black);
    p.set(8, 4, P.black);
    p.rect(4, 8, 6, 6, P.gold);
    p.rect(3, 13, 8, 4, P.orange);
    p.vline(4, 8, 6, P.lemon);
    p.set(7, 1, P.cyan);
  });
}

/** Vitrina en su peana (nivel 4): un cetro y un collar de gemas tras el cristal. */
function jewelCase(): PixelBuffer {
  return Prop.piece(16, 28, (p) => {
    // Peana de mármol.
    p.rect(2, 18, 12, 10, P.mist);
    p.vline(2, 18, 10, P.white);
    p.vline(13, 18, 10, P.fog);
    p.rect(1, 17, 14, 2, P.gold);
    // La caja de cristal (se ve el fondo oscuro de terciopelo) con su marco dorado.
    p.rect(1, 2, 14, 15, P.amber);
    p.rect(2, 3, 12, 13, P.wine);
    p.line(3, 4, 6, 4, P.mist);
    p.line(3, 5, 4, 5, P.mist);
    // El cetro y el collar.
    p.line(5, 14, 10, 5, P.gold);
    p.ellipse(10, 5, 1.5, 1.5, P.cyan);
    for (const [x, y] of [
      [4, 9],
      [5, 11],
      [7, 12],
      [9, 12],
      [11, 11],
      [12, 9],
    ])
      p.set(x!, y!, P.lemon);
    p.set(8, 13, P.red);
    p.rect(1, 0, 14, 2, P.gold);
    p.hline(1, 0, 14, P.lemon);
  });
}

/** Repisa de pared con copas y una bandeja de oro (desde el nivel 2). */
function goblets(level: number): PixelBuffer {
  return Prop.piece(22, 12, (p) => {
    p.rect(0, 10, 22, 2, W[4]!);
    p.hline(0, 10, 22, W[5]!);
    if (level < 4) {
      p.ellipse(5, 5, 4, 4, P.orange);
      p.ellipse(5, 5, 3, 3, P.gold);
      p.set(4, 3, P.lemon);
    }
    // En el nivel 4, la corona en su cojín en lugar de la bandeja.
    if (level >= 4) {
      p.rect(1, 7, 9, 3, P.wine);
      p.hline(1, 7, 9, P.red);
      p.rect(2, 3, 7, 4, P.gold);
      for (const x of [2, 5, 8]) p.set(x, 2, P.gold);
      p.hline(2, 6, 7, P.orange);
      p.set(5, 4, P.red);
      p.set(3, 4, P.cyan);
      p.set(7, 4, P.cyan);
    }
    for (const x of [12, 17]) {
      if (x === 17 && level < 3) continue;
      p.rect(x, 3, 3, 3, P.gold);
      p.set(x + 1, 6, P.orange);
      p.vline(x + 1, 7, 2, P.gold);
      p.hline(x, 9, 3, P.orange);
    }
  });
}

/** Un montón de oro con cuerpo (hacia el fondo) y destellos que saltan (más, cuanto más oro). */
function pileBody(t: Thing, a: number): Thing {
  const w = t.img.w;
  const h = t.img.h;
  // Un montón de verdad (de revolución), no una silueta estirada hacia el fondo.
  return mound(
    emits(t, { kind: 'glint', rate: 0.5 + a * 1.6, at: [3, 1, w - 3, Math.max(2, h - 4)] }),
  );
}

/** Un arcón con cuerpo; si tiene oro, con algún destello asomando. */
function chestBody(t: Thing, a: number): Thing {
  const body = thick(t, 9, 'madera');
  return a > 0 ? emits(body, { kind: 'glint', rate: 0.2 + a * 0.6, at: [3, 2, 15, 8] }) : body;
}

// ---------- Pared y sala ----------

/** La caja fuerte (26 de ancho), centrada entre el segundo poste y el tercero (van cada 36). */
const CAJA_X = 42;

/** Los cortinajes: ondas con su fleco de oro bajo el techo y, en cada poste, una cortina recogida. */
function cortinajes(b: PixelBuffer, top: number, c: Cloth): void {
  const PASO = 36;
  for (let x = 0; x < b.w; x++) {
    const lx = x % PASO;
    const hasta = 7 + Math.round(6 * Math.sin((Math.PI * lx) / PASO));
    for (let y = 3; y < hasta; y++) {
      // Los pliegues siguen la caída de la onda.
      const k = Math.floor(((y - 3) * 7) / (hasta - 3));
      b.set(x, y, k === 0 ? c[2] : k % 3 === 2 ? c[0] : c[1]);
    }
    b.set(x, hasta, P.gold);
    if (x % 2) b.set(x, hasta + 1, P.amber);
  }
  const atada = Math.round(top * 0.62);
  for (let x0 = -4; x0 < b.w; x0 += PASO)
    for (let y = 3; y < top; y++) {
      // Se estrecha hasta el cordón y vuelve a abrirse.
      const lejos = Math.min(1, Math.abs(y - atada) / 12);
      const medio = 2 + Math.round(3 * lejos);
      const cx = x0 + 5;
      for (let x = cx - medio; x <= cx + medio; x++) {
        if (x < 0 || x >= b.w) continue;
        const canto = x === cx - medio || x === cx + medio;
        const tono = canto ? c[0] : (x - cx + 9) % 3 === 0 ? c[2] : c[1];
        b.set(x, y, Math.abs(y - atada) < 1 ? P.gold : y === top - 1 ? P.amber : tono);
      }
    }
}

/** Pintada, una alfombra a lo largo con dos filetes de oro (sin pintar, el suelo como siempre). */
function floor(b: PixelBuffer, room: Room): void {
  const c = pintura(room);
  if (c) alfombraLarga(b, c);
}

function wall(b: PixelBuffer, room: Room, _look: SalonLook, { cells, ruin, top }: WallCtx): void {
  const lvl = room.level;
  // Pintada: la pared entelada (desde el 3, en las plantas de madera; ver `wallCloth`) o cortinajes.
  const c = pintura(room);
  if (c && !ruin && !(lvl >= 3 && room.floor >= 1)) cortinajes(b, top, c);
  cells.forEach((c, j) => {
    const x = bx(c.win);
    if (j === 0) {
      // La caja fuerte (por reparar, la de tablas, rota) y, encima de los arcones, las copas.
      const d = !ruin && lvl >= 5 ? Grand.runeDoor(tone(room)) : vaultDoor(ruin ? 1 : lvl);
      if (ruin) web(d, 2, 2, 1);
      b.blit(d, CAJA_X, 12);
      if (!ruin && lvl >= 5) b.blit(Grand.crownShelf(), bx(c.x0 + 26) - 16, 20);
      else if (!ruin && lvl >= 2) b.blit(goblets(lvl), bx(c.x0 + 26) - 11, 22);
    } else if (!ruin && lvl >= 2) {
      // Copas en el segundo sitio; en el tercero, un escudo de oro colgado.
      if (j === 1)
        b.blit(lvl >= 5 ? Grand.crownShelf() : goblets(lvl), x - (lvl >= 5 ? 15 : 11), 18);
      else if (lvl >= 5) Grand.sunDisc(b, x, 24);
      else {
        b.ellipse(x, 22, 8, 8, P.orange);
        b.ellipse(x - 0.5, 21.5, 7, 7, P.gold);
        b.ellipse(x, 22, 3, 3, P.lemon);
        b.set(x - 4, 17, P.white);
        b.line(x - 6, 22, x + 6, 22, P.orange);
      }
    }
  });
  // Una vela en su aplique en el tramo de la derecha (desde el nivel 2).
  const last = cells.at(-1)!;
  const winR = bx(last.win + WIN_HALF);
  if (!ruin && lvl >= 2 && bx(last.x1) - winR >= 8) {
    b.rect(winR + 3, 28, 5, 2, lvl >= 4 ? P.gold : P.slate);
    candleOn(b, winR + 4, 28, 4);
  }
}

/**
 * Dónde se ve el oro, por orden: se va repartiendo según lo llena que está la cámara
 * (`look.vault`), así que con poco oro solo brilla el montón de la caja fuerte y con la cámara
 * llena rebosan los arcones, los cerros y las pilas de monedas. Las salas anchas suman, en el
 * primer tramo de en medio, un gran cerro de oro (con el ídolo en el nivel 3) y, en el segundo,
 * la mesa de contar con la caja fuerte de hierro.
 */
function things(room: Room, w: number, look: SalonLook): Thing[] {
  const lvl = room.level;
  const cells = cellsOf(room, w);
  const gear = look.gearRoom === room.id ? look.gear : [];
  const stretches = stretchesOf(room, w);
  // Los sitios del oro, en el orden en que se llenan.
  type Spot = { key: string; weight: number };
  const spots: Spot[] = [
    { key: 'w0', weight: 1 },
    { key: 'c0', weight: 0.6 },
  ];
  for (const s of stretches) if (s.kind === 'mid') spots.push({ key: `m${s.i}`, weight: 1.6 });
  cells.forEach((_, j) => j > 0 && spots.push({ key: `w${j}`, weight: 1 }));
  spots.push({ key: 'c1', weight: 0.6 });
  if (lvl >= 2) spots.push({ key: 'sacks', weight: 0.5 });
  const total = spots.reduce((a, x) => a + x.weight, 0);
  let left = (look.vault ?? 0) * total;
  const fill: Record<string, number> = {};
  for (const sp of spots) {
    fill[sp.key] = Math.max(0, Math.min(1, left / sp.weight));
    left -= sp.weight;
  }
  const grand = lvl >= 5;
  const chest = (a: number) => (grand ? Grand.lacquerChest(a, tone(room)) : goldChest(a, lvl >= 3));
  const glow = (a: number, r: number) => (a > 0 ? SHINE(r, 0.2 + a * 0.5) : undefined);
  const t: Thing[] = [];
  for (const s of stretches) {
    if (s.kind === 'left') {
      // Sin armería, el equipo va en arcones aquí, en el sitio de los del oro.
      if (gear.length) t.push(...gearChests(gear.length, s.x0 + 12, 1));
      else
        t.push(
          ...row(s, [
            [chest(fill.c0!), FREE, glow(fill.c0!, 30)],
            [chest(fill.c1!), FREE],
          ]).map((x, k) => chestBody(x, k === 0 ? fill.c0! : fill.c1!)),
        );
    } else if (s.kind === 'right') {
      if (fill.sacks! > 0) t.push(thick(at(coinSack(), Math.min(s.x0 + 8.5, w - 9), FREE - 2), 5));
    } else if (s.kind === 'mid') {
      const a = fill[`m${s.i}`]!;
      if (s.i === 1)
        t.push(
          ...row(s, [
            ...(lvl >= 3
              ? ([[grand ? Grand.goldDragon() : idol(), FREE]] as [PixelBuffer, number][])
              : []),
            [a > 0 ? goldPile(a, 1.5, s.i) : strongbox(), FREE, glow(a, 60)],
          ]).map((x, k, all) =>
            k === all.length - 1 && a > 0
              ? pileBody(x, a)
              : thick(
                  lvl >= 3 && k === 0
                    ? emits(x, { kind: 'glint', rate: 0.3, at: [2, 0, 12, 14] })
                    : x,
                  8,
                  // El ídolo, en su peana de piedra; si no, la caja fuerte de hierro.
                  lvl >= 3 && k === 0 ? 'piedra' : 'metal',
                ),
          ),
        );
      else
        t.push(
          ...row(s, [
            lvl >= 4
              ? [grand ? Grand.dragonEgg(tone(room)) : jewelCase(), FREE, SHINE(36, 0.45)]
              : [strongbox(), FREE],
            [grand ? Grand.countingDesk(a, tone(room)) : coinStacks(a), FREE - 2, glow(a, 40)],
          ]).map((x, k) =>
            k === 0
              ? thick(x, 9, 'metal')
              : a > 0
                ? thick(
                    emits(x, { kind: 'glint', rate: 0.25 + a * 0.5, at: [2, 2, 26, 12] }),
                    6,
                    'madera',
                  )
                : thick(x, 6, 'madera'),
          ),
        );
    }
  }
  // Debajo de la caja fuerte y de las repisas (más bajo que ellas): los montones.
  cells.forEach((c, j) => {
    const a = fill[`w${j}`]!;
    if (a > 0) t.push(pileBody(at(goldPile(a, 0.8, j + 7), c.win, FREE, 0, glow(a, 50)), a));
  });
  return t;
}

/** Por reparar: arcones vacíos, uno volcado, y el equipo (si se guarda aquí) en arcones. */
function ruin(room: Room, w: number, look: SalonLook): Thing[] {
  const gear = look.gearRoom === room.id ? look.gear : [];
  const tipped = new PixelBuffer(18, 14);
  tipped.blit(Prop.chest(true), 0, 0, true);
  const t: Thing[] = [];
  for (const s of stretchesOf(room, w)) if (s.kind !== 'right') t.push(at(tipped, s.x0 + 20, WALL));
  for (const c of cellsOf(room, w)) t.push(at(Prop.crate(), c.win, WALL));
  if (gear.length) t.push(...gearChests(gear.length, w - 14, -1));
  return t;
}

export const tesoro: RoomArt = { wall, things, ruin, floor };
