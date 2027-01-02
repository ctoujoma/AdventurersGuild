import { describe, expect, it } from 'vitest';
import { DAY_SECONDS, EXP_CAMP, MAX_CANDIDATES } from './balance';
import {
  canExpedition,
  canKeepOn,
  arrive,
  conUnidos,
  distAt,
  dropBundle,
  expSlots,
  itemGlow,
  matGlow,
  optionIssue,
  optionRisk,
  partyCap,
  pendingFight,
  potionsMax,
  safeOption,
  setAvisarPeleas,
  headingOpen,
  hurtSlow,
  HOUR,
  expWeather,
  stepExpeditions,
  sucesoMsg,
  battleSetup,
  guardianMult,
  guardianTormenta,
  nextGuardian,
} from './expedition';
import { emptyStats } from './feats';
import { endDay, newGame, reduce, tick } from './game';
import type { BossFight, Expedition, GameState, Hero } from './model';
import { GEAR } from '../data/items';
import { LANGS, textsOf, tx } from '../textos';
import { EXP_EVENTS } from '../data/expEvents';
import { marchNow, replayNow } from '../ui/expedition';
import { replayCombat } from './motor';
import { Rng } from './rng';
import { setBeta } from './motor/beta';

/** Una partida con veterano, comida de sobra y la sala de mapas a nivel 3 (4 por grupo). */
function ready(seed = 'expedicion'): GameState {
  const s = newGame(seed);
  s.stats = { ...emptyStats(), maxLvl: 8 };
  s.food = 60;
  for (const h of s.heroes) {
    h.lvl = 8;
    h.status = 'ok';
    delete h.guard;
    delete h.job;
  }
  s.building.rooms.find((r) => r.type === 'mapas')!.level = 3;
  return s;
}

/** Pasa días enteros con el juego abierto (el reloj a saltos de `step` segundos). */
function play(s: GameState, days: number, step = 5): GameState {
  for (let d = 0; d < days; d++) {
    for (let c = step; c <= DAY_SECONDS; c += step) s = reduce(s, { type: 'tick', to: c });
    s = endDay(s);
  }
  return s;
}

describe('expediciones', () => {
  it('se abren con el primer veterano y con la sala de mapas', () => {
    const s = ready();
    const ids = s.heroes.slice(0, 2).map((h) => h.id);
    expect(canExpedition(s, 'bosque', ids, 10)).toBeNull();
    expect(canExpedition(s, 'sierra', ids, 10)).toMatch(/5 días/);
    expect(canExpedition({ ...s, expBest: { bosque: 5 } }, 'sierra', ids, 10)).toBeNull();
    expect(canExpedition({ ...s, expBest: { bosque: 5 } }, 'marismas', ids, 10)).toMatch(/6 días/);
    expect(canExpedition(s, 'bosque', ids, 3)).toMatch(/raciones/);
    expect(canExpedition(s, 'bosque', ids, 999)).toMatch(/despensa/);
    expect(canExpedition({ ...s, stats: emptyStats() }, 'bosque', ids, 10)).toMatch(/veterano/);
    expect(partyCap(s)).toBe(4);
    expect(expSlots(s)).toBe(1);
  });

  it('salen con sus raciones, van más lejos cada día y vuelven solos', () => {
    let s = ready();
    const ids = s.heroes.slice(0, 2).map((h) => h.id);
    const food = s.food;
    s = reduce(s, { type: 'expedition', heading: 'bosque', heroIds: ids, rations: 12 });
    expect(s.food).toBe(food - 12);
    expect(s.expeditions).toHaveLength(1);
    expect(s.heroes.find((h) => h.id === ids[0])!.status).toBe('mision');
    s = play(s, 2);
    const e = s.expeditions?.[0];
    if (e) expect(distAt(e)).toBeGreaterThanOrEqual(1);
    s = play(s, 10);
    expect(s.expeditions ?? []).toHaveLength(0);
    const r = s.reports.find((x) => tx(x.title).startsWith('Expedición al bosque'));
    expect(r).toBeTruthy();
    for (const id of ids) expect(s.heroes.find((h) => h.id === id)!.status).not.toBe('mision');
  });

  it('pasa lo mismo con el juego abierto que cerrado', () => {
    let a = ready('igual');
    const ids = a.heroes.slice(0, 3).map((h) => h.id);
    a = reduce(a, { type: 'expedition', heading: 'bosque', heroIds: ids, rations: 18 });
    let b = structuredClone(a);
    a = play(a, 3);
    for (let d = 0; d < 3; d++) b = endDay(tick(b, DAY_SECONDS), true);
    const log = (s: GameState) => (s.expeditions?.[0]?.log ?? []).map((l) => tx(l.t));
    expect(log(a).length).toBeGreaterThan(3);
    expect(log(b)).toEqual(log(a));
  });

  it('se les puede mandar volver: la vuelta tarda la mitad', () => {
    let s = ready('vuelta');
    const ids = s.heroes.slice(0, 1).map((h) => h.id);
    s = reduce(s, { type: 'expedition', heading: 'bosque', heroIds: ids, rations: 20 });
    s = play(s, 2);
    const id = s.expeditions![0]!.id;
    s = reduce(s, { type: 'expBack', id });
    const e = s.expeditions![0]!;
    expect(e.turn?.why).toBe('jugador');
    const far = distAt(e);
    stepExpeditions(s, e.from + (e.hours + Math.ceil(far * 12) - 1) * (DAY_SECONDS / 24));
    expect(s.expeditions).toHaveLength(1);
    s = play(s, Math.ceil(far / 2) + 1);
    expect(s.expeditions ?? []).toHaveLength(0);
  });

  it('tras mandarles volver, pueden seguir explorando desde donde van', () => {
    let s = ready('seguir');
    const ids = s.heroes.slice(0, 1).map((h) => h.id);
    s = reduce(s, { type: 'expedition', heading: 'bosque', heroIds: ids, rations: 20 });
    s = play(s, 1);
    const id = s.expeditions![0]!.id;
    s = reduce(s, { type: 'expBack', id });
    // Medio día de vuelta y se lo piensan mejor.
    const half = s.expeditions![0]!;
    stepExpeditions(s, half.from + (half.hours + 3) * (DAY_SECONDS / 24));
    const e = s.expeditions![0]!;
    const far = distAt(e);
    s = reduce(s, { type: 'expOn', id });
    const on = s.expeditions![0]!;
    expect(on.turn).toBeUndefined();
    expect(distAt(on)).toBeCloseTo(far);
    expect(tx(on.log.at(-1)!.t)).toMatch(/siguen? adelante/);
    // Y vuelven a alejarse.
    stepExpeditions(s, on.from + (on.hours + 2) * (DAY_SECONDS / 24));
    expect(distAt(s.expeditions![0]!)).toBeGreaterThan(far);
    // Solo si la vuelta fue por su recado: de nuevo seguir no hace nada.
    expect(reduce(s, { type: 'expOn', id })).toBe(s);
  });

  it('si vuelven por un herido grave y se recupera, pueden dar media vuelta', () => {
    let s = ready('retomar');
    const ids = s.heroes.slice(0, 2).map((h) => h.id);
    s = reduce(s, { type: 'expedition', heading: 'bosque', heroIds: ids, rations: 20 });
    s = play(s, 1);
    const id = s.expeditions![0]!.id;
    s = reduce(s, { type: 'expBack', id });
    s = structuredClone(s);
    const e = s.expeditions![0]!;
    const hurt = s.heroes.find((h) => h.id === ids[0])!;
    s.heroes.find((h) => h.id === ids[1])!.hp = 1;
    e.turn!.why = 'herido';
    hurt.hp = 0.1;
    // Mientras siga grave, no.
    expect(canKeepOn(s, e)).toBe(false);
    expect(reduce(s, { type: 'expOn', id })).toBe(s);
    // Con una poción pasa del 20 %: ya pueden.
    e.potions = 1;
    s = reduce(s, { type: 'drink', heroId: ids[0]!, expId: id });
    expect(canKeepOn(s, s.expeditions![0]!)).toBe(true);
    const on = reduce(s, { type: 'expOn', id }).expeditions![0]!;
    expect(on.turn).toBeUndefined();
    expect(tx(on.log.at(-1)!.t)).toContain('retoman la expedición');
    // Por raciones, aunque estén sanos, no.
    const poor = structuredClone(s);
    poor.expeditions![0]!.turn!.why = 'raciones';
    expect(canKeepOn(poor, poor.expeditions![0]!)).toBe(false);
  });

  it('si cae alguien, dan la vuelta', () => {
    let s = ready('caer');
    const ids = s.heroes.slice(0, 2).map((h) => h.id);
    s = reduce(s, { type: 'expedition', heading: 'bosque', heroIds: ids, rations: 20 });
    s.heroes.find((h) => h.id === ids[0])!.hp = 0;
    // Una pelea perdida con el otro en pie hace volver; aquí lo forzamos con un día largo lejos.
    s = play(s, 14);
    expect(s.expeditions ?? []).toHaveLength(0);
  });
});

