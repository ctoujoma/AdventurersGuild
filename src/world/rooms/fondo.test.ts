import { describe, expect, it } from 'vitest';
import SITIOS from '../../assets/fondo.json';
import { fondoHash } from './fondo';
import { todas } from './fondoTodas';

describe('el fondo ya pintado', () => {
  it('la hoja está al día con el dibujo (si falla: npm run fondo)', () => {
    const all = todas();
    const at = SITIOS.at as Record<string, number[]>;
    expect(Object.keys(at).sort()).toEqual([...all.keys()].sort());
    for (const [name, b] of all) expect(at[name]!.slice(2), name).toEqual([b.w, b.h]);
    expect(fondoHash(all)).toBe(SITIOS.hash);
  });
});
