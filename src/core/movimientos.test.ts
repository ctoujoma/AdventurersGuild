import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { BOSSES, type BossKind } from '../data/bosses';
import { FOES, foeDef, movesByPhase, phaseMarks, type FoeDef } from '../data/enemigos';
import { allRivals } from '../data/rivales';
import { t } from '../textos';
import { banditType } from './bandas';
import { assaultSetup, isLeader } from './assault';
import { Fight, alive, type FightEvent, type FightUnit } from './fight';
import {
  Combat,
  foeUnits,
  heroUnit,
  packUnits,
  RITMO,
  setupCombat,
  type CombatSetup,
} from './combat';
import { newGame } from './game';
import { setBeta } from './motor/beta';
import { MOVES, intentName, type MoveId } from './movimientos';
import { Rng } from './rng';

const DEFS = FOES as Record<string, FoeDef>;

/** Los dos héroes de una partida nueva contra unos enemigos. */
function pelea(seed: string, foes: CombatSetup['units']): CombatSetup {
  const s = newGame(seed);
  return setupCombat(
    seed,
    'bestia',
    s.heroes.map((h) => heroUnit(h)),
    foes,
  );
}

/** Una pelea con un solo enemigo de esa ficha (como uno de expedición). */
const contra = (foe: string, diff = 10, seed = 'm') =>
  pelea(seed, packUnits('bestia', diff, 1, 0, { foe: foe as keyof typeof FOES }));

describe('las fichas de los enemigos (T3.1)', () => {
  it('cada una, de 1 a 3 movimientos por fase (el golpe y hasta dos que avisan, sin contar la furia de una vez)', () => {
    for (const [id] of Object.entries(DEFS))
      for (const moves of movesByPhase(id))
        expect(moves.filter((m) => m.id !== 'furia').length, id).toBeLessThanOrEqual(2);
  });

  it('cada movimiento, con su color de R3 (aprobados en 2b; 4c)', () => {
    const color: Record<MoveId, string> = {
      golpe: 'golpe',
      tiro: 'naranja',
      carga: 'rojo',
      salto: 'rojo',
      tunel: 'rojo',
      barrido: 'azul',
      conjuro: 'naranja',
      cura: 'amarillo',
      invocar: 'amarillo',
      barrera: 'amarillo',
      veneno: 'verde',
      agarre: 'morado',
      huir: 'botin',
      furia: 'negro',
      pisoton: 'morado',
      maldicion: 'morado',
      desgarro: 'verde',
      espalda: 'rojo',
      calla: 'azul',
      remolino: 'morado',
      engulle: 'rojo',
      piara: 'rojo',
      hilos: 'morado',
      hielo: 'morado',
    };
    for (const [id, m] of Object.entries(MOVES)) {
      expect(m.family, id).toBe(color[id as MoveId]);
      if (m.family === 'golpe') expect(m.warn, id).toBe(0);
      else expect(m.warn, id).toBeGreaterThan(0);
    }
  });

  it('todos sus textos existen (movimientos, nombres propios, fases y tipos de bandido)', () => {
    for (const id of Object.keys(MOVES) as MoveId[]) {
      expect(t(`peleas.movimientos.${id}.nombre`)).not.toContain('peleas.');
      expect(t(`peleas.movimientos.${id}.texto`)).not.toContain('peleas.');
    }
    for (const [id, d] of Object.entries(DEFS)) {
      for (const moves of movesByPhase(id))
        for (const m of moves)
          expect(intentName({ move: m.id, name: m.name }), id).not.toContain('peleas.');
      for (const f of d.fases ?? [])
        expect(t(`peleas.fases.${f.name}`), id).not.toContain('peleas.');
      for (const b of d.banda ?? []) expect(foeDef(b), b).toBeTruthy();
    }
    for (const b of ['maton', 'arquero', 'ganzua', 'cabecilla'])
      expect(t(`peleas.bandidos.${b}`)).not.toContain('peleas.');
  });

  it('todos los de hoy tienen ficha: jefes, esbirros, expediciones y guardianes', () => {
    for (const b of Object.keys(BOSSES) as BossKind[]) {
      expect(foeDef(b), b).toBeTruthy();
      expect(foeDef(`esbirro_${BOSSES[b].minion}`), b).toBeTruthy();
    }
    for (const { rival } of allRivals()) {
      expect(foeDef(rival.foe), rival.foe).toBeTruthy();
      if (rival.minion) expect(foeDef(`esbirro_${rival.minion}`)).toBeTruthy();
    }
  });

  it('los jefes tienen su fase a media vida, con su marca para la barra', () => {
    for (const b of Object.keys(BOSSES)) {
      const marks = phaseMarks(b);
      expect(marks.length, b).toBeGreaterThan(0);
      expect(marks[0]!.at).toBe(0.5);
    }
    // La dragona no vuela (el usuario lo quitó: no hay arte); en la fase 2 cambia de ataques: es
    // de hielo, «¡Ventisca!» (nombres provisionales del usuario, 12 de diciembre).
    expect(phaseMarks('dragona')[0]).toEqual({ at: 0.5, name: 'ventisca' });
  });
});

