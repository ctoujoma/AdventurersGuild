/**
 * Hazañas (logros con niveles) y resumen de llegada. Se evalúa al amanecer sobre el estado ya
 * copiado (aquí se muta) y deja su línea en el resumen. Los objetivos están en `goals.ts`.
 */
import { FEATS } from '../data/feats';
import { botin, clasesDe } from './hilos';
import { unlockMsg } from '../data/unlocks';
import type { Arrival, DawnEvent, GameState, Heading, Reward, Stats } from './model';
import { isBeta } from './motor/beta';
import type { Rng } from './rng';
import { priceOf } from './gear';
import { type Msg, type Txt, msg, tx } from '../textos';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

export function emptyStats(): Stats {
  return {
    missions: 0,
    wins: 0,
    brilliant: 0,
    trophies: 0,
    goldEarned: 0,
    maxLvl: 1,
    lastDeath: 0,
    raids: 0,
    byType: {},
  };
}

/** Contadores que se suman de uno en uno (ver `bump`). */
export type Counter =
  | 'incidents'
  | 'thieves'
  | 'rumors'
  | 'crafted'
  | 'dressed'
  | 'painted'
  | 'trained'
  | 'cleanRaids'
  | 'beerServed'
  | 'tills'
  | 'gathered'
  | 'healed'
  | 'potions'
  | 'tempered'
  | 'hardWins'
  | 'grandes'
  | 'regalos'
  | 'visitas'
  | 'recibidas'
  | 'juntos'
  | 'bosses';

/** Suma `n` a un contador de la partida. */
export function bump(s: GameState, key: Counter, n = 1): void {
  const st = s.stats ?? emptyStats();
  s.stats = { ...st, [key]: (st[key] ?? 0) + n };
}

/** Lo hecho con amigos, según lo que guarda el navegador (de antes de que lo contara la partida). */
export type Amistad = Partial<Record<'visitas' | 'recibidas' | 'regalos', number>>;

/** Pone los contadores, como poco, en lo que consta; null si ya estaban. */
export function consta(s: GameState, a: Amistad): Stats | null {
  const st = s.stats ?? emptyStats();
  const mas = Object.entries(a).filter(
    ([k, n]) => Number.isFinite(n) && n > (st[k as keyof Amistad] ?? 0),
  );
  return mas.length ? { ...st, ...Object.fromEntries(mas) } : null;
}

/**
 * Valor de un contador: un campo de Stats, 'safeDays', 'revanchas' (jefes), 'byType:<tipo>' o
 * 'lejos:<rumbo>' (el récord de lejanía, redondeado como en el informe).
 */
export function statValue(s: GameState, key: string): number {
  const st = s.stats ?? emptyStats();
  if (key === 'safeDays') return s.day - st.lastDeath;
  if (key === 'revanchas') return s.trophies.filter((x) => x.jefe).length;
  if (key.startsWith('byType:')) return st.byType[key.slice(7) as keyof Stats['byType']] ?? 0;
  if (key.startsWith('lejos:')) return Math.round(s.expBest?.[key.slice(6) as Heading] ?? 0);
  const v = st[key as keyof Stats];
  return typeof v === 'number' ? v : 0;
}

/** Lo que da un premio, como mensaje («40 monedas y 3 de reputación»). */
export function rewardMsg(r: Reward): Msg {
  const parts: Txt[] = [];
  if (r.gold) parts.push(msg('hazanas.premio.oro', { n: r.gold }));
  if (r.rep) parts.push(msg('hazanas.premio.rep', { n: r.rep }));
  if (r.item !== undefined)
    parts.push(msg('hazanas.premio.equipo', { rareza: msg(`objetos.rarezas.${r.item}`) }));
  if (r.unlock) parts.push(unlockMsg(r.unlock));
  return msg('general.lista', { xs: parts });
}

/** Lo mismo, escrito (para la interfaz). */
export const rewardText = (r: Reward): string => tx(rewardMsg(r));

/** Cobra un premio: oro, fama y, si toca, una pieza de equipo al arcón. */
export function grant(s: GameState, rng: Rng, r: Reward): Txt {
  if (r.gold) s.gold += r.gold;
  if (r.rep) s.rep += r.rep;
  if (r.unlock && !(s.unlocks ?? []).includes(r.unlock))
    s.unlocks = [...(s.unlocks ?? []), r.unlock];
  if (r.item !== undefined) {
    const base = botin(rng, r.item, clasesDe(s));
    s.inventory.push({ ...base, id: `i${s.uid++}` });
    return msg('hazanas.premio.con_objeto', { premio: rewardMsg(r), objeto: base.name });
  }
  return rewardMsg(r);
}

/** Cobra los niveles de hazaña recién cumplidos. */
export function checkFeats(s: GameState, rng: Rng, events: DawnEvent[]): void {
  s.feats ??= {};
  for (const f of FEATS) {
    if (f.beta && !isBeta()) continue;
    let got = s.feats[f.id] ?? 0;
    while (got < f.tiers.length && statValue(s, f.stat) >= f.tiers[got]!) {
      const what = grant(s, rng, f.rewards[got]!);
      events.push({
        t: msg('hazanas.cumplida', {
          nombre: msg(`hazanas.hazanas.${f.id}.nombre`),
          nivel: ROMAN[got],
          premio: what,
        }),
        k: 'good',
      });
      got++;
    }
    s.feats[f.id] = got;
  }
}

/** Cómo llega el gremio a la apertura (y su puntuación, para comparar intentos). */
export function arrival(s: GameState, alive: number): Arrival {
  const facilities = Object.values(s.fac).reduce((a, b) => a + b, 0);
  const trophies = s.trophies.length;
  const fallen = s.heroes.filter((h) => h.status === 'muerto').length;
  const score =
    s.gold +
    s.rep * 5 +
    alive * 50 +
    trophies * 60 +
    facilities * 25 -
    fallen * 40 +
    s.inventory.reduce((a, i) => a + priceOf(i), 0);
  return {
    day: s.day,
    heroes: alive,
    gold: s.gold,
    rep: s.rep,
    trophies,
    facilities,
    fallen,
    score,
  };
}
