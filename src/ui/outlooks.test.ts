import { afterEach, describe, expect, it } from 'vitest';
import { newGame } from '../core/game';
import { generateHero } from '../core/generate';
import type { GameState, Hero } from '../core/model';
import { setBeta } from '../core/motor/beta';
import { Rng } from '../core/rng';
import { outlook } from '../core/suggest';
import { cuentaOutlook, outlookSabido, outlookYa } from './outlooks';

describe('cómo saldrían los encargos, contado a ratos', () => {
  afterEach(() => setBeta(false));

  const casa = (seed: string, n: number): GameState => {
    const s = newGame(seed);
    const rng = new Rng(seed);
    s.heroes = Array.from({ length: n }, (_, i) =>
      generateHero(rng, `${seed}${i}`, { rank: 3, tab: 3 }),
    );
    return s;
  };

  it('a trozos da lo mismo que de una vez, y no se sabe hasta el final', () => {
    for (const beta of [false, true]) {
      setBeta(beta);
      const s = casa(`trozos-${beta}`, 12);
      for (const q of s.quests) {
        let trozos = 1;
        expect(outlookSabido(s, q)).toBeUndefined();
        while (!cuentaOutlook(s, q)) trozos++;
        expect(trozos).toBeGreaterThan(5);
        expect(outlookSabido(s, q)).toEqual(outlook(s, q.id));
      }
    }
  });

  it('se vuelve a contar si cambia alguien; mientras, vale lo último si los suyos siguen igual', () => {
    const s = casa('cambia', 8);
    const q = s.quests[0]!;
    const o = outlookYa(s, q);
    if (!('ids' in o)) throw new Error('debería haber grupo');
    const otro = s.heroes.find((h) => !o.ids.includes(h.id))!;
    const sube: GameState = {
      ...s,
      heroes: s.heroes.map((h) => (h.id === otro.id ? { ...h, lvl: 9 } : h)),
    };
    expect(outlookSabido(sube, q)).toBe(o);
    expect(outlookYa(sube, q)).toEqual(outlook(sube, q.id));
    const ido: GameState = {
      ...s,
      heroes: s.heroes.map((h) => (h.id === o.ids[0] ? { ...h, status: 'mision' } : h)),
    };
    outlookYa(s, q);
    expect(outlookSabido(ido, q)).toBeUndefined();
    // Si cambia uno de los suyos, la cifra de antes ya no es cierta.
    const mejor: GameState = {
      ...s,
      heroes: s.heroes.map((h) => (h.id === o.ids[0] ? { ...h, lvl: h.lvl + 1 } : h)),
    };
    expect(outlookSabido(mejor, q)).toBeUndefined();
    // Y si se investiga algo del árbol, también.
    const sabe: GameState = { ...s, arbol: { pergaminos: [], investigado: { mago: ['x'] } } };
    expect(outlookSabido(sabe, q)).toBeUndefined();
    // Sin nadie en casa, se sabe al momento.
    const nadie = { ...s, heroes: s.heroes.map((h) => ({ ...h, status: 'mision' as const })) };
    expect(outlookSabido(nadie, q)).toEqual({ why: 'No hay nadie en casa para ir.' });
  });

  it('nada de lo que no va en la clave cambia la cuenta', () => {
    // Si esto falla, la cuenta mira algo nuevo de un héroe: va también en `loSuyo` (`outlooks.ts`).
    setBeta(true);
    for (let k = 0; k < 6; k++) {
      const s = casa(`mira${k}`, 7);
      const solo = s.heroes.map((h, i) => {
        const { id, name, cls, sex, lvl, attrs, traits, morale, worn, kit, status } = h;
        return {
          id,
          name,
          cls,
          sex,
          lvl,
          attrs,
          traits,
          morale,
          worn,
          kit,
          status,
          hp: 1 - i / 10,
        };
      });
      const relleno: Partial<Hero> = {
        seed: 'otra',
        xp: 77,
        salary: 999,
        days: 9,
        request: 'raise',
        owed: 50,
        vet: true,
        gestas: { bandidos: 9, bestias: 9, juntos: { x: 9 }, no: ['valiente'] },
        idle: 30,
        job: 'sala',
        dorm: 'cuarto',
        grudge: { cap: 20, until: 999 },
        veil: 999,
        train: { F: 1 },
        walk: 0.5,
        since: 0.5,
      };
      const pelado = { ...s, heroes: solo as Hero[] };
      const lleno = { ...s, heroes: solo.map((h) => ({ ...relleno, ...h }) as Hero) };
      for (const q of s.quests) expect(outlook(lleno, q.id)).toEqual(outlook(pelado, q.id));
    }
  });
});
