import { describe, expect, it } from 'vitest';
import { DEMOLISH_REFUND, MOVE_COST } from './balance';
import { newGame, planIssue, reduce, tryWorks, type Action } from './game';
import type { GameState, Room } from './model';
import { extendCostOf, problem, unsupported } from './rooms';

/** Partida con la deuda pagada (obras abiertas) y oro de sobra: la taberna del tío. */
function open(seed = 'cajon'): GameState {
  const s = newGame(seed);
  s.mode = 'libre';
  s.gold = 9999;
  return s;
}
const room = (s: GameState, type: Room['type']) => s.building.rooms.find((r) => r.type === type)!;

/** El borrador con esos pasos (falla el test si alguno no se puede). */
function draft(s: GameState, steps: Action[]): GameState {
  const d = tryWorks(s, steps);
  if ('error' in d) throw new Error(d.error);
  return d;
}

describe('el cajón y las obras que empujan', () => {
  it('salón a doble altura con el dormitorio encima: el dormitorio va al cajón', () => {
    const s = open();
    const salon = room(s, 'salon');
    const dorm = room(s, 'dormitorio');
    const capilla = room(s, 'capilla');
    const up: Action = { type: 'extend', id: salon.id, dir: 'up' };
    let d = draft(s, [up]);
    expect(room(d, 'salon').h).toBe(2);
    expect(d.building.stash?.map((r) => r.id)).toEqual([dorm.id]);
    expect(planIssue(d)).toMatch(/cajón/);
    // El dormitorio, encima del salón; la capilla, que se quedaba sin paso, a su lado.
    const steps: Action[] = [
      up,
      { type: 'move', id: dorm.id, col: 1, floor: 2 },
      { type: 'move', id: capilla.id, col: 3, floor: 2 },
    ];
    d = draft(s, steps);
    expect(d.building.stash).toBeUndefined();
    expect(planIssue(d)).toBeNull();
    const cost = extendCostOf({ ...salon, h: 2 }, 2) + MOVE_COST * 2 + MOVE_COST;
    expect(s.gold - d.gold).toBe(cost);
    const paid = reduce(s, { type: 'works', steps });
    expect(paid).not.toBe(s);
    expect(room(paid, 'dormitorio')).toMatchObject({ col: 1, floor: 2, level: dorm.level });
  });

  it('lo que estorba al ampliar no puede ser el recibidor', () => {
    const s = open();
    const d = tryWorks(s, [{ type: 'extend', id: room(s, 'salon').id, dir: 'left' }]);
    expect('error' in d && d.error).toMatch(/otra sala/);
  });

  it('soltar una sala sobre otra del mismo tamaño las cambia de sitio', () => {
    const s = open();
    const cocina = room(s, 'cocina');
    const capilla = room(s, 'capilla');
    const d = draft(s, [{ type: 'move', id: capilla.id, col: 3, floor: 0 }]);
    expect(room(d, 'capilla')).toMatchObject({ col: 3, floor: 0 });
    expect(room(d, 'cocina')).toMatchObject({ col: 3, floor: 1 });
    expect(s.gold - d.gold).toBe(2 * MOVE_COST * cocina.w);
    expect(d.building.stash).toBeUndefined();
  });

  it('sobre una sala de otro tamaño, la de debajo va al cajón', () => {
    const s = open();
    const enf = room(s, 'enfermeria');
    const dorm = room(s, 'dormitorio');
    const d = draft(s, [{ type: 'move', id: enf.id, col: 1, floor: 1 }]);
    expect(room(d, 'enfermeria')).toMatchObject({ col: 1, floor: 1 });
    expect(d.building.stash?.map((r) => r.id)).toEqual([dorm.id]);
  });

  it('guardar es gratis, volver a su sitio también, y se puede tirar desde el cajón', () => {
    const s = open();
    const enf = room(s, 'enfermeria');
    const back = draft(s, [
      { type: 'stash', id: enf.id },
      { type: 'move', id: enf.id, col: 0, floor: 1 },
    ]);
    expect(back.gold).toBe(s.gold);
    expect(problem(back.building)).toBeNull();
    const gone = draft(s, [
      { type: 'stash', id: enf.id },
      { type: 'demolish', id: enf.id },
    ]);
    expect(gone.building.stash).toBeUndefined();
    expect(gone.gold).toBe(s.gold + Math.floor(enf.spent * DEMOLISH_REFUND));
  });

  it('lo que se queda en el aire se avisa al pagar; lo que se pone, no puede quedar así', () => {
    const s = open();
    // Sin la sala de mapas, la torre queda en el aire (en el borrador, se puede; pagar, no).
    const d = draft(s, [{ type: 'stash', id: room(s, 'mapas').id }]);
    expect(unsupported(d.building).map((r) => r.type)).toEqual(['torre']);
    // Poner una sala nueva en el aire, no.
    const bad = tryWorks(s, [{ type: 'build', room: 'despensa', col: 3, floor: 3 }]);
    expect('error' in bad && bad.error).toMatch(/sobresalir/);
  });

  it('encoger devuelve lo ampliado en el borrador entero y, lo de antes, la mitad de su parte', () => {
    const s = open();
    const dorm = room(s, 'dormitorio');
    const mine = draft(s, [
      { type: 'stash', id: room(s, 'capilla').id },
      { type: 'extend', id: dorm.id, dir: 'right' },
      { type: 'shrink', id: dorm.id, dir: 'right' },
      { type: 'move', id: room(s, 'capilla').id, col: 3, floor: 1 },
    ]);
    expect(mine.gold).toBe(s.gold);
    const old = draft(s, [{ type: 'shrink', id: dorm.id, dir: 'left' }]);
    expect(room(old, 'dormitorio')).toMatchObject({ col: 2, w: 1 });
    expect(old.gold - s.gold).toBe(Math.floor(Math.round(dorm.spent / 2) * DEMOLISH_REFUND));
    const one = draft(s, [{ type: 'shrink', id: dorm.id, dir: 'left' }]);
    expect(tryWorks(one, [{ type: 'shrink', id: dorm.id, dir: 'left' }])).toMatchObject({
      error: expect.stringMatching(/encoger/),
    });
  });
});

