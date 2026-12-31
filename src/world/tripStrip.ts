/**
 * La tira del encargo en curso, con el visor de las expediciones (`world/visor/`): el paisaje del
 * terreno con su luz y su tiempo, el grupo y los enemigos calcados de su familia; debajo, la línea
 * del viaje, ida y vuelta por el mismo camino (de vuelta, lo andado se va borrando). El grupo,
 * según el punto del viaje:
 *
 * - de camino, andando, y el paisaje pasa; de vuelta, hacia la izquierda, con el botín a la
 *   espalda si fue bien; en retirada, deprisa y mirando atrás de vez en cuando; escoltando, con el
 *   carro detrás;
 * - de noche por el camino, acampados junto a la hoguera;
 * - al llegar, mirando alrededor; haciendo lo suyo, a ratos trabajan con su arma (con un cofre, si
 *   buscan algo);
 * - peleando contra los de su familia mientras dura la pelea (vuelve a empezar mientras no se
 *   sabe cómo acaba); ganada, caen y lo celebran; perdida, se retiran y los enemigos se quedan en
 *   pie viéndolos marchar;
 * - ante un jefe, escondidos tras unas matas con el jefe al otro lado y un «!» mientras esperan;
 *   vencido, el jefe tendido y el grupo celebrándolo;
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
import { avispaArt, espectroArt, murcielagoArt } from '../art/bichos';
import type { FoeArt } from '../art/foes';
import { BICHOS, FAMILIA_BICHO, type BichoId } from '../data/bichos';
import { P } from '../art/palette';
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

/** Lo que hace falta del viaje para escoger los enemigos (también al repetir desde el informe). */
export type FoesOf = Pick<Journey, 'seed' | 'foe' | 'wet'> &
  Partial<Pick<Journey, 'bicho' | 'cuantos' | 'terrain'>>;

/** El dibujo de cada enemigo de los encargos (`data/bichos.ts`), calcado, como en su expedición. */
const BICHO_ART: Record<BichoId, (j: FoesOf, i: number) => FoeArt> = {
  lobos: () => expFoeArt('bosque', 0).art,
  lobo_grande: () => expFoeArt('bosque', 0).art,
  jabali: () => expFoeArt('bosque', 1).art,
  oso: () => expFoeArt('bosque', 2).art,
  osos: () => expFoeArt('bosque', 2).art,
  oso_pardo: () => expFoeArt('sierra', 2).art,
  lobo_enorme: () => expFoeArt('bosque', 3).art,
  huargos: () => expFoeArt('sierra', 0).art,
  trol: () => trolArt(),
  culebra: () => expFoeArt('marismas', 3).art,
  rata: () => expFoeArt('ruinas', 2).art,
  ratas: () => expFoeArt('ruinas', 2).art,
  // Cada una de uno de sus tres colores.
  aranas: (j, i) => aranaArt(new Rng(`alimana-${j.seed}-${i}`).int(0, 2)),
  limos: (j, i) => limoArt(new Rng(`alimana-${j.seed}-${i}`).int(0, 2)),
  // Los que vuelan, por sitio, como en las expediciones (el tercer color es el del acechador).
  murcielagos: (j) => murcielagoArt(j.terrain === 'monte' ? 1 : 0),
  avispas: (j) => avispaArt(j.terrain === 'pantano' ? 2 : 0),
  trasgos: () => expFoeArt('sierra', 1).art,
  // Los bandidos, cada uno con su color.
  saqueadores: (j, i) => saqueadorArt(new Rng(`capa-${j.seed}`).int(0, 3) + i),
  contrabandistas: (j, i) => contrabandistaArt(new Rng(`capa-${j.seed}`).int(0, 3) + i),
  esqueletos: () => expFoeArt('ruinas', 0).art,
  ahogados: () => expFoeArt('marismas', 1).art,
  espectro: (j, i) => espectroArt(new Rng(`espectro-${j.seed}-${i}`).chance(0.5) ? 0 : 2),
};

