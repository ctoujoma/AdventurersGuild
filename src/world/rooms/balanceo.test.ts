import { describe, expect, it } from 'vitest';
import type { Room } from '../../core/model';
import { deepReach, knock, stepSwing, swingReach, wallStop, type Swing } from './balanceo';
import { furnish } from './furniture';
import { P } from '../../art/palette';
import { rgba } from '../../art/pixel';
import { TURNS, snuffable } from './salas/kit';

const make = (o: Partial<Swing> = {}): Swing => ({
  kind: 'lampara',
  len: 14,
  side: -1,
  tilt: 0,
  spin: 0,
  ...o,
});
/** Lo que más se inclina y lo que tarda en pararse, a `fps`. */
const run = (s: Swing, fps = 60) => {
  let max = 0;
  let t = 0;
  while ((s.tilt || s.spin) && t < 20) {
    stepSwing(s, 1 / fps);
    max = Math.max(max, Math.abs(s.tilt));
    t += 1 / fps;
  }
  return { max, t };
};

describe('lo que se mueve al tocarlo', () => {
  it('se va hacia donde se le da, vuelve y se para', () => {
    const s = make();
    knock(s, 1);
    stepSwing(s, 0.05);
    expect(s.tilt).toBeGreaterThan(0);
    const { max, t } = run(s);
    expect(max).toBeGreaterThan(swingReach(s) * 0.6);
    expect(t).toBeGreaterThan(1);
    expect(t).toBeLessThan(6);
  });

  it('por mucho que se toque y a pocos fotogramas, no se desboca', () => {
    for (const len of [8, 14, 80]) {
      const s = make({ len });
      for (let i = 0; i < 40; i++) {
        knock(s, i % 2 ? 1 : -1);
        stepSwing(s, 1 / 8);
        expect(Math.abs(s.tilt)).toBeLessThan(swingReach(s) * 1.8);
      }
    }
  });

  it('lo golpeado se para antes que lo colgado', () => {
    const a = make();
    const b = make({ kind: 'golpe', len: 30, side: 1 });
    knock(a, 1);
    knock(b, 1);
    expect(run(b).t).toBeLessThan(run(a).t);
  });

  it('lo que cuelga de la pared viene hacia delante, rebota en ella y se para', () => {
    const s = make({ kind: 'tela', len: 26, deep: 0.4, stop: 0 });
    knock(s, -1);
    let min = 0;
    for (let i = 0; i < 600 && (s.tilt || s.spin); i++) {
      stepSwing(s, 1 / 60);
      expect(s.tilt).toBeLessThanOrEqual(0);
      min = Math.min(min, s.tilt);
    }
    expect(min).toBeLessThan(-0.2);
    expect(s.spin).toBe(0);
  });

  it('lo que gira hacia el fondo no atraviesa la pared, por mucho que se toque', () => {
    for (const [len, room] of [
      [32, 13],
      [19, 13],
      [60, 8],
    ] as const) {
      const s = make({ kind: 'letrero', len, deep: deepReach(len), stop: wallStop(len, room) });
      for (let i = 0; i < 40; i++) {
        knock(s, 1);
        for (let j = 0; j < 6; j++) {
          stepSwing(s, 1 / 30);
          expect(len * Math.sin(s.tilt)).toBeLessThan(room + 0.01);
        }
      }
    }
  });

  it('en el salón se mueven la lámpara y lo que cuelga; la adicional, con su cadena', () => {
    const room = (h: number) =>
      ({ id: 's', type: 'salon', col: 0, floor: 0, w: 2, h, level: 2, spent: 0 }) as Room;
    const look = {
      crest: { field: '#a22633', dark: '#3e2731', symbol: 'jarra' },
      decor: ['lampara'],
      gear: [],
      trophies: [],
      vault: 0,
    } as unknown as Parameters<typeof furnish>[2];
    const kinds = furnish(room(1), 236, look).flatMap((t) => (t.swing ? [t.swing.kind] : []));
    expect(kinds).toContain('cuelga');
    expect(kinds.filter((k) => k === 'lampara')).toHaveLength(2);
    const groups = furnish(room(2), 236, look).filter((t) => t.swing?.group);
    expect(groups).toHaveLength(2);
  });
});

describe('lo que cambia de dibujo al tocarlo', () => {
  const look = {
    crest: { field: '#a22633', dark: '#3e2731', symbol: 'jarra' },
    decor: [],
    gear: [],
    trophies: [],
    vault: 1,
    mats: { fill: {}, pile: {} },
  } as unknown as Parameters<typeof furnish>[2];
  const things = (type: string, level: number) =>
    furnish({ id: 's', type, col: 0, floor: 0, w: 3, h: 1, level, spent: 0 } as Room, 360, look);

  it('las velas de las mesas se apagan: mismo mueble, sin la llama', () => {
    const lit = things('salon', 2).map(snuffable);
    const candles = lit.filter((t) => t.touch?.react === 'vela');
    expect(candles.length).toBeGreaterThan(1);
    for (const t of candles) {
      const [off] = t.frames!;
      expect([off!.w, off!.h]).toEqual([t.img.w, t.img.h]);
      const flames = (b: typeof off) =>
        Array.from(b!.data).filter((c) => c === rgba(P.lemon)).length;
      expect(flames(off)).toBeLessThan(flames(t.img));
    }
  });

  it('el oro del tesoro no es una vela', () => {
    const gold = things('tesoro', 2).map(snuffable);
    for (const t of gold) if (t.mound) expect(t.touch).toBeUndefined();
  });

  it('las bolas del mundo traen todas sus posturas, cada una distinta', () => {
    const globes = things('mapas', 2).filter((t) => t.touch?.react === 'globo');
    expect(globes.length).toBe(2);
    for (const t of globes) {
      const all = [t.img, ...t.frames!].map((b) => Array.from(b.data).join());
      expect(new Set(all).size).toBe(TURNS);
    }
  });
});