describe('únicas y repetibles', () => {
  it('la cocina y la bodega son únicas; las que ya había, se quedan', () => {
    const s = open();
    s.building.cols = 6;
    const d = tryWorks(s, [{ type: 'build', room: 'cocina', col: 5, floor: 0 }]);
    expect('error' in d && d.error).toMatch(/Ya tienes/);
    // Junto a la que hay, construir es ampliarla.
    const ok = draft(s, [{ type: 'build', room: 'cocina', col: 4, floor: 0 }]);
    expect(room(ok, 'cocina').w).toBe(2);
    // Una partida de antes con dos cocinas sigue siendo válida.
    const two = structuredClone(s);
    two.building.rooms.push({ ...room(s, 'cocina'), id: 'x2', col: 4 });
    expect(problem(two.building)).toBeNull();
  });

  it('los cuartos de veteranos se repiten', () => {
    const s = open();
    s.building.cols = 6;
    const d = draft(s, [
      { type: 'build', room: 'veteranos', col: 4, floor: 0 },
      { type: 'build', room: 'despensa', col: 5, floor: 0 },
      { type: 'build', room: 'veteranos', col: 5, floor: 1 },
    ]);
    expect(d.building.rooms.filter((r) => r.type === 'veteranos')).toHaveLength(2);
  });

  it('la gente de una sala del cajón sigue siendo suya al volver', () => {
    const s = open();
    const cocina = room(s, 'cocina');
    const cook = s.workers.find((w) => w.room === cocina.id);
    if (!cook) return;
    const d = draft(s, [{ type: 'stash', id: cocina.id }]);
    expect(d.workers.find((w) => w.id === cook.id)?.room).toBe(cocina.id);
  });
});
