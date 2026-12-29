import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { heroUnit, packUnits, setupCombat, type CombatSetup } from '../../core/combat';
import { generateHero } from '../../core/generate';
import { setBeta } from '../../core/motor/beta';
import type { TraitId } from '../../core/party';
import { Rng } from '../../core/rng';
import { MOVIL } from './encuadre';
import { Visor } from './escena';
import type { MarchNow } from './marcha';
import { scriptOf } from './replay';

/** Un guerrero con ese rasgo y otro, contra lobos que pegan de verdad. */
const pelea = (rasgo: TraitId, seed: string): CombatSetup => {
  const hs = [0, 1].map((i) => {
    const h = generateHero(new Rng(`v-${i}`), `h${i}`, { rank: 1, tab: 2, cls: 'guerrero' });
    h.lvl = 5;
    h.traits = i ? [] : [{ id: rasgo }];
    return heroUnit(h);
  });
  return setupCombat(seed, 'bestia', hs, packUnits('bestia', 18, 2, 0, { foe: 'lobos' }));
};

/** La primera semilla en la que le salta. */
const conRasgo = (rasgo: TraitId) => {
  for (let i = 0; i < 60; i++) {
    const sim = pelea(rasgo, `${rasgo}-${i}`);
    const r = scriptOf(sim, ['h0', 'h1'], 2).heroes[0]!.rasgos?.find((x) => x.rasgo === rasgo);
    if (r) return { sim, r };
  }
  throw new Error(`no salta ${rasgo}`);
};

const marcha = (sim: CombatSetup): MarchNow => ({
  seed: 'rasgos',
  terrain: 'bosque',
  crew: [0, 1].map((i) => ({
    id: `h${i}`,
    name: `H${i}`,
    seed: `v-${i}`,
    cls: 'guerrero' as const,
    sex: 'f' as const,
    fate: 'ok' as const,
  })),
  mode: 'fight',
  night: false,
  home: false,
  foe: 'bestia',
  wild: 0.5,
  hour: 11,
  weather: 'claro',
  day: 2,
  sim,
  pace: 1,
});

describe('los rasgos en la escena (solo con Beta)', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  it('el cobarde se va a la segunda línea y vuelve a pelear', () => {
    const { sim, r } = conRasgo('cobarde');
    const tr = scriptOf(sim, ['h0', 'h1'], 2).heroes[0]!;
    expect(r.s).toBeGreaterThan(0);
    const huida = tr.trips!.find((v) => v.atras)!;
    expect(huida.at).toBe(r.at);
    // Mientras huye no pega.
    expect(tr.acts.filter((a) => a.at > r.at + 0.2 && a.at < r.at + r.s! - 0.2)).toEqual([]);
  });

  it('la moneda del codicioso y la suerte llegan al guion, y se pintan sin romperse', () => {
    for (const rasgo of ['cobarde', 'codicioso', 'afortunado', 'gafe', 'velo'] as const) {
      const { sim, r } = conRasgo(rasgo);
      if (rasgo === 'codicioso') expect(r.oro).toBe(10);
      const v = new Visor(MOVIL);
      for (const d of [0, 0.1, 0.5, 1, 2]) {
        const b = v.frame(
          {
            ...marcha(sim),
            vivo: {
              script: scriptOf(sim, ['h0', 'h1'], 2),
              at: r.at + d,
              entrada: 2,
              atras: [false, false],
              filas: { paso: 9, movil: true },
            },
          },
          r.at + d,
        );
        expect(b.data.every((px) => px >>> 24 === 255)).toBe(true);
      }
    }
  });
});
