/**
 * La tira del encargo en curso, con el visor de las expediciones (`world/visor/`): el paisaje del
 * terreno con su luz y su tiempo, el grupo y los enemigos calcados de su familia; debajo, la línea
 * del viaje por fases. El grupo, según el punto del viaje:
 *
 * - de camino (ida y vuelta), andando, y el paisaje pasa; de vuelta, hacia la izquierda;
 * - de noche por el camino, acampados junto a la hoguera;
 * - al llegar y haciendo lo suyo, parados en el sitio (con un cofre, si buscan algo);
 * - peleando contra los de su familia mientras dura la pelea (vuelve a empezar mientras no se
 *   sabe cómo acaba); ganada, caen y lo celebran; perdida, se retiran;
 * - ante un jefe, escondidos tras unas matas con el jefe al otro lado y un «!» mientras esperan;
 *   ya vencido, el jefe tendido;
 * - y los sucesos, como bocadillos en su momento.
 *
 * Solo pinta: recibe `JourneyNow`, la hora de la taberna y el reloj de la animación (segundos).
 * Ver `ui/QuestStrip.tsx`.
 */
import {
  aranaArt,
  contrabandistaArt,
  expFoeArt,
  limoArt,
  saqueadorArt,
  trolArt,
} from '../art/expFoes';
import { foeArt, type FoeArt, type FoeKind } from '../art/foes';
import { P } from '../art/palette';
import { DUSK } from '../core/balance';
import {
  BOSS_T,
  LEGS,
  RESOLVE_T,
  type Journey,
  type JourneyEvent,
  type JourneyNow,
} from '../core/journey';
import { Rng } from '../core/rng';
import { encuadre, type Encuadre } from './visor/encuadre';
import { Visor } from './visor/escena';
import { GAP } from './visor/gente';
import type { MarchMode, MarchNow } from './visor/marcha';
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

/**
 * Las bestias enormes (usuario, 29 de noviembre): el trol de piedra es el gigante calcado de la
 * sierra; el trol verde, el suyo calcado.
 */
function bigOf(j: Journey, i: number): FoeArt {
  const old = foeArt('grande', `${j.seed}-${i}`);
  return old.what === 'trol_piedra' ? expFoeArt('sierra', 3).art : trolArt();
}

/** Alto del visor, de la línea del viaje debajo y de todo. */
export const VISOR_H = 88;
const LINE_H = 12;
export const STRIP_H = VISOR_H + LINE_H;
/** Margen de la línea a los lados. */
const PAD = 10;
/** Cuánto (del total del viaje) dura un bocadillo después de su suceso. */
const BUBBLE = 0.03;

/** El encuadre del visor de la tira: bajo y ancho, con poco cielo y los pies abajo. */
export const tiraEncuadre = (w: number): Encuadre => encuadre(w, VISOR_H, 0.4, 0.6, 0.86);

/** Cómo fue: mal (en retirada); si no, bien o a medias. */
const BAD = new Set([t('escena.tripstrip.fracaso'), t('escena.tripstrip.desastre')]);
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

/** Los enemigos de la pelea de un encargo (de dos a tres; uno, si es grande; tres alimañas). */
export function stripFoes(now: JourneyNow): FoeArt[] {
  const j = now.journey;
  const rng = new Rng(`foes-${j.seed}`);
  const n = j.foe === 'grande' ? 1 : j.foe === 'alimana' ? 3 : rng.int(2, 3);
  const calco = STRIP_CALCO[j.foe];
  return Array.from({ length: n }, (_, i) =>
    calco ? calco(j, i) : j.foe === 'grande' ? bigOf(j, i) : foeArt(j.foe, `${j.seed}-${i}`),
  );
}

// ---------- Lo que pinta el visor ----------

/**
 * Del viaje de ahora a lo que pinta el visor de las expediciones (`MarchNow`). `hour`: la hora del
 * visor (al compás de la taberna, como en las expediciones).
 */
