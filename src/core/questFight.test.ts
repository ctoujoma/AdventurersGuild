import { describe, expect, it } from 'vitest';
import { DAY_SECONDS } from './balance';
import { bossOf } from './chains';
import { replayCombat } from './motor';
import { newGame, reduce, tickMissions } from './game';
import { foeCount, journey } from './journey';
import type { GameState } from './model';

/** Pone el reloj en el punto `t` (0–1) del viaje del primer grupo fuera. */
function at(s: GameState, t: number): GameState {
  const m = s.missions[0]!;
  const days = Math.max(1, m.quest.days);
  const whole = t * days;
  return {
    ...s,
    clock: (whole - Math.floor(whole)) * DAY_SECONDS,
    missions: [{ ...m, daysLeft: days - Math.floor(whole) }],
  };
}

describe('la pelea de los encargos, de verdad', () => {
  it('se juega al empezar y acaba como el informe', () => {
    let checked = 0;
    for (let i = 0; i < 60 && checked < 20; i++) {
      let s = newGame(`pelea-encargo-${i}`);
      const q = s.quests.find((x) => !bossOf(x));
      if (!q) continue;
      const ids = s.heroes.filter((h) => h.status === 'ok').map((h) => h.id);
      s = reduce(s, { type: 'send', questId: q.id, heroIds: ids.slice(0, q.slots) });
      const m0 = s.missions[0];
      if (!m0) continue;
      const j = journey(m0);
      if (!j.fight) continue;
      // Al empezar la pelea: ya está jugada, con tantos enemigos como dibuja la tira.
      s = tickMissions(at(s, j.fight.from + 0.001)).next;
      const fight = s.missions[0]!.fight;
      expect(fight).toBeDefined();
      expect(fight!.setup.units.filter((u) => u.side === 'e')).toHaveLength(foeCount(j));
      expect(s.missions[0]!.done).toBeUndefined();
      // Al acabar: el informe dice lo mismo que la pelea.
      s = tickMissions(at(s, j.fight.to + 0.001)).next;
      const done = s.missions[0]!.done!;
      expect(done).toBeDefined();
      const bad = done.outcome === 'Fracaso' || done.outcome === 'Desastre';
      expect(fight!.won).toBe(!bad);
      // Y el motor, al repetirla, acaba así de verdad.
      expect(replayCombat(fight!.setup).won).toBe(fight!.won);
      // El informe la trae para verla («Ver la pelea»), con lo justo para la escena del visor.
      const rf = s.reports.find((r) => r.id === done.report)!.fight!;
      expect(rf.quest?.foe).toBe(j.foe);
      expect(rf.sim?.setup).toEqual(fight!.setup);
      expect(rf.won).toBe(fight!.won);
      checked++;
    }
    expect(checked).toBeGreaterThan(5);
  });
});
