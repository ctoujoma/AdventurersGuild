import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { CombatEvent } from '../core/combat';
import { setBeta } from '../core/motor/beta';
import { Impact } from './impact';
import { sonidoPelea } from './sonPelea';

describe('lo que suena y pesa una pelea', () => {
  beforeEach(() => setBeta(true));
  afterEach(() => setBeta(false));

  /** Lo que se oye y lo que tiembla con estos sucesos (los de id `h…`, del jugador). */
  const oye = (es: readonly CombatEvent[]) => {
    const out: string[] = [];
    const impact = new Impact(true);
    impact.blow = (k) => void out.push(`*${k}`);
    const suena = sonidoPelea(
      impact,
      (id) => id.startsWith('h'),
      (n) => out.push(n),
    );
    es.forEach(suena);
    return out;
  };
  const hit = (from: string, to: string, step: number, crit = false): CombatEvent =>
    ({ kind: 'hit', from, to, amount: 9, dealt: 9, crit, step }) as CombatEvent;

  it('el crítico y el golpe fuerte del enemigo tiemblan; los demás, solo la pausa', () => {
    expect(oye([hit('h0', 'e0', 1), hit('h0', 'e0', 2, true)])).toEqual([
      'hit',
      '*golpe',
      'zap',
      '*critico',
    ]);
    const fuerte: CombatEvent = { kind: 'special', from: 'e0', covered: false, step: 3 };
    expect(oye([fuerte, hit('e0', 'h0', 3), hit('h0', 'e0', 3), hit('e0', 'h0', 4)])).toEqual([
      'hit',
      '*fuerte',
      'hit',
      '*golpe',
      'hit',
      '*golpe',
    ]);
  });

  it('parar suena del color de lo parado y pesa; limpiar a varios a la vez suena una vez', () => {
    const para = { kind: 'answer', from: 'h0', to: 'e0', by: 'desviar', color: 'naranja', step: 1 };
    expect(oye([para as CombatEvent])).toEqual(['para_naranja', '*parado']);
    const limpia = (to: string, step: number): CombatEvent => ({
      kind: 'purge',
      from: 'h0',
      to,
      step,
    });
    expect(oye([limpia('h0', 1), limpia('h1', 1), limpia('h1', 2)])).toEqual([
      'para_verde',
      'para_verde',
    ]);
  });

  it('en un duelo, el especial que carga el otro avisa; el tuyo, no', () => {
    const carga = (from: string): CombatEvent => ({
      kind: 'carga',
      from,
      skill: 'rayo',
      warn: 1,
      step: 1,
    });
    expect(oye([carga('h0')])).toEqual([]);
    expect(oye([carga('e0')])).toEqual(['swing']);
  });
});
