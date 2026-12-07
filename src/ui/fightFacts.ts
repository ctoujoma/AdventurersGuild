import { engineFor } from '../core/motor';
import type { BossFight } from '../core/model';

/** Lo que cuenta la tarjeta del final de una pelea (F2): el mejor golpe y quién más quitó. */
export interface FightFacts {
  /** El golpe más fuerte del grupo: de quién, cuánto y si fue crítico. */
  best?: { id: string; amount: number; crit: boolean };
  /** Quien más vida quitó en toda la pelea. */
  top?: { id: string; dealt: number };
}

/**
 * Los datos de la pelea tal como la enseña la repetición (`world/visor/replay.ts` la juega igual:
 * sin órdenes y con las habilidades solas). Sin la pelea guardada, nada.
 */
export function fightFacts(f: BossFight): FightFacts {
  if (!f.sim) return {};
  const ids = new Set(f.heroes.map((h) => h.id));
  const c = engineFor(f.sim.setup).combat(f.sim.setup, [], true);
  c.run();
  const out: FightFacts = {};
  const dealt = new Map<string, number>();
  for (const e of c.events) {
    if (e.kind !== 'hit' || !ids.has(e.from)) continue;
    if (!out.best || e.amount > out.best.amount)
      out.best = { id: e.from, amount: Math.round(e.amount), crit: e.crit };
    dealt.set(e.from, (dealt.get(e.from) ?? 0) + e.dealt);
  }
  for (const [id, d] of dealt) if (!out.top || d > out.top.dealt) out.top = { id, dealt: d };
  return out;
}
