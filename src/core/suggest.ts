/**
 * El grupo sugerido para un encargo: prueba todos los grupos posibles entre quienes pueden ir
 * (con 13 héroes y 4 plazas son 1.092; con 34, más de 50.000) y se queda con el mejor. Uno más
 * solo va si mejora de verdad la estimación: a igualdad, cuantos menos, mejor (quedan libres para
 * otra cosa). Contra un jefe es al revés (usuario, 26 dic): se llena el grupo mientras no lo empeore.
 */
import type { GameState, Hero, Quest } from './model';
import { MORALE_LOW, skill, type Estimate, type Member } from './party';
import { partyScorer, questEstimate } from './resolve';
import { bossOf } from './chains';
import { engineNuevo } from './motor/beta';
import { t } from '../textos';

/** Lo que tiene que mejorar la estimación para que merezca la pena llevar a uno más. */
const GAIN = 0.02;
/** Lo que pesa en contra llevar a alguien con la moral baja (a igualdad, mejor otro). */
const LOW_MORALE = 0.05;

export type Suggestion = { ids: string[] } | { why: string };

/** Quién puede ir hoy: en casa, sin guardia (y sin la guardia no queda la puerta sola). */
const free = (s: GameState) => s.heroes.filter((h) => h.status === 'ok' && !h.guard);

export function suggestParty(s: GameState, questId: string): Suggestion {
  const q = s.quests.find((x) => x.id === questId);
  if (!q) return { why: t('partida.error.encargo') };
  const pool = free(s);
  if (!pool.length)
    return {
      why: t(
        s.heroes.some((h) => h.status === 'ok') ? 'grupo.todos_de_guardia' : 'grupo.nadie_en_casa',
      ),
    };
  const score = (party: Hero[]) =>
    questEstimate(q, party, s.fac).total -
    party.filter((h) => h.morale < MORALE_LOW).length * LOW_MORALE;
  // El mejor grupo de cada tamaño, probando todas las combinaciones. Las cuentas van sumando
  // números ya hechos (`partyScorer`): con muchos héroes son decenas de miles de grupos.
  const bestOf: { party: Hero[]; v: number }[] = [];
  const sums = partyScorer(q, pool, s.fac);
  const low = pool.map((h) => h.morale < MORALE_LOW);
  const proud = pool.map((h) => h.traits.some((x) => x.id === 'arrogante' && !x.hidden));
  const pick: number[] = [];
  /** `boss`: el nivel del primer arrogante del grupo (0, ninguno); `min`: el nivel más bajo. */
  const walk = (from: number, lows: number, boss: number, min: number) => {
    if (pick.length >= q.slots) return;
    for (let i = from; i < pool.length; i++) {
      const h = pool[i]!;
      const nowBoss = boss || (proud[i] ? h.lvl : 0);
      const nowMin = Math.min(min, h.lvl);
      // Un arrogante no va con nadie de menos nivel (como `canSend`), ni con más gente tampoco.
      if (nowBoss && nowMin < nowBoss) continue;
      const nowLows = lows + (low[i] ? 1 : 0);
      const total = sums.push(i);
      pick.push(i);
      const v = total - nowLows * LOW_MORALE;
      const k = pick.length - 1;
      if (!bestOf[k] || v > bestOf[k].v) bestOf[k] = { party: pick.map((x) => pool[x]!), v };
      walk(i + 1, nowLows, nowBoss, nowMin);
      pick.pop();
      sums.pop();
    }
  };
  walk(0, 0, 0, Infinity);
  // De menos a más gente: cada uno de más tiene que ganar lo suyo.
  const gana = engineNuevo() >= 2 && bossOf(q) ? 0 : GAIN;
  let chosen: { party: Hero[]; v: number } | undefined;
  for (const b of bestOf) {
    if (!b) continue;
    if (!chosen || b.v >= chosen.v + gana * (b.party.length - chosen.party.length)) chosen = b;
  }
  // Primero, el que más ayuda por sí solo.
  const solo = new Map(chosen?.party.map((h) => [h, score([h])]));
  const party = (chosen?.party ?? []).sort((a, b) => solo.get(b)! - solo.get(a)!);
  if (!party.length) return { why: t('grupo.nadie_puede') };
  return { ids: party.map((h) => h.id) };
}

/** Cómo saldría un encargo con el grupo sugerido (lo que dice la nota del tablón). */
export type Outlook = { ids: string[]; est: Estimate } | { why: string };

export function outlook(s: GameState, questId: string): Outlook {
  const r = suggestParty(s, questId);
  if ('why' in r) return r;
  const q = s.quests.find((x) => x.id === questId)!;
  const party = r.ids.map((id) => s.heroes.find((h) => h.id === id)!);
  return { ids: r.ids, est: questEstimate(q, party, s.fac) };
}

/**
 * Lo que aporta alguien a un encargo, para ordenar la hoja: la parte de cada prueba que cubre él
 * solo (hasta entera) sumada entre todas, y a igualdad, la suma de lo que tiene. Así cuenta tanto
 * quien llega en una prueba como quien ayuda un poco en todas, sin que un especialista muy pasado
 * en una (que no sube más la probabilidad) tape a los demás. `m` ya con su equipo (`memberOf`).
 */
export function questFit(q: Pick<Quest, 'challenges'>, m: Member): number {
  const vals = q.challenges.map((c) => skill(m, c.skill));
  const cover = q.challenges.reduce(
    (a, c, i) => a + Math.min(1, vals[i]! / Math.max(1, c.diff)),
    0,
  );
  return cover * 1000 + vals.reduce((a, b) => a + b, 0);
}

/** El grupo de la última vez, para repetirlo: quién vuelve a ir y a quién se salta (y por qué). */
export interface Repeat {
  /** En una historia, el grupo de su paso anterior; si no, el último que salió. */
  from: 'paso' | 'ultima';
  ids: string[];
  /** «Brena sigue herida», «Tom está de guardia»… */
  skipped: string[];
}

/** Por qué alguien del grupo de antes no puede ir ahora (null: puede). */
function busy(h: Hero | undefined): string | null {
  if (!h) return null;
  const p = { heroe: h.name, sexo: h.sex };
  if (h.status === 'herido') return t('grupo.herido', p);
  if (h.status === 'mision') return t('grupo.de_mision', p);
  if (h.status !== 'ok') return t('grupo.fuera', p);
  if (h.guard) return t('grupo.de_guardia', p);
  return null;
}

export function repeatParty(s: GameState, questId: string): Repeat | null {
  const q = s.quests.find((x) => x.id === questId);
  if (!q) return null;
  const step = q.chain && s.chains?.find((c) => c.id === q.chain!.id)?.party;
  const before = step ?? s.lastParty;
  if (!before?.length) return null;
  const ids: string[] = [];
  const skipped: string[] = [];
  for (const id of before) {
    const h = s.heroes.find((x) => x.id === id);
    if (!h) continue; // Despedido: ni se nombra.
    const why = busy(h);
    if (why) skipped.push(why);
    else if (ids.length < q.slots) ids.push(id);
    else skipped.push(t('grupo.no_cabe', { heroe: h.name, n: q.slots }));
  }
  return { from: step ? 'paso' : 'ultima', ids, skipped };
}