export function questMarch(now: JourneyNow, hour: number): MarchNow {
  const j = now.journey;
  const { back } = homeFrom(now);
  const homeward = now.t >= back;
  const outcome = now.outcome;
  const bad = !!outcome && BAD.has(outcome);
  const bossOn = !!j.boss && now.t >= BOSS_T - 0.02 && !homeward;
  const there = LEGS[1].from;
  // Lo lejos que están de casa (0–1): al ir, se alejan; en el sitio, del todo; al volver, se acercan.
  const far =
    now.t < there ? now.t / there : homeward ? 1 - (now.t - back) / Math.max(0.01, 1 - back) : 1;
  let mode: MarchMode;
  if (now.fighting) mode = 'fight';
  else if (now.waiting || bossOn) mode = 'wait';
  else if (now.night && (now.leg === 'ida' || homeward)) mode = 'camp';
  else if (homeward || now.leg === 'ida') mode = 'walk';
  else mode = 'wait';
  const hiding = !!j.boss && mode === 'wait' && bossOn && !outcome;
  const digging =
    !hiding && now.leg === 'faena' && (j.type === 'Recuperar' || j.type === 'Explorar');
  return {
    seed: j.seed,
    terrain: j.terrain,
    // Los que no vuelven ya no salen.
    crew: now.crew.filter((c) => c.fate !== 'muerto' && c.fate !== 'desaparecido'),
    mode,
    night: now.night,
    home: homeward,
    foe: j.foe,
    foes: j.fight ? stripFoes(now) : undefined,
    // Mientras pelean aún no se sabe cómo acaba: nadie cae y la pelea vuelve a empezar.
    loop: now.fighting && !outcome,
    won: now.fighting && !outcome ? false : outcome ? !bad : undefined,
    wild: Math.max(0, Math.min(1, far)),
    hour,
    weather: 'claro',
    day: Math.floor(now.t * j.days) + 1,
    event: hiding ? { kind: 'jefe' } : digging ? { kind: 'cofre' } : undefined,
    jefe: j.boss && bossOn ? { kind: j.boss, down: !!outcome && !bad } : undefined,
  };
}

// ---------- La tira ----------

export class TripStrip {
  private visor: Visor;
  private img: ImageData | null = null;
  constructor(private w: number) {
    this.visor = new Visor(tiraEncuadre(w));
  }

  resize(w: number): void {
    if (w === this.w) return;
    this.w = w;
    this.visor = new Visor(tiraEncuadre(w));
    this.img = null;
  }

  draw(ctx: CanvasRenderingContext2D, now: JourneyNow, hour: number, time: number): void {
    ctx.imageSmoothingEnabled = false;
    const m = questMarch(now, hour);
    const b = this.visor.frame(m, time);
    if (!this.img)
      this.img = new ImageData(new Uint8ClampedArray(b.data.buffer as ArrayBuffer), b.w, b.h);
    ctx.putImageData(this.img, 0, 0);
    this.bubbles(ctx, now, m, time);
    timeline(ctx, now, this.w, VISOR_H);
  }

  /** El suceso de ahora en un bocadillo encima del grupo y, si esperan al jugador, el «!». */
  private bubbles(ctx: CanvasRenderingContext2D, now: JourneyNow, m: MarchNow, time: number) {
    const e = this.visor.e;
    const n = m.crew.length;
    if (!n || m.mode === 'camp') return;
    const dir = m.home ? -1 : 1;
    const top = e.feet - 26;
    if (now.waiting || m.event?.kind === 'jefe') {
      // Escondidos (`sucesos.ts`, `hideX`): el «!» encima de ellos, saltando.
      const x = Math.round(e.w / 2 - dir * e.w * 0.27 - (dir * (n - 1) * (GAP - 4)) / 2);
      bubble(ctx, x, top + 4 - (Math.floor(time * 3) % 2), GLYPH.alerta, P.red);
      return;
    }
    const ev = [...now.past].reverse().find((x) => now.t - x.t < BUBBLE);
    if (!ev) return;
    // Al pelear, el de delante está algo antes de la mitad (`gente.ts`); andando, el grupo centrado.
    const lead =
      m.mode === 'fight'
        ? Math.round(e.w / 2 - dir * 8)
        : Math.round(e.w / 2 + (dir * (n - 1) * GAP) / 2);
    bubble(
      ctx,
      lead,
      top,
      GLYPH[ev.kind],
      KIND_COLOR[ev.kind] === P.white ? P.navy : darkOf(ev.kind),
    );
  }
}

