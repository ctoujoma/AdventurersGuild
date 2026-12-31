/**
 * Objetivos siempre activos: siempre tres; al cumplir uno se cobra, se apunta en el Libro y sale
 * otro. Se miran con el juego abierto (en cada `tick`) y al amanecer. Los datos están en
 * `data/goals.ts`; las piezas que se ganan, en `data/unlocks.ts`.
 */
import { GOALS, GOAL_LOG, GOAL_SLOTS, type GoalDef } from '../data/goals';
import { TINT_IDS, type TintId } from '../data/custom';
import { FEATS } from '../data/feats';
import { FREE, unlockMsg, unlockName, type UnlockId } from '../data/unlocks';
import { GOAL_RANK_GOLD, RANKS, levelRank, rankIndex, roomMax } from './balance';
import { grant, statValue } from './feats';
import type { ActiveGoal, ChipKind, GameState, Goals, Reward } from './model';
import { isBeta } from './motor/beta';
import { Rng } from './rng';
import { active } from './rooms';
import { expeditionsOpen } from './materials';
import { type Msg, type Txt, msg, t, tx } from '../textos';

const defOf = (id: string) => GOALS.find((g) => g.id === id);

/** Nivel más alto en uso de un tipo de sala (0 si no hay). */
const roomLevel = (s: GameState, type: string) =>
  Math.max(0, ...s.building.rooms.filter((r) => r.type === type).map((r) => active(r).level));

/** Lo que vale ahora lo que mide un objetivo (sin restar la base). */
function measure(s: GameState, d: GoalDef): number {
  if ('stat' in d) return statValue(s, d.stat);
  if ('room' in d) return roomLevel(s, d.room);
  if (d.have === 'beer') return s.beer;
  if (d.have === 'food') return s.food;
  if (d.have === 'workers') return s.workers.length;
  if (d.have === 'rep') return s.rep;
  if (d.have === 'safe') return statValue(s, 'safeDays');
  if (d.have === 'far') return Math.floor(Math.max(0, ...Object.values(s.expBest ?? {})));
  if (d.have === 'level')
    return Math.max(0, ...s.heroes.filter((h) => h.status !== 'muerto').map((h) => h.lvl));
  return s.heroes.filter((h) => h.status !== 'muerto' && h.status !== 'desaparecido').length;
}

/** Cuánto lleva un objetivo en curso (de 0 a lo que pide). */
export function goalProgress(s: GameState, g: ActiveGoal): number {
  const d = defOf(g.id);
  if (!d) return 0;
  return Math.max(0, Math.min(g.target, measure(s, d) - g.base));
}

/** Si un objetivo puede salir ahora: no repetido (salvo los de contar) y que aún no esté hecho. */
function available(s: GameState, d: GoalDef, goals: Goals): boolean {
  if (goals.active.some((g) => g.id === d.id)) return false;
  if (!('room' in d) && d.exp && !expeditionsOpen(s)) return false;
  if ('stat' in d)
    return (
      s.day >= (d.fromDay ?? 0) &&
      rankIndex(s.rep) >= (d.fromRank ?? 0) &&
      (!d.needs || d.needs.some((t) => roomLevel(s, t) > 0))
    );
  if (goals.done[d.id]) return false;
  if ('room' in d) {
    // La sala ya está, un nivel por debajo, y el siguiente se puede hacer con el rango de ahora.
    return (
      roomLevel(s, d.room) === d.level - 1 &&
      d.level <= roomMax(d.room) &&
      levelRank(d.room, d.level) <= rankIndex(s.rep)
    );
  }
  if (d.after && !goals.done[d.after]) return false;
  return measure(s, d) < d.n;
}

