import { afterEach, describe, expect, it } from 'vitest';
import { canSend, newGame, reduce } from './game';
import { generateHero } from './generate';
import type { GameState, Hero, Quest } from './model';
import { setBeta } from './motor/beta';
import { MORALE_LOW, skill, type SkillId } from './party';
import { partyScorer, questEstimate } from './resolve';
import { Rng } from './rng';
import { outlook, questFit, repeatParty, suggestParty } from './suggest';

/** Una partida con los héroes que se le den (copias del primero con cambios). */
function withHeroes(seed: string, ...changes: Partial<Hero>[]): GameState {
  const s = newGame(seed);
  const base = s.heroes[0]!;
  s.heroes = changes.map((c, i) => ({
    ...structuredClone(base),
    id: `x${i}`,
    name: `H${i}`,
    ...c,
  }));
  s.quests[0] = { ...s.quests[0]!, slots: 3 };
  return s;
}
const ids = (r: ReturnType<typeof suggestParty>) => ('ids' in r ? r.ids : []);

describe('grupo sugerido', () => {
  it('sugiere un grupo que se puede mandar, sin pasarse de plazas', () => {
    const s = newGame('sugerir');
    const q = s.quests[0]!;
    const r = suggestParty(s, q.id);
    expect('ids' in r).toBe(true);
    expect(ids(r).length).toBeGreaterThan(0);
    expect(ids(r).length).toBeLessThanOrEqual(q.slots);
    expect(canSend(s, q.id, ids(r))).toBeNull();
  });

  it('empieza por el que más ayuda', () => {
    const weak = { attrs: { F: 1, D: 1, M: 1 } };
    const strong = { attrs: { F: 9, D: 9, M: 9 } };
    const s = withHeroes('fuerte', weak, strong, weak);
    expect(ids(suggestParty(s, s.quests[0]!.id))[0]).toBe('x1');
  });

  it('no lleva a más gente de la que hace falta', () => {
    const s = withHeroes(
      'sobra',
      ...Array.from({ length: 3 }, () => ({ attrs: { F: 10, D: 10, M: 10 }, lvl: 9 })),
    );
    s.quests[0] = {
      ...s.quests[0]!,
      challenges: s.quests[0]!.challenges.map((c) => ({ ...c, diff: 1 })),
    };
    expect(ids(suggestParty(s, s.quests[0]!.id))).toHaveLength(1);
  });

  it('prueba todos los grupos: tres especialistas aunque ninguno sirva solo', () => {
    // Solo o de dos en dos no llegan al 2 %; los tres juntos, al 8 % (el de antes se paraba en uno).
    const bare = { traits: [], worn: {}, lvl: 1, morale: 60 };
    const s = withHeroes(
      'todos',
      { ...bare, cls: 'guerrero', attrs: { F: 10, D: 0, M: 0 } },
      { ...bare, cls: 'picaro', attrs: { F: 0, D: 10, M: 0 } },
      { ...bare, cls: 'mago', attrs: { F: 0, D: 0, M: 10 } },
      { ...bare, cls: 'guerrero', attrs: { F: 1, D: 1, M: 1 } },
    );
    const [g, p, m] = s.heroes;
    s.quests[0] = {
      ...s.quests[0]!,
      twist: undefined,
      challenges: [
        { skill: 'Combate', diff: skill(g!, 'Combate') + 4 },
        { skill: 'Trampas', diff: skill(p!, 'Trampas') + 4 },
        { skill: 'Arcano', diff: skill(m!, 'Arcano') + 4 },
      ],
    };
    const r = ids(suggestParty(s, s.quests[0]!.id));
    expect([...r].sort()).toEqual(['x0', 'x1', 'x2']);
    const party = s.heroes.filter((h) => r.includes(h.id));
    expect(questEstimate(s.quests[0]!, party, s.fac).total).toBeGreaterThan(0.05);
  });

  it('a igualdad, mejor quien no tiene la moral baja', () => {
    const s = withHeroes('moral', { morale: 20 }, { morale: 60 });
    expect(ids(suggestParty(s, s.quests[0]!.id))[0]).toBe('x1');
  });

  it('sin los de guardia, heridos o fuera; si no queda nadie, dice por qué', () => {
    const s = withHeroes(
      'nadie',
      { guard: true },
      { status: 'herido', days: 2 },
      { status: 'mision', days: 3 },
      {},
    );
    expect(ids(suggestParty(s, s.quests[0]!.id))).toEqual(['x3']);
    s.heroes[3]!.guard = true;
    expect(suggestParty(s, s.quests[0]!.id)).toEqual({
      why: 'Los que están en casa hacen guardia.',
    });
    s.heroes = s.heroes.filter((h) => !h.guard);
    expect(suggestParty(s, s.quests[0]!.id)).toEqual({ why: 'No hay nadie en casa para ir.' });
    expect(suggestParty(s, 'no-existe')).toMatchObject({ why: expect.stringMatching(/tablón/) });
  });

  it('como la última vez: repite el grupo y dice a quién se salta', () => {
    let s = withHeroes('repetir', {}, {}, {});
    s.quests[1] = { ...s.quests[1]!, slots: 3 };
    expect(repeatParty(s, s.quests[0]!.id)).toBeNull();
    s = reduce(s, { type: 'send', questId: s.quests[0]!.id, heroIds: ['x0', 'x1'] });
    expect(s.lastParty).toEqual(['x0', 'x1']);
    // Siguen fuera: no puede ir nadie, y lo dice.
    const q = s.quests[0]!.id;
    expect(repeatParty(s, q)).toMatchObject({
      from: 'ultima',
      ids: [],
      skipped: ['H0 está de misión', 'H1 está de misión'],
    });
    // Vuelven: uno herido.
    s.heroes[0]!.status = 'ok';
    s.heroes[1]!.status = 'herido';
    s.heroes[1]!.sex = 'f';
    expect(repeatParty(s, q)).toMatchObject({ ids: ['x0'], skipped: ['H1 sigue herida'] });
  });

  it('en una historia, el grupo de su paso anterior', () => {
    let s = withHeroes('historia', {}, {}, {});
    s.chains = [{ id: 'cadena', step: 1, status: 'activa', twists: 0, party: ['x2'] }];
    s.lastParty = ['x0'];
    s.quests[0] = { ...s.quests[0]!, chain: { id: 'cadena', step: 1 } };
    expect(repeatParty(s, s.quests[0]!.id)).toMatchObject({ from: 'paso', ids: ['x2'] });
    // Al mandar un paso, se apunta en la historia.
    s = reduce(s, { type: 'send', questId: s.quests[0]!.id, heroIds: ['x0', 'x1'] });
    expect(s.chains![0]!.party).toEqual(['x0', 'x1']);
  });
});

