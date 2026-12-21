import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { BOSSES } from '../data/bosses';
import { FOES } from '../data/enemigos';
import { t } from '../textos';
import {
  CLASES,
  PASIVA,
  RESPUESTA,
  RESPUESTAS,
  TACTICAS,
  abanico,
  kitDe,
  type RespuestaId,
} from './clases';
import { Combat, foeUnits, heroUnit, packUnits, runCombat, setupCombat } from './combat';
import { Fight, alive, stops, type FightEvent, type FightUnit } from './fight';
import { generateHero } from './generate';
import { setBeta } from './motor/beta';
import { MOVES, type MoveId } from './movimientos';
import type { ClassId } from './party';
import { Rng } from './rng';

/**
 * Un grupo de esas clases (nivel 5), con la ficha del motor nuevo. `delante`: todos en la línea de
 * delante (T4.4; si no, la fila de serie de cada clase).
 */
const grupo = (cls: ClassId[], seed = 'g', delante = false) =>
  cls.map((c, i) => {
    const h = generateHero(new Rng(`${seed}-${i}`), `${c}-${i}`, { rank: 1, tab: 2, cls: c });
    h.lvl = 5;
    if (delante) h.traits = h.traits.filter((t) => t.id !== 'cobarde');
    return heroUnit(delante ? { ...h, fila: 'delante' } : h);
  });

/** Una pelea de ese grupo contra uno de esa ficha (como los de las expediciones). */
const contra = (cls: ClassId[], foe: keyof typeof FOES, diff = 8, seed = 'c', delante = false) =>
  setupCombat(seed, 'bestia', grupo(cls, seed, delante), packUnits('bestia', diff, 1, 0, { foe }));

/** Avanza hasta que un enemigo avisa de ese movimiento (o acaba). */
/** Juega hasta que el héroe suelta su especial (desde 4b, avisa antes de salir). */
function suelta(c: Combat, id: string): void {
  const n = c.events.length;
  while (!c.result && !c.events.slice(n).some((e) => e.kind === 'skill' && e.from === id)) c.tick();
}

function hasta(c: Combat, move: MoveId): FightUnit | undefined {
  while (!c.result) {
    const f = c.foes().find((x) => x.intent?.move === move);
    if (f) return f;
    c.tick();
  }
  return undefined;
}

/** Las respuestas de salida (las de T4.5 hacen lo de una de ellas: `como`). */
const RESPS = (Object.keys(RESPUESTAS) as RespuestaId[]).filter((r) => !RESPUESTAS[r].como);

