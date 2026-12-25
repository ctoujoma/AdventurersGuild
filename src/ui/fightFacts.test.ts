import { describe, expect, it } from 'vitest';
import { newGame } from '../core/game';
import { battleSetup } from '../core/expedition';
import type { BossFight, Expedition } from '../core/model';
import { fightFacts } from './fightFacts';

function fight(): BossFight {
  const s = newGame('hechos');
  for (const h of s.heroes) h.lvl = 8;
  const crew = s.heroes.slice(0, 3);
  const e = {
    heading: 'sierra',
    heroIds: crew.map((h) => h.id),
    seed: 'hechos',
    hours: 30,
  } as Expedition;
  return {
    boss: 'bestia',
    place: 'x',
    won: true,
    heroes: crew.map((h) => ({ ...h, fate: 'ok' })),
    sim: { setup: battleSetup(s, e, 3, 3), orders: [], auto: true },
  } as BossFight;
}

describe('la tarjeta del final de la pelea', () => {
  it('cuenta el mejor golpe y quién más quitó, de los del grupo', () => {
    const f = fight();
    const facts = fightFacts(f);
    const ids = f.heroes.map((h) => h.id);
    expect(ids).toContain(facts.best?.id);
    expect(ids).toContain(facts.top?.id);
    expect(facts.best!.amount).toBeGreaterThan(0);
  });

  it('sin la pelea guardada, no cuenta nada', () => {
    expect(fightFacts({ ...fight(), sim: undefined })).toEqual({});
  });
});
