import { describe, expect, it } from 'vitest';
import { generateLook } from '../../art/heroes/hero';
import { uncleBuilding } from '../../core/rooms';
import type { SceneHero } from '../scene';
import { Crowd } from './crowd';
import type { Shared } from './gl';
import { roomsLayout } from './layout';

const quien = (id: string, extra: Partial<SceneHero> = {}): SceneHero => ({
  ...{ id, name: id, title: '', status: 'ok', marks: {}, ...extra },
  look: generateLook(id, 'guerrero', 'f'),
});

/** Una casa con el héroe de un amigo dentro y la gente que se diga. */
function casa(...gente: SceneHero[]) {
  const b = uncleBuilding();
  const L = roomsLayout(b);
  const c = new Crowd({} as Shared, () => ({ ambient: [1, 1, 1], sun: 1 }));
  c.setLayout(L);
  let t = 0;
  const pasa = (s: number) => {
    for (const fin = t + s; t < fin; t += 0.05) c.update(0.05, t);
  };
  const pon = (mira?: SceneHero['mira']) =>
    c.setPeople([quien('visita', { deVisita: true, halo: '#fff', mira }), ...gente]);
  const donde = () => {
    const p = c.where('visita');
    return L.rooms.find(
      ({ room, rect }) => p && room.floor === p.floor && p.x >= rect.x && p.x <= rect.x + rect.w,
    )?.room.id;
  };
  pon();
  pasa(1);
  return { c, pasa, pon, donde, sala: (x: string) => b.rooms.find((r) => r.type === x)!.id };
}

describe('el héroe de un amigo va a lo que mira', () => {
  it('va andando a cada sala que se le dice, se queda un rato y luego sigue a su aire', () => {
    const { pon, pasa, donde, sala, c } = casa();
    pon({ sala: sala('cocina'), n: 1 });
    pasa(15);
    expect(donde()).toBe(sala('cocina'));
    pon({ sala: sala('salon'), n: 2 });
    pasa(0.2);
    expect(c.where('visita')!.moving).toBe(true);
    pasa(20);
    expect(donde()).toBe(sala('salon'));
    // La misma otra vez, estando ya lejos de ella: vuelve.
    pon({ sala: sala('cocina'), n: 3 });
    pasa(120);
    pon({ sala: sala('cocina'), n: 4 });
    pasa(20);
    expect(donde()).toBe(sala('cocina'));
  });

  it('una sala que no está no le deja parado para siempre', () => {
    const { pon, pasa, c } = casa();
    pon({ sala: 'no-existe', n: 1 });
    const antes = c.where('visita')!;
    pasa(120);
    const luego = c.where('visita')!;
    expect([luego.x, luego.floor]).not.toEqual([antes.x, antes.floor]);
  });
});

describe('sus gestos', () => {
  it('se para a hacerlo, se ve lo que dice y luego sigue hacia donde iba', () => {
    const { c, pon, pasa, donde, sala } = casa();
    pon({ sala: sala('cocina'), n: 1 });
    pasa(0.3);
    c.haz('visita', 'saluda');
    pasa(0.1);
    expect(c.bubbles()).toContainEqual({ id: 'visita', talk: 'hola' });
    pasa(3);
    expect(c.bubbles().some((b) => b.id === 'visita' && b.talk === 'hola')).toBe(false);
    pasa(15);
    expect(donde()).toBe(sala('cocina'));
  });

  it('los que tiene al lado sin hacer nada le contestan; quien ya hace el suyo, lo acaba', () => {
    const { c, pasa } = casa(quien('vecina'), quien('otra', { deVisita: true }));
    // Juntas y paradas.
    const aqui = c.where('visita')!;
    for (const [i, id] of ['visita', 'vecina', 'otra'].entries())
      c.warp(id, { x: aqui.x + i * 10, floor: aqui.floor });
    c.haz('otra', 'brinda');
    c.haz('visita', 'saluda');
    pasa(1.6);
    const dice = new Map(c.bubbles().map((b) => [b.id, b.talk]));
    expect(dice.get('otra')).toBe('jarra');
    expect(dice.get('visita')).toBe('hola');
    expect(dice.get('vecina')).toBe('jarra');
  });

  it('también de noche, y no lo hace quien no está', () => {
    const { c, pasa } = casa();
    c.setNight('night');
    c.haz('visita', 'rie');
    c.haz('nadie', 'rie');
    pasa(0.1);
    expect(c.bubbles()).toEqual([{ id: 'visita', talk: 'risa' }]);
  });
});
