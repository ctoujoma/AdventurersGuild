import { describe, expect, it } from 'vitest';
import { fogBuffer, mapBuffer, prepareMap, type MapStyle } from './map';
import { Paced } from './paced';

describe('trabajo a ratos', () => {
  it('avanza por partes y acaba de golpe lo que falte', () => {
    let n = 0;
    const work = new Paced(
      (function* () {
        for (; n < 10; n++) yield;
        return 'hecho';
      })(),
    );
    expect(work.step(0)).toBe(false);
    expect(n).toBeLessThan(10);
    expect(work.get()).toBe('hecho');
    expect(work.step(0)).toBe(true);
    expect(work.get()).toBe('hecho');
    expect(n).toBe(10);
  });

  it('el mapa se adelanta en ratos, y la niebla se guarda hasta que se explora', () => {
    const known = [{ x: 200, y: 150, r: 40 }];
    for (const style of ['pergamino', 'color'] as MapStyle[]) {
      let turns = 1;
      while (!prepareMap(known, style, 0)) turns++;
      expect(turns).toBeGreaterThan(200);
      expect(mapBuffer(style)).toBe(mapBuffer(style));
      const fog = fogBuffer(known, style);
      expect(fogBuffer([{ ...known[0]! }], style)).toBe(fog);
      expect(fogBuffer([{ ...known[0]!, r: 60 }], style)).not.toBe(fog);
    }
  });
});