describe('expediciones: sucesos con decisión y peleas', () => {
  /** Una expedición en marcha de un solo héroe (un guerrero) con un suceso a elegir. */
  function waiting(kind: Parameters<typeof raiseFor>[1]) {
    let s = ready('suceso');
    const h = s.heroes[0]!;
    h.cls = 'guerrero';
    s = reduce(s, { type: 'expedition', heading: 'bosque', heroIds: [h.id], rations: 20 });
    raiseFor(s, kind);
    return s;
  }
  function raiseFor(s: GameState, kind: 'cofre' | 'guardian' | 'santuario') {
    const e = s.expeditions![0]!;
    e.pending = { kind, h: e.hours, until: e.hours + 6 };
  }

  it('esperan parados al plazo y, si nadie dice nada, eligen con prudencia', () => {
    let s = waiting('cofre');
    const e0 = structuredClone(s.expeditions![0]!);
    s = play(s, 1);
    const e = s.expeditions![0]!;
    // (El cofre ya se resolvió; puede haber salido otro suceso después.)
    expect(e.pending?.kind).not.toBe('cofre');
    expect(e.idle).toBeGreaterThanOrEqual(6);
    expect(e.log.some((l) => tx(l.t).includes('prudencia'))).toBe(true);
    expect(e.log.some((l) => tx(l.t).includes('Mejor no tocar'))).toBe(true);
    expect(distAt(e)).toBeLessThan(distAt({ ...e, idle: 0 }) + 1e-9);
    expect(e0.idle ?? 0).toBe(0);
  });

  it('las opciones de una clase que no va salen tachadas', () => {
    const s = waiting('cofre');
    const e = s.expeditions![0]!;
    expect(optionIssue(s, e, 'forzar')).toBeNull();
    expect(optionIssue(s, e, 'ganzua')).toMatch(/pícaro/);
    expect(optionRisk(s, e, 'forzar').level).toBeGreaterThanOrEqual(0);
  });

  it('elegir resuelve ya; silenciar decide con prudencia', () => {
    let s = waiting('cofre');
    const id = s.expeditions![0]!.id;
    s = reduce(s, { type: 'expChoose', id, option: 'forzar' });
    expect(s.expeditions![0]!.pending).toBeUndefined();
    let m = waiting('santuario');
    m = reduce(m, { type: 'expMute', id: m.expeditions![0]!.id, on: true });
    expect(m.expeditions![0]!.pending).toBeUndefined();
    expect(m.expeditions![0]!.mute).toBe(true);
  });

  it('las peleas quedan guardadas y se repiten igual', () => {
    let s = waiting('guardian');
    const id = s.expeditions![0]!.id;
    s = reduce(s, { type: 'expChoose', id, option: 'pelear' });
    const f =
      s.expeditions?.[0]?.log.find((l) => l.fight)?.fight ??
      s.reports[0]?.exp?.log.find((l) => l.fight)?.fight;
    expect(f).toBeTruthy();
    expect(replayCombat(f!.sim!.setup).won).toBe(f!.won);
  });

  it('con Beta, el gafe oculto se descubre tras su primera pelea (T2.4)', () => {
    for (const beta of [false, true]) {
      setBeta(beta);
      let s = waiting('guardian');
      const h = s.heroes.find((x) => x.id === s.expeditions![0]!.heroIds[0])!;
      h.traits = [{ id: 'valiente' }, { id: 'gafe', hidden: true }];
      s = reduce(s, { type: 'expChoose', id: s.expeditions![0]!.id, option: 'pelear' });
      const gafe = s.heroes.find((x) => x.id === h.id)!.traits.find((t) => t.id === 'gafe')!;
      const log = s.expeditions?.[0]?.log ?? s.reports.find((r) => r.exp)!.exp!.log;
      expect(!gafe.hidden).toBe(beta);
      expect(log.some((l) => tx(l.t).includes('es gafe'))).toBe(beta);
    }
    setBeta(false);
  });

  it('el segundo guardián del bosque es el Viejo Colmillo, con su pelea', () => {
    let s = waiting('guardian');
    const e = s.expeditions![0]!;
    e.pending!.foe = 1;
    s = reduce(s, { type: 'expChoose', id: e.id, option: 'pelear' });
    const lines = s.expeditions?.[0]?.log ?? s.reports[0]?.exp?.log ?? [];
    const f = lines.find((l) => l.fight)?.fight;
    expect(f?.exp?.guardian).toBe(true);
    expect(f?.exp?.foe).toBe(1);
    expect(tx(f!.foe)).toMatch(/Viejo Colmillo/);
  });

  it('el guardián que vuelve pelea más fuerte, con más esbirros, y queda apuntado', () => {
    let s = waiting('guardian');
    const e = s.expeditions![0]!;
    e.pending = { ...e.pending!, foe: 1, vuelta: 2 };
    expect(guardianMult(1, 2)).toBeGreaterThan(guardianMult(1));
    const normal = battleSetup(s, e, 12, 1, guardianMult(1), true).units;
    const vuelve = battleSetup(s, e, 12, 1, guardianMult(1, 2), true, 0.5, undefined, 2).units;
    const enemigos = (u: typeof normal) => u.filter((x) => x.side === 'e').length;
    expect(enemigos(vuelve)).toBe(enemigos(normal) + 2);
    s = reduce(s, { type: 'expChoose', id: e.id, option: 'pelear' });
    const lines = s.expeditions?.[0]?.log ?? s.reports[0]?.exp?.log ?? [];
    expect(lines.find((l) => l.fight)?.fight?.exp?.vuelta).toBe(2);
  });
});

