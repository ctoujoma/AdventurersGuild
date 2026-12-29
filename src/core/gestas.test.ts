import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { caminos, duelos, hermanos, juntos, META, responde, secuela, trasPelea } from './gestas';
import { DAY_SECONDS } from './balance';
import { newGame, reduce, tickMissions } from './game';
import { journey } from './journey';
import type { GameState, Hero } from './model';
import { setBeta } from './motor/beta';
import type { TraitId } from './party';
import { Rng } from './rng';

const partida = (): { s: GameState; a: Hero; b: Hero } => {
  const s = newGame('gestas');
  const [a, b] = s.heroes as [Hero, Hero];
  a.traits = [{ id: 'valiente' }, { id: 'zurdo' }];
  b.traits = [{ id: 'gafe' }, { id: 'menudo' }];
  return { s, a, b };
};
const ids = (h: Hero) => h.traits.map((t) => t.id);
const llena = (h: Hero) => {
  h.traits = (['valiente', 'zurdo', 'curtido', 'tuerto'] as TraitId[]).map((id) => ({ id }));
};
const rng = () => new Rng('x');

describe('los rasgos que se ganan', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  it('matagigantes, para quien da el último golpe a un jefe, y solo si se gana', () => {
    const { s, a, b } = partida();
    const mata = { [a.id]: { jefe: 1 } };
    trasPelea(s, [a, b], 2, { won: false, downed: [], mata }, rng());
    expect(ids(a)).not.toContain('matagigantes');
    const g = trasPelea(s, [a, b], 2, { won: true, downed: [], mata }, rng());
    expect(g).toEqual([{ id: a.id, rasgo: 'matagigantes', tipo: 'gesta' }]);
    expect(ids(a)).toContain('matagigantes');
    expect(ids(b)).not.toContain('matagigantes');
    // Una vez.
    expect(trasPelea(s, [a, b], 2, { won: true, downed: [], mata }, rng())).toEqual([]);
  });

  it('superviviente: ganar siendo el último en pie (a solas no cuenta)', () => {
    const { s, a, b } = partida();
    trasPelea(s, [a], 1, { won: true, downed: [] }, rng());
    expect(ids(a)).not.toContain('superviviente');
    trasPelea(s, [a, b], 2, { won: true, downed: [b.id] }, rng());
    expect(ids(a)).toContain('superviviente');
  });

  it('domador y defensor se cuentan de pelea en pelea, y la ficha dice por dónde van', () => {
    const { s, a } = partida();
    const caza = (n: number) =>
      trasPelea(s, [a], 1, { won: true, downed: [], mata: { [a.id]: { bestia: n } } }, rng());
    caza(META.bestias - 1);
    expect(caminos(a)).toEqual([{ rasgo: 'domador', n: META.bestias - 1, de: META.bestias }]);
    caza(1);
    expect(ids(a)).toContain('domador');
    expect(caminos(a)).toEqual([]);
  });

  it('con cuatro, la gesta espera: deja uno ganado (nunca de nacimiento) o la rechaza', () => {
    const { s, a } = partida();
    llena(a);
    const g = trasPelea(s, [a], 1, { won: true, downed: [], mata: { [a.id]: { jefe: 1 } } }, rng());
    expect(g[0]?.elige).toBe(true);
    expect(ids(a)).toHaveLength(4);
    const di = (quita: TraitId | null) =>
      reduce(s, { type: 'gesta', id: a.id, rasgo: 'matagigantes', quita }).heroes[0]!;
    expect(ids(di('valiente'))).toEqual(ids(a));
    const si = di('curtido');
    expect(ids(si)).toEqual(['valiente', 'zurdo', 'tuerto', 'matagigantes']);
    expect(si.gestas?.espera).toBeUndefined();
    expect(si.history.length).toBeGreaterThan(a.history.length);
    const no = di(null);
    expect(ids(no)).toEqual(ids(a));
    expect(no.gestas?.no).toEqual(['matagigantes']);
  });

  it('con cuatro, una secuela quita el ganado más antiguo', () => {
    const { s, a } = partida();
    llena(a);
    expect(secuela(s, a, 'cojo')?.quita).toBe('curtido');
    expect(ids(a)).toEqual(['valiente', 'zurdo', 'tuerto', 'cojo']);
  });

  it('marcado por la cripta: quien cae ante la Reina, si el grupo gana', () => {
    const { s, a, b } = partida();
    trasPelea(s, [a, b], 2, { won: true, downed: [b.id], contra: ['muerto', 'reina'] }, rng());
    expect(ids(b)).toContain('cripta');
    expect(ids(a)).not.toContain('cripta');
  });

  it('hermanos de armas: a los diez encargos, los dos a la vez y cada uno con el otro', () => {
    const { s, a, b } = partida();
    for (let i = 1; i < META.juntos; i++) expect(juntos(s, [a, b])).toEqual([]);
    expect(juntos(s, [a, b])).toHaveLength(2);
    expect(a.traits.find((t) => t.id === 'hermano')?.de).toEqual({ id: b.id, name: b.name });
    expect(b.traits.find((t) => t.id === 'hermano')?.de).toEqual({ id: a.id, name: a.name });
  });

  it('si el hermano muere, quedan Pesadillas por él; si se marcha, se pierde', () => {
    for (const muere of [true, false]) {
      const { s, a, b } = partida();
      for (let i = 0; i < META.juntos; i++) juntos(s, [a, b]);
      if (muere) b.status = 'muerto';
      else s.heroes = s.heroes.filter((h) => h !== b);
      if (muere) expect(duelos(s, [a], [b])).toHaveLength(1);
      else hermanos(s);
      expect(ids(a)).not.toContain('hermano');
      expect(a.traits.find((t) => t.id === 'pesadillas')?.de?.id).toBe(muere ? b.id : undefined);
    }
  });

  it('si uno rechaza ser hermano, el otro tampoco lo es y vuelven a contar', () => {
    const { s, a, b } = partida();
    llena(a);
    for (let i = 0; i < META.juntos; i++) juntos(s, [a, b]);
    hermanos(s);
    expect(ids(b)).toContain('hermano');
    expect(responde(s, a, 'hermano', null)).toBe(true);
    expect(ids(b)).not.toContain('hermano');
    expect(caminos(a)).toEqual([]);
  });

  it('en un encargo de verdad: cuenta lo tumbado y los encargos juntos, y el informe lo trae', () => {
    let bestias = 0;
    let pares = 0;
    let ganan = 0;
    for (let i = 0; i < 40; i++) {
      let s = newGame(`gestas-encargo-${i}`);
      // A una bestia de Domador, para verlo saltar.
      for (const h of s.heroes) h.gestas = { bestias: META.bestias - 1 };
      const q = s.quests.find((x) => x.slots > 1);
      if (!q) continue;
      const van = s.heroes.filter((h) => h.status === 'ok').slice(0, q.slots);
      s = reduce(s, { type: 'send', questId: q.id, heroIds: van.map((h) => h.id) });
      const m = s.missions[0];
      const fin = m && journey(m).fight?.to;
      if (!m || !fin) continue;
      const dias = Math.max(1, m.quest.days);
      // Primero, a media pelea (se juega) y luego, al acabarla.
      for (const t of [journey(m).fight!.from + 0.001, fin + 0.001]) {
        const d = t * dias;
        s = tickMissions({
          ...s,
          clock: (d - Math.floor(d)) * DAY_SECONDS,
          missions: [{ ...s.missions[0]!, daysLeft: dias - Math.floor(d) }],
        }).next;
      }
      const vivos = s.heroes.filter((h) => van.some((v) => v.id === h.id) && h.status !== 'muerto');
      if (vivos.some((h) => (h.gestas?.bestias ?? 0) >= META.bestias)) bestias++;
      if (vivos.some((h) => Object.values(h.gestas?.juntos ?? {}).includes(1))) pares++;
      const r = s.reports.find((x) => x.gana?.some((g) => g.rasgo === 'domador'));
      if (r) {
        ganan++;
        const g = r.gana!.find((x) => x.rasgo === 'domador')!;
        const h = s.heroes.find((x) => x.id === g.id)!;
        expect(g.elige ? h.gestas?.espera?.[0]?.id : h.traits.at(-1)?.id).toBeTruthy();
      }
    }
    expect(pares).toBeGreaterThan(3);
    expect(bestias).toBeGreaterThan(0);
    expect(ganan).toBe(bestias);
  });
});
