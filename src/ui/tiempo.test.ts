import { describe, expect, it } from 'vitest';
import { timeLeft } from './tiempo';

describe('timeLeft', () => {
  it('va de 5 en 5 minutos, redondeando hacia arriba', () => {
    expect(timeLeft(0)).toBe('5 min');
    expect(timeLeft(0.3)).toBe('20 min');
    expect(timeLeft(1)).toBe('1 h');
    expect(timeLeft(2.55)).toBe('2 h 35 min');
  });
});
