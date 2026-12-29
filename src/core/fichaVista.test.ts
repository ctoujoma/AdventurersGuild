import { describe, expect, it } from 'vitest';
import { ARBOLES } from './arboles';
import { combatStats } from './ficha';
import {
  CIFRAS,
  comparar,
  consejoFicha,
  desglose,
  fichaVisible,
  num,
  piezaDa,
  poderDe,
  repetidos,
  atributoSirve,
  subeEnPelea,
  valorPapel,
} from './fichaVista';
import { generateHero } from './generate';
import { slotOf, type Gear } from './gear';
import { Rng } from './rng';
import { GEAR } from '../data/items';
import { tx } from '../textos';
import type { Hero, Item } from './model';
import type { ClassId } from './party';

const item = (name: string, plus = 0): Item => {
  const g = GEAR.find((x) => tx(x.name) === name);
  if (!g) throw new Error(`no está: ${name}`);
  return { ...g, id: `x-${name}-${plus}`, ...(plus ? { plus } : {}) } as Item;
};

/** Los héroes de las maquetas (nivel 5, con su equipo). */
const heroe = (
  id: string,
  cls: ClassId,
  attrs: Hero['attrs'],
  traits: Hero['traits'],
  worn: Gear,
): Hero => ({
  ...generateHero(new Rng(`fv-${id}`), id, { rank: 1, tab: 1, cls }),
  id,
  name: id,
  lvl: 5,
  attrs,
  traits,
  morale: 70,
  worn,
});
const telmo = () =>
  heroe('telmo', 'guerrero', { F: 10, D: 4, M: 2 }, [{ id: 'valiente' }], {
    arma: item('Espada de soldado'),
    cuerpo: item('Cota de anillas'),
    complemento: item('Botas remendadas'),
  });
const quiteria = () =>
  heroe('quiteria', 'mago', { F: 2, D: 4, M: 10 }, [{ id: 'supersticioso' }], {
    arma: item('Vara de avellano'),
    complemento: item('Talismán de ajo'),
  });
const casilda = () =>
  heroe('casilda', 'clerigo', { F: 6, D: 3, M: 9 }, [{ id: 'leal' }], {
    arma: item('Espada oxidada'),
    cuerpo: item('Coraza abollada'),
    complemento: item('Colgante de cuarzo'),
  });
const bruno = () =>
  heroe('bruno', 'picaro', { F: 4, D: 10, M: 3 }, [{ id: 'afortunado' }], {
    arma: item('Espada oxidada'),
    complemento: item('Ganzúas de latón'),
  });

const sum = (xs: { v: number }[]) => xs.reduce((a, p) => a + p.v, 0);

