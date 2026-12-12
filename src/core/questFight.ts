/**
 * La pelea de un encargo sin jefe, de verdad (usuario, 4 de diciembre): el encargo lo sigue
 * decidiendo la tirada (decisión A6), pero al empezar la pelea ya se sabe cómo acabará (la tirada
 * se hace con su propia semilla, `resolverRng`, y da lo mismo ahora que al resolverse). Con eso se
 * juega una pelea con el motor común (el grupo de verdad contra los enemigos de su familia, tantos
 * como dibuja la tira) que acabe igual: se prueban semillas y, si hace falta, enemigos más fuertes
 * o más flojos, hasta que el motor gane o pierda como la tirada (y, si se puede, caigan los que
 * vuelven heridos). La tira la repite tal cual (`world/visor/replay.ts`), con cada golpe y cifra.
 */
import type { BossKind } from '../data/bosses';
import type { FoeId } from '../data/enemigos';
import { bossOf } from './chains';
import { packUnits, setupCombat, type CombatSetup } from './combat';
import { replayCombat } from './motor';
import { heroUnit } from './ficha';
import { hpOf } from './health';
import { foeCount, journey, type FoeKind } from './journey';
import { DAY_SECONDS } from './balance';
import type { BossFight, GameState, Mission, Outcome } from './model';
import { msg } from '../textos';
import { equip, resolveMission } from './resolve';
import { Rng } from './rng';

/** Con qué golpes pelea cada familia en el motor (las mismas criaturas de las expediciones). */
const FOE_ENGINE: Record<FoeKind, BossKind> = {
  bestia: 'bestia',
  trasgo: 'bestia',
  bandido: 'bestia',
  muerto: 'ahogado',
  alimana: 'sierpe',
  grande: 'jabali',
};

/** Su ficha (T3.1, desde la v2): la de un enemigo de las expediciones de esa familia. */
const FOE_DEF: Record<FoeKind, FoeId> = {
  bestia: 'lobos',
  trasgo: 'trasgos',
  bandido: 'contrabandistas',
  muerto: 'ahogado_suelto',
  alimana: 'culebra',
  grande: 'trol',
};

/** Semillas que se prueban antes de conformarse con la más parecida. */
const TRIES = 60;
/** Cuánto más fuertes (o flojos) se hacen los enemigos cada cuatro intentos fallidos. */
const STEP_MULT = 0.15;

/** El dado de la tirada de un encargo: el mismo al empezar la pelea y al resolverse. */
export const resolverRng = (m: Mission) => new Rng(`tirada-${m.id}`);

const bad = (o: Outcome) => o === 'Fracaso' || o === 'Desastre';

/** Si a un encargo le toca ya jugar su pelea (`part`: parte del día de ahora, como en `game.ts`). */
export function fightDue(m: Mission, part: number): boolean {
  if (m.done || m.waiting || m.fight || bossOf(m.quest)) return false;
  const j = journey(m);
  if (!j.fight) return false;
  const days = Math.max(1, m.quest.days);
  return (days - m.daysLeft + part) / days >= j.fight.from - 1e-9;
}

/**
 * Cómo acabará el encargo: la tirada de verdad sobre una copia de la partida (no cambia nada).
 * Devuelve si ganan y quiénes vuelven heridos o no vuelven.
 */
export function previewOutcome(s: GameState, m: Mission): { won: boolean; hurt: string[] } {
  const copy = structuredClone(s);
  const mc = copy.missions.find((x) => x.id === m.id) ?? structuredClone(m);
  const r = resolveMission(copy, mc, resolverRng(m));
  const hurt = m.heroIds.filter((id) => {
    const h = copy.heroes.find((x) => x.id === id);
    return !h || h.status === 'herido' || h.status === 'muerto' || h.status === 'desaparecido';
  });
  return { won: !bad(r.outcome), hurt };
}

