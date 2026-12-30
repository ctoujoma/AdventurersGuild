import { describe, expect, it } from 'vitest';
import { filasDe, type EnFila } from './MandosAsalto';

const en = (id: string, nodo: string, x: number, y = 300, camino = false): EnFila => ({
  id,
  nodo,
  camino,
  p: { x, y },
});
const vista = { w: 400, h: 700, alto: 54 };

describe('los botones del asalto, por salas', () => {
  it('los de una sala, en fila y en su orden, que no cambia al cruzarse', () => {
    const orden = new Map<string, string[]>();
    const a = filasDe([en('b', 'patio', 220), en('a', 'patio', 150)], vista, orden);
    expect(a.get('a')!.x).toBeLessThan(a.get('b')!.x);
    expect(a.get('a')!.y).toBe(a.get('b')!.y);
    const b = filasDe([en('b', 'patio', 150), en('a', 'patio', 220)], vista, orden);
    expect(b.get('a')!.x).toBeLessThan(b.get('b')!.x);
  });

  it('a quien no se ve no se le manda, salvo si asoma en la sala que se mira', () => {
    const gente = [en('a', 'patio', 200), en('b', 'patio', 430), en('c', 'arriba', 200, -50)];
    expect([...filasDe(gente, vista, new Map()).keys()]).toEqual(['a']);
    const mira = filasDe(gente, { ...vista, mira: 'patio' }, new Map());
    expect([...mira.keys()].sort()).toEqual(['a', 'b']);
    for (const p of mira.values()) expect(p.x).toBeLessThanOrEqual(370);
  });

  it('quien va de camino lleva el suyo aparte, y dos salas pegadas no se pisan', () => {
    const f = filasDe(
      [en('a', 'patio', 120), en('b', 'sala', 170), en('c', 'patio', 330, 300, true)],
      vista,
      new Map(),
    );
    const xs = [...f.values()].map((p) => p.x).sort((x, y) => x - y);
    expect(xs[1]! - xs[0]!).toBeGreaterThanOrEqual(50);
    expect(f.has('c')).toBe(true);
  });
});
