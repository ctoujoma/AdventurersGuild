import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HILOS, HILO_IDS, LEYENDAS, LEYENDA_IDS, hilosDe, puntosArma } from '../data/hilos';
import { GEAR } from '../data/items';
import { RECIPES, recipeIds, recipeOf } from '../data/recipes';
import { tx } from '../textos';
import { ARMAS_DE, armaDeObjeto } from './armas';
import { PIEZA_IDS, PIEZAS, RELIQUIA_IDS, puntosPieza } from '../data/piezas';
import { canUndo, crafted, knownRecipes, learnRecipe, temperCost } from './crafting';
import { combatStats } from './ficha';
import { newGame, reduce } from './game';
import { slotOf } from './gear';
import { botin, convertida, deHilo, deLeyenda, dePieza, esNueva, faltanHilos } from './hilos';
import type { GameState, Item, Rarity } from './model';
import { setBeta } from './motor/beta';
import type { ClassId } from './party';
import { Rng } from './rng';

beforeEach(() => setBeta(true));
afterEach(() => setBeta(false));

const item = (g: object, id = 'x') => ({ ...g, id }) as Item;
const suma = (it: Pick<Item, 'bonus'>) => Object.values(it.bonus ?? {}).reduce((a, b) => a + b, 0);
const QUIEN = (cls: ClassId, arma?: Item) =>
  ({
    cls,
    id: 'h',
    lvl: 5,
    attrs: { F: 6, D: 6, M: 6 },
    traits: [],
    ...(arma ? { worn: { arma } } : {}),
  }) as never;

describe('los hilos', () => {
  it('son 21, tres por arma, con su primero sabido, y dos legendarias por arma', () => {
    expect(HILO_IDS).toHaveLength(21);
    const armas = [...new Set(HILO_IDS.map((id) => HILOS[id].arma))];
    expect(armas).toHaveLength(7);
    for (const a of armas) {
      expect(hilosDe(a)).toHaveLength(3);
      expect(hilosDe(a).filter((id) => !HILOS[id].mats)).toEqual([hilosDe(a)[0]]);
      expect(LEYENDA_IDS.filter((id) => LEYENDAS[id].arma === a)).toHaveLength(2);
    }
  });

  it('tienen sus textos', () => {
    for (const id of HILO_IDS) {
      const g = deHilo(id, 0);
      for (const x of [tx(g.name), tx(g.desc), RECIPES[id].one, RECIPES[id].many])
        expect(x).not.toContain('recetas.');
    }
    for (const id of LEYENDA_IDS) expect(tx(deLeyenda(id).desc)).not.toContain('objetos.');
  });

  it('cada calidad da un punto más, y la legendaria, otro', () => {
    for (const id of HILO_IDS)
      for (const r of [0, 1, 2, 3] as const) {
        const p = puntosArma(deHilo(id, r));
        expect(p.golpe + p.vida + p.critico + p.mente).toBe(r + 1);
        expect(suma(deHilo(id, r))).toBe(r + 1);
      }
    for (const id of LEYENDA_IDS) {
      expect(puntosArma(deLeyenda(id))).toEqual({ golpe: 3, critico: 2, vida: 0, mente: 0 });
      expect(suma(deLeyenda(id))).toBe(5);
    }
  });

  it('a toda clase que la lleva le suma lo mismo', () => {
    for (const cls of Object.keys(ARMAS_DE) as ClassId[])
      for (const arma of ARMAS_DE[cls]) {
        const de = (r: Rarity) =>
          combatStats(QUIEN(cls), { arma: item(deHilo(hilosDe(arma as 'espada')[0]!, r)) }).atk;
        expect(de(3) - de(0)).toBeCloseTo(3, 5);
      }
  });

  it('el carácter llega a la ficha y a la pelea', () => {
    const f = (id: 'hacha_guerra' | 'hacha_lenador' | 'hacha_verdugo') =>
      combatStats(QUIEN('guerrero'), { arma: item(deHilo(id, 2)) });
    expect(f('hacha_lenador').max).toBeGreaterThan(f('hacha_guerra').max);
    expect(f('hacha_verdugo').azar).toBeGreaterThan(0);
    expect(f('hacha_guerra').azar).toBe(0);
    const cura = (id: 'maza_guerra' | 'maza_sacristan') =>
      combatStats(QUIEN('clerigo'), { arma: item(deHilo(id, 2)) }).mind;
    expect(cura('maza_sacristan')).toBeGreaterThan(cura('maza_guerra'));
  });
});

