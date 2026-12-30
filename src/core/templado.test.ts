import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HILO_IDS, LEYENDA_IDS, puntosArma } from '../data/hilos';
import { PIEZA_IDS, RELIQUIA_IDS, type PiezaId } from '../data/piezas';
import { MAT_PRICE } from './balance';
import {
  canSubir,
  canTemper,
  canUndo,
  collectCraft,
  readyCrafts,
  temperCost,
  undoable,
} from './crafting';
import { newGame, reduce } from './game';
import { priceOf } from './gear';
import { deHilo, deLeyenda, dePieza } from './hilos';
import { noCaben, type Material, type Mats } from './materials';
import type { GameState, Item, Rarity } from './model';
import { setBeta } from './motor/beta';
import { devuelveDe, repetidasDe, subidaDe, topeDe } from './templado';

beforeEach(() => setBeta(true));
afterEach(() => setBeta(false));

const arma = (r: Rarity, plus = 0, id = 'a', hilo: (typeof HILO_IDS)[number] = 'espada_guardia') =>
  ({ ...deHilo(hilo, r), id, ...(plus ? { plus } : {}) }) as Item;
const pieza = (p: PiezaId, r: Rarity, plus = 0, id = 'a') =>
  ({ ...dePieza(p, r), id, ...(plus ? { plus } : {}) }) as Item;
const amen = (plus = 0, id = 'l') =>
  ({ ...deLeyenda('amen'), id, ...(plus ? { plus } : {}) }) as Item;
const oro = (m: Mats) =>
  Object.entries(m).reduce((a, [k, n]) => a + n * MAT_PRICE[k as Material], 0);

/** Una forja en uso con esas armas en el arcón y de todo para pagar. */
function forja(...inventory: Item[]): { s: GameState; id: string } {
  const s = newGame('templado');
  const r = s.building.rooms.find((x) => x.type === 'forja')!;
  r.level = 3;
  delete r.works;
  s.inventory = inventory;
  s.gold = 1000;
  s.mats = { hierro: 10, madera: 10, cristal: 10, cuero: 0 };
  return { s, id: r.id };
}
/** Acaba y recoge lo que haya en marcha. */
function acaba(s: GameState): GameState {
  const x = structuredClone(s);
  for (const c of x.crafts ?? []) c.ready = true;
  for (const c of readyCrafts(x)) collectCraft(x, c.id);
  return x;
}