describe('expediciones: el mapa (parajes, fardos y récords)', () => {
  function out(seed: string, mute = false) {
    let s = ready(seed);
    const h = s.heroes[0]!;
    h.cls = 'guerrero';
    s = reduce(s, { type: 'expedition', heading: 'bosque', heroIds: [h.id], rations: 20 });
    if (mute) s.expeditions![0]!.mute = true;
    return s;
  }
  const site = {
    id: 'p1',
    kind: 'cueva' as const,
    heading: 'bosque' as const,
    dist: 0.3,
    side: 0,
    day: 1,
  };

  it('un paraje sin ver vuelve a salir al pasar; entrar lo deja visto', () => {
    let s = out('paraje');
    s.expSites = [{ ...site }];
    s = play(s, 1);
    const e = s.expeditions![0]!;
    expect(e.passed).toContain('p1');
    expect(e.log.some((l) => tx(l.t).includes('dejó sin explorar'))).toBe(true);
    if (e.pending) {
      expect(e.pending.site).toBe('p1');
      s = reduce(s, { type: 'expChoose', id: e.id, option: 'entrar' });
      expect(s.expSites![0]!.done).toBe(s.day);
    } else expect(s.expSites![0]!.done).toBeUndefined();
  });

  it('cada suceso tiene el nombre de su placa en la carta, en todos los idiomas', () => {
    for (const l of LANGS)
      for (const k of Object.keys(EXP_EVENTS))
        expect(textsOf(l), `${l}: ${k}`).toHaveProperty(`expediciones.carta.quien.${k}`);
  });

  it('entrar a por los murciélagos avisa del riesgo de la pelea', () => {
    setBeta(true);
    const s = out('nido-riesgo');
    const e = s.expeditions![0]!;
    e.pending = { kind: 'nido', h: e.hours, until: e.hours + 4 };
    for (const id of e.heroIds) s.heroes.find((h) => h.id === id)!.hp = 0.05;
    expect(optionRisk(s, e, 'entrar').level).toBe(3);
    setBeta(false);
  });

  it('en la cueva con murciélagos siempre hay pelea, dentro, y botín si ganan', () => {
    setBeta(true);
    let gana = 0;
    for (let i = 0; i < 30 && !gana; i++) {
      let s = out(`nido-${i}`);
      s.expSites = [{ ...site, kind: 'nido' }];
      s = play(s, 1);
      const e = s.expeditions![0]!;
      // (Sin otra pelea antes, por el camino.)
      if (e.pending?.site !== 'p1' || e.log.some((l) => l.fight)) continue;
      s = reduce(s, { type: 'expChoose', id: e.id, option: 'entrar' });
      expect(s.expeditions![0]!.pending).toMatchObject({ kind: 'pelea', tras: 'nido', foe: 6 });
      // Al decidir si se juega, la escena ya está dentro.
      expect(marchNow(s, s.expeditions![0]!)).toMatchObject({ mode: 'wait', lugar: 'gruta' });
      expect(tx(sucesoMsg(s.expeditions![0]!.pending!))).toBe('pelea en la cueva');
      s = reduce(s, { type: 'expChoose', id: e.id, option: 'solos' });
      const log = s.expeditions![0]?.log ?? [];
      const f = log.find((l) => l.fight)?.fight;
      if (f) expect(f.exp?.gruta).toBe(true);
      if (f?.won) {
        gana++;
        expect(log.some((l) => tx(l.t).includes('Con la cueva en silencio'))).toBe(true);
      }
    }
    setBeta(false);
    expect(gana).toBe(1);
  });

  it('si sale mal al entrar en la cueva, pelean dentro (la gruta, con Beta)', () => {
    let f: BossFight | undefined;
    for (let i = 0; i < 60 && !f; i++) {
      let s = out(`gruta-${i}`);
      s.expSites = [{ ...site }];
      s = play(s, 1);
      const e = s.expeditions![0]!;
      // (Sin otra pelea antes, por el camino.)
      if (e.pending?.site !== 'p1' || e.log.some((l) => l.fight)) continue;
      s = reduce(s, { type: 'expChoose', id: e.id, option: 'entrar' });
      f = s.expeditions![0]?.log.find((l) => l.fight)?.fight;
    }
    expect(f?.exp?.gruta).toBe(true);
    const s = ready('gruta');
    expect(replayNow(s, f!)?.lugar).toBeUndefined();
    setBeta(true);
    try {
      expect(replayNow(s, f!)?.lugar).toBe('gruta');
    } finally {
      setBeta(false);
    }
  });

  it('silenciada, sigue de largo y el paraje queda para otra vez', () => {
    let s = out('paraje-mudo', true);
    s.expSites = [{ ...site }];
    s = play(s, 1);
    const e = s.expeditions![0]!;
    expect(e.pending).toBeUndefined();
    expect(e.log.some((l) => tx(l.t).includes('prudencia'))).toBe(true);
    expect(s.expSites![0]!.done).toBeUndefined();
  });

  it('si caen todos, lo que no cargan queda como fardo y otra expedición lo recoge', () => {
    let s = out('fardo');
    const e = s.expeditions![0]!;
    e.bag.gold = 90;
    e.bag.mats = { madera: 6 };
    dropBundle(s, e, new Rng('x'), 0.3);
    expect(e.bag.gold).toBe(30);
    expect(e.bag.mats.madera).toBe(2);
    const b = s.expBundles![0]!;
    expect(b.gold).toBe(60);
    expect(b.mats.madera).toBe(4);
    // Otra expedición al bosque pasa por allí.
    s.expeditions = [];
    s.heroes[0]!.status = 'ok';
    s = reduce(s, {
      type: 'expedition',
      heading: 'bosque',
      heroIds: [s.heroes[0]!.id],
      rations: 20,
    });
    s = play(s, 1);
    expect(s.expBundles ?? []).toHaveLength(0);
    expect(s.stats!.expBundles).toBe(1);
    const e2 = s.expeditions![0]!;
    expect(e2.bag.gold).toBeGreaterThanOrEqual(60);
    expect(e2.log.some((l) => tx(l.t).includes('fardo del gremio'))).toBe(true);
  });

  it('al pasar el récord del rumbo lo apuntan; al volver, el récord sube', () => {
    let s = out('record');
    s.expBest = { bosque: 0.1 };
    s = play(s, 1);
    expect(s.expeditions![0]!.log.some((l) => tx(l.t).includes('récord'))).toBe(true);
    s = reduce(s, { type: 'expBack', id: s.expeditions![0]!.id });
    s = play(s, 2);
    expect(s.expBest!.bosque!).toBeGreaterThan(0.1);
    expect(s.stats!.expeditions).toBe(1);
  });

  it('lo que encuentran brilla según su rareza y lo raro se avisa', () => {
    expect([0, 1, 2, 3, 4].map((r) => itemGlow(r as 0))).toEqual([1, 1, 2, 3, 3]);
    expect(matGlow('cristal')).toBe(2);
    expect(matGlow('madera')).toBe(0);
    let s = out('brillo');
    const leg = GEAR.find((g) => g.rarity === 3)!;
    s.expBundles = [
      {
        id: 'f1',
        heading: 'bosque',
        dist: 0.3,
        side: 0,
        day: 1,
        who: ['Bruna'],
        gold: 5,
        mats: {},
        items: [{ id: 'iL', ...leg }],
      },
    ];
    const { news } = stepExpeditions(s, s.expeditions![0]!.from + DAY_SECONDS);
    const e = s.expeditions![0]!;
    expect(e.log.find((l) => tx(l.t).includes('fardo del gremio'))?.g).toBe(3);
    expect(news.some((n) => n.glow === 3 && n.big)).toBe(true);
    // Al volver, el informe guarda la mochila para «La mochila».
    s = reduce(s, { type: 'expBack', id: e.id });
    s = play(s, 2);
    const r = s.reports.find((x) => x.exp)!;
    expect(r.exp!.heading).toBe('bosque');
    expect(r.exp!.bag!.items!.some((it) => it.id === 'iL')).toBe(true);
    expect(r.exp!.days).toBeGreaterThanOrEqual(1);
  });
});

