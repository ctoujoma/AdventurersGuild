import { afterEach, describe, expect, it } from 'vitest';
import { DAY_SECONDS } from './balance';
import { bossOf } from './chains';
import { replayCombat } from './motor';
import { setBeta } from './motor/beta';
import { newGame, reduce, tickMissions } from './game';
import { foeCount, journey } from './journey';
import type { GameState } from './model';
import { fightChance, pideUnits, poderGrupo } from './poder';
import { planFights } from './pruebas';
import { equip, questEstimate } from './resolve';

afterEach(() => setBeta(false));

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

describe('encargos con el motor (T4.2, con Beta)', () => {
  it('sin Beta no hay pruebas del camino: la tirada de antes', () => {
    let s = newGame('pruebas-sin-beta');
    const q = s.quests.find((x) => !bossOf(x))!;
    const ids = s.heroes.filter((h) => h.status === 'ok').map((h) => h.id);
    s = reduce(s, { type: 'send', questId: q.id, heroIds: ids.slice(0, q.slots) });
    expect(s.missions[0]?.plan).toBeUndefined();
  });

  it('las pruebas se tiran al salir y la pelea del motor decide el informe', () => {
    setBeta(true);
    let checked = 0;
    let fights = 0;
    for (let i = 0; i < 60 && checked < 20; i++) {
      let s = newGame(`pruebas-${i}`);
      const q = s.quests.find((x) => !bossOf(x));
      if (!q) continue;
      const ids = s.heroes.filter((h) => h.status === 'ok').map((h) => h.id);
      s = reduce(s, { type: 'send', questId: q.id, heroIds: ids.slice(0, q.slots) });
      const m0 = s.missions[0];
      if (!m0) continue;
      const plan = m0.plan!;
      expect(plan).toBeDefined();
      // Una prueba por desafío de oficio; el de Combate es la pelea.
      q.challenges.forEach((c, k) => expect(plan.tests[k] === null).toBe(c.skill === 'Combate'));
      const j = journey(m0);
      expect(!!j.fight).toBe(planFights(q, plan));
      if (j.fight) {
        s = tickMissions(at(s, j.fight.from + 0.001)).next;
        const fight = s.missions[0]!.fight!;
        expect(fight.setup.units.filter((u) => u.side === 'e')).toHaveLength(foeCount(j));
        s = tickMissions(at(s, j.fight.to + 0.001)).next;
        const done = s.missions[0]!.done!;
        const bad = done.outcome === 'Fracaso' || done.outcome === 'Desastre';
        // Perder es salir mal, salvo que lo suyo no fuera la pelea y la prueba principal saliera.
        if (bad) expect(fight.won).toBe(false);
        if (!fight.won && !plan.tests[0]?.ok) expect(bad).toBe(true);
        expect(replayCombat(fight.setup).won).toBe(fight.won);
        fights++;
      } else {
        s = tickMissions(at(s, 0.999)).next;
        const done = s.missions[0]?.done;
        if (done) expect(['Fracaso', 'Desastre']).not.toContain(done.outcome);
      }
      checked++;
    }
    expect(checked).toBeGreaterThan(5);
    expect(fights).toBeGreaterThan(0);
  });

  it('la estimación del desafío de Combate sale de la ficha, no de la habilidad', () => {
    setBeta(true);
    const s = newGame('pruebas-estimacion');
    const party = s.heroes.filter((h) => h.status === 'ok').slice(0, 3);
    const q = {
      ...s.quests.find((x) => !bossOf(x))!,
      challenges: [{ skill: 'Combate' as const, diff: 20 }],
      twist: undefined,
    };
    const est = questEstimate(q, party, s.fac);
    const poder = poderGrupo(equip(party, s.fac), s.fac);
    expect(est.total).toBeCloseTo(fightChance(poder, 20), 2);
  });
});

describe('el enemigo escala igual en todos los modos', () => {
  it('más pide, más fuerte; y la probabilidad crece con el poder', () => {
    const fuerza = (pide: number) =>
      pideUnits('bestia', pide, 3, 0.5).reduce((a, u) => a + u.max * u.atk, 0);
    expect(fuerza(30)).toBeGreaterThan(fuerza(15));
    expect(fightChance(10, 20)).toBeLessThan(fightChance(20, 20));
    expect(fightChance(1, 100)).toBeCloseTo(0.03);
    expect(fightChance(100, 1)).toBeCloseTo(0.95);
    // Lo medido jugando (`tools/promesa.ts`): con poco margen no se promete «Pan comido».
    expect(fightChance(10, 10)).toBeLessThan(0.45);
    expect(fightChance(13, 10)).toBeLessThan(0.88);
    expect(fightChance(16, 10)).toBeCloseTo(0.95);
  });
});
