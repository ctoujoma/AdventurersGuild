import { describe, expect, it } from 'vitest';
import type { CombatEvent, Unit } from '../../core/combat';
import { dejado, jabatos, librado, titere, traido } from './revancha-vivo';
import { Guion } from './replay';

const jefe = { id: 'jefe', side: 'e' } as Unit;
const guion = (es: CombatEvent[]) => {
  const g = new Guion(0.1, ['a', 'b'], [jefe], 1, [0, 1]);
  for (const e of es) g.feed(e);
  return g.script;
};

describe('los golpes de las revanchas en la escena', () => {
  it('lo que deja se acaba cuando se libra', () => {
    const s = guion([
      { kind: 'deja', from: 'jefe', to: 'a', que: 'tragado', s: 6, vida: 90, step: 10 },
      { kind: 'libra', from: 'jefe', to: 'a', que: 'tragado', step: 30 },
    ]);
    const a = s.heroes[0]!;
    expect(dejado(a, 2, 'tragado')).toMatchObject({ vida: 90 });
    expect(dejado(a, 3.1, 'tragado')).toBeUndefined();
    expect(librado(a, 2.5, 'tragado')).toBeUndefined();
    expect(librado(a, 3.5, 'tragado')).toBeCloseTo(0.5);
  });

  it('el remolino los trae y los devuelve; los hilos lo llevan hasta el suyo y vuelve', () => {
    const s = guion([
      { kind: 'deja', from: 'jefe', to: 'b', que: 'remolino', s: 2.6, step: 0 },
      { kind: 'hilo', from: 'a', to: 'b', step: 50 },
    ]);
    const b = s.heroes[1]!;
    expect(traido(b, 0).k).toBe(0);
    expect(traido(b, 1.5)).toEqual({ k: 1, vuelve: false });
    expect(traido(b, 2.4).vuelve).toBe(true);
    expect(traido(b, 3).k).toBe(0);
    expect(titere(s.heroes[0], 5.1)).toMatchObject({ to: 1, k: 1 });
    expect(titere(s.heroes[0], 6)).toBeNull();
  });

  it('los jabatos llegan de uno en uno, el primero al segundo justo', () => {
    expect(jabatos(1, 100, 1)[0]).toBeCloseTo(100);
    const xs = jabatos(1, 100, 1);
    expect(xs[1]).toBeGreaterThan(xs[0]!);
    expect(xs[2]).toBeGreaterThan(xs[1]!);
    expect(jabatos(-0.1, 100, 1)).toEqual([]);
  });
});
