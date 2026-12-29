/**
 * El «Campo de pruebas» del combate (solo con Beta): una pelea de prueba en directo, con la
 * pantalla nueva, contra un jefe o un enemigo de expedición, con un grupo de serie o el del
 * guardado y al nivel que se elija. No toca la partida: el grupo es una copia y la pelea no da ni
 * quita nada.
 */
import { guardianOf } from '../data/rivales';
import { LIBRE } from './arboles';
import type { BossKind } from '../data/bosses';
import { msg } from '../textos';
import { HISTORIAS } from '../data/chains';
import {
  conGolpe,
  foeUnits,
  fuerzaRevancha,
  heroUnit,
  jefeFuerza,
  questFoes,
  setupCombat,
} from './combat';
import { fightRoster } from './chains';
import { battleSetup, TERRAIN } from './expedition';
import { newGame } from './game';
import { deLeyenda } from './hilos';
import { isBeta } from './motor/beta';
import type { LeyendaId } from '../data/hilos';
import { generateHero, homePower } from './generate';
import { ATTR_MAX, LEVEL_MAX } from './balance';
import { MAIN_ATTR, equip } from './resolve';
import { Rng } from './rng';
import type { BossFight, Expedition, ExpWeather, GameState, Heading, Hero } from './model';
import { RESPUESTAS, type AtaqueId, type RespuestaId } from './clases';
import { moveOf, type MoveDef, type MoveUse } from './movimientos';
import { FOES, type FoeDef, type FoeId } from '../data/enemigos';
import type { ClassId } from './party';
import { ARMAS_DE, type ArmaId } from './armas';

/**
 * Lo que se puede probar. En las de expedición, lo que se puede elegir (Campo de pruebas, pantalla
 * aparte): el guardián del rumbo (`foe`, su índice), cuántos, la lejanía y lo fuerte que sale.
 */
export type Prueba =
  // (`vez`: su versión, la de Platino, Mitril o Leyenda; `core/revanchas.ts`.)
  | { kind: 'jefe'; boss: BossKind; vez?: number }
  | {
      kind: 'expedicion';
      heading: Heading;
      foe: number;
      guardian?: boolean;
      many?: number;
      dist?: number;
      roll?: number;
    };

/**
 * Un héroe montado a mano: su clase, su nivel y, si se elige, su ataque y su respuesta (y, desde el
 * nivel 15, su segundo especial). Del árbol entero de su clase, sin rama ni nivel (`LIBRE`).
 */
export interface HeroeMano {
  cls: ClassId;
  lvl: number;
  ataque?: AtaqueId;
  ataque2?: AtaqueId;
  respuesta?: RespuestaId;
  /** Con qué arma pelea (Armas); sin elegir, la primera de su clase. */
  arma?: ArmaId;
  /** O con una legendaria (para ver sus efectos). */
  leyenda?: LeyendaId;
}

/** Quién aguanta en la prueba (para mirar con calma): nadie, los héroes o todos (vida ×`AGUANTE`). */
export type Aguante = 'nadie' | 'heroes' | 'todos';
export const AGUANTE = 20;

/** Lo que se elige en el Campo de pruebas para una pelea. */
export interface Montaje {
  pelea: Prueba;
  /** El grupo: el de serie, el del guardado o a mano (`mano`). */
  grupo: 'serie' | 'guardado' | 'mano';
  mano: HeroeMano[];
  /** El nivel del de serie o del guardado (null: el suyo). */
  lvl: number | null;
  /** La hora del día (null: la de la partida) y el tiempo (null: el del sitio). */
  hora: number | null;
  tiempo: ExpWeather | null;
  /** La semilla: la misma, la misma pelea (con las mismas órdenes). */
  semilla: string;
  aguante: Aguante;
}

/** La lejanía de las peleas de expedición de prueba (días): con sus esbirros, los grandes. */
export const PRUEBA_LEJOS = 6;

/** El grupo de serie: un guerrero, un mago, una clériga y un pícaro (siempre los mismos). */
const SERIE: ClassId[] = ['guerrero', 'mago', 'clerigo', 'picaro'];

/** Un héroe a otro nivel: su atributo principal sube (o baja) lo mismo, como al subir de nivel. */
/**
 * Los héroes de serie y los montados a mano, sin rasgos: el de su clase, tal cual (un cobarde al
 * azar iba y venía en cada golpe). Los del guardado llevan los suyos.
 */
function sinRasgos(h: Hero): Hero {
  h.traits = [];
  return h;
}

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
    : SERIE.map((cls, i) => sinRasgos(generateHero(rng, `prueba-${i}`, { rank: 0, tab: 1, cls })));
  return base.map((h) => {
    const c: Hero = structuredClone(h);
    c.status = 'ok';
    delete c.hp;
    if (lvl !== null) aNivel(c, lvl);
    else if (!vivos.length) aNivel(c, 5);
    return c;
  });
}

/** El grupo montado a mano (copias nuevas, a su nivel y con lo que se eligió). */
export function grupoMano(mano: readonly HeroeMano[]): Hero[] {
  const rng = new Rng('campo-a-mano');
  return mano.slice(0, 4).map((m, i) => {
    const h = sinRasgos(generateHero(rng, `mano-${i}`, { rank: 0, tab: 1, cls: m.cls }));
    aNivel(h, m.lvl);
    const kit = {
      ...(m.ataque ? { ataque: m.ataque } : {}),
      ...(m.ataque2 ? { ataque2: m.ataque2 } : {}),
      ...(m.respuesta ? { respuesta: m.respuesta } : {}),
    };
    if (Object.keys(kit).length) h.kit = kit;
    if (m.leyenda && isBeta()) {
      h.worn = { ...h.worn, arma: { id: `mano-${i}-arma`, ...deLeyenda(m.leyenda) } };
      return h;
    }
    return Object.assign(h, { serie: m.arma ?? ARMAS_DE[m.cls][0]! });
  });
}

