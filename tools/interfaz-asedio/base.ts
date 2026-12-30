/** La base de la maqueta: un caserón tomado por una banda, con las salas del juego, y cuatro de los nuestros. */
import { newGame } from '../../src/core/game';
import { generateHero } from '../../src/core/generate';
import { facOf, problem } from '../../src/core/rooms';
import { Rng } from '../../src/core/rng';
import type { GameState, Room } from '../../src/core/model';
import type { ClassId } from '../../src/core/party';
import type { RoomType } from '../../src/data/rooms';

/** [id, tipo, planta, hueco, ancho, nivel]. Escaleras en el 1 y en el 4. */
const SALAS: [string, RoomType, number, number, number, number][] = [
  ['literas', 'dormitorio', 1, 1, 3, 1],
  ['armas', 'armeria', 1, 4, 3, 1],
  ['entrada', 'recibidor', 0, 0, 1, 1],
  ['comedor', 'salon', 0, 1, 3, 1],
  ['cocina', 'cocina', 0, 4, 3, 1],
  ['ruina', 'almacen', -1, 0, 1, 0],
  ['almacen', 'almacen', -1, 1, 3, 1],
  ['botin', 'tesoro', -1, 4, 3, 1],
];
const GENTE: [ClassId, string, 'm' | 'f'][] = [
  ['guerrero', 'Vera', 'f'],
  ['picaro', 'Toda', 'f'],
  ['mago', 'Odo', 'm'],
  ['clerigo', 'Alda', 'f'],
];
/** Dónde está cada bandido, del cabecilla al último. */
export const PUESTOS = ['botin', 'comedor', 'comedor', 'almacen', 'botin', 'literas'];

export function base(): GameState {
  const s = newGame('maqueta-asedio', { tutorial: false });
  const rooms: Room[] = SALAS.map(([id, type, floor, col, w, level]) => ({
    ...{ id, type, col, floor, w, h: 1, level, spent: 0 },
  }));
  s.building = {
    cols: 7,
    rooms,
    dug: [0, 1, 2, 3, 4, 5, 6].map((c) => `${c},-1`),
    stairs: [1, 4].flatMap((at) => [
      { at, floor: 0 },
      { at, floor: -1 },
    ]),
    yard: { establo: 0, patio: 0, empal: 1 },
  };
  const mal = problem(s.building);
  if (mal) throw new Error(mal);
  s.fac = facOf(s.building);
  s.custom = { name: 'Caserón del Tuerto', color: 'noche', symbol: 'espada', dog: false };
  Object.assign(s, {
    mode: 'libre',
    paid: 1000,
    gold: 2500,
    rep: 190,
    food: 90,
    beer: 90,
    day: 40,
  });
  Object.assign(s, {
    tips: ['*'],
    askName: false,
    rankSeen: 8,
    expOpened: 1,
    raid: null,
    event: null,
  });
  Object.assign(s, { workers: [], seekers: [], candidates: [], trophies: [], inventory: [] });
  const rng = new Rng('maqueta-asedio');
  s.heroes = GENTE.map(([cls, name, sex], i) => ({
    ...generateHero(rng, `h${i}`, { rank: 2, tab: 3, usedNames: [] }),
    ...{ seed: `asalto-${i}`, name, cls, sex, traits: [], lvl: 10, morale: 90, guard: true },
  }));
  return s;
}
