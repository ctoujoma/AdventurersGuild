/**
 * Visitar la taberna de un amigo (`docs/palomar.md`), por el lado de la partida: qué héroe va, lo que se
 * trae y lo que se deja. Quién entra dónde lo lleva `platform/visitas.ts`.
 */
import { RONDA_JARRAS, RONDA_MORAL, VISITA_MORAL, VISITA_PROPINAS } from './balance';
import type { GameState, Hero } from './model';
import { palomarDe } from './palomar';
import { goldCap } from './vault';

/** Los que pueden ir: en casa y sanos, los de más nivel primero (el primero es el que se propone). */
export const paraVisitar = (s: GameState): Hero[] =>
  s.heroes.filter((h) => h.status === 'ok').sort((a, b) => b.lvl - a.lvl);

/** Se anima, hasta 100. (Un veterano bien alojado descansa por encima: no se le baja.) */
const anima = (h: Hero, n: number): Hero => ({
  ...h,
  morale: Math.max(h.morale, Math.min(100, h.morale + n)),
});

export const vuelveDeVisita = (s: GameState, id: string): GameState => ({
  ...s,
  heroes: s.heroes.map((h) => (h.id === id ? anima(h, VISITA_MORAL) : h)),
});

const esPropina = (n: number) => (VISITA_PROPINAS as readonly number[]).includes(n);

export const dejaPropina = (s: GameState, n: number): GameState =>
  esPropina(n) && s.gold >= n ? { ...s, gold: s.gold - n } : s;

/** ¿Cabe en la cámara? Si no, se queda en la cesta: una propina no se pierde. */
export const cabePropina = (s: GameState, n: number): boolean => s.gold + n <= goldCap(s);
export const recogePropina = (s: GameState, n: number): GameState =>
  esPropina(n) && cabePropina(s, n) ? { ...s, gold: s.gold + n } : s;

/** ¿Hay para el barril? */
export const hayRonda = (s: GameState): boolean => s.beer >= RONDA_JARRAS;
/** El barril ya va de camino: sale de la bodega (si mientras tanto se han bebido alguna, lo que quede). */
export const mandaRonda = (s: GameState): GameState => ({
  ...s,
  beer: Math.max(0, s.beer - RONDA_JARRAS),
});

/** Los que brindan: todos los que estén en casa. */
export const brindan = (s: GameState): Hero[] =>
  s.heroes.filter((h) => h.status === 'ok' || h.status === 'herido');
/** Una por día de juego: con muchos amigos, las demás esperan en la cesta. */
export const puedeServir = (s: GameState): boolean =>
  palomarDe(s).ronda !== s.day && brindan(s).length > 0;
export function sirveRonda(s: GameState): GameState {
  if (!puedeServir(s)) return s;
  const van = new Set(brindan(s).map((h) => h.id));
  return {
    ...s,
    palomar: { ...palomarDe(s), ronda: s.day },
    heroes: s.heroes.map((h) => (van.has(h.id) ? anima(h, RONDA_MORAL) : h)),
  };
}