describe('expediciones: bloque 5 (rumbos, tiempo, pociones y la carta)', () => {
  it('se puede ir a los cuatro rumbos, cada uno con sus enemigos', () => {
    for (const heading of ['sierra', 'marismas', 'ruinas'] as const) {
      let s = ready(`rumbo-${heading}`);
      s.expBest = { bosque: 5, sierra: 6, marismas: 7 };
      const ids = s.heroes.slice(0, 2).map((h) => h.id);
      expect(canExpedition(s, heading, ids, 12)).toBeNull();
      s = reduce(s, { type: 'expedition', heading, heroIds: ids, rations: 12 });
      s = play(s, 8);
      const r = s.reports.find((x) => x.exp?.heading === heading);
      expect(r).toBeTruthy();
    }
  });

  it('el tiempo es el del rumbo lejos de casa, y la nieve gasta más raciones', () => {
    let s = ready('nieve');
    s.expBest = { bosque: 5 };
    const ids = s.heroes.slice(0, 2).map((h) => h.id);
    s = reduce(s, { type: 'expedition', heading: 'sierra', heroIds: ids, rations: 40 });
    const e0 = s.expeditions![0]!;
    expect(expWeather(e0)).toBe('claro');
    s = play(s, 6);
    const e = s.expeditions?.[0] ?? null;
    const log = e?.log ?? s.reports.find((x) => x.exp)!.exp!.log;
    // En seis días por la sierra, alguno nieva o hace viento (y se apunta).
    expect(log.some((l) => /nevar|viento/.test(tx(l.t)))).toBe(true);
  });

  it('las pociones son las hechas en la alquimia, curan por la noche y las que sobran vuelven', () => {
    let s = ready('pocion');
    expect(potionsMax(s)).toBe(0);
    const ids = [s.heroes[0]!.id];
    expect(canExpedition(s, 'bosque', ids, 12, false, 1)).toMatch(/alquimia/);
    s.potions = 3;
    s = reduce(s, { type: 'expedition', heading: 'bosque', heroIds: ids, rations: 12, potions: 2 });
    expect(s.potions).toBe(1);
    s.heroes.find((h) => h.id === ids[0])!.hp = 0.3;
    s = play(s, 1);
    const e = s.expeditions![0]!;
    expect(e.log.some((l) => tx(l.t).includes('bebe una poción'))).toBe(true);
    const left = e.potions ?? 0;
    s = reduce(s, { type: 'expBack', id: e.id });
    s = play(s, 2);
    expect(s.potions).toBe(1 + left);
  });

  it('con el primer veterano llega la carta, una vez y sin pisar otro tutorial', () => {
    let s = ready('carta');
    expect(s.expOpened).toBeUndefined();
    s = endDay(s);
    expect(s.expOpened).toBe(s.day);
    expect(s.reports.filter((r) => r.vet)).toHaveLength(1);
    s = endDay(s);
    expect(s.reports.filter((r) => r.vet)).toHaveLength(1);
    // Con el tutorial de obras en marcha, espera.
    let o = ready('carta-obras');
    o.tutorial = { step: 0, track: 'obras', letter: true, wait: true };
    o = endDay(o);
    expect(o.expOpened).toBeUndefined();
  });

  const out = (seed: string) => {
    const s = ready(seed);
    const h = s.heroes[0]!;
    return reduce(s, { type: 'expedition', heading: 'bosque', heroIds: [h.id], rations: 20 });
  };

  it('el que se une espera respuesta al volver: contratarlo, a la barra (sin pasar del tope) o que se vaya', () => {
    let s = out('arreglos');
    const e = s.expeditions![0]!;
    const g = { ...s.heroes[1]!, id: 'guest1', name: 'Invitado', fee: 10 };
    e.guest = g;
    while (s.candidates.length < MAX_CANDIDATES)
      s.candidates.push({ ...g, id: `c${s.candidates.length}` });
    const first = s.candidates[0]!.id;
    s = reduce(s, { type: 'expBack', id: e.id });
    s = play(s, 2);
    // Vuelve con ellos y espera: ni en la barra ni en el gremio.
    expect(s.joiners?.map((j) => j.id)).toEqual(['guest1']);
    expect(s.candidates.some((c) => c.id === 'guest1')).toBe(false);
    // Que se vaya.
    expect(reduce(s, { type: 'joiner', id: 'guest1', op: 'bye' }).joiners).toBeUndefined();
    // Contratarlo: cobra su prima y entra.
    const rich = { ...s, gold: 999 };
    const hired = reduce(rich, { type: 'joiner', id: 'guest1', op: 'hire' });
    expect(hired.heroes.some((h) => h.id === 'guest1')).toBe(true);
    expect(hired.gold).toBe(999 - 10);
    // Sin oro para la prima, no.
    expect(reduce({ ...s, gold: 0 }, { type: 'joiner', id: 'guest1', op: 'hire' })).toEqual({
      ...s,
      gold: 0,
    });
    // A la barra: nunca pasa del tope y el primero ya se fue.
    const bar = reduce(s, { type: 'joiner', id: 'guest1', op: 'bar' });
    expect(bar.candidates.length).toBeLessThanOrEqual(MAX_CANDIDATES);
    expect(bar.candidates.some((c) => c.id === 'guest1')).toBe(true);
    expect(bar.candidates.some((c) => c.id === first)).toBe(false);
    // Todos en el suelo con un suceso esperando.
    let t = out('nadie');
    const x = t.expeditions![0]!;
    t.heroes.find((h) => h.id === x.heroIds[0])!.hp = 0;
    x.pending = { kind: 'cofre', h: x.hours, until: x.hours };
    t = play(t, 1);
    const log = (t.expeditions?.[0] ?? null)?.log ?? t.reports.find((r) => r.exp)!.exp!.log;
    expect(log.some((l) => tx(l.t).startsWith('Nadie estaba'))).toBe(true);
  });

  it('la vida se guarda: entran con la suya, se curan algo de noche y vuelven con la que traen', () => {
    let s = out('vida');
    const h = s.heroes.find((x) => x.id === s.expeditions![0]!.heroIds[0])!;
    h.hp = 0.4;
    s = play(s, 1);
    const h1 = s.heroes.find((x) => x.id === h.id)!;
    const e = s.expeditions?.[0];
    // De noche, al acampar, algo mejor (si no les ha pasado nada peor) y avisado de que va herido.
    if (e && !e.log.some((l) => l.k === 'pelea' || l.won === false))
      expect(h1.hp!).toBeGreaterThan(0.4);
    // Ir con heridos les frena.
    if (e) expect(hurtSlow(e, s)).toBeGreaterThanOrEqual(0);
    // Al volver, la vida que traen manda: sigue «leve» o mejor, y en pie (no a la cama).
    s = reduce(s, { type: 'expBack', id: s.expeditions![0]!.id });
    s = play(s, 2);
    const back = s.heroes.find((x) => x.id === h.id)!;
    expect(back.status === 'ok' || back.status === 'herido').toBe(true);
    expect(back.hp).toBeDefined();
  });

  it('las partidas de antes (heridas contadas) pasan a vida al seguir', () => {
    let s = out('antes');
    const e = s.expeditions![0]!;
    const id = e.heroIds[0]!;
    e.hurt = { [id]: 1 };
    s = play(s, 1);
    expect(s.expeditions?.[0]?.hurt).toBeUndefined();
    expect(s.heroes.find((x) => x.id === id)!.hp!).toBeLessThan(1);
  });

  it('al volver con el récord que pide, se abre el rumbo siguiente (con aviso)', () => {
    const s = out('abre');
    s.expBest = { bosque: 4.9 };
    const e = s.expeditions![0]!;
    // Como si hubieran llegado a 5 días: media vuelta allí.
    e.turn = { h: e.hours, dist: 5.2, why: 'jugador', idle: 0 };
    e.hours = 0;
    const { news } = stepExpeditions(s, e.from + 12 * DAY_SECONDS);
    expect(s.expeditions ?? []).toHaveLength(0);
    expect(news.some((n) => n.big && /sierra/.test(tx(n.t)))).toBe(true);
    expect(headingOpen(s, 'sierra')).toBe(true);
  });

  it('un jefe a la vista espera al jugador: pelear, que peleen solos o escapar', () => {
    let s = out('jefe');
    const e = s.expeditions![0]!;
    e.pending = { kind: 'jefe', h: e.hours, until: e.hours + 24, foe: 3 };
    // Esperan parados hasta el día siguiente.
    s = reduce(s, { type: 'tick', to: (s.clock ?? 0) + 60 });
    expect(s.expeditions![0]!.pending?.kind).toBe('jefe');
    // Escapar: sin pelea (bien o con un golpe).
    s = reduce(s, { type: 'expChoose', id: e.id, option: 'escapar' });
    const x = s.expeditions?.[0] ?? null;
    if (x) {
      expect(x.pending).toBeUndefined();
      expect(x.log.some((l) => l.k === 'pelea')).toBe(false);
    }
    // Sin respuesta, pelean solos.
    let t = out('jefe-solos');
    const y = t.expeditions![0]!;
    y.pending = { kind: 'jefe', h: y.hours, until: y.hours + 1, foe: 3 };
    t = play(t, 1);
    const log = t.expeditions?.[0]?.log ?? t.reports.find((r) => r.exp)!.exp!.log;
    expect(log.some((l) => l.k === 'pelea')).toBe(true);
  });

  it('se puede dar una poción a mano (fuera, de las que llevan; en casa, de la alquimia)', () => {
    let s = out('beber');
    const e = s.expeditions![0]!;
    const h = s.heroes.find((x) => x.id === e.heroIds[0])!;
    h.hp = 0.3;
    e.potions = 1;
    s = reduce(s, { type: 'drink', heroId: h.id, expId: e.id });
    expect(s.heroes.find((x) => x.id === h.id)!.hp!).toBeCloseTo(0.65);
    expect(s.expeditions![0]!.potions).toBe(0);
    expect(reduce(s, { type: 'drink', heroId: h.id, expId: e.id })).toBe(s);
    // En casa.
    const home = s.heroes.find((x) => x.status === 'ok')!;
    home.hp = 0.4;
    s.potions = 2;
    s = reduce(s, { type: 'drink', heroId: home.id });
    expect(s.potions).toBe(1);
    expect(s.heroes.find((x) => x.id === home.id)!.hp!).toBeCloseTo(0.75);
  });

  it('quien acaba una pelea grave bebe una poción al momento', () => {
    let s = out('pocion-pelea');
    const e = s.expeditions![0]!;
    const h = s.heroes.find((x) => x.id === e.heroIds[0])!;
    h.hp = 0.15;
    e.potions = 2;
    e.pending = { kind: 'jefe', h: e.hours, until: e.hours + 24, foe: 3 };
    s = reduce(s, { type: 'expChoose', id: e.id, option: 'solos' });
    const x = s.expeditions?.[0];
    const log = x?.log ?? s.reports.find((r) => r.exp)!.exp!.log;
    expect(log.some((l) => tx(l.t).startsWith('Acabada la pelea'))).toBe(true);
    expect(s.heroes.find((y) => y.id === h.id)!.hp!).toBeGreaterThan(0);
  });

  it('se puede unir otro (los dos vuelven), y con dos no sale ninguno más', () => {
    const s0 = out('otro');
    const h = (n: number) => ({ ...s0.heroes[1]!, id: `guest${n}`, name: `Nuevo ${n}` });
    /** Cuántos viajeros se cruzan, en muchos viajes, con esos ya unidos. */
    const viajeros = (xs: Hero[]) => {
      let n = 0;
      for (let i = 0; i < 150; i++) {
        const s = structuredClone(s0);
        const e = s.expeditions![0]!;
        Object.assign(e, { seed: `cruce-${i}`, rations: 200 });
        conUnidos(e, xs);
        for (let k = 1; k <= 30 && s.expeditions?.length; k++) {
          // (Sin peleas perdidas ni bajas: solo importa con quién se cruzan.)
          for (const x of s.heroes) x.hp = 1;
          stepExpeditions(s, e.from + k * HOUR);
          if (e.pending?.kind === 'viajero') n++;
          delete e.pending;
          conUnidos(e, xs);
        }
      }
      return n;
    };
    const [solo, uno, dos] = [viajeros([]), viajeros([h(1)]), viajeros([h(1), h(2)])];
    expect(solo).toBeGreaterThan(uno);
    expect(uno).toBeGreaterThan(0);
    expect(dos).toBe(0);
    // Al volver esperan los dos.
    const e = s0.expeditions![0]!;
    conUnidos(e, [h(1), h(2)]);
    expect(marchNow(s0, e).crew.map((c) => c.id)).toEqual([...e.heroIds, 'guest1', 'guest2']);
    arrive(s0, e, []);
    expect(s0.joiners?.map((x) => x.id)).toEqual(['guest1', 'guest2']);
  });

  it('con un suceso esperando, en el visor están parados', () => {
    const s = out('parados');
    const e = s.expeditions![0]!;
    e.pending = { kind: 'jefe', h: e.hours, until: e.hours + 24, foe: 3 };
    const m = marchNow(s, e);
    expect(['wait', 'camp']).toContain(m.mode);
  });

  it('el que se une por el camino anda con ellos en el visor', () => {
    const s = out('invitado-visor');
    const e = s.expeditions![0]!;
    expect(marchNow(s, e).crew.some((c) => c.id === 'guest1')).toBe(false);
    e.guest = { ...s.heroes[1]!, id: 'guest1', name: 'Invitado' };
    expect(marchNow(s, e).crew.at(-1)?.id).toBe('guest1');
  });

  it('de noche, en el campamento, solo pasan cosas de campamento', () => {
    let s = ready('noche-campamento');
    s.expBest = { bosque: 5 };
    const ids = s.heroes.slice(0, 2).map((h) => h.id);
    s = reduce(s, { type: 'expedition', heading: 'bosque', heroIds: ids, rations: 40 });
    const e0 = s.expeditions![0]!;
    s = play(s, 6);
    const e = s.expeditions?.[0];
    const log = e?.log ?? s.reports.find((r) => r.exp)!.exp!.log;
    const hod = (h: number) => Math.floor(((e0.from + h * HOUR) % DAY_SECONDS) / HOUR);
    const night = log.filter((l) => l.h > 0 && hod(l.h) > EXP_CAMP);
    for (const l of night)
      expect(['noche', 'pelea', 'cura', 'herida', 'aviso', 'vuelta', 'llegada']).toContain(l.k);
  });

  it('las peleas guardan lo justo para repetirlas con la escena del visor', () => {
    let s = out('repeticion');
    const e = s.expeditions![0]!;
    e.pending = { kind: 'jefe', h: e.hours, until: e.hours + 24, foe: 3 };
    s = reduce(s, { type: 'expChoose', id: e.id, option: 'solos' });
    const log = s.expeditions?.[0]?.log ?? s.reports.find((r) => r.exp)!.exp!.log;
    const f = log.find((l) => l.fight)!.fight!;
    expect(f.exp?.heading).toBe('bosque');
    const m = replayNow(s, f)!;
    expect(m.mode).toBe('fight');
    expect(m.terrain).toBe('bosque');
    // Las guardadas antes (sin `exp`) también: el rumbo y el enemigo salen de sus textos.
    const old = { ...f, exp: undefined };
    const m2 = replayNow(s, old)!;
    expect(m2.mode).toBe('fight');
    expect(m2.terrain).toBe('bosque');
  });
});

