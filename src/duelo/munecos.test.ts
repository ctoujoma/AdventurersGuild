import { describe, expect, it } from 'vitest';
import { P } from '../art/palette';
import { fightSprites, generateLook } from '../art/heroes/hero';
import { deMadera } from '../art/heroes/paja';
import { EQUIPO_SERIE, equipoValido } from '../core/duelo';
import { conFichas } from '../core/duelo-ficha';
import { munecos } from './partida';

describe('los muñecos de practicar', () => {
  it('son el equipo de serie: solo cambian la cara y el nombre', () => {
    const suyos = munecos(4);
    expect(suyos.map((e) => ({ ...e, quien: undefined }))).toEqual(EQUIPO_SERIE);
    expect(conFichas(suyos, null, 7).map((e) => e.ficha)).toEqual(
      conFichas(EQUIPO_SERIE, null, 7).map((e) => e.ficha),
    );
    expect(munecos(2)).toHaveLength(2);
  });

  it('llegan enteros al otro lado', () => {
    const eq = { semilla: 'x', heroes: munecos(4) };
    expect(equipoValido(eq)).toEqual(eq);
  });

  it('se ven de paja, cada clase distinta, y los héroes no', () => {
    const suyos = munecos(4).map((e) => generateLook(e.quien!.seed, e.cls, e.quien!.sex));
    expect(suyos.every((l) => l.paja && l.hairStyle === 'calvo')).toBe(true);
    expect(new Set(suyos.map((l) => fightSprites(l).ready.data.join())).size).toBe(4);
    expect(generateLook('x', 'mago', 'f').paja).toBeUndefined();
  });

  it('la madera respeta lo transparente', () => {
    expect(deMadera(0)).toBe(0);
    const n = parseInt(P.white.slice(1), 16);
    expect(deMadera((0xff000000 | n) >>> 0) >>> 24).toBe(255);
  });
});