describe('el templado de las armas', () => {
  it('el tope lo pone la calidad; las que ya lo pasan se quedan como están', () => {
    expect(([0, 1, 2, 3, 4] as const).map((rarity) => topeDe({ rarity }))).toEqual([1, 2, 3, 4, 4]);
    expect(temperCost(arma(0))).toMatchObject({ to: 1 });
    expect(temperCost(arma(0, 1))).toBeNull();
    expect(temperCost(arma(2, 2))).toMatchObject({ to: 3 });
    const { s, id } = forja(arma(0, 4));
    expect(canTemper(s, id, 'a')).toMatch(/mejorado/);
    expect(s.inventory[0]!.plus).toBe(4);
  });

  it('sin Beta, hasta +4 como siempre', () => {
    setBeta(false);
    expect(temperCost(arma(0, 1))).toMatchObject({ to: 2 });
    expect(subidaDe(arma(0, 1))).toBeNull();
    expect(priceOf(arma(0))).toBe(10);
  });

  it('las mejoras van a turnos: golpe, lo suyo, golpe, lo suyo (el crítico, a mitades)', () => {
    const p = [0, 1, 2, 3, 4].map((n) => puntosArma(arma(3, n)));
    expect(p.map((x) => x.golpe)).toEqual([2, 3, 3, 4, 4]);
    expect(p.map((x) => x.vida)).toEqual([2, 2, 3, 3, 4]);
    expect(puntosArma(arma(3, 4, 'a', 'arco_caza'))).toMatchObject({ golpe: 4, critico: 3 });
    expect(puntosArma(arma(3, 4, 'a', 'espada_soldado'))).toMatchObject({ golpe: 8, vida: 0 });
    expect(puntosArma(amen(5))).toMatchObject({ golpe: 6, critico: 3 });
  });

  it('en su tope sube con otra igual, sin perder las mejoras', () => {
    const { s, id } = forja(arma(0, 1), arma(0, 1, 'otra'), arma(0, 0, 'peor'));
    expect(subidaDe(arma(0))).toBeNull();
    expect(repetidasDe(s.inventory[0]!, s.inventory).map((x) => x.id)).toEqual(['peor', 'otra']);
    let t = reduce(s, { type: 'subir', room: id, itemId: 'a', con: 'peor' });
    expect(t.inventory.map((x) => x.id)).toEqual(['otra']);
    expect(t.gold).toBe(985);
    expect(t.mats).toMatchObject({ hierro: 8, cristal: 10 });
    t = acaba(t);
    expect(t.inventory.find((x) => x.id === 'a')).toEqual(arma(1, 1));
    // Sin más Beta que las iguales: un arma de otro modelo no vale.
    const { s: z, id: f } = forja(arma(0, 1), arma(0, 0, 'x', 'espada_ropera'));
    expect(canSubir(z, f, 'a', 'x')).toMatch(/otra igual/);
  });

  it('o sin repetida, con cristal; cancelar lo devuelve todo', () => {
    const { s, id } = forja(arma(2, 3), arma(0, 0, 'otra'));
    const t = reduce(s, { type: 'subir', room: id, itemId: 'a' });
    expect(t.gold).toBe(910);
    expect(t.mats).toMatchObject({ hierro: 2, cristal: 6 });
    expect(acaba(t).inventory.find((x) => x.id === 'a')).toEqual(arma(3, 3));
    const u = reduce(s, { type: 'subir', room: id, itemId: 'a', con: 'otra' });
    const v = reduce(u, { type: 'cancelCraft', id: u.crafts![0]!.id });
    expect(v.inventory.map((x) => x.id).sort()).toEqual(['a', 'otra']);
    expect(v).toMatchObject({ gold: 1000, mats: s.mats });
    // La épica es lo más alto.
    expect(subidaDe(arma(3, 4))).toBeNull();
  });

  it('una legendaria llega a +5 fundiéndole otra igual, y solo así', () => {
    const { s, id } = forja(amen(4), amen(0, 'l2'));
    expect(canSubir(s, id, 'l')).not.toBeNull();
    const t = acaba(reduce(s, { type: 'subir', room: id, itemId: 'l', con: 'l2' }));
    expect(t.inventory).toEqual([amen(5)]);
    expect(subidaDe(amen(5))).toBeNull();
    expect(temperCost(amen(5))).toBeNull();
  });

  it('todas se desmontan, sepan o no su receta, y devuelven su material', () => {
    const { s, id } = forja(arma(3, 4), amen());
    s.mats = {};
    // Sin almacén para lo raro no cabe el cristal: aquí, con uno.
    s.building.rooms.push({ ...s.building.rooms[0]!, id: 'alm', type: 'almacen', level: 3 });
    s.recipes = ['espada_guardia'];
    expect(undoable(s, id)).toHaveLength(2);
    expect(canUndo(s, id, 'l')).toBeNull();
    const t = acaba(reduce(s, { type: 'undoItem', room: id, itemId: 'a' }));
    expect(t.inventory.map((x) => x.id)).toEqual(['l']);
    expect(t.mats).toMatchObject({ hierro: 7, cristal: 2 });
    const u = acaba(reduce(s, { type: 'undoItem', room: id, itemId: 'l' }));
    expect(u.mats).toMatchObject({ hierro: 5, cristal: 5 });
    expect(noCaben(s, { cristal: 5 })).toEqual({});
    s.building.rooms.pop();
    expect(noCaben(s, { hierro: 1, cristal: 5 })).toEqual({ cristal: 5 });
  });

  it('el resto del equipo, igual: su tope, subir con otra igual y desmontar', () => {
    const { s, id } = forja(
      pieza('cota', 0, 1),
      pieza('cota', 0, 0, 'otra'),
      pieza('coraza', 0, 0, 'no'),
    );
    expect(canTemper(s, id, 'a')).toMatch(/mejorado/);
    expect(canSubir(s, id, 'a', 'no')).toMatch(/otra igual/);
    const t = acaba(reduce(s, { type: 'subir', room: id, itemId: 'a', con: 'otra' }));
    expect(t.inventory.find((x) => x.id === 'a')).toEqual(pieza('cota', 1, 1));
    expect(undoable(s, id)).toHaveLength(3);
    expect(devuelveDe(pieza('capa', 1))).toEqual({ tela: 2 });
    expect(devuelveDe(pieza('amuleto', 3, 4))).toEqual({ hierbas: 3, cristal: 2 });
    expect(devuelveDe(pieza('amuleto', 1))).toEqual({ cuero: 2 });
    const leg = { ...dePieza('capa_elfica'), id: 'l', plus: 4 } as Item;
    expect(subidaDe(leg)).toMatchObject({ queda: { plus: 5 }, sin: null });
    expect(repetidasDe(leg, [{ ...leg, id: 'l2', plus: 0 }]).map((x) => x.id)).toEqual(['l2']);
  });

  it('nunca se gasta una mejor que la que sube', () => {
    const { s, id } = forja(arma(0, 1), arma(3, 4, 'epica'), arma(0, 4, 'vieja'));
    expect(repetidasDe(s.inventory[0]!, s.inventory)).toEqual([]);
    expect(canSubir(s, id, 'a', 'epica')).toMatch(/igual/);
    expect(repetidasDe(amen(4), [amen(5, 'l2'), amen(4, 'l3')]).map((x) => x.id)).toEqual(['l3']);
  });

  it('apagar la Beta a medias no pierde ni estropea nada', () => {
    const { s, id } = forja(arma(0, 1), arma(0, 0, 'otra'), amen());
    s.mats!.hierro = 5;
    const sube = reduce(s, { type: 'subir', room: id, itemId: 'a', con: 'otra' });
    const rompe = reduce(s, { type: 'undoItem', room: id, itemId: 'l' });
    setBeta(false);
    expect(acaba(sube).inventory.find((x) => x.id === 'a')).toMatchObject({ rarity: 1, plus: 1 });
    // Con varias tiradas: en unas, al desmontar, habría salido una receta que no existe.
    for (let i = 0; i < 20; i++) {
      const u = acaba({ ...rompe, rng: rompe.rng + i * 7919 });
      expect(u.recipes ?? []).toEqual(s.recipes ?? []);
      expect(u.mats!.hierro).toBe(10);
    }
  });

  it('vender da más que desmontar, y subir de calidad para vender no renta', () => {
    const todas = [
      ...HILO_IDS.flatMap((h) =>
        ([0, 1, 2, 3] as const).flatMap((r) => [0, 1, 2, 3, 4].map((p) => arma(r, p, 'a', h))),
      ),
      ...PIEZA_IDS.flatMap((p) =>
        ([0, 1, 2, 3] as const).flatMap((r) => [0, 1, 2, 3, 4].map((n) => pieza(p, r, n))),
      ),
      ...[...LEYENDA_IDS.map(deLeyenda), ...RELIQUIA_IDS.map((x) => dePieza(x))].flatMap((g) =>
        [0, 1, 2, 3, 4, 5].map((plus) => ({ ...g, id: 'l', plus }) as Item),
      ),
    ];
    for (const it of todas) {
      const quien = `${it.hilo ?? it.leyenda ?? it.pieza} ${it.rarity} +${it.plus ?? 0}`;
      expect(oro(devuelveDe(it)), quien).toBeLessThan(priceOf(it));
      const sube = subidaDe(it);
      if (!sube) continue;
      const gana = priceOf(sube.queda) - priceOf(it);
      const otra = priceOf({ ...it, rarity: it.rarity === 4 ? 4 : 0, plus: 0 });
      expect(gana, quien).toBeLessThan(sube.con.gold + oro(sube.con.mats) + otra);
      if (sube.sin) expect(gana, quien).toBeLessThan(sube.sin.gold + oro(sube.sin.mats));
    }
  });

  describe('lo que lleva puesto un héroe', () => {
    /** Un guerrero en casa con esa arma (y lo demás) puesta. */
    const con = (worn: Partial<Record<'arma' | 'cuerpo', Item>>, ...arcon: Item[]) => {
      const { s, id } = forja(...arcon);
      const h = { ...structuredClone(s.candidates[0]!), id: 'h', cls: 'guerrero' as const, worn };
      s.heroes = [h as GameState['heroes'][number]];
      return { s, id };
    };
    const suyo = { type: 'temper', itemId: 'a', heroId: 'h' } as const;

    it('se le quita mientras se mejora y le vuelve al recogerlo', () => {
      const { s, id } = con({ arma: arma(2) });
      // Sin decir de quién es, solo se mira en el arcón.
      expect(canTemper(s, id, 'a')).not.toBeNull();
      const n = reduce(s, { ...suyo, room: id });
      expect(n.heroes[0]!.worn).toBeUndefined();
      expect(n.crafts![0]!.de).toEqual({ hero: 'h' });
      const fin = acaba(n);
      expect(fin.heroes[0]!.worn!.arma).toMatchObject({ id: 'a', plus: 1 });
      expect(fin.inventory).toEqual([]);
    });

    it('también al subir de calidad y al cancelar', () => {
      const { s, id } = con({ arma: arma(0, 1) }, arma(0, 0, 'b'));
      const n = reduce(s, { type: 'subir', room: id, itemId: 'a', con: 'b', heroId: 'h' });
      expect(n.inventory).toEqual([]);
      expect(acaba(n).heroes[0]!.worn!.arma).toMatchObject({ id: 'a', rarity: 1 });
      const no = reduce(n, { type: 'cancelCraft', id: n.crafts![0]!.id });
      expect(no.heroes[0]!.worn!.arma).toMatchObject({ id: 'a', rarity: 0, plus: 1 });
      expect(no.inventory.map((x) => x.id)).toEqual(['b']);
    });

    it('fuera de casa, ni se le quita ni se le devuelve: al arcón', () => {
      const { s, id } = con({ arma: arma(2) });
      const fuera = structuredClone(s);
      fuera.heroes[0]!.status = 'mision';
      expect(canTemper(fuera, id, 'a', 'h')).not.toBeNull();
      const n = reduce(s, { ...suyo, room: id });
      n.heroes[0]!.status = 'mision';
      const fin = acaba(n);
      expect(fin.heroes[0]!.worn).toBeUndefined();
      expect(fin.inventory).toMatchObject([{ id: 'a', plus: 1 }]);
    });

    it('si mientras lleva otra: la peor se cambia y la mejor se queda', () => {
      const { s, id } = con({ arma: arma(2) });
      const n = reduce(s, { ...suyo, room: id });
      const peor = structuredClone(n);
      peor.heroes[0]!.worn = { arma: arma(0, 0, 'p') };
      const uno = acaba(peor);
      expect(uno.heroes[0]!.worn!.arma!.id).toBe('a');
      expect(uno.inventory.map((x) => x.id)).toEqual(['p']);
      const mejor = structuredClone(n);
      mejor.heroes[0]!.worn = { arma: arma(3, 4, 'm') };
      const dos = acaba(mejor);
      expect(dos.heroes[0]!.worn!.arma!.id).toBe('m');
      expect(dos.inventory.map((x) => x.id)).toEqual(['a']);
    });

    it('si el héroe ya no está, al arcón', () => {
      const { s, id } = con({ arma: arma(2) });
      const n = reduce(s, { ...suyo, room: id });
      n.heroes = [];
      expect(acaba(n).inventory.map((x) => x.id)).toEqual(['a']);
    });
  });
});
