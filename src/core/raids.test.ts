import { afterEach, describe, expect, it } from 'vitest';
import { canSend, endDay, newGame, reduce } from './game';
import type { GameState } from './model';
import { defense, defenseRun, notoriety, raidChance, stepRaids } from './raids';
import { assaultSetup, gradeOf, likelyStrength, raidSeed, simulate } from './assault';
import type { AssaultOutcome } from './model';
import { Rng } from './rng';
import { t, tr } from '../textos';
import { BANDS, RAID_OPEN, RAID_WON, TIPOFFS, bandParams, bandPlural } from '../data/raids';
import { tx } from '../textos';
import { setBeta } from './motor/beta';

/** Partida con un asalto a punto de llegar esta noche. */
function underAttack(seed: string, strength: number): GameState {
  const s = newGame(seed);
  s.day = 20;
  s.gold = 1000;
  s.raid = { day: 20, band: 'los Hermanos Cuervo', strength, warned: true };
  return s;
}

describe('asaltos', () => {
  it('un gremio famoso y rico atrae a los bandidos', () => {
    const s = newGame('fama');
    s.day = 15;
    expect(raidChance(s)).toBe(0);
    s.rep = 150;
    s.gold = 4000;
    expect(notoriety(s)).toBeGreaterThan(200);
    expect(raidChance(s)).toBeGreaterThan(0);
    s.truce = 30;
    expect(raidChance(s)).toBe(0);
  });

  it('si los defensores ganan: tregua, fama y botín', () => {
    const s = underAttack('gana', 1);
    for (const h of s.heroes) h.attrs = { F: 10, D: 10, M: 10 };
    const r = stepRaids(s, new Rng('a'), [])!;
    expect(r.raid?.won).toBe(true);
    expect(s.gold).toBeGreaterThan(1000);
    expect(s.truce).toBeGreaterThan(s.day);
    expect(s.stats?.raids).toBe(1);
    expect(s.lastRaid?.defenders.length).toBe(2);
  });

  it('con Beta, el gafe oculto que defiende se descubre (T2.4)', () => {
    for (const beta of [false, true]) {
      setBeta(beta);
      const s = underAttack('gafe', 1);
      for (const h of s.heroes) h.traits = [{ id: 'valiente' }, { id: 'gafe', hidden: true }];
      const r = stepRaids(s, new Rng('a'), [])!;
      const ds = s.heroes.filter((h) => s.lastRaid!.defenders.includes(h.id));
      expect(ds.length).toBeGreaterThan(0);
      for (const h of ds) expect(!h.traits.find((t) => t.id === 'gafe')!.hidden).toBe(beta);
      expect(r.chips.some((c) => /es gafe/.test(tx(c.t)))).toBe(beta);
    }
    setBeta(false);
  });

  it('defender la taberna sube de nivel (el patio, no)', () => {
    const s = underAttack('nivel', 1);
    for (const h of s.heroes) {
      h.attrs = { F: 10, D: 10, M: 10 };
      h.xp = 99;
    }
    const lvl = new Map(s.heroes.map((h) => [h.id, h.lvl]));
    const r = stepRaids(s, new Rng('a'), [])!;
    const ds = s.heroes.filter((h) => s.lastRaid!.defenders.includes(h.id));
    expect(ds.length).toBeGreaterThan(0);
    for (const h of ds) expect(h.lvl).toBe(lvl.get(h.id)! + 1);
    expect(r.chips.some((c) => /sube a nivel/.test(tx(c.t)))).toBe(true);
    // En el patio, como mucho a un punto de subir.
    const p = newGame('patio');
    p.building.yard = { ...p.building.yard, patio: 2 };
    p.fac = { ...p.fac, patio: 2 };
    for (const h of p.heroes) h.xp = 97;
    const n = endDay(p);
    for (const h of n.heroes.filter((x) => x.status === 'ok')) {
      expect(h.xp).toBe(99);
      expect(h.lvl).toBe(p.heroes.find((x) => x.id === h.id)!.lvl);
    }
  });

  it('si pierden (o no hay nadie): saqueo', () => {
    const s = underAttack('pierde', 99);
    s.inventory.push({ id: 'x', name: 'Cáliz', desc: '', value: 40, kind: 'tesoro' });
    const r = stepRaids(s, new Rng('b'), [])!;
    expect(r.raid?.won).toBe(false);
    expect(s.gold).toBeLessThan(1000);
    const empty = underAttack('vacia', 1);
    for (const h of empty.heroes) h.status = 'mision';
    expect(stepRaids(empty, new Rng('c'), [])!.raid?.won).toBe(false);
  });

  it('quien está de guardia no sale de misión', () => {
    let s = newGame('guardia');
    const h = s.heroes[0]!;
    s = reduce(s, { type: 'guard', id: h.id, on: true });
    expect(canSend(s, s.quests[0]!.id, [h.id])).toMatch(/guardia/);
    s = reduce(s, { type: 'guard', id: h.id, on: false });
    expect(canSend(s, s.quests[0]!.id, [h.id])).toBeNull();
  });

  it('llegan solos con el tiempo y dejan informe', () => {
    let s = newGame('tiempo');
    let raids = 0;
    for (let d = 0; d < 60 && !s.over; d++) {
      s = endDay({ ...s, gold: 3000, rep: 200, tips: ['*'] });
      if (s.lastRaid) raids++;
    }
    expect(raids).toBeGreaterThan(0);
    expect(s.reports.some((r) => r.raid)).toBe(true);
  });
});

