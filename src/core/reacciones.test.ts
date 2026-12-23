import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FoeId } from '../data/enemigos';
import { LIBRE } from './arboles';
import { RESPUESTA, RESPUESTAS, type RespuestaId } from './clases';
import { Combat, heroUnit, packUnits, setupCombat } from './combat';
import { ABILITIES, type FightUnit } from './fight';
import { generateHero } from './generate';
import { setBeta } from './motor/beta';
import type { MoveId } from './movimientos';
import type { ClassId } from './party';
import { Rng } from './rng';

/** Las reacciones de 4c en el motor: cada una para lo de su color y da su extra. */

const heroe = (cls: ClassId, r: RespuestaId, i = 0) => {
  const h = generateHero(new Rng(`r4c-${cls}-${i}`), `${cls}-${i}`, { rank: 1, tab: 2, cls });
  h.lvl = 15;
  h.traits = h.traits.filter((x) => x.id !== 'cobarde');
  return heroUnit({ ...h, fila: 'delante', kit: { respuesta: r } }, { arbol: LIBRE });
};

/** Una pelea a mano (la IA no responde por los que tocas) contra uno de esa ficha. */
const pelea = (hs: ReturnType<typeof heroe>[], foe: FoeId, seed = 's', diff = 10) =>
  new Combat(setupCombat(seed, 'bestia', hs, packUnits('bestia', diff, 1, 0, { foe })), [], false);

/** Avanza hasta que un enemigo avisa de `move` contra lo que puede parar `h` y para. */
function para(c: Combat, h: FightUnit, move: MoveId): FightUnit {
  while (!c.result) {
    const f = c.foes().find((x) => x.intent?.move === move);
    if (f && c.choices(h.id).respuesta?.para.includes(f.id)) {
      expect(c.order({ who: h.id, kind: 'respond' })).toBe(true);
      expect(f.intent).toBeUndefined();
      return f;
    }
    c.tick();
  }
  throw new Error(`sin ${move}`);
}

