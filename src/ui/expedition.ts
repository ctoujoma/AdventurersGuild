/**
 * Lo que la interfaz de las expediciones necesita del núcleo, ya hecho: cuántos días de ida dan
 * unas raciones y qué pinta el visor ahora (`world/visor/`).
 */
import { DAY_SECONDS, DUSK, EXP_CAMP, EXP_HOURS, HP_LIGHT } from '../core/balance';
import { hpOf } from '../core/health';
import { isBeta } from '../core/motor/beta';
import { fightRoster } from '../core/chains';
import {
  HEADING_FOES,
  HOUR,
  distAt,
  enGruta,
  expWeather,
  gameTime,
  unidos,
} from '../core/expedition';
import type { BossFight, Expedition, GameState, Heading, Hero } from '../core/model';
import type { MarchNow } from '../world/visor/marcha';
import { stripFoes } from '../world/tripStrip';

/**
 * Lo salvaje del paisaje (0–1) a esa lejanía: lo más salvaje, hacia el día 16 (usuario, 24 de
 * diciembre; antes, el 8), para las expediciones largas. Más allá, el arte de «un paso más»
 * (`docs/plan-arte.md`).
 */
export const WILD_DIAS = 16;
export const wildAt = (dist: number) => Math.min(1, Math.max(0, dist) / WILD_DIAS);

/**
 * Días de ida que dan `rations` raciones a `n` héroes, con la regla del núcleo: siguen otro día
 * si les queda para él y para la vuelta (que tarda la mitad).
 */
export function daysOut(n: number, rations: number): number {
  let d = 0;
  let left = rations;
  while (left >= n * (1 + Math.ceil((d + 1) / 2))) {
    left -= n;
    d++;
  }
  return d;
}

/** Hora del día (0–23) en la hora `h` de la expedición. */
export const hourOfDay = (e: Expedition, h = e.hours) =>
  Math.floor(((e.from + h * HOUR) % DAY_SECONDS) / HOUR);

/**
 * La hora para la luz del visor (0–24, con decimales; 0 medianoche), al compás de la taberna: su
 * día (del alba al anochecer, `DUSK`) va de las 6 a las 20 y su noche, de las 20 a las 6. Así, de
 * día en la taberna es de día en la expedición, y la noche cae a la vez en las dos.
 */
export function visorHour(s: GameState): number {
  return hourAt(gameTime(s));
}

/** La hora del visor en un momento (segundos de juego desde el alba del día 1). */
export function hourAt(at: number): number {
  const f = (((at % DAY_SECONDS) + DAY_SECONDS) % DAY_SECONDS) / DAY_SECONDS;
  const h = f < DUSK ? 6 + (14 * f) / DUSK : 20 + (10 * (f - DUSK)) / (1 - DUSK);
  return h % 24;
}

/** Monedas de botín por saco a la espalda al volver (uno por héroe sano, como mucho). */
export const EXP_SACK = 300;
/** Desde cuánto oro el saco del de delante va con oro asomando (o con un objeto épico o mejor). */
export const EXP_RICH = 800;
/** Lo que cuenta cada material del botín para los sacos (no tienen precio). */
const MAT_WORTH = 5;

/**
 * Los sacos que traen a la espalda al volver: uno por cada `EXP_SACK` de botín (el oro, lo que
 * valen los objetos y los materiales a `MAT_WORTH`); con mucho oro o algo épico, asoma el oro.
 */
export function expSacks(e: Expedition): { sacks: number; rich: boolean } {
  const items = e.bag.items ?? [];
  const mats = Object.values(e.bag.mats).reduce((a, n) => a + (n ?? 0), 0);
  const worth = e.bag.gold + items.reduce((a, it) => a + it.value, 0) + mats * MAT_WORTH;
  return {
    sacks: Math.floor(worth / EXP_SACK),
    rich: e.bag.gold >= EXP_RICH || items.some((it) => (it.rarity ?? 0) >= 3),
  };
}

/** Si la pelea fue dentro de una cueva y se pinta en la gruta (solo con Beta). */
const grutaDe = (f: BossFight | undefined): boolean => !!f?.exp?.gruta && isBeta();

