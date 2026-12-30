import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BANDS } from '../data/raids';
import { Assault, assaultSetup } from './assault';
import { RANKS } from './balance';
import { BANDAS, bandaDe, bandasCon, banditType, eligeBanda } from './bandas';
import { newGame } from './game';
import { setBeta } from './motor/beta';
import { fuerzaPosible } from './raids';
import { Rng } from './rng';

describe('las bandas de los asaltos', () => {
  beforeEach(() => setBeta(true));
  afterEach(() => setBeta(false));

  it('hay una por nombre, con seis cada una y el cabecilla delante', () => {
    expect(BANDAS).toHaveLength(BANDS.length);
    for (const b of BANDAS) {
      expect(b.gente).toHaveLength(6);
      expect(b.gente.filter((x) => x === 'cabecilla')).toHaveLength(1);
      expect(b.gente[0]).toBe('cabecilla');
    }
    BANDS.forEach((b, i) => expect(bandaDe(b)).toBe(i));
  });

  it('la amenaza decide cuál viene, y nunca la misma dos veces seguidas', () => {
    expect(bandasCon(10)).toEqual([0, 1, 2]);
    expect(bandasCon(50)).toHaveLength(6);
    expect(bandasCon(80)).toEqual([3, 4, 5]);
    const rng = new Rng('bandas');
    for (let i = 0; i < 40; i++) expect(bandaDe(eligeBanda(rng, 90, 4))).not.toBe(4);
  });

  it('la amenaza no sube además la fuerza', () => {
    const s = newGame('fuerza');
    s.threat = 0;
    const calma = fuerzaPosible(s);
    s.threat = 90;
    expect(fuerzaPosible(s)).toBe(calma);
  });

  it('los degolladores, desde Oro', () => {
    expect(banditType(2, 5, true)).toBe('degollador');
    expect(banditType(2, 5, false)).toBe('maton');
    const s = newGame('oro');
    const hay = () =>
      assaultSetup(s, 60, new Rng('x'), undefined, 5).bandits.some((b) => b.foe === 'degollador');
    s.rep = RANKS[3]!.at - 1;
    expect(hay()).toBe(false);
    s.rep = RANKS[3]!.at;
    expect(hay()).toBe(true);
  });

  /** Un asalto en el patio con uno delante y otro que pega de lejos, contra Mano Negra. */
  const patio = (seed: string, trampa: boolean, delante = 900) => {
    const s = newGame(seed);
    s.rep = RANKS[3]!.at;
    const set = assaultSetup(s, 40, new Rng(seed), undefined, 5);
    const base = { ...set.defenders[0]!, at: 'patio', wake: 0, guard: true, hp: 900, full: 900 };
    set.defenders = [
      { ...base, id: 'delante', ranged: false, power: 1, hp: delante, full: delante },
      {
        ...base,
        id: 'detras',
        ranged: true,
        power: 1,
        ...(trampa ? { ability: 'trampa' as const, fx: { ability: 'trampa' as const } } : {}),
      },
    ] as typeof set.defenders;
    const a = new Assault(set, seed);
    while (!a.result && a.t < 60) a.tick();
    return a.log;
  };

  it('el degollador salta a por uno de los de atrás', () => {
    const log = patio('salta', false);
    const saltos = log.filter((e) => e.kind === 'trip' && e.salto);
    expect(saltos.length).toBeGreaterThan(0);
    for (const e of saltos) expect(e.kind === 'trip' && e.to).toBe('detras');
  });

  it('la Trampa espera en su sala y caza al que salta', () => {
    const log = patio('caza', true);
    const puesta = log.findIndex((e) => e.kind === 'trampa');
    const cae = log.findIndex((e) => e.kind === 'cepo');
    expect(puesta).toBeGreaterThanOrEqual(0);
    expect(cae).toBeGreaterThan(puesta);
  });

  it('sin nadie delante, el que va a pie a por los de detrás también la pisa', () => {
    const log = patio('pie', true, 1);
    const va = log.find((e) => e.kind === 'trip' && e.cepo && !e.salto);
    if (va?.kind !== 'trip') throw new Error('nadie cruza');
    expect(log.some((e) => e.kind === 'cepo' && e.to === va.from && e.t > va.t)).toBe(true);
  });
});
