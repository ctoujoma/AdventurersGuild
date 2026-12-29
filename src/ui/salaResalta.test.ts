import { describe, expect, it } from 'vitest';
import { newGame } from '../core/game';
import { sceneModel } from './view';

/** Al elegir una sala, la escena resalta a los suyos (como el menú de Héroes a todos). */
describe('la escena resalta a los de la sala elegida', () => {
  it('la cocina, a quien trabaja en ella; el dormitorio, a quien duerme allí', () => {
    const s = newGame('resalta');
    const room = (type: string) => s.building.rooms.find((r) => r.type === type)!;
    const lit = (spot: boolean | string) =>
      sceneModel(s, spot)
        .heroes.filter((h) => h.callout)
        .map((h) => h.id)
        .sort();
    const cocina = room('cocina');
    const cooks = s.workers.filter((w) => w.room === cocina.id).map((w) => w.id);
    expect(cooks.length).toBeGreaterThan(0);
    expect(lit(cocina.id)).toEqual(cooks.sort());
    const dorm = room('dormitorio');
    const sleepers = sceneModel(s)
      .heroes.filter((h) => h.dorm === dorm.id)
      .map((h) => h.id);
    expect(sleepers.length).toBeGreaterThan(0);
    expect(lit(dorm.id)).toEqual(sleepers.sort());
    // Sin sala elegida, nadie; con el menú de Héroes, todos los héroes de casa.
    expect(lit(false)).toEqual([]);
    expect(lit(true).length).toBe(s.heroes.length);
  });
});
