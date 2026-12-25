import { afterEach, describe, expect, it } from 'vitest';
import { missionCombat } from './combat';
import { newGame, reduce } from './game';
import { setBeta } from './motor/beta';

describe('la formación es automática (R1)', () => {
  afterEach(() => setBeta(false));

  it('con Beta, cada héroe va a la fila de serie de su clase', () => {
    setBeta(true);
    let s = newGame('f-auto');
    const q = s.quests.find((x) => x.chain === undefined) ?? s.quests[0]!;
    const [a, b] = s.heroes;
    a!.cls = 'guerrero';
    a!.traits = [];
    b!.cls = 'mago';
    b!.traits = [];
    s = reduce(s, { type: 'send', questId: q.id, heroIds: [a!.id, b!.id] });
    const setup = missionCombat(s, s.missions.at(-1)!, 'bestia');
    expect(setup.units.find((u) => u.id === a!.id)!.row).toBe(0);
    expect(setup.units.find((u) => u.id === b!.id)!.row).toBe(1);
  });
});
