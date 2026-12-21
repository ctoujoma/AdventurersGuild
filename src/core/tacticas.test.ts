import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  ABRE,
  ATAQUES,
  CLASES,
  MAX_REGLAS,
  NUEVAS,
  NUEVOS,
  RESPUESTAS,
  TACTICAS,
  abanico,
  claseDe,
  kitDe,
  limpiaKit,
  reglasDeSerie,
  tacticasDe,
  type Tactica,
} from './clases';
import { Combat, heroUnit, packUnits, setupCombat } from './combat';
import { ABILITIES, stops } from './fight';
import { generateHero } from './generate';
import { setBeta } from './motor/beta';
import { MOVES, type MoveId } from './movimientos';
import type { ClassId } from './party';
import type { FoeId } from '../data/enemigos';
import { Rng } from './rng';
import { t } from '../textos';

const CLS = Object.keys(CLASES) as ClassId[];

/** Un héroe de esa clase y nivel, con lo que lleve (ataque, respuesta, tácticas). */
const heroe = (cls: ClassId, lvl: number, i = 0, kit?: Parameters<typeof limpiaKit>[1]) => {
  const h = generateHero(new Rng(`t45-${cls}-${i}`), `${cls}-${i}`, { rank: 1, tab: 2, cls });
  h.lvl = lvl;
  h.traits = h.traits.filter((x) => x.id !== 'cobarde');
  return heroUnit({ ...h, fila: 'delante', ...(kit ? { kit } : {}) });
};

const montaje = (heroes: ReturnType<typeof heroe>[], foe: FoeId, diff = 10, seed = 's') =>
  setupCombat(seed, 'bestia', heroes, packUnits('bestia', diff, 1, 0, { foe }));
const pelea = (...a: Parameters<typeof montaje>) => new Combat(montaje(...a), [], false);

describe('el abanico de cada clase (T4.5)', () => {
  it('3 ataques y 3 respuestas por clase, que se abren a los niveles de ABRE', () => {
    for (const c of CLS) {
      expect(CLASES[c].ataques.map((a) => a.nivel)).toEqual([...ABRE]);
      expect(CLASES[c].respuestas.map((a) => a.nivel)).toEqual([...ABRE]);
      expect(abanico(c, ABRE[1]).ataques).toHaveLength(2);
      expect(abanico(c, 15).respuestas).toHaveLength(3);
    }
  });

  it('cada ataque y respuesta es de una sola clase, con sus textos', () => {
    const atk = CLS.flatMap((c) => CLASES[c].ataques.map((a) => a.id));
    // Los nuevos de 4b (solo en el Campo, `NUEVOS`), con su clase.
    const nuevos = Object.keys(NUEVOS) as (keyof typeof NUEVOS)[];
    expect(nuevos.filter((a) => atk.includes(a))).toEqual([]);
    const res = CLS.flatMap((c) => CLASES[c].respuestas.map((a) => a.id));
    expect(new Set(atk).size).toBe(15);
    expect(new Set(res).size).toBe(15);
    expect([...atk, ...nuevos].sort()).toEqual(Object.keys(ATAQUES).sort());
    // Y las nuevas de 4c (también solo en el Campo, `NUEVAS`).
    const nuevas = Object.keys(NUEVAS) as (keyof typeof NUEVAS)[];
    expect(nuevas.filter((r) => res.includes(r))).toEqual([]);
    expect([...res, ...nuevas].sort()).toEqual(Object.keys(RESPUESTAS).sort());
    for (const r of nuevas) expect(claseDe(r)).toBe(NUEVAS[r]);
    for (const a of [...atk, ...nuevos]) {
      expect(ABILITIES[a].every).toBe(ATAQUES[a].every);
      expect(t(`peleas.habilidades.${a}.nombre`)).not.toContain('peleas.');
      expect(t(`peleas.ataques.${a}`)).not.toContain('peleas.');
    }
  });

  it('cada reacción para algo de su color (4c)', () => {
    const movs = Object.keys(MOVES) as MoveId[];
    for (const r of Object.keys(RESPUESTAS) as (keyof typeof RESPUESTAS)[]) {
      for (const m of movs)
        if (stops(r, m) && m !== 'huir') expect(MOVES[m].family).toBe(RESPUESTAS[r].color);
      expect(
        movs.some((m) => stops(r, m)),
        r,
      ).toBe(true);
    }
    // Las nuevas se eligen en el Campo a cualquier nivel (solo las de su clase).
    expect(kitDe('guerrero', 1, { respuesta: 'romper' }).respuesta).toBe('romper');
    expect(kitDe('mago', 1, { respuesta: 'romper' }).respuesta).toBe('escudo_arcano');
  });

  it('lo elegido solo vale si está abierto; lo guardado se limpia', () => {
    expect(kitDe('mago', 3, { ataque: 'rayo' }).ataque).toBe('bola');
    expect(kitDe('mago', 4, { ataque: 'rayo' }).ataque).toBe('rayo');
    expect(limpiaKit({ cls: 'mago', lvl: 4 }, { ataque: 'barrera' })).toBeUndefined();
    expect(limpiaKit({ cls: 'mago', lvl: 9 }, { ataque: 'barrera', respuesta: 'muro' })).toEqual({
      ataque: 'barrera',
    });
    const muchas: Tactica[] = Array.from({ length: 6 }, () => ({
      usa: 'ataque',
      cuando: { si: 'listo' },
    }));
    expect(limpiaKit({ cls: 'mago', lvl: 1 }, { tacticas: muchas })!.tacticas).toHaveLength(
      MAX_REGLAS,
    );
    // «Caído» ya no existe (4c: levantar pasa a los árboles): fuera, la de una partida vieja.
    expect(
      limpiaKit(
        { cls: 'mago', lvl: 1 },
        { tacticas: [{ usa: 'respuesta', cuando: { si: 'caido' } } as unknown as Tactica] },
      )!.tacticas,
    ).toEqual([]);
  });

  it('las de serie, con el ataque de salida, son las de TACTICAS; las que cuidan, cuando alguno baja', () => {
    for (const c of CLS) {
      expect(reglasDeSerie(c)).toEqual(TACTICAS[c]);
      expect(tacticasDe(c, 1)).toEqual(TACTICAS[c]);
    }
    expect(reglasDeSerie('clerigo', 'castigo')[0]!.cuando).toEqual({ si: 'listo' });
    expect(reglasDeSerie('mago', 'barrera')[0]!.cuando).toEqual({ si: 'aliado_bajo', bajo: 0.6 });
  });
});

