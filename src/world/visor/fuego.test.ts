import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { dragonaArt, dragonaCenizaArt, sierpeArt } from '../../art/expFoes';
import type { CombatEvent } from '../../core/combat';
import { setBeta } from '../../core/motor/beta';
import { climaFase, conTormenta, invocado } from './cielo-fase';
import { climaTormenta } from './tiempo';
import type { MarchNow } from './marcha';
import { Guion } from './replay';

const guion = () => {
  const g = new Guion(0.1, ['h'], [{ id: 'e', max: 100 }], 1);
  const da = (s: number, e: object) => g.feed({ ...e, step: Math.round(s * 10) } as CombatEvent);
  return { g, da, h: g.script.heroes[0]!, e: g.script.foes[0]! };
};
const m = (o: object) => ({ mode: 'fight', ...o }) as unknown as MarchNow;

describe('arder y los cielos de los jefes (Beta)', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  it('arde lo que dura la quemadura, y otra la alarga', () => {
    const { da, e } = guion();
    da(1, { kind: 'arde', from: 'h', to: 'e', s: 4 });
    da(3, { kind: 'arde', from: 'h', to: 'e', s: 4 });
    da(20, { kind: 'arde', from: 'h', to: 'e', s: 4 });
    expect(e.arde).toEqual([
      { from: 1, to: 7 },
      { from: 20, to: 24 },
    ]);
  });

  it('se apaga al quitárselo o al caer', () => {
    const { da, h, e } = guion();
    da(1, { kind: 'arde', from: 'e', to: 'h', s: 4 });
    da(2, { kind: 'purge', from: 'h', to: 'h' });
    da(1, { kind: 'arde', from: 'h', to: 'e', s: 4 });
    da(3, { kind: 'down', from: 'h', to: 'e' });
    expect(h.arde).toEqual([{ from: 1, to: 2 }]);
    expect(e.arde).toEqual([{ from: 1, to: 3 }]);
  });

  it('lo que quita la quemadura no es un golpe: sin gesto de nadie, solo su cifra', () => {
    const { da, h, e } = guion();
    da(1, { kind: 'hit', from: 'e', to: 'h', amount: 9, dealt: 9, crit: false });
    da(2, { kind: 'hit', from: 'e', to: 'h', amount: 1, dealt: 1, crit: false, quema: true });
    expect(e.acts).toHaveLength(1);
    expect(h.taken.map((x) => !!x.quema)).toEqual([false, true]);
  });

  it('con la tormenta del guardián: se suma a la suya, y con la ceniza deja de llover', () => {
    const arena = climaTormenta('ruinas');
    const reina = conTormenta('sombra', arena);
    expect(reina.dust).toBe(arena.dust);
    expect(reina.sombra).toBeGreaterThan(0);
    expect(conTormenta('ceniza', climaTormenta('bosque')).rain).toBe(0);
  });

  it('en directo, el guardián trae su cielo; el del camino, no', () => {
    const v = (o: object) => invocado(m({ vivo: o }), 10, 12);
    expect(v({ foe: 'dragona_ceniza' })).toBe('ceniza');
    expect(v({ foe: 'guardian_nieves' })).toBe('ventisca');
    expect(v({ jefe: 'reina' })).toBe('sombra');
    expect(v({ foe: 'oso' })).toBeUndefined();
    expect(v({})).toBeUndefined();
  });

  it('solo la Dragona de Ceniza va siempre en llamas', () => {
    expect(dragonaCenizaArt().arde).toBe(true);
    expect(dragonaArt().arde).toBeUndefined();
    expect(sierpeArt().arde).toBeUndefined();
  });

  it('cada jefe trae su cielo desde que pasa de fase hasta que acaba la pelea', () => {
    expect(invocado(m({ vivo: { jefe: 'dragona' } }), 10, 9)).toBeUndefined();
    expect(invocado(m({ vivo: { jefe: 'dragona' } }), undefined, 9)).toBeUndefined();
    expect(invocado(m({ vivo: { jefe: 'dragona' } }), 10, 10)).toBe('ventisca');
    expect(invocado(m({ vivo: { jefe: 'reina' } }), 10, 12)).toBe('sombra');
    expect(invocado(m({ vivo: { jefe: 'jabali' } }), 10, 12)).toBe('ceniza');
    expect(invocado(m({ vivo: { jefe: 'bestia' } }), 10, 12)).toBeUndefined();
    const fin = { won: true, at: 11 };
    expect(invocado(m({ vivo: { jefe: 'reina', fin } }), 10, 12)).toBeUndefined();
    // La Reina no trae rayos ni hace de noche.
    expect(climaFase('sombra').storm).toBeUndefined();
  });
});