/** Saca un objetivo nuevo con lo que pide y su premio (los que se repiten piden y dan más). */
function make(s: GameState, d: GoalDef, goals: Goals): ActiveGoal {
  const times = goals.done[d.id] ?? 0;
  if ('stat' in d) {
    const target = d.n + d.step * times;
    const r = d.reward;
    const reward: Reward = { ...r };
    // Cada vez que se cumple, más; y con el rango, la caja es más grande (`GOAL_RANK_GOLD`).
    const rank = GOAL_RANK_GOLD[rankIndex(s.rep)] ?? GOAL_RANK_GOLD.at(-1)!;
    if (r.gold) reward.gold = Math.round((r.gold * (1 + 0.5 * times) * rank) / 5) * 5;
    if (r.rep) reward.rep = r.rep + Math.floor(times / 2);
    return {
      id: d.id,
      text: msg(d.text, { n: target }),
      base: measure(s, d),
      target,
      reward,
    };
  }
  if ('room' in d)
    return {
      id: d.id,
      text: goalMsg(d),
      base: 0,
      target: d.level,
      reward: d.reward,
    };
  return {
    id: d.id,
    text: goalMsg(d),
    base: 0,
    target: d.n,
    reward: d.reward,
  };
}

/** Si hay algo que hacer con los objetivos (faltan, o alguno está cumplido). */
export function goalsPending(s: GameState): boolean {
  const g = s.goals;
  if (!g || g.active.length < GOAL_SLOTS) return true;
  return g.active.some((a) => goalProgress(s, a) >= a.target);
}

/**
 * Cobra los objetivos cumplidos, los apunta en el Libro y rellena hasta tres. Muta `s` (una
 * copia entera: el premio toca la caja, el arcón y las piezas) y deja lo que se cuenta en `out`.
 */
export function checkGoals(s: GameState, rng: Rng, out: { t: Txt; k?: ChipKind }[]): void {
  const goals: Goals = s.goals ?? { active: [], done: {}, log: [] };
  s.goals = goals;
  for (const g of [...goals.active]) {
    if (goalProgress(s, g) < g.target) continue;
    const what = grant(s, rng, g.reward);
    goals.active = goals.active.filter((a) => a !== g);
    goals.done[g.id] = (goals.done[g.id] ?? 0) + 1;
    goals.log.unshift({ day: s.day, text: g.text, reward: what });
    goals.log.length = Math.min(goals.log.length, GOAL_LOG);
    out.push({ t: msg('objetivos.cumplido', { objetivo: g.text, premio: what }), k: 'good' });
  }
  while (goals.active.length < GOAL_SLOTS) {
    const pool = GOALS.filter((d) => available(s, d, goals));
    if (!pool.length) break;
    // Las salas pesan más: es lo que hace crecer la taberna.
    const d = rng.weighted(pool.map((x) => [x, 'room' in x ? 3 : 'stat' in x ? 2 : 1] as const));
    goals.active.push(make(s, d, goals));
  }
}

/** Mira los objetivos con el juego abierto (en el `tick`): copia y cobra solo si hace falta. */
export function tickGoals(s: GameState): { next: GameState; news: { t: Txt; k?: ChipKind }[] } {
  if (!goalsPending(s)) return { next: s, news: [] };
  const next = structuredClone(s);
  const rng = new Rng(next.rng);
  const news: { t: Txt; k?: ChipKind }[] = [];
  checkGoals(next, rng, news);
  next.rng = rng.save();
  return { next, news };
}

// ---------- Lo que se ve y se gana ----------

/** De qué hazaña (y en qué nivel) o de qué objetivo sale cada pieza. */
const SOURCES = new Map<UnlockId, { feat: (typeof FEATS)[number]; tier: number } | GoalDef>();
for (const d of GOALS) if (d.reward.unlock) SOURCES.set(d.reward.unlock, d);
for (const feat of FEATS)
  feat.rewards.forEach((r, tier) => r.unlock && SOURCES.set(r.unlock, { feat, tier }));