describe('textos de los asaltos', () => {
  it('cada banda con su número y sin huecos sin rellenar', () => {
    const keys = [
      ...TIPOFFS.map((_, i) => `asaltos.chivatazos.${i}`),
      'asaltos.chivatazo_explorador',
      ...RAID_OPEN.map((_, i) => `asaltos.asalto_empieza.${i}`),
      ...RAID_WON.map((_, i) => `asaltos.asalto_ganado.${i}`),
    ];
    for (const band of BANDS)
      for (const k of keys) {
        const out = t(k, bandParams(band, { heroe: 'Brena' }));
        expect(out).not.toMatch(/[{}|]/);
        if (bandPlural(band)) expect(out).not.toMatch(/\b(había llegado|Era|huía) /);
        else expect(out).not.toMatch(/\b(habían llegado|Eran|huían) /);
      }
    expect(bandPlural(BANDS[1]!)).toBe(true);
    expect(bandPlural(BANDS[0]!)).toBe(false);
    // Partidas viejas: la banda viene escrita.
    expect(bandPlural('los Hermanos Cuervo')).toBe(true);
    expect(tr('asaltos.chivatazos.0')).toContain('{banda}');
  });
});

describe('asalto por grados', () => {
  /** El asalto de esta noche, jugado «en directo» con el resultado que se le diga. */
  function graded(seed: string, edit: Partial<AssaultOutcome>) {
    const s = underAttack(seed, 20);
    s.rep = 50;
    s.inventory.push(
      { id: 'x', name: 'Cáliz', desc: '', value: 40, kind: 'tesoro' },
      { id: 'y', name: 'Copa', desc: '', value: 40, kind: 'tesoro' },
      { id: 'z', name: 'Jarra', desc: '', value: 40, kind: 'tesoro' },
    );
    const rng = new Rng(raidSeed(s));
    const real = simulate(assaultSetup(s, 20, rng), rng);
    s.raidLive = { day: s.day, result: { ...real, fell: [], ...edit } };
    const r = stepRaids(s, new Rng('g'), [])!;
    const mine = () => s.inventory.filter((i) => ['x', 'y', 'z'].includes(i.id));
    return { s, r, mine };
  }

  it('si escapan sin llegar a la cámara, repelido: no se llevan nada del arcón', () => {
    const { s, r, mine } = graded('sin-camara', {
      escaped: 3,
      looted: 0,
      away: 0,
      stolen: 0,
      grade: 'repelido',
    });
    expect(r.raid).toEqual({ won: true, grade: 'repelido' });
    expect(mine()).toHaveLength(3);
    expect(s.lastRaid?.grade).toBe('repelido');
  });

  it('si salen unos pocos de la cámara, se llevaron algo: su oro y como mucho una cosa', () => {
    const { s, r, mine } = graded('algo', {
      escaped: 1,
      looted: 4,
      away: 1,
      stolen: 60,
      grade: 'algo',
    });
    expect(r.raid).toEqual({ won: false, grade: 'algo' });
    expect(r.outcome).toBe('Fracaso');
    expect(mine().length).toBeGreaterThanOrEqual(2);
    expect(s.gold).toBe(1000 - 60);
    expect(s.rep).toBe(49);
  });

  it('si sale la mayoría, saqueo', () => {
    const { s, r, mine } = graded('saqueo', {
      escaped: 4,
      looted: 4,
      away: 4,
      stolen: 160,
      grade: 'saqueo',
    });
    expect(r.raid).toEqual({ won: false, grade: 'saqueo' });
    expect(r.outcome).toBe('Desastre');
    expect(mine().length).toBeLessThan(3);
    expect(s.rep).toBe(47);
  });
});

describe('la defensa, de asalto en asalto', () => {
  afterEach(() => setBeta(false));

  for (const beta of [false, true])
    it(`da lo mismo que diez asaltos sueltos${beta ? ' (con Beta)' : ''}`, () => {
      setBeta(beta);
      const s = newGame('defensa');
      for (const strength of [8, 20, 40]) {
        s.raid = { day: 2, band: BANDS[0]!, strength, warned: true };
        let held = 0;
        for (let i = 0; i < 10; i++) {
          const rng = new Rng(`aguante-${s.day}-${i}`);
          // (Cada uno con su plano de la casa: la cuenta comparte uno y no debe notarse.)
          const r = simulate(assaultSetup(s, likelyStrength(s, notoriety(s)), rng), rng);
          if (gradeOf(r) === 'repelido') held++;
        }
        expect(defense(s)).toBe(held / 10);
      }
    });

  it('la clave cambia con lo que cuenta y no con unas monedas más', () => {
    const s = newGame('clave');
    s.gold = 900;
    s.raid = { day: 2, band: BANDS[0]!, strength: 20, warned: true };
    const key = defenseRun(s).key;
    expect(defenseRun({ ...s, gold: 905, clock: 30, reports: [] }).key).toBe(key);
    expect(defenseRun({ ...s, gold: 0 }).key).not.toBe(key);
    expect(defenseRun({ ...s, day: s.day + 1 }).key).not.toBe(key);
    const guard = structuredClone(s);
    guard.heroes[0]!.guard = true;
    expect(defenseRun(guard).key).not.toBe(key);
    const hurt = structuredClone(s);
    hurt.heroes[0]!.hp = 0.3;
    expect(defenseRun(hurt).key).not.toBe(key);
  });
});