/** Cada cuánto avisa el reloj a la partida (s): la hora de la expedición empieza en uno de esos. */
const AVISO_RELOJ = 5;
/** Lo que lleva de su hora la expedición (0–1): la tira coge la pelea por ahí si se abre a medias. */
export const parteDeHora = (s: GameState, e: Expedition): number => {
  const empezo = Math.ceil((e.from + e.hours * HOUR) / AVISO_RELOJ) * AVISO_RELOJ;
  return Math.max(0, Math.min(0.99, (gameTime(s) - empezo) / HOUR));
};

/** Lo que pinta el visor ahora. */
export function marchNow(s: GameState, e: Expedition): MarchNow {
  // Los que se han unido por el camino andan con ellos, al final de la fila.
  const heroes = [
    ...e.heroIds.map((id) => s.heroes.find((h) => h.id === id)).filter((h) => !!h),
    ...unidos(e),
  ];
  const crew = fightRoster(heroes);
  for (const c of crew) {
    const h = heroes.find((x) => x.id === c.id);
    if (h && hpOf(h) < HP_LIGHT) c.fate = 'herido';
  }
  const last = e.log.at(-1);
  const recent = last && e.hours - last.h <= 1 ? last : undefined;
  const fightLine = [...e.log].reverse().find((l) => l.k === 'pelea');
  // La pelea de esta hora, ya vista en el visor: acabada (ganada, celebrándolo; perdida, su final).
  const vista = !!fightLine?.vista && e.hours === fightLine.h;
  const hod = hourOfDay(e);
  const clock = s.clock ?? 0;
  const foes = HEADING_FOES[e.heading] ?? ['bestia'];
  const bag = expSacks(e);
  return {
    seed: e.seed,
    terrain:
      e.heading === 'bosque'
        ? 'bosque'
        : e.heading === 'sierra'
          ? 'monte'
          : e.heading === 'marismas'
            ? 'pantano'
            : 'ruina',
    crew,
    mode:
      // La pelea de esta hora (aunque detrás venga el botín en el diario).
      fightLine && e.hours === fightLine.h && !(vista && fightLine.won)
        ? 'fight'
        : // Acampan con la noche de la taberna (de `EXP_CAMP` al alba): de día, andan.
          hod >= EXP_CAMP
          ? 'camp'
          : // Con un suceso esperando (un jefe a la vista…), parados mirando al frente.
            e.pending
            ? 'wait'
            : 'walk',
    night: clock >= DUSK * DAY_SECONDS || clock < 0.04 * DAY_SECONDS,
    home: !!e.turn,
    // De vuelta con mucho botín, los sanos lo llevan en sacos a la espalda.
    loot: e.turn && bag.sacks > 0 ? (bag.rich ? 'rico' : 'saco') : undefined,
    sacks: bag.sacks,
    foe: foes[fightLine?.foe ?? 0] ?? 'bestia',
    heading: e.heading,
    won: fightLine?.won,
    rival: {
      heading: e.heading,
      idx: fightLine?.foe ?? 0,
      guardian: !!fightLine?.fight?.exp?.guardian,
      vuelta: fightLine?.fight?.exp?.vuelta ?? 0,
      ...(fightLine?.fight?.exp?.tormenta ? { tormenta: true } : {}),
    },
    sim: fightLine?.fight?.sim?.setup,
    ...(vista ? (fightLine.won ? { cheer: true } : { fightU: 1 }) : { fightU: parteDeHora(s, e) }),
    // La pelea al entrar en una cueva, dentro (con Beta, T3.4); también mientras se decide si jugarla.
    ...((fightLine && e.hours === fightLine.h && grutaDe(fightLine.fight)) ||
    (isBeta() && hod < EXP_CAMP && enGruta(e.pending?.tras))
      ? { lugar: 'gruta' }
      : {}),
    wild: wildAt(distAt(e)),
    last: recent?.k,
    hour: visorHour(s),
    weather: expWeather(e),
    day: Math.floor(e.hours / EXP_HOURS) + 1,
    event: e.pending ? { kind: e.pending.kind, foe: e.pending.foe } : undefined,
    dress: Object.fromEntries(heroes.filter((h) => h.dress).map((h) => [h.id, h.dress!])),
  };
}

/**
 * Lo que hace falta para repetir una pelea de expedición con la escena del visor. Las guardadas
 * antes de que se apuntara (`f.exp`) lo sacan de sus textos: el rumbo y la lejanía de «dónde» y el
 * enemigo de su nombre (a mediodía y con buen tiempo, que eso no se guardaba). null si no es de
 * una expedición.
 */
