/**
 * El «Campo de pruebas» del combate (solo con Beta): una pelea de prueba en directo, con la
 * pantalla nueva, contra un jefe o un enemigo de expedición, con un grupo de serie o el del
 * guardado y al nivel que se elija. No toca la partida: el grupo es una copia y la pelea no da ni
 * quita nada.
 */
import type { BossKind } from '../data/bosses';
import { msg } from '../textos';
import { CHAINS } from '../data/chains';
import { foeUnits, heroUnit, setupCombat } from './combat';
import { fightRoster } from './chains';
import { battleSetup, TERRAIN } from './expedition';
import { newGame } from './game';
import { generateHero, homePower } from './generate';
import { ATTR_MAX, LEVEL_MAX } from './balance';
import { MAIN_ATTR, equip } from './resolve';
import { Rng } from './rng';
import type { BossFight, Expedition, GameState, Heading, Hero } from './model';
import type { ClassId } from './party';

/** Lo que se puede probar. */
export type Prueba =
  { kind: 'jefe'; boss: BossKind } | { kind: 'expedicion'; heading: Heading; foe: number };

/** La lejanía de las peleas de expedición de prueba (días): con sus esbirros, los grandes. */
export const PRUEBA_LEJOS = 6;

/** El grupo de serie: un guerrero, un mago, una clériga y un pícaro (siempre los mismos). */
const SERIE: ClassId[] = ['guerrero', 'mago', 'clerigo', 'picaro'];

/** Un héroe a otro nivel: su atributo principal sube (o baja) lo mismo, como al subir de nivel. */
function aNivel(h: Hero, lvl: number): void {
  const n = Math.max(1, Math.min(LEVEL_MAX, lvl));
  const a = MAIN_ATTR[h.cls];
  h.attrs[a] = Math.max(1, Math.min(ATTR_MAX, h.attrs[a] + n - h.lvl));
  h.lvl = n;
}

/**
 * El grupo de la prueba (copias, a lo sumo cuatro): el del guardado (los que siguen vivos, los de
 * más nivel) o el de serie. Todos sanos y, con `lvl`, a ese nivel.
 */
export function grupoPrueba(s: GameState | null, lvl: number | null): Hero[] {
  const vivos = (s?.heroes ?? []).filter(
    (h) => h.status !== 'muerto' && h.status !== 'desaparecido',
  );
  const rng = new Rng('campo-de-pruebas');
  const base = vivos.length
    ? [...vivos].sort((a, b) => b.lvl - a.lvl).slice(0, 4)
    : SERIE.map((cls, i) => generateHero(rng, `prueba-${i}`, { rank: 0, tab: 1, cls }));
  return base.map((h) => {
    const c: Hero = structuredClone(h);
    c.status = 'ok';
    delete c.hp;
    if (lvl !== null) aNivel(c, lvl);
    else if (!vivos.length) aNivel(c, 5);
    return c;
  });
}

/** El sitio de cada jefe (el del paso de su historia). */
const sitioDe = (boss: BossKind): string =>
  CHAINS.flatMap((c) => c.steps).find((st) => st.boss === boss)?.place ?? '';

/** Los héroes de la pelea, armados (como en un encargo). */
function battleUnits(m: GameState) {
  const armed = equip(m.heroes, m.fac);
  return armed.map((h) => heroUnit(h, { fac: m.fac, party: armed }));
}

/** Una partida de usar y tirar con el grupo de la prueba (para montar la pelea). */
function mesa(heroes: Hero[], s: GameState | null): GameState {
  const m = newGame('campo');
  m.heroes = heroes;
  if (s) m.fac = s.fac;
  return m;
}

/**
 * La pelea de prueba, lista para jugarla en directo (`BossFight`). Contra un jefe, como un encargo
 * de tres pruebas a la medida del grupo; contra uno de expedición, como si saliera a seis días.
 */
export function peleaPrueba(
  p: Prueba,
  heroes: Hero[],
  s: GameState | null,
  seed: string,
): BossFight {
  const m = mesa(heroes, s);
  const roster = fightRoster(heroes);
  if (p.kind === 'jefe') {
    const n = 3;
    const diff = Math.round(2 * (homePower(heroes) ?? 5));
    const setup = setupCombat(seed, p.boss, battleUnits(m), foeUnits(p.boss, diff, n));
    return {
      boss: p.boss,
      place: sitioDe(p.boss),
      won: false,
      heroes: roster,
      sim: { setup, orders: [] },
    };
  }
  const e: Expedition = {
    id: 'campo',
    heading: p.heading,
    heroIds: heroes.map((h) => h.id),
    seed,
    from: 0,
    hours: 0,
    rations: 0,
    took: 0,
    bag: { gold: 0, mats: {} },
    log: [],
    warned: 0,
    won: 0,
    lost: 0,
  };
  const setup = battleSetup(m, e, PRUEBA_LEJOS, p.foe, 1, false, 0.5);
  const enemigos = msg(`expediciones.enemigos.${p.heading}.${p.foe}`);
  return {
    boss: setup.boss,
    place: '',
    won: false,
    heroes: roster,
    sim: { setup, orders: [] },
    foe: msg('expediciones.pelea.nombre', { enemigos }),
    where: msg('expediciones.pelea.donde', { rumbo: p.heading, dias: PRUEBA_LEJOS }),
    terrain: TERRAIN[p.heading],
    exp: {
      heading: p.heading,
      foe: p.foe,
      dist: PRUEBA_LEJOS,
      home: false,
      at: 0,
      weather: 'claro',
    },
  };
}
