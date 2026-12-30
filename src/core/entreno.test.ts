import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LECCION_ENTRENO, peleaEntreno, tocaEntreno } from './entreno';
import { setBeta } from './motor/beta';
import { engineFor } from './motor';

beforeAll(() => setBeta(true));
afterAll(() => setBeta(false));

describe('el entrenamiento', () => {
  it('tres contra tres muñecos, y solos los tumban', () => {
    const { fight, game } = peleaEntreno();
    const sim = fight.sim!;
    expect(sim.setup.units.filter((u) => u.side === 'h')).toHaveLength(3);
    const rivales = sim.setup.units.filter((u) => u.side === 'e');
    expect(rivales.map((u) => u.foe)).toEqual(['muneco_paja', 'muneco_paja', 'muneco_paja']);
    expect(game.heroes.map((h) => h.id)).toEqual(fight.heroes.map((h) => h.id));
    expect(engineFor(sim.setup).combat(sim.setup, [], true).run().won).toBe(true);
  });

  it('sale una sola vez', () => {
    expect(tocaEntreno(new Set())).toBe(true);
    expect(tocaEntreno(new Set([LECCION_ENTRENO]))).toBe(false);
  });
});
