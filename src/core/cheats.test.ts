import { describe, expect, it } from 'vitest';
import { CHAINS } from '../data/chains';
import { DAY_SECONDS, DUSK, NIGHT_ROLL, roomMax } from './balance';
import { cheat, testFight } from './cheats';
import { activeChain } from './chains';
import { endDay, newGame } from './game';

describe('modo prueba', () => {
  it('da oro, fama y mejoras sin tocar el estado original', () => {
    const s = newGame('prueba');
    const rich = cheat(s, 'oro').state;
    expect(rich.gold).toBe(s.gold + 500);
    expect(s.gold).toBe(newGame('prueba').gold);
    expect(cheat(s, 'fama').state.rep).toBe(s.rep + 50);
    expect(cheat(s, 'obras').state.fac.vet).toBe(roomMax('veteranos'));
  });

  it('el ladrón: de día, el de la cámara; ya tarde, el nocturno', () => {
    const s = newGame('ladron');
    delete s.tutorial;
    const vault = s.building.rooms.find((r) => r.type === 'tesoro')!;
    vault.level = Math.max(1, vault.level);
    const day = cheat({ ...s, clock: 30 }, 'ladron').state;
    expect(day.incidents?.[0]).toMatchObject({ kind: 'ladron', room: vault.id, from: 30 });
    expect(day.clock).toBe(30);
    const late = cheat({ ...s, clock: DUSK * DAY_SECONDS }, 'ladron').state;
    expect(late.incidents?.[0]?.kind).toBe('nocturno');
    expect(late.clock).toBe(NIGHT_ROLL * DAY_SECONDS);
  });

  it('prepara un asalto para esta noche', () => {
    const s = cheat(newGame('asalto'), 'asalto').state;
    expect(s.raid?.warned).toBe(true);
    expect(endDay(s).lastRaid).toBeTruthy();
  });

  it('empieza la siguiente historia y la avanza paso a paso hasta el final', () => {
    let s = cheat(newGame('historia'), 'historia').state;
    expect(activeChain(s)?.id).toBe(CHAINS[0]!.id);
    for (let i = 0; i < CHAINS[0]!.steps.length; i++) s = cheat(s, 'historia').state;
    expect(activeChain(s)).toBeNull();
    expect(s.chains?.[0]?.status).toBe('hecha');
  });

  it('arma una pelea contra cada jefe con los héroes de casa', () => {
    const s = newGame('jefe');
    for (const boss of ['bestia', 'ahogado', 'sierpe'] as const) {
      const f = testFight(s, boss, false)!;
      expect(f.boss).toBe(boss);
      expect(f.heroes.length).toBeGreaterThan(0);
    }
  });
});
