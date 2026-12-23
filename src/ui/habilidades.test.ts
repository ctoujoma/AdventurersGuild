import { describe, expect, it } from 'vitest';
import { ARBOLES, type ArbolState } from '../core/arboles';
import { kitDe } from '../core/clases';
import type { Hero } from '../core/model';
import { estadoDe } from './HeroHabilidades';

/** El estado de cada ficha del panel «Habilidades» (R3 4d, la propuesta B). */
describe('panel Habilidades: el estado de cada nodo', () => {
  const heroe = (lvl: number, rama?: 'muralla' | 'rompedor') =>
    ({ cls: 'guerrero', lvl, kit: rama ? { rama } : {} }) as unknown as Hero;
  const st: ArbolState = {
    investigado: { guerrero: ['provocar', 'muro', 'escudazo'] },
    pergaminos: [],
    alcanzado: { guerrero: 12 },
  };
  const de = (h: Hero) => {
    const k = kitDe(h.cls, h.lvl, h.kit, st);
    return (id: string) =>
      estadoDe(
        ARBOLES.guerrero.find((n) => n.id === id)!,
        h,
        k,
        st,
      );
  };

  it('lo del nodo inicial: lo lleva; la pasiva, siempre', () => {
    const e = de(heroe(9, 'muralla'));
    expect(e('golpe_brutal')).toBe('lleva');
    expect(e('aguanta')).toBe('lleva');
    expect(e('interponerse')).toBe('lleva');
  });

  it('de su rama: abierto si está investigado y tiene nivel; si no, lo que falta', () => {
    const e = de(heroe(7, 'muralla'));
    expect(e('provocar')).toBe('abierto');
    expect(e('escudazo')).toBe('nivel');
    expect(e('desviar')).toBe('inv');
    expect(e('pronto_muralla')).toBe('pronto');
  });

  it('de la otra rama, o sin rama aún: «rama»', () => {
    expect(de(heroe(9, 'muralla'))('tajo')).toBe('rama');
    expect(de(heroe(5))('provocar')).toBe('rama');
    expect(de(heroe(4))('provocar')).toBe('nivel');
  });

  it('la mejora se tiene sola cuando puede llevarla', () => {
    const st2: ArbolState = {
      investigado: { guerrero: ['mejora_interponerse'] },
      pergaminos: [],
      alcanzado: { guerrero: 10 },
    };
    const h = heroe(10, 'muralla');
    const k = kitDe(h.cls, h.lvl, h.kit, st2);
    const m = ARBOLES.guerrero.find((n) => n.id === 'mejora_interponerse')!;
    expect(estadoDe(m, h, k, st2)).toBe('lleva');
    expect(estadoDe(m, heroe(9, 'muralla'), k, st2)).toBe('nivel');
  });

  it('sin descubrir: nadie de la clase ha llegado a su nivel', () => {
    const h = heroe(7, 'muralla');
    const solo: ArbolState = { ...st, alcanzado: { guerrero: 7 } };
    const e = (id: string) =>
      estadoDe(
        ARBOLES.guerrero.find((n) => n.id === id)!,
        h,
        kitDe(h.cls, h.lvl, h.kit, solo),
        solo,
      );
    expect(e('escudazo')).toBe('oculto');
    expect(e('provocar')).toBe('abierto');
  });
});
