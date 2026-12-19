import { describe, expect, it } from 'vitest';
import { expFoeArt, minionArt, reinaArt } from '../../art/expFoes';
import { encuadreHueco } from './encuadre';
import { bulto, conFilas, enFilas } from './gente';
import { stubScript, type Script } from './replay';

/** Un guion con las líneas de cada uno (T4.4). */
function guion(heroes: (0 | 1)[], foes: (0 | 1)[]): Script {
  const s = stubScript(heroes.length, foes.length, true, 1);
  s.heroes.forEach((t, i) => (t.row = heroes[i]));
  s.foes.forEach((t, j) => (t.row = foes[j]));
  return s;
}

describe('las dos líneas en la escena (T4.4)', () => {
  const lobo = expFoeArt('bosque', 0).art;
  const op = { paso: 19, movil: false };

  it('solo con las líneas del motor', () => {
    expect(conFilas(stubScript(2, 1, true, 1))).toBe(false);
    expect(conFilas(guion([0, 1], [0]))).toBe(true);
  });

  it('el hueco entre los cuerpos de las dos primeras líneas es de 1,5 pasos; la segunda, detrás', () => {
    const e = encuadreHueco(1280, 536, 5, true);
    const sc = guion([0, 1, 1, 0], [0, 0, 1]);
    const foes = [lobo, lobo, reinaArt()];
    const f = enFilas(e, sc, foes, 4, [false, false, true], op, 1);
    const frente = Math.max(f.hx[0]!, f.hx[3]!) + 6;
    const enemigo = Math.min(f.xs[0]! - bulto(lobo).cara, f.xs[1]! - bulto(lobo).cara);
    expect(Math.abs(enemigo - frente - 1.5 * 19)).toBeLessThanOrEqual(12);
    // Los de detrás, más lejos del hueco que los de delante (en los dos bandos).
    expect(Math.max(f.hx[1]!, f.hx[2]!)).toBeLessThan(Math.min(f.hx[0]!, f.hx[3]!));
    expect(f.xs[2]!).toBeGreaterThan(Math.max(f.xs[0]!, f.xs[1]!));
    // Avanzan lo que separa su línea de la de delante.
    expect(f.hAdv[1]).toBeGreaterThan(0);
    expect(f.hAdv[0]).toBe(0);
    expect(f.cabe).toBe(true);
  });

  it('la cámara encuadra a todos: si no caben, no cabe (y se aleja)', () => {
    const sc = guion([0, 0, 1, 1], [0, 0, 0, 0, 1, 1, 1, 1]);
    const foes = Array.from({ length: 8 }, () => minionArt('esqueleto'));
    const atras = foes.map((_, j) => j >= 4);
    const cerca = enFilas(encuadreHueco(420, 486, 3, false), sc, foes, 4, atras, op, 1);
    const lejos = enFilas(encuadreHueco(420, 486, 1, false), sc, foes, 4, atras, op, 1);
    expect(cerca.cabe).toBe(false);
    expect(lejos.cabe).toBe(true);
  });
});
