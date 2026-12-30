import { describe, expect, it } from 'vitest';
import { FEW_LIGHTS, pocasLuces } from './gl';

const foco = (id: string, sala: number, r: number, power = 1, fire = false) => ({
  id,
  zone: [sala * 400, 0, sala * 400 + 380, 100] as const,
  r,
  power,
  fire,
});

describe('luces del modo rendimiento', () => {
  it('deja las que más alumbran de cada sala, en su orden, y ninguna sala a oscuras', () => {
    const focos = [
      foco('vela', 1, 34, 0.5),
      foco('araña', 1, 342, 1.4),
      foco('sola', 2, 30, 0.3),
      foco('ventana 1', 1, 95, 1.3),
      foco('ventana 2', 1, 95, 1.3),
      foco('hogar', 1, 145, 0.8, true),
      foco('ventana 3', 1, 95, 1.3),
    ];
    const quedan = pocasLuces(focos).map((f) => f.id);
    expect(quedan).toEqual(['araña', 'sola', 'ventana 1', 'hogar']);
    expect(quedan.length).toBe(FEW_LIGHTS + 1);
  });
});
