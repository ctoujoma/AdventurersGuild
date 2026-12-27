import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apuntaCara, carasACara } from './caraACara';

describe('el cara a cara', () => {
  beforeEach(() => {
    const m = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
    });
  });

  it('apunta ganados y perdidos por amigo; los empates solo mueven la fecha', () => {
    apuntaCara('ana', 'gano', 10);
    apuntaCara('ana', 'pierdo', 20);
    apuntaCara('ana', 'empate', 30);
    apuntaCara('leo', 'gano', 5);
    expect(carasACara()).toEqual({ ana: { g: 1, p: 1, t: 30 }, leo: { g: 1, p: 0, t: 5 } });
  });

  it('con algo roto guardado, empieza de cero', () => {
    localStorage.setItem('jarro:caraacara', '{"ana":{"g":"x","p":-3}}');
    expect(carasACara()).toEqual({ ana: { g: 0, p: 0, t: 0 } });
    localStorage.setItem('jarro:caraacara', 'nada');
    expect(carasACara()).toEqual({});
  });
});
