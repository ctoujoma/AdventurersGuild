import { describe, expect, it } from 'vitest';
import { tinyTextWidth } from '../art/digits';
import { nameSign, signLines } from './props';
import { tapestrySpots } from './rooms/salon';

describe('el letrero con el nombre', () => {
  it('lleva el nombre: cambia con él', () => {
    expect(nameSign('La Oca').board.data).not.toEqual(nameSign('El Oso').board.data);
    // La eñe, con su virgulilla.
    expect(nameSign('Peña').board.data).not.toEqual(nameSign('Pena').board.data);
  });

  it('parte en dos los largos, sin perder palabras, y crece para que quepan', () => {
    expect(signLines('La Oca')).toEqual(['La Oca']);
    const lines = signLines('Taberna del Ñandú Güero');
    expect(lines).toHaveLength(2);
    expect(lines.join(' ')).toBe('Taberna del Ñandú Güero');
    for (const n of ['Taberna del Ñandú Güero', 'W'.repeat(24)])
      expect(nameSign(n).board.w).toBeGreaterThan(Math.max(...signLines(n).map(tinyTextWidth)));
  });
});

describe('los tapices del salón', () => {
  it('cuelgan enteros en los huecos, sin pisar nada ni quedar tras la chimenea', () => {
    const blocks = [
      { x: 30, w: 14 },
      { x: 53, w: 22 },
      { x: 90, w: 14 },
    ];
    const spots = tapestrySpots(125, blocks);
    expect(spots).toHaveLength(2);
    for (const x of spots) {
      expect(x + 12).toBeLessThanOrEqual(125);
      for (const b of blocks) expect(x + 12 <= b.x || x >= b.x + b.w).toBe(true);
    }
  });

  it('sin sitio, ninguno', () => {
    expect(tapestrySpots(20, [{ x: 5, w: 10 }])).toEqual([]);
  });
});
