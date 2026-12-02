import { describe, expect, it } from 'vitest';
import { newGame, nextPayment } from '../core/game';
import { nextEvent, weekOf } from './calendar';

describe('el calendario de la barra', () => {
  it('siete días desde hoy, con el pago en su día y lo que caduca la víspera de irse', () => {
    const s = newGame('semana');
    const pay = nextPayment(s)!;
    s.day = pay.day - 2;
    s.quests[0]!.expires = 1;
    const w = weekOf(s);
    expect(w.map((d) => d.day)).toEqual([0, 1, 2, 3, 4, 5, 6].map((i) => s.day + i));
    expect(w[2]!.items.some((i) => i.icon === 'coin')).toBe(true);
    expect(w[0]!.items.find((i) => i.icon === 'tablon')?.go).toEqual({ quest: s.quests[0]!.id });
    expect(nextEvent(w, s.day)?.in).toBe(0);
  });

  it('el asalto avisado sale la noche de antes, en malo', () => {
    const s = newGame('asalto');
    s.raid = { day: s.day + 2, band: 'Los del Cuervo', strength: 3, warned: true };
    const w = weekOf(s);
    const raid = w[1]!.items.find((i) => i.icon === 'flag');
    expect(raid?.k).toBe('bad');
    expect(nextEvent(w, s.day)?.bad).toBe(true);
  });
});
