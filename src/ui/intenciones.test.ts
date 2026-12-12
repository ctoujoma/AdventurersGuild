import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ATK_ICON, FAMILY_HEX, ICONS, RESP_ICON, iconCells, intentIcon } from '../art/intenciones';
import { Combat, foeUnits, heroUnit, packUnits, setupCombat } from '../core/combat';
import { STEP, type FightEvent } from '../core/fight';
import { newGame } from '../core/game';
import { setBeta } from '../core/motor/beta';
import { MOVES, type MoveId } from '../core/movimientos';
import { choiceRings, planIntents, progOf, type Body } from '../world/intenciones';
import {
  BROKEN_FOR,
  actsOf,
  autoNow,
  brokenNow,
  byStep,
  intentView,
  phaseView,
  targetedBy,
} from './intenciones';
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

  it('el anillo de 8 trozos se apaga según pasa la cuenta', () => {
    expect(ringLit(1)).toBe(8);
    expect(ringLit(0.5)).toBe(4);
    expect(ringLit(0)).toBe(0);
  });
});

describe('la intención en la barra y en la escena (T3.3)', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  it('la carga del jabalí: icono, color, a por quién y los segundos', () => {
    const c = contra('jabali_monte');
    while (!c.result && !c.foes()[0]!.intent) c.tick();
    const foe = c.foes()[0]!;
    const v = intentView(foe, (id) => c.units.find((u) => u.id === id)!.name)!;
    expect(v.fam).toBe('uno');
    expect(v.color).toBe(FAMILY_HEX.uno);
    expect(v.icon).toBe('carga');
    expect(v.secs).toBeGreaterThan(0);
    expect(v.frac).toBeGreaterThan(0.9);
    // Su blanco lleva la chapa en la tarjeta.
    expect(targetedBy(c.foes()).get(foe.intent!.to[0]!)?.fam).toBe('uno');
  });

  it('sin intención, el golpe de siempre (gris y sin anillo); los héroes, nada', () => {
    const c = contra('jabali_monte');
    const foe = c.foes()[0]!;
    expect(intentView(foe, () => 'x')?.plain).toBe(true);
    expect(intentView(c.heroes()[0]!, () => 'x')).toBeUndefined();
  });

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

  it('la intención rota se ve un rato con cómo se rompió', () => {
    const ev = [
      {
        kind: 'answer',
        from: 'h1',
        to: 'f1',
        move: 'carga',
        by: 'interponerse',
        stun: 0,
        step: 10,
      },
    ] as unknown as (FightEvent & { step: number })[];
    const at = byStep(STEP);
    expect(brokenNow(ev, 10 * STEP + 0.5, at).get('f1')?.how).toBe('parada');
    expect(brokenNow(ev, 10 * STEP + BROKEN_FOR + 0.5, at).size).toBe(0);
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
    expect(r.color).toBe(FAMILY_HEX.uno);
  });
});