describe('cada clase en tres capas (T3.2)', () => {
  it('cada clase tiene su pasiva y, de salida, un ataque y una respuesta', () => {
    const want: Record<ClassId, [string, string, string]> = {
      guerrero: ['aguanta', 'provocar', 'interponerse'],
      picaro: ['esquiva', 'punalada', 'esquivar'],
      mago: ['area', 'bola', 'escudo_arcano'],
      clerigo: ['cura', 'curar', 'purificar'],
      explorador: ['lejos', 'andanada', 'tiro_certero'],
    };
    for (const [cls, [p, a, r]] of Object.entries(want) as [ClassId, string[]][]) {
      expect(kitDe(cls, 1)).toEqual({ pasiva: p, ataque: a, respuesta: r });
      expect(abanico(cls, 1)).toEqual({ ataques: [a], respuestas: [r] });
      expect(TACTICAS[cls].some((x) => x.usa === 'respuesta')).toBe(true);
    }
  });

  it('el abanico se abre con el nivel y lo elegido solo vale si está abierto (CB9)', () => {
    expect(abanico('guerrero', 0)).toEqual({ ataques: [], respuestas: [] });
    // Algo que no tiene: lleva lo primero de su clase.
    expect(kitDe('mago', 10, { respuesta: 'interponerse' }).respuesta).toBe('escudo_arcano');
    expect(kitDe('mago', 10, { respuesta: 'escudo_arcano' }).respuesta).toBe('escudo_arcano');
  });

  it('sus textos existen (pasivas, ataques, respuestas y el interruptor «Auto»)', () => {
    for (const c of Object.values(CLASES)) {
      expect(t(`peleas.pasivas.${c.pasiva}.nombre`)).not.toContain('peleas.');
      for (const a of c.ataques) expect(t(`peleas.ataques.${a.id}`)).not.toContain('peleas.');
      for (const r of c.respuestas) {
        expect(t(`peleas.respuestas.${r.id}.nombre`)).not.toContain('peleas.');
        expect(t(`peleas.respuestas.${r.id}.texto`)).not.toContain('peleas.');
      }
    }
    expect(t('peleas.respuestas.interponerse.nombre')).toBe('Interponerse');
    expect(t('peleas.auto.marca')).toBe('Auto');
  });

  it('qué para qué, por colores (maquetas de T3.3 aprobadas)', () => {
    const para = (m: MoveId) => RESPS.filter((r) => stops(r, m));
    expect(para('carga')).toEqual(['interponerse', 'esquivar']);
    expect(para('agarre')).toEqual(['interponerse', 'esquivar']);
    expect(para('tiro')).toEqual(['interponerse', 'esquivar']);
    expect(para('barrido')).toEqual(['escudo_arcano']);
    for (const m of ['conjuro', 'cura', 'invocar'] as const)
      expect(para(m)).toEqual(['tiro_certero']);
    expect(para('veneno')).toEqual(['purificar']);
    expect(para('huir')).toEqual(['tiro_certero']);
    expect(para('furia')).toEqual([]);
    expect(para('golpe')).toEqual([]);
    // Los ataques que también responden: la Puñalada corta; la Bola rompe la barrera.
    expect(MOVES.conjuro.corta).toContain('punalada');
    expect(MOVES.barrera.rompe).toContain('bola');
  });
});