/** Alto del visor, de la línea del viaje debajo y de todo. */
export const VISOR_H = 88;
const LINE_H = 12;
export const STRIP_H = VISOR_H + LINE_H;
/** Margen de la línea a los lados (la taberna, a la izquierda). */
const PAD = 10;
/** Cuánto (del total del viaje) dura un bocadillo después de su suceso. */
const BUBBLE = 0.03;

/** El encuadre del visor de la tira: bajo y ancho, con poco cielo y los pies abajo. */
export const tiraEncuadre = (w: number): Encuadre => encuadre(w, VISOR_H, 0.4, 0.6, 0.86);

/** Cómo fue: bien (con botín), mal (en retirada); `Éxito parcial`, ni lo uno ni lo otro. */
const WIN = new Set([t('escena.tripstrip.exito_brillante'), t('escena.tripstrip.exito')]);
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

/** Los enemigos de la pelea de un encargo. */
export function stripFoes(j: FoesOf): FoeArt[] {
  // (Los informes viejos solo traen la familia.)
  const f = FAMILIA_BICHO[j.foe];
  const id = j.bicho ?? ((j.wet && f.agua) || f.seco)[0]!;
  const n = j.cuantos ?? new Rng(`foes-${j.seed}`).int(...BICHOS[id].n);
  return Array.from({ length: n }, (_, i) => BICHO_ART[id](j, i));
}

// ---------- Lo que pinta el visor ----------

/**
 * Del viaje de ahora a lo que pinta el visor de las expediciones (`MarchNow`). `hour`: la hora del
 * visor (al compás de la taberna, como en las expediciones).
 */
