import { describe, expect, it } from 'vitest';
import { PixelBuffer } from '../../art/pixel';
import type { RaidEntry } from '../../core/model';
import { ANTES, GestosAsalto, type Figura } from './raidGestos';

const img = new PixelBuffer(20, 24);
const dibujo = { ready: img, windup: img, strike: img, up: img, thrust: img };
const sitios: Record<string, Figura> = {
  h: { x: 100, y: 50, floor: 0, suyo: true, dibujo },
  b: { x: 60, y: 50, floor: 0, suyo: false, dibujo },
};
const nuevo = (...log: unknown[]) => {
  const g = new GestosAsalto((id) => id === 'b');
  g.quienes = ['h', 'b'];
  for (const e of log) g.feed(e as RaidEntry);
  return (t: number) => g.mueve(t, (id) => sitios[id] ?? null);
};

describe('los gestos del asalto', () => {
  it('el especial se carga, sale mirando al bandido y se acaba', () => {
    const mueve = nuevo({
      t: 1,
      kind: 'carga',
      from: 'h',
      skill: 'golpe_brutal',
      to: 'b',
      warn: 2,
    });
    expect(mueve(0.5).size).toBe(0);
    expect(mueve(1.5).get('h')?.dir).toBe(-1);
    expect(mueve(3).get('h')).toBeDefined();
    expect(mueve(9).size).toBe(0);
  });

  it('si lo pierde mientras carga, no sale', () => {
    const mueve = nuevo(
      { t: 1, kind: 'carga', from: 'h', skill: 'golpe_brutal', to: 'b', warn: 2 },
      { t: 2, kind: 'lost', from: 'h', skill: 'golpe_brutal' },
    );
    expect(mueve(1.5).size).toBeGreaterThan(0);
    expect(mueve(3).size).toBe(0);
  });

  it('la reacción empieza antes de parar el golpe', () => {
    const mueve = nuevo({
      t: 5,
      kind: 'answer',
      from: 'h',
      to: 'b',
      by: 'interponerse',
      color: 'azul',
    });
    expect(mueve(5 - ANTES - 0.1).size).toBe(0);
    expect(mueve(5 - ANTES / 2).get('h')).toBeDefined();
  });
});
