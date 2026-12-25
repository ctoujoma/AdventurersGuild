import { describe, expect, it } from 'vitest';
import type { FightEvent } from '../core/fight';
import { clock, foesLeft, lesson, standout, tallyFight } from './fightLog';

const hit = (from: string, to: string, dealt: number, crit = false): FightEvent => ({
  kind: 'hit',
  from,
  to,
  amount: dealt + 2,
  dealt,
  crit,
});
const heal = (from: string, to: string, dealt: number): FightEvent => ({
  kind: 'heal',
  from,
  to,
  amount: dealt + 5,
  dealt,
});

describe('tallyFight: daño y curas del registro', () => {
  it('suma lo que de verdad quitó y curó cada uno (no lo que habría quitado)', () => {
    const t = tallyFight(
      [
        hit('a', 'jefe', 10, true),
        hit('b', 'jefe', 4),
        hit('jefe', 'a', 9),
        heal('c', 'a', 7),
        hit('a', 'jefe', 6),
        { kind: 'down', from: 'b', to: 'jefe' },
      ],
      ['a', 'b', 'c'],
    );
    expect(t.heroes).toEqual([
      { id: 'a', dealt: 16, healed: 0, crits: 1 },
      { id: 'b', dealt: 4, healed: 0, crits: 0 },
      { id: 'c', dealt: 0, healed: 7, crits: 0 },
    ]);
    expect(t.finalBy).toBe('b');
  });

  it('cuenta los golpes fuertes, los que pillaron sin cubrirse y quién cayó primero', () => {
    const t = tallyFight(
      [
        { kind: 'special', from: 'jefe', covered: false },
        { kind: 'special', from: 'jefe', covered: true },
        { kind: 'special', from: 'jefe', covered: false },
        { kind: 'down', from: 'jefe', to: 'b' },
        { kind: 'down', from: 'jefe', to: 'a' },
      ],
      ['a', 'b'],
    );
    expect(t.big).toBe(3);
    expect(t.bigUncovered).toBe(2);
    expect(t.firstDown).toBe('b');
    expect(t.finalBy).toBeUndefined();
  });

  it('un golpe entre los nuestros no cuenta como daño (ni da el golpe final)', () => {
    const t = tallyFight([hit('a', 'b', 5)], ['a', 'b']);
    expect(t.heroes[0]!.dealt).toBe(0);
  });
});

describe('standout: quién destacó', () => {
  const tally = (rows: [string, number, number][], finalBy?: string) => ({
    heroes: rows.map(([id, dealt, healed]) => ({ id, dealt, healed, crits: 0 })),
    finalBy,
    big: 0,
    bigUncovered: 0,
  });

  it('el que más daño hizo, con el golpe final si fue suyo', () => {
    expect(
      standout(
        tally(
          [
            ['a', 96, 0],
            ['b', 40, 30],
          ],
          'a',
        ),
        true,
      ),
    ).toEqual({ id: 'a', why: 'dano', n: 96, final: true });
  });

  it('salvo que otro cure más que ese daño', () => {
    expect(
      standout(
        tally([
          ['a', 64, 0],
          ['c', 12, 72],
        ]),
        false,
      ),
    ).toEqual({ id: 'c', why: 'curas', n: 72, final: false });
  });

  it('el golpe final no cuenta si se perdió; sin nada que contar, nadie', () => {
    expect(standout(tally([['a', 10, 0]], 'a'), false)?.final).toBe(false);
    expect(standout(tally([['a', 0, 0]]), true)).toBeNull();
  });
});

describe('lesson: lo que pasó al perder', () => {
  const base = { heroes: [{ id: 'a', dealt: 1, healed: 0, crits: 0 }], big: 0, bigUncovered: 0 };
  it('dos o más golpes fuertes sin cubrirse, lo primero', () => {
    expect(lesson({ ...base, big: 4, bigUncovered: 3 }, 0)).toEqual({ key: 'fuertes', n: 3 });
  });
  it('si queda alguien en pie, se acabó el tiempo', () => {
    expect(lesson({ ...base, bigUncovered: 1 }, 2)).toEqual({ key: 'tiempo' });
  });
  it('si no, quién cayó primero (con más de uno) o que pegaban fuerte', () => {
    const two = { ...base, heroes: [...base.heroes, { ...base.heroes[0]!, id: 'b' }] };
    expect(lesson({ ...two, firstDown: 'b' }, 0)).toEqual({ key: 'primero', id: 'b' });
    expect(lesson({ ...base, firstDown: 'a' }, 0)).toEqual({ key: 'fuerza' });
  });
});

describe('foesLeft y clock', () => {
  it('la vida que les queda a los enemigos, en parte del total', () => {
    const u = (side: 'h' | 'e', hp: number, max: number) =>
      ({ id: '', side, hp, max, atk: 0, def: 0, every: 1, cool: 0 }) as const;
    expect(foesLeft([u('e', 30, 100), u('e', 0, 50), u('h', 5, 5)])).toBeCloseTo(0.2);
  });
  it('minutos y segundos', () => {
    expect(clock(48.3)).toBe('0:48');
    expect(clock(65)).toBe('1:05');
  });
});
