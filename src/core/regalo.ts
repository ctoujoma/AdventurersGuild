/**
 * El regalo del día para un amigo (`docs/palomar.md`), por el lado de la partida: una ronda para su gente, un
 * lote de materiales o una pieza del arcón. Por el puente pasan claves (`puente/visitas.ts`); aquí se mira que
 * exista lo que llega y se vuelve a montar. Uno al día por amigo: lo llevan `platform/visitas.ts` y el puente.
 */
import type { Regalo } from '../../puente/visitas';
import { HILOS, type HiloId } from '../data/hilos';
import type { GearBase } from '../data/items';
import { PIEZAS, type PiezaId } from '../data/piezas';
import { arconCap, arconUse } from './arcon';
import { REGALO_CALIDAD, REGALO_LOTE, RONDA_JARRAS, RONDA_MORAL } from './balance';
import { priceOf } from './gear';
import { deHilo, dePieza } from './hilos';
import { matCap, matOf, MATERIAL_LIST, type Material } from './materials';
import type { GameState, Hero, Item, Rarity } from './model';
import { palomarDe } from './palomar';
import { topeDe } from './templado';
import { anima } from './visita';

const esMaterial = (m: string): m is Material => (MATERIAL_LIST as readonly string[]).includes(m);

// ---------- Mandar ----------

/** Las del arcón que se pueden regalar, las mejores primero: con modelo, sin candado y hasta épicas. */
export const piezasRegalo = (s: GameState): Item[] =>
  s.inventory
    .filter((it) => !it.candado && regaloDe(it))
    .sort((a, b) => (b.rarity ?? 0) - (a.rarity ?? 0) || priceOf(b) - priceOf(a));

/** Una pieza, como viaja; null si no se puede regalar. */
export function regaloDe(it: Item): Regalo | null {
  const r: Regalo = {
    k: 'pieza',
    id: it.hilo ?? it.pieza ?? '',
    r: it.rarity ?? 0,
    mas: it.plus ?? 0,
  };
  return piezaDe(r) ? r : null;
}

/** ¿Hay en casa lo que se quiere mandar? (La pieza se elige del arcón.) */
export const hayRegalo = (s: GameState, r: Regalo): boolean =>
  r.k === 'ronda'
    ? s.beer >= RONDA_JARRAS
    : r.k === 'pieza' || (esMaterial(r.m) && matOf(s, r.m) >= r.n);

/** Ya va de camino: sale de casa. (Si mientras tanto se ha gastado algo, lo que quede.) */
export function mandaRegalo(s: GameState, r: Regalo, item?: string): GameState {
  if (r.k === 'ronda') return { ...s, beer: Math.max(0, s.beer - RONDA_JARRAS) };
  if (r.k === 'pieza') return { ...s, inventory: s.inventory.filter((it) => it.id !== item) };
  if (!esMaterial(r.m)) return s;
  return { ...s, mats: { ...s.mats, [r.m]: Math.max(0, matOf(s, r.m) - r.n) } };
}

// ---------- Recibir ----------

/** La pieza que llega, montada otra vez; null si no existe o pasa de lo que se puede regalar. */
export function piezaDe(r: Extract<Regalo, { k: 'pieza' }>): GearBase | null {
  if (r.r > REGALO_CALIDAD) return null;
  const [id, rarity] = [r.id, r.r as Rarity];
  const base = Object.hasOwn(HILOS, id)
    ? deHilo(id as HiloId, rarity)
    : Object.hasOwn(PIEZAS, id)
      ? dePieza(id as PiezaId, rarity)
      : null;
  const plus = Math.min(r.mas, topeDe({ rarity }));
  return base && plus ? { ...base, plus } : base;
}

/** Los que brindan con una ronda: todos los que estén en casa. */
export const brindan = (s: GameState): Hero[] =>
  s.heroes.filter((h) => h.status === 'ok' || h.status === 'herido');

/** Por qué se queda en la cesta: hoy ya hubo ronda, no hay nadie, no cabe, o no se sabe qué es. */
export type PorRegalo = 'otra_manana' | 'sin_nadie' | 'sin_almacen' | 'sin_arcon' | 'raro';
export function vetoRegalo(s: GameState, r: Regalo): PorRegalo | null {
  if (r.k === 'ronda')
    return !brindan(s).length ? 'sin_nadie' : palomarDe(s).ronda === s.day ? 'otra_manana' : null;
  if (r.k === 'pieza') {
    if (!piezaDe(r)) return 'raro';
    return arconUse(s, 'equipo') < arconCap(s.building, 'equipo') ? null : 'sin_arcon';
  }
  if (!esMaterial(r.m) || r.n > REGALO_LOTE[r.m]) return 'raro';
  return matOf(s, r.m) + r.n <= matCap(s, r.m) ? null : 'sin_almacen';
}

export function abreRegalo(s: GameState, r: Regalo): GameState {
  if (vetoRegalo(s, r)) return s;
  if (r.k === 'mat') return { ...s, mats: { ...s.mats, [r.m]: matOf(s, r.m as Material) + r.n } };
  if (r.k === 'pieza') {
    const pieza = { ...piezaDe(r)!, id: `i${s.uid}` };
    return { ...s, uid: s.uid + 1, inventory: [...s.inventory, pieza] };
  }
  // Una ronda por día de juego: con muchos amigos, las demás esperan en la cesta.
  const van = new Set(brindan(s).map((h) => h.id));
  return {
    ...s,
    palomar: { ...palomarDe(s), ronda: s.day },
    heroes: s.heroes.map((h) => (van.has(h.id) ? anima(h, RONDA_MORAL) : h)),
  };
}
