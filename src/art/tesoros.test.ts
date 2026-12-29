import { describe, expect, it } from 'vitest';
import { TREASURES, keepsake } from '../data/items';
import { tesoroIcon, tesoroId } from './tesoros';

describe('los dibujos de los tesoros', () => {
  it('cada tesoro del juego tiene el suyo, y lo de partidas viejas un saquito', () => {
    const ids = [keepsake('a', 1), ...TREASURES].map(tesoroId);
    expect(ids).not.toContain('saco');
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(tesoroIcon(id).w).toBe(16);
    expect(tesoroId({ name: 'Anillo' })).toBe('saco');
  });
});
