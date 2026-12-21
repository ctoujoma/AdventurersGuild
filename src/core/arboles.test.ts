/** R3, parte 4d: el árbol de cada clase (datos, requisitos, kit) y lo nuevo del motor. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { t } from '../textos';
import {
  ARBOLES,
  ELIGE_RAMA,
  LIBRE,
  MEJORA,
  falta,
  mejorasDe,
  nodo,
  puede,
  raizDe,
  ramasDe,
  visible,
  type ArbolState,
  type Nodo,
} from './arboles';
import { ATAQUES, CLASES, kitDe, limpiaKit, migraKit, type Kit } from './clases';
import { Combat, heroUnit, packUnits, setupCombat, type Unit } from './combat';
import { abilityOf, alive, type FightUnit } from './fight';
import { generateHero } from './generate';
import { setBeta } from './motor/beta';
import type { ClassId } from './party';
import type { FoeId } from '../data/enemigos';
import { Rng } from './rng';

const CLS = Object.keys(CLASES) as ClassId[];
const inv = (cls: ClassId, ...ids: string[]): ArbolState => ({
  investigado: { [cls]: ids },
  pergaminos: [],
});

describe('el árbol de cada clase (4d)', () => {
  it('un nodo inicial y dos ramas, con ids únicos y sus textos', () => {
    const ids = CLS.flatMap((c) => ARBOLES[c].map((n) => n.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of CLS) {
      expect(ramasDe(c)).toHaveLength(2);
      const r = raizDe(c);
      expect(r.pasiva).toBe(CLASES[c].pasiva);
      for (const rama of ramasDe(c)) {
        expect(t(`peleas.ramas.${rama}.nombre`)).not.toContain('peleas.');
        const ns = ARBOLES[c].filter((n) => n.rama === rama);
        // A nivel 5, un especial y una reacción; al 8, otro especial; al 10, la mejora.
        expect(ns.filter((n) => n.nivel === ELIGE_RAMA).map((n) => n.k)).toEqual([
          'especial',
          'reaccion',
        ]);
        expect(ns.some((n) => n.nivel === 8 && n.k === 'especial')).toBe(true);
        expect(ns.filter((n) => n.k === 'mejora')).toHaveLength(1);
      }
    }
  });

  it('el inicial, sin requisitos; lo de las ramas pide nivel y que esté investigado', () => {
    const muro = nodo('muro')!;
    expect(muro).toMatchObject({ cls: 'guerrero', rama: 'muralla', nivel: 5 });
    const g = { cls: 'guerrero' as const, lvl: 5, rama: 'muralla' as const };
    expect(falta(muro, g)).toEqual([{ k: 'investigado' }]);
    expect(puede(muro, g)).toBe(false);
    expect(puede(muro, g, inv('guerrero', 'muro'))).toBe(true);
    // Sin el nivel, de otra rama o de otra clase, no.
    expect(falta(muro, { ...g, lvl: 4 }, inv('guerrero', 'muro'))).toEqual([{ k: 'nivel', n: 5 }]);
    expect(puede(muro, { ...g, rama: 'rompedor' }, inv('guerrero', 'muro'))).toBe(false);
    expect(puede(muro, { cls: 'mago', lvl: 15 }, LIBRE)).toBe(false);
    // El inicial, siempre; en el Campo, todo lo de su clase.
    expect(puede(nodo('golpe_brutal')!, { cls: 'guerrero', lvl: 1 })).toBe(true);
    expect(puede(muro, { cls: 'guerrero', lvl: 1 }, LIBRE)).toBe(true);
    // Lo que viene («pronto»), nunca.
    expect(puede(nodo('pronto_muralla')!, g, LIBRE)).toBe(false);
  });

  it('un pergamino quita el «?» y es un requisito más', () => {
    const secreto: Nodo = {
      ...nodo('muro')!,
      id: 'secreto',
      requisitos: [{ k: 'pergamino', id: 'p1' }, { k: 'investigado' }],
    };
    const g = { cls: 'guerrero' as const, lvl: 5, rama: 'muralla' as const };
    expect(visible(secreto)).toBe(false);
    const st: ArbolState = { investigado: { guerrero: ['secreto'] }, pergaminos: [] };
    expect(falta(secreto, g, st)).toEqual([{ k: 'pergamino', id: 'p1' }]);
    const con = { ...st, pergaminos: [{ id: 'p1', de: 'expedicion' }] };
    expect(visible(secreto, con)).toBe(true);
    expect(puede(secreto, g, con)).toBe(true);
  });

  it('el kit: la rama desde el 5; lo que no puede llevar, lo del inicial', () => {
    const st = inv('guerrero', 'provocar', 'muro', 'escudazo', 'mejora_interponerse');
    const k: Kit = { rama: 'muralla', ataque: 'provocar' };
    expect(kitDe('guerrero', 5, k, st)).toEqual({
      pasiva: 'aguanta',
      ataque: 'provocar',
      respuesta: 'interponerse',
      rama: 'muralla',
      mejoras: [],
    });
    // Sin investigar o sin nivel, lo de serie.
    expect(kitDe('guerrero', 5, k)).toMatchObject({ ataque: 'golpe_brutal', rama: 'muralla' });
    expect(kitDe('guerrero', 4, k, st)).toMatchObject({ ataque: 'golpe_brutal' });
    expect(kitDe('guerrero', 4, k, st).rama).toBeUndefined();
    // La mejora (10) vale si lleva lo mejorado.
    expect(kitDe('guerrero', 10, k, st).mejoras).toEqual(['interponerse']);
    expect(kitDe('guerrero', 10, { ...k, respuesta: 'muro' }, st).mejoras).toEqual([]);
    // El segundo especial, al 15 y distinto del primero.
    expect(kitDe('guerrero', 14, { ...k, ataque2: 'escudazo' }, st).ataque2).toBeUndefined();
    expect(kitDe('guerrero', 15, { ...k, ataque2: 'escudazo' }, st).ataque2).toBe('escudazo');
    expect(kitDe('guerrero', 15, { ...k, ataque2: 'provocar' }, st).ataque2).toBeUndefined();
    expect(kitDe('guerrero', 15, { ...k, ataque2: 'golpe_brutal' }, st).ataque2).toBe(
      'golpe_brutal',
    );
    // En el Campo, todo y sin mejoras.
    expect(mejorasDe({ cls: 'guerrero', lvl: 15, rama: 'muralla' }, LIBRE)).toEqual([]);
  });

  it('los héroes de antes: la rama por lo que llevaban; lo demás, al inicial', () => {
    const h: { cls: ClassId; lvl: number; kit?: Kit } = {
      cls: 'mago',
      lvl: 9,
      kit: { ataque: 'barrera', respuesta: 'muro', tacticas: [] },
    };
    migraKit(h);
    expect(h.kit).toEqual({ rama: 'arcano', tacticas: [] });
    const bajo: { cls: ClassId; lvl: number; kit?: Kit } = {
      cls: 'mago',
      lvl: 3,
      kit: { ataque: 'rayo' },
    };
    migraKit(bajo);
    expect(bajo.kit).toBeUndefined();
    // Con lo investigado, se lo queda.
    expect(limpiaKit({ cls: 'mago', lvl: 9 }, { ataque: 'barrera' }, inv('mago', 'barrera'))).toBe(
      undefined,
    );
    expect(
      limpiaKit(
        { cls: 'mago', lvl: 9 },
        { rama: 'arcano', ataque: 'barrera' },
        inv('mago', 'barrera'),
      ),
    ).toEqual({ rama: 'arcano', ataque: 'barrera' });
  });
});

/** Un héroe de esa clase y nivel con lo que lleve (con el árbol abierto o lo que se diga). */
function heroe(cls: ClassId, lvl: number, kit?: Kit, arbol: ArbolState = LIBRE, i = 0) {
  const h = generateHero(new Rng(`4d-${cls}-${i}`), `${cls}-${i}`, { rank: 1, tab: 2, cls });
  h.lvl = lvl;
  h.traits = h.traits.filter((x) => x.id !== 'cobarde');
  return heroUnit({ ...h, fila: 'delante', ...(kit ? { kit } : {}) }, { arbol });
}

