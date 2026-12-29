import { describe, expect, it } from 'vitest';
import { Rng } from '../../core/rng';
import { LightGrid, type LightZone } from './lightGrid';

/** Los focos que alumbran un punto mirándolos todos, como hacía el shader. */
const all = (zones: readonly LightZone[], x: number, y: number) =>
  zones.flatMap((z, i) => (x < z[0] || x > z[2] || y < z[1] || y > z[3] ? [] : [i]));

function zones(rng: Rng, n: number, big = 1): LightZone[] {
  return Array.from({ length: n }, () => {
    const x = rng.int(-300, 1700);
    const y = rng.int(-700, 700);
    return [x, y, x + rng.int(40, 330) * big, y + rng.int(40, 220) * big] as const;
  });
}

describe('rejilla de focos', () => {
  it('no se deja ninguno, y en su orden', () => {
    const rng = new Rng('focos');
    const g = new LightGrid();
    for (const [n, big] of [
      [1, 1],
      [30, 1],
      [120, 1],
      [256, 1],
      // Zonas enormes: las listas no caben con casillas pequeñas.
      [256, 5],
    ] as const) {
      const zs = zones(rng, n, big);
      expect(g.build(zs)).toBe(true);
      const probe = (x: number, y: number) => {
        const here = g.lightsAt(x, y);
        expect(here).toEqual([...here].sort((a, b) => a - b));
        const want = all(zs, x, y);
        expect(here.filter((i) => want.includes(i))).toEqual(want);
      };
      for (let k = 0; k < 400; k++) probe(rng.int(-400, 2100), rng.int(-800, 1000));
      // Justo en las esquinas de cada zona, también.
      for (const z of zs) for (const x of [z[0], z[2]]) for (const y of [z[1], z[3]]) probe(x, y);
    }
  });

  it('con las salas de una taberna grande, cada punto mira unos pocos', () => {
    // 24 salas de 200 × 110 con cinco focos cada una.
    const zs = Array.from({ length: 120 }, (_, i): LightZone => {
      const room = Math.floor(i / 5);
      const x = (room % 3) * 210;
      const y = Math.floor(room / 3) * 115;
      return [x, y, x + 205, y + 112];
    });
    const g = new LightGrid();
    g.build(zs);
    let sum = 0;
    let n = 0;
    for (let x = 0; x < 620; x += 7)
      for (let y = 0; y < 910; y += 7) {
        sum += g.lightsAt(x, y).length;
        n++;
      }
    expect(sum / n).toBeLessThan(10);
  });

  it('si nada cambia, no se rehace', () => {
    const g = new LightGrid();
    const zs = zones(new Rng('igual'), 20);
    expect(g.build(zs)).toBe(true);
    expect(g.build(zs.map((z) => [...z] as unknown as LightZone))).toBe(false);
    expect(g.build([...zs].reverse())).toBe(true);
    expect(g.build([])).toBe(true);
    expect(g.lightsAt(0, 0)).toEqual([]);
  });
});
