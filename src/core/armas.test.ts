/** Las armas de los héroes (motor nuevo, con Beta): qué deciden, el triángulo y «va con». */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GEAR } from '../data/items';
import { FOES, tipoDe } from '../data/enemigos';
import { ARBOLES, LIBRE } from './arboles';
import { ARMAS, ARMAS_DE, VA_CON, VENTAJA, armaDe, leVale, serieDe, ventaja } from './armas';
import type { ArmaId } from './armas';
import type { AtaqueId, RespuestaId } from './clases';
import { Combat, packUnits, setupCombat } from './combat';
import { combatStats, heroUnit } from './ficha';
import { CLASSES, generateHero } from './generate';
import type { Hero, Item } from './model';
import { setBeta } from './motor/beta';
import type { ClassId } from './party';
import { Rng } from './rng';

beforeEach(() => setBeta(true));
afterEach(() => setBeta(false));

const item = (icon: string, rarity: number): Item => ({
  id: 'x',
  ...GEAR.find((g) => g.icon === icon && g.rarity === rarity)!,
});
const heroe = (cls: ClassId, serie?: ArmaId, more: Partial<Hero> = {}) => {
  const h = generateHero(new Rng(`armas-${cls}`), `h-${cls}`, { rank: 1, tab: 2, cls });
  return { ...h, lvl: 8, traits: [], ...more, ...(serie ? { serie } : {}) };
};

describe('con qué pega cada uno', () => {
  it('de serie, una de su clase, siempre la misma; clérigos y magas llegan con las dos', () => {
    for (const cls of CLASSES) {
      const vistas = new Set<ArmaId>();
      for (let i = 0; i < 60; i++) {
        const a = serieDe({ id: `n-${i}`, cls });
        expect(ARMAS_DE[cls]).toContain(a);
        expect(serieDe({ id: `n-${i}`, cls })).toBe(a);
        vistas.add(a);
      }
      expect(vistas.size).toBe(cls === 'mago' || cls === 'clerigo' ? 2 : 1);
    }
  });

  it('la de otra clase no cuenta; sin arma, a puñetazos', () => {
    const espada = item('espada', 3);
    expect(armaDe({ cls: 'mago', serie: 'varita' }, espada)).toEqual({
      arma: 'varita',
      puesta: false,
    });
    expect(leVale('mago', espada)).toBe(false);
    expect(leVale('mago', item('coraza', 1))).toBe(true);
    expect(armaDe({ cls: 'picaro' }, espada)).toEqual({ arma: 'espada', puesta: true });
    expect(armaDe({ cls: 'picaro', sinArma: true }, espada).arma).toBe('espada');
    const m = heroe('mago', 'varita', { sinArma: true });
    expect(combatStats(m, {})).toMatchObject({ arma: 'punos', ranged: false, splash: 0 });
    expect(heroUnit({ ...m, worn: {} }).row).toBe(0);
  });

  it('la vara de avellano y el báculo de ceniza son báculos, también en lo guardado', () => {
    for (const it of GEAR.filter((g) => g.icon === 'varita')) {
      const viejo = { ...it, arma: undefined };
      expect(armaDe({ cls: 'mago' }, viejo).arma).toBe(it.arma ?? 'varita');
    }
    expect(GEAR.filter((g) => g.arma === 'baculo')).toHaveLength(2);
  });

  it('el arma decide el alcance y la línea; el clérigo con maza va y vuelve, más lento', () => {
    const u = (cls: ClassId, a: ArmaId) => heroUnit({ ...heroe(cls, a), worn: {} });
    expect(u('clerigo', 'baculo')).toMatchObject({ row: 1, ranged: true });
    expect(u('clerigo', 'baculo').vuelve).toBeUndefined();
    expect(u('clerigo', 'maza')).toMatchObject({
      row: 1,
      ranged: false,
      vuelve: true,
      lento: 1.35,
    });
    expect(u('guerrero', 'maza')).toMatchObject({ row: 0, ranged: false });
    expect(u('guerrero', 'maza').vuelve).toBeUndefined();
  });

  it('el ritmo y el golpe normal, del arma; a dos manos, el escudo no cuenta', () => {
    const f = (a: ArmaId, worn = {}) => combatStats(heroe('mago', a), worn);
    expect(f('varita').every).toBeLessThan(f('baculo').every);
    expect(f('varita').golpe).toBeLessThan(f('baculo').golpe);
    // Los especiales pegan igual: su golpe de base no cambia.
    expect(f('varita').atk).toBe(f('baculo').atk);
    const escudo = item('escudo', 2);
    expect(f('baculo', { cuerpo: escudo })).toEqual(f('baculo'));
    expect(f('varita', { cuerpo: escudo }).def).toBeGreaterThan(f('varita').def);
  });
});

