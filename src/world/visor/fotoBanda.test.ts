import { describe, expect, it } from 'vitest';
import { BANDAS } from '../../core/bandas';
import { fotoBanda, sombraBanda } from './fotoBanda';

describe('las fotos de las bandas', () => {
  it('cada banda, la suya, con movimiento; en sombra, sin fondo ni color', () => {
    const fotos = BANDAS.map((_, i) => fotoBanda(i));
    expect(new Set(fotos.map((f) => f[0]!.data.join())).size).toBe(BANDAS.length);
    for (const f of fotos) expect(f[0]!.data).not.toEqual(f[3]!.data);
    const s = sombraBanda(0).data;
    expect(new Set(s).size).toBe(2);
    expect(s.some((c) => !(c >>> 24))).toBe(true);
  });
});
