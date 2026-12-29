import { afterEach, describe, expect, it } from 'vitest';
import { fightRoster } from '../../core/chains';
import { grupoMano } from '../../core/campo';
import { setBeta } from '../../core/motor/beta';
import { LEYENDAS, LEYENDA_IDS } from '../../data/hilos';
import { ARMAS_DE } from '../../core/armas';
import { CLASSES } from '../../core/generate';
import { MOVIL } from './encuadre';
import { Visor } from './escena';
import type { MarchNow } from './marcha';
import type { Script } from './replay';
import type { Fx } from './vfx';

afterEach(() => setBeta(false));

const claseDe = (id: (typeof LEYENDA_IDS)[number]) =>
  CLASSES.find((c) => ARMAS_DE[c].includes(LEYENDAS[id].arma))!;

/** Los efectos de una pelea en que el héroe da un golpe, normal o crítico, o un especial. */
function efectos(crew: MarchNow['crew'], crit: boolean, kind: 'golpe' | 'habilidad' = 'golpe') {
  const guion: Script = {
    T: 3,
    won: true,
    heroes: [
      { acts: [{ at: 1, kind, blows: [{ to: 0, amount: 9, crit }] }], taken: [], downAt: 9 },
    ],
    foes: [{ acts: [], taken: [{ at: 1, from: 0, amount: 9, crit }], downAt: 9 }],
  };
  const v = new Visor(MOVIL);
  const g = (v as unknown as { gente: { scriptOf(): Script; fx: Fx[] } }).gente;
  g.scriptOf = () => guion;
  const m: MarchNow = {
    seed: 'x',
    terrain: 'bosque',
    crew,
    mode: 'fight',
    night: false,
    home: false,
    foe: 'grande',
    wild: 0.5,
    pace: 1,
  };
  v.frame(m, 0);
  const out: Fx[] = [];
  for (const s of [0.9, 1, 1.1, 1.3]) {
    v.frame(m, s);
    out.push(...g.fx);
  }
  return out;
}

describe('los efectos de las legendarias', () => {
  it('el grupo sabe qué legendaria empuña cada uno, y solo con Beta', () => {
    const mano = [{ cls: claseDe('amen'), lvl: 10, leyenda: 'amen' as const }];
    setBeta(true);
    const [h] = grupoMano(mano);
    expect(fightRoster([h!])[0]).toMatchObject({ arma: 'maza', leyenda: 'amen' });
    // Quien no puede con ella va a puños: sin efectos.
    const mago = { ...h!, cls: 'mago' as const };
    expect(fightRoster([mago])[0]!.leyenda).toBeUndefined();
    setBeta(false);
    expect(fightRoster([h!])[0]!.leyenda).toBeUndefined();
  });

  it('cada una pone lo suyo en el golpe, entero solo en el crítico', () => {
    setBeta(true);
    for (const id of LEYENDA_IDS) {
      const crew = fightRoster(grupoMano([{ cls: claseDe(id), lvl: 10, leyenda: id }]));
      for (const crit of [false, true]) {
        const fx = efectos(crew, crit);
        const suyos = fx.flatMap((f) => (f.k === 'leyenda' ? [f] : []));
        expect(suyos.length, id).toBeGreaterThan(0);
        expect(suyos.every((f) => f.id === id && f.big === crit)).toBe(true);
        expect(
          fx.some((f) => ['slash', 'bolt', 'charge', 'impact'].includes(f.k)),
          id,
        ).toBe(false);
      }
    }
  });

  it('un especial con una legendaria se ve como siempre', () => {
    setBeta(true);
    const crew = fightRoster(grupoMano([{ cls: 'guerrero', lvl: 10, leyenda: 'partecumbres' }]));
    const fx = efectos(crew, true, 'habilidad');
    expect(fx.some((f) => f.k === 'leyenda')).toBe(false);
    expect(fx.some((f) => f.k === 'slash')).toBe(true);
    expect(fx.some((f) => f.k === 'impact')).toBe(true);
  });
});