describe('las tácticas en la pelea (T4.5, con Beta)', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  it('el héroe pelea con lo que lleva y con sus tácticas', () => {
    const tacticas: Tactica[] = [{ usa: 'respuesta', cuando: { si: 'yo_bajo', bajo: 0.5 } }];
    const u = heroe('picaro', 10, 0, { ataque: 'golpe_bajo', respuesta: 'zancadilla', tacticas });
    expect(u.ability).toBe('golpe_bajo');
    expect(u.response).toBe('zancadilla');
    expect(u.tactics).toEqual(tacticas);
    // Sin nada: lo de serie, como siempre.
    expect(heroe('picaro', 10).tactics).toEqual(TACTICAS.picaro);
  });

  it('los ataques nuevos hacen lo suyo (aturdir, marcar, veneno, área, barrera, curar a todos)', () => {
    const lanza = (cls: ClassId, ataque: keyof typeof ATAQUES, otro: ClassId = 'guerrero') => {
      const c = pelea([heroe(cls, 15, 0, { ataque }), heroe(otro, 15, 1)], 'lobos', 30, ataque);
      const h = c.heroes()[0]!;
      h.charge = 0;
      for (const x of c.heroes()) x.hp = Math.round(x.max * 0.4);
      expect(c.order({ who: h.id, kind: 'skill' })).toBe(true);
      // Desde 4b avisa antes de salir: hasta que lo suelta.
      while (!c.result && !c.events.some((e) => e.kind === 'skill' && e.from === h.id)) c.tick();
      return { c, h };
    };
    {
      const { c, h } = lanza('guerrero', 'escudazo');
      expect(c.unit(h.target ?? '')?.stun ?? c.foes().find((f) => f.stun)?.stun).toBeGreaterThan(0);
    }
    expect(
      lanza('picaro', 'golpe_bajo')
        .c.foes()
        .some((f) => (f.marked ?? 0) > 0),
    ).toBe(true);
    expect(
      lanza('picaro', 'hoja_veneno')
        .c.foes()
        .some((f) => f.poison),
    ).toBe(true);
    expect(
      lanza('explorador', 'trampa')
        .c.foes()
        .some((f) => (f.stun ?? 0) >= 2),
    ).toBe(true);
    {
      const { c, h } = lanza('explorador', 'lluvia');
      const hit = new Set(
        c.events.flatMap((e) => (e.kind === 'hit' && e.from === h.id ? [e.to] : [])),
      );
      expect(hit.size).toBe(c.foes().length);
    }
    {
      const { c } = lanza('mago', 'barrera');
      expect(c.heroes().some((h) => (h.barrier ?? 0) > 0)).toBe(true);
    }
    {
      const { c } = lanza('clerigo', 'bendicion');
      expect(c.events.filter((e) => e.kind === 'heal')).toHaveLength(2);
    }
  });

  it('en cola: sale sola en cuanto se puede; otra vez, se quita', () => {
    const st = montaje([heroe('picaro', 5), heroe('guerrero', 5, 1)], 'lobos', 30, 'cola');
    const c = new Combat(structuredClone(st), [], false);
    const p = c.heroes()[0]!;
    expect(c.choices(p.id).ataque).toMatchObject({ ready: false, why: 'recarga' });
    expect(c.order({ who: p.id, kind: 'cola', act: 'ataque' })).toBe(true);
    expect(p.qAtaque).toBe('');
    expect(c.touched(p.id)).toBe(true);
    // Otra vez: fuera de la cola.
    expect(c.order({ who: p.id, kind: 'cola', act: 'ataque' })).toBe(true);
    expect(p.qAtaque).toBeUndefined();
    const to = c.foes().at(-1)!.id;
    c.order({ who: p.id, kind: 'cola', act: 'ataque', to });
    while (!c.result && !c.events.some((e) => e.kind === 'skill' && e.from === p.id)) c.tick();
    expect(p.qAtaque).toBeUndefined();
    // Contra el que se eligió (y sin esperar: en cuanto estuvo lista).
    expect(p.target).toBe(to);
    expect(p.readyFor).toBe(0);
    // Repetida con sus órdenes, sale igual.
    const again = new Combat(st, c.orders, false);
    while (again.step < c.step) again.tick();
    expect(again.events).toEqual(c.events);
  });

  it('la respuesta en cola (la pausa del principio): para lo primero que pueda', () => {
    const c = pelea([heroe('mago', 5), heroe('guerrero', 5, 1)], 'gigante', 10, 'colar');
    const m = c.heroes()[0]!;
    expect(c.order({ who: m.id, kind: 'cola', act: 'respuesta' })).toBe(true);
    while (!c.result && !c.events.some((e) => e.kind === 'answer' && e.from === m.id)) c.tick();
    expect(c.events).toContainEqual(expect.objectContaining({ kind: 'answer', from: m.id }));
    expect(m.qRespuesta).toBeUndefined();
  });

  it('condiciones nuevas: «si su vida baja de…» con la respuesta (sin aviso, solo las verdes)', () => {
    const tacticas: Tactica[] = [
      { usa: 'respuesta', cuando: { si: 'yo_bajo', bajo: 0.5 } },
      { usa: 'ataque', cuando: { si: 'enemigos', n: 99 } },
    ];
    // Esquivar sin nada que parar: la IA nunca la gasta en falso (4c).
    const c = pelea([heroe('picaro', 5, 0, { tacticas })], 'lobos', 30, 'yo');
    const p = c.heroes()[0]!;
    p.hp = Math.round(p.max * 0.3);
    for (let k = 0; k < 5; k++) c.tick();
    expect(c.events.some((e) => e.kind === 'respond' && e.from === p.id)).toBe(false);
    while (!c.result) c.tick();
    expect(c.events.some((e) => e.kind === 'skill' && e.from === p.id)).toBe(false);
    // El Antídoto (verde): con poca vida y envenenado, se lo quita.
    const v = pelea(
      [heroe('picaro', 15, 0, { respuesta: 'antidoto', tacticas })],
      'lobos',
      30,
      'yo2',
    );
    const q = v.heroes()[0]!;
    q.poison = { dmg: 50, left: 6, from: v.foes()[0]!.id, acc: 0 };
    v.tick();
    expect(v.events.some((e) => e.kind === 'respond' && e.from === q.id)).toBe(false);
    q.hp = Math.round(q.max * 0.3);
    v.tick();
    expect(v.events.some((e) => e.kind === 'respond' && e.from === q.id)).toBe(true);
    expect(q.poison).toBeUndefined();
  });

  it('«si tiene delante a un jefe»: solo contra jefes, y va contra él', () => {
    const tacticas: Tactica[] = [{ usa: 'ataque', cuando: { si: 'jefe' } }];
    const sin = pelea([heroe('picaro', 5, 0, { tacticas })], 'lobos', 30, 'j');
    while (!sin.result) sin.tick();
    expect(sin.events.some((e) => e.kind === 'skill')).toBe(false);
  });
});
