import { describe, expect, it } from 'vitest';
import { tandaQueToca } from './PorTandas';

describe('tandaQueToca', () => {
  it('sin huecos a la vista, por orden, y acaba', () => {
    const hechas = new Set<number>();
    const orden: number[] = [];
    for (let k = tandaQueToca(25, 10, hechas); k >= 0; k = tandaQueToca(25, 10, hechas)) {
      orden.push(k);
      hechas.add(k);
    }
    expect(orden).toEqual([0, 1, 2]);
    expect(tandaQueToca(0, 10, new Set())).toBe(-1);
  });

  it('si se ha bajado deprisa, primero la del hueco que se ve', () => {
    expect(tandaQueToca(60, 10, new Set([0]), 47)).toBe(4);
    expect(tandaQueToca(60, 10, new Set([0, 4]), 50)).toBe(5);
  });

  it('un hueco que ya no está (la lista ha encogido) no la despista', () => {
    expect(tandaQueToca(12, 10, new Set([0]), 47)).toBe(1);
    expect(tandaQueToca(60, 10, new Set([0, 4]), 47)).toBe(1);
  });
});
