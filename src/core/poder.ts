/**
 * Lo fuerte que es un grupo en la pelea, con su ficha (T4.2; solo con Beta), y lo que pide una
 * pelea en enemigos: la misma escala en el tablón, la hoja del grupo, la pista de riesgo de la
 * expedición y las peleas de los encargos y de las expediciones («el enemigo escala igual», T4.1).
 *
 * - **La escala** es la de los desafíos (la suma del grupo). Una pelea que «pide» `x` son los
 *   enemigos de `packUnits` a `x × EXP_FOE`, con su suerte (± `EXP_FOE_SPREAD`, al azar con la
 *   semilla de la pelea): así sale una rampa y no un escalón.
 * - **El poder de un héroe** (`poderFicha`) es su peso en esa escala, de su ficha (`combatStats`):
 *   la raíz de vida efectiva (con defensa, Bloqueo y esquiva) por golpe por segundo, por lo que
 *   rinde su clase (`PODER.clase`: el clérigo cura, el mago salpica) y menos un fijo. Medido con
 *   `npm run poder`: un grupo de poder `x` gana la mitad de las peleas que piden
 *   `x` (sin la suerte del enemigo). A nivel 5 vale lo mismo que la habilidad de Combate de antes.
 * - **La probabilidad de ganar** (`fightChance`) es una curva ajustada a peleas jugadas.
 */
import { EXP_FOE, EXP_FOE_SPREAD } from './balance';
import { PODER_DESPIERTA } from './despertar';
import { packUnits, type Unit } from './combat';
import { combatStats, type FichaCtx } from './ficha';
import type { Gear } from './gear';
import { hpOf } from './health';
import type { BossKind } from '../data/bosses';
import type { FoeId } from '../data/enemigos';
import type { Guardian, MinionKind } from '../data/rivales';
import type { Hero } from './model';
import type { ClassId, Member } from './party';

/** Lo que rinde cada clase por su raíz de vida y golpe, y el fijo por héroe (medido). */
export const PODER = {
  clase: {
    guerrero: 0.4025,
    picaro: 0.4044,
    mago: 0.4408,
    clerigo: 0.5038,
    explorador: 0.4013,
  } as Record<ClassId, number>,
  fijo: -1.63,
};

/**
 * Lo que suman al Poder que se enseña (`poderDe`), en partes: por cada punto de crítico (0,3: un
 * 10 %), el efecto de su maestría, cada mejora y el segundo especial. Medido a nivel 15: cuánto
 * más fuerte puede ser el enemigo para ganar lo mismo. En `poderFicha` (el tablón y el riesgo) no
 * van: su probabilidad está ajustada con peleas que ya los llevan.
 */
export const PODER_MAS = { critico: 1 / 3, efecto: 0.075, mejora: 0.025, segundo: 0.075 };

/** La vida que le queda (0–1), si se sabe (un héroe de la partida); si no, entero. */
export const lifeOf = (m: Member) =>
  'status' in m ? hpOf(m as unknown as Pick<Hero, 'hp' | 'status' | 'days'>) : 1;

/**
 * El poder de un héroe en la pelea, en la escala de los desafíos: el de su ficha con su equipo
 * puesto y con la vida que le queda (`hp`, 0–1; por defecto, la suya).
 */
export function poderFicha(
  h: Member & { worn?: Gear },
  ctx: FichaCtx = {},
  hp = lifeOf(h),
): number {
  const f = combatStats(h, h.worn, ctx);
  const vida = f.max * Math.max(0, hp);
  const ehp = (vida * (20 + f.def)) / 20 / (1 - f.guard) / (1 - Math.min(0.9, f.dodge));
  const dps = (f.atk * f.golpe) / (f.every * f.lento);
  const base = Math.max(0, PODER.clase[h.cls] * Math.sqrt(ehp * dps) + PODER.fijo);
  return base * (1 + PODER_DESPIERTA * f.despierta.length);
}

/** El poder de un grupo (la suma; el gafe y el Amparo, de todo el grupo). */
export function poderGrupo(
  party: readonly (Member & { worn?: Gear })[],
  fac?: FichaCtx['fac'],
  arbol?: FichaCtx['arbol'],
): number {
  return party.reduce((a, h) => a + poderFicha(h, { fac, party, arbol }), 0);
}

/**
 * Lo que se ajusta lo que pide la pelea de un encargo según cuántos enemigos salen (medido): a la
 * misma fuerza, dos pegan como tres pero aguantan más que uno solo, así que pelean más duro. Con
 * esto, un grupo de poder `x` gana la mitad de las que piden `x`, salgan cuantos salgan.
 */
export const CUENTA: Readonly<Record<number, number>> = { 1: 1.04, 2: 0.95, 3: 1.03, 4: 1.05 };

/**
 * Lo que da de ganar un jefe de historia (con la fuerza de `jefeFuerza`, por nivel): lo que puede el grupo
 * (la suma de sus poderes, sanos) sobre esa fuerza, cuántos van, la vida con que llegan y sus armas
 * (la media de a favor y en contra), su nivel y si es una revancha. Ajustado a peleas al azar (`tools/jefe-riesgo.ts`): lo que
 * promete y lo que pasa coinciden por tramos.
 */
