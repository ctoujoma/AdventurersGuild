import { describe, expect, it } from 'vitest';
import { avisoFila, filaMasCerca, lineaTarjeta, mover, pctDetras, type EnFila } from './formacion';

const q = (id: string, more: Partial<EnFila> = {}): EnFila => ({
  id,
  nombre: id,
  cerca: true,
  every: 1.0,
  fijo: false,
  ...more,
});

describe('mover de fila (T4.4)', () => {
  it('pasa a la otra fila si cabe (hasta 4)', () => {
    const f = { a: 'delante', b: 'detras' } as const;
    expect(mover(f, q('a'), 'detras')).toEqual({ f: { a: 'detras', b: 'detras' } });
    const llena = { a: 'delante', b: 'detras', c: 'detras', d: 'detras', e: 'detras' } as const;
    expect(mover(llena, q('a'), 'detras')).toHaveProperty('why');
  });

  it('el cobarde no se mueve', () => {
    expect(mover({ a: 'detras' }, q('a', { fijo: true }), 'delante')).toHaveProperty('why');
  });

  it('los avisos y las tarjetas dicen lo que cambia, con la cifra de R1', () => {
    expect(pctDetras(1.0)).toBe(35);
    expect(avisoFila(q('Rufo'), 'detras').texto).toContain('35');
    expect(avisoFila(q('Bruno', { cerca: false }), 'delante').texto).toMatch(/cargas/);
    expect(lineaTarjeta(q('a', { cerca: false }), 'detras', 'Maga').texto).toMatch(/tira/);
    expect(lineaTarjeta(q('a', { every: 1.3 }), 'detras', 'Guerrero').sale).toMatch(/16/);
  });

  it('suelta en la línea más cercana', () => {
    expect(filaMasCerca(100, 110, 80)).toBe('delante');
    expect(filaMasCerca(85, 110, 80)).toBe('detras');
  });
});
