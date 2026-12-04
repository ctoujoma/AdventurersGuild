import { describe, expect, it } from 'vitest';
import type { Expedition, Item } from '../core/model';
import { EXP_RICH, EXP_SACK, expSacks } from './expedition';

const exp = (bag: Expedition['bag']) => ({ bag }) as Expedition;

describe('los sacos al volver de una expedición', () => {
  it('poco botín: ningún saco', () => {
    expect(expSacks(exp({ gold: EXP_SACK - 1, mats: {} })).sacks).toBe(0);
  });

  it('uno por cada tanto de oro, objetos y materiales', () => {
    const item = { value: 100, rarity: 1 } as Item;
    // 500 de oro + 100 del objeto + 20 materiales a 5 = 700: dos sacos.
    const r = expSacks(exp({ gold: 500, mats: { hierro: 12, cuero: 8 }, items: [item] }));
    expect(r.sacks).toBe(2);
    expect(r.rich).toBe(false);
  });

  it('con mucho oro o algo épico, asoma el oro', () => {
    expect(expSacks(exp({ gold: EXP_RICH, mats: {} })).rich).toBe(true);
    const epic = { value: 85, rarity: 3 } as Item;
    expect(expSacks(exp({ gold: 0, mats: {}, items: [epic] })).rich).toBe(true);
  });
});
