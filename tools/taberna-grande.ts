/**
 * Saca una partida con una taberna grande y mucha gente, para medir el rendimiento (ver
 * `tools/shots/rendimiento.mjs`):
 *
 *   node tools/textos/esbuild.mjs tools/taberna-grande.ts grande <salida.json> [héroes] [días]
 */
import { writeFileSync } from 'node:fs';
import { newGame, endDay } from '../src/core/game';
import { generateHero } from '../src/core/generate';
import { generateWorker, assign, freeRoomFor } from '../src/core/workers';
import { Rng } from '../src/core/rng';
import { beds, facOf, problem } from '../src/core/rooms';
import { roomMax } from '../src/core/balance';
import { TRAINS, type RoomType } from '../src/data/rooms';
import type { Building, GameState, Room } from '../src/core/model';

const [out = 'grande.json', heroes = '24', days = '12'] = process.argv.slice(2);

/** Planta por planta, de arriba abajo: [tipo, hueco, ancho]. Escaleras en el hueco 1 y el 4. */
const PLAN: Record<number, [RoomType, number, number][]> = {
  4: [['torre', 0, 1]],
  3: [
    ['mapas', 0, 1],
    ['dormitorio', 1, 3],
    ['veteranos', 4, 3],
  ],
  2: [
    ['enfermeria', 0, 1],
    ['dormitorio', 1, 3],
    ['biblioteca', 4, 3],
  ],
  1: [
    ['capilla', 0, 1],
    ['servicio', 1, 3],
    ['armas', 4, 3],
  ],
  0: [
    ['recibidor', 0, 1],
    ['salon', 1, 3],
    ['cocina', 4, 3],
  ],
  [-1]: [
    ['almacen', 0, 1],
    ['bodega', 1, 3],
    ['tiro', 4, 3],
  ],
  [-2]: [
    ['pintor', 0, 1],
    ['forja', 1, 3],
    ['armeria', 4, 3],
  ],
  [-3]: [
    ['despensa', 0, 1],
    ['sastreria', 1, 1],
    ['alquimia', 2, 2],
    ['tesoro', 4, 3],
  ],
};

function building(): Building {
  const rooms: Room[] = [];
  const dug: string[] = [];
  const stairs: Building['stairs'] = [];
  for (const [f, list] of Object.entries(PLAN)) {
    const floor = Number(f);
    for (const [type, col, w] of list) {
      rooms.push({
        id: `t${rooms.length + 1}`,
        type,
        col,
        floor,
        w,
        h: 1,
        level: roomMax(type),
        spent: 0,
      });
      if (floor < 0) for (let c = col; c < col + w; c++) dug.push(`${c},${floor}`);
    }
    if (floor < 3) for (const at of [1, 4]) stairs.push({ at, floor });
  }
  return { cols: 7, stairs, dug, rooms, yard: { establo: 1, patio: 1, empal: 1 } };
}

let s: GameState = newGame('grande', { tutorial: false });
const rng = new Rng('grande');
s.building = building();
const bad = problem(s.building);
if (bad) throw new Error(bad);
s.fac = facOf(s.building);
Object.assign(s, { mode: 'libre', paid: 1000, gold: 6000, rep: 400, food: 200, beer: 200 });
Object.assign(s, { tips: ['*'], askName: false, rankSeen: 4, expOpened: 1 });

const N = Math.min(Number(heroes), beds(s.building));
const TRAIN = s.building.rooms.filter((r) => TRAINS[r.type]);
while (s.heroes.length < N) {
  const h = generateHero(rng, `h${s.uid++}`, {
    rank: 3,
    tab: 4,
    usedNames: s.heroes.map((x) => x.name),
  });
  h.lvl = 4 + (s.heroes.length % 6);
  h.salary = 1;
  h.morale = 90;
  s.heroes.push(h);
}
for (let k = 0; k < 14; k++) {
  const w = generateWorker(
    rng,
    `w${s.uid++}`,
    s.workers.map((x) => x.name),
  );
  w.salary = 1;
  s.workers.push(w);
}
for (let d = 0; d < Number(days); d++) {
  for (const w of s.workers) if (!w.room) assign(s, w.id, freeRoomFor(s, w.trade)?.id ?? null);
  s.heroes.forEach((h, i) => {
    if (h.status === 'ok' && !h.job && i % 2) assign(s, h.id, TRAIN[i % TRAIN.length]!.id);
  });
  s.raid = null;
  s.event = null;
  s.threat = 0;
  s = endDay(s);
  Object.assign(s, { gold: 6000, food: 200, beer: 200, over: null });
}
s.raid = null;
s.event = null;
s.incidents = [];
delete s.lastSeen;
writeFileSync(out, JSON.stringify(s));
console.log(
  `día ${s.day}: ${s.heroes.filter((h) => h.status !== 'muerto').length} héroes, ` +
    `${s.workers.length} trabajadores, ${s.building.rooms.length} salas, ` +
    `${s.inventory.length} objetos, ${Math.round(JSON.stringify(s).length / 1024)} KB`,
);
