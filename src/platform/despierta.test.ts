import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DORMIDA, lumbre, vigilaSueno } from './despierta';
import { entrega, recibe } from './entrega';

describe('la lumbre que mantiene despierta la página', () => {
  it('es un WAV de más de 5 s que suena de verdad y da la vuelta sin salto', () => {
    const b = lumbre();
    const v = new DataView(b.buffer);
    expect(new TextDecoder().decode(b.slice(0, 4))).toBe('RIFF');
    expect(v.getUint32(40, true)).toBe(b.length - 44);
    expect(v.getUint32(40, true) / v.getUint32(28, true)).toBeGreaterThan(5);
    const s = b.slice(44);
    expect(s.reduce((a, x) => Math.max(a, Math.abs(x - 128)), 0)).toBeGreaterThan(10);
    expect([s[0], s.at(-1)]).toEqual([128, 128]);
  });
});

describe('si la página se duerme', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('avisa solo si ha sido un buen rato', () => {
    const f = vi.fn();
    const deja = vigilaSueno(f);
    vi.advanceTimersByTime(90_000);
    vi.setSystemTime(Date.now() + DORMIDA / 2);
    vi.advanceTimersByTime(1000);
    expect(f).not.toHaveBeenCalled();
    vi.setSystemTime(Date.now() + 40_000);
    vi.advanceTimersByTime(1000);
    expect(f).toHaveBeenCalledExactlyOnceWith(41);
    deja();
  });
});

describe('el enlace de vuelta', () => {
  it('le da el código a la pestaña que espera, si le vale', async () => {
    expect(await entrega('JARRO2x', 50)).toBe(false);
    const f = vi.fn((c: string) => Promise.resolve(c === 'JARRO2x'));
    const deja = recibe(f);
    expect(await entrega('JARRO2x', 2000)).toBe(true);
    expect(await entrega('JARRO2malo', 100)).toBe(false);
    deja();
    expect(f).toHaveBeenCalledWith('JARRO2malo');
  });
});