describe('las peleas con fichas (solo con Beta)', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  it('sin Beta, los enemigos se montan como siempre (sin ficha, con el golpe fuerte)', () => {
    setBeta(false);
    try {
      const [jefe, esbirro] = foeUnits('ahogado', 20, 3);
      expect(jefe!.foe).toBeUndefined();
      expect(jefe!.special).toBe(8);
      expect(esbirro!.foe).toBeUndefined();
      const s = newGame('v1');
      const set = assaultSetup(s, 30, new Rng('v1'));
      expect(set.bandits.every((b) => b.foe === undefined)).toBe(true);
    } finally {
      setBeta(true);
    }
  });

  it('cada intención se ve en el estado (qué, a quién y cuánto falta) y luego se suelta', () => {
    // (Más duro, para que dure y alguna carga no la pare nadie.)
    const c = new Combat(contra('jabali_monte', 20));
    let seen = 0;
    while (!c.result && seen < 3) {
      c.tick();
      const foe = c.foes()[0]!;
      const e = c.events.at(-1);
      if (e?.kind === 'intent' && e.from === foe.id) {
        seen++;
        expect(foe.intent?.move).toBe('carga');
        expect(foe.intent!.to).toEqual(e.to);
        expect(e.to.length).toBe(1);
        expect(foe.intent!.warn).toBe(MOVES.carga.warn);
        const at = c.t;
        const n = c.events.length;
        // (Si un héroe la para, no se suelta: a por la siguiente.)
        const parada = () => c.events.slice(n).some((x) => x.kind === 'answer' && x.to === foe.id);
        while (!c.result && !parada() && !c.events.slice(n).some((x) => x.kind === 'unleash')) {
          expect(foe.intent!.left).toBeLessThanOrEqual(MOVES.carga.warn);
          c.tick();
        }
        if (c.result) break;
        if (parada()) {
          seen--;
          continue;
        }
        expect(c.t - at).toBeCloseTo(MOVES.carga.warn * RITMO, 0);
        expect(foe.intent).toBeUndefined();
      }
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('el golpe a todos avisa con su intención, sin «¡Cubríos!» (T3.2)', () => {
    const c = new Combat(pelea('cub', foeUnits('sierpe', 10, 3)));
    while (!c.result && !c.events.some((e) => e.kind === 'intent' && e.move === 'barrido'))
      c.tick();
    expect(c.result).toBeNull();
    expect(c.events.some((e) => e.kind === 'warn')).toBe(false);
    expect(c.order({ who: c.heroes()[0]!.id, kind: 'cover' })).toBe(false);
  });

  it('un jefe pasa de fase a media vida y cambia de movimientos', () => {
    const c = new Combat(pelea('fase', foeUnits('bestia', 6, 3)));
    while (!c.result && !c.events.some((e) => e.kind === 'phase')) c.tick();
    const jefe = c.foes()[0]!;
    expect(jefe.phase).toBe(1);
    expect(jefe.hp).toBeLessThanOrEqual(jefe.max * 0.5);
    expect(jefe.slots!.map((s) => s.use.id)).toEqual(['barrido', 'furia']);
  });

  it('el veneno quita poco a poco y el agarre no deja pegar', () => {
    const v = new Combat(contra('culebra', 30, 'v'));
    while (!v.result && !v.heroes().some((h) => h.poison)) v.tick();
    const h = v.heroes().find((x) => x.poison)!;
    const from = h.hp;
    for (let i = 0; i < 30 && !v.result; i++) v.tick();
    expect(h.hp).toBeLessThan(from);

    // (Que aguanten: el oso suelta antes el Zarpazo.)
    const st = contra('oso', 45, 'a');
    for (const u of st.units) u.max = u.hp *= 20;
    const a = new Combat(st);
    while (!a.result && !a.heroes().some((x) => x.held)) a.tick();
    const held = a.heroes().find((x) => x.held)!;
    const n = a.events.filter((e) => e.kind === 'hit' && e.from === held.id).length;
    for (let i = 0; i < 20 && !a.result; i++) a.tick();
    expect(a.events.filter((e) => e.kind === 'hit' && e.from === held.id).length).toBe(n);
  });

  it('la Reina levanta a los suyos que caen', () => {
    let raised = false;
    for (const seed of Array.from({ length: 40 }, (_, k) => `r${k + 1}`)) {
      const c = new Combat(pelea(seed, foeUnits('reina', 1, 3)));
      c.run();
      raised ||= c.events.some((e) => e.kind === 'summon');
    }
    expect(raised).toBe(true);
  });

  it('los bandidos van por tipos: el cabecilla primero y luego matón, arquero y ganzúa', () => {
    expect([0, 1, 2, 3, 4].map((i) => banditType(i))).toEqual([
      'cabecilla',
      'maton',
      'arquero',
      'ganzua',
      'maton',
    ]);
    const s = newGame('banda');
    const set = assaultSetup(s, 40, new Rng('banda'));
    expect(set.bandits[0]!.foe).toBe('cabecilla');
    expect(isLeader({ ...set.bandits[0]!, foe: 'cabecilla' } as never)).toBe(true);
  });

  it('las bandas de las expediciones mezclan tipos', () => {
    const us = packUnits('bestia', 20, 3, 0, { foe: 'contrabandistas' });
    expect(us.map((u) => u.foe)).toEqual(['cabecilla', 'arquero', 'maton']);
    expect(us[1]!.ranged).toBe(true);
  });

  it('la ganzúa que lleva botín avisa y se escabulle (huir)', () => {
    /** Una pelea mínima, uno contra uno, en la que el bandido lleva oro. */
    class Mini extends Fight<FightUnit, never, boolean> {
      readonly log: FightEvent[] = [];
      tick(): void {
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
    const u = (id: string, side: 'h' | 'e', foe?: string): FightUnit => ({
      id,
      side,
      hp: 500,
      max: 500,
      atk: 1,
      def: 0,
      every: 1.4,
      cool: 1,
      ...(foe ? { foe } : {}),
    });
    const f = new Mini([u('h', 'h'), u('b', 'e', 'ganzua')], new Rng('huir'), [], true);
    for (let i = 0; i < 200 && !f.result; i++) f.tick();
    expect(f.log.some((e) => e.kind === 'intent' && e.move === 'huir')).toBe(true);
    expect(f.log.some((e) => e.kind === 'flee' && e.from === 'b')).toBe(true);
    expect(f.result).toBe(true);
  });
});