/**
 * Si la partida tiene una pieza: las de serie, las cobradas y las que ya están ganadas aunque no
 * se cobraran (el premio es posterior a la hazaña, o la sala se mejoró sin que saliera el
 * objetivo: si no, no habría forma de conseguirlas).
 */
export function hasUnlock(s: GameState, id: UnlockId): boolean {
  if (FREE.includes(id) || (s.unlocks ?? []).includes(id)) return true;
  const from = SOURCES.get(id);
  if (!from) return false;
  if ('feat' in from) return (s.feats?.[from.feat.id] ?? 0) > from.tier;
  if (s.goals?.done[from.id]) return true;
  if ('stat' in from) return false;
  // El rango que ya se pisó cuenta, aunque la fama haya bajado.
  if ('have' in from && from.have === 'rep' && from.n <= (RANKS[s.rankSeen ?? 0]?.at ?? 0))
    return true;
  return measure(s, from) >= ('room' in from ? from.level : from.n);
}

/**
 * Al amanecer: se guardan las piezas ya ganadas que nadie había apuntado (el premio llegó después que
 * la hazaña, o la sala se mejoró sin que saliera su objetivo). Así se cuentan y no se pierden aunque
 * luego baje la fama o se derribe la sala.
 */
export function guardaGanadas(s: GameState, news: { t: Txt; k?: ChipKind }[]): void {
  const nuevas = [...SOURCES.keys()].filter((id) => !s.unlocks?.includes(id) && hasUnlock(s, id));
  if (!nuevas.length) return;
  s.unlocks = [...(s.unlocks ?? []), ...nuevas];
  news.push({
    t: msg('objetivos.ya_ganado', { cosas: msg('general.lista', { xs: nuevas.map(unlockMsg) }) }),
    k: 'good',
  });
}

/**
 * Lo que falta para ganar una pieza, para enseñarlo al tocarla: qué hay que hacer, cuánto lleváis y
 * cuánto pide. Null si es de serie.
 */
export function unlockProgress(
  s: GameState,
  id: UnlockId,
): { text: string; v: number; n: number } | null {
  const from = SOURCES.get(id);
  if (!from) return null;
  const [text, v, n] =
    'feat' in from
      ? [
          t(from.feat.text, { n: from.feat.tiers[from.tier]! }),
          statValue(s, from.feat.stat),
          from.feat.tiers[from.tier]!,
        ]
      : [tx(goalMsg(from)), measure(s, from), 'room' in from ? from.level : from.n];
  return { text, v: Math.max(0, Math.min(v, n)), n };
}

/**
 * Los colores que se enseñan: los que se tienen, primero, y luego los que faltan. Los que solo se
 * ganan con Beta no salen sin ella: no se enseña nada que no se pueda conseguir.
 */
export function tintsToShow(s: GameState): TintId[] {
  const has = TINT_IDS.filter((id) => hasUnlock(s, `tint:${id}`));
  const rest = TINT_IDS.filter((id) => {
    const from = SOURCES.get(`tint:${id}`);
    return !has.includes(id) && (isBeta() || !(from && 'feat' in from && from.feat.beta));
  });
  return [...has, ...rest];
}

/** De dónde sale una pieza, para decirlo junto al candado. */
export function unlockSource(id: UnlockId): string | null {
  const from = SOURCES.get(id);
  if (!from) return null;
  if ('feat' in from)
    return t('objetivos.fuente_hazana', {
      nombre: from.feat.name,
      nivel: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][from.tier],
    });
  return t('objetivos.fuente', { objetivo: goalMsg(from) });
}

/** El texto de un objetivo tal como sale la primera vez (con su cifra o su sala). */
export function goalMsg(d: GoalDef): Msg {
  if ('room' in d)
    return msg(d.text, { sala: msg(`salas.salas.${d.room}.nombre`), nivel: d.level });
  return msg(d.text, { n: d.n });
}

/** El texto de un objetivo en curso, escrito. */
export const goalText = (g: ActiveGoal) => tx(g.text);

export { unlockName };
