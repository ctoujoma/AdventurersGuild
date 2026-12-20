import { describe, expect, it } from 'vitest';
import { EXPEDITION_LEVEL, MAT_LOOSE, MAT_PRICE, MAT_SELL, STORE_CAP } from './balance';
import { newGame, reduce } from './game';
import type { GameState } from './model';
import { gainMats, hasMats, matCap, matOf, missing, spendMats, storeShare } from './materials';
import { tx } from '../textos';

const withStore = (s: GameState, level: number, w = 1): GameState => {
  s.building.rooms.push({
    id: 'alm',
    type: 'almacen',
    col: s.building.cols,
    floor: 0,
    w,
    h: 1,
    level,
    spent: 0,
  });
  return s;
};

describe('materiales', () => {
  it('sin almacén caben unos pocos de cada básico; lo que no cabe se vende y se avisa', () => {
    const s = newGame('rincon');
    const gold = s.gold;
    const r = gainMats(s, { hierro: MAT_LOOSE + 2, cuero: 1 });
    expect(matOf(s, 'hierro')).toBe(MAT_LOOSE);
    expect(matOf(s, 'cuero')).toBe(1);
    expect(r.sold).toEqual({ hierro: 2 });
    expect(s.gold).toBe(gold + 2 * MAT_SELL);
    // Durante la deuda aún no se puede construir: se dice cuándo.
    expect(tx(r.warn)).toMatch(/Cuando pagues la deuda podrás construir un almacén/);
  });

  it('ya libre, el aviso pide construir el almacén; con almacén, ampliarlo', () => {
    const s = { ...newGame('libre'), mode: 'libre' as const };
    expect(tx(gainMats(s, { tela: MAT_LOOSE + 1 }).warn)).toMatch(/Construye un almacén/);
    const t = withStore(structuredClone(s), 1);
    expect(matCap(t, 'tela')).toBe(MAT_LOOSE + STORE_CAP[1]);
    expect(tx(gainMats(t, { tela: 200 }).warn)).toMatch(/Amplía el almacén/);
  });

  it('el almacén guarda más por nivel y por hueco; los raros solo con nivel 2', () => {
    const s = withStore(newGame('almacen'), 1, 2);
    expect(matCap(s, 'hierro')).toBe(MAT_LOOSE + STORE_CAP[1] * 2);
    expect(matCap(s, 'cristal')).toBe(0);
    const t = withStore(newGame('almacen2'), 2);
    expect(matCap(t, 'cristal')).toBe(STORE_CAP[2]);
  });

  it('gastar y lo que falta', () => {
    const s = newGame('gastar');
    gainMats(s, { hierro: 3 });
    expect(hasMats(s, { hierro: 2 })).toBe(true);
    expect(missing(s, { hierro: 5, cuero: 1 })).toEqual({ hierro: 2, cuero: 1 });
    spendMats(s, { hierro: 2 });
    expect(matOf(s, 'hierro')).toBe(1);
  });
});

describe('el almacén por niveles', () => {
  it('el nivel 2 avisa de que lo raro llega con las expediciones; el 3 pide plata', async () => {
    const { storeNext } = await import('./materials');
    const { levelRank } = await import('./balance');
    const s = newGame('niveles');
    expect(storeNext(s, 1)).toMatch(/que llega con las expediciones/);
    s.stats = { ...s.stats!, maxLvl: EXPEDITION_LEVEL };
    expect(storeNext(s, 1)).not.toMatch(/expediciones/);
    expect(storeNext(s, 3)).toBeNull();
    expect(levelRank('almacen', 2)).toBe(0);
    expect(levelRank('almacen', 3)).toBe(2);
  });
});

describe('varios almacenes', () => {
  it('cada uno guarda su parte: entre todos suman el total y los topes', () => {
    const s = withStore(newGame('dos-almacenes'), 2, 2);
    s.building.rooms.push({
      ...s.building.rooms.at(-1)!,
      id: 'alm2',
      col: s.building.cols + 2,
      w: 1,
      level: 1,
    });
    s.mats = { ...s.mats, hierro: 25, cristal: 3 };
    const a = storeShare(s, 'alm', 'hierro')!;
    const b = storeShare(s, 'alm2', 'hierro')!;
    expect(a.n + b.n).toBe(25);
    expect(a.cap + b.cap).toBe(matCap(s, 'hierro'));
    expect(a.n).toBeGreaterThan(b.n);
    // Lo raro, solo en el de nivel 2: el otro no lo guarda.
    expect(storeShare(s, 'alm', 'cristal')!.n).toBe(3);
    expect(storeShare(s, 'alm2', 'cristal')).toBeNull();
  });

  it('se venden desde el almacén: los que haya como mucho, a su precio (los raros, más)', () => {
    const s = { ...withStore(newGame('vender'), 1), gold: 10, mats: { hierro: 7 } };
    const a = reduce(s, { type: 'sellMats', mat: 'hierro', n: 5 });
    expect(matOf(a, 'hierro')).toBe(2);
    expect(a.gold).toBe(10 + 5 * MAT_PRICE.hierro);
    const b = reduce(a, { type: 'sellMats', mat: 'hierro', n: 99 });
    expect(matOf(b, 'hierro')).toBe(0);
    expect(b.gold).toBe(10 + 7 * MAT_PRICE.hierro);
    const c = reduce({ ...b, mats: { cristal: 2 } }, { type: 'sellMats', mat: 'cristal', n: 2 });
    expect(c.gold - b.gold).toBe(2 * MAT_PRICE.cristal);
    expect(MAT_PRICE.cristal).toBeGreaterThan(MAT_PRICE.madera);
    expect(reduce(b, { type: 'sellMats', mat: 'hierro', n: 1 })).toBe(b);
  });
});
