import { describe, expect, it } from 'vitest';
import { haloDe, halosDe } from './halo';

const de = (id: string, color?: string) => ({
  id,
  ...(color ? { escudo: [color, 'jarra'] as const } : {}),
});

describe('el color de cada visita', () => {
  it('es el de su escudo, y no hay dos iguales a la vez', () => {
    const h = halosDe([de('ana', 'mar'), de('leo', 'mar'), de('eva')]);
    expect(h.get('ana')).toBe(haloDe(['mar', 'jarra']));
    expect(new Set(h.values()).size).toBe(3);
    const todos = halosDe(Array.from({ length: 8 }, (_, i) => de(`x${i}`, 'vino')));
    expect(new Set(todos.values()).size).toBe(8);
  });

  it('nadie cambia de color porque se vaya otro', () => {
    const antes = halosDe([de('ana', 'mar'), de('leo', 'mar')]);
    const luego = halosDe([de('leo', 'mar'), de('eva', 'mar')], antes);
    expect(luego.get('leo')).toBe(antes.get('leo'));
    expect(luego.get('eva')).toBe(haloDe(['mar', 'jarra']));
  });
});
