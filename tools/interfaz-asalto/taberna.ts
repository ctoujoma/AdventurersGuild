/** La taberna de la maqueta: pequeña, con seis héroes repartidos (dos de guardia, el resto duerme). */
import { newGame } from '../../src/core/game';
import { generateHero } from '../../src/core/generate';
import { facOf, problem } from '../../src/core/rooms';
import { Rng } from '../../src/core/rng';
import type { GameState, Room } from '../../src/core/model';
import type { ClassId } from '../../src/core/party';
import type { RoomType } from '../../src/data/rooms';

/** [tipo, planta, hueco, ancho]. Escaleras en el 1 y en el 4. */
const SALAS: [RoomType, number, number, number][] = [
  ['dormitorio', 1, 1, 3],
  ['armas', 1, 4, 3],
  ['recibidor', 0, 0, 1],
  ['salon', 0, 1, 3],
  ['cocina', 0, 4, 3],
  ['almacen', -1, 0, 1],
  ['bodega', -1, 1, 3],
  ['tesoro', -1, 4, 3],
];
const GENTE: [ClassId, string, 'm' | 'f'][] = [
  ['guerrero', 'Vera', 'f'],
  ['picaro', 'Toda', 'f'],
  ['mago', 'Odo', 'm'],
  ['clerigo', 'Alda', 'f'],
  ['explorador', 'Gil', 'm'],
  ['guerrero', 'Nuño', 'm'],
];

export function taberna(): GameState {
  const s = newGame('maqueta-asalto', { tutorial: false });
  const rooms: Room[] = SALAS.map(([type, floor, col, w], i) => ({
    id: `t${i + 1}`,
    type,
    col,
    floor,
    w,
    h: 1,
    level: 1,
    spent: 0,
  }));
  s.building = {
    cols: 7,
    rooms,
    dug: [0, 1, 2, 3, 4, 5, 6].map((c) => `${c},-1`),
    stairs: [1, 4].flatMap((at) => [
      { at, floor: 0 },
      { at, floor: -1 },
    ]),
    yard: { establo: 1, patio: 1, empal: 1 },
  };
  const mal = problem(s.building);
  if (mal) throw new Error(mal);
  s.fac = facOf(s.building);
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
  const rng = new Rng('maqueta-asalto');
  s.heroes = GENTE.map(([cls, name, sex], i) => ({
    ...generateHero(rng, `h${i}`, { rank: 2, tab: 3, usedNames: [] }),
    seed: `asalto-${i}`,
    name,
    cls,
    sex,
    traits: [],
    lvl: 10,
    morale: 90,
    guard: i < 2,
  }));
  return s;
}
