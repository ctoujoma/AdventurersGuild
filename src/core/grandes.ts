/**
 * Los grandes encargos y los humildes (usuario, 29 dic): desde Plata, algunos encargos del tablón son
 * grandes, más duros y mucho mejor pagados, y más a menudo cuanto más alto el rango. Con Beta, más de
 * la mitad son contra un enemigo con nombre que el gremio ya conoce: un guardián de las expediciones o
 * un jefe ya vencido en su historia (rara vez, en su versión fuerte, y entonces pueden pasar de 2.000).
 * Solo dan oro: ni el botín ni las legendarias que ese enemigo da en su sitio.
 *
 * Y para que los nuevos no se queden sin nada a su medida, siempre hay uno humilde de más.
 */
import type { BossKind } from '../data/bosses';
import { conocido } from './bestiary';
import { generateQuest, homeFight, homePower } from './generate';
import { clasesDe } from './hilos';
import { GRANDE, HUMILDE, rangoEncargos, rankIndex } from './balance';
import { guaridas, jefeMsg } from './guaridas';
import type { BossFight, GameState, Quest } from './model';
import { isBeta } from './motor/beta';
import type { Rng } from './rng';
import { GUARDIANES_SUELTOS, guardianDe } from '../data/rivales';
import { PLACE_INFO, placeMsg } from '../data/places';
import { TERRAIN } from './expedition';
import { msg, type Txt } from '../textos';

/** Los encargos que van aparte: no cuentan para lo que cabe en el tablón. */
export const cuentaEnTablon = (q: Quest): boolean =>
  !q.chain && !q.rescue && !q.rumor && !q.urgent && !q.caravan && !q.guarida && !q.humilde;

/** Un encargo del tablón, a la medida de la casa. */
export function encargo(s: GameState, rng: Rng): Quest {
  return generateQuest(
    rng,
    `q${s.uid++}`,
    rangoEncargos(s.rep),
    `i${s.uid++}`,
    s.mode === 'libre',
    undefined,
    homePower(s.heroes, s.fac),
    homeFight(s.heroes, s.fac),
    clasesDe(s),
  );
}

/** Lo que llega al tablón al amanecer: uno corriente o, a veces, uno grande. */
export function nuevoEncargo(s: GameState, rng: Rng): Quest {
  const r = rankIndex(s.rep);
  const p = GRANDE.sale[r] ?? 0;
  const ya = s.quests.filter((q) => q.grande).length;
  if (!p || ya >= GRANDE.aLaVez || !rng.chance(p)) return encargo(s, rng);
  return grandeEncargo(s, rng);
}

const a5 = (n: number) => Math.round(n / 5) * 5;

/** Un gran encargo: contra un enemigo con nombre (si se conoce alguno) o, sin él, uno muy duro. */
export function grandeEncargo(s: GameState, rng: Rng): Quest {
  const rivales = rivalesDe(s);
  if (rivales.length && rng.chance(GRANDE.rival)) return conRival(s, rng, rng.pick(rivales));
  let q = encargo(s, rng);
  for (let i = 0; i < 12 && q.slots < 3; i++) q = encargo(s, rng);
  return {
    ...q,
    challenges: q.challenges.map((c) => ({ ...c, diff: Math.round(c.diff * GRANDE.dureza) })),
    danger: 3,
    dangerHidden: undefined,
    reward: a5(q.reward * GRANDE.paga),
    grande: {},
  };
}

type Rival = { boss: BossKind; vez: number; lugar: string } | { guardian: string };

/** Contra quién puede ser: guardianes que ya les han salido y jefes con su historia acabada. */
export function rivalesDe(s: GameState): Rival[] {
  if (!isBeta()) return [];
  return [
    ...GUARDIANES_SUELTOS.filter((k) => conocido(s, `guardian:${k}`)).map((k) => ({ guardian: k })),
    ...guaridas(s).map((g) => ({ boss: g.boss, vez: g.vez, lugar: g.lugar })),
  ];
}

