/**
 * R3, parte 4b: los especiales de los héroes avisan (se cargan, quietos, y luego salen) y los
 * nuevos del pool (solo en el Campo de pruebas, `NUEVOS`) hacen lo suyo.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ATAQUES, AVISO, NUEVOS, kitDe, nuevosDe, type AtaqueId } from './clases';
import { Combat, RITMO, STEP, heroUnit, packUnits, setupCombat } from './combat';
import type { FightUnit } from './fight';
import { generateHero } from './generate';
import { setBeta } from './motor/beta';
import type { ClassId } from './party';
import type { FoeId } from '../data/enemigos';
import { Rng } from './rng';

const heroe = (cls: ClassId, ataque?: AtaqueId, i = 0) => {
  const h = generateHero(new Rng(`4b-${cls}-${i}`), `${cls}-${i}`, { rank: 1, tab: 2, cls });
  h.lvl = 12;
  h.traits = h.traits.filter((x) => x.id !== 'cobarde');
  return heroUnit({ ...h, fila: 'delante', ...(ataque ? { kit: { ataque } } : {}) });
};

/** Una pelea del héroe (y un guerrero) contra unos enemigos; vida de sobra para mirar con calma. */
function pelea(cls: ClassId, ataque: AtaqueId | undefined, foe: FoeId = 'lobos', seed = 'a') {
  const st = setupCombat(
    seed,
    'bestia',
    [heroe(cls, ataque), heroe('guerrero', undefined, 1)],
    packUnits('bestia', 12, 1, 0, { foe }),
  );
  for (const u of st.units) u.hp = u.max *= 20;
  const c = new Combat(st, [], false);
  return { c, h: c.heroes()[0]! };
}

/** Lo lanza ya (con la recarga hecha) y juega hasta que sale; devuelve lo que pasó desde entonces. */
function lanza(c: Combat, h: FightUnit, to?: string) {
  h.charge = 0;
  const n = c.events.length;
  expect(c.order({ who: h.id, kind: 'skill', ...(to ? { to } : {}) })).toBe(true);
  while (!c.result && !c.events.slice(n).some((e) => e.kind === 'skill' && e.from === h.id))
    c.tick();
  return c.events.slice(n);
}

describe('los avisos de los héroes (4b, con Beta)', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  it('pulsar el especial lo carga lo que dice su carta, quieto; la recarga cuenta desde que se pulsa', () => {
    const { c, h } = pelea('guerrero', 'golpe_brutal');
    h.charge = 0;
    const at = c.t;
    expect(c.order({ who: h.id, kind: 'skill' })).toBe(true);
    expect(c.events.at(-1)).toMatchObject({ kind: 'carga', from: h.id, warn: AVISO.lento });
    expect(h.charge).toBe(ATAQUES.golpe_brutal.every);
    const n = c.events.length;
    while (!c.events.slice(n).some((e) => e.kind === 'skill' && e.from === h.id)) c.tick();
    // Sale a su aviso (s de verdad) y, mientras, no ha dado golpes normales.
    expect(c.t - at).toBeCloseTo(AVISO.lento, 1);
    const mios = c.events
      .slice(n)
      .filter((e) => (e.kind === 'hit' || e.kind === 'miss') && e.from === h.id);
    const sale = c.events.slice(n).findIndex((e) => e.kind === 'skill');
    expect(mios.every((e) => c.events.slice(n).indexOf(e) > sale)).toBe(true);
    // La recarga ha corrido mientras cargaba (a su ritmo: la Mente la acelera o la frena).
    expect(h.charge!).toBeCloseTo(
      ATAQUES.golpe_brutal.every - (AVISO.lento / RITMO) * (h.mind ?? 1),
      0,
    );
  });

  it('aturdido mientras carga: lo pierde (no sale) y la recarga sigue', () => {
    const { c, h } = pelea('guerrero', 'golpe_brutal');
    h.charge = 0;
    c.order({ who: h.id, kind: 'skill' });
    c.tick();
    h.stun = 1;
    c.tick();
    expect(c.events.at(-1)).toMatchObject({ kind: 'lost', from: h.id, skill: 'golpe_brutal' });
    expect(h.aviso).toBeUndefined();
    const left = h.charge!;
    for (let i = 0; i < Math.ceil((AVISO.lento * 2) / STEP); i++) c.tick();
    expect(c.events.some((e) => e.kind === 'skill' && e.from === h.id)).toBe(false);
    expect(h.charge!).toBeLessThan(left);
  });

  it('la Andanada (fuera del pool) sale al momento, como siempre', () => {
    const { c, h } = pelea('explorador', 'andanada');
    h.charge = 0;
    c.order({ who: h.id, kind: 'skill' });
    expect(c.events.some((e) => e.kind === 'skill' && e.from === h.id)).toBe(true);
  });
});

