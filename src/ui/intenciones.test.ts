import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ATK_ICON, FAMILY_HEX, ICONS, RESP_ICON, iconCells, intentIcon } from '../art/intenciones';
import { RESPUESTAS, type RespuestaId } from '../core/clases';
import { Combat, foeUnits, heroUnit, packUnits, setupCombat } from '../core/combat';
import { newGame } from '../core/game';
import { setBeta } from '../core/motor/beta';
import { MOVES, type MoveId } from '../core/movimientos';
import { choiceRings, planIntents, progOf, type Body } from '../world/intenciones';
import { actsOf, autoNow, phaseView, yaEnCola } from './intenciones';
import { mandoDe } from './MandosEscena';
import { ringLit } from './PixIcon';

/** Una pelea de los dos héroes de una partida nueva contra un enemigo de esa ficha. */
function contra(foe: string, seed = 'i') {
  const s = newGame(seed);
  return new Combat(
    setupCombat(
      seed,
      'bestia',
      s.heroes.map((h) => heroUnit(h)),
      packUnits('bestia', 10, 1, 0, { foe: foe as never }),
    ),
  );
}

const body = (id: string, x: number): Body => ({ id, x, feet: 50, top: 23, half: 6 });

describe('los iconos de las intenciones (T3.3)', () => {
  it('cada movimiento, ataque y respuesta tiene su icono, todos de filas iguales', () => {
    for (const id of Object.keys(MOVES))
      expect(ICONS[intentIcon({ move: id as MoveId })]).toBeDefined();
    for (const id of [...Object.values(ATK_ICON), ...Object.values(RESP_ICON)])
      expect(ICONS[id]).toBeDefined();
    for (const id of Object.keys(ICONS) as (keyof typeof ICONS)[]) {
      const { w, h, at } = iconCells(id);
      expect(
        ICONS[id].every((r) => r.length === w),
        id,
      ).toBe(true);
      let lleno = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (at(x, y)) lleno++;
      expect(lleno, id).toBeGreaterThan(0);
    }
  });

  it('cada habilidad tiene el suyo, y cabe en su medalla', () => {
    for (const M of [ATK_ICON, RESP_ICON]) {
      const xs = Object.values(M);
      expect(new Set(xs).size).toBe(xs.length);
      for (const id of xs) {
        const { w, h } = iconCells(id);
        expect(Math.max(w, h), id).toBeLessThanOrEqual(9);
      }
    }
  });

  it('el anillo de 8 trozos se apaga según pasa la cuenta', () => {
    expect(ringLit(1)).toBe(8);
    expect(ringLit(0.5)).toBe(4);
    expect(ringLit(0)).toBe(0);
  });
});

describe('los botones y la escena (T3.3)', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  it('las marcas de fase del jefe, y la chapa «fase 2» al pasar', () => {
    const s = newGame('f');
    const c = new Combat(
      setupCombat(
        'f',
        'bestia',
        s.heroes.map((h) => heroUnit(h)),
        foeUnits('bestia', 6, 3),
      ),
    );
    const jefe = c.foes()[0]!;
    expect(phaseView(jefe)?.marks.length).toBeGreaterThan(0);
    expect(phaseView(jefe)?.badge).toBeUndefined();
    while (!c.result && !c.events.some((e) => e.kind === 'phase')) c.tick();
    expect(phaseView(jefe)?.badge).toBeDefined();
  });

  it('la marca «Auto», solo en las respuestas que no lanzó el jugador', () => {
    const ev = [
      { kind: 'respond', from: 'h1', t: 1 },
      { kind: 'respond', from: 'h2', t: 1 },
    ];
    const set = autoNow(
      ev,
      1.5,
      (e) => e.t,
      (id) => id === 'h2',
    );
    expect([...set]).toEqual(['h1']);
  });

  it('dos botones por héroe (ataque y respuesta), con el color de lo que para', () => {
    const c = contra('jabali_monte');
    while (!c.result && !c.foes()[0]!.intent) c.tick();
    const h = c.heroes().find((u) => c.choices(u.id).respuesta)!;
    const acts = actsOf(h, c.choices(h.id), c.foes());
    expect(acts.map((a) => a.kind)).toEqual(['ataque', 'respuesta']);
    const r = acts[1]!;
    expect(r.color).toBe(FAMILY_HEX[r.fam!]);
    expect(r.quien).toBe(RESPUESTAS[r.id as RespuestaId].quien);
    // Con un segundo especial (4d, desde el 15), tres: el segundo, debajo del primero.
    h.ability2 = 'golpe_brutal';
    h.charge2 = 0;
    const tres = actsOf(h, c.choices(h.id), c.foes());
    expect(tres.map((a) => a.kind)).toEqual(['ataque', 'ataque2', 'respuesta']);
    expect(tres[1]).toMatchObject({ id: 'golpe_brutal' });
  });

  it('en la escena, solo las dos más próximas; la carga, línea al blanco y su diana', () => {
    const mk = (move: MoveId, left: number, to: string[]) => ({
      move,
      to,
      left,
      warn: MOVES[move].warn,
    });
    const heroes = [body('h1', 20), body('h2', 40)];
    const plan = planIntents(
      [
        { body: body('f1', 100), intent: mk('carga', 2, ['h1']) },
        { body: body('f2', 120), intent: mk('barrido', 1, ['h1', 'h2']) },
        { body: body('f3', 140), intent: mk('carga', 3, ['h2']) },
      ],
      heroes,
    );
    expect(plan.shown.map((s) => s.body.id)).toEqual(['f2', 'f1']);
    expect(plan.tele.some((t) => t.k === 'linea')).toBe(true);
    expect(plan.aimed.map((b) => b.id)).toEqual(['h1']);
    expect(progOf({ left: 0, warn: 2 })).toBe(1);
  });

  it('al tocar a un héroe, los aros bajo sus blancos posibles', () => {
    const r = choiceRings(
      {
        respuesta: {
          id: 'interponerse',
          ready: true,
          charge: 1,
          para: ['f1'],
          to: ['h2'],
        },
      } as never,
      () => ({ move: 'carga', to: ['h2'], left: 1, warn: 2 }),
    );
    expect(r.ids).toEqual(['h2']);
    expect(r.color).toBe(FAMILY_HEX.rojo);
  });
});

describe('el botón del héroe', () => {
  it('lo que está en cola se sabe por la pelea de ahora: insistir no lo quita', () => {
    const c = contra('jabali');
    const h = c.heroes()[0]!;
    expect(yaEnCola(c.unit(h.id), { kind: 'ataque' })).toBe(false);
    expect(c.order({ kind: 'cola', who: h.id, act: 'ataque' })).toBe(true);
    expect(yaEnCola(c.unit(h.id), { kind: 'ataque' })).toBe(true);
    expect(yaEnCola(c.unit(h.id), { kind: 'respuesta' })).toBe(false);
  });

  it('entre uno que recarga y otro que ahora no sirve, el que recarga', () => {
    const acts = [
      { kind: 'ataque', id: 'levantar', ready: false, why: 'nadie', charge: 1 },
      { kind: 'ataque2', id: 'bola', ready: false, why: 'recarga', charge: 0.2 },
    ] as never;
    expect(mandoDe({ acts, lanza: undefined })?.id).toBe('bola');
  });
});