describe('las armas de antes', () => {
  it('pasan todas a un hilo o a legendaria, de la misma arma, sin perder puntos ni mejoras', () => {
    const viejas = [
      ...GEAR,
      ...Object.values(RECIPES).flatMap((r) => (r.hilo ? [] : [r.common, r.good])),
    ].filter((g) => armaDeObjeto(g));
    expect(viejas.length).toBeGreaterThan(15);
    for (const g of viejas) {
      const it = item({ ...g, plus: 2 });
      const n = convertida(it);
      expect(esNueva(n)).toBe(true);
      expect(n).toMatchObject({ id: 'x', plus: 2, arma: armaDeObjeto(it) });
      expect(suma(n)).toBeGreaterThanOrEqual(suma(it));
      expect(n.rarity).toBeGreaterThanOrEqual(it.rarity!);
      expect(convertida(n)).toBe(n);
    }
  });

  it('las demás piezas pasan a su modelo, con su calidad y sus mejoras', () => {
    const viejas = [
      ...GEAR,
      ...Object.values(RECIPES).flatMap((r) => (r.hilo ? [] : [r.common, r.good])),
    ].filter((g) => !armaDeObjeto(g));
    expect(viejas.length).toBeGreaterThan(30);
    for (const g of viejas) {
      const n = convertida(item({ ...g, plus: 2 }));
      expect(n).toMatchObject({ id: 'x', plus: 2, icon: g.icon, kind: g.kind, rarity: g.rarity });
      expect(n.pieza).toBeTruthy();
      expect(convertida(n)).toBe(n);
      if (g.rarity === 4) expect(n.name).toEqual(g.name);
    }
    for (const [id, r] of Object.entries(RECIPES))
      if (r.pieza) for (const g of [r.common, r.good]) expect(convertida(g).pieza).toBe(id);
  });

  it('una partida de antes se convierte entera, y no pierde las recetas que sabía', () => {
    setBeta(false);
    const s: GameState = newGame('hilos');
    const espada = item(GEAR.find((g) => armaDeObjeto(g) === 'espada')!);
    s.inventory.push({ ...espada, id: 'a' });
    s.candidates[0]!.worn = { arma: { ...espada, id: 'b' } };
    s.quests[0]!.item = { ...espada, id: 'c' };
    s.recipes = ['botas'];
    setBeta(true);
    expect(faltanHilos(s)).toBe(true);
    const n = reduce(s, { type: 'ordenaArmas' });
    expect(faltanHilos(n)).toBe(false);
    expect(n.inventory.at(-1)).toMatchObject({ id: 'a', hilo: 'espada_soldado' });
    expect(n.candidates[0]!.worn!.arma).toMatchObject({ id: 'b', hilo: 'espada_soldado' });
    expect(n.quests[0]!.item).toMatchObject({ id: 'c', hilo: 'espada_soldado' });
    expect(knownRecipes(n)).toEqual(
      expect.arrayContaining(['espada_guardia', 'hacha_lenador', 'varita_cristal']),
    );
    expect(reduce(n, { type: 'ordenaArmas' })).toBe(n);
  });
});