describe('las reacciones de 4c (con Beta)', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  it('lleva la que se elige, también las nuevas de su clase', () => {
    expect(heroe('guerrero', 'romper').response).toBe('romper');
    expect(RESPUESTAS.romper.color).toBe('morado');
  });

  it('Romper ataduras: se suelta del agarre y aturde al que lo agarraba', () => {
    const c = pelea([heroe('guerrero', 'romper')], 'ahogado_suelto', 'rom');
    const g = c.heroes()[0]!;
    const f = para(c, g, 'agarre');
    expect(f.stun).toBe(RESPUESTA.aturde);
    expect(g.held ?? 0).toBe(0);
    expect(c.events.at(-1)).toMatchObject({ kind: 'answer', by: 'romper', color: 'morado' });
  });

  it('Escapista: queda oculto; Liberar: protege de lo morado', () => {
    const c = pelea([heroe('picaro', 'escapista')], 'ahogado_suelto', 'esc');
    const p = c.heroes()[0]!;
    para(c, p, 'agarre');
    expect(p.ef?.oculto).toBe(RESPUESTA.oculto);
    const l = pelea([heroe('clerigo', 'liberar')], 'ahogado_suelto', 'lib');
    const cl = l.heroes()[0]!;
    para(l, cl, 'agarre');
    expect(cl.ef?.inmuneMorado).toBe(RESPUESTA.inmune);
  });

  it('Desviar: para el tiro y también el siguiente de ese enemigo', () => {
    const c = pelea([heroe('guerrero', 'desviar'), heroe('mago', 'parpadeo', 1)], 'trasgos', 'des');
    const g = c.heroes()[0]!;
    const f = para(c, g, 'tiro');
    expect(f.desviaPor).toBe(g.id);
    const n = c.events.filter((e) => e.kind === 'answer' && e.by === 'desviar').length;
    while (!c.result && !f.slots!.some((s) => s.used > 0) && f.ef?.desvia) c.tick();
    const desviados = c.events.filter((e) => e.kind === 'answer' && e.by === 'desviar').length;
    // O le llegó el siguiente tiro (y lo paró) o se le pasó el rato.
    expect(desviados > n || !f.ef?.desvia).toBe(true);
  });

  it('Silencio: corta la cura y no puede usar nada amarillo un rato', () => {
    const c = pelea(
      [heroe('clerigo', 'silencio'), heroe('guerrero', 'muro', 1)],
      'trol',
      'sil',
      12,
    );
    const cl = c.heroes()[0]!;
    const trol = para(c, cl, 'cura');
    expect(trol.ef?.silencio).toBe(RESPUESTA.silencio);
    const n = c.events.length;
    for (let k = 0; k < 60 && !c.result; k++) c.tick();
    expect(
      c.events.slice(n).some((e) => e.kind === 'intent' && e.from === trol.id && e.move === 'cura'),
    ).toBe(false);
  });

  it('Zancadilla: le roba vida', () => {
    const c = pelea(
      [heroe('picaro', 'zancadilla'), heroe('guerrero', 'muro', 1)],
      'trol',
      'zan',
      12,
    );
    const p = c.heroes()[0]!;
    const hp = c.foes()[0]!.hp;
    const trol = para(c, p, 'cura');
    expect(trol.hp).toBeLessThan(hp);
  });

  it('Muro: el que barre pega al guerrero un rato; Égida cura a todos', () => {
    const c = pelea([heroe('guerrero', 'muro'), heroe('mago', 'parpadeo', 1)], 'gigante', 'mur');
    const g = c.heroes()[0]!;
    const f = para(c, g, 'barrido');
    expect(f.provocadoPor).toBe(g.id);
    const e = pelea([heroe('clerigo', 'egida'), heroe('guerrero', 'muro', 1)], 'gigante', 'egi');
    const cl = e.heroes()[0]!;
    for (const h of e.heroes()) h.hp = Math.round(h.max / 2);
    para(e, cl, 'barrido');
    const curas = e.events.filter((x) => x.kind === 'heal' && x.from === cl.id);
    expect(curas.length).toBe(2);
  });

  it('Antídoto: inmune a lo verde (el veneno ya no le entra)', () => {
    const c = pelea([heroe('picaro', 'antidoto')], 'culebra', 'ant', 30);
    const p = c.heroes()[0]!;
    para(c, p, 'veneno');
    expect(p.ef?.inmuneVerde).toBe(RESPUESTA.inmune);
    expect(p.poison).toBeUndefined();
  });

  it('Rodar: recarga de golpe la mitad de su especial', () => {
    const c = pelea([heroe('explorador', 'rodar')], 'trasgos', 'rod');
    const e = c.heroes()[0]!;
    while (!c.result && !c.foes().some((x) => x.intent?.move === 'tiro')) c.tick();
    e.charge = ABILITIES[e.ability!].every;
    const antes = e.charge;
    para(c, e, 'tiro');
    expect(e.charge).toBeCloseTo(antes - ABILITIES[e.ability!].every * RESPUESTA.rodar, 5);
  });

  it('Paso atrás: su siguiente disparo, crítico', () => {
    const c = pelea([heroe('explorador', 'paso_atras')], 'jabali_monte', 'pas', 8);
    const e = c.heroes()[0]!;
    para(c, e, 'carga');
    expect(e.counter).toBe(true);
    while (!c.result && !c.events.some((x) => x.kind === 'hit' && x.from === e.id && x.crit))
      c.tick();
    expect(e.counter).toBe(false);
  });

  it('Arremeter solo para a los que alcanza (llegar atrás es cosa del pícaro)', () => {
    const c = pelea([heroe('guerrero', 'arremeter')], 'trol', 'arr', 12);
    const g = c.heroes()[0]!;
    const trol = para(c, g, 'cura');
    expect(trol.stun).toBe(RESPUESTA.aturde);
  });
});
