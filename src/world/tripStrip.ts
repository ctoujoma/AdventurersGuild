/**
 * La tira del encargo en curso: una línea de tiempo dibujada. Abajo, las partes del viaje (de la
 * taberna al sitio y de vuelta a la taberna), con lo pasado pintado y los sucesos marcados;
 * encima, el paisaje del terreno, de día o de noche, y el grupo en su punto del viaje:
 *
 * - de camino (ida y vuelta), andando; los heridos, cojeando y a la cola;
 * - de noche por el camino, sentados junto a una hoguera;
 * - al llegar, mirando alrededor; haciendo lo suyo, según el tipo (un cofre, el carro…);
 * - peleando contra los enemigos de su familia (`art/foes.ts`) mientras dura la pelea;
 * - ante un jefe, parados frente a su silueta con un «!» mientras esperan; ya resuelto, el jefe
 *   caído o el grupo en retirada;
 * - y los sucesos, como bocadillos en su momento.
 *
 * Solo pinta: recibe `JourneyNow` y el reloj de la animación (segundos). Ver `ui/QuestStrip.tsx`.
 */
import { bossArtFor } from '../art/bossCalco';
import {
  aranaArt,
  contrabandistaArt,
  expFoeArt,
  limoArt,
  saqueadorArt,
  trolArt,
} from '../art/expFoes';
import { bufferCanvas } from '../art/canvas';
import { foeArt, type FoeArt, type FoeKind, type FoePose } from '../art/foes';
import { foeFrame } from './visor/gente';
import { salpicaMotas } from '../art/salpica';
import {
  FEET_Y,
  HAND,
  fightSprites,
  heroSprites,
  type FightPose,
  type HeroLook,
  type HeroMarks,
} from '../art/heroes/hero';
import { generateLook } from '../art/heroes/look';
import { P } from '../art/palette';
import type { PixelBuffer } from '../art/pixel';
import { LAND_GROUND, LAND_H, cart, chest, loot, tripLand } from '../art/trip';
import {
  BOSS_T,
  LEGS,
  RESOLVE_T,
  type Journey,
  type JourneyEvent,
  type JourneyNow,
} from '../core/journey';
import { Rng } from '../core/rng';
import { WEAPONS, type WeaponId } from './weapons';
import { t } from '../textos';

/**
 * Las familias de enemigos de los encargos que ya salen calcadas en la tira (con sus
 * animaciones), como en el visor: las bestias, como los lobos del bosque; los trasgos, como los
 * de la sierra; los muertos que no descansan, esqueletos de las ruinas o, con agua de por medio,
 * ahogados de las marismas (usuario, 29 de noviembre); los bandidos, contrabandistas con agua de
 * por medio y, si no, saqueadores.
 */
const STRIP_CALCO: Partial<Record<FoeKind, (j: Journey, i: number) => FoeArt>> = {
  bestia: () => expFoeArt('bosque', 0).art,
  trasgo: () => expFoeArt('sierra', 1).art,
  muerto: (j) => (j.wet ? expFoeArt('marismas', 1).art : expFoeArt('ruinas', 0).art),
  // Los bandidos, como los contrabandistas de las marismas (hasta que haya más hojas de bandidos).
  // Contrabandistas si hay agua de por medio y, si no, saqueadores; cada uno con su color.
  bandido: (j, i) =>
    (j.wet ? contrabandistaArt : saqueadorArt)(new Rng(`capa-${j.seed}`).int(0, 3) + i),
  // Las alimañas, cada una la suya, como antes (dos de cada cinco ratas, un tercio arañas y el
  // resto limos), todas calcadas; la araña y el limo, de uno de sus tres colores.
  alimana: (j, i) => {
    const rng = new Rng(`alimana-${j.seed}-${i}`);
    const roll = rng.next();
    return roll < 0.4
      ? expFoeArt('ruinas', 2).art
      : roll < 0.75
        ? aranaArt(rng.int(0, 2))
        : limoArt(rng.int(0, 2));
  },
};

/** El salto del limo en la tira: cuánto avanza, cuándo cae (de la fase del gesto). */
const LEAP = 12;
const LEAP_LAND = 0.66;

/**
 * Dónde va el limo en su salto (fase `p` de su gesto): carga hasta 0,56; salta en arco hasta caer
 * delante (0,66); se queda mientras salpica y vuelve deslizándose (0,8–0,95).
 */
function leapAt(p: number): { dx: number; lift: number } {
  if (p < 0.56 || p >= 0.95) return { dx: 0, lift: 0 };
  if (p < LEAP_LAND) {
    const q = (p - 0.56) / (LEAP_LAND - 0.56);
    return { dx: Math.round(LEAP * q), lift: Math.round(Math.sin(Math.PI * q) * 5) };
  }
  if (p < 0.8) return { dx: LEAP, lift: 0 };
  return { dx: Math.round(LEAP * (1 - (p - 0.8) / 0.15)), lift: 0 };
}

