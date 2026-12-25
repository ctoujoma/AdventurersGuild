import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { EQUIPO_SERIE, Maquina, type Bando } from '../core/duelo';
import { setBeta } from '../core/motor/beta';
import { GANA_CON, Partida, cable } from './partida';

describe('la partida de duelos', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  const dos = async (version = 'v1') => {
    const [x, y] = cable();
    const ps = { a: new Partida(x, 'a', 'Ana', 'v1'), b: new Partida(y, 'b', 'Leo', version) };
    await vi.advanceTimersByTimeAsync(1);
    return ps;
  };
  const listo = (p: Partida) => p.listo({ semilla: p.nombre, heroes: [...EQUIPO_SERIE] });

  it('se saludan, y avisa si llevan versiones distintas', async () => {
    const { a, b } = await dos('v2');
    expect([a.fase, a.otro, b.otro]).toEqual(['sala', 'Leo', 'Ana']);
    expect([a.otraVersion, b.otraVersion]).toEqual([true, true]);
  });

  it('juegan hasta que uno gana las que hacen falta, y los dos cuentan lo mismo', async () => {
    const ps = await dos();
    const { a, b } = ps;
    for (let r = 1; !a.campeon; r++) {
      expect(r).toBeLessThan(9);
      listo(a);
      expect(a.fase).not.toBe('pelea');
      listo(b);
      await vi.advanceTimersByTimeAsync(1);
      expect([a.fase, b.fase]).toEqual(['pelea', 'pelea']);
      const ms = { a: new Maquina('a', `a${r}`), b: new Maquina('b', `b${r}`, 0) };
      for (let i = 0; i < 4000 && (a.fase === 'pelea' || b.fase === 'pelea'); i++) {
        await vi.advanceTimersByTimeAsync(50);
        for (const k of ['a', 'b'] as Bando[]) {
          ps[k].mueve(performance.now());
          if (i % 2 && ps[k].duelo) for (const o of ms[k].piensa(ps[k].duelo!)) ps[k].pide(o);
        }
      }
      expect([a.fase, b.fase]).toEqual(['fin', 'fin']);
      expect(a.duelo!.huella()).toBe(b.duelo!.huella());
      expect(a.sincro!.distinto).toBeNull();
    }
    expect(a.marcador).toEqual(b.marcador);
    expect(a.marcador[a.campeon!]).toBe(GANA_CON);
    // La revancha empieza de cero.
    listo(a);
    listo(b);
    await vi.advanceTimersByTimeAsync(1);
    expect([a.campeon, a.marcador]).toEqual([null, { a: 0, b: 0 }]);
    b.sal();
    await vi.advanceTimersByTimeAsync(1);
    expect(a.fase).toBe('roto');
  });
});
