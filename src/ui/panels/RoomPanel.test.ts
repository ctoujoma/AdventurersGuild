import { describe, expect, it } from 'vitest';
import { levelRows, parts } from './RoomPanel';

describe('parts (lo que da una sala, en trozos)', () => {
  it('parte por comas y por la última «y»', () => {
    expect(parts('+2 de Atractivo, +1 encargo y 2 huecos')).toEqual([
      '+2 de Atractivo',
      '+1 encargo',
      '2 huecos',
    ]);
  });
  it('no corta lo que va entre paréntesis', () => {
    expect(parts('2 sitios (lo de más, en cola) y 1 trabajo a la vez')).toEqual([
      '2 sitios (lo de más, en cola)',
      '1 trabajo a la vez',
    ]);
    expect(parts('2 sitios (lo de más y en cola)')).toEqual(['2 sitios (lo de más y en cola)']);
  });
});

describe('levelRows', () => {
  it('empareja trozo a trozo y marca lo nuevo', () => {
    const rows = levelRows('8 camas', '12 camas y +2 de moral');
    expect(rows).toEqual([
      ['8 camas', '12 camas'],
      ['', '+2 de moral'],
    ]);
  });
});

describe('parts con punto y coma', () => {
  it('el punto y coma separa y la lista con «:» va entera', () => {
    expect(
      parts(
        '2 sitios (lo de más, en cola), 1 trabajo a la vez, al 125 % de ritmo; sale: común 45 %, bueno 38 %; al desmontar 60 %',
      ),
    ).toEqual([
      '2 sitios (lo de más, en cola)',
      '1 trabajo a la vez',
      'al 125 % de ritmo',
      'sale: común 45 %, bueno 38 %',
      'al desmontar 60 %',
    ]);
  });
});

describe('parts: entradas y la «y» del final', () => {
  it('lo que no lleva cifra va con lo que sigue', () => {
    expect(parts('Con quien la atienda, sus catres curan hasta ×3 de deprisa')).toEqual([
      'Con quien la atienda, sus catres curan hasta ×3 de deprisa',
    ]);
  });
  it('la «y» parte solo con cifra delante, y por la primera', () => {
    expect(parts('+1 Combate, Trampas y Supervivencia a todos')).toEqual([
      '+1 Combate',
      'Trampas y Supervivencia a todos',
    ]);
    expect(parts('+2 Combate y +1 Trampas y Supervivencia a todos')).toEqual([
      '+2 Combate',
      '+1 Trampas y Supervivencia a todos',
    ]);
    expect(parts('4 huecos de decoración y candidatos de más nivel y más fuertes')).toEqual([
      '4 huecos de decoración',
      'candidatos de más nivel y más fuertes',
    ]);
  });
});
