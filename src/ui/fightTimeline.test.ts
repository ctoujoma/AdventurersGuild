import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { foeUnits, heroUnit, setupCombat } from '../core/combat';
import { newGame } from '../core/game';
import { setBeta } from '../core/motor/beta';
import { timelineOf, unitsAt } from './fightTimeline';

describe('la línea de la repetición', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  it('apunta las intenciones de cada paso (T3.3 en «Ver la pelea»)', () => {
    const s = newGame('linea');
    const heroes = s.heroes.map((h) => heroUnit(h));
    const setup = setupCombat('linea', 'ahogado', heroes, foeUnits('ahogado', 3, heroes.length));
    const tl = timelineOf(setup);
    const at = tl.intent.findIndex((xs) => xs.some((i) => !!i));
    expect(at).toBeGreaterThanOrEqual(0);
    const us = unitsAt(tl, at * tl.STEP);
    const u = us.find((x) => x.intent)!;
    expect(u.side).toBe('e');
    // Copia, no la del motor (que se borra al soltarla).
    expect(u.intent).not.toBe(tl.end.find((x) => x.id === u.id)?.intent);
    expect(tl.intent).toHaveLength(tl.hp.length);
  });
});
