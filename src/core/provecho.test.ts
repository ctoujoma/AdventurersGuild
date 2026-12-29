import { afterEach, beforeEach, expect, it } from 'vitest';
import { elMejor, provecho } from './provecho';
import { generateHero } from './generate';
import type { Item } from './model';
import { setBeta } from './motor/beta';
import type { ClassId } from './party';
import { Rng } from './rng';

const heroe = (cls: ClassId) => ({
  ...generateHero(new Rng('provecho'), 'h', { rank: 0, tab: 1, cls }),
  traits: [],
  worn: {},
});
const pieza = (icon: Item['icon'], x: Partial<Item>): Item => ({
  id: 'x',
  name: 'x',
  desc: '',
  value: 1,
  kind: 'arma',
  icon,
  ...x,
});

beforeEach(() => setBeta(true));
afterEach(() => setBeta(false));

it('un arma mejor gana, y dice qué habilidad de las suyas va con ella', () => {
  const h = { ...heroe('clerigo'), serie: 'maza' as const };
  const p = provecho(h, pieza('varita', { arma: 'baculo', bonus: { Combate: 4 } }));
  expect(p.gana).toBeGreaterThan(0.05);
  expect(p.va).toContain('curar');
});

it('un escudo no luce si el arma a dos manos lo suelta: se cuenta sin él', () => {
  const escudo = pieza('escudo', { kind: 'armadura', bonus: { Combate: 6 } });
  const baculo = pieza('varita', { arma: 'baculo' });
  const h = { ...heroe('clerigo'), serie: 'maza' as const };
  const sin = provecho(h, baculo).gana;
  expect(provecho({ ...h, worn: { cuerpo: escudo } }, baculo).gana).toBeLessThan(sin);
});

it('la Mente también cuenta, y al clérigo más que a nadie', () => {
  const amuleto = pieza('amuleto', { kind: 'amuleto', bonus: { Arcano: 3 } });
  const g = (c: ClassId) => provecho(heroe(c), amuleto).gana;
  expect(g('mago')).toBeGreaterThan(0.01);
  expect(g('clerigo')).toBeGreaterThan(g('guerrero'));
});

it('resalta solo al que más gana, si mejora algo', () => {
  const de = (...xs: number[]) => elMejor(xs.map((gana) => ({ gana, va: [] })));
  expect(de(0.02, 0.3, 0.1)).toBe(1);
  expect(de(0.004, -0.1)).toBe(-1);
});