describe('la ficha que ve el jugador (T2.3)', () => {
  it('«de dónde sale»: las partes suman cada cifra, con cualquier héroe y equipo', () => {
    const rng = new Rng('desglose');
    const clases: ClassId[] = ['guerrero', 'picaro', 'mago', 'clerigo', 'explorador'];
    const equipables = GEAR.filter((g) => slotOf(g));
    for (let i = 0; i < 200; i++) {
      const cls = rng.pick(clases);
      const h = generateHero(rng, `h${i}`, { rank: 1 + (i % 4), tab: 1, cls });
      h.lvl = 1 + (i % 10);
      h.morale = rng.pick([20, 50, 90]);
      const worn: Gear = {};
      for (const g of equipables)
        if (rng.chance(0.08)) worn[slotOf(g)!] = { ...g, id: `g${i}` } as Item;
      const fac = { arm: i % 4 };
      const f = fichaVisible(h, worn, { fac });
      const d = desglose(h, worn, { fac });
      for (const c of CIFRAS) expect(sum(d[c])).toBeCloseTo(num(f, c), 6);
    }
  });

  it('también con su rama, sus rasgos y el manejo de su arma', () => {
    const h: Hero = {
      ...telmo(),
      lvl: 15,
      kit: { rama: 'rompedor' },
      traits: [{ id: 'corpulento' }, { id: 'zurdo' }, { id: 'bebedor' }],
    };
    const arbol = {
      investigado: { guerrero: ARBOLES.guerrero.map((n) => n.id) },
      pergaminos: [],
      alcanzado: { guerrero: 15 },
    };
    const f = fichaVisible(h, h.worn, { arbol });
    const d = desglose(h, h.worn, { arbol });
    for (const c of CIFRAS) expect(sum(d[c]), c).toBeCloseTo(num(f, c), 6);
    // Cada parte con su nombre: el manejo no se cuela en la armería.
    expect(f.efecto).toBeDefined();
    expect(d.atk.some((p) => p.fuente.k === 'maestria' && p.v > 0)).toBe(true);
    expect(d.atk.some((p) => p.fuente.k === 'armeria')).toBe(false);
    expect(d.max.find((p) => p.fuente.k === 'rasgo')).toMatchObject({
      fuente: { id: 'corpulento' },
      v: 10,
    });
    // El Poder cuenta el efecto de la maestría y los críticos.
    const sin = { ...arbol, investigado: {} };
    expect(poderDe(h, { arbol })).toBeGreaterThan(poderDe(h, { arbol: sin }) * 1.1);
  });

  it('«de dónde sale» de un golpe: la clase, los atributos, el nivel y el arma', () => {
    const c = { ...casilda(), serie: 'baculo' as const };
    const d = desglose(c, { ...c.worn, arma: item('Vara de avellano') });
    const de = (k: string) => d.atk.find((p) => p.fuente.k === k);
    // La cifra es la del golpe normal: con lo que multiplican el arma y la clase.
    const k = fichaVisible(c, { ...c.worn, arma: item('Vara de avellano') }).golpe;
    expect(de('clase')!.v).toBeCloseTo(5 * k, 5);
    expect(d.atk.filter((p) => p.fuente.k === 'attr').map((p) => p.v)).toEqual([
      // Con báculo, solo la Mente.
      expect.closeTo(7.2 * k, 5),
    ]);
    expect(de('nivel')!.v).toBeCloseTo(3.2 * k, 5);
    // Arma con aptitud (U6): 1 por llevarla y 1 por punto (Arcano y Combate), por lo que usa la
    // clase esa habilidad.
    expect(d.atk.find((p) => p.fuente.k === 'pieza')!.v).toBeCloseTo(3 * k, 5);
  });

  it('los rasgos ocultos no se cuentan (no se delatan)', () => {
    const h = telmo();
    const oculto = { ...h, traits: [...h.traits, { id: 'cobarde' as const, hidden: true }] };
    expect(fichaVisible(oculto)).toEqual(fichaVisible(h));
    expect(combatStats(oculto).atk).toBeLessThan(combatStats(h).atk);
    const visto = { ...h, traits: [...h.traits, { id: 'cobarde' as const }] };
    expect(fichaVisible(visto).atk).toBeLessThan(fichaVisible(h).atk);
  });

  it('comparar: el escudo de la torre hace aguantar más a Telmo y pegar igual', () => {
    const h = telmo();
    const c = comparar(h, h.worn, { ...h.worn, cuerpo: item('Escudo de la torre') });
    expect(c.aguante).toBeGreaterThan(0.1);
    expect(Math.abs(c.pegada)).toBeLessThan(0.005);
    expect(c.cambios.map((x) => x.c)).toEqual(expect.arrayContaining(['max', 'def']));
    expect(c.cambios.map((x) => x.c)).not.toContain('atk');
    expect(c.gana).toEqual(['guard']);
  });

  it('comparar: las ganzúas de sombra pierden golpe y crítico pero dan Alerta', () => {
    const h = bruno();
    const c = comparar(h, h.worn, { ...h.worn, complemento: item('Ganzúas de sombra') });
    expect(c.pegada).toBeLessThan(0);
    expect(c.gana).toEqual(['ambush']);
    expect(c.cambios.map((x) => x.c)).toContain('cool');
  });

  it('el consejo del arcón va por el papel: el escudo, al guerrero; con un 5 % como poco', () => {
    const heroes = [telmo(), quiteria(), casilda(), bruno()];
    const stock = [
      item('Escudo de la torre'),
      item('Hacha de guerra rúnica'),
      item('Amuleto de hueso'),
      item('Varita de serbal'),
      item('Capa de explorador'),
      item('Ganzúas de sombra'),
      item('Mandoble de Hierronegro'),
      item('Coraza abollada', 1),
    ];
    const c = consejoFicha(heroes, stock);
    expect(c.get('telmo')?.map((u) => tx(u.item.name))).toContain('Escudo de la torre');
    expect(c.get('quiteria')?.some((u) => tx(u.item.name) === 'Escudo de la torre')).toBeFalsy();
    for (const [id, ups] of c)
      for (const u of ups) {
        const h = heroes.find((x) => x.id === id)!;
        expect(u.gain).toBeGreaterThanOrEqual(0.05);
        expect(valorPapel(h, { ...h.worn, [u.slot]: u.item }) / valorPapel(h, h.worn) - 1).toBe(
          u.gain,
        );
      }
    // Cada pieza, a uno solo.
    const ids = [...c.values()].flat().map((u) => u.item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('lo que da una pieza en la pelea: el escudo, defensa y vida; el arma, golpe', () => {
    const e = piezaDa(item('Escudo de la torre'));
    expect(e.def).toBeGreaterThan(0);
    expect(e.max).toBeGreaterThan(0);
    expect(e.atk).toBeUndefined();
    expect(piezaDa(item('Espada de soldado')).atk).toBeGreaterThan(0);
  });

  it('para qué sirve cada atributo (por clase) y lo que sube un punto en la pelea', () => {
    expect(atributoSirve('guerrero').F).toEqual(['max', 'atk']);
    expect(atributoSirve('mago').M).toEqual(expect.arrayContaining(['atk', 'mind']));
    expect(atributoSirve('picaro').D).toEqual(expect.arrayContaining(['every', 'dodge', 'crit']));
    const s = subeEnPelea(telmo(), 'F');
    expect(s.max).toBe(2);
    expect(s.atk).toBeCloseTo(0.8 * fichaVisible(telmo()).golpe, 5);
    expect(s.def).toBeUndefined();
  });

  it('dos piezas con el mismo efecto no se suman: se avisa de la nueva (T2.4)', () => {
    const capa = item('Capa de explorador');
    const ganzuas = item('Ganzúas de sombra');
    const botas = item('Botas de siete leguas');
    const amuleto = item('Amuleto de hueso');
    // Ponerse unas ganzúas con Alerta llevando la capa con Alerta: avisa, con la capa.
    expect(repetidos({ cuerpo: capa }, { cuerpo: capa, complemento: ganzuas })).toEqual([
      { perk: 'ambush', item: ganzuas, ya: capa },
    ]);
    // Cambiar unas botas con Alerta por otras: no repite (es la misma ranura).
    expect(repetidos({ complemento: botas }, { complemento: ganzuas })).toEqual([]);
    // Otro efecto, o nada nuevo: sin aviso.
    expect(repetidos({ cuerpo: capa }, { cuerpo: capa, complemento: amuleto })).toEqual([]);
    expect(
      repetidos({ cuerpo: capa, complemento: ganzuas }, { cuerpo: capa, complemento: ganzuas }),
    ).toEqual([]);
    // Dos piezas nuevas con el mismo efecto: se avisa una vez.
    expect(repetidos({}, { cuerpo: capa, complemento: ganzuas })).toHaveLength(1);
    // Y de verdad no se suma: la ficha es la misma.
    const h = telmo();
    expect(comparar(h, { cuerpo: capa }, { cuerpo: capa, complemento: ganzuas }).gana).toEqual([]);
  });
});
