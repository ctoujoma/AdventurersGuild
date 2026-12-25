import { describe, expect, it } from 'vitest';
import { newGame } from '../core/game';
import { dropHero, liveDrafts, placeHero, trayHeroes } from './tablonDraft';

describe('los grupos a medio formar del tablón (I7)', () => {
  it('poner a alguien en una nota lo saca de la otra', () => {
    const a = placeHero({}, 'h1', { id: 'q1', slots: 2 }).drafts;
    const b = placeHero(a, 'h1', { id: 'q2', slots: 2 }).drafts;
    expect(b).toEqual({ q2: ['h1'] });
  });

  it('sin plazas no cabe nadie más', () => {
    const a = placeHero({}, 'h1', { id: 'q1', slots: 1 }).drafts;
    const r = placeHero(a, 'h2', { id: 'q1', slots: 1 });
    expect(r.full).toBe(true);
    expect(r.drafts).toEqual({ q1: ['h1'] });
  });

  it('quitar al último deja la nota sin grupo', () => {
    expect(dropHero({ q1: ['h1'] }, 'h1', 'q1')).toEqual({});
  });

  it('se olvidan los encargos que ya no están y los que no pueden salir', () => {
    const s = newGame('i7');
    const [h1, h2] = trayHeroes(s);
    const q = s.quests[0]!;
    h2!.status = 'herido';
    const d = liveDrafts(s, { [q.id]: [h1!.id, h2!.id], viejo: [h1!.id] });
    expect(d).toEqual({ [q.id]: [h1!.id] });
  });
});
