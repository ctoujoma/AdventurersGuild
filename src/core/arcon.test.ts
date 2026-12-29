import { describe, expect, it } from 'vitest';
import { ARCON_BASE } from './balance';
import { arconCap, arconExtra, arconUse, stepArcon } from './arcon';
import { newGame, reduce } from './game';
import type { DawnEvent, GameState, Item } from './model';

const treasure = (id: string, value: number): Item => ({
  id,
  name: 'Anillo',
  desc: 'Un anillo.',
  value,
  kind: 'tesoro',
});
const armory = (s: GameState) => s.building.rooms.find((r) => r.type === 'armeria')!;

describe('el arcón', () => {
  it('sin armería cabe lo de base; cada hueco y cada nivel suman', () => {
    const s = newGame('arcon');
    const a = armory(s);
    a.level = 0;
    expect(arconCap(s.building, 'tesoro')).toBe(ARCON_BASE.tesoro);
    a.level = 1;
    const one = arconCap(s.building, 'tesoro');
    expect(one).toBeGreaterThan(ARCON_BASE.tesoro);
    a.w = 2;
    const two = arconCap(s.building, 'tesoro');
    expect(two - ARCON_BASE.tesoro).toBe(2 * (one - ARCON_BASE.tesoro));
    a.level = 2;
    expect(arconCap(s.building, 'tesoro')).toBeGreaterThan(two);
  });

  it('mover o ampliar la armería no le quita sitio; levantarla de nuevo, sí', () => {
    const s = newGame('obras');
    const a = armory(s);
    a.level = 1;
    const cap = arconCap(s.building, 'equipo');
    a.works = { kind: 'move', nights: 2 };
    expect(arconCap(s.building, 'equipo')).toBe(cap);
    a.works = { kind: 'extend', nights: 2, from: { col: a.col, w: a.w, h: a.h } };
    a.w += 1;
    expect(arconCap(s.building, 'equipo')).toBe(cap);
    a.works = { kind: 'build', nights: 2 };
    expect(arconCap(s.building, 'equipo')).toBe(ARCON_BASE.equipo);
  });

  it('al anochecer se vende lo que sobra, lo que menos vale, y se avisa', () => {
    const s = newGame('sobra');
    armory(s).level = 0;
    s.inventory = Array.from({ length: ARCON_BASE.tesoro + 2 }, (_, i) =>
      treasure(`t${i}`, 100 + i),
    );
    s.gold = 0;
    expect(arconExtra(s).map((it) => it.id)).toEqual(['t0', 't1']);
    const events: DawnEvent[] = [];
    stepArcon(s, events);
    expect(arconUse(s, 'tesoro')).toBe(ARCON_BASE.tesoro);
    expect(s.inventory.some((it) => it.id === 't0' || it.id === 't1')).toBe(false);
    expect(s.gold).toBe(201);
    expect(events).toHaveLength(1);
    expect(events[0]!.k).toBe('warn');
  });

  it('lo que lleva candado se vende lo último', () => {
    const s = newGame('candado');
    armory(s).level = 0;
    s.inventory = Array.from({ length: ARCON_BASE.tesoro + 2 }, (_, i) =>
      treasure(`t${i}`, 100 + i),
    );
    s.inventory[0]!.candado = true;
    expect(arconExtra(s).map((it) => it.id)).toEqual(['t1', 't2']);
    // Si todo lo lleva, se vende igual lo que sobra: el candado no da más sitio.
    for (const it of s.inventory) it.candado = true;
    expect(arconExtra(s).map((it) => it.id)).toEqual(['t0', 't1']);
  });

  it('una armería de 6 huecos guarda el doble que una de 3 (sin contar la base)', () => {
    const s = newGame('larga');
    const a = armory(s);
    Object.assign(a, { level: 3, w: 3 });
    expect(arconCap(s.building, 'equipo')).toBe(70);
    a.w = 6;
    expect(arconCap(s.building, 'equipo')).toBe(130);
    expect(arconCap(s.building, 'tesoro')).toBe(92);
  });

  it('se venden varias de una vez, menos las que llevan candado', () => {
    let s = newGame('lote');
    s.gold = 0;
    s.inventory = [treasure('a', 10), treasure('b', 20), treasure('c', 30)];
    s = reduce(s, { type: 'lockItem', itemId: 'b', on: true });
    s = reduce(s, { type: 'sellMany', itemIds: ['a', 'b', 'c', 'zz'] });
    expect(s.inventory.map((i) => i.id)).toEqual(['b']);
    expect(s.gold).toBe(40);
    expect(reduce(s, { type: 'sell', itemId: 'b' })).toBe(s);
    s = reduce(s, { type: 'lockItem', itemId: 'b', on: false });
    expect(reduce(s, { type: 'sell', itemId: 'b' }).gold).toBe(60);
  });

  it('si cabe todo, no pasa nada', () => {
    const s = newGame('cabe');
    s.inventory = [treasure('a', 10)];
    const events: DawnEvent[] = [];
    stepArcon(s, events);
    expect(s.inventory).toHaveLength(1);
    expect(events).toEqual([]);
  });
});