describe('expediciones: qué se juega (T4.3, con Beta)', () => {
  /** Un grupo de dos en el bosque con una pelea esperando. */
  function fighting(kind: 'emboscada' | 'pelea' | 'guardian', more: { n?: number } = {}) {
    let s = ready('que-se-juega');
    const ids = s.heroes.slice(0, 2).map((h) => h.id);
    s = reduce(s, { type: 'expedition', heading: 'bosque', heroIds: ids, rations: 20 });
    const e = s.expeditions![0]!;
    e.pending = { kind, h: e.hours, until: e.hours + 2, foe: 0, ...more };
    return s;
  }
  const fightIn = (s: GameState) =>
    (s.expeditions?.[0]?.log ?? s.reports.find((r) => r.exp)!.exp!.log).find((l) => l.fight)?.fight;

  it('la emboscada grande sale con tantos como dicen los datos', () => {
    setBeta(true);
    const s = fighting('emboscada', { n: 6 });
    const f = pendingFight(s, s.expeditions![0]!.id)!;
    expect(f.sim!.setup.units.filter((u) => u.side === 'e')).toHaveLength(6);
    expect(f.exp?.heading).toBe('bosque');
    setBeta(false);
  });

  it('«Jugar» pelea la misma que se ve en directo, con sus órdenes', () => {
    setBeta(true);
    let s = fighting('emboscada', { n: 6 });
    const id = s.expeditions![0]!.id;
    const live = pendingFight(s, id)!;
    const run = replayCombat(live.sim!.setup, []);
    s = reduce(s, { type: 'expChoose', id, option: 'pelear', orders: [] });
    const f = fightIn(s)!;
    expect(f.sim!.auto).toBeUndefined();
    expect(f.won).toBe(run.won);
    expect(JSON.stringify(f.sim!.setup)).toBe(JSON.stringify(live.sim!.setup));
    setBeta(false);
  });

  it('si lo que eliges en un suceso acaba en pelea, espera para jugarla en directo', () => {
    setBeta(true);
    // (El oso se busca: pregunta; lo de las ruinas sorprende: se juega al momento.)
    for (const [kind, option, tras, sorpresa] of [
      ['oso', 'plantar', 'oso', undefined],
      ['ruinas', 'forzar', 'ruinas', true],
    ] as const) {
      let s = fighting('pelea');
      const e = s.expeditions![0]!;
      e.pending = { kind, h: e.hours, until: e.hours + 5 };
      for (const id of e.heroIds) s.heroes.find((h) => h.id === id)!.cls = 'guerrero';
      s = reduce(s, { type: 'expChoose', id: e.id, option });
      expect(s.expeditions![0]!.pending).toMatchObject({ kind: 'pelea', tras });
      expect(s.expeditions![0]!.pending!.sorpresa).toBe(sorpresa);
      expect(fightIn(s)).toBeUndefined();
      const live = pendingFight(s, e.id)!;
      expect(live.sim!.auto).toBeUndefined();
      s = reduce(s, { type: 'expChoose', id: e.id, option: 'pelear', orders: [] });
      expect(JSON.stringify(fightIn(s)!.sim!.setup)).toBe(JSON.stringify(live.sim!.setup));
      expect(s.expeditions?.[0]?.pending).toBeUndefined();
    }
    setBeta(false);
  });

  it('si nadie contesta, esperan sus horas y pelean solos', () => {
    setBeta(true);
    let s = fighting('pelea');
    s = play(s, 1);
    const f = fightIn(s);
    expect(f?.sim?.auto).toBe(true);
    setBeta(false);
  });

  it('una pelea vista entera en el visor queda marcada (la tira la pinta acabada)', () => {
    setBeta(true);
    let s = fighting('pelea');
    s = play(s, 1);
    const seed = fightIn(s)!.sim!.setup.seed;
    s = reduce(s, { type: 'peleaVista', seed });
    const l = s.expeditions![0]!.log.find((x) => x.fight?.sim?.setup.seed === seed);
    expect(l?.vista).toBe(true);
    // Otra vez, nada cambia.
    expect(reduce(s, { type: 'peleaVista', seed })).toBe(s);
    setBeta(false);
  });

  it('las peleas avisan con las opciones de jugar o auto-resolver', () => {
    setBeta(true);
    const s = fighting('emboscada');
    const e = s.expeditions![0]!;
    expect(optionIssue(s, e, 'pelear')).toBeNull();
    expect(optionIssue(s, e, 'solos')).toBeNull();
    expect(optionRisk(s, e, 'pelear').level).toBe(optionRisk(s, e, 'solos').level);
    setBeta(false);
  });

  it('con «avisar de todas», también avisan las peleas de siempre', () => {
    setBeta(true);
    for (const on of [false, true]) {
      setAvisarPeleas(on);
      let s = ready('avisar-todas');
      const ids = s.heroes.slice(0, 2).map((h) => h.id);
      s = reduce(s, { type: 'expedition', heading: 'bosque', heroIds: ids, rations: 30 });
      const kinds = new Set<string>();
      for (let d = 0; d < 6 && s.expeditions?.length; d++) {
        for (let c = 5; c <= DAY_SECONDS; c += 5) {
          s = reduce(s, { type: 'tick', to: c });
          const e = s.expeditions?.[0];
          if (!e?.pending) continue;
          kinds.add(e.pending.kind);
          s = reduce(s, { type: 'expChoose', id: e.id, option: safeOption(e.pending.kind) });
        }
        s = endDay(s);
      }
      expect(kinds.has('pelea')).toBe(on);
    }
    setAvisarPeleas(false);
    setBeta(false);
  });
});