const pelea = (hs: Unit[], foe: FoeId = 'lobos', seed = 's', diff = 12, n = 1) => {
  const st = setupCombat(seed, 'bestia', hs, packUnits('bestia', diff, n, 0, { foe }));
  for (const u of st.units) u.hp = u.max *= 20;
  return new Combat(st, [], false);
};

/** Lo lanza ya (ranura `r`) y juega hasta que sale; lo que pasó desde entonces. */
function lanza(c: Combat, h: FightUnit, r: 1 | 2 = 1, to?: string) {
  if (r === 1) h.charge = 0;
  else h.charge2 = 0;
  const n = c.events.length;
  expect(c.order({ who: h.id, kind: 'skill', r, ...(to ? { to } : {}) })).toBe(true);
  while (!c.result && !c.events.slice(n).some((e) => e.kind === 'skill' && e.from === h.id))
    c.tick();
  return c.events.slice(n);
}

describe('lo nuevo del motor (4d, con Beta)', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  it('Trampa y Barrera empiezan cargadas', () => {
    expect(ATAQUES.trampa.cargado).toBe(true);
    expect(ATAQUES.barrera.cargado).toBe(true);
    const u = heroe('explorador', 5, { ataque: 'trampa' });
    expect(u.charge).toBe(0);
    expect(heroe('explorador', 5).charge).toBeGreaterThan(0);
  });

  it('la segunda ranura: su botón, su recarga y sale lo suyo', () => {
    const u = heroe('guerrero', 15, { ataque: 'golpe_brutal', ataque2: 'desgarro' });
    expect(u.ability).toBe('golpe_brutal');
    expect(u.ability2).toBe('desgarro');
    expect(abilityOf(u, 2)).toBe('desgarro');
    const c = pelea([u]);
    const h = c.heroes()[0]!;
    expect(c.choices(h.id).ataque2?.id).toBe('desgarro');
    const ev = lanza(c, h, 2);
    expect(ev.find((e) => e.kind === 'skill')).toMatchObject({ skill: 'desgarro' });
    expect(c.foes().some((f) => f.bleed)).toBe(true);
    // La primera sigue a lo suyo.
    expect(h.charge2).toBeGreaterThan(0);
    expect(c.choices(h.id).ataque2?.ready).toBe(false);
  });

  it('una mejora: más cifra y menos recarga', () => {
    const st = inv('guerrero', 'tajo', 'romper', 'desgarro', 'mejora_golpe_brutal');
    const con = heroe('guerrero', 10, { rama: 'rompedor' }, st);
    const sin = heroe('guerrero', 9, { rama: 'rompedor' }, st);
    expect(con.mejoras).toEqual(['golpe_brutal']);
    expect(sin.mejoras).toBeUndefined();
    const golpe = (u: Unit) => {
      const c = pelea([u], 'lobos', 'mej');
      const h = c.heroes()[0]!;
      const to = c.foes()[0]!;
      to.def = 0;
      const hp = to.hp;
      lanza(c, h, 1, to.id);
      return { dmg: hp - to.hp, charge: h.charge! };
    };
    const a = golpe(con);
    const b = golpe(sin);
    expect(a.dmg).toBeGreaterThan(b.dmg * 1.1);
    expect(a.charge).toBeLessThan(b.charge);
    expect(b.charge - a.charge).toBeCloseTo(MEJORA.recarga, 0);
  });

  it('Embestida: aturde 1 s; con escudo, 1,5 s', () => {
    for (const escudo of [false, true]) {
      const u = heroe('guerrero', 8, { ataque: 'escudazo' });
      if (escudo) u.escudo = true;
      else delete u.escudo;
      const c = pelea([u], 'lobos', `emb${escudo}`);
      const h = c.heroes()[0]!;
      const to = c.foes()[0]!;
      lanza(c, h, 1, to.id);
      expect(to.stun ?? 0).toBeGreaterThan(escudo ? 1.1 : 0.5);
      expect(to.stun ?? 0).toBeLessThanOrEqual(escudo ? 1.5 : 1);
    }
  });

  it('Danza de hojas: a todos los de la segunda línea', () => {
    const c = pelea([heroe('picaro', 8, { ataque: 'danza' })], 'saqueadores', 'danza', 12, 3);
    const h = c.heroes()[0]!;
    for (const f of c.foes().slice(1)) f.row = 1;
    const ev = lanza(c, h);
    const segunda = c.foes().filter((f) => (f.row ?? 0) >= 1);
    expect(segunda.length).toBeGreaterThan(0);
    const dados = new Set(ev.flatMap((e) => (e.kind === 'hit' && e.from === h.id ? [e.to] : [])));
    for (const f of segunda) expect(dados.has(f.id), f.id).toBe(true);
  });

  it('Levantar: solo con alguien caído; lo levanta con un cuarto', () => {
    const cl = heroe('clerigo', 15, { ataque: 'levantar' });
    const c = pelea([cl, heroe('guerrero', 5, undefined, LIBRE, 1)], 'lobos', 'lev');
    const [h, g] = c.heroes() as unknown as [FightUnit, FightUnit];
    h.charge = 0;
    expect(c.choices(h.id).ataque?.ready).toBe(false);
    g.hp = 0;
    expect(c.choices(h.id).ataque?.ready).toBe(true);
    const ev = lanza(c, h);
    expect(alive(g)).toBe(true);
    expect(g.hp).toBe(Math.max(1, Math.round(g.max * 0.25)));
    expect(ev.some((e) => e.kind === 'raise')).toBe(true);
  });

  it('Muro de llamas: para la carga y el que cargaba se quema', () => {
    const c = pelea(
      [heroe('mago', 12, { respuesta: 'muro_llamas' }), heroe('guerrero', 5, undefined, LIBRE, 1)],
      'jabali_monte',
      'llamas',
      8,
    );
    const m = c.heroes()[0]!;
    while (!c.result) {
      const f = c.foes().find((x) => x.intent?.move === 'carga');
      if (f && c.choices(m.id).respuesta?.para.includes(f.id)) {
        expect(c.order({ who: m.id, kind: 'respond' })).toBe(true);
        expect(f.intent).toBeUndefined();
        expect(f.burn?.left).toBeGreaterThan(0);
        return;
      }
      c.tick();
    }
    throw new Error('sin carga');
  });
});