/**
 * Las bestias enormes (usuario, 29 de noviembre): el trol de piedra es el gigante calcado de la
 * sierra; el trol verde, el suyo calcado.
 */
function bigOf(j: Journey, i: number): FoeArt {
  const old = foeArt('grande', `${j.seed}-${i}`);
  return old.what === 'trol_piedra' ? expFoeArt('sierra', 3).art : trolArt();
}

/** Alto de la tira (el paisaje y, debajo, la línea del viaje) y margen a los lados. */
export const STRIP_H = 64;
const PAD = 10;
/** Separación entre los del grupo y entre los enemigos. */
const GAP = 11;
/** Cuánto (del total del viaje) dura un bocadillo después de su suceso. */
const BUBBLE = 0.03;

type Crew = JourneyNow['crew'][number];

const MAIN: Record<string, WeaponId> = {
  guerrero: 'espada',
  picaro: 'daga',
  mago: 'baston',
  clerigo: 'maza',
  explorador: 'arco',
};

/** Ángulo del arma en cada pose (grados, desde arriba y en el sentido del reloj). */
const SWING: Record<FightPose, number> = { ready: 25, windup: -50, strike: 80, up: 0, thrust: 90 };

/** Cómo fue: bien (con botín), mal (en retirada); `Éxito parcial`, ni lo uno ni lo otro. */
const WIN = new Set([t('escena.tripstrip.exito_brillante'), t('escena.tripstrip.exito')]);
const BAD = new Set([t('escena.tripstrip.fracaso'), t('escena.tripstrip.desastre')]);
/** Cuánto se meten en el sitio mientras están allí. */
const SITE_IN = 22;

/**
 * Desde cuándo vuelven (del total): al acabar lo suyo o, si sale mal, en cuanto se sabe (el grupo
 * da media vuelta al acabar la pelea o ante el jefe). Y si es en retirada.
 */
export function homeFrom(now: JourneyNow): { back: number; fast: boolean } {
  const j = now.journey;
  if (now.outcome && BAD.has(now.outcome))
    return { back: j.boss ? BOSS_T : j.fight ? j.fight.to : RESOLVE_T, fast: true };
  return { back: LEGS[3].from, fast: false };
}

/** Lo que se sabe de cada uno para pintarlo, hecho una vez. */
export interface Hero {
  crew: Crew;
  look: HeroLook;
  marks: HeroMarks;
  hurt: boolean;
}

const heroCache = new Map<string, Hero>();
export function heroOf(c: Crew): Hero {
  const hurt = c.fate === 'herido';
  const key = `${c.id}:${c.seed}:${c.cls}:${hurt}:${c.gear?.icon ?? ''}`;
  let h = heroCache.get(key);
  if (!h) {
    const look = generateLook(c.seed, c.cls, c.sex);
    h = {
      crew: c,
      look,
      marks: { eyepatch: c.eyepatch, scar: c.scar, gear: c.gear, injured: hurt },
      hurt,
    };
    heroCache.set(key, h);
  }
  // Lo de la caché es el dibujo; el estado (`fate`), el de ahora.
  return h.crew === c ? h : { ...h, crew: c };
}

/** Un dibujo teñido de un color (el destello del golpe, la silueta del jefe). */
const tinted = new Map<PixelBuffer, Map<string, HTMLCanvasElement>>();
function tint(img: PixelBuffer, color: string): HTMLCanvasElement {
  let m = tinted.get(img);
  if (!m) tinted.set(img, (m = new Map()));
  let c = m.get(color);
  if (!c) {
    c = document.createElement('canvas');
    c.width = img.w;
    c.height = img.h;
    const x = c.getContext('2d')!;
    x.drawImage(bufferCanvas(img), 0, 0);
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = color;
    x.fillRect(0, 0, img.w, img.h);
    m.set(color, c);
  }
  return c;
}

/** Pinta un dibujo por el centro de sus pies (`fx`: columna de los pies), volteado si `left`. */
export function put(
  ctx: CanvasRenderingContext2D,
  img: PixelBuffer | HTMLCanvasElement,
  x: number,
  feet: number,
  fx: number,
  footRow: number,
  left = false,
): void {
  const c = 'data' in img ? bufferCanvas(img) : img;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(feet - footRow));
  if (left) {
    ctx.scale(-1, 1);
    ctx.drawImage(c, -(c.width - fx), 0);
  } else ctx.drawImage(c, -fx, 0);
  ctx.restore();
}

