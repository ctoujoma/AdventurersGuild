import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { NEWS_DECKS } from '../data/novedades';
import { newGame, reduce } from './game';
import { AVISOS, pendingNews, seenWith } from './novedades';

/** Los avisos que vienen tras los de obras (estos tests miran solo los de obras). */
const LATER = AVISOS.map((a) => a.id).filter((id) => !id.startsWith('obras-'));

/** Una partida de antes de los avisos de obras, ya en modo libre y sin tutorial. */
function old() {
  const s = newGame('aviso');
  s.seenNews = [...LATER];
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
    expect(pendingNews(after)).toBe('obras-lateral');
    expect(reduce(after, { type: 'newsSeen', id: 'obras-cajon' })).toBe(after);
  });

  it('de uno en uno: quien ya vio el de las obras ve luego el del cajón lateral', () => {
    const s = { ...old(), seenNews: ['obras-cajon', ...LATER] };
    expect(pendingNews(s)).toBe('obras-lateral');
    expect(pendingNews(reduce(s, { type: 'newsSeen', id: 'obras-lateral' }))).toBeNull();
  });

  it('quien no vio ninguno ve solo el primero (ya al día) y el otro queda visto con él', () => {
    expect(seenWith('obras-cajon')).toEqual(['obras-cajon', 'obras-lateral']);
    const s = seenWith('obras-cajon').reduce((g, id) => reduce(g, { type: 'newsSeen', id }), old());
    expect(pendingNews(s)).toBeNull();
  });

  it('visto en este dispositivo con otra partida, tampoco sale', () => {
    expect(pendingNews(old(), ['obras-cajon', 'obras-lateral'])).toBeNull();
  });

  it('el de obras espera a que estén abiertas las obras', () => {
    const s = old();
    expect(pendingNews({ ...s, mode: 'deuda' })).toBeNull();
  });

  it('el de los detalles del gremio sale tras los de obras, y sin obras abiertas también', () => {
    const s = { ...old(), seenNews: ['obras-cajon', 'obras-lateral'] };
    expect(pendingNews(s)).toBe('gremio-detalles');
    expect(pendingNews({ ...old(), seenNews: [], mode: 'deuda' })).toBe('gremio-detalles');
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
