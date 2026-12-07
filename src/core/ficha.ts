/**
 * La ficha de combate de un héroe (CB2, opción a): de sus atributos, su nivel, su clase y su equipo
 * salen sus cifras de pelea. Una sola cuenta para todos los modos que pelean con el motor (jefe,
 * expedición, la pelea de los encargos, asalto y ladrón).
 *
 * - **Fuerza:** vida y golpe cuerpo a cuerpo (pícaro y explorador, a medias con la Destreza).
 * - **Destreza:** ritmo (segundos entre golpes), esquiva, crítico e iniciativa.
 * - **Mente:** habilidades y curas (y el golpe del mago, que es un conjuro).
 * - **Clase:** su base de vida, golpe, defensa y ritmo; el guerrero arriba, pero no al doble.
 * - **Equipo por ranura:** arma, golpe; cuerpo, defensa y vida; complemento, su ventaja. Las
 *   ventajas (`perk`) cuentan en la pelea vayan donde vayan: guardia (−15 % de daño), suerte (más
 *   crítico), amuleto (menos daño del golpe fuerte) y emboscada (pega primero).
 *
 * Solo para el motor v2 (Beta encendida). Con la v1 (Beta apagada) se monta con la cuenta de
 * siempre, `heroUnitV1`, que no se toca: así las peleas nuevas sin Beta salen como antes.
 *
 * Perillas para recalibrar (T2.2): `FICHA` (aquí); la defensa y los fallos, `DEF_SCALE` y `MISS`
 * (`core/fight.ts`); los enemigos, `FOE_TUNE_V2` (`core/combat.ts`) y `BANDIT_V2`
 * (`core/balance.ts`).
 */
import { gearPower, slotOf, type Gear } from './gear';
import type { Facilities, Item } from './model';
import { engineNuevo } from './motor/beta';
import { ARMORY } from './balance';
import { attr, skill, skillMods, type ClassId, type Member, type SkillId } from './party';
import { ABILITIES, type AbilityId, type Unit } from './fight';

/** Lo que pone el sitio donde se pelea (de momento, la armería de la casa). */
export interface FichaCtx {
  fac?: Pick<Facilities, 'arm'>;
}

/** Las cifras de pelea de un héroe (lo que entra en su `Unit`). */
export interface Ficha {
  max: number;
  atk: number;
  def: number;
  /** Segundos entre golpes. */
  every: number;
  /** Lo que tarda en dar el primer golpe (iniciativa). */
  cool: number;
  /** Probabilidad de esquivar un golpe (aparte de los fallos de todos, `MISS`). */
  dodge: number;
  /** Probabilidad de que tras un golpe quede la ocasión de crítico (`CRIT_OPEN` en la v1). */
  crit: number;
  /** Parte del daño que se quita (la ventaja de guardia). */
  guard: number;
  /** Parte del daño del golpe fuerte que se quita (el amuleto). */
  brace: number;
  /** Lo que multiplica sus habilidades y sus curas (Mente). */
  mind: number;
  /** Pega el primero (emboscada). */
  first: boolean;
  ranged: boolean;
  ability: AbilityId;
}

const ABILITY_OF: Record<ClassId, AbilityId> = {
  guerrero: 'provocar',
  picaro: 'punalada',
  mago: 'bola',
  clerigo: 'curar',
  explorador: 'andanada',
};

/**
 * Las perillas de la ficha (v2). Cifras de partida, elegidas para que las clases se acerquen sin
 * mover mucho la fuerza media de un grupo; la recalibración fina es T2.2.
 */