/** La pelea con los enemigos a `mult` de su fuerza y la semilla `k`. */
function setupFor(s: GameState, m: Mission, mult: number, k: number): CombatSetup {
  const party = m.heroIds
    .map((id) => s.heroes.find((h) => h.id === id))
    .filter((h) => !!h && h.status !== 'muerto' && h.status !== 'desaparecido');
  const armed = equip(party as NonNullable<(typeof party)[number]>[], s.fac);
  const heroes = armed.map((h) => heroUnit(h, { fac: s.fac, party: armed }));
  const j = journey(m);
  const n = Math.max(1, m.quest.challenges.length);
  const diff = m.quest.challenges.reduce((a, c) => a + c.diff, 0) / n;
  const engine = FOE_ENGINE[j.foe];
  const foes = packUnits(engine, diff, foeCount(j), 0, { foe: FOE_DEF[j.foe] }).map((u) => ({
    ...u,
    max: Math.max(1, Math.round(u.max * mult)),
    atk: u.atk * mult,
  }));
  const setup = setupCombat(`pelea-${m.id}-${k}`, engine, heroes, foes);
  for (const u of setup.units) {
    const h = party.find((x) => x?.id === u.id);
    if (h) u.hp = Math.max(1, Math.round(u.max * hpOf(h)));
  }
  return setup;
}

/**
 * La pelea de verdad que acaba como `want` (ganan o pierden); entre las que lo hacen, la que tumba
 * a los que vuelven heridos (`hurt`) y a pocos más. Si ninguna acaba así, la más fuerte o la más
 * floja que se ha probado (no debería pasar).
 */
export function fightLike(
  s: GameState,
  m: Mission,
  want: { won: boolean; hurt: readonly string[] },
): { setup: CombatSetup; won: boolean } {
  let best: { setup: CombatSetup; score: number } | null = null;
  let last: CombatSetup | null = null;
  for (let k = 0; k < TRIES; k++) {
    const step = Math.floor(k / 4);
    // Si tienen que perder, enemigos más fuertes; si tienen que ganar, más flojos.
    const mult = want.won ? 1 / (1 + STEP_MULT * step) : 1 + STEP_MULT * step;
    const setup = setupFor(s, m, mult, k);
    last = setup;
    const res = replayCombat(setup);
    if (res.won !== want.won) continue;
    const missing = want.hurt.filter((id) => !res.downed.includes(id)).length;
    const extra = res.downed.filter((id) => !want.hurt.includes(id)).length;
    const score = missing * 3 + extra;
    if (!best || score < best.score) best = { setup, score };
    if (score === 0) break;
  }
  return best
    ? { setup: best.setup, won: want.won }
    : { setup: last!, won: replayCombat(last!).won };
}

/** Juega la pelea de un encargo al empezar: acaba como acabará su tirada (`at`: cuándo empezó). */
export function questFight(s: GameState, m: Mission): NonNullable<Mission['fight']> {
  return {
    ...fightLike(s, m, previewOutcome(s, m)),
    at: (s.day - 1) * DAY_SECONDS + (s.clock ?? 0),
  };
}

/**
 * La pelea de un encargo para el informe («Ver la pelea»): la de verdad, con lo justo para
 * repetirla con la escena del visor. `roster`: el grupo como quedó.
 */
export function questFightRecord(m: Mission, roster: BossFight['heroes']): BossFight | undefined {
  const f = m.fight;
  if (!f) return undefined;
  const j = journey(m);
  return {
    boss: f.setup.boss,
    place: m.quest.place,
    won: f.won,
    heroes: roster,
    sim: { setup: f.setup, orders: [], auto: true },
    foe: msg('expediciones.pelea.nombre', { enemigos: msg(`viaje.enemigos.${j.foe}`) }),
    where: m.quest.title,
    terrain: j.terrain,
    quest: {
      seed: j.seed,
      foe: j.foe,
      terrain: j.terrain,
      ...(j.wet ? { wet: true } : {}),
      at: f.at ?? 0,
    },
  };
}
