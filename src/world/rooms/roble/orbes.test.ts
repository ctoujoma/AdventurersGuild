import { describe, expect, it } from 'vitest';
import { ORBS_MAX, ORB_CLASSES, orbSpots, orbsOf } from './orbes';

describe('los orbes de El Roble', () => {
  it('caben más de 150, sin pisarse', () => {
    const all = Object.values(orbSpots()).flat();
    expect(all.length).toBe(ORBS_MAX * ORB_CLASSES.length);
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++)
        expect(Math.hypot(all[i]!.x - all[j]!.x, all[i]!.up - all[j]!.up)).toBeGreaterThan(5);
  });

  it('uno nuevo no mueve a los demás', () => {
    const some = orbsOf([
      { cls: 'guerrero', n: 3 },
      { cls: 'mago', n: 2 },
    ]);
    const more = orbsOf([
      { cls: 'guerrero', n: 9 },
      { cls: 'picaro', n: 5 },
      { cls: 'mago', n: 2 },
    ]);
    for (const o of some)
      expect(more.find((m) => m.cls === o.cls && m.i === o.i)!.spot).toBe(o.spot);
  });

  it('los primeros cuelgan en la planta baja y luego suben hasta la copa', () => {
    for (const list of Object.values(orbSpots())) {
      expect(list.every(Boolean)).toBe(true);
      expect(new Set(list).size).toBe(ORBS_MAX);
      expect(list.slice(0, 2).every((s) => s.floor === 0)).toBe(true);
      expect(new Set(list.slice(0, 8).map((s) => s.floor)).size).toBe(4);
      expect(list.slice(22).every((s) => s.floor === 3)).toBe(true);
    }
  });

  it('sin nada investigado, ninguno', () => {
    expect(orbsOf(ORB_CLASSES.map((cls) => ({ cls, n: 0 })))).toEqual([]);
  });
});