describe('las cuentas deprisa (partyScorer)', () => {
  afterEach(() => setBeta(false));

  /** Gente variada: gafes, amuletos, arrogantes, moral baja, heridas curadas a medias… */
  function crowd(seed: string, n: number): { s: GameState; q: Quest; rng: Rng } {
    const rng = new Rng(seed);
    const s = newGame(seed);
    s.fac.arm = rng.int(0, 3);
    s.heroes = Array.from({ length: n }, (_, i) => {
      const h = generateHero(rng, `y${i}`, { rank: 3, tab: 3 });
      h.lvl = rng.int(1, 9);
      h.morale = rng.int(10, 95);
      if (rng.chance(0.3)) h.hp = 0.4;
      if (rng.chance(0.25)) h.traits.push({ id: 'gafe', hidden: rng.chance(0.4) });
      if (rng.chance(0.2)) h.traits.push({ id: 'arrogante', hidden: rng.chance(0.3) });
      if (rng.chance(0.5))
        h.worn = {
          arma: {
            id: `i${i}`,
            name: 'Prueba',
            desc: '',
            value: 1,
            kind: 'arma',
            icon: 'espada',
            bonus: { Combate: rng.int(1, 3) },
            plus: rng.int(0, 2),
            ...(rng.chance(0.4) ? { perk: 'ward' as const } : {}),
          },
        };
      return h;
    });
    const skills: SkillId[] = ['Combate', 'Trampas', 'Arcano', 'Supervivencia'];
    const q: Quest = {
      ...s.quests[0]!,
      chain: undefined,
      slots: rng.int(2, 4),
      twist: rng.chance(0.5) ? 'emboscada' : undefined,
      challenges: Array.from({ length: rng.int(1, 3) }, () => ({
        skill: rng.pick(skills),
        diff: rng.int(6, 34),
      })),
    } as Quest;
    s.quests = [q];
    return { s, q, rng };
  }

  /** El de antes: cada grupo, entero, con `canSend` y `questEstimate`. */
  function slow(s: GameState, q: Quest): string[] {
    const pool = s.heroes.filter((h) => h.status === 'ok' && !h.guard);
    const score = (party: Hero[]) =>
      questEstimate(q, party, s.fac).total -
      party.filter((h) => h.morale < MORALE_LOW).length * 0.05;
    const bestOf: { party: Hero[]; v: number }[] = [];
    const walk = (from: number, pick: Hero[]) => {
      if (pick.length) {
        const ids = pick.map((h) => h.id);
        if (canSend(s, q.id, ids)) return;
        const v = score(pick);
        const k = pick.length - 1;
        if (!bestOf[k] || v > bestOf[k].v) bestOf[k] = { party: pick, v };
      }
      if (pick.length >= q.slots) return;
      for (let i = from; i < pool.length; i++) walk(i + 1, [...pick, pool[i]!]);
    };
    walk(0, []);
    let chosen: { party: Hero[]; v: number } | undefined;
    for (const b of bestOf)
      if (b && (!chosen || b.v >= chosen.v + 0.02 * (b.party.length - chosen.party.length)))
        chosen = b;
    return (chosen?.party ?? []).sort((a, b) => score([b]) - score([a])).map((h) => h.id);
  }

  for (const beta of [false, true])
    it(`da lo mismo que probar cada grupo entero${beta ? ' (con Beta)' : ''}`, () => {
      setBeta(beta);
      for (let k = 0; k < 40; k++) {
        const { s, q, rng } = crowd(`deprisa-${k}`, 9);
        expect(ids(suggestParty(s, q.id))).toEqual(slow(s, q));
        // Y cada estimación, clavada (sin redondeos distintos).
        const sums = partyScorer(q, s.heroes, s.fac, s.arbol);
        const pick: Hero[] = [];
        for (let i = rng.int(0, 2); i < s.heroes.length && pick.length < 5; i += rng.int(1, 3)) {
          pick.push(s.heroes[i]!);
          expect(sums.push(i)).toBe(questEstimate(q, pick, s.fac, s.arbol).total);
        }
      }
    });

  it('con muchos héroes no rehace cada grupo', () => {
    // Lo que se cuenta es el trabajo, no el tiempo: leer el equipo de cada uno, unas pocas veces.
    const { s, q } = crowd('muchos', 34);
    q.slots = 4;
    let reads = 0;
    s.heroes = s.heroes.map(
      (h) =>
        new Proxy(h, {
          get: (o, k) => {
            if (k === 'attrs') reads++;
            return Reflect.get(o, k) as unknown;
          },
        }),
    );
    suggestParty(s, q.id);
    expect(reads).toBeLessThan(34 * 100);
  });
});

