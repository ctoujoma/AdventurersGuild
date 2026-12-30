import { describe, expect, it } from 'vitest';
import { MIDE, REPOSO, Soltura, SUELTA } from './soltura';

const TOPE = 1000 / 60;
/** Mueve `n` fotogramas (lo que tarda cada uno, según a qué resolución va) y devuelve las partes. */
function mueve(
  s: Soltura,
  t: { now: number; parte: number },
  n: number,
  ms: (p: number) => number,
) {
  const partes: number[] = [];
  for (let i = 0; i < n; i++) {
    t.now += ms(t.parte);
    t.parte = s.fotograma(t.now, true, false, TOPE);
    partes.push(t.parte);
  }
  return partes;
}
const nuevo = () => ({ s: new Soltura(), t: { now: 1000, parte: 1 } });

describe('la cámara, suelta al mover', () => {
  it('si va bien, nunca baja', () => {
    const { s, t } = nuevo();
    expect(new Set(mueve(s, t, 300, () => TOPE))).toEqual(new Set([1]));
  });

  it('si va justo y bajar sirve, baja al mover y vuelve al parar', () => {
    const { s, t } = nuevo();
    const partes = mueve(s, t, MIDE * 4, (p) => (p < 1 ? 25 : 45));
    expect(partes[0]).toBe(1);
    expect(partes.at(-1)).toBe(SUELTA);
    // Quieta: al rato, la suya; un parón corto con el dedo puesto no la cambia.
    expect(s.fotograma(t.now + REPOSO - 50, false, false, TOPE)).toBe(SUELTA);
    expect(s.fotograma(t.now + REPOSO + 50, false, false, TOPE)).toBe(1);
    // Ya se sabe: la próxima vez, desde el principio.
    expect(s.fotograma(t.now + 3000, true, false, TOPE)).toBe(SUELTA);
    // De lejos es otra cuenta.
    expect(s.fotograma(t.now + 3020, true, true, TOPE)).toBe(1);
  });

  it('si bajar no sirve, lo deja', () => {
    const { s, t } = nuevo();
    const partes = mueve(s, t, MIDE * 12, () => 45);
    expect(partes).toContain(SUELTA);
    expect(new Set(partes.slice(-MIDE * 4))).toEqual(new Set([1]));
  });

  it('los tirones sueltos y las paradas no cuentan', () => {
    const { s, t } = nuevo();
    let i = 0;
    expect(new Set(mueve(s, t, 200, () => (++i % 9 ? TOPE : i % 2 ? 120 : 900)))).toEqual(
      new Set([1]),
    );
  });
});
