/**
 * Una regla para todas las peleas (T4.1; CB5 y U7 de `docs/propuesta-unificar.md`): lo que deja una
 * pelea del motor en los héroes, sea un encargo, un jefe, una expedición o un asalto. Cada modo
 * solo pone su contexto (`FightCtx`) y cuenta lo que pasó a su manera (informe, diario, chips).
 *
 * - **La vida:** quien no cae acaba con la que le dejó la pelea; si el sitio tiene desgaste (las
 *   expediciones: parte de los golpes se pasan al recobrar el aliento), solo pierde esa parte.
 * - **Quien cae queda grave** (`DOWNED_HP`); en una expedición, si ya iba grave, al suelo.
 * - **Solo puede morir quien cae**, con la probabilidad del sitio por lo brutal del golpe que le
 *   tumbó (`deathOdds`). En una expedición no se tira aquí: se apunta el sobredaño y se decide al
 *   volver (`deathOf`).
 * - **En todas partes** (U7): el cobarde, a veces, huye a tiempo y se salva; el clérigo del grupo, a
 *   veces, le salva con su plegaria; el leal sufre el doble si cae un compañero (`duelo`).
 *
 * Solo con el motor nuevo (Beta): sin Beta cada modo sigue con su regla de antes hasta cerrar F4.
 */
import { CLERIC_SAVE, COWARD_FLEE, DOWNED_HP, HP_GRAVE, deathOdds } from './balance';
import { hpOf, setHp } from './health';
import type { Facilities, Hero } from './model';
import type { Rng } from './rng';

/** Lo que ha salido de una pelea del motor (`CombatResult` o lo que guarda un asalto). */
export interface FightResult {
  won?: boolean;
  downed: readonly string[];
  /** La vida con la que acabó cada uno (0–1). */
  hp?: Readonly<Record<string, number>>;
  /** El sobredaño de cada caído (CB5). */
  over?: Readonly<Record<string, number>>;
}

/** Lo que pone el sitio donde se pelea. */
export interface FightCtx {
  /** Probabilidad de morir de quien cae con un sobredaño de `OVER_REF` (`deathOdds`). */
  death: number;
  /** La de quien cae sin sobredaño que medir (por defecto, `death`). */
  plain?: number;
  /** Una baja como mucho (encargos y jefes, como antes). */
  one?: boolean;
  /** De lo que pierde quien no cae, la parte que se queda (las expediciones; por defecto, todo). */
  wear?: number;
  /** Quien cae ya grave va al suelo (vida 0) con esta probabilidad (las expediciones). */
  graveFall?: number;
  /** La muerte se decide luego (las expediciones, al volver): aquí solo se apunta el sobredaño. */
  later?: boolean;
  /** Solo baja la vida, nunca la sube (los asaltos: la pelea no cura). */
  onlyDown?: boolean;
}

/** Quien cayó y le tocaba morir: muere, huye (cobarde) o le salva el clérigo. */
export interface Fallen {
  hero: Hero;
  fate: 'muere' | 'cobarde' | 'clerigo';
  /** El clérigo que le salvó. */
  healer?: Hero;
}

export interface FightApplied {
  /** Los que cayeron (en el orden del grupo). */
  downed: Hero[];
  /** Los que acabaron en el suelo (vida 0; las expediciones), con su sobredaño si lo hay. */
  floor: { hero: Hero; over?: number }[];
  /** A quienes les tocaba morir (sin `later`). */
  fallen: Fallen[];
}

/** Vida (0–1) sin pasar por la cama ni el estado (las expediciones: se puede llegar a 0). */
export const setLife = (h: Hero, hp: number) => {
  h.hp = Math.max(0, Math.min(1, hp));
};

const has = (h: Hero, id: string) => h.traits.some((t) => t.id === id);

/**
 * Si quien cae y le toca morir se libra: el cobarde huye a tiempo (`COWARD_FLEE`); si no, un
 * clérigo del grupo (otro, y en pie) le salva a veces (`CLERIC_SAVE`).
 */
export function deathOf(h: Hero, party: readonly Hero[], rng: Rng): Fallen {
  if (has(h, 'cobarde') && rng.chance(COWARD_FLEE)) return { hero: h, fate: 'cobarde' };
  const healer = party.find((o) => o !== h && o.cls === 'clerigo' && o.status !== 'muerto');
  if (healer && rng.chance(CLERIC_SAVE)) return { hero: h, fate: 'clerigo', healer };
  return { hero: h, fate: 'muere' };
}

/**
 * Aplica una pelea a los héroes que pelearon (`party`, los que están en el resultado): su vida, los
 * caídos y quién podría morir. Muta los héroes (la vida; el estado de los muertos lo pone quien
 * llama, que es quien sabe contarlo). `life`: cómo se pone la vida (por defecto `setHp`, que manda
 * a la cama; las expediciones, `setLife`).
 */
export function applyFight(
  party: readonly Hero[],
  res: FightResult,
  ctx: FightCtx,
  rng: Rng,
  life: (h: Hero, hp: number) => void = setHp,
): FightApplied {
  const wear = ctx.wear ?? 1;
  const downed = party.filter((h) => res.downed.includes(h.id));
  const floor: FightApplied['floor'] = [];
  for (const h of party) {
    const was = hpOf(h);
    if (downed.includes(h)) {
      const ground = ctx.graveFall !== undefined && was < HP_GRAVE && rng.chance(ctx.graveFall);
      life(h, ground ? 0 : rng.range(DOWNED_HP[0], DOWNED_HP[1]));
      if (ground) floor.push({ hero: h, over: res.over?.[h.id] });
      continue;
    }
    const end = res.hp?.[h.id];
    if (end === undefined || (ctx.onlyDown && end >= was)) continue;
    life(h, was - (was - end) * wear);
  }
  const fallen: Fallen[] = [];
  if (!ctx.later)
    for (const h of downed) {
      if (!rng.chance(deathOdds(ctx.death, res.over?.[h.id], ctx.plain ?? ctx.death))) continue;
      fallen.push(deathOf(h, party, rng));
      if (ctx.one) break;
    }
  return { downed, floor, fallen };
}

/**
 * La moral que pierde quien vuelve si ha caído un compañero (U7, en todas partes): 10, el leal el
 * doble; con la capilla (nivel 2), la mitad.
 */
export function duelo(h: Hero, fac: Pick<Facilities, 'cap'>): number {
  return Math.round((has(h, 'leal') ? 20 : 10) * (fac.cap >= 2 ? 0.5 : 1));
}