function conRival(s: GameState, rng: Rng, r: Rival): Quest {
  const q = generateQuest(
    rng,
    `q${s.uid++}`,
    rangoEncargos(s.rep),
    `i${s.uid++}`,
    s.mode === 'libre',
    'Cazar',
    homePower(s.heroes, s.fac),
    homeFight(s.heroes, s.fac),
    clasesDe(s),
  );
  const [min, max] = GRANDE.oro[rankIndex(s.rep)] ?? GRANDE.oro.at(-1)!;
  const oro = min + rng.next() * (max - min);
  const base: Quest = {
    ...q,
    slots: 4,
    days: rng.int(2, 3),
    danger: 3,
    dangerHidden: undefined,
    twist: undefined,
    item: undefined,
    expires: rng.int(4, 6),
  };
  if ('guardian' in r) {
    const g = guardianDe(r.guardian)!;
    // En un sitio de su paisaje, a la medida de los cuatro mejores.
    const sitios = Object.keys(PLACE_INFO).filter(
      (p) => PLACE_INFO[p]!.terrain === TERRAIN[g.heading],
    );
    const place = sitios.length ? rng.pick(sitios) : q.place;
    const duro = GRANDE.guardian[0] + rng.next() * (GRANDE.guardian[1] - GRANDE.guardian[0]);
    const diff = Math.max(6, Math.round((homeFight(s.heroes, s.fac) ?? 6) * 4 * duro));
    const quien = msg(`expediciones.guardianes.${r.guardian}`);
    return {
      ...base,
      place,
      ...textos(rng, quien, place),
      challenges: [{ skill: 'Combate', diff }],
      reward: a5(oro),
      grande: { guardian: r.guardian },
    };
  }
  // Rara vez, su versión fuerte (la que toca por el rango).
  const fuerte = r.vez > 0 && rng.chance(GRANDE.fuerte);
  const quien = jefeMsg({ boss: r.boss, vez: fuerte ? r.vez : 0 }, 'corto');
  return {
    ...base,
    place: r.lugar,
    ...textos(rng, quien, r.lugar),
    reward: a5(oro * (fuerte ? GRANDE.fuertePaga : GRANDE.jefePaga)),
    grande: { boss: r.boss },
    ...(fuerte ? { revancha: r.vez } : {}),
  };
}

const TEXTOS = 3;
const textos = (rng: Rng, quien: Txt, place: string) => ({
  title: msg('encargos.grande.titulo', { quien }),
  text: msg(`encargos.grande.textos.${rng.int(0, TEXTOS - 1)}`, { quien, lugar: placeMsg(place) }),
});

/** Desde Plata, si no hay uno humilde en el tablón, llega otro. Dice si ha llegado. */
export function ponHumilde(s: GameState, rng: Rng): boolean {
  if (rankIndex(s.rep) < HUMILDE.desde || s.quests.some((q) => q.humilde)) return false;
  // A la medida de los dos más flojos y, como mucho, la de un gremio de Cobre.
  const flojos = s.heroes
    .filter((h) => h.status !== 'muerto' && h.status !== 'desaparecido')
    .sort((a, b) => a.lvl - b.lvl)
    .slice(0, 2);
  const make = () =>
    generateQuest(
      rng,
      `q${s.uid++}`,
      HUMILDE.escalon,
      `i${s.uid++}`,
      s.mode === 'libre',
      undefined,
      homePower(flojos, s.fac),
      homeFight(flojos, s.fac),
      clasesDe(s),
    );
  const vale = (q: Quest) => q.slots <= 2 && q.danger <= 1 && !q.dangerHidden;
  let q = make();
  for (let i = 0; i < 20 && !vale(q); i++) q = make();
  s.quests.push({
    ...q,
    slots: Math.min(2, q.slots),
    danger: Math.min(1, q.danger) as Quest['danger'],
    dangerHidden: undefined,
    twist: undefined,
    humilde: true,
  });
  return true;
}

/** Cómo se llama en una frase el enemigo que espera al final de este encargo, si tiene nombre. */
export function rivalMsg(q: Quest, boss: BossKind): Txt {
  if (q.grande?.guardian) return msg(`expediciones.guardianes.${q.grande.guardian}`);
  return jefeMsg({ boss, vez: q.revancha ?? 0 }, 'corto');
}
/** Su sitio en el bestiario. */
export const rivalKey = (q: Quest, boss: BossKind): string =>
  q.grande?.guardian ? `guardian:${q.grande.guardian}` : `jefe:${boss}`;

/** Lo que hace falta para ver la pelea contra un guardián con la escena de su rumbo. */
export function escenaGuardian(
  q: Quest,
  clock = 0,
): Pick<BossFight, 'foe' | 'where' | 'terrain' | 'exp'> | undefined {
  const g = guardianDe(q.grande?.guardian ?? '');
  if (!g) return undefined;
  return {
    foe: msg('expediciones.pelea.nombre', {
      enemigos: msg(`expediciones.guardianes.${g.rival.key}`),
    }),
    where: q.title,
    terrain: TERRAIN[g.heading],
    exp: {
      heading: g.heading,
      foe: g.n,
      dist: 6,
      home: false,
      at: clock,
      weather: 'claro',
      guardian: true,
    },
  };
}
