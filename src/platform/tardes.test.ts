import { beforeEach, describe, expect, it, vi } from 'vitest';
import { tardes } from './tardes';

const x = { k: 'juntos', id: 'x', de: 'ana', rumbo: 'sierra', por: 'salieron' } as const;

describe('a lo que ha llegado tarde', () => {
  beforeEach(() => {
    vi.useRealTimers();
    for (const y of tardes.lista) tardes.quita(y.k, y.id);
  });

  it('se queda hasta que lo mira, uno por expedición o amigo, y caduca', () => {
    let veces = 0;
    const deja = tardes.oye(() => veces++);
    tardes.apunta(x);
    tardes.apunta({ k: 'reto', id: 'ana' });
    tardes.apunta({ k: 'reto', id: 'ana' });
    expect(tardes.lista).toHaveLength(2);
    expect(tardes.una('juntos', 'x')).toMatchObject(x);
    tardes.quita('reto', 'ana');
    expect(tardes.lista).toHaveLength(1);
    expect(veces).toBe(4);
    deja();
    vi.useFakeTimers({ now: Date.now() + 8 * 86_400_000 });
    expect(tardes.lista).toEqual([]);
  });

  it('lo que no entiende (de otra versión), no lo guarda', () => {
    tardes.apunta({ ...x, por: 'otra' as 'salieron' });
    expect(tardes.lista).toEqual([]);
  });
});
