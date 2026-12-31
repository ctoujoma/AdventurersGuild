import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { armaContra, enemigoDe, tipoEnemigo } from './contraQuien';
import { newGame } from './game';
import { generateHero } from './generate';
import type { Hero, Quest } from './model';
import { setBeta } from './motor/beta';
import { questEstimate } from './resolve';
import { Rng } from './rng';

const encargo = (challenges: Quest['challenges'], mas: Partial<Quest> = {}): Quest => ({
  ...newGame('contra').quests[0]!,
  type: 'Cazar',
  title: 'Lobos en la majada',
  text: 'Una manada baja cada noche a por las ovejas.',
  chain: undefined,
  twist: undefined,
  slots: 3,
  challenges,
  ...mas,
});
const con = (cls: Hero['cls'], arma: 'hacha' | 'espada' | 'baston'): Hero => ({
  ...generateHero(new Rng(`c-${cls}`), `c-${cls}`, { rank: 3, tab: 3, cls }),
  worn: {
    arma: {
      id: arma,
      name: 'Prueba',
      desc: '',
      value: 1,
      kind: 'arma',
      icon: arma,
      arma,
      bonus: {},
    },
  } as Hero['worn'],
});

describe('contra quién se pelea y con qué arma', () => {
  beforeEach(() => setBeta(true));
  afterEach(() => setBeta(false));

  it('solo dice el enemigo si la pelea es segura', () => {
    expect(enemigoDe(encargo([{ skill: 'Combate', diff: 20 }]))).toBe('lobos');
    expect(tipoEnemigo(encargo([{ skill: 'Combate', diff: 20 }]))).toBe('ligera');
    expect(enemigoDe(encargo([{ skill: 'Trampas', diff: 20 }]))).toBeUndefined();
    setBeta(false);
    expect(tipoEnemigo(encargo([{ skill: 'Combate', diff: 20 }]))).toBeUndefined();
  });

  it('contra lobos (ligeros), a favor lo pesado y en contra lo mágico', () => {
    expect(armaContra(con('guerrero', 'hacha'), 'ligera')).toBe(1);
    expect(armaContra(con('mago', 'baston'), 'ligera')).toBe(-1);
    expect(armaContra(con('guerrero', 'hacha'), undefined)).toBe(0);
  });

  it('el riesgo promete más con el arma a favor y menos en contra', () => {
    const h = con('guerrero', 'hacha');
    // El mismo héroe y el mismo encargo: solo cambia el tipo del enemigo.
    const p = (title: string, text: string) => {
      const q = encargo([{ skill: 'Combate', diff: 1 }], { title, text });
      const fila = (x: Quest) => questEstimate(x, [h]).rows[0]!;
      return fila({ ...q, challenges: [{ skill: 'Combate', diff: fila(q).power }] });
    };
    const lobos = p('Lobos en la majada', 'Una manada baja cada noche.');
    expect(lobos.power).toBeGreaterThan(0);
    const espectro = p('El espectro de la torre', 'Un espectro no deja dormir a nadie.');
    expect(lobos.power / espectro.power).toBeCloseTo(Math.exp(0.16), 5);
  });
});
