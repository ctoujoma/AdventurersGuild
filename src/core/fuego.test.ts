import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FoeId } from '../data/enemigos';
import { Combat, foeUnits, heroUnit, packUnits, setupCombat } from './combat';
import type { Unit } from './fight';
import { generateHero } from './generate';
import { trasPelea } from './gestas';
import { newGame } from './game';
import { setBeta } from './motor/beta';
import { QUEMA } from './movimientos';
import type { ClassId, TraitId } from './party';
import { Rng } from './rng';

const heroe = (cls: ClassId, i: number, ...ids: TraitId[]): Unit => {
  const h = generateHero(new Rng(`f-${i}`), `${cls}-${i}`, { rank: 1, tab: 2, cls });
  h.lvl = 5;
  h.traits = ids.map((id) => ({ id }));
  return heroUnit(h);
};
/** Una pelea larga contra esa ficha, sin que nadie pare nada. */
const contra = (hs: Unit[], foe: FoeId, seed = 's'): Combat => {
  const st = setupCombat(seed, 'bestia', hs, packUnits('bestia', 12, 1, 0, { foe }));
  for (const u of st.units) {
    u.hp = u.max *= 40;
    if (u.side === 'h') u.reflejo = 0;
  }
  return new Combat(st);
};
/** Corre `s` segundos y devuelve los que han ardido, con lo que se les echó la primera vez. */
const arden = (c: Combat, s: number) => {
  const out = new Map<string, number>();
  for (let k = 0; k < s * 10 && !c.result; k++) {
    c.tick();
    for (const u of c.units) if (u.burn && !out.has(u.id)) out.set(u.id, u.burn.dmg);
  }
  return out;
};

describe('el fuego (solo con Beta)', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  it('la Bola de fuego deja ardiendo; el pirómano, más', () => {
    const con = (...ids: TraitId[]) => {
      const c = contra([heroe('mago', 1, ...ids)], 'oso');
      return arden(c, 40).get(c.units.find((u) => u.side === 'e')!.id)!;
    };
    expect(con()).toBeGreaterThan(0);
    expect(con('piromano') / con()).toBeCloseTo(1.25, 1);
  });

  it('queman la dragona de ceniza, el jabalí y la sierpe; ni la de hielo ni la sierpe blanca', () => {
    for (const foe of ['dragona_ceniza', 'jabali', 'sierpe'] as const)
      expect(arden(contra([heroe('guerrero', 2)], foe), 40).size, foe).toBe(1);
    for (const foe of ['dragona', 'sierpe_blanca', 'viejo_jabali'] as const)
      expect(arden(contra([heroe('guerrero', 2)], foe), 40).size, foe).toBe(0);
  });

  it('al quemado le hace la mitad y al pirómano, más', () => {
    const quema = (...ids: TraitId[]) => {
      const c = contra([heroe('guerrero', 3, ...ids)], 'dragona_ceniza');
      return [...arden(c, 40).values()][0]!;
    };
    const base = quema();
    expect(quema('quemado') / base).toBeCloseTo(0.5, 1);
    expect(quema('piromano') / base).toBeCloseTo(1.25, 1);
    expect(QUEMA.s).toBe(4);
  });

  it('las flechas encendidas, de vez en cuando, y se avisa con su nombre', () => {
    let flechas = 0;
    let fuego = 0;
    for (let i = 0; i < 20; i++) {
      const c = contra([heroe('guerrero', 4)], 'arquero', `a-${i}`);
      const n = arden(c, 60).size;
      const de = c.events.filter((e) => e.kind === 'unleash' && e.move === 'tiro');
      const enc = de.filter((e) => e.kind === 'unleash' && e.name === 'flecha_encendida').length;
      flechas += de.length;
      fuego += enc;
      if (!enc) expect(n).toBe(0);
    }
    expect(fuego / flechas).toBeGreaterThan(0.1);
    expect(fuego / flechas).toBeLessThan(0.3);
  });

  it('quien cae ante uno que quema, a veces se queda Quemado (y no a la vez Mordido)', () => {
    let quemado = 0;
    for (let i = 0; i < 400; i++) {
      const s = newGame('fuego');
      const h = s.heroes[0]!;
      h.traits = [{ id: 'valiente' }];
      const contraQuien = i % 2 ? (['bestia', 'fuego'] as const) : (['dragon', 'fuego'] as const);
      trasPelea(s, [h], 1, { won: false, downed: [h.id], contra: contraQuien }, new Rng(`q-${i}`));
      const ids = h.traits.map((t) => t.id);
      if (ids.includes('quemado')) quemado++;
      expect(ids.includes('quemado') && ids.includes('mordido')).toBe(false);
    }
    expect(quemado / 400).toBeGreaterThan(0.1);
    expect(quemado / 400).toBeLessThan(0.28);
  });

  it('la pelea dice que hubo fuego solo si alguno de los nuestros ardió', () => {
    const corre = (b: 'jabali' | 'dragona') => {
      const hs = [heroe('guerrero', 6), heroe('clerigo', 7)];
      for (const u of hs) u.reflejo = 0;
      return new Combat(setupCombat('fin', b, hs, foeUnits(b, 30, 3))).run();
    };
    expect(corre('jabali').contra).toContain('fuego');
    expect(corre('dragona').contra).not.toContain('fuego');
  });
});