export function questMarch(now: JourneyNow, hour: number): MarchNow {
  const j = now.journey;
  const { back, fast } = homeFrom(now);
  const homeward = now.t >= back;
  const outcome = now.outcome;
  const bad = !!outcome && BAD.has(outcome);
  const bossOn = !!j.boss && now.t >= BOSS_T - 0.02 && !homeward;
  const there = LEGS[1].from;
  // Lo lejos que están de casa (0–1): al ir, se alejan; en el sitio, del todo; al volver, se acercan.
  const far =
    now.t < there ? now.t / there : homeward ? 1 - (now.t - back) / Math.max(0.01, 1 - back) : 1;
  // Ganado: un momento celebrándolo, al vencer al jefe o al acabar la pelea.
  const cheer =
    !!outcome &&
    WIN.has(outcome) &&
    !homeward &&
    (bossOn || (!j.boss && !!j.fight && now.t >= j.fight.to)) &&
    now.t < (j.boss ? BOSS_T : (j.fight?.to ?? 0)) + 0.04;
  // En retirada: de vuelta deprisa al principio, mirando atrás de vez en cuando.
  const u = homeward ? (now.t - back) / Math.max(0.01, 1 - back) : 1;
  let mode: MarchMode;
  if (now.fighting) mode = 'fight';
  else if (cheer) mode = 'wait';
  else if (now.waiting || bossOn) mode = 'wait';
  else if (now.night && (now.leg === 'ida' || homeward)) mode = 'camp';
  else if (homeward || now.leg === 'ida') mode = 'walk';
  else mode = 'wait';
  const hiding = !!j.boss && mode === 'wait' && bossOn && !outcome;
  const working = !hiding && !cheer && !now.fighting && now.leg === 'faena' && !homeward;
  const digging = working && (j.type === 'Recuperar' || j.type === 'Explorar');
  return {
    seed: j.seed,
    terrain: j.terrain,
    // Los que no vuelven ya no salen.
    crew: now.crew.filter((c) => c.fate !== 'muerto' && c.fate !== 'desaparecido'),
    mode,
    night: now.night,
    home: homeward,
    foe: j.foe,
    foes: j.fight ? stripFoes(j) : undefined,
    // La pelea de verdad (jugada al empezar, `core/questFight.ts`): se repite tal cual, desde
    // donde va. Las de antes de que se jugaran así: de relleno, sin que caiga nadie hasta saberse.
    sim: now.sim?.setup,
    fightU: now.sim ? now.fightU : undefined,
    loop: now.fighting && !outcome && !now.sim,
    won: now.sim ? now.sim.won : now.fighting && !outcome ? false : outcome ? !bad : undefined,
    wild: Math.max(0, Math.min(1, far)),
    hour,
    weather: 'claro',
    day: Math.floor(now.t * j.days) + 1,
    event: hiding ? { kind: 'jefe' } : digging ? { kind: 'cofre' } : undefined,
    jefe:
      j.boss && bossOn
        ? { kind: j.boss, down: !!outcome && !bad, guardian: j.guardian }
        : undefined,
    // Lo suyo, el carro de la escolta hasta el sitio y el botín a la espalda al volver si fue bien.
    work: working && !(j.fight && now.t >= j.fight.from) && !bossOn,
    cart: j.type === 'Escoltar' && !homeward,
    loot: homeward && !!outcome && WIN.has(outcome) ? 'rico' : undefined,
    cheer,
    hurry: fast && homeward && u < 0.4,
    glance: fast && homeward && u < 0.5,
    // Al llegar, miran alrededor.
    look: mode === 'wait' && now.leg === 'llegada' && !cheer && !hiding,
    // Perdida la pelea, los enemigos se quedan en pie viéndolos marchar (hasta que salen de la vista).
    stay: !j.boss && !!j.fight && bad && now.t >= j.fight.to && now.t < j.fight.to + 0.08,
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

/** Cuánto se meten en el sitio mientras están allí (en la línea). */
const SITE_IN = 22;

/** La taberna (izquierda) y dónde empieza el sitio; el sitio llega hasta la derecha. */
function ends(w: number): { home: number; site: number } {
  return { home: PAD, site: Math.round(PAD + 0.5 * (w - PAD * 2)) };
}

/**
 * De un punto del viaje (0–1) a la columna de la línea por donde va el grupo: de la taberna al
 * sitio en la ida, un poco hacia dentro mientras están allí y, desde `back`, de vuelta por el
 * mismo camino (en retirada, `fast`: más deprisa al principio).
 */
function posOf(w: number, t: number, back: number, fast: boolean): number {
  const { home, site } = ends(w);
  const there = LEGS[1].from;
  const inside = (x: number) =>
    site + SITE_IN * Math.max(0, Math.min(1, (x - there) / (LEGS[3].from - there)));
  if (t < there) return home + (site - home) * (t / there);
  if (t < back) return inside(t);
  const u = Math.min(1, (t - back) / (1 - back));
  const e = fast ? 1 - (1 - u) * (1 - u) : u;
  return inside(back) + (home - inside(back)) * e;
}

/**
 * La línea, ida y vuelta por el mismo camino: lo andado, en oro, de la taberna hasta el grupo;
 * de vuelta, lo que dejan atrás se va borrando (punteado). El sitio, a la derecha.
 */
export function timeline(ctx: CanvasRenderingContext2D, now: JourneyNow, w: number, y: number) {
  const { back, fast } = homeFrom(now);
  const { home, site } = ends(w);
  px(ctx, 0, y, P.black, w, LINE_H);
  const end = w - PAD;
  const xt = posOf(w, now.t, back, fast);
  const turn = posOf(w, Math.min(now.t, back), back, fast);
  const mid = y + 6;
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
    const x = posOf(w, e.t, back, fast);
    const gone = now.t > back && e.t < back && x > xt + 1;
    px(ctx, x - 1, mid - 1, gone ? P.steel : KIND_COLOR[e.kind], 2, 4);
  }
  // Dónde van ahora.
  px(ctx, xt - 2, y + 1, P.lemon, 5, 1);
  px(ctx, xt - 1, y + 2, P.lemon, 3, 1);
  px(ctx, xt, y + 3, P.lemon);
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
