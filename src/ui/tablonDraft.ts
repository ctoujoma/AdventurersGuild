import { equip, questEstimate } from '../core/resolve';
import type { GameState, Hero, Quest } from '../core/model';
import { skill, type Estimate, type SkillId } from '../core/party';

/** I7: los grupos a medio formar en el tablón, uno por nota (id del encargo → ids de héroes). */
export type Drafts = Record<string, string[]>;

/** Quién puede salir desde la bandeja: en casa y sin guardia (como el grupo sugerido). */
export const trayHeroes = (s: GameState): Hero[] =>
  s.heroes.filter((h) => h.status === 'ok' && !h.guard);

/**
 * Pone a alguien en la nota de un encargo (y lo quita de la que estuviera). Sin sitio, nada:
 * `full` dice que no cabe.
 */
export function placeHero(
  drafts: Drafts,
  hero: string,
  quest: Pick<Quest, 'id' | 'slots'>,
): { drafts: Drafts; full: boolean } {
  const mine = drafts[quest.id] ?? [];
  if (mine.includes(hero)) return { drafts, full: false };
  if (mine.length >= quest.slots) return { drafts, full: true };
  const out: Drafts = {};
  for (const [q, ids] of Object.entries(drafts)) {
    const rest = ids.filter((id) => id !== hero);
    if (rest.length) out[q] = rest;
  }
  out[quest.id] = [...(out[quest.id] ?? []), hero];
  return { drafts: out, full: false };
}

/** Quita a alguien de una nota (vuelve a la bandeja). */
export function dropHero(drafts: Drafts, hero: string, questId: string): Drafts {
  const rest = (drafts[questId] ?? []).filter((id) => id !== hero);
  const out = { ...drafts };
  if (rest.length) out[questId] = rest;
  else delete out[questId];
  return out;
}

/**
 * Los grupos que siguen valiendo: sin encargos que ya no están ni héroes que ya no pueden salir
 * (se han ido, están heridos o de guardia).
 */
export function liveDrafts(s: GameState, drafts: Drafts): Drafts {
  const ok = new Set(trayHeroes(s).map((h) => h.id));
  const out: Drafts = {};
  for (const [q, ids] of Object.entries(drafts)) {
    const quest = s.quests.find((x) => x.id === q);
    const rest = ids.filter((id) => ok.has(id)).slice(0, quest?.slots ?? 0);
    if (quest && rest.length) out[q] = rest;
  }
  return out;
}

/** Cómo saldría la nota con su grupo a medio formar (la misma cuenta que la hoja). */
export function draftEstimate(s: GameState, q: Quest, ids: readonly string[]): Estimate {
  const party = ids.map((id) => s.heroes.find((h) => h.id === id)!).filter(Boolean);
  return questEstimate(q, party, s.fac, s.arbol);
}

/**
 * Lo que tiene alguien en cada prueba de una nota, con su equipo: lo que enseña su ficha en la
 * bandeja. `hi`: llega a su parte (la dificultad repartida entre las plazas).
 */
export function trayNumbers(
  s: GameState,
  h: Hero,
  q: Quest,
): { skill: SkillId; n: number; hi: boolean }[] {
  const [m] = equip([h], s.fac);
  return q.challenges.map((c) => {
    const n = skill(m!, c.skill);
    return { skill: c.skill, n, hi: n >= c.diff / Math.max(1, q.slots) };
  });
}