describe('el resto del equipo', () => {
  it('cada calidad da un punto más; el cuerpo, siempre algo de defensa', () => {
    for (const id of PIEZA_IDS)
      for (const r of [0, 1, 2, 3] as const) {
        const g = dePieza(id, r);
        const p = puntosPieza(g);
        expect(Object.values(p).reduce((a, b) => a + b, 0)).toBe(r + 1);
        expect(p[PIEZAS[id].da]).toBeGreaterThan(0);
        expect(!!g.perk).toBe(r >= 2);
        for (const x of [tx(g.name), tx(g.desc)]) expect(x).not.toContain('recetas.');
        const slot = slotOf(g)!;
        const con = combatStats(QUIEN('guerrero'), { [slot]: item(g) });
        const sin = combatStats(QUIEN('guerrero'), {});
        expect(slot === 'cuerpo' ? con.def > sin.def : con.def === sin.def).toBe(true);
        expect(con).not.toEqual(sin);
      }
    for (const id of RELIQUIA_IDS) {
      expect(tx(dePieza(id).desc)).not.toContain('objetos.');
      const p = puntosPieza(dePieza(id));
      expect(Object.values(p).reduce((a, b) => a + b, 0)).toBe(8);
    }
  });

  it('las mejoras del cuerpo, a turnos; las del complemento, a lo suyo', () => {
    expect(puntosPieza({ ...dePieza('cota', 3), plus: 3 })).toEqual({ defensa: 4, vida: 3 });
    expect(puntosPieza({ ...dePieza('coraza', 3), plus: 3 })).toEqual({ defensa: 7 });
    expect(puntosPieza({ ...dePieza('botas', 0), plus: 1 })).toEqual({ esquiva: 2 });
  });

  it('se fabrica por modelos y desmontarla enseña el suyo; sin Beta, como siempre', () => {
    expect(crafted(RECIPES.cota, 'bueno')).toEqual(dePieza('cota', 1));
    expect(recipeOf(dePieza('cota', 1))).toBe('cota');
    expect(recipeOf(dePieza('capa_elfica'))).toBeUndefined();
    setBeta(false);
    expect(crafted(RECIPES.cota, 'comun')).toEqual(RECIPES.cota.common);
  });
});

describe('las recetas de los hilos', () => {
  it('una partida nueva sabe el primero de cada arma y aprende los demás', () => {
    const s = newGame('nueva');
    const armas = knownRecipes(s).filter((id) => RECIPES[id].hilo);
    expect(armas).toHaveLength(7);
    const id = learnRecipe(s, new Rng('r'))!;
    expect(recipeIds()).toContain(id);
    expect(knownRecipes(s)).toContain(id);
  });

  it('sin Beta, las de siempre', () => {
    setBeta(false);
    expect(recipeIds().some((id) => RECIPES[id].hilo)).toBe(false);
    expect(recipeIds()).toHaveLength(18);
  });

  it('salen comunes, buenas o raras, y desmontarla enseña la suya', () => {
    expect((['comun', 'bueno', 'raro'] as const).map((q) => crafted(RECIPES.arco_caza, q))).toEqual(
      [0, 1, 2].map((r) => deHilo('arco_caza', r as Rarity)),
    );
    expect(recipeOf(deHilo('arco_caza', 1))).toBe('arco_caza');
    expect(recipeOf(deLeyenda('amen'))).toBeUndefined();
    expect(canUndo).toBeTypeOf('function');
  });

  it('el arco se mejora en la forja con madera; las mágicas, en la alquimia', () => {
    expect(temperCost(item(deHilo('arco_largo', 0)))).toMatchObject({
      room: 'forja',
      mats: { madera: 1 },
    });
    expect(temperCost(item(deHilo('baculo_fresno', 0)))).toMatchObject({ room: 'alquimia' });
  });
});

describe('el botín', () => {
  it('una de cada tres piezas es un arma, y la mitad son de los tuyos', () => {
    const rng = new Rng('botin');
    const xs = Array.from({ length: 6000 }, (_, i) => botin(rng, i % 5, ['explorador']));
    const armas = xs.filter((g) => armaDeObjeto(g));
    expect(armas.length / xs.length).toBeCloseTo(1 / 3, 1);
    expect(xs.every(esNueva)).toBe(true);
    // Suyas la mitad, y una de cada siete de las otras.
    const arcos = armas.filter((g) => g.arma === 'arco').length / armas.length;
    expect(arcos).toBeGreaterThan(0.52);
    expect(arcos).toBeLessThan(0.62);
    xs.forEach((g, i) => expect(g.rarity).toBe(i % 5));
  });

  it('sin Beta, la misma tirada de siempre', () => {
    setBeta(false);
    for (const r of [0, 1, 2, 3, 4])
      expect(botin(new Rng(`z${r}`), r, ['mago'])).toEqual(
        new Rng(`z${r}`).pick(GEAR.filter((g) => g.rarity === r)),
      );
  });
});