describe('las peleas con clases (solo con Beta)', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  it('cada héroe lleva su respuesta y su pasiva', () => {
    const [g, p, m, c, e] = grupo(['guerrero', 'picaro', 'mago', 'clerigo', 'explorador']);
    expect([g, p, m, c, e].map((u) => u!.response)).toEqual([
      'interponerse',
      'esquivar',
      'escudo_arcano',
      'purificar',
      'tiro_certero',
    ]);
    expect(g!.shield).toBeCloseTo(PASIVA.aguanta);
    expect(p!.dodge).toBeGreaterThan(m!.dodge! + PASIVA.esquiva / 2);
    expect(m!.splash).toBe(PASIVA.area);
    expect(c!.care).toBe(PASIVA.cura);
    expect(e!.sure).toBe(true);
    expect(g!.rcharge).toBe(0);
  });

  it('sin rombo de crítico ni «¡Cubríos!» (CB7): los héroes no meten críticos sin contraataque', () => {
    for (const seed of ['a', 'b', 'c']) {
      const c = new Combat(
        setupCombat(seed, 'bestia', grupo(['picaro', 'picaro'], seed), foeUnits('bestia', 8, 2)),
      );
      c.run();
      expect(c.events.some((e) => e.kind === 'chance')).toBe(false);
      const crits = c.events.filter(
        (e) => e.kind === 'hit' && e.crit && c.unit(e.from)?.side === 'h',
      );
      expect(crits.every((e) => e.kind === 'hit' && e.counter)).toBe(true);
    }
  });

  it('Interponerse: el guerrero se queda la carga que iba a otro; rota, aturdido y contraataque', () => {
    let done = false;
    for (const seed of ['i1', 'i2', 'i3', 'i4', 'i5', 'i6']) {
      // (Los dos delante: a la maga, detrás, no le llegan las cargas; T4.4.)
      const c = new Combat(contra(['guerrero', 'mago'], 'jabali_monte', 8, seed, true), [], false);
      const foe = hasta(c, 'carga');
      if (!foe) continue;
      const g = c.heroes()[0]!;
      if (foe.intent!.to[0] === g.id) continue;
      const before = c.heroes()[1]!.hp;
      expect(c.choices(g.id).respuesta).toMatchObject({ ready: true, para: [foe.id] });
      expect(c.order({ who: g.id, kind: 'respond' })).toBe(true);
      expect(foe.intent).toBeUndefined();
      expect(foe.stun).toBe(RESPUESTA.stun);
      expect(g.counter).toBe(true);
      expect(c.events).toContainEqual(
        expect.objectContaining({
          kind: 'answer',
          from: g.id,
          to: foe.id,
          move: 'carga',
          by: 'interponerse',
        }),
      );
      expect(c.heroes()[1]!.hp).toBe(before);
      expect(c.touched(g.id)).toBe(true);
      // Su respuesta, a recargar.
      expect(c.choices(g.id).respuesta).toMatchObject({ ready: false, why: 'recarga' });
      // El siguiente golpe del guerrero, crítico (contraataque) y sin fallar.
      while (!c.result && !c.events.some((e) => e.kind === 'hit' && e.from === g.id && e.counter))
        c.tick();
      expect(g.counter).toBe(false);
      done = true;
      break;
    }
    expect(done).toBe(true);
  });

  it('el Escudo arcano deja en poco el golpe a todos', () => {
    const hurt = (respond: boolean) => {
      const c = new Combat(contra(['mago', 'guerrero'], 'gigante', 10, 'esc'), [], false);
      const foe = hasta(c, 'barrido')!;
      const m = c.heroes()[0]!;
      const hp = c.heroes().reduce((a, h) => a + h.hp, 0);
      if (respond) expect(c.order({ who: m.id, kind: 'respond' })).toBe(true);
      else
        while (!c.result && !c.events.some((e) => e.kind === 'unleash' && e.from === foe.id))
          c.tick();
      return hp - c.heroes().reduce((a, h) => a + h.hp, 0);
    };
    expect(hurt(true)).toBeLessThan(hurt(false) * 0.5);
  });

  it('la Puñalada contra el que se cura la corta; la Bola de fuego rompe la barrera', () => {
    const c = new Combat(contra(['picaro', 'guerrero'], 'trol', 12, 'p1'), [], false);
    const trol = hasta(c, 'cura')!;
    const p = c.heroes()[0]!;
    p.charge = 0;
    expect(c.order({ who: p.id, kind: 'skill', to: trol.id })).toBe(true);
    suelta(c, p.id);
    expect(trol.intent).toBeUndefined();
    expect(c.events).toContainEqual(
      expect.objectContaining({ kind: 'answer', move: 'cura', by: 'punalada' }),
    );
    expect(p.counter).toBe(true);

    const g = new Combat(contra(['mago', 'guerrero'], 'golem', 15, 'b1'), [], false);
    const golem = g.foes()[0]!;
    while (!g.result && !golem.barrier) g.tick();
    const m = g.heroes()[0]!;
    m.charge = 0;
    expect(g.order({ who: m.id, kind: 'skill' })).toBe(true);
    suelta(g, m.id);
    expect(golem.barrier).toBe(0);
    expect(g.events).toContainEqual(
      expect.objectContaining({ kind: 'answer', move: 'barrera', by: 'bola' }),
    );
  });

  it('Purificar quita el veneno y, una vez por pelea, levanta a un caído', () => {
    const c = new Combat(contra(['clerigo', 'guerrero'], 'culebra', 30, 'v'), [], false);
    const [cl, g] = c.heroes() as unknown as [FightUnit, FightUnit];
    while (!c.result && !g.poison && !cl.poison) c.tick();
    cl.rcharge = 0;
    expect(c.order({ who: cl.id, kind: 'respond' })).toBe(true);
    expect(g.poison ?? cl.poison).toBeUndefined();
    expect(c.events.some((e) => e.kind === 'purge')).toBe(true);
    // Uno en el suelo: lo levanta, solo una vez.
    g.hp = 0;
    cl.rcharge = 0;
    expect(c.choices(cl.id).respuesta!.to).toEqual([g.id]);
    expect(c.order({ who: cl.id, kind: 'respond' })).toBe(true);
    expect(alive(g)).toBe(true);
    expect(c.events.at(-1)).toMatchObject({ kind: 'raise', from: cl.id, to: g.id });
    g.hp = 0;
    cl.rcharge = 0;
    expect(c.order({ who: cl.id, kind: 'respond' })).toBe(false);
  });

  it('Esquivar sin nada delante anula el próximo golpe y deja el contraataque', () => {
    const c = new Combat(contra(['picaro'], 'lobos', 6, 'e1'), [], false);
    const p = c.heroes()[0]!;
    expect(c.order({ who: p.id, kind: 'respond' })).toBe(true);
    expect(p.evade).toBe(RESPUESTA.evade);
    const n = c.events.length;
    // (El primer golpe que le llega; el viaje del lobo, T4.4, no cuenta.)
    const golpe = (e: FightEvent) => (e.kind === 'hit' || e.kind === 'miss') && e.to === p.id;
    while (!c.result && !c.events.slice(n).some(golpe)) c.tick();
    const e = c.events.slice(n).find(golpe)!;
    expect(e).toMatchObject({ kind: 'miss', dodge: true });
    expect(p.counter).toBe(true);
  });

  it('el Tiro certero marca y para al que huye con el botín', () => {
    class Mini extends Fight<FightUnit, { step: number; who: string; kind: 'respond' }, boolean> {
      readonly log: FightEvent[] = [];
      tick(): void {
        this.playOrders();
        for (const u of this.units) if (alive(u)) this.act(u);
        if (!this.units.some((u) => u.side === 'e' && alive(u))) this.result = true;
        this.step++;
      }
      protected foesOf(u: FightUnit) {
        return this.units.filter((f) => f.side !== u.side && alive(f));
      }
      protected alliesOf(u: FightUnit) {
        return this.units.filter((f) => f.side === u.side && alive(f));
      }
      protected heroPick(_u: FightUnit, foes: FightUnit[]) {
        return foes[0]!;
      }
      protected emit(e: FightEvent): void {
        this.log.push(e);
      }
      protected override loot(): number {
        return 10;
      }
    }
    const u = (id: string, side: 'h' | 'e', more: Partial<FightUnit>): FightUnit => ({
      id,
      side,
      hp: 500,
      max: 500,
      atk: 1,
      def: 0,
      every: 1.4,
      cool: 1,
      ...more,
    });
    const f = new Mini(
      [u('h', 'h', { response: 'tiro_certero', rcharge: 0 }), u('b', 'e', { foe: 'ganzua' })],
      new Rng('marca'),
      [],
      false,
    );
    const b = f.units[1]!;
    while (!b.intent) f.tick();
    expect(b.intent.move).toBe('huir');
    expect(f.order({ who: 'h', kind: 'respond' })).toBe(true);
    expect(b.intent).toBeUndefined();
    expect(b.marked).toBe(RESPUESTA.markFor);
    expect(f.log.some((e) => e.kind === 'answer' && e.by === 'marcar')).toBe(true);
    expect(f.log.some((e) => e.kind === 'flee')).toBe(false);
  });

  it('la IA responde a veces y tarde; el héroe que tocas ya no lo lleva la IA', () => {
    let ai = 0;
    let early = 0;
    for (const seed of ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8']) {
      const c = new Combat(contra(['mago', 'guerrero'], 'gigante', 10, seed));
      const seen = new Map<string, number>();
      while (!c.result) {
        c.tick();
        for (const e of c.events.filter((x) => x.step === c.step - 1)) {
          if (e.kind === 'intent') seen.set(e.from, e.step);
          if (e.kind === 'answer') {
            ai++;
            const at = seen.get(e.to)!;
            if ((e.step - at) * 0.1 < MOVES.barrido.warn - 0.7) early++;
          }
        }
      }
    }
    expect(ai).toBeGreaterThan(0);
    expect(early).toBe(0);
    // Tocado: su ataque ya no sale solo.
    const c = new Combat(contra(['picaro', 'guerrero'], 'lobos', 30, 't'), [], false);
    const p = c.heroes()[0]!;
    p.charge = 0;
    expect(c.order({ who: p.id, kind: 'skill' })).toBe(true);
    for (let i = 0; i < 200 && !c.result; i++) c.tick();
    expect(c.events.filter((e) => e.kind === 'skill' && e.from === p.id)).toHaveLength(1);
  });

  it('repetida con sus órdenes (respuestas y ataques a un blanco), sale igual', () => {
    const st = contra(['picaro', 'mago', 'clerigo'], 'trol', 12, 'rep');
    const live = new Combat(st, [], false);
    while (!live.result) {
      for (const h of live.heroes()) {
        const ch = live.choices(h.id);
        if (ch.respuesta?.ready && ch.respuesta.para.length)
          live.order({ who: h.id, kind: 'respond' });
        if (ch.ataque?.ready && live.step % 7 === 0)
          live.order({ who: h.id, kind: 'skill', to: ch.ataque.to[0]! });
      }
      live.tick();
    }
    expect(live.orders.length).toBeGreaterThan(0);
    const again = new Combat(st, live.orders, false);
    expect(again.run()).toEqual(live.result);
    expect(again.events).toEqual(live.events);
    expect(runCombat(st, live.orders)).toEqual(live.result);
  });

  it('Invocar: si no hay caídos, trae uno nuevo (con tope); si hay, levanta al mismo', () => {
    // Héroes que aguantan mucho y apenas pegan: la Reina no pasa de fase y llama una y otra vez.
    const hs = grupo(['guerrero', 'clerigo'], 'inv').map((h) => ({ ...h, max: 9000, atk: 0.1 }));
    const c = new Combat(setupCombat('inv', 'reina', hs, foeUnits('reina', 10, 3)));
    for (let i = 0; i < 700; i++) c.tick();
    const summons = c.events.filter((e) => e.kind === 'summon');
    const born = summons.filter((e) => e.kind === 'summon' && e.nuevo);
    expect(born).toHaveLength(2);
    for (const e of born) if (e.kind === 'summon') expect(c.unit(e.to)?.kind).toBe('esbirro');
    expect(c.foes().filter((f) => f.kind === 'esbirro')).toHaveLength(BOSSES.reina.minions + 2);
    // Con uno caído, lo levanta (el mismo).
    const dead = c.foes().find((f) => f.kind === 'esbirro')!;
    dead.hp = 0;
    const reina = c.foes()[0]!;
    reina.slots![1]!.used = 0;
    const n = c.events.length;
    for (let i = 0; i < 400 && !alive(dead); i++) c.tick();
    const again = c.events.slice(n).filter((e) => e.kind === 'summon');
    expect(again).toEqual([expect.objectContaining({ to: dead.id })]);
    expect(again[0]).not.toHaveProperty('nuevo');
    expect(alive(dead)).toBe(true);
  });

  it('IA justa: responder solo cambia esa intención (hasta esa orden, todo igual)', () => {
    const st = contra(['mago', 'guerrero'], 'gigante', 10, 'justa');
    const idle = new Combat(st, [], false);
    idle.run();
    const c = new Combat(st, [], false);
    let at = -1;
    while (!c.result) {
      if (at < 0 && c.order({ who: c.heroes()[0]!.id, kind: 'respond' })) at = c.step;
      c.tick();
    }
    expect(at).toBeGreaterThanOrEqual(0);
    const before = (es: typeof c.events) => es.filter((e) => e.step < at);
    expect(before(c.events)).toEqual(before(idle.events));
  });

  it('responder a tiempo no gana menos que dejarlo a la IA', () => {
    let ia = 0;
    let bien = 0;
    for (let k = 0; k < 30; k++) {
      const st = setupCombat(
        `t${k}`,
        'bestia',
        grupo(['guerrero', 'mago', 'clerigo'], `t${k}`),
        foeUnits('bestia', 24, 3),
      );
      if (runCombat(st).won) ia++;
      const c = new Combat(st, [], false);
      while (!c.result) {
        for (const h of c.heroes()) {
          const r = c.choices(h.id).respuesta;
          if (r?.ready && (r.para.length || (r.id === 'purificar' && r.to.length)))
            c.order({ who: h.id, kind: 'respond' });
          const a = c.choices(h.id).ataque;
          if (a?.ready && (h.readyFor ?? 0) >= 0.5) c.order({ who: h.id, kind: 'skill' });
        }
        c.tick();
      }
      if (c.result.won) bien++;
    }
    expect(bien).toBeGreaterThan(ia);
  });
});