/** El grupo de un montaje. */
export function grupoDe(m: Montaje, s: GameState | null): Hero[] {
  if (m.grupo === 'mano' && m.mano.length) return grupoMano(m.mano);
  return grupoPrueba(m.grupo === 'guardado' ? s : null, m.lvl);
}

/**
 * La pelea de un montaje del Campo de pruebas: la de `peleaPrueba`, con su semilla, la hora y el
 * tiempo elegidos y, si se pide, más vida a los héroes o a todos (no cambia el motor).
 */
export function peleaMontada(m: Montaje, s: GameState | null): BossFight {
  const f = peleaPrueba(m.pelea, grupoDe(m, s), s, m.semilla || 'campo');
  if (m.hora !== null) f.hora = m.hora;
  if (m.tiempo !== null) {
    f.tiempo = m.tiempo;
    if (f.exp) f.exp.weather = m.tiempo;
  }
  if (m.aguante !== 'nadie')
    for (const u of f.sim!.setup.units)
      if (m.aguante === 'todos' || u.side === 'h') {
        u.max *= AGUANTE;
        u.hp *= AGUANTE;
      }
  return f;
}

/** El sitio de cada jefe (el del paso de su historia). */
const sitioDe = (boss: BossKind): string =>
  HISTORIAS.flatMap((c) => c.steps).find((st) => st.boss === boss)?.place ?? '';

/** Los héroes de la pelea, armados (como en un encargo). */
function battleUnits(m: GameState) {
  const armed = equip(m.heroes, m.fac);
  return armed.map((h) => heroUnit(h, { fac: m.fac, party: armed, arbol: m.arbol }));
}

/** Una partida de usar y tirar con el grupo de la prueba (para montar la pelea). */
function mesa(heroes: Hero[], s: GameState | null): GameState {
  const m = newGame('campo');
  m.heroes = heroes;
  // Los suyos, con lo que tienen aprendido; los de prueba, con todo abierto (sin rama ni nivel).
  const suyos = !!s?.heroes.some((h) => h.id === heroes[0]?.id);
  m.arbol = (suyos && s?.arbol) || LIBRE;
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
    // En su revancha, como en el juego: la fuerza sale del nivel del grupo.
    const nv = heroes.map((h) => h.lvl);
    const fuerza = p.vez && jefeFuerza(p.boss, nv, 4);
    const foes = fuerza
      ? conGolpe(p.boss, questFoes(p.boss, [], seed, fuerza * fuerzaRevancha(p.vez)), p.vez)
      : foeUnits(p.boss, diff, n);
    const setup = setupCombat(seed, p.boss, battleUnits(m), foes);
    if (fuerza) setup.revancha = p.vez;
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
  const dist = p.dist ?? PRUEBA_LEJOS;
  const setup = battleSetup(m, e, dist, p.foe, 1, !!p.guardian, p.roll ?? 0.5, p.many);
  const enemigos = p.guardian
    ? msg(`expediciones.guardianes.${guardianOf(p.heading, p.foe).key}`)
    : msg(`expediciones.enemigos.${p.heading}.${p.foe}`);
  return {
    boss: setup.boss,
    place: '',
    won: false,
    heroes: roster,
    sim: { setup, orders: [] },
    foe: msg('expediciones.pelea.nombre', { enemigos }),
    where: msg('expediciones.pelea.donde', { rumbo: p.heading, dias: dist }),
    terrain: TERRAIN[p.heading],
    exp: {
      heading: p.heading,
      foe: p.foe,
      dist,
      home: false,
      at: 0,
      weather: 'claro',
      ...(p.guardian ? { guardian: true } : {}),
    },
  };
}

/**
 * El Muñeco: lo que dijo la reacción. Con el color de la intención que no para, «color equivocado»
 * (aunque fuera a tiempo); si no, antes de que avisara, mientras avisaba (a tiempo) o ya soltada.
 */
export type Veredicto = 'a_tiempo' | 'antes' | 'tarde' | 'color';

/**
 * Juzga una reacción como el motor (`RESPUESTAS[r].color`, el color de la intención): `t`,
 * segundos desde que empezó a avisar; `warn`, lo que avisa. `margen`: lo que le sobraba (a tiempo:
 * lo que faltaba para soltarlo) o le faltaba (antes y tarde), en s.
 */
export function juzgar(
  r: RespuestaId,
  m: Pick<MoveDef, 'family' | 'warn'>,
  t: number,
): { v: Veredicto; margen: number } {
  const margen = t < 0 ? -t : t > m.warn ? t - m.warn : m.warn - t;
  if (RESPUESTAS[r].color !== m.family) return { v: 'color', margen };
  return { v: t < 0 ? 'antes' : t > m.warn ? 'tarde' : 'a_tiempo', margen };
}

/**
 * Los movimientos que avisan de un enemigo (su ficha y sus fases, sin repetir): los que se pueden
 * lanzar en el Muñeco. Uno nuevo en la ficha sale solo.
 */
export function avisosDe(foe: FoeId): (MoveDef & MoveUse)[] {
  const d: FoeDef = FOES[foe];
  const todos = [...d.moves, ...(d.fases ?? []).flatMap((f) => f.moves)].map(moveOf);
  const vistos = new Set<string>();
  return todos.filter((m) => {
    const k = `${m.id}:${m.name ?? ''}`;
    if (m.warn <= 0 || vistos.has(k)) return false;
    vistos.add(k);
    return true;
  });
}