// ---------- Los glifos de los bocadillos y la línea ----------

export const GLYPH: Record<JourneyEvent['kind'] | 'alerta', string[]> = {
  camino: ['.....', 'X..X.', '.....', '..X..X', '......'],
  llegada: ['XXX..', 'XXXX.', 'X....', 'X....', 'X....'],
  faena: ['..XX.', '.X..X', '..XX.', '.X...', 'X....'],
  pelea: ['X...X', '.X.X.', '..X..', '.X.X.', 'X...X'],
  jefe: ['.XXX.', 'X.X.X', 'XXXXX', '.X.X.', '.....'],
  aviso: ['XXXXX', 'XX.XX', 'X.X.X', 'X...X', 'XXXXX'],
  noche: ['.XX..', 'X....', 'X....', 'X....', '.XX..'],
  vuelta: ['..X..', '.XXX.', 'XXXXX', '.X.X.', '.X.X.'],
  alerta: ['..X..', '..X..', '..X..', '.....', '..X..'],
};

const KIND_COLOR: Record<JourneyEvent['kind'], string> = {
  camino: P.sand,
  llegada: P.gold,
  faena: P.lime,
  pelea: P.red,
  jefe: P.hot,
  aviso: P.white,
  noche: P.sky,
  vuelta: P.tan,
};

export function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  c: string,
  w = 1,
  h = 1,
): void {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function glyph(ctx: CanvasRenderingContext2D, g: string[], x: number, y: number, c: string): void {
  g.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] === 'X') px(ctx, x + i, y + j, c);
  });
}

/** Un bocadillo con su glifo, con el piquito hacia abajo en `x`. */
export function bubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  g: string[],
  c: string,
): void {
  const w = 9;
  const h = 9;
  const x0 = Math.round(x - w / 2);
  const y0 = Math.round(y - h - 2);
  px(ctx, x0 + 1, y0, P.black, w - 2, h);
  px(ctx, x0, y0 + 1, P.black, w, h - 2);
  px(ctx, x0 + 1, y0 + 1, P.white, w - 2, h - 2);
  px(ctx, Math.round(x) - 1, y0 + h, P.black, 3, 1);
  px(ctx, Math.round(x), y0 + h - 1, P.white);
  px(ctx, Math.round(x), y0 + h + 1, P.black);
  glyph(ctx, g, x0 + 2, y0 + 2, c);
}

// ---------- La tira ----------

export class TripStrip {
  private land: PixelBuffer | null = null;
  private landKey = '';
  /** Lo que va encima de todo, también de la noche (los bocadillos). */
  protected later: (() => void)[] = [];
  /** Los sacos del botín, encima de la fila. */
  private sacks: (() => void)[] = [];
  constructor(protected w: number) {}

  resize(w: number): void {
    this.w = w;
  }

