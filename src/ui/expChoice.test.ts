import { describe, expect, it } from 'vitest';
import { EXP_EVENTS } from '../data/expEvents';
import type { ExpLine } from '../core/model';
import { has, msg } from '../textos';
import { choiceOf } from './expChoice';

const line = (k: ExpLine['k'], key: string): ExpLine => ({ h: 30, k, t: msg(key) });

describe('lo que salió de una decisión, en el diario', () => {
  it('reconoce el suceso y la opción; «nadie dice nada» y lo demás, no', () => {
    expect(choiceOf(line('eleccion', 'expediciones.sucesos.torre.subir.bien'))).toEqual({
      kind: 'torre',
      option: 'subir',
    });
    expect(choiceOf(line('eleccion', 'expediciones.diario.prudencia'))).toBeNull();
    expect(choiceOf(line('suceso', 'expediciones.sucesos.torre.texto'))).toBeNull();
  });

  it('cada opción de cada suceso tiene nombre (va delante de su resultado)', () => {
    for (const [kind, def] of Object.entries(EXP_EVENTS))
      for (const o of def.options)
        expect(has(`expediciones.sucesos.${kind}.${o.id}.nombre`), `${kind}.${o.id}`).toBe(true);
  });
});