// ---------- La línea del viaje ----------

/** Dónde cae un punto del viaje (0–1) en la línea. */
const lineX = (w: number, at: number) => PAD + at * (w - PAD * 2);

/**
 * La línea del viaje, de izquierda a derecha y al paso del tiempo: la salida de la taberna, la
 * ida, el sitio (más ancho, de la llegada al fin de lo suyo) y la vuelta. Cada día, una muesca
 * debajo; las noches, más oscuras. Lo pasado, en oro; los sucesos ya pasados, marcados con su
 * color; el jefe, si lo hay, con su calavera; y una flecha donde van ahora.
 */
export function timeline(ctx: CanvasRenderingContext2D, now: JourneyNow, w: number, y0: number) {
  const j = now.journey;
  const x = (at: number) => lineX(w, at);
  px(ctx, 0, y0, P.black, w, LINE_H);
  const mid = y0 + 6;
  const xt = x(now.t);
  const site = [x(LEGS[1].from), x(LEGS[3].from)] as const;
  // El camino: de día y de noche, por andar (apagado) y andado (oro).
  const days = Math.max(1, j.days);
  for (let d = 0; d < days; d++) {
    for (const [a, b, night] of [
      [d / days, (d + DUSK) / days, false],
      [(d + DUSK) / days, (d + 1) / days, true],
    ] as const) {
      const xa = x(a);
      const xb = x(b);
      // Lo andado y lo que falta de este trozo.
      const done = Math.max(xa, Math.min(xb, xt));
      px(ctx, xa, mid, night ? P.amber : P.gold, done - xa, 2);
      px(ctx, done, mid, night ? P.navy : P.slate, xb - done, 2);
    }
    // La muesca del día.
    if (d > 0) px(ctx, x(d / days), mid + 3, P.steel, 1, 2);
  }
  // El sitio, más ancho.
  px(ctx, site[0], mid - 1, P.steel, site[1] - site[0], 1);
  px(ctx, site[0], mid + 2, P.steel, site[1] - site[0], 1);
  if (xt > site[0]) {
    const to = Math.min(xt, site[1]);
    px(ctx, site[0], mid - 1, P.amber, to - site[0], 1);
    px(ctx, site[0], mid + 2, P.amber, to - site[0], 1);
  }
  // Las fases: una raya donde cambian.
  for (const l of LEGS.slice(1)) px(ctx, x(l.from), mid - 2, P.fog, 1, 6);
  // La taberna a los lados y la bandera del sitio.
  glyph(ctx, GLYPH.vuelta, 1, mid - 2, now.t > 0 ? P.tan : P.steel);
  glyph(ctx, GLYPH.vuelta, w - 6, mid - 2, now.t >= 1 ? P.tan : P.steel);
  const flag = Math.round((site[0] + site[1]) / 2);
  px(ctx, flag - 3, mid - 3, P.black, 7, 8);
  glyph(ctx, GLYPH.llegada, flag - 1, mid - 2, now.t >= LEGS[1].from ? P.gold : P.steel);
  // El jefe que espera (se sabe al aceptar el encargo).
  if (j.boss) {
    const bx = Math.round(x(BOSS_T));
    px(ctx, bx - 3, mid - 3, P.black, 7, 8);
    glyph(ctx, GLYPH.jefe, bx - 2, mid - 2, now.t >= BOSS_T ? P.hot : P.wine);
  }
  // Los sucesos ya pasados.
  for (const e of now.past) {
    if (e.kind === 'llegada' || e.kind === 'vuelta' || (e.kind === 'jefe' && j.boss)) continue;
    px(ctx, x(e.t) - 1, mid - 1, KIND_COLOR[e.kind], 2, 4);
  }
  // Dónde van ahora.
  px(ctx, xt - 2, y0 + 1, P.lemon, 5, 1);
  px(ctx, xt - 1, y0 + 2, P.lemon, 3, 1);
  px(ctx, xt, y0 + 3, P.lemon);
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
