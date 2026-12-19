import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { NEWS_DECKS } from '../data/novedades';
import { newGame, reduce } from './game';
import { AVISOS, pendingNews } from './novedades';

/** Una partida de antes de los avisos (sin el campo), ya en modo libre y sin tutorial. */
function old() {
  const s = newGame('aviso');
  delete s.seenNews;
  delete s.tutorial;
  s.mode = 'libre';
  return s;
}

describe('avisos de novedades', () => {
  it('una partida nueva los da por vistos', () => {
    const s = newGame('aviso');
    expect(s.seenNews).toEqual(AVISOS.map((a) => a.id));
    expect(pendingNews({ ...s, mode: 'libre', tutorial: undefined })).toBeNull();
  });

  it('una partida de antes lo ve una vez', () => {
    const s = old();
    expect(pendingNews(s)).toBe('obras-cajon');
    const after = reduce(s, { type: 'newsSeen', id: 'obras-cajon' });
    expect(pendingNews(after)).toBeNull();
    expect(reduce(after, { type: 'newsSeen', id: 'obras-cajon' })).toBe(after);
  });

  it('visto en este dispositivo con otra partida, tampoco sale', () => {
    expect(pendingNews(old(), ['obras-cajon'])).toBeNull();
  });

  it('el de obras espera a que estén abiertas las obras', () => {
    const s = old();
    expect(pendingNews({ ...s, mode: 'deuda' })).toBeNull();
  });

  it('cada aviso tiene sus diapositivas y sus textos en todos los idiomas', () => {
    for (const lang of ['es', 'en']) {
      const y = parse(readFileSync(`src/textos/${lang}/novedades.yaml`, 'utf8'));
      for (const { id } of AVISOS) {
        const deck = NEWS_DECKS[id];
        expect(deck?.slides.length, id).toBeGreaterThan(0);
        expect(y[id]?.nombre, `${lang} ${id}`).toBeTruthy();
        for (const s of deck!.slides) {
          expect(s.card?.img, `${id} ${s.key}`).toBeTruthy();
          expect(y[id]?.[s.key]?.titulo, `${lang} ${id}.${s.key}`).toBeTruthy();
          expect(y[id]?.[s.key]?.texto, `${lang} ${id}.${s.key}`).toBeTruthy();
        }
      }
    }
  });
});
