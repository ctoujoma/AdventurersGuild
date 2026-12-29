/**
 * Visitar la taberna de un amigo (`docs/palomar.md`), por el lado de la partida: qué héroe va, lo que se
 * trae y lo que se deja. Quién entra dónde lo lleva `platform/visitas.ts`.
 */
import { VISITA_MORAL, VISITA_PROPINAS } from './balance';
import type { GameState, Hero } from './model';
import { goldCap } from './vault';

/** Los que pueden ir: en casa y sanos, los de más nivel primero (el primero es el que se propone). */
export const paraVisitar = (s: GameState): Hero[] =>
  s.heroes.filter((h) => h.status === 'ok').sort((a, b) => b.lvl - a.lvl);

/** Se anima, hasta 100. (Un veterano bien alojado descansa por encima: no se le baja.) */
export const anima = (h: Hero, n: number): Hero => ({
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