describe('la nota del tablón y la hoja', () => {
  it('la nota dice cómo saldría con el grupo sugerido', () => {
    const s = newGame('nota');
    const q = s.quests[0]!;
    const o = outlook(s, q.id);
    if (!('ids' in o)) throw new Error('debería haber grupo');
    const party = o.ids.map((id) => s.heroes.find((h) => h.id === id)!);
    expect(o.est.total).toBeCloseTo(questEstimate(q, party, s.fac).total);
    expect(o.est.rows).toHaveLength(q.challenges.length);
    // Sin nadie en casa, dice por qué.
    s.heroes.forEach((h) => (h.status = 'mision'));
    expect(outlook(s, q.id)).toEqual({ why: 'No hay nadie en casa para ir.' });
  });

  it('en la hoja va antes quien cubre más de lo que pide, sin que pese pasarse', () => {
    const s = withHeroes('aporte', {});
    const base = { ...s.heroes[0]!, traits: [], worn: {}, lvl: 1, morale: 60 };
    const q = {
      challenges: [
        { skill: 'Combate' as const, diff: 6 },
        { skill: 'Arcano' as const, diff: 6 },
      ],
    };
    // Un guerrero muy fuerte solo en combate frente a uno que cubre las dos pruebas a medias.
    const bruto = { ...base, cls: 'guerrero' as const, attrs: { F: 20, D: 0, M: 0 } };
    const mixto = { ...base, cls: 'clerigo' as const, attrs: { F: 5, D: 0, M: 9 } };
    expect(skill(bruto, 'Combate')).toBeGreaterThan(skill(mixto, 'Combate'));
    expect(questFit(q, mixto)).toBeGreaterThan(questFit(q, bruto));
  });
});