  draw(ctx: CanvasRenderingContext2D, now: JourneyNow, time: number): void {
    const { w } = this;
    const j = now.journey;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, STRIP_H);
    this.sky(ctx, now, time);
    const site: [number, number] = [this.ends().site, w - 4];
    const key = `${j.terrain}:${w}:${j.seed}`;
    if (key !== this.landKey) {
      this.landKey = key;
      this.land = tripLand(j.terrain, w, site, j.seed);
    }
    ctx.drawImage(bufferCanvas(this.land!), 0, 0);
    const { back, fast } = homeFrom(now);
    const fire = this.scene(ctx, now, time, back, fast);
    if (now.night) {
      // La noche: todo más oscuro y azulado; luego, las estrellas y la luz de la hoguera.
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = '#5b649e';
      ctx.fillRect(0, 0, w, LAND_H);
      ctx.globalCompositeOperation = 'source-over';
      this.stars(ctx, now, time);
      if (fire) this.glow(ctx, fire.x, fire.y, time);
    }
    for (const f of this.later) f();
    this.later = [];
    this.timeline(ctx, now, back, fast);
  }

  // ---------- El cielo ----------

  protected sky(ctx: CanvasRenderingContext2D, now: JourneyNow, time: number): void {
    const { w } = this;
    const bands = now.night ? [P.steel, P.steel, P.fog, P.fog] : [P.sky, P.sky, P.sky, P.mist];
    const h = 44;
    for (let y = 0; y < h; y++) {
      const i = Math.min(bands.length - 1, Math.floor((y / h) * bands.length));
      px(ctx, 0, y, bands[i]!, w, 1);
    }
    if (now.night) return;
    // Nubes que pasan despacio.
    const rng = new Rng(`nubes-${now.journey.seed}`);
    for (let i = 0; i < 4; i++) {
      const cw = rng.int(10, 18);
      const y = rng.int(4, 18);
      const x = ((rng.int(0, w) + time * (1.5 + i * 0.4)) % (w + cw * 2)) - cw;
      px(ctx, x, y, P.white, cw, 2);
      px(ctx, x + 2, y - 1, P.white, cw - 6, 1);
      px(ctx, x + 1, y + 2, P.mist, cw - 2, 1);
    }
  }

  protected stars(ctx: CanvasRenderingContext2D, now: JourneyNow, time: number): void {
    const rng = new Rng(`estrellas-${now.journey.seed}`);
    for (let i = 0; i < 26; i++) {
      const x = rng.int(0, this.w - 1);
      const y = rng.int(1, 24);
      if ((Math.floor(time * 2) + i) % 7 === 0) continue;
      px(ctx, x, y, i % 4 ? P.fog : P.white);
    }
    // La luna.
    const mx = this.w - 26;
    px(ctx, mx, 5, P.mist, 5, 5);
    px(ctx, mx + 1, 4, P.mist, 3, 7);
    px(ctx, mx - 1, 6, P.mist, 7, 3);
    px(ctx, mx + 2, 6, P.fog, 2, 2);
  }

  protected glow(ctx: CanvasRenderingContext2D, x: number, y: number, time: number): void {
    const r = 16 + Math.sin(time * 9) * 1.5;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, 'rgba(255,170,80,0.55)');
    g.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.globalCompositeOperation = 'source-over';
    this.flames(ctx, x, y, time);
  }

  // ---------- Dónde va cada cosa ----------

  /** La taberna (izquierda) y dónde empieza el sitio; el sitio llega hasta la derecha. */
  private ends(): { home: number; site: number } {
    return { home: PAD, site: Math.round(PAD + 0.5 * (this.w - PAD * 2)) };
  }

  /**
   * De un punto del viaje (0–1) a la columna por donde va el grupo: de la taberna al sitio en la
   * ida, un poco hacia dentro mientras están allí y, desde `back`, de vuelta por el mismo camino
   * (en retirada, `fast`: más deprisa al principio).
   */
  private posOf(t: number, back: number, fast: boolean): number {
    const { home, site } = this.ends();
    const there = LEGS[1].from;
    const inside = (x: number) =>
      site + SITE_IN * Math.max(0, Math.min(1, (x - there) / (LEGS[3].from - there)));
    if (t < there) return home + (site - home) * (t / there);
    if (t < back) return inside(t);
    const u = Math.min(1, (t - back) / (1 - back));
    const e = fast ? 1 - (1 - u) * (1 - u) : u;
    return inside(back) + (home - inside(back)) * e;
  }

  // ---------- La línea del viaje ----------

  /**
   * La línea, ida y vuelta por el mismo camino: lo andado, en oro, de la taberna hasta el grupo;
   * de vuelta, lo que dejan atrás se va borrando (punteado). El sitio, a la derecha.
   */
  private timeline(ctx: CanvasRenderingContext2D, now: JourneyNow, back: number, fast: boolean) {
    const { w } = this;
    const { home, site } = this.ends();
    const y = LAND_H;
    px(ctx, 0, y, P.black, w, STRIP_H - y);
    const end = w - PAD;
    const xt = this.posOf(now.t, back, fast);
    const turn = this.posOf(Math.min(now.t, back), back, fast);
    const mid = y + 5;
    // El camino por andar y el sitio (más ancho).
    px(ctx, home, mid, P.slate, site - home, 2);
    px(ctx, site, mid - 1, P.slate, end - site, 4);
    px(ctx, site, mid - 2, P.fog, 1, 6);
    // Lo andado.
    px(ctx, home, mid, P.gold, Math.min(xt, site) - home, 2);
    if (turn > site) px(ctx, site, mid - 1, P.amber, turn - site, 4);
    // De vuelta: detrás de ellos, el camino se borra.
    if (now.t > back)
      for (let x = Math.round(xt) + 2; x < turn; x += 3) px(ctx, x, mid, P.black, 2, 2);
    // La taberna a la izquierda y la bandera del sitio.
    glyph(ctx, GLYPH.vuelta, home - 7, mid - 2, P.tan);
    const flag = Math.round((site + end) / 2);
    glyph(ctx, GLYPH.llegada, flag - 1, mid - 6, now.t >= LEGS[1].from ? P.gold : P.steel);
    // Los sucesos ya pasados (los de detrás, apagados).
    for (const e of now.past) {
      const x = this.posOf(e.t, back, fast);
      const gone = now.t > back && e.t < back && x > xt + 1;
      px(ctx, x - 1, mid - 1, gone ? P.steel : KIND_COLOR[e.kind], 2, 4);
    }
    // Dónde van ahora.
    px(ctx, xt - 2, y + 1, P.lemon, 5, 1);
    px(ctx, xt - 1, y + 2, P.lemon, 3, 1);
    px(ctx, xt, y + 3, P.lemon);
  }

  // ---------- Lo que pasa ----------

  /** El grupo y lo suyo; devuelve dónde está la hoguera, si la hay. */
  private scene(
    ctx: CanvasRenderingContext2D,
    now: JourneyNow,
    time: number,
    back: number,
    fast: boolean,
  ): { x: number; y: number } | null {
    const j = now.journey;
    const G = LAND_GROUND;
    // La fila, siempre en el mismo orden: los que no vuelven dejan su hueco.
    const crew = now.crew.map(heroOf);
    const gone = (h: Hero) => h.crew.fate === 'muerto' || h.crew.fate === 'desaparecido';
    const n = crew.length;
    const outcome = now.outcome;
    const win = !!outcome && WIN.has(outcome);
    const homeward = now.t >= back;
    const dir = homeward ? 1 : -1;
    const pos = this.posOf(now.t, back, fast);
    const bossOn = !!j.boss && now.t >= BOSS_T - 0.02;
    // El jefe (mirando a la izquierda): dónde pisa y hasta dónde llega por delante.
    const art = j.boss ? bossArtFor(j.boss) : null;
    const down = !!j.boss && !!outcome && !BAD.has(outcome);
    const bossImg = art
      ? down
        ? art.poses.down
        : art.seq?.ready
          ? art.seq.ready[Math.floor(time * 5) % art.seq.ready.length]!
          : art.poses.ready
      : null;
    const bossFoot = art ? (down ? art.downFoot : art.foot) : { x: 0, y: 0 };
    const k = bossImg ? Math.min(1, 46 / bossImg.h) : 1;
    const bossX = bossImg
      ? Math.min(this.w - 2 - bossFoot.x * k, this.posOf(BOSS_T, back, fast) + 30)
      : 0;
    const bossFront = bossImg ? bossX - (bossImg.w - bossFoot.x) * k : this.w;
    // Los enemigos se quedan donde se pelea.
    const foeX = j.fight ? this.posOf(j.fight.to, back, fast) + 18 : this.w;
    let lead = homeward
      ? Math.max(PAD + 6, Math.min(pos, this.w - 12 - (n - 1) * GAP))
      : Math.min(this.w - 12, Math.max(pos, PAD + 6 + Math.max(0, n - 1) * GAP));
    if (!homeward) {
      if (bossOn) lead = Math.min(lead, bossFront - 8);
      if (j.fight && !j.boss && now.t >= j.fight.from) lead = Math.min(lead, foeX - 18);
    }
    // Cada uno en su sitio de la fila; un herido, arrimado al de delante (se apoya en él).
    const at = (i: number) => {
      const lean = crew[i]?.hurt && i > 0 && !crew[i - 1]!.hurt && !gone(crew[i - 1]!) ? 4 : 0;
      return lead + dir * (i * GAP - lean);
    };
    const each = (f: (h: Hero, x: number, i: number) => void) =>
      crew.forEach((h, i) => {
        if (!gone(h)) f(h, at(i), i);
      });

    // El jefe: silueta mientras no se sabe; luego, caído o en pie (si se retiran).
    if (bossOn && bossImg) {
      const c = outcome ? bufferCanvas(bossImg) : tint(bossImg, P.black);
      ctx.save();
      ctx.translate(Math.round(bossX), G + 1);
      ctx.scale(-k, k);
      ctx.drawImage(c, -bossFoot.x, -bossFoot.y);
      ctx.restore();
    }

    // Los enemigos, acabada la pelea: en pie mientras no se sabe o si ha ido mal; si no, caídos.
    const after = !j.boss && !!j.fight && now.t >= j.fight.to;
    if (after) this.standing(ctx, now, foeX, time, !!outcome && !BAD.has(outcome));

    // Escoltando: el carro va con ellos hasta el sitio.
    if (j.type === 'Escoltar' && n && !homeward) {
      const c = cart();
      put(ctx, c, at(n - 1) - 12, G + 1, Math.round(c.w / 2), c.h - 1);
    }

    const waiting = now.waiting || (bossOn && !outcome && !homeward);
    let fire: { x: number; y: number } | null = null;

    if (now.fighting)
      this.fight(
        ctx,
        now,
        crew.filter((h) => !gone(h)),
        at,
        foeX,
        time,
      );
    else if (waiting) {
      each((h, x) => this.pose(ctx, h, x, 'ready', false));
      // El «!» que salta: esperan a que digas.
      const hop = Math.floor(time * 3) % 2;
      this.later.push(() => bubble(ctx, lead, G - 30 - hop, GLYPH.alerta, P.red));
    } else if (now.night && (now.leg === 'ida' || homeward)) {
      fire = this.camp(
        ctx,
        crew.filter((h) => !gone(h)),
        lead + dir * Math.round(((n - 1) * GAP) / 2),
      );
    } else if (homeward) {
      // De vuelta, hacia la taberna: tranquilos (con botín si fue bien) o en retirada.
      const u = (now.t - back) / Math.max(0.01, 1 - back);
      each((h, x, i) => {
        if (fast && u < 0.5 && Math.floor(time / 2.4 + i * 0.7) % 3 === 0 && !h.hurt)
          this.look(ctx, h, x, time, i, false);
        else this.walk(ctx, h, x, time, i, true, fast && u < 0.4, win);
      });
      for (const f of this.sacks) f();
      this.sacks = [];
    } else if (after && !outcome) {
      // Ya no pelean, pero aún no se sabe: en guardia.
      each((h, x) => this.pose(ctx, h, x, 'ready', false));
    } else if ((bossOn || after) && win && now.t < (j.fight?.to ?? BOSS_T) + 0.04) {
      each((h, x, i) => this.cheer(ctx, h, x, time, i));
    } else if (now.leg === 'llegada') {
      each((h, x, i) => this.look(ctx, h, x, time, i));
    } else if (now.leg === 'faena') {
      this.work(ctx, now, crew, at, lead, time);
    } else each((h, x, i) => this.walk(ctx, h, x, time, i, false, false, false));

    // El suceso de ahora, en un bocadillo encima del grupo.
    if (!waiting && n) {
      const e = [...now.past].reverse().find((x) => now.t - x.t < BUBBLE);
      if (e)
        this.later.push(() =>
          bubble(
            ctx,
            lead - 2 * dir,
            G - 30,
            GLYPH[e.kind],
            KIND_COLOR[e.kind] === P.white ? P.navy : darkOf(e.kind),
          ),
        );
    }
    return fire;
  }

  /** Los enemigos tras la pelea: caídos (`beaten`) o en pie, mirando al grupo. */
  protected standing(
    ctx: CanvasRenderingContext2D,
    now: JourneyNow,
    x0: number,
    time: number,
    beaten: boolean,
  ): void {
    let x = x0;
    this.foes(now).forEach((f, i) => {
      if (f.big) x += 8;
      if (beaten) {
        const img = foeFrame(f, 'down', 1, time);
        put(ctx, img, x, LAND_GROUND + 1, Math.round(img.w / 2), img.h - 1);
      } else {
        const img = f.seq?.idle
          ? foeFrame(f, 'idle', 0, time + i * 0.3)
          : f.poses[Math.floor(time * 2 + i) % 2 ? 'idle2' : 'idle'];
        put(ctx, img, x, LAND_GROUND + 1, f.foot, img.h - 1, true);
        this.held(ctx, f, img, x, 'ready');
      }
      x += f.span;
    });
  }

  /** El arma en la mano de un bandido (figura de héroe, mirando a la izquierda). */
  protected held(
    ctx: CanvasRenderingContext2D,
    f: FoeArt,
    img: PixelBuffer,
    x: number,
    fp: FightPose,
  ) {
    if (!f.hand) return;
    const wp = WEAPONS[f.hand.weapon];
    const hand = HAND[fp];
    const G = LAND_GROUND;
    ctx.save();
    ctx.translate(Math.round(x - (hand.x - 9)), Math.round(G + 1 - (img.h - 1) + hand.y));
    ctx.scale(-1, 1);
    ctx.rotate(((f.hand.weapon === 'arco' ? 0 : SWING[fp]) * Math.PI) / 180);
    ctx.drawImage(bufferCanvas(wp.img), -wp.px, -wp.py);
    ctx.restore();
  }

  /** Los enemigos de esta pelea (de dos a tres; uno, si es grande). */
  protected foes(now: JourneyNow): FoeArt[] {
    const j = now.journey;
    const rng = new Rng(`foes-${j.seed}`);
    const n = j.foe === 'grande' ? 1 : j.foe === 'alimana' ? 3 : rng.int(2, 3);
    const calco = STRIP_CALCO[j.foe];
    return Array.from({ length: n }, (_, i) =>
      calco ? calco(j, i) : j.foe === 'grande' ? bigOf(j, i) : foeArt(j.foe, `${j.seed}-${i}`),
    );
  }

  /** Andando (`left`: hacia la taberna); `hurry`, deprisa; `bag`, con el botín a la espalda. */
  protected walk(
    ctx: CanvasRenderingContext2D,
    h: Hero,
    x: number,
    time: number,
    i: number,
    left: boolean,
    hurry: boolean,
    bag: boolean,
  ): void {
    const spr = heroSprites(h.look, h.marks);
    // Los heridos, más despacio y con un saltito al apoyar (cojean).
    const speed = (h.hurt ? 5 : 9) * (hurry ? 1.5 : 1);
    const f = Math.floor(time * speed + i * 3) % spr.walk.length;
    const dip = h.hurt && f % 4 === 1 ? 1 : 0;
    const feet = LAND_GROUND + 1 + dip;
    put(ctx, spr.walk[f]!, x, feet, 9, FEET_Y, left);
    // El saco al hombro del que va sano, por encima del de detrás (se pinta al final).
    if (bag && !h.hurt) {
      const l = loot(i === 0);
      const bob = f % 4 === 0 ? 1 : 0;
      this.sacks.push(() => put(ctx, l, x + (left ? 5 : -5), feet - 15 + bob, 3, l.h - 1, left));
    }
  }

  /** Mirando alrededor (`right`: hacia el sitio; si no, hacia atrás, a la taberna). */
  protected look(
    ctx: CanvasRenderingContext2D,
    h: Hero,
    x: number,
    time: number,
    i: number,
    right = true,
  ): void {
    const spr = heroSprites(h.look, h.marks);
    const blink = Math.floor(time * 3 + i * 5) % 17 === 0;
    const img = blink ? spr.blink : spr.idle[Math.floor(time * 2 + i) % 2]!;
    put(ctx, img, x, LAND_GROUND + 1, 9, FEET_Y, !right);
  }

  private cheer(ctx: CanvasRenderingContext2D, h: Hero, x: number, time: number, i: number): void {
    const spr = heroSprites(h.look, h.marks);
    const up = !h.hurt && Math.floor(time * 3 + i) % 2 === 0;
    put(ctx, up ? spr.cheer : spr.idle[0], x, LAND_GROUND + 1 - (up ? 1 : 0), 9, FEET_Y);
  }

  /** Una pose de pelea con su arma (mirando a la derecha). */
  protected pose(
    ctx: CanvasRenderingContext2D,
    h: Hero,
    x: number,
    pose: FightPose,
    flash: boolean,
    planted = false,
  ): void {
    const poses = fightSprites(h.look, h.marks, planted);
    const img = poses[pose];
    const feet = LAND_GROUND + 1;
    const lunge = pose === 'strike' ? 2 : 0;
    put(ctx, flash ? tint(img, P.white) : img, x + lunge, feet, 9, FEET_Y);
    const weapon = WEAPONS[MAIN[h.crew.cls] ?? 'espada'];
    const hand = HAND[pose];
    ctx.save();
    ctx.translate(Math.round(x + lunge + hand.x - 9), Math.round(feet - FEET_Y + hand.y));
    ctx.rotate(((MAIN[h.crew.cls] === 'arco' ? 0 : SWING[pose]) * Math.PI) / 180);
    ctx.drawImage(bufferCanvas(weapon.img), -weapon.px, -weapon.py);
    ctx.restore();
  }

  /** La pelea: el grupo contra los enemigos, cada uno a su ritmo, con destellos al dar. */
  protected fight(
    ctx: CanvasRenderingContext2D,
    now: JourneyNow,
    crew: Hero[],
    at: (i: number) => number,
    foeX: number,
    time: number,
  ): void {
    const foes = this.foes(now);
    const G = LAND_GROUND;
    const phase = (k: number) => (time / 1.3 + k * 0.37) % 1;
    const hits = new Set<number>();
    crew.forEach((h, i) => {
      const p = phase(i);
      const pose: FightPose =
        p < 0.45 ? 'ready' : p < 0.65 ? 'windup' : p < 0.85 ? 'strike' : 'ready';
      if (pose === 'strike') hits.add(i % foes.length);
      this.pose(ctx, h, at(i), pose, false);
    });
    let x = foeX;
    foes.forEach((f, i) => {
      if (f.big) x += 8;
      const p = phase(i + 0.5);
      const hurt = hits.has(i);
      const pose: FoePose = hurt
        ? 'hurt'
        : p < 0.4
          ? Math.floor(time * 2 + i) % 2
            ? 'idle2'
            : 'idle'
          : p < 0.6
            ? 'windup'
            : p < 0.8
              ? 'strike'
              : 'idle';
      // Los calcados pasan sus fotogramas: quietos respiran; la carga y el golpe, con la fase.
      const u =
        pose === 'windup' ? (p - 0.4) / 0.2 : pose === 'strike' ? (p - 0.6) / 0.2 : (time * 3) % 1;
      const img = foeFrame(f, pose, u, time + i * 0.3);
      // El limo salta hacia los héroes (al final de la carga), cae, se queda y vuelve.
      const jump = f.leap && !hurt ? leapAt(p) : { dx: 0, lift: 0 };
      const dx = (pose === 'strike' && !f.seq ? -2 : pose === 'hurt' ? 1 : 0) - jump.dx;
      const flash = hurt && Math.floor(time * 12) % 2 === 0;
      put(
        ctx,
        flash ? tint(img, P.white) : img,
        x + dx,
        G + 1 - jump.lift,
        f.foot,
        img.h - 1,
        true,
      );
      // Al caer, salpica (`art/salpica.ts`): de debajo de donde cae, a los dos lados.
      if (f.leap && p >= LEAP_LAND)
        for (const m of salpicaMotas({
          x: x - LEAP - 3,
          floor: G,
          a: (p - LEAP_LAND) / (1 - LEAP_LAND),
          seed: i * 31 + Math.floor(time / 1.3),
          cols: f.leap.cols,
          dir: -1,
        }))
          px(ctx, m.x, m.y, m.c);
      // Los bandidos (figuras de héroe), con su arma en la mano, como en la pelea.
      const fp: FightPose =
        pose === 'windup'
          ? 'windup'
          : pose === 'strike'
            ? 'strike'
            : pose === 'hurt'
              ? 'up'
              : 'ready';
      this.held(ctx, f, img, x + dx, fp);
      // El destello del golpe, en el pecho.
      if (hurt) {
        const sx = x - 3;
        const sy = G - f.chest;
        px(ctx, sx - 1, sy, P.lemon, 3, 1);
        px(ctx, sx, sy - 1, P.lemon, 1, 3);
        px(ctx, sx, sy, P.white);
      }
      x += f.span;
    });
  }

  /** Lo suyo, sin pelea: abren un cofre, empujan el carro, buscan… */
  private work(
    ctx: CanvasRenderingContext2D,
    now: JourneyNow,
    crew: Hero[],
    at: (i: number) => number,
    lead: number,
    time: number,
  ): void {
    const t = now.journey.type;
    if (t === 'Recuperar' || t === 'Explorar') {
      const c = chest(now.legT > 0.5);
      put(ctx, c, lead + 12, LAND_GROUND + 1, Math.round(c.w / 2), c.h - 1);
      if (now.legT > 0.5 && Math.floor(time * 4) % 2) px(ctx, lead + 11, LAND_GROUND - 9, P.white);
    }
    crew.forEach((h, i) => {
      if (h.crew.fate === 'muerto' || h.crew.fate === 'desaparecido') return;
      // A ratos trabajan (cavan, golpean, buscan) y a ratos miran alrededor.
      const p = (time / 1.6 + i * 0.29) % 1;
      if (p < 0.5) this.pose(ctx, h, at(i), p < 0.25 ? 'windup' : 'strike', false, true);
      else this.look(ctx, h, at(i), time, i);
    });
  }

  /** De noche por el camino: sentados alrededor de la hoguera. */
  protected camp(ctx: CanvasRenderingContext2D, crew: Hero[], x: number) {
    const G = LAND_GROUND;
    crew.forEach((h, i) => {
      const spr = heroSprites(h.look, h.marks);
      const side = i % 2 ? 1 : -1;
      const sx = x + side * (10 + Math.floor(i / 2) * 11);
      put(ctx, spr.sit, sx, G - 1, 9, spr.sit.h - 1, side > 0);
      // El tronco donde se sientan.
      px(ctx, sx - 5, G - 2, P.bark, 10, 2);
      px(ctx, sx - 5, G - 2, P.oak, 10, 1);
    });
    // Las piedras de la hoguera.
    px(ctx, x - 4, G - 1, P.steel, 9, 2);
    return { x, y: G - 4 };
  }

  protected flames(ctx: CanvasRenderingContext2D, x: number, y: number, time: number): void {
    const tick = Math.floor(time * 10);
    const h = [4, 6, 5, 7, 5][tick % 5]!;
    px(ctx, x - 2, y + 1, P.red, 5, 2);
    px(ctx, x - 1, y - h + 3, P.orange, 3, h - 1);
    px(ctx, x, y - h + 1, P.gold, 1, h - 1);
    px(ctx, x + ((tick % 3) - 1), y - h, P.lemon);
  }
}

const darkOf = (k: JourneyEvent['kind']) =>
  ({
    camino: P.umber,
    llegada: P.amber,
    faena: P.leaf,
    pelea: P.red,
    jefe: P.wine,
    aviso: P.navy,
    noche: P.ocean,
    vuelta: P.rust,
  })[k];
