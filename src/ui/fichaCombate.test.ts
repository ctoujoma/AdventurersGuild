import { describe, expect, it } from 'vitest';
import { chapasPelea, fraseCambio, ordenPrimerGolpe, partesTexto } from './fichaCombate';
import { GEAR, perkText } from '../data/items';
import { setBeta } from '../core/motor/beta';
import { tx } from '../textos';
import type { Item } from '../core/model';

const item = (name: string): Item =>
  ({ ...GEAR.find((g) => tx(g.name) === name)!, id: name }) as Item;

describe('la ficha de combate, escrita (T2.3)', () => {
  it('la frase al cambiar de equipo', () => {
    expect(fraseCambio(0.22, 0.001).texto).toBe('Aguanta un 22 % más · pega igual');
    expect(fraseCambio(0, -0.06)).toEqual({
      texto: 'Aguanta igual · pega un 6 % menos',
      tono: 'down',
    });
  });

  it('de dónde sale: la clase sin signo; lo demás con signo, unidad y su atributo', () => {
    const h = { cls: 'clerigo' as const, sex: 'f' as const };
    const txt = partesTexto(
      'atk',
      [
        { fuente: { k: 'clase' }, v: 5 },
        { fuente: { k: 'attr', a: 'F', n: 6 }, v: 2.4 },
        { fuente: { k: 'nivel', n: 5 }, v: 3.2 },
      ],
      h,
    );
    expect(txt).toBe('5 de clériga · +2,4 por su Fuerza (6) · +3,2 por el nivel 5');
    // La Mente, en %, y sin la parte de la clase sigue llevando signo.
    expect(partesTexto('mind', [{ fuente: { k: 'attr', a: 'M', n: 9 }, v: 0.16 }], h)).toBe(
      '+16 % por su Mente (9)',
    );
  });

  it('las chapas de las casillas: lo que da en la pelea, y si no, su ventaja', () => {
    expect(chapasPelea(item('Escudo de la torre')).map((c) => c.k)).toEqual(['def', 'max']);
    // Un complemento con ventaja da también sus bonos (U6, T2.2): las ganzúas, crítico.
    expect(chapasPelea(item('Ganzúas de sombra')).map((c) => c.k)).toEqual(['crit']);
    expect(chapasPelea(item('Amuleto de hueso')).map((c) => c.k)).toEqual(['mind']);
    // Lo que da la Suerte ya lo dice la estrella.
    expect(chapasPelea(item('Hacha de guerra rúnica')).map((c) => c.k)).toEqual(['atk']);
  });

  it('el orden del primer golpe y quién lleva Alerta', () => {
    const { orden, alerta } = ordenPrimerGolpe([
      { id: 'a', cool: 1.2 },
      { id: 'b', cool: 0 },
      { id: 'c', cool: 0.5 },
    ]);
    expect([...orden.entries()].map(([id, o]) => `${id}${o.n}`)).toEqual(['b1', 'c2', 'a3']);
    expect(alerta).toEqual(['b']);
  });

  it('los efectos: la frase de hoy sin Beta y la nueva con Beta (con la cifra de la ficha)', () => {
    setBeta(false);
    expect(perkText('guard')).toContain('la mitad');
    setBeta(true);
    expect(perkText('guard')).toContain('15 %');
    setBeta(false);
  });
});