export const FICHA = {
  /** Vida: base por clase, más por punto de Fuerza y por nivel. */
  hp: { guerrero: 52, clerigo: 50, picaro: 46, explorador: 46, mago: 48 } as Record<
    ClassId,
    number
  >,
  hpF: 2,
  hpLvl: 4,
  /** Golpe: base por clase, más por punto de su atributo de golpe y por nivel. */
  atk: { guerrero: 3, clerigo: 5, picaro: 2, explorador: 4, mago: 7 } as Record<ClassId, number>,
  atkAttr: 0.8,
  atkLvl: 0.8,
  /** Lo que suma al golpe cada punto de Combate de los rasgos, la moral y la armería. */
  atkSkill: 0.8,
  /** Defensa de la clase (sin equipo). */
  def: { guerrero: 3, clerigo: 2, picaro: 1, explorador: 1, mago: 1 } as Record<ClassId, number>,
  /** Ritmo de la clase (s entre golpes, con Destreza 5) y lo que cambia cada punto de Destreza. */
  every: { guerrero: 1.3, picaro: 1.0, mago: 1.5, clerigo: 1.5, explorador: 1.1 } as Record<
    ClassId,
    number
  >,
  everyD: 0.02,
  /** Lo más rápido y lo más lento que deja la Destreza (partes del ritmo de la clase). */
  everyMin: 0.75,
  everyMax: 1.1,
  /** Esquiva por punto de Destreza, y su tope. */
  dodgeD: 0.006,
  dodgeMax: 0.12,
  /** Ocasión de crítico: base y por punto de Destreza. */
  crit: 0.12,
  critD: 0.012,
  /** Mente: lo que multiplica habilidades y curas por punto sobre 5, y sus topes. */
  mindM: 0.04,
  mindMin: 0.85,
  mindMax: 1.5,
  /** Iniciativa: el primer golpe sale a esta parte de su ritmo, menos por punto de Destreza. */
  first: 0.75,
  firstD: 0.03,
  firstMin: 0.2,
  /** Arma: golpe fijo por llevarla y por cada punto de lo que da (bonos y mejoras). */
  arma: 0,
  armaPow: 0.7,
  /** Cuerpo: defensa según la pieza y por punto; vida por punto y fija. */
  cuerpoDef: { coraza: 1.5, escudo: 1.5, capa: 0.5 } as Record<string, number>,
  cuerpoDefPow: 0.75,
  cuerpoHp: 2,
  cuerpoHpPow: 2,
  /** Complemento sin ventaja: lo poco que da su habilidad (por punto). */
  compCrit: 0.03,
  compHp: 3,
  compMind: 0.05,
  compAtk: 0.5,
  /** Ventajas del equipo. */
  guard: 0.15,
  luck: 0.1,
  ward: 0.4,
} as const;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Lo que da una pieza (bonos y mejoras, sin contar su ventaja). */
const powerOf = (it: Item) => gearPower(it) - (it.perk ? 1 : 0);

/**
 * Con qué atributos pega cada clase su golpe de siempre (pesos de Fuerza, Destreza y Mente): cuerpo
 * a cuerpo, la Fuerza; armas ligeras y arco (pícaro y explorador), Fuerza y Destreza a medias; el
 * conjuro del mago, la Mente.
 */
const ATK_ATTR: Record<ClassId, readonly [number, number, number]> = {
  guerrero: [1, 0, 0],
  clerigo: [0.5, 0, 0.5],
  picaro: [0.5, 0.3, 0],
  explorador: [0.5, 0.3, 0],
  mago: [0, 0, 1],
};

/**
 * La ficha de combate de un héroe (v2). `worn`: lo que lleva puesto (por defecto, lo suyo);
 * `ctx`: la armería de la casa.
 */