export const JEFE_RIESGO = {
  jefe: {
    bestia: -2.3,
    archivero: -1.94,
    ahogado: -2.85,
    sierpe: -2.27,
    jabali: -2.48,
    reina: -3.79,
    dragona: -1.82,
  } as Readonly<Partial<Record<BossKind, number>>>,
  cuantos: { 1: -2.52, 2: -1.19, 3: -0.29, 4: 0 } as Readonly<Record<number, number>>,
  poder: 6.62,
  vida: 4.07,
  arma: 0.88,
  /** Por nivel (la media de los tres más altos): con más, más habilidades y mejor llevadas. */
  nivel: 0.135,
  /** Quien vuelve a por él ya sabe a lo que va, y va mejor preparado. */
  revancha: 0.33,
};

/** Lo que cuenta de un grupo contra un jefe, aparte de su poder. */
interface SinPoder {
  cuantos: number;
  /** La vida con que llegan (0–1). */
  vida: number;
  /** Sus armas, de -1 (en contra) a 1 (a favor). */
  arma: number;
  nivel: number;
  revancha?: boolean;
}

/**
 * La probabilidad de ganar a un jefe de historia (entre el 3 y el 95 %, como las pruebas). `poder`:
 * la suma de los del grupo, sanos, sobre la fuerza del jefe; `vida`: la media (0–1); `arma`: de -1 a 1.
 */
export function bossChance(boss: BossKind, g: SinPoder & { poder: number }): number {
  const x = sinPoder(boss, g) + JEFE_RIESGO.poder * Math.log(Math.max(0.05, g.poder));
  return Math.max(0.03, Math.min(0.95, 1 / (1 + Math.exp(-x))));
}

/** Lo que cuenta en `bossChance` aparte del poder. */
function sinPoder(boss: BossKind, g: SinPoder): number {
  const k = JEFE_RIESGO;
  return (
    (k.jefe[boss] ?? 0) +
    (k.cuantos[Math.min(4, g.cuantos)] ?? 0) +
    k.vida * Math.log(Math.max(0.05, g.vida)) +
    k.arma * g.arma +
    k.nivel * g.nivel +
    (g.revancha ? k.revancha : 0)
  );
}

/** El poder (sobre la fuerza del jefe) con que ese grupo ganaría con probabilidad `p`. */
export const poderPara = (boss: BossKind, g: SinPoder, p: number): number =>
  Math.exp((Math.log(p / (1 - p)) - sinPoder(boss, g)) / JEFE_RIESGO.poder);

/** La suerte del enemigo: lo que multiplica lo que pide la pelea (`roll`, 0–1). */
export const foeLuck = (roll: number) => 1 - EXP_FOE_SPREAD + 2 * EXP_FOE_SPREAD * roll;

/**
 * Los enemigos de una pelea que pide `pide` (escala de los desafíos), con su suerte (`roll`): la
 * misma cuenta en los encargos y en las expediciones.
 */
export function pideUnits(
  engine: BossKind,
  pide: number,
  count: number,
  roll: number,
  who: { foe?: FoeId; minion?: MinionKind; acecha?: FoeId } = {},
  minions = 0,
  acechan = 0,
): Unit[] {
  return packUnits(engine, pide * EXP_FOE * foeLuck(roll), count, minions, who, acechan);
}

/**
 * Lo que aguanta cada guardián en un gran encargo, para que un grupo de poder `x` gane lo mismo que en
 * una pelea corriente que pide `x` (`tools/grandes.ts`).
 */
export const GUARDIAN_PESO: Readonly<Record<string, number>> = {
  bosque_2: 1.06,
  bosque: 1.1,
  sierra: 1.05,
  guardian_nieves: 1.12,
  ahogado_colosal: 1.11,
  marismas: 1.09,
  ruinas: 1.07,
  viejo_golem: 1.17,
};
/** Un guardián (con un esbirro, si los tiene) que pide `pide`, en un gran encargo. */
export const guardianUnits = (g: Guardian, pide: number, roll: number): Unit[] =>
  pideUnits(
    g.engine,
    pide * (GUARDIAN_PESO[g.key] ?? 1),
    1,
    roll,
    g,
    g.minion ? (g.always ?? 1) : 0,
  );

/**
 * La curva de `fightChance`, ajustada a 12.000 encargos jugados (`tools/promesa.ts`): solo con la
 * suerte del enemigo se prometía un 95 % donde se ganaba el 84 % (un poder de 1,3 a 1,4 veces lo pedido).
 */
export const PELEA_RIESGO = { fijo: -0.65, poder: 9 };

/**
 * La probabilidad de ganar una pelea que pide `pide` con un grupo de poder `poder` (entre el 3 y el
 * 95 %, como las pruebas).
 */
export function fightChance(poder: number, pide: number): number {
  if (pide <= 0) return 0.95;
  const r = Math.max(0.05, poder / pide);
  const p = 1 / (1 + Math.exp(-PELEA_RIESGO.fijo - PELEA_RIESGO.poder * Math.log(r)));
  return Math.max(0.03, Math.min(0.95, p));
}

/** El poder (sobre lo que pide la pelea) con que se gana con probabilidad `p` (`fightChance`). */
export const poderDePelea = (p: number): number =>
  Math.exp((Math.log(p / (1 - p)) - PELEA_RIESGO.fijo) / PELEA_RIESGO.poder);
