import { describe, expect, it } from 'vitest';
import { colorPoder, tonoPoder } from './poderTono';

describe('el color del Poder', () => {
  it('sube sin saltos de amarillo a rojo y a violeta, y no se sale', () => {
    const ks = [0, 60, 120, 229, 231, 300, 420, 900].map(tonoPoder);
    expect([...ks].sort((a, b) => a - b)).toEqual(ks);
    expect([ks[0], tonoPoder(230), ks.at(-1)]).toEqual([0, 1, 2]);
    expect(Math.abs(ks[3]! - ks[4]!)).toBeLessThan(0.02);
  });
  it('la letra, en tinta sobre lo claro y en blanco sobre lo oscuro', () => {
    expect(colorPoder(80).oscura).toBe(true);
    expect(colorPoder(230)).toEqual({ alto: true, parte: '0%', oscura: false });
  });
});
