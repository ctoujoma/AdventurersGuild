/** Las historias a medias se recuerdan de vez en cuando, sin agobiar. */
import { describe, expect, it } from 'vitest';
import { CHAINS, HISTORIAS } from '../data/chains';
import { has, tx } from '../textos';
import { RECUERDA_CADA, RECUERDA_TRAS } from './balance';
import { cartaPorAbrir, encargoDeCarta, esRecordatorio } from './cartas';
import { CHAIN_EXPIRES, chainQuest, offerChain } from './chains';
import { newGame, reduce } from './game';
import type { GameState } from './model';
import { recuerdaHistorias } from './recordatorio';
import { Rng } from './rng';

const def = CHAINS[0]!;
/** Con una historia en el tablón y su carta ya leída. */
function parada(): GameState {
  const s = newGame('recuerda');
  s.rep = def.rep;
  offerChain(s, new Rng('r'), []);
  for (const r of s.reports) r.read = true;
  return s;
}
/** Pasan `n` noches (lo que les toca a los encargos y al recordatorio). */
function noches(s: GameState, n: number): void {
  for (let i = 0; i < n; i++) {
    s.day++;
    for (const q of s.quests) q.expires--;
    recuerdaHistorias(s, []);
  }
}
const avisos = (s: GameState) => s.reports.filter(esRecordatorio);

describe('recordatorio de historias', () => {
  it('a los 4 días y luego cada 5, con un solo recordatorio guardado', () => {
    const s = parada();
    noches(s, RECUERDA_TRAS - 1);
    expect(avisos(s)).toHaveLength(0);
    noches(s, 1);
    const c = cartaPorAbrir(s)!;
    expect(esRecordatorio(c)).toBe(true);
    expect(encargoDeCarta(s, c)?.chain?.id).toBe(def.id);
    // Sin leer, no llega otra.
    const dia = c.day;
    noches(s, RECUERDA_CADA);
    expect(avisos(s)[0]!.day).toBe(dia);
    c.read = true;
    noches(s, 1);
    expect(avisos(s)).toHaveLength(1);
    expect(avisos(s)[0]!.day).toBeGreaterThan(dia);
    avisos(s)[0]!.read = true;
    noches(s, RECUERDA_CADA - 1);
    expect(cartaPorAbrir(s)).toBeUndefined();
    noches(s, 1);
    expect(cartaPorAbrir(s)).toBeDefined();
  });

  it('vale para cualquier paso, y cada paso empieza su cuenta', () => {
    const s = parada();
    noches(s, RECUERDA_TRAS);
    avisos(s)[0]!.read = true;
    s.quests = s.quests.filter((q) => !q.chain);
    s.chains![0]!.step = 1;
    s.quests.push(chainQuest(s, new Rng('p'), def, 1, 0));
    noches(s, RECUERDA_TRAS - 1);
    expect(cartaPorAbrir(s)).toBeUndefined();
    noches(s, 1);
    expect(encargoDeCarta(s, cartaPorAbrir(s)!)?.chain?.step).toBe(1);
  });

  it('en una partida de antes, con la historia ya parada, sale al amanecer siguiente', () => {
    const s = parada();
    s.quests.find((q) => q.chain)!.expires = CHAIN_EXPIRES - 20;
    noches(s, 1);
    expect(cartaPorAbrir(s)).toBeDefined();
  });

  it('no molesta sin nadie libre, con el encargo en marcha ni si se ha callado', () => {
    const fuera = parada();
    for (const h of fuera.heroes) h.status = 'mision';
    noches(fuera, 10);
    expect(avisos(fuera)).toHaveLength(0);
    const enMarcha = parada();
    enMarcha.quests = enMarcha.quests.filter((q) => !q.chain);
    noches(enMarcha, 10);
    expect(avisos(enMarcha)).toHaveLength(0);
    const callada = reduce(parada(), { type: 'callaHistoria', id: def.id });
    noches(callada, 10);
    expect(avisos(callada)).toHaveLength(0);
  });

  it('todas las historias tienen su carta', () => {
    for (const h of HISTORIAS)
      expect(has(`historias.recordatorio.cartas.${h.id}`), tx(h.name)).toBe(true);
  });
});
