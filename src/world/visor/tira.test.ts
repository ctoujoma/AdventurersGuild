import { describe, expect, it } from 'vitest';
import type { Expedition, GameState } from '../../core/model';
import { parteDeHora } from '../../ui/expedition';
import { pasoTira, planTira, replanTira, type PlanTira } from './gente';

/** Recorre el plan entero: nunca hacia atrás. */
const recorre = (p: PlanTira) => {
  let antes = pasoTira(p.t0, p).ct;
  for (let t = p.t0 + 0.05; t <= p.t0 + p.R; t += 0.05) {
    const { ct } = pasoTira(t, p);
    expect(ct).toBeGreaterThan(antes);
    antes = ct;
  }
};

describe('la pelea en la tira', () => {
  it('avanza sin saltos y acaba dentro de su hora, a cualquier paso del reloj', () => {
    for (const T of [8, 25, 60, 110])
      for (const reloj of [0.5, 1, 2, 4, 8, 16])
        for (const partes of [true, false]) {
          const p = planTira(T, reloj, partes);
          recorre(p);
          expect(p.R).toBeLessThan(15 / reloj);
          expect(pasoTira(p.R, p).ct).toBeGreaterThanOrEqual(T - 1e-6);
        }
  });

  it('a ×4, solo el desenlace; a ×2, desde el principio', () => {
    expect(planTira(60, 4, true).ct0).toBeGreaterThan(50);
    expect(planTira(60, 2, true).ct0).toBe(0);
  });

  it('si el reloj cambia a media pelea, sigue por donde va y llega al final', () => {
    for (const [de, a] of [
      [1, 4],
      [4, 0.5],
      [0.5, 2],
    ] as const) {
      const p = planTira(60, de, true);
      const t = p.R / 2;
      const q = replanTira(p, t, a);
      expect(pasoTira(t, q).ct).toBeCloseTo(pasoTira(t, p).ct);
      recorre(q);
      expect(pasoTira(t + q.R, q).ct).toBeGreaterThanOrEqual(60 - 1e-6);
    }
  });

  it('abierta a media hora, la coge por donde va', () => {
    const e = { from: 7, hours: 2 } as Expedition;
    const a = (clock: number) => parteDeHora({ day: 1, clock } as GameState, e);
    // La hora 2 empieza a los 37 s, que la partida ve en el aviso de los 40.
    expect([40, 45, 50].map(a)).toEqual([0, 1 / 3, 2 / 3]);
  });
});
