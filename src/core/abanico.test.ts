/** R3 4d: el abanico de «Auto» (cuánto y cuándo reacciona la IA de los héroes). */
import { describe, expect, it } from 'vitest';
import { reflejoDe } from './ficha';
import { momento } from './fight';

describe('el abanico de «Auto»', () => {
  it('50 % de base; la Destreza suma hasta +20 y la Alerta +15; como mucho, 85 %', () => {
    expect(reflejoDe(5, false)).toBe(0.5);
    expect(reflejoDe(3, false)).toBe(0.5);
    expect(reflejoDe(10, false)).toBe(0.6);
    expect(reflejoDe(15, false)).toBe(0.7);
    expect(reflejoDe(5, true)).toBe(0.65);
    expect(reflejoDe(15, true)).toBe(0.85);
  });

  it('con más reflejo, antes: el tramo se acorta del aviso entero al 65 %', () => {
    expect(momento(0.5, 1)).toBe(1);
    expect(momento(0.85, 1)).toBeCloseTo(0.65);
    expect(momento(0.7, 0.5)).toBeCloseTo(0.4);
    expect(momento(0.85, 0)).toBe(0);
  });
});