export function combatStats(
  h: Member & { worn?: Gear },
  worn: Gear | undefined = h.worn,
  ctx: FichaCtx = {},
): Ficha {
  const F = FICHA;
  const c = h.cls;
  const fu = attr(h, 'F', true);
  const de = attr(h, 'D', true);
  const me = attr(h, 'M', true);
  const lvl = Math.max(0, h.lvl - 1);
  const armory = ARMORY[ctx.fac?.arm ?? 0]?.Combate ?? 0;
  let max = F.hp[c] + F.hpF * fu + F.hpLvl * lvl;
  let atk =
    F.atk[c] +
    F.atkAttr * (ATK_ATTR[c][0] * fu + ATK_ATTR[c][1] * de + ATK_ATTR[c][2] * me) +
    F.atkLvl * lvl +
    F.atkSkill * (skillMods(h, 'Combate', true) + armory);
  let def = F.def[c];
  const rate = clamp(1 - F.everyD * (de - 5), F.everyMin, F.everyMax);
  const every = Math.round(F.every[c] * rate * 100) / 100;
  let dodge = Math.min(F.dodgeMax, F.dodgeD * de);
  let crit = F.crit + F.critD * de;
  let mind = clamp(1 + F.mindM * (me - 5), F.mindMin, F.mindMax);
  let guard = 0;
  let brace = 0;
  let first = false;

  const arma = worn?.arma;
  if (arma) atk += F.arma + F.armaPow * powerOf(arma);
  const cuerpo = worn?.cuerpo;
  if (cuerpo) {
    const p = powerOf(cuerpo);
    def += (F.cuerpoDef[cuerpo.icon ?? 'coraza'] ?? 1) + F.cuerpoDefPow * p;
    max += F.cuerpoHp + F.cuerpoHpPow * p;
  }
  const comp = worn?.complemento;
  if (comp && !comp.perk) {
    // Sin ventaja, lo poco que da su habilidad (la mejora va con la principal).
    const entries = Object.entries(comp.bonus ?? {}) as [SkillId, number][];
    entries.forEach(([sk, n], i) => {
      const v = n + (i === 0 ? (comp.plus ?? 0) : 0);
      if (sk === 'Trampas') crit += F.compCrit * v;
      else if (sk === 'Supervivencia') max += F.compHp * v;
      else if (sk === 'Arcano') mind += F.compMind * v;
      else atk += F.compAtk * v;
    });
  }
  // Las ventajas, vayan en la ranura que vayan (una de cada basta).
  const perks = new Set(
    (['arma', 'cuerpo', 'complemento'] as const).flatMap((s) => {
      const it = worn?.[s];
      return it?.perk && slotOf(it) ? [it.perk] : [];
    }),
  );
  if (perks.has('guard')) guard = F.guard;
  if (perks.has('luck')) crit += F.luck;
  if (perks.has('ward')) brace = F.ward;
  if (perks.has('ambush')) first = true;
  dodge = Math.max(0, dodge);
  const startAt = first ? 0 : Math.max(F.firstMin, F.first - F.firstD * (de - 5));
  return {
    max: Math.round(max),
    atk: Math.round(atk * 10) / 10,
    def,
    every,
    cool: Math.round(every * startAt * 100) / 100,
    dodge: Math.round(dodge * 1000) / 1000,
    crit: Math.round(crit * 1000) / 1000,
    guard,
    brace,
    mind: Math.round(mind * 100) / 100,
    first,
    ranged: c === 'mago' || c === 'explorador',
    ability: ABILITY_OF[c],
  };
}

/**
 * Lo que pesa un héroe en la pelea, con la cuenta del motor con que se va a jugar (`engine`, por
 * defecto el de las peleas nuevas: `engineNuevo()`): la v1 (Beta apagada), la de siempre; desde la
 * v2, su ficha (`combatStats`).
 */
export function heroUnit(
  h: Member & { id: string; name: string; worn?: Gear },
  ctx: FichaCtx = {},
  engine = engineNuevo(),
): Unit {
  if (engine < 2) return heroUnitV1(h);
  const f = combatStats(h, h.worn, ctx);
  return {
    id: h.id,
    side: 'h',
    name: h.name,
    kind: h.cls,
    max: f.max,
    hp: 0,
    atk: f.atk,
    def: f.def,
    every: f.every,
    cool: f.cool,
    ability: f.ability,
    charge: ABILITIES[f.ability].every * 0.6,
    ranged: f.ranged,
    dodge: f.dodge,
    crit: f.crit,
    mind: f.mind,
    ...(f.guard ? { shield: f.guard } : {}),
    ...(f.brace ? { brace: f.brace } : {}),
  };
}

/**
 * La cuenta de la v1 (la de antes de CB2; congelada: no tocar). La Fuerza da vida y golpe, el
 * guerrero +16 de vida y la mejor defensa, y el equipo solo suma por sus bonos de habilidad.
 */
export function heroUnitV1(h: Member & { id: string; name: string }): Unit {
  const ranged = h.cls === 'mago' || h.cls === 'explorador';
  const power =
    h.cls === 'mago' || h.cls === 'clerigo'
      ? Math.max(skill(h, 'Arcano', true), skill(h, 'Combate', true))
      : skill(h, 'Combate', true);
  const extraHp = h.cls === 'guerrero' ? 16 : h.cls === 'clerigo' ? 6 : 0;
  const every = { guerrero: 1.3, picaro: 1.0, mago: 1.6, clerigo: 1.5, explorador: 1.1 }[h.cls];
  const ability = ABILITY_OF[h.cls];
  return {
    id: h.id,
    side: 'h',
    name: h.name,
    kind: h.cls,
    max: 30 + 5 * attr(h, 'F', true) + 4 * (h.lvl - 1) + extraHp,
    hp: 0,
    atk: 2 + power * 0.8,
    def: h.cls === 'guerrero' ? 3 : h.cls === 'clerigo' ? 2 : 1,
    every,
    cool: every * 0.5,
    ability,
    charge: ABILITIES[ability].every * 0.6,
    ranged,
  };
}
