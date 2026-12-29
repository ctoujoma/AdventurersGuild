import { describe, expect, it } from 'vitest';
import { inDraft, newGame, tryWorks, type Action } from '../../core/game';
import type { GameState, Room } from '../../core/model';
import { laxly, unsupported } from '../../core/rooms';
import { targetsFor } from './works';

/** Partida con las obras abiertas y oro de sobra. */
function open(): GameState {
  const s = newGame('casillas');
  s.mode = 'libre';
  s.gold = 9999;
  return s;
}
const room = (s: GameState, type: Room['type']) => s.building.rooms.find((r) => r.type === type)!;
function draft(s: GameState, steps: Action[]): GameState {
  const d = tryWorks(s, steps);
  if ('error' in d) throw new Error(d.error);
  return d;
}

describe('casillas de la escena en obras', () => {
  it('encoger: un hueco por borde, en coral (devuelve oro), y no en salas de un hueco', () => {
    const s = open();
    const salon = room(s, 'salon');
    const d = draft(s, [{ type: 'extend', id: salon.id, dir: 'up' }]);
    const list = laxly(() => targetsFor(d, { kind: 'shrink', id: salon.id }));
    const dirs = list.map((x) => x.action.type === 'shrink' && x.action.dir);
    expect(dirs).toContain('up');
    expect(list.every((x) => x.cost < 0)).toBe(true);
    const small = s.building.rooms.find((r) => r.w === 1 && r.h === 1)!;
    expect(laxly(() => targetsFor(s, { kind: 'shrink', id: small.id }))).toEqual([]);
  });

  it('en el borrador, encoger lo recién ampliado devuelve lo que costó; mudarse dos veces, una', () => {
    const s = open();
    const salon = room(s, 'salon');
    const up: Action = { type: 'extend', id: salon.id, dir: 'up' };
    const paid = s.gold - draft(s, [up]).gold;
    const list = inDraft(s, [up], (v) => targetsFor(v, { kind: 'shrink', id: salon.id }));
    const back = list.find((x) => x.action.type === 'shrink' && x.action.dir === 'up')!;
    expect(back.cost).toBe(-paid);
    // De lado se quita un hueco nuevo (arriba) y uno de antes (abajo): devuelve menos.
    const side = list.find((x) => x.action.type === 'shrink' && x.action.dir === 'left')!;
    expect(-side.cost).toBeLessThan(paid);
    expect(-side.cost).toBeGreaterThan(paid / salon.w);
    const enf = room(s, 'enfermeria');
    const free = targetsFor(s, { kind: 'move', id: enf.id }).find((x) => x.cost > 0)!;
    const again = inDraft(s, [free.action], (v) => targetsFor(v, { kind: 'move', id: enf.id }));
    // Ya pagada la mudanza, moverla otra vez no cuesta (y volver a casa tampoco).
    expect(again.length).toBeGreaterThan(1);
    // (Cambiar con otra sí cobra: se muda la otra.)
    const swaps = (x: { label: string }) => x.label.startsWith('Cambiar');
    expect(again.filter((x) => x.cost > 0 && !swaps(x)).map((x) => x.label)).toEqual([]);
  });

  it('lo que se queda en el aire se marca en rojo (y al tocarla se elige la sala)', () => {
    const s = open();
    // Sin la sala de mapas, la torre queda en el aire.
    const d = draft(s, [{ type: 'stash', id: room(s, 'mapas').id }]);
    const loose = unsupported(d.building);
    expect(loose.length).toBeGreaterThan(0);
    const marks = laxly(() => targetsFor(d, { kind: 'expand' })).filter(
      (x) => x.action.type === 'stash',
    );
    expect(marks.map((x) => x.action.type === 'stash' && x.action.id).sort()).toEqual(
      loose.map((r) => r.id).sort(),
    );
    expect(marks.every((x) => x.blocked)).toBe(true);
  });
});