export function expOf(f: BossFight): BossFight['exp'] | null {
  if (f.exp) return f.exp;
  const where = typeof f.where === 'object' ? f.where : null;
  if (where?.k !== 'expediciones.pelea.donde') return null;
  const heading = where.p?.rumbo as Heading | undefined;
  if (!heading || !HEADING_FOES[heading]) return null;
  const name = typeof f.foe === 'object' ? f.foe.p?.enemigos : undefined;
  const key = name && typeof name === 'object' && 'k' in name ? String(name.k) : '';
  const foe = Number(key.match(/\.(\d+)$/)?.[1] ?? 0);
  return {
    heading,
    foe,
    dist: Number(where.p?.dias ?? 1),
    home: false,
    at: DAY_SECONDS * 0.3,
    weather: 'claro',
  };
}

/**
 * Lo que pinta el visor al repetir una pelea de expedición («Ver la pelea»): la misma escena que
 * en directo (rumbo, enemigo, lejanía, hora y tiempo de entonces), en modo pelea.
 */
export function replayNow(s: GameState, f: BossFight): MarchNow | null {
  if (f.quest) return questReplayNow(s, f, f.quest);
  const x = expOf(f);
  if (!x) return null;
  const foes = HEADING_FOES[x.heading] ?? ['bestia'];
  const part = (((x.at % DAY_SECONDS) + DAY_SECONDS) % DAY_SECONDS) / DAY_SECONDS;
  const heroes = f.heroes
    .map((c) => s.heroes.find((h) => h.id === c.id))
    .filter((h): h is Hero => !!h);
  return {
    seed: `${f.boss}-${x.at}-${x.foe}`,
    terrain:
      x.heading === 'bosque'
        ? 'bosque'
        : x.heading === 'sierra'
          ? 'monte'
          : x.heading === 'marismas'
            ? 'pantano'
            : 'ruina',
    crew: f.heroes,
    mode: 'fight',
    night: part >= DUSK || part < 0.04,
    home: x.home,
    foe: foes[x.foe] ?? 'bestia',
    heading: x.heading,
    rival: {
      heading: x.heading,
      idx: x.foe,
      guardian: !!x.guardian,
      vuelta: x.vuelta ?? 0,
      ...(x.tormenta ? { tormenta: true } : {}),
    },
    sim: f.sim?.setup,
    ...(grutaDe(f) ? { lugar: 'gruta' } : {}),
    pace: 1,
    won: f.won,
    wild: wildAt(x.dist),
    hour: hourAt(x.at),
    weather: x.weather,
    day: Math.floor(x.at / DAY_SECONDS) + 1,
    dress: Object.fromEntries(heroes.filter((h) => h.dress).map((h) => [h.id, h.dress!])),
  };
}

/**
 * «Ver la pelea» de un encargo sin jefe: la pelea de verdad (`core/questFight.ts`) con la escena
 * de la tira (el terreno, la hora de entonces y los enemigos calcados de su familia).
 */
function questReplayNow(s: GameState, f: BossFight, q: NonNullable<BossFight['quest']>): MarchNow {
  const part = (((q.at % DAY_SECONDS) + DAY_SECONDS) % DAY_SECONDS) / DAY_SECONDS;
  const heroes = f.heroes
    .map((c) => s.heroes.find((h) => h.id === c.id))
    .filter((h): h is Hero => !!h);
  return {
    seed: q.seed,
    terrain: q.terrain,
    crew: f.heroes,
    mode: 'fight',
    night: part >= DUSK || part < 0.04,
    home: false,
    foe: q.foe,
    foes: stripFoes(q),
    sim: f.sim?.setup,
    ...(grutaDe(f) ? { lugar: 'gruta' } : {}),
    pace: 1,
    won: f.won,
    wild: 1,
    hour: hourAt(q.at),
    weather: 'claro',
    day: Math.floor(q.at / DAY_SECONDS) + 1,
    dress: Object.fromEntries(heroes.filter((h) => h.dress).map((h) => [h.id, h.dress!])),
  };
}

/** Quién está en el suelo (sin vida: le llevan los demás). */
export const isDown = (h: Hero) => hpOf(h) <= 0;
