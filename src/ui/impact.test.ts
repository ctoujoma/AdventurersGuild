import { describe, expect, it } from 'vitest';
import { Impact, PAUSE, SHAKE, SLOW } from './impact';

/** Avanza `secs` de reloj en fotogramas de 1/100 s y devuelve lo que avanzó la escena. */
const run = (i: Impact, secs: number) => {
  let out = 0;
  for (let k = 0; k < Math.round(secs * 100); k++) out += i.step(0.01);
  return out;
};

describe('Impact: el golpe', () => {
  it('cada golpe para la escena 70 ms; sin temblor si es uno normal', () => {
    const i = new Impact(false);
    i.blow('golpe');
    expect(i.shake).toEqual({ x: 0, y: 0 });
    expect(run(i, 0.2)).toBeCloseTo(0.2 - PAUSE, 5);
  });

  it('el crítico tiembla y deja de temblar al rato', () => {
    const i = new Impact(false);
    i.blow('critico');
    i.step(0.01);
    expect(Math.abs(i.shake.x)).toBeGreaterThan(0);
    run(i, SHAKE.dur);
    expect(i.shake).toEqual({ x: 0, y: 0 });
  });

  it('a ×2, la pausa dura la mitad y la escena va al doble', () => {
    const i = new Impact(false);
    i.speed = 2;
    i.blow('golpe');
    expect(run(i, 0.2)).toBeCloseTo((0.2 - PAUSE / 2) * 2, 5);
  });

  it('el final va a ×0,3 durante 0,8 s, se acerca y luego queda asentado', () => {
    const i = new Impact(false);
    i.finale({ x: 1, y: 2 });
    expect(i.ended).toBe(true);
    expect(i.settled).toBe(false);
    const moved = run(i, SLOW.dur);
    expect(moved).toBeCloseTo((SLOW.dur - PAUSE) * SLOW.k, 2);
    expect(i.settled).toBe(true);
    expect(i.zoom).toBeCloseTo(SLOW.zoom);
    expect(i.bands).toBe(1);
    // Después, a su ritmo.
    expect(run(i, 0.1)).toBeCloseTo(0.1, 5);
  });

  it('con menos movimiento, sin temblor ni acercamiento (la pausa y la cámara lenta, sí)', () => {
    const i = new Impact(true);
    i.finale(null);
    i.step(0.01);
    expect(i.shake).toEqual({ x: 0, y: 0 });
    run(i, 1);
    expect(i.zoom).toBe(1);
    expect(i.settled).toBe(true);
  });

  it('saltar lo deja acabado y sin esperas', () => {
    const i = new Impact(false);
    i.finale(null);
    i.skip();
    expect(i.settled).toBe(true);
    expect(i.step(0.1)).toBeCloseTo(0.1);
  });
});
