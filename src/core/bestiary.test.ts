import { afterEach, describe, expect, it } from 'vitest';
import { bandKey, beatenBy, conocido, defeated } from './bestiary';
import { newGame } from './game';
import { setBeta } from './motor/beta';
import { msg } from '../textos';

describe('el bestiario', () => {
  afterEach(() => setBeta(false));

  it('apunta cada vencido: cuántas veces y el primer día', () => {
    const s = newGame('bestiario');
    s.day = 4;
    defeated(s, 'exp:bosque:0');
    s.day = 9;
    defeated(s, 'exp:bosque:0');
    expect(s.bestiary!['exp:bosque:0']).toEqual({ n: 2, day: 4 });
  });

  it('con Beta, también a quien gana al gremio; al vencerle luego, el día es el de la victoria', () => {
    setBeta(true);
    const s = newGame('bestiario');
    s.day = 4;
    beatenBy(s, 'jefe:bestia');
    beatenBy(s, 'jefe:bestia');
    expect(s.bestiary!['jefe:bestia']).toEqual({ n: 0, day: 4, lost: 2 });
    s.day = 9;
    defeated(s, 'jefe:bestia');
    expect(s.bestiary!['jefe:bestia']).toEqual({ n: 1, day: 9, lost: 2 });
  });

  it('sin Beta, perder no apunta nada', () => {
    const s = newGame('bestiario');
    beatenBy(s, 'jefe:bestia');
    expect(s.bestiary?.['jefe:bestia']).toBeUndefined();
  });

  it('se conoce a quien se ha vencido o ha ganado al gremio', () => {
    setBeta(true);
    const s = newGame('bestiario');
    expect(conocido(s, 'jefe:bestia')).toBe(false);
    beatenBy(s, 'jefe:bestia');
    defeated(s, 'jefe:sierpe');
    expect(conocido(s, 'jefe:bestia')).toBe(true);
    expect(conocido(s, 'jefe:sierpe')).toBe(true);
  });

  it('la banda de un asalto, por su texto; las de partidas viejas (frase escrita), no', () => {
    expect(bandKey(msg('asaltos.bandas.3.nombre'))).toBe('banda:3');
    expect(bandKey('los Hermanos Cuervo')).toBeNull();
  });
});