describe('los especiales nuevos de 4b (con Beta)', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  it('son once, de su clase, y el kit los acepta (solo el Campo los pone)', () => {
    expect(Object.keys(NUEVOS)).toHaveLength(11);
    for (const a of Object.keys(NUEVOS) as AtaqueId[]) {
      const cls = NUEVOS[a]!;
      expect(nuevosDe(cls)).toContain(a);
      expect(kitDe(cls, 1, { ataque: a }).ataque).toBe(a);
      expect(ATAQUES[a].aviso).toBeDefined();
    }
    // De otra clase, no.
    expect(kitDe('mago', 1, { ataque: 'golpe_brutal' }).ataque).toBe('bola');
  });

  it('Golpe brutal y Disparo apuntado: un golpe grande a su blanco', () => {
    for (const [cls, a] of [
      ['guerrero', 'golpe_brutal'],
      ['explorador', 'disparo_apuntado'],
    ] as const) {
      const { c, h } = pelea(cls, a);
      const to = c.foes().at(-1)!.id;
      const ev = lanza(c, h, to);
      const golpe = ev.find((e) => e.kind === 'hit' && e.from === h.id && e.to === to);
      expect(golpe).toBeDefined();
    }
  });

  it('Cuchillo: al de más atrás', () => {
    const { c, h } = pelea('picaro', 'cuchillo', 'saqueadores');
    const atras = [...c.foes()].sort((a, b) => (b.row ?? 0) - (a.row ?? 0))[0]!;
    const ev = lanza(c, h);
    expect(ev.find((e) => e.kind === 'skill')).toMatchObject({ to: atras.id });
    expect(ev.some((e) => e.kind === 'hit' && e.from === h.id && e.to === atras.id)).toBe(true);
  });

  it('Desgarro sangra, Flecha incendiaria quema y la Nube tóxica envenena a todos', () => {
    {
      const { c, h } = pelea('guerrero', 'desgarro');
      lanza(c, h);
      expect(c.foes().some((f) => f.bleed)).toBe(true);
    }
    {
      const { c, h } = pelea('explorador', 'flecha_fuego');
      lanza(c, h);
      expect(c.foes().some((f) => f.burn)).toBe(true);
    }
    {
      const { c, h } = pelea('mago', 'plaga');
      const ev = lanza(c, h);
      expect(c.foes().every((f) => f.poison)).toBe(true);
      // Sin golpe al caer.
      const sale = ev.findIndex((e) => e.kind === 'skill');
      expect(
        ev
          .slice(sale)
          .filter((e) => e.kind === 'hit' && e.from === h.id && e.step === ev[sale]!.step),
      ).toHaveLength(0);
      // Y quita poco a poco.
      const hp = c.foes().reduce((a, f) => a + f.hp, 0);
      for (let i = 0; i < 40; i++) c.tick();
      expect(c.foes().reduce((a, f) => a + f.hp, 0)).toBeLessThan(hp);
    }
  });

  it('Escarcha congela; un especial lo rompe', () => {
    const { c, h } = pelea('mago', 'escarcha');
    const to = c.foes()[0]!;
    lanza(c, h, to.id);
    expect(to.frozen).toBe(true);
    expect(to.stun ?? 0).toBeGreaterThan(2);
    // Otro especial (el del guerrero, Provocar no pega: le damos un Golpe brutal).
    const g = c.heroes()[1]!;
    g.ability = 'golpe_brutal';
    g.charge = 0;
    c.order({ who: g.id, kind: 'skill', to: to.id });
    const n = c.events.length;
    while (!c.events.slice(n).some((e) => e.kind === 'skill' && e.from === g.id)) c.tick();
    expect(to.frozen).toBeUndefined();
    expect(to.stun ?? 0).toBe(0);
  });

  it('Lanza de luz ciega a los no muertos (no pegan) y no a los demás', () => {
    {
      const { c, h } = pelea('clerigo', 'lanza_luz', 'esqueletos');
      const to = c.foes()[0]!;
      lanza(c, h, to.id);
      expect(to.blind ?? 0).toBeGreaterThan(0);
      const n = c.events.length;
      while ((to.blind ?? 0) > 0) c.tick();
      expect(c.events.slice(n).some((e) => e.kind === 'hit' && e.from === to.id)).toBe(false);
    }
    {
      const { c, h } = pelea('clerigo', 'lanza_luz', 'lobos');
      const to = c.foes()[0]!;
      lanza(c, h, to.id);
      expect(to.blind).toBeUndefined();
    }
  });

  it('Luz sagrada pega a todos y los deslumbra; Atadura inmoviliza sin daño; Silbido marca', () => {
    {
      const { c, h } = pelea('clerigo', 'luz_sagrada');
      lanza(c, h);
      expect(c.foes().every((f) => (f.dazzle ?? 0) > 0)).toBe(true);
    }
    {
      const { c, h } = pelea('clerigo', 'atadura', 'oso');
      const to = c.foes()[0]!;
      const ev = lanza(c, h, to.id);
      expect(to.stun ?? 0).toBeGreaterThan(4);
      const sale = ev.findIndex((e) => e.kind === 'skill');
      expect(
        ev
          .slice(sale)
          .some((e) => e.kind === 'hit' && e.from === h.id && e.step === ev[sale]!.step),
      ).toBe(false);
    }
    {
      const { c, h } = pelea('explorador', 'grito');
      const to = c.foes()[0]!;
      lanza(c, h, to.id);
      expect(to.marked ?? 0).toBeGreaterThan(0);
    }
  });
});
