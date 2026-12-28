import { describe, expect, it } from 'vitest';
import { laxly } from './rooms';
import { inDraft, newGame, tryWork, tryWorks, type Action } from './game';
import type { GameState } from './model';
import { algunTramo, targetsFor } from '../world/rooms/works';
import { drafting } from './rooms';

function abierta(): GameState {
  const s = newGame('repasa');
  s.mode = 'libre';
  s.gold = 99999;
  s.rep = 400;
  return s;
}
/** Todas las obras, una tras otra y sin guardar nada. */
const seguidas = (s: GameState, steps: readonly Action[]) =>
  drafting(s.building, () =>
    steps.reduce<GameState>((cur, a) => {
      const n = tryWork(cur, a);
      if ('error' in n) throw new Error(n.error);
      return n;
    }, s),
  );

describe('el borrador, paso a paso', () => {
  const s = abierta();
  // Unas cuantas obras de cada clase, las primeras que se dejen.
  const steps: Action[] = [];
  for (const pick of [
    { kind: 'dig' },
    { kind: 'build', type: 'dormitorio' },
    { kind: 'move', id: s.building.rooms.find((r) => r.type === 'cocina')!.id },
    { kind: 'dig' },
  ] as const) {
    const t = inDraft(s, steps, (v) => targetsFor(v, pick)).find((x) => !x.blocked);
    if (t) steps.push(t.action);
  }

  it('añadir y deshacer da lo mismo que hacerlas todas de nuevo', () => {
    expect(steps.length).toBeGreaterThan(2);
    for (const n of [1, 2, 3, steps.length, 1, steps.length, 0, 2])
      expect(tryWorks(s, steps.slice(0, n))).toEqual(seguidas(s, steps.slice(0, n)));
    const otras = [steps[0]!, ...steps.slice(2, 3)];
    expect(tryWorks(s, otras)).toEqual(seguidas(s, otras));
    expect(tryWorks(s, steps)).toEqual(seguidas(s, steps));
  });

  it('las casillas cuestan lo mismo se pregunten las veces que se pregunten', () => {
    const id = s.building.rooms.find((r) => r.type === 'cocina')!.id;
    const pide = () => inDraft(s, steps, (v) => targetsFor(v, { kind: 'move', id }));
    const una = pide();
    expect(pide()).toEqual(una);
  });

  it('una que falla no estropea lo guardado', () => {
    const mala: Action = { type: 'build', room: 'despensa', col: 90, floor: 3 };
    expect(tryWorks(s, [...steps, mala])).toHaveProperty('error');
    expect(tryWorks(s, steps)).toEqual(seguidas(s, steps));
  });

  it('algunTramo dice lo mismo que la lista de tramos', () => {
    for (const x of [s, tryWorks(s, steps) as GameState, { ...s, gold: 0 }, newGame('nueva')])
      expect(laxly(() => algunTramo(x))).toBe(
        laxly(() => targetsFor(x, { kind: 'stair' })).length > 0,
      );
  });
});
