import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Combat, foeUnits, heroUnit, packUnits, setupCombat, type CombatSetup } from './combat';
import { alive, type FightEvent, type Unit } from './fight';
import type { FoeId } from '../data/enemigos';
import { generateHero } from './generate';
import { setBeta } from './motor/beta';
import type { ClassId, TraitId } from './party';
import { MOMENTO, enPelea } from './rasgos';
import { Rng } from './rng';

/** Un héroe de nivel 5 con solo esos rasgos. */
const heroe = (cls: ClassId, i: number, ...ids: TraitId[]): Unit => {
  const h = generateHero(new Rng(`r-${i}`), `${cls}-${i}`, { rank: 1, tab: 2, cls });
  h.lvl = 5;
  h.traits = ids.map((id) => ({ id }));
  return heroUnit(h);
};

/** Contra tantos de esa ficha, con mucha vida todos (para que dé tiempo a ver las cosas). */
const contra = (hs: Unit[], foe: FoeId = 'lobos', n = 1, seed = 's', x = 20): Combat => {
  const st: CombatSetup = setupCombat(seed, 'bestia', hs, packUnits('bestia', 12, n, 0, { foe }));
  for (const u of st.units) u.hp = u.max *= x;
  return new Combat(st);
};

/** Avanza `s` segundos. */
const corre = (c: Combat, s: number) => {
  for (let k = 0; k < s * 10 && !c.result; k++) c.tick();
};

const saltan = (c: Combat, rasgo: TraitId) =>
  c.events.filter(
    (e): e is Extract<FightEvent, { kind: 'rasgo' }> & { step: number } =>
      e.kind === 'rasgo' && e.rasgo === rasgo,
  );

/** Lo que pega de media en cada golpe normal en `s` segundos. */
const pega = (c: Combat, id: string, s: number) => {
  corre(c, s);
  const xs = c.events.filter((e) => e.kind === 'hit' && e.from === id && !e.crit);
  return xs.reduce((a, e) => a + (e.kind === 'hit' ? e.amount : 0), 0) / Math.max(1, xs.length);
};

