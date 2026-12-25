import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { peleaMontada, type HeroeMano, type Montaje } from './campo';
import { COLOR_ESPECIAL, type AtaqueId } from './clases';
import { Combat, type CombatEvent } from './combat';
import { setBeta } from './motor/beta';
import type { MoveId } from './movimientos';

beforeAll(() => setBeta(true));
afterAll(() => setBeta(false));

const MANO: HeroeMano[] = [
  { cls: 'guerrero', lvl: 12, ataque: 'golpe_brutal' },
  { cls: 'picaro', lvl: 12, ataque: 'punalada' },
  { cls: 'mago', lvl: 12, ataque: 'bola' },
  { cls: 'clerigo', lvl: 12, ataque: 'castigo' },
];
/** Una pelea del Campo, con todos aguantando y los héroes sin reacción (para que nada se pare). */
function pelea(m: Partial<Montaje>, media = false) {
  const f = peleaMontada(
    {
      pelea: { kind: 'jefe', boss: 'bestia' },
      grupo: 'mano',
      mano: MANO,
      lvl: null,
      hora: null,
      tiempo: null,
      semilla: 'rep',
      aguante: 'todos',
      ...m,
    },
    null,
  );
  for (const u of f.sim!.setup.units) {
    if (u.side === 'h') u.response = undefined;
    else if (media) u.hp = u.max * 0.51;
  }
  const c = new Combat(f.sim!.setup);
  while (!c.result && c.t < 70) c.tick();
  return c;
}
const exp = (heading: 'bosque' | 'sierra', foe: number) =>
  ({ pelea: { kind: 'expedicion', heading, foe, dist: 6, roll: 0.5 } }) as Partial<Montaje>;
const suelta = (c: Combat, move: MoveId) =>
  c.events.filter((e) => e.kind === 'unleash' && e.move === move) as Extract<
    CombatEvent,
    { kind: 'unleash' }
  >[];
const deja = (c: Combat, que: string) => c.events.filter((e) => e.kind === 'deja' && e.que === que);

describe('los movimientos nuevos de los enemigos (2b)', () => {
  it('el Pisotón aturde a los de delante', () => {
    const c = pelea(exp('sierra', 3));
    expect(suelta(c, 'pisoton').length).toBeGreaterThan(0);
    const tocados = deja(c, 'aturdido').map((e) => (e.kind === 'deja' ? e.to : ''));
    expect(tocados.length).toBeGreaterThan(0);
    // (El mago, que no se acerca, nunca; el clérigo, solo cuando está pegando delante.)
    expect(tocados).not.toContain('mano-2');
  });

  it('el Desgarro deja sangrando', () => {
    const c = pelea(exp('bosque', 3));
    expect(suelta(c, 'desgarro').length).toBeGreaterThan(0);
    expect(deja(c, 'sangra').length).toBeGreaterThan(0);
  });

  it('la Maldición deja sin especiales mientras dura', () => {
    const c = pelea({ pelea: { kind: 'jefe', boss: 'reina' } }, true);
    const xs = deja(c, 'maldito');
    expect(xs.length).toBeGreaterThan(0);
    for (const e of xs) {
      if (e.kind !== 'deja') continue;
      const hasta = e.step * 0.1 + e.s;
      const lanza = c.events.some(
        (x) =>
          x.kind === 'carga' && x.from === e.to && x.step > e.step && x.step * 0.1 < hasta - 0.2,
      );
      expect(lanza).toBe(false);
    }
  });

  it('la carga del jabalí de ceniza va a los de detrás', () => {
    const c = pelea({ pelea: { kind: 'jefe', boss: 'jabali' } });
    const cargas = suelta(c, 'carga');
    expect(cargas.length).toBeGreaterThan(0);
    for (const e of cargas) expect(c.unit(e.to[0]!)!.row).toBeGreaterThan(0);
  });
});

describe('los enemigos que responden (prototipo)', () => {
  const parados = (c: Combat) => c.events.filter((e) => e.kind === 'replica' && !e.listo);

  it('sin pedirlo, nadie responde', () => {
    expect(pelea({}).events.some((e) => e.kind === 'replica')).toBe(false);
  });

  it('para un especial de sus colores: el héroe lo pierde y queda aturdido', () => {
    const c = pelea({ replica: 'jefe' });
    const xs = parados(c);
    expect(xs.length).toBeGreaterThan(0);
    for (const e of xs) {
      if (e.kind !== 'replica') continue;
      const perdido = c.events.find((x) => x.kind === 'lost' && x.step === e.step);
      expect(perdido?.kind === 'lost' && perdido.from).toBe(e.to);
      if (perdido?.kind === 'lost') expect(COLOR_ESPECIAL[perdido.skill as AtaqueId]).toBe(e.color);
      expect(c.foes()[0]!.replica!.colores).toContain(e.color);
    }
  });
});