describe('expediciones: los tres guardianes y sus vueltas', () => {
  const exp = (o: Partial<Expedition> = {}) => ({ heading: 'bosque', ...o }) as Expedition;

  it('cada uno sale en su ventana, uno tras otro, y seguro al acabarla', () => {
    expect(nextGuardian(exp(), 3.9)).toBeNull();
    expect(nextGuardian(exp(), 4)).toMatchObject({ n: 0, vuelta: 0 });
    expect(nextGuardian(exp(), 4)!.p).toBeLessThan(0.5);
    expect(nextGuardian(exp(), 6)!.p).toBe(1);
    expect(nextGuardian(exp({ guardians: 1 }), 8)).toBeNull();
    expect(nextGuardian(exp({ guardians: 1 }), 9)).toMatchObject({ n: 1 });
    expect(nextGuardian(exp({ guardians: 2 }), 14)).toBeNull();
    expect(nextGuardian(exp({ guardians: 2 }), 17)).toMatchObject({ n: 2, p: 1 });
    // Las partidas de antes: con el 1.º y el 2.º ya vistos, toca el 3.º.
    expect(nextGuardian(exp({ guardian: true, guardian2: true }), 15)).toMatchObject({ n: 2 });
  });

  it('pasado el 3.º, cada 4 días vuelve uno, por orden y cada vez una vuelta más', () => {
    expect(nextGuardian(exp({ guardians: 3, guardAt: 16 }), 19)).toBeNull();
    expect(nextGuardian(exp({ guardians: 3, guardAt: 16 }), 20)).toEqual({ n: 0, vuelta: 1, p: 1 });
    expect(nextGuardian(exp({ guardians: 4, guardAt: 20 }), 24)).toMatchObject({ n: 1, vuelta: 2 });
    expect(nextGuardian(exp({ guardians: 6, guardAt: 28 }), 32)).toMatchObject({ n: 0, vuelta: 4 });
  });

  it('el cielo se cierra siempre con el 3.º y a veces con los otros (por semilla)', () => {
    const seeds = Array.from({ length: 400 }, (_, i) => `s${i}`);
    expect(seeds.every((x) => guardianTormenta(x, 2))).toBe(true);
    expect(seeds.every((x) => guardianTormenta(x, 2, 3))).toBe(true);
    const share = seeds.filter((x) => guardianTormenta(x, 0)).length / seeds.length;
    expect(share).toBeGreaterThan(0.15);
    expect(share).toBeLessThan(0.35);
    expect(seeds.map((x) => guardianTormenta(x, 1))).toEqual(
      seeds.map((x) => guardianTormenta(x, 1)),
    );
  });
});
