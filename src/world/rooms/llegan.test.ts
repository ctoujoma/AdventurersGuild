import { describe, expect, it } from 'vitest';
import { generateLook } from '../../art/heroes/hero';
import { uncleBuilding } from '../../core/rooms';
import type { SceneHero } from '../scene';
import { Crowd, MAX_ACTORS } from './crowd';
import type { Shared } from './gl';
import { roomsLayout } from './layout';

const quien = (id: string, extra: Partial<SceneHero> = {}) =>
  ({
    id,
    name: id,
    title: '',
    status: 'ok',
    look: generateLook(id, 'guerrero', 'f'),
    marks: {},
    guard: false,
    ...extra,
  }) as SceneHero;

/** Pone a esa gente en la casa y dice quién llega a la cocina (y cuándo). */
function llegan(gente: (cocina: string) => SceneHero[], segundos: number): Map<string, number> {
  const b = uncleBuilding();
  const cocina = b.rooms.find((r) => r.type === 'cocina')!.id;
  const c = new Crowd({} as Shared, () => ({ ambient: [1, 1, 1], sun: 1 }));
  c.setLayout(roomsLayout(b));
  const out = new Map<string, number>();
  let t = 0;
  c.onArrive = (id, room) => {
    if (room === cocina && !out.has(id)) out.set(id, t);
  };
  c.setPeople(gente(cocina));
  for (; t < segundos; t += 0.05) c.update(0.05, t);
  return out;
}

const libres = Array.from({ length: MAX_ACTORS + 2 }, (_, i) => quien(`h${i}`));

describe('llegar a su sala', () => {
  it('con más gente de la que cabe en la escena, la cocinera llega igual', () => {
    const r = llegan((work) => [...libres, quien('cocinera', { work, due: true })], 70);
    expect(r.has('cocinera')).toBe(true);
  });

  it('si ni los que trabajan caben, al que falta se le da por llegado', () => {
    const r = llegan(
      (work) => [
        ...libres.map((h) => ({ ...h, guard: true })),
        quien('cocinera', { work, due: true }),
      ],
      30,
    );
    expect(r.has('cocinera')).toBe(true);
  });
});
