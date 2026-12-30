import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LECCION_ENTRENO, peleaEntreno, tocaEntreno } from './entreno';
import { newGame, reduce } from './game';
import { setBeta } from './motor/beta';
import { engineFor } from './motor';
import { AVISO_ENTRENO, pendingNews } from './novedades';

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

  it('sale una vez a quien empieza; a quien ya jugaba, le invita su aviso', () => {
    const nueva = newGame('entreno');
    expect(tocaEntreno(nueva, new Set())).toBe(true);
    expect(tocaEntreno(nueva, new Set([LECCION_ENTRENO]))).toBe(false);
    const antes = {
      ...nueva,
      mode: 'libre' as const,
      tutorial: undefined,
      seenNews: nueva.seenNews!.filter((x) => x !== AVISO_ENTRENO),
    };
    expect(tocaEntreno(antes, new Set())).toBe(false);
    expect(pendingNews(antes)).toBe(AVISO_ENTRENO);
    expect(pendingNews(reduce(antes, { type: 'newsSeen', id: AVISO_ENTRENO }))).toBeNull();
  });
});
