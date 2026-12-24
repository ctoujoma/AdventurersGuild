import { expect, it } from 'vitest';
import { pasoTira } from './gente';

it('en la tira, la pelea avanza sin saltos y acaba con su hora', () => {
  for (const T of [25, 60, 110]) {
    let antes = -1;
    for (let t = 0; t <= 12; t += 0.05) {
      const { ct } = pasoTira(t, T);
      expect(ct).toBeGreaterThan(antes);
      antes = ct;
    }
    expect(pasoTira(0, T).ct).toBe(0);
    expect(pasoTira(12, T).ct).toBeCloseTo(T);
  }
});
