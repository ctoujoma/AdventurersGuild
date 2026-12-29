import { afterEach, describe, expect, it } from 'vitest';
import { ATAQUES, RESPUESTAS, type AtaqueId, type RespuestaId } from '../core/clases';
import { EFECTOS, type EfectoId } from '../core/maestrias';
import { setLang } from '../textos';
import { textoAtaque, textoEfecto, textoMejora, textoRespuesta } from './textosHab';

const todos = () => [
  ...(Object.keys(ATAQUES) as AtaqueId[]).map(textoAtaque),
  ...(Object.keys(RESPUESTAS) as RespuestaId[]).map(textoRespuesta),
  ...(Object.keys(EFECTOS) as EfectoId[]).map((e) => textoEfecto(e, 'x')),
  textoMejora('x'),
];

describe('los textos de las habilidades, con segundos de verdad', () => {
  afterEach(() => setLang('es'));

  it('ninguno dice «un rato», ni deja un hueco sin rellenar, ni dura 0', () => {
    for (const l of ['es', 'en']) {
      setLang(l);
      for (const x of todos()) {
        expect(x).not.toMatch(/un rato|un momento|unos segundos|a while|a moment|few seconds/);
        expect(x).not.toMatch(/[{}]|NaN|peleas\.|(?<!\d)0 s\b/);
      }
    }
  });

  it('salen de las cifras del motor (el reloj de la pelea va 1,6 veces más lento)', () => {
    setLang('es');
    expect(textoAtaque('bola')).toContain('ardiendo 6 s');
    expect(textoAtaque('escudazo')).toContain('1,5 s (2,5 s si lleva escudo)');
    expect(textoAtaque('atadura')).toContain('inmóvil 8 s');
    expect(textoRespuesta('silencio')).toContain('13 s');
    expect(textoEfecto('rompe', 'la espada')).toContain('5 s');
    setLang('en');
    expect(textoAtaque('escudazo')).toContain('1.5 s');
  });
});