describe('el triángulo', () => {
  it('pesadas > ligeras > mágicas > pesadas; sin tipo, nada', () => {
    expect(ventaja('pesada', 'ligera')).toBe(VENTAJA.favor);
    expect(ventaja('ligera', 'magica')).toBe(VENTAJA.favor);
    expect(ventaja('magica', 'pesada')).toBe(VENTAJA.favor);
    expect(ventaja('ligera', 'pesada')).toBe(VENTAJA.contra);
    expect(ventaja('pesada', 'pesada')).toBe(1);
    expect(ventaja(undefined, 'pesada')).toBe(1);
  });

  it('todos los enemigos tienen tipo; el gólem, pesado, y los esqueletos, mágicos', () => {
    for (const id of Object.keys(FOES)) expect(tipoDe(id)).toBeDefined();
    expect(tipoDe('golem')).toBe('pesada');
    expect(tipoDe('esqueletos')).toBe('magica');
    expect(tipoDe(undefined)).toBeUndefined();
  });

  it('en la pelea, va en los dos sentidos', () => {
    const golpes = (tipo: 'pesada' | 'magica') => {
      const h = { ...heroUnit({ ...heroe('guerrero', 'espada'), worn: {} }), tipo };
      const c = new Combat(
        setupCombat('tri', 'bestia', [h], packUnits('bestia', 30, 1, 0, { foe: 'trol' })),
      );
      const primero = (de: (id: string) => boolean) => {
        const e = c.events.find((x) => x.kind === 'hit' && de(x.from));
        return e?.kind === 'hit' ? e.amount : 0;
      };
      for (let i = 0; i < 60; i++) c.tick();
      return [primero((id) => id === h.id), primero((id) => id !== h.id)] as const;
    };
    const [mia, suya] = golpes('magica');
    const [mia0, suya0] = golpes('pesada');
    expect(mia / mia0).toBeCloseTo(VENTAJA.favor, 0);
    expect(mia).toBeGreaterThan(mia0);
    expect(suya).toBeLessThan(suya0);
  });
});

describe('«va con»', () => {
  it('cada carta va con un arma que su clase puede llevar', () => {
    for (const cls of CLASSES)
      for (const n of ARBOLES[cls]) {
        const id = n.k === 'especial' ? n.ataque : n.k === 'reaccion' ? n.respuesta : null;
        for (const c of (id && VA_CON[id]?.con) || [])
          if (c !== 'escudo') expect(ARMAS_DE[cls]).toContain(c);
      }
  });

  it('con su arma, recarga un 20 % antes; sin ella, como siempre', () => {
    const recarga = (serie: ArmaId, ataque: AtaqueId, respuesta?: RespuestaId) => {
      const h = heroe('mago', serie, { worn: {}, kit: { ataque, respuesta } });
      const u = heroUnit(h, { arbol: LIBRE });
      const c = new Combat(
        setupCombat('va', 'bestia', [u], packUnits('bestia', 30, 1, 0, { foe: 'trol' })),
      );
      const yo = c.unit(u.id)!;
      yo.charge = 0;
      while (!c.events.some((e) => e.kind === 'carga') && c.t < 20) c.tick();
      return yo.charge!;
    };
    expect(recarga('varita', 'escarcha') / recarga('baculo', 'escarcha')).toBeCloseTo(0.8, 1);
    const f = (a: ArmaId) =>
      combatStats(heroe('mago', a, { kit: { ataque: 'bola' } }), {}, { arbol: LIBRE }).conArma;
    expect(f('baculo')).toContain('bola');
    expect(f('varita')).not.toContain('bola');
  });

  it('todas las armas tienen sus cifras', () => {
    for (const a of Object.values(ARMAS)) expect(a.every * a.golpe).toBeGreaterThan(0);
  });
});
