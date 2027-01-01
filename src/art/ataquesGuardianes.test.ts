import { describe, expect, it } from 'vitest';
import { guardiansOf } from '../data/rivales';
import { GUARDIANES_JUEGO } from './ataquesGuardianes';
import { guardianHoja } from './expFoes';
import { alpha, type PixelBuffer } from './pixel';

const todos = Object.entries(GUARDIANES_JUEGO);
const pinta = (b: PixelBuffer, x: number, y: number) => alpha(b.get(x, y)) > 0;

describe('los guardianes del juego, con ataques de más', () => {
  it('están todos', () => {
    const claves = (['bosque', 'sierra', 'marismas', 'ruinas'] as const).flatMap((r) =>
      guardiansOf(r).map((g) => g.key),
    );
    expect(todos.map(([k]) => k).sort()).toEqual(claves.sort());
  });

  it.each(todos)('%s: tres ataques en un lienzo común, y el de siempre intacto', (k, arte) => {
    const a = arte();
    const { art } = guardianHoja(k);
    const { w, h } = a.poses.idle;
    expect(a.ataques).toHaveLength(3);
    for (const q of a.ataques!) {
      expect(q.windup.length).toBeGreaterThan(2);
      expect(q.strike.length).toBeGreaterThan(2);
      for (const b of [...q.windup, ...q.strike]) expect([b.w, b.h]).toEqual([w, h]);
    }
    const de = art.poses.idle;
    const aqui = a.poses.idle.crop(a.foot - art.foot, h - de.h, de.w, de.h);
    expect(aqui.data).toEqual(de.data);
    expect(arte()).toBe(a);
  });

  it.each(todos)('%s: no se corta por detrás ni por arriba', (_, arte) => {
    const mal: string[] = [];
    for (const q of arte().ataques!)
      [...q.windup, ...q.strike].forEach((b, i) => {
        for (let y = 0; y < b.h; y++) if (pinta(b, 0, y)) return void mal.push(`${q.que} ${i} I`);
        for (let x = 0; x < b.w; x++) if (pinta(b, x, 0)) return void mal.push(`${q.que} ${i} A`);
      });
    expect(mal).toEqual([]);
  });
});
