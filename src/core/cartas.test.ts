/** Las cartas que se abren solas: cuáles, en qué orden y cuándo dejan de tocar. */
import { afterEach, describe, expect, it } from 'vitest';
import { nextSteps } from '../ui/nextStep';
import { CHAINS } from '../data/chains';
import { cartaPorAbrir, encargoDeCarta, esCarta } from './cartas';
import { offerChain } from './chains';
import { offerCronista } from './cronista';
import { newGame, reduce } from './game';
import type { GameState, Report } from './model';
import { setBeta } from './motor/beta';
import { ponRoble } from './roble';
import { Rng } from './rng';

const informe = (id: string): Report => ({
  id,
  day: 1,
  title: 'Ratas',
  heroIds: [],
  who: 'Brom',
  outcome: 'Éxito',
  body: [],
  chips: [],
  read: false,
});
function conHistoria(): GameState {
  const s = newGame('cartas');
  s.rep = CHAINS[0]!.rep;
  offerChain(s, new Rng('c'), []);
  return s;
}
const lee = (s: GameState, id: string) => reduce(s, { type: 'read', reportId: id });

afterEach(() => setBeta(false));

describe('cartas que se abren solas', () => {
  it('los informes de los grupos, no', () => {
    const s = newGame('sin-cartas');
    s.reports.unshift(informe('a'));
    expect(esCarta(s.reports[0]!)).toBe(false);
    expect(cartaPorAbrir(s)).toBeUndefined();
  });

  it('la de una historia, también sin Beta; leída, no vuelve', () => {
    let s = conHistoria();
    const c = cartaPorAbrir(s)!;
    expect(encargoDeCarta(s, c)?.chain).toEqual({ id: CHAINS[0]!.id, step: 0 });
    s = lee(s, c.id);
    expect(cartaPorAbrir(s)).toBeUndefined();
    expect(s.reports.some((r) => r.id === c.id)).toBe(true);
  });

  it('si llegan varias, de una en una y por orden', () => {
    setBeta(true);
    let s = conHistoria();
    s.building = ponRoble(s.building);
    s.building.rooms.find((r) => r.type === 'roble')!.level = 1;
    offerCronista(s, new Rng('f'), []);
    s.reports.unshift({ ...informe('vet'), vet: true });
    const orden: string[] = [];
    for (let c = cartaPorAbrir(s); c; c = cartaPorAbrir(s)) {
      orden.push(c.vet ? 'vet' : encargoDeCarta(s, c)!.chain!.id);
      s = lee(s, c.id);
    }
    expect(orden).toEqual([CHAINS[0]!.id, 'cronista', 'vet']);
    // Y el encargo del fraile, en «¿Qué hago ahora?».
    expect(nextSteps(s).some((x) => x.id.startsWith('cronista:'))).toBe(true);
    setBeta(false);
    expect(nextSteps(s).some((x) => x.id.startsWith('cronista:'))).toBe(false);
  });

  it('la que ya no dice nada nuevo se queda en la campanita', () => {
    const s = conHistoria();
    s.quests = s.quests.filter((q) => !q.chain);
    s.reports.unshift({ ...informe('vet'), vet: true });
    s.tips = ['expediciones'];
    expect(cartaPorAbrir(s)).toBeUndefined();
  });
});