describe('los rasgos en la pelea (solo con Beta)', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  it('a la unidad solo van los que mueven algo; sin rasgos, nada', () => {
    expect(heroe('guerrero', 0).rasgos).toBeUndefined();
    expect(heroe('guerrero', 0, 'leal', 'gafe').rasgos).toEqual(['leal', 'gafe']);
    expect(enPelea('velo')).toBe(true);
  });

  it('la ficha: corpulento y menudo cambian vida y esquiva; el zurdo pega algo menos', () => {
    const n = heroe('picaro', 1);
    expect(heroe('picaro', 1, 'corpulento').max).toBe(n.max + 10);
    expect(heroe('picaro', 1, 'corpulento').dodge).toBeCloseTo(Math.max(0, n.dodge! - 0.1));
    expect(heroe('picaro', 1, 'menudo').max).toBe(n.max - 8);
    expect(heroe('picaro', 1, 'zurdo').atk).toBeLessThan(n.atk);
  });

  it('el paciente empieza con su especial cargado', () => {
    expect(heroe('guerrero', 2).charge).toBeGreaterThan(0);
    expect(heroe('guerrero', 2, 'paciente').charge).toBe(0);
  });

  it('el hijo de herrero, solo con la maza', () => {
    const h = generateHero(new Rng('maza'), 'g', { rank: 1, tab: 2, cls: 'guerrero' });
    h.traits = [{ id: 'herrero' }];
    expect(heroUnit({ ...h, serie: 'espada' }).rasgos).toBeUndefined();
    expect(heroUnit({ ...h, serie: 'maza' }).rasgos).toEqual(['herrero']);
  });

  it('el cobarde: al bajar del 20 %, 3 s atrás sin pegar, una vez', () => {
    const c = contra([heroe('guerrero', 3, 'cobarde'), heroe('guerrero', 4)], 'oso');
    const [cob] = c.heroes();
    corre(c, 6);
    cob!.hp = Math.round(cob!.max * 0.15);
    cob!.rs!.rencor = 'jefe';
    const desde = c.step;
    corre(c, 12);
    const [h, ...mas] = saltan(c, 'cobarde');
    expect(mas).toEqual([]);
    expect(h!.s).toBe(3);
    const dura = (e: { step: number }) => e.step > h!.step && e.step < h!.step + 29;
    expect(h!.step - desde).toBeLessThan(40);
    const en = c.events.filter(dura);
    expect(en.some((e) => e.kind === 'hit' && e.from === cob!.id)).toBe(false);
    // Al que huye no le alcanza el cuerpo a cuerpo.
    expect(en.some((e) => e.kind === 'hit' && e.to === cob!.id)).toBe(false);
    // Luego vuelve a pegar.
    expect(
      c.events.some((e) => e.step > h!.step + 29 && e.kind === 'hit' && e.from === cob!.id),
    ).toBe(true);
  });

  it('el vuelto del velo se levanta a los 3 s, una vez, y la pelea le espera', () => {
    const c = contra([heroe('guerrero', 5, 'velo')], 'oso');
    const [v] = c.heroes();
    corre(c, 3);
    v!.hp = 1;
    while (!c.result && alive(v!)) c.tick();
    expect(c.result).toBeNull();
    const cae = c.step;
    corre(c, 3.2);
    const up = c.events.find((e) => e.kind === 'raise')!;
    expect(up).toMatchObject({ to: v!.id, amount: Math.round(v!.max * MOMENTO.velo.vida) });
    expect(up.step - cae).toBeGreaterThanOrEqual(28);
    v!.hp = 1;
    c.run();
    expect(c.result).toMatchObject({ won: false, downed: [v!.id] });
    expect(c.events.filter((e) => e.kind === 'raise')).toHaveLength(1);
  });

  it('el gafe: «¡Gafe!» sobre quien lo lleva y solo con un fallo', () => {
    let n = 0;
    for (let k = 0; k < 6; k++) {
      const g = heroe('mago', 6, 'gafe');
      const w = { ...heroe('guerrero', 7), miss: 0.03 };
      const c = contra([{ ...g, miss: 0.03 }, w], 'oso', 1, `g${k}`);
      corre(c, 120);
      for (const e of saltan(c, 'gafe')) {
        n++;
        expect(e.from).toBe(g.id);
        const i = c.events.indexOf(e);
        expect(c.events[i - 1]).toMatchObject({ kind: 'miss', dodge: false });
      }
    }
    expect(n).toBeGreaterThan(0);
  });

  it('el leal: al caer un compañero, pega un 20 % más', () => {
    const c = contra([heroe('guerrero', 8, 'leal'), heroe('mago', 9)], 'oso');
    const [, m] = c.heroes();
    corre(c, 2);
    m!.hp = 1;
    m!.poison = { dmg: 5, left: 0.2, from: 'jefe', acc: 0 };
    corre(c, 1);
    expect(saltan(c, 'leal')).toHaveLength(1);
  });

  it('el bebedor: a suertes en cada pelea, +20 % o resaca y −20 % de golpe, y se dice cuál', () => {
    const visto = new Set<boolean>();
    for (let i = 0; i < 12; i++) {
      const c = contra([heroe('guerrero', 5, 'bebedor')], 'oso', 1, `b-${i}`);
      const [u] = c.heroes();
      corre(c, 1);
      const [e, ...mas] = saltan(c, 'bebedor');
      expect(mas).toEqual([]);
      expect(!!e!.mal).toBe(!!u!.rs!.resaca);
      visto.add(!!e!.mal);
    }
    expect(visto.size).toBe(2);
  });

  it('el codicioso saca 10 monedas por enemigo que tumba él, y quedan en el resultado', () => {
    const c = contra([heroe('guerrero', 10, 'codicioso')], 'lobos', 3, 's', 1);
    for (const f of c.foes()) f.hp = f.max = 1;
    const r = c.run();
    expect(r.won).toBe(true);
    const caen = c.events.filter((e) => e.kind === 'down').length;
    expect(r.monedas).toEqual({ [c.heroes()[0]!.id]: 10 * caen });
  });

  it('contra no muertos: el piadoso pega más y el supersticioso menos (y empieza más tarde)', () => {
    const golpe = (...ids: TraitId[]) => {
      const u = heroe('guerrero', 11, ...ids);
      return pega(contra([u], 'esqueletos'), u.id, 60);
    };
    const n = golpe();
    expect(golpe('piadoso')).toBeGreaterThan(n * 1.05);
    expect(golpe('supersticioso')).toBeLessThan(n * 0.92);
    const s = heroe('guerrero', 11, 'supersticioso');
    expect(saltan(contraCorto(s, 'esqueletos'), 'supersticioso')).toHaveLength(1);
    expect(saltan(contraCorto(s, 'oso'), 'supersticioso')).toHaveLength(0);
  });

  it('el aletargado no hace nada los primeros 2 s', () => {
    const u = heroe('mago', 12, 'aletargado', 'paciente');
    const c = contra([u], 'oso');
    corre(c, 1.9);
    expect(c.events.some((e) => (e.kind === 'hit' || e.kind === 'carga') && e.from === u.id)).toBe(
      false,
    );
    corre(c, 10);
    expect(c.events.some((e) => e.kind === 'carga' && e.from === u.id)).toBe(true);
  });

  it('el fanfarrón atrae a los enemigos 6 s; la cara cortada, al revés', () => {
    const veces = (id?: TraitId) => {
      let n = 0;
      for (let k = 0; k < 120; k++) {
        const a = heroe('guerrero', 13, ...(id ? [id] : []));
        const c = contra([a, heroe('guerrero', 14)], 'oso', 1, `f${k}`);
        if (c.foes()[0]!.target === a.id) n++;
      }
      return n;
    };
    const n = veces();
    expect(veces('fanfarron')).toBeGreaterThan(n + 10);
    expect(veces('cortado')).toBeLessThan(n);
  });

  it('el reflejo de un rasgo, sin Auto, cambia la recarga de su reacción', () => {
    const recarga = (...ids: TraitId[]) => {
      const c = contra([heroe('guerrero', 15, ...ids)], 'oso');
      const [g] = c.heroes();
      c.tick();
      g!.rcharge = 0;
      expect(c.order({ who: g!.id, kind: 'respond' })).toBe(true);
      return g!.rcharge!;
    };
    const n = recarga();
    // (De serie, la del guerrero es roja y de grupo.)
    expect(recarga('valiente')).toBeCloseTo(n * 0.85);
    expect(recarga('remolon')).toBeCloseTo(n * 1.1);
    expect(recarga('protector')).toBeCloseTo(n * 0.8);
  });

  it('solo entran críticos de más con los rasgos de crítico', () => {
    const crits = (...ids: TraitId[]) => {
      const u = heroe('guerrero', 16, ...ids);
      const c = contra([u], 'oso');
      corre(c, 170);
      return c.events.filter((e) => e.kind === 'hit' && e.crit && e.from === u.id).length;
    };
    expect(crits()).toBe(0);
    expect(crits('zurdo')).toBeGreaterThan(0);
  });

  it('la misma pelea con rasgos se repite igual, con las órdenes del jugador', () => {
    const hs = [
      heroe('guerrero', 17, 'cobarde', 'quejica', 'velo'),
      heroe('mago', 18, 'envidioso', 'temerario'),
      heroe('clerigo', 19, 'compasivo', 'codicioso'),
    ];
    const st = setupCombat('rep', 'reina', hs, foeUnits('reina', 14, 3));
    const live = new Combat(st, [], false);
    while (!live.result) {
      if (live.step % 37 === 0)
        for (const u of live.heroes()) live.order({ who: u.id, kind: 'skill' });
      live.tick();
    }
    const again = new Combat(st, live.orders, false);
    expect(again.run()).toEqual(live.result);
    expect(again.events).toEqual(live.events);
  });

  it('nacen con dos distintos que no se contradicen; el hijo de herrero, solo quien lleva maza, y el pirómano, quien quema', () => {
    const vistos = new Set<TraitId>();
    for (let k = 0; k < 1500; k++) {
      const cls = (['guerrero', 'picaro', 'mago', 'clerigo', 'explorador'] as const)[k % 5]!;
      const h = generateHero(new Rng(`n-${k}`), 'x', { rank: 1, tab: 1, cls });
      const [a, b] = h.traits.map((t) => t.id) as [TraitId, TraitId];
      expect(a).not.toBe(b);
      expect([a, b].sort()).not.toEqual(['corpulento', 'menudo']);
      if ([a, b].includes('herrero')) expect(['guerrero', 'clerigo']).toContain(cls);
      if ([a, b].includes('piromano')) expect(['mago', 'explorador']).toContain(cls);
      vistos.add(a).add(b);
    }
    expect(vistos.size).toBe(36);
  });
});

function contraCorto(u: Unit, foe: FoeId): Combat {
  const c = contra([u], foe);
  corre(c, 1);
  return c;
}

describe('sin Beta', () => {
  it('ni nacen los nuevos ni la unidad lleva rasgos', () => {
    for (let k = 0; k < 300; k++) {
      const h = generateHero(new Rng(`v1-${k}`), 'x', { rank: 1, tab: 1 });
      for (const t of h.traits)
        expect(['paciente', 'remolon', 'zurdo', 'velo']).not.toContain(t.id);
      expect(heroUnit(h).rasgos).toBeUndefined();
    }
  });
});
