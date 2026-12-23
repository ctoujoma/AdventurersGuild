import { afterEach, describe, expect, it } from 'vitest';
import { frameGate, setFpsCap } from './frames';

/** Cuántos se pintan en 10 segundos en una pantalla de `hz`, con algo de baile en la hora. */
function painted(hz: number): number {
  const gate = frameGate();
  let n = 0;
  for (let i = 0; i < hz * 10; i++) if (gate(5000 + (i * 1000) / hz + Math.sin(i * 7) * 0.3)) n++;
  return n / 10;
}

afterEach(() => setFpsCap(60));

describe('límite de fotogramas', () => {
  it('60: igual en una pantalla de 60 y sin pasarse en las rápidas', () => {
    expect(painted(60)).toBe(60);
    expect(painted(59.94)).toBeGreaterThan(59.5);
    for (const hz of [90, 120, 144]) {
      expect(painted(hz), `${hz} Hz`).toBeGreaterThan(55);
      expect(painted(hz), `${hz} Hz`).toBeLessThan(64);
    }
  });

  it('30: la mitad', () => {
    setFpsCap(30);
    for (const hz of [60, 90, 120]) {
      expect(painted(hz), `${hz} Hz`).toBeGreaterThan(28);
      expect(painted(hz), `${hz} Hz`).toBeLessThan(32);
    }
  });

  it('un móvil que no llega pinta todos los que puede', () => {
    expect(painted(25)).toBe(25);
  });
});
