import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ARBOLES, investigable, nodo, ramasDe, type ArbolState } from './arboles';
import { ARMAS_DE } from './armas';
import { Combat, heroUnit, packUnits, setupCombat } from './combat';
import { combatStats } from './ficha';
import { cuerpoACuerpo } from './filas';
import { generateHero } from './generate';
import { EFECTOS, MANEJO, armasDeRama, maestriaDe, type EfectoId } from './maestrias';
import { setBeta } from './motor/beta';
import type { Hero } from './model';
import type { ClassId } from './party';
import { Rng } from './rng';
import type { FoeId } from '../data/enemigos';
import { t } from '../textos';

const CLS = Object.keys(ARBOLES) as ClassId[];
const heroe = (cls: ClassId, serie: string, rama: string, lvl = 15): Hero =>
  ({
    ...generateHero(new Rng(`m-${cls}`), `m-${cls}`, { rank: 1, tab: 1, cls }),
    lvl,
    traits: [],
    worn: {},
    serie,
    kit: { rama },
  }) as unknown as Hero;
const st = (cls: ClassId, ...ids: string[]): ArbolState => ({
  investigado: { [cls]: ids },
  pergaminos: [],
  alcanzado: { [cls]: 15 },
});

describe('maestrías de arma', () => {
  beforeEach(() => setBeta(true));
  afterEach(() => setBeta(false));

  it('cada arma de una clase está en alguna rama, y una en las dos con otro efecto', () => {
    for (const cls of CLS) {
      const [a, b] = ramasDe(cls).map(armasDeRama) as [string[], string[]];
      expect(new Set([...a, ...b])).toEqual(new Set(ARMAS_DE[cls]));
      const dos = a.filter((x) => b.includes(x));
      expect(dos).toHaveLength(1);
      const ef = ARBOLES[cls].flatMap((n) =>
        n.k === 'maestria' && n.efecto && n.arma === dos[0] ? [n.efecto] : [],
      );
      expect(new Set(ef).size).toBe(2);
    }
    for (const n of CLS.flatMap((c) => ARBOLES[c]))
      if (n.k === 'maestria')
        expect(t(`peleas.maestrias.${n.efecto ?? 'manejo'}.nombre`, { arma: '' })).not.toContain(
          'peleas.',
        );
  });

  it('el manejo repetido se investiga una vez; el efecto, en cada rama', () => {
    const s = st('guerrero', 'manejo_muralla_espada', 'maestria_muralla_espada');
    expect(investigable(nodo('manejo_rompedor_espada')!, s)).toBe(false);
    expect(investigable(nodo('maestria_rompedor_espada')!, s)).toBe(true);
    const m = maestriaDe(heroe('guerrero', 'espada', 'rompedor'), undefined, s);
    expect([m.manejo?.tiene, m.efecto?.tiene]).toEqual([true, false]);
  });

  it('se pone sola con el arma de su rama; con otra, o sin nivel, nada', () => {
    const s = st('guerrero', ...ARBOLES.guerrero.map((n) => n.id));
    const f = (h: Hero) => combatStats(h, h.worn, { arbol: s });
    const base = combatStats(heroe('guerrero', 'maza', 'muralla'), {}, {});
    const con = f(heroe('guerrero', 'maza', 'muralla'));
    expect(con.efecto).toBe('aturde');
    expect(con.golpe).toBeCloseTo(base.golpe * MANEJO.golpe, 2);
    expect(con.every).toBeCloseTo(base.every * MANEJO.ritmo, 1);
    const hacha = heroe('guerrero', 'hacha', 'muralla');
    expect(maestriaDe(hacha, undefined, s).suya).toBe(false);
    expect(f(hacha).efecto).toBeUndefined();
    expect(f(hacha).every).toBe(combatStats(hacha, {}, {}).every);
    expect(f(heroe('guerrero', 'maza', 'muralla', 14)).efecto).toBeUndefined();
    // En el Campo (todo abierto), sin maestrías.
    expect(
      maestriaDe(heroe('guerrero', 'maza', 'muralla'), undefined, { ...s, libre: true }).manejo
        ?.tiene,
    ).toBe(false);
  });

  it('cada efecto salta contando golpes, y repetida la pelea sale igual', () => {
    const casos: [ClassId, string, string, EfectoId][] = CLS.flatMap((c) =>
      ARBOLES[c].flatMap((n): [ClassId, string, string, EfectoId][] =>
        n.k === 'maestria' && n.efecto ? [[c, n.arma, n.rama!, n.efecto]] : [],
      ),
    );
    expect(new Set(casos.map((c) => c[3]))).toEqual(new Set(Object.keys(EFECTOS)));
    for (const [cls, arma, rama, efecto] of casos) {
      const s = st(cls, ...ARBOLES[cls].map((n) => n.id));
      const pelea = () => {
        const h = heroUnit({ ...heroe(cls, arma, rama), id: 'a' }, { arbol: s });
        const c = setupCombat(
          `mae-${rama}-${arma}`,
          'bestia',
          [{ ...h, max: 600 }, heroUnit({ ...heroe('guerrero', 'hacha', 'muralla'), id: 'b' }, {})],
          packUnits('bestia', 60, 2, 0, { foe: 'lobos' }),
        );
        const w = new Combat(c);
        for (let i = 0; i < 4000 && !w.result; i++) w.tick();
        return w.events;
      };
      const a = pelea();
      const n = a.filter((e) => e.kind === 'maestria');
      expect(n.length, `${rama} ${arma}`).toBeGreaterThan(0);
      expect(n.every((e) => e.kind === 'maestria' && e.efecto === efecto)).toBe(true);
      expect(pelea()).toEqual(a);
    }
  });

  it('el contraataque, solo contra quien pega cuerpo a cuerpo: ni arqueros ni los que van detrás', () => {
    const s = st('guerrero', ...ARBOLES.guerrero.map((n) => n.id));
    const h = heroUnit({ ...heroe('guerrero', 'espada', 'muralla'), id: 'a' }, { arbol: s });
    const pelea = (foe: FoeId, n: number) => {
      const c = setupCombat(
        `contra-${foe}`,
        'bestia',
        [{ ...h, max: 2000, hp: 2000 }],
        packUnits('bestia', 60, n, 0, { foe }),
      );
      const w = new Combat(c);
      const lejos = new Set(
        w
          .foes()
          .filter((f) => !cuerpoACuerpo(f))
          .map((f) => f.id),
      );
      for (let i = 0; i < 4000 && !w.result; i++) w.tick();
      const golpes = w.events.filter((e) => e.kind === 'hit' && lejos.has(e.from)).length;
      const contras = w.events.flatMap((e) => (e.kind === 'maestria' ? [e.to] : []));
      return { lejos, golpes, contras };
    };
    // Con una banda, a los de cerca sí; al arquero, que también le da, nunca.
    const banda = pelea('contrabandistas', 3);
    expect(banda.lejos.size).toBe(1);
    expect(banda.golpes).toBeGreaterThan(0);
    expect(banda.contras.length).toBeGreaterThan(0);
    expect(banda.contras.some((id) => banda.lejos.has(id))).toBe(false);
    // Ni a la Reina, que pega desde detrás (a sus esbirros, sí).
    const reina = pelea('reina', 1);
    expect(reina.golpes).toBeGreaterThan(5);
    expect(reina.contras.some((id) => reina.lejos.has(id))).toBe(false);
  });
});
