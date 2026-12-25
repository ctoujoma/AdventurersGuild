import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { armaDe } from './armas';
import { malArmados, noPuede, sinArma, sueltaEscudo } from './equipar';
import { convertida } from './hilos';
import { newGame, reduce } from './game';
import { generateHero } from './generate';
import type { GameState, Item } from './model';
import { setBeta } from './motor/beta';
import type { ClassId } from './party';
import { Rng } from './rng';

const pieza = (id: string, icon: Item['icon'], x: Partial<Item> = {}): Item => ({
  id,
  name: id,
  desc: '',
  value: 10,
  kind: icon === 'escudo' ? 'armadura' : 'arma',
  icon,
  ...x,
});
const baculo = () => pieza('baculo', 'varita', { arma: 'baculo' });
const maza = () => pieza('maza', 'hacha', { arma: 'maza' });

/** Una partida con un héroe de esa clase y eso en el arcón. */
function casa(cls: ClassId, ...inventory: Item[]): { s: GameState; id: string } {
  const s = newGame('equipar');
  const h = generateHero(new Rng('equipar'), 'h1', { rank: 0, tab: 1, cls });
  h.status = 'ok';
  s.heroes = [h];
  s.inventory = inventory;
  return { s, id: h.id };
}
const equipa = (s: GameState, heroId: string, itemId: string) =>
  reduce(s, { type: 'equip', heroId, itemId });

describe('equipar con las armas nuevas (Beta)', () => {
  beforeEach(() => setBeta(true));
  afterEach(() => setBeta(false));

  it('cada clase, solo las suyas', () => {
    const { s, id } = casa('mago', pieza('espada', 'espada'), baculo());
    expect(equipa(s, id, 'espada')).toBe(s);
    expect(equipa(s, id, 'baculo').heroes[0]!.worn?.arma?.id).toBe('baculo');
  });

  it('un arma a dos manos devuelve el escudo, y con ella no hay otro', () => {
    const { s: s0, id } = casa('clerigo', maza(), pieza('escudo', 'escudo'), baculo());
    let s = equipa(equipa(s0, id, 'maza'), id, 'escudo');
    expect(s.heroes[0]!.worn?.cuerpo?.id).toBe('escudo');
    expect(sueltaEscudo(s.heroes[0]!, baculo())?.id).toBe('escudo');
    s = equipa(s, id, 'baculo');
    expect(s.heroes[0]!.worn?.cuerpo).toBeUndefined();
    expect(s.inventory.map((i) => i.id).sort()).toEqual(['escudo', 'maza']);
    expect(
      noPuede(
        s.heroes[0]!,
        s.inventory.find((i) => i.id === 'escudo')!,
      ),
    ).toBe('manos');
  });

  it('se le quita la suya (a puñetazos), y la vuelve a coger o le dan otra', () => {
    const { s, id } = casa('guerrero', maza());
    const sin = reduce(s, { type: 'unequip', heroId: id, slot: 'arma' });
    expect(sinArma(sin.heroes[0]!)).toBe(true);
    expect(sin.inventory).toHaveLength(1);
    expect(sinArma(reduce(sin, { type: 'suArma', heroId: id }).heroes[0]!)).toBe(false);
    // Con otra puesta y quitada, vuelve a la suya.
    const con = equipa(sin, id, 'maza');
    const otra = reduce(con, { type: 'unequip', heroId: id, slot: 'arma' }).heroes[0]!;
    expect(armaDe(otra, otra.worn?.arma).arma).toBe('espada');
  });

  it('las partidas de antes: lo que no toca, al arcón', () => {
    const { s } = casa('picaro');
    s.heroes[0]!.worn = { arma: pieza('hacha', 'hacha'), cuerpo: pieza('escudo', 'escudo') };
    expect(malArmados(s)[0]!.items.map((i) => i.id)).toEqual(['hacha']);
    const n = reduce(s, { type: 'ordenaArmas' });
    expect(n.heroes[0]!.worn).toEqual({ cuerpo: convertida(s.heroes[0]!.worn!.cuerpo!) });
    expect(n.inventory.map((i) => i.id)).toEqual(['hacha']);
    expect(reduce(n, { type: 'ordenaArmas' })).toBe(n);
  });
});

it('sin Beta, todo como siempre', () => {
  const { s, id } = casa('mago', pieza('espada', 'espada'));
  const n = equipa(s, id, 'espada');
  expect(n.heroes[0]!.worn?.arma?.id).toBe('espada');
  expect(malArmados(n)).toEqual([]);
  const sin = reduce(n, { type: 'unequip', heroId: id, slot: 'arma' });
  expect(reduce(sin, { type: 'unequip', heroId: id, slot: 'arma' })).toBe(sin);
});
