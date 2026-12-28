import { describe, expect, it } from 'vitest';
import { generateLook } from '../../art/heroes/hero';
import { uncleBuilding } from '../../core/rooms';
import type { SceneHero } from '../scene';
import { Crowd, DE_GOLPE } from './crowd';
import type { Shared } from './gl';
import { roomsLayout } from './layout';

const quien = (id: string, extra: Partial<SceneHero> = {}): SceneHero => ({
  ...{ id, name: id, title: '', status: 'ok', marks: {}, ...extra },
  look: generateLook(id, 'guerrero', 'f'),
});

describe('el héroe de un amigo, de visita', () => {
  it('se le ve aunque la casa esté llena de gente que va antes', () => {
    const b = uncleBuilding();
    const casa = Array.from({ length: DE_GOLPE + 2 }, (_, i) => quien(`h${i}`, { guard: true }));
    const c = new Crowd({} as Shared, () => ({ ambient: [1, 1, 1], sun: 1 }));
    c.setLayout(roomsLayout(b));
    const seVe = (v: SceneHero) => {
      c.vacia();
      c.setPeople([v, ...casa]);
      return !!c.where('visita');
    };
    expect(seVe(quien('visita'))).toBe(false);
    expect(seVe(quien('visita', { deVisita: true }))).toBe(true);
  });

  it('al ir a otra taberna no aparece nadie de la que se deja', () => {
    const c = new Crowd({} as Shared, () => ({ ambient: [1, 1, 1], sun: 1 }));
    c.setLayout(roomsLayout(uncleBuilding()));
    c.setPeople(Array.from({ length: DE_GOLPE + 5 }, (_, i) => quien(`mio${i}`)));
    c.vacia();
    c.setPeople([quien('suyo')]);
    for (let i = 0; i < 5; i++) c.trae();
    expect(!!c.where('suyo')).toBe(true);
    for (let i = 0; i < DE_GOLPE + 5; i++) expect(c.present(`mio${i}`)).toBe(false);
  });
});
