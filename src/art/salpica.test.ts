import { describe, expect, it } from 'vitest';
import { salpicaMotas } from './salpica';

describe('salpicadura del limo', () => {
  const o = {
    x: 50,
    floor: 100,
    seed: 3,
    cols: ['#103010', '#208020', '#40c040', '#a0f0a0'],
    dir: -1,
  };

  it('fuera de su tiempo no pinta nada', () => {
    expect(salpicaMotas({ ...o, a: -0.1 })).toEqual([]);
    expect(salpicaMotas({ ...o, a: 1 })).toEqual([]);
  });

  it('las gotas saltan por encima del suelo y nunca por debajo; más hacia delante', () => {
    const m = salpicaMotas({ ...o, a: 0.25 });
    expect(m.some((p) => p.y < o.floor - 4)).toBe(true);
    expect(m.every((p) => p.y <= o.floor)).toBe(true);
    const delante = m.filter((p) => p.x < o.x - 2).length;
    const detras = m.filter((p) => p.x > o.x + 2).length;
    expect(delante).toBeGreaterThan(detras);
  });

  it('al final, lo que queda está en el suelo y es menos (se seca)', () => {
    const fin = salpicaMotas({ ...o, a: 0.95 });
    expect(fin.every((p) => p.y >= o.floor - 1)).toBe(true);
    expect(fin.length).toBeLessThan(salpicaMotas({ ...o, a: 0.3 }).length);
  });
});
