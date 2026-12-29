import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ROOMS } from '../data/rooms';

describe('miniaturas de la hoja de obras', () => {
  it('cada sala tiene la suya (tools/shots/miniaturas.py)', () => {
    for (const type of Object.keys(ROOMS))
      expect(existsSync(`src/assets/miniaturas/${type}.png`), type).toBe(true);
  });
});
