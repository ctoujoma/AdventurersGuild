/**
 * La pelea contra un jefe, de verdad: vida, ataque y defensa, cada uno a su ritmo, con una
 * habilidad por clase que se recarga. Sin órdenes, cada uno hace lo suyo (la IA); con órdenes,
 * el jugador elige a quién pega cada héroe y cuándo usa su habilidad.
 *
 * Es determinista: avanza a pasos fijos (`STEP`) con una semilla, y las órdenes llevan el paso
 * en que se dieron. La interfaz juega la pelea en directo y el núcleo la vuelve a jugar con las
 * mismas órdenes para sacar el resultado (y el informe la repite igual).
 */
import type { Contra, Tumbados } from './gestas';
import { hpOf } from './health';
import { BOSSES, type BossKind } from '../data/bosses';
import { replicaDe } from './replicas';
import { foeDef, minionFoe, type FoeDef, type FoeId } from '../data/enemigos';
import { SUMMON_ATK, SUMMON_HP } from './movimientos';
import { guardianDe, type MinionKind } from '../data/rivales';
import { guardianUnits } from './poder';
import {
  Fight,
  STEP,
  alive,
  overOf,
  type AbilityId,
  type FightEvent,
  type FightOrder,
  type OrderInput,
  type Side,
  type Move,
  type Unit,
} from './fight';
import { heroUnit } from './ficha';
import { rasgoMult } from './rasgos';
import { ATAQUES, AVISO } from './clases';
import {
  CAMBIA,
  CARGA,
  CORRE,
  ENTRE,
  ESCALON,
  FILA_DE_SERIE,
  GIRA,
  GOLPE,
  HUECO,
  SALTO,
  TUNEL,
  cuerpoACuerpo,
  ida,
  lineasEnemigos,
  ritmoConViaje,
  type Linea,
} from './filas';
import type { Intent, MoveId } from './movimientos';
import { FUERZA_REVANCHA, GOLPE_REVANCHA, REVANCHA, versionDe } from './revanchas';
import { engineNuevo } from './motor/beta';
import { equip } from './resolve';
import {
  JEFE_GRUPO,
  JEFE_PLAZAS,
  JEFES_DE_CUATRO,
  JEFE_NIVEL,
  JEFE_NIVEL_MIN,
  JEFE_PESO,
} from './balance';
import type { GameState, Mission } from './model';
import { Rng } from './rng';
import { t } from '../textos';

export {
  ABILITIES,
  AI_COVER,
  AI_CRIT,
  AUTO_SKILL,
  COVERED,
  CRIT,
  CRIT_MULT,
  CRIT_OPEN,
  IA_HEROES,
  STEP,
  WARN,
  type AbilityId,
  type HeroChoices,
  type Unit,
} from './fight';
export { combatStats, heroUnit } from './ficha';

/** Si nadie ha caído del todo en este tiempo, el grupo se retira (cuenta como perder). */
export const MAX_TIME = 180;

/**
 * R2 (`docs/combate-rumbo.md`): el ritmo de las peleas de este motor (solo con Beta; la v1 va a su
 * copia). `RITMO`: el reloj de la pelea va así de lento (golpes, recargas, avisos y efectos; los
 * pasos, el tiempo de verdad, son los mismos). `VIDA`: la vida de todos se multiplica por esto; las
 * curas, escudos y levantadas, que van por partes de la vida, se dividen por lo mismo (pesan lo
 * mismo frente al daño). Juntas, la pelea es la misma pero dura unas ×3.
 */
export const RITMO = 1.6;
export const VIDA = 1.8;
/**
 * El golpe normal, más espaciado que el resto (R3b, usuario: más pausa para ver los efectos): un
 * héroe pega cada ~2,3 s en vez de ~2 s. Los especiales, reacciones y avisos no cambian.
 */
export const PAUSA_GOLPE = 1.15;
/** Segundos del reloj de la pelea a segundos de verdad (los viajes y la escena van en de verdad). */
const real = (s: number) => s * RITMO;

/** Las órdenes de la pelea contra un jefe (las comunes menos la de mover: no hay salas). */
export type Order = Exclude<FightOrder, { kind: 'move' }>;

/** Lo que pasa en la pelea de un jefe: el registro común (`FightEvent`) con el paso en que pasó. */
export type CombatEvent = FightEvent & { step: number };

export interface CombatSetup {
  seed: string;
  boss: BossKind;
  units: Unit[];
  /**
   * Versión del motor con que se juega (`engineNuevo()`: con Beta, la en uso; si no, la 1): una
   * pelea guardada se repite con la suya
   * (`motor/index.ts`). Sin ella (las de antes), la 1.
   */
  engine?: number;
  /** Es una revancha (`core/revanchas.ts`): la vez que va (1, la primera); más grande en la escena. */
  revancha?: number;
}

export interface CombatResult {
  won: boolean;
  /** Héroes que acabaron en el suelo. */
  downed: string[];
  steps: number;
  /** La vida con la que acabó cada héroe (0–1): se guarda (`core/health.ts`). */
  hp?: Record<string, number>;
  /**
   * El sobredaño de cada héroe caído (CB5): cuánto por debajo de 0 le dejó el último golpe, en
   * partes de su vida entera (0,5: medio cuerpo por debajo). Para su probabilidad de morir
   * (`deathOdds`). Las peleas de la v1 no lo traen.
   */
  over?: Record<string, number>;
  /** Lo que ha sacado cada codicioso de los enemigos que ha tumbado (monedas). */
  monedas?: Record<string, number>;
  /** Lo que ha tumbado cada héroe y contra qué familias se peleó (para `core/gestas.ts`). */
  mata?: Record<string, Tumbados>;
  contra?: Contra[];
}

/** Las familias de los enemigos de una pelea (y la Reina de la Cripta, que deja marca). */
const familias = (fs: readonly Unit[]): Contra[] => [
  ...new Set(
    fs.flatMap((f) => {
      const d = foeDef(f.foe);
      return d ? [d.kin, ...(f.foe === 'reina' ? (['reina'] as const) : [])] : [];
    }),
  ),
];

/** Cuánto pesa el jefe frente a lo que pide el encargo (calibrado con `tools/calib.ts`). */
export const FOE_TUNE = { hp: 18.4, atk: 0.555, minionHp: 2.26, minionAtk: 0.235 };
/**
 * Perillas de los enemigos en las peleas de la v2 (la ficha de combate, CB2; T2.2), lo que
 * multiplica a `FOE_TUNE` y su defensa (que desde la v2 quita una parte de cada golpe):
 *
 * - **Jefes** (`foeUnits`): la vida crece con `dificultad + hpAdd` y el golpe con `dificultad +
 *   atkAdd` (en la v1, `+3` y `+0`). Con esos sumandos el jefe escala menos que al cuadrado: la
 *   curva por dificultad se abre (rampa) y «a su medida» (lo que pone el tablón, `homePower`)
 *   cae cerca de la mitad en todos los niveles. Además cada jefe sale con su temple (`spread`):
 *   entre 1 − spread y 1 + spread de su vida y su golpe, al azar con la semilla de la pelea (como
 *   las bandas del asalto y los enemigos de la expedición).
 * - **Expediciones y la pelea de los encargos** (`packUnits`): `packHp` y `packAtk`, con la cuenta
 *   de la v1.
 *
 * Con dos filas (#360) los héroes aguantan menos (la retaguardia ya no está a salvo): las perillas
 * bajaron (jefes de 0,79 a 0,76, esbirros a 0,962, manadas de 1,02 a 0,97) para que el punto del
 * 50 % de cada tabla de `npm run combate` vuelva a donde estaba antes (`docs/combate-cifras.md`).
 * Con el hueco de 1,5 pasos (antes 2; el cuerpo a cuerpo va y vuelve antes), el golpe de los jefes
 * sube de 0,76 a 0,78 para que la tasa de cada jefe en `npm run calib -- --beta` no se mueva.
 * Desde que los enemigos cambian de blanco y una manada se reparte (25 dic), los golpes no van todos al
 * mismo: `packAtk` sube de 0,97 a 1,05 y las manadas pegan `manada` más (y los jefes, de 0,78 a 0,81), para que pidan lo mismo.
 */
export const FOE_TUNE_V2 = {
  hp: 0.76,
  atk: 0.81,
  hpAdd: 13,
  atkAdd: 10,
  minionHp: 0.962,
  minionAtk: 0.962,
  def: 2,
  minionDef: 1,
  spread: 0.27,
  packHp: 0.97,
  packAtk: 1.05,
  manada: 1.06,
};
/** Las cifras de los enemigos con que se montan las peleas nuevas (según Beta). */
function tune() {
  const v2 = engineNuevo() >= 2;
  const k = v2
    ? FOE_TUNE_V2
    : {
        hp: 1,
        atk: 1,
        hpAdd: 3,
        atkAdd: 0,
        minionHp: 1,
        minionAtk: 1,
        def: 2,
        minionDef: 1,
        spread: 0,
        packHp: 1,
        packAtk: 1,
        manada: 1,
      };
  return {
    v2,
    hp: FOE_TUNE.hp * k.hp,
    atk: FOE_TUNE.atk * k.atk,
    hpAdd: k.hpAdd,
    atkAdd: k.atkAdd,
    minionHp: FOE_TUNE.minionHp * k.minionHp,
    minionAtk: FOE_TUNE.minionAtk * k.minionAtk,
    def: k.def,
    minionDef: k.minionDef,
    spread: k.spread,
    packHp: FOE_TUNE.hp * k.packHp,
    packAtk: FOE_TUNE.atk * k.packAtk,
    manada: PACK_ATK * k.manada,
  };
}
/** Lo que pega de más una manada (ver `packUnits`). */
export const PACK_ATK = 1.8;
/**
 * Los esbirros de una pelea de expedición (ver `packUnits`): la vida y lo que pega cada uno (parte
 * de lo del jefe solo) y lo que pierde el jefe por cada uno.
 */
export const MINION_HP = 0.2;
export const MINION_ATK = 0.25;
export const MINION_CUT = 0.1;

/**
 * El jefe y sus esbirros, según lo que pide el encargo: la dificultad media de sus desafíos
 * (`diff`) y cuántos son (`n`). Así un jefe pide lo mismo que pedía la tirada de antes. `roll`
 * (0–1): su temple en la v2 (`FOE_TUNE_V2.spread`; 0,5, el de siempre); la v1 no lo usa.
 */
export function foeUnits(boss: BossKind, diff: number, n: number, roll = 0.5): Unit[] {
  const b = BOSSES[boss];
  const T = tune();
  const k = 0.7 + 0.15 * n;
  const temple = T.v2 ? 1 + T.spread * (2 * roll - 1) : 1;
  // Desde la v2 (T3.1), las cifras y los movimientos salen de su ficha (`data/enemigos.ts`).
  const fd = T.v2 ? foeDef(boss) : undefined;
  const md = T.v2 ? foeDef(minionFoe(b.minion)) : undefined;
  const out: Unit[] = [
    {
      id: 'jefe',
      side: 'e',
      name: b.name,
      kind: 'jefe',
      max: Math.round(T.hp * (diff + T.hpAdd) * k * (fd ? fd.vida : b.minions ? 0.65 : 1) * temple),
      hp: 0,
      atk: T.atk * (diff + T.atkAdd) * (0.85 + 0.1 * n) * temple * (fd?.golpe ?? 1),
      def: T.def + (fd?.defensa ?? 0),
      every: 1.8 * (fd?.ritmo ?? 1),
      cool: 1.5,
      ...(fd ? { ...withFoe(boss, fd), ...replicaDe(boss) } : { special: 8 }),
    },
  ];
  for (let i = 0; i < b.minions; i++)
    out.push({
      id: `esbirro-${i}`,
      side: 'e',
      name: t('peleas.esbirro'),
      kind: 'esbirro',
      max: Math.round(T.minionHp * (diff + T.hpAdd) * temple * (md?.vida ?? 1)),
      hp: 0,
      atk: T.minionAtk * (diff + T.atkAdd) * temple * (md?.golpe ?? 1),
      def: T.minionDef + (md?.defensa ?? 0),
      every: 1.6 * (md?.ritmo ?? 1),
      cool: 0.8 + i * 0.3,
      ...(md ? withFoe(minionFoe(b.minion), md) : {}),
    });
  return out;
}

/** Lo que pone su ficha en una unidad (v2): cuál es, de lejos y su perfil de efectos. */
function withFoe(id: FoeId, fd: FoeDef): Partial<Unit> {
  return {
    foe: id,
    ...(fd.lejos ? { ranged: true } : {}),
    ...(fd.fx?.bloqueo ? { shield: fd.fx.bloqueo } : {}),
    ...(fd.fx?.amparo ? { brace: fd.fx.amparo } : {}),
    ...(fd.fx?.suerte ? { luck: fd.fx.suerte } : {}),
  };
}

/**
 * Los enemigos de una pelea de expedición, tantos como dibuja el visor (`count`: una manada de
 * tres lobos son tres), cada uno con su vida, su ritmo y su blanco. Se reparten la vida y la
 * fuerza del enemigo de siempre (`foeUnits(boss, diff, 2)` sin esbirros), y la manada pega algo
 * más (`PACK_ATK`), porque al caer uno deja de pegar: así pide lo mismo que antes (medido).
 *
 * `minions`: los esbirros que se ven a su lado (ids `esbirro-N`, detrás del jefe), más flojos
 * (`MINION_HP`, `MINION_ATK` de lo que pediría él solo); el jefe pierde `MINION_CUT` por cada uno
 * para que la pelea pida lo mismo (medido). Ver `docs/encargos/expediciones.md`.
 *
 * `acechan`: cuántos de la manada son acechadores (`who.acecha`), los últimos.
 */
export function packUnits(
  boss: BossKind,
  diff: number,
  count: number,
  minions = 0,
  who: { foe?: FoeId; minion?: MinionKind; acecha?: FoeId } = {},
  acechan = 0,
): Unit[] {
  const b = BOSSES[boss];
  const n = Math.max(1, Math.round(count));
  const m = Math.max(0, Math.round(minions));
  const T = tune();
  const hp = T.packHp * (diff + 3);
  const atk = T.packAtk * diff * 1.05;
  const keep = Math.max(0.2, 1 - MINION_CUT * m);
  // Desde la v2 (T3.1), sus cifras y movimientos, de su ficha (la del rival o, si no, la del jefe).
  const id = who.foe ?? boss;
  const fd = T.v2 ? foeDef(id) : undefined;
  const mid = minionFoe(who.minion ?? b.minion);
  const md = T.v2 ? foeDef(mid) : undefined;
  const out: Unit[] = Array.from({ length: n }, (_, i) => {
    // Una banda (contrabandistas, saqueadores): cada uno con la ficha de su tipo, por turno.
    // Los últimos, acechadores (nunca todos).
    const salta = T.v2 && who.acecha && i > 0 && i >= n - acechan ? who.acecha : undefined;
    const uid = salta ?? (fd?.banda ? fd.banda[i % fd.banda.length]! : id);
    const ud = salta || fd?.banda ? foeDef(uid)! : fd;
    const vida = fd && ud ? fd.vida * (ud === fd ? 1 : ud.vida) : 1;
    const golpe = fd && ud ? fd.golpe * (ud === fd ? 1 : ud.golpe) : 1;
    return {
      id: i ? `jefe-${i}` : 'jefe',
      side: 'e' as const,
      name: b.name,
      kind: 'jefe' as const,
      max: Math.max(1, Math.round(((fd ? hp * vida : hp) * keep) / n)),
      hp: 0,
      atk: ((fd ? atk * golpe : atk) * keep * (n > 1 ? T.manada : 1)) / n,
      def: T.def + (ud?.defensa ?? 0),
      every: 1.8 * (ud?.ritmo ?? 1),
      // (Que no peguen todos a la vez.)
      cool: 1.5 + i * 0.35,
      ...(ud ? withFoe(uid as FoeId, ud) : { special: 8 }),
    };
  });
  for (let i = 0; i < m; i++)
    out.push({
      id: `esbirro-${i}`,
      side: 'e',
      name: t('peleas.esbirro'),
      kind: 'esbirro',
      max: Math.max(1, Math.round(hp * MINION_HP * (md?.vida ?? 1))),
      hp: 0,
      atk: atk * MINION_ATK * (md?.golpe ?? 1),
      def: T.minionDef + (md?.defensa ?? 0),
      every: 1.5 * (md?.ritmo ?? 1),
      cool: 0.8 + i * 0.4,
      ...(md ? withFoe(mid, md) : {}),
    });
  return out;
}

/**
 * El jefe de un encargo (el último paso de una historia). `seed`: la de la pelea, para su temple
 * (solo en la v2).
 */
export function questFoes(
  boss: BossKind,
  challenges: readonly { diff: number }[],
  seed?: string,
  fuerza?: number,
): Unit[] {
  const n = Math.max(1, challenges.length);
  const suelo = challenges.reduce((a, c) => a + c.diff, 0) / n;
  // Con Beta, la suya (`jefeFuerza`), tenga las pruebas que tenga su encargo.
  if (fuerza !== undefined)
    return foeUnits(boss, fuerza, JEFE_PRUEBAS, seed ? templeRoll(seed) : 0.5);
  return foeUnits(boss, suelo, n, seed ? templeRoll(seed) : 0.5);
}

/** El temple de un jefe (0–1), de la semilla de su pelea (aparte de la de la pelea). */
export const templeRoll = (seed: string) => new Rng(`temple-${seed}`).next();

export function setupCombat(
  seed: string,
  boss: BossKind,
  heroes: readonly Unit[],
  foes: readonly Unit[],
): CombatSetup {
  const engine = engineNuevo();
  const units = [...heroes, ...foes].map((u) => ({ ...u, hp: u.max }));
  if (engine >= 2) ponLineas(units);
  return { seed, boss, units, engine };
}

/**
 * Las dos líneas de cada bando (T4.4, CB8; desde la v2): los héroes, la suya (`heroUnit` la pone
 * con su fila guardada; si no la trae, la de serie de su clase) y los enemigos, por cómo pegan
 * (`lineasEnemigos`).
 */
function ponLineas(units: Unit[]): void {
  for (const u of units)
    if (u.side === 'h' && u.row === undefined && u.kind in FILA_DE_SERIE) {
      const cls = u.kind as keyof typeof FILA_DE_SERIE;
      u.row = FILA_DE_SERIE[cls] === 'delante' ? 0 : 1;
      u.forward = cls === 'guerrero' || cls === 'picaro';
    }
  const foes = units.filter((u) => u.side === 'e' && u.row === undefined);
  lineasEnemigos(foes).forEach((l, i) => Object.assign(foes[i]!, l));
}

/** El puesto del frente (el centro del hueco), donde se quedan los de cuerpo a cuerpo (R1). */
const FRENTE = 'frente';

/**
 * La pelea en marcha: se avanza paso a paso y se le pueden dar órdenes. Todos en el mismo sitio:
 * cada uno tiene delante a todos los del otro bando.
 */
export class Combat extends Fight<Unit, Order, CombatResult> {
  readonly events: CombatEvent[] = [];
  /** Con las dos líneas (T4.4): si alguno trae la suya (las peleas de antes, todos juntos). */
  private readonly filas: boolean;
  /** Los que ya han salido a por su próximo golpe, y los que ya cargan (la intención de ahora). */
  private enCamino = new Set<string>();
  private cargando = new Set<string>();
  /** Los bandos que han tenido a alguien delante (para ver cuándo se vacía su primera línea). */
  private conDelante = new Set<Side>();
  /** R1: dónde se ha quedado cada uno de cuerpo a cuerpo (`FRENTE` o el id de su blanco) y cuándo llega. */
  private puesto = new Map<string, string>();
  private llega = new Map<string, number>();
  /** A cuántos pasos de su primera línea está el puesto de cada uno (`donde`). */
  private pasos = new Map<string, number>();
  /** Los acechadores en el aire: cuándo caen, sobre quién y con cuánto; o en la Trampa. */
  private saltos = new Map<
    string,
    { cae: number; to: string; raw: number; i: Intent; cepo: boolean }
  >();
  /** Los que van a pie hacia los de detrás con una Trampa en medio: cuándo la pisan. */
  private cruzan = new Map<string, number>();
  /** Los que se han colado: desde cuándo y quién se ha girado a por él. */
  private colados = new Map<string, { t: number; quien?: string }>();
  /** Lo que pasa un poco después de soltar un golpe de revancha (`t`: segundos de verdad). */
  private luego: { t: number; hace: () => void }[] = [];
  /** Cuándo cambia de blanco cada enemigo. */
  private cambia = new Map<string, number>();

  /**
   * `orders`: las de una pelea ya jugada (se aplican en su paso). `auto`: sin jugador. Los héroes
   * que no toca el jugador los lleva la IA con sus tácticas (`core/clases.ts`).
   */
  constructor(setup: CombatSetup, orders: readonly Order[] = [], auto = true) {
    super(
      setup.units.map((u) => ({
        ...u,
        max: Math.round(u.max * VIDA),
        hp: u.hp >= u.max ? Math.round(u.max * VIDA) : Math.round(u.hp * VIDA),
      })),
      new Rng(setup.seed),
      orders,
      auto,
      STEP / RITMO,
    );
    this.vida = VIDA;
    this.ritmo = RITMO;
    this.filas = this.units.some((u) => u.row !== undefined);
    for (const u of this.units) u.target = this.defaultTarget(u);
    if (this.filas) this.escalona();
  }

  /** Los iguales de una manada no avisan todos a la vez: cada uno, `ESCALON` s tras el anterior. */
  private escalona(): void {
    const van = new Map<string, number>();
    for (const u of this.units) {
      if (u.side !== 'e' || !u.foe) continue;
      const k = van.get(u.foe) ?? 0;
      van.set(u.foe, k + 1);
      for (const s of u.slots ?? []) s.left += k * ESCALON;
    }
  }

  get t(): number {
    return this.step * STEP;
  }

  /** Desde 4b (R3): los especiales de los héroes avisan (lo de su carta, `ATAQUES`). */
  protected override avisoDe(id: AbilityId): number {
    const a = ATAQUES[id].aviso;
    return a ? AVISO[a] : 0;
  }

  /** De camino (ha salido de su línea y aún no ha llegado ni vuelto): el Desgarro sangra el doble. */
  protected override fuera(u: Unit): boolean {
    return (u.away ?? 0) > 0 && u.away !== Infinity;
  }

  heroes(): Unit[] {
    return this.units.filter((u) => u.side === 'h');
  }

  foes(): Unit[] {
    return this.units.filter((u) => u.side === 'e');
  }

  /** Orden del jugador para el paso de ahora (se guarda para repetirla). */
  override order(o: OrderInput<Order>): boolean {
    return super.order(o);
  }

  tick(): void {
    if (this.result) return;
    this.playOrders();
    if (this.luego.length) this.vaLuego();
    for (const u of this.units) if (alive(u)) this.act(u);
    this.vuelven(!this.foes().some((f) => alive(f) && !f.bloque));
    this.seGiran();
    if (this.filas) this.avanzan();
    this.step++;
    const hs = this.heroes();
    const fs = this.foes();
    const downed = hs.filter((h) => !alive(h)).map((h) => h.id);
    const hp = () => Object.fromEntries(hs.map((h) => [h.id, Math.max(0, h.hp) / h.max]));
    const over = () =>
      Object.fromEntries(
        hs
          .filter((h) => !alive(h))
          .map((h) => [h.id, overOf((h.over ?? 0) * VIDA, h.max)] as const),
      );
    const end = (won: boolean) =>
      (this.result = {
        won,
        downed,
        steps: this.step,
        hp: hp(),
        over: over(),
        ...(Object.keys(this.monedas).length ? { monedas: this.monedas } : {}),
        ...(Object.keys(this.mata).length ? { mata: this.mata } : {}),
        contra: [...familias(fs), ...(this.ardio ? (['fuego'] as const) : [])],
      });
    // (Un bloque de hielo suelto no sigue la pelea.)
    if (!fs.some((f) => alive(f) && !f.bloque)) end(true);
    else if (!hs.some((h) => alive(h) || this.volvera(h)) || this.t >= MAX_TIME) end(false);
  }

  protected foesOf(u: Unit): Unit[] {
    return this.units.filter((f) => f.side !== u.side && alive(f) && !f.dentro);
  }

  protected alliesOf(u: Unit): Unit[] {
    return this.units.filter((f) => f.side === u.side && alive(f));
  }

  /**
   * El blanco de siempre de un héroe: los de cuerpo a cuerpo van a por los esbirros primero; los
   * de lejos, al jefe.
   */
  protected heroPick(u: Unit, foes: Unit[]): Unit {
    const boss = foes.find((f) => f.kind === 'jefe');
    const minion = foes.find((f) => f.kind === 'esbirro');
    return (u.ranged ? (boss ?? minion) : (minion ?? boss)) ?? foes[0]!;
  }

  protected emit(e: FightEvent): void {
    this.events.push({ ...e, step: this.step });
  }

  // ---------- Las dos líneas (T4.4, CB8; `core/filas.ts`) ----------

  /** Su línea ahora (fuera de la suya, en el hueco: como delante; el cobarde que huye, detrás). */
  private linea(u: Unit): Linea {
    if (this.huyendo(u)) return 1;
    if (u.ef?.remolino) return 0;
    return (u.away ?? 0) > 0 ? 0 : (u.row ?? 0);
  }

  /**
   * El cuerpo a cuerpo y las cargas (y el agarre) solo alcanzan a la primera línea o a quien esté
   * fuera de la suya; si no queda nadie delante, a los de detrás. Los tiros y las áreas, a todos.
   */
  protected override reach(u: Unit, foes: Unit[], move: MoveId): Unit[] {
    if (!this.filas || !cuerpoACuerpo(u)) return foes;
    if (!['golpe', 'carga', 'agarre', 'desgarro'].includes(move)) return foes;
    // El que se ha colado pega a los de la segunda línea (o al que le provoca).
    if (u.colado) {
      const dentro = foes.filter((f) => f.row === 1 || f.taunt);
      if (dentro.length) return dentro;
    }
    const near = foes.filter((f) => this.linea(f) === 0);
    return near.some((f) => f.row !== 1) ? near : foes;
  }

  /** Los de una línea para los ataques de área (el que ha salido a pegar, delante). */
  protected override deLinea(u: Unit, cual: 'delante' | 'detras'): Unit[] {
    const foes = this.foesOf(u);
    if (!this.filas) return foes;
    const xs = foes.filter((f) => this.linea(f) === (cual === 'delante' ? 0 : 1));
    return xs.length ? xs : foes;
  }

  /** El cobarde que huye deja su puesto; luego vuelve a salir. */
  protected override retira(u: Unit): void {
    this.puesto.delete(u.id);
    this.llega.delete(u.id);
    this.enCamino.delete(u.id);
    u.away = 0;
  }

  protected override solo(u: Unit): boolean {
    const l = this.linea(u);
    return this.alliesOf(u).every((a) => a === u || this.linea(a) !== l);
  }

  /** Quien sale, pega y vuelve: lo mayor entre su ritmo y el viaje (R1). */
  protected override pace(u: Unit): number {
    const every = u.every * PAUSA_GOLPE * (u.lento ?? 1);
    if (!this.filas || !cuerpoACuerpo(u) || u.trip === undefined) return every;
    return ritmoConViaje(every, u.trip / RITMO);
  }

  protected override act(u: Unit): void {
    if (!this.filas) return super.act(u);
    if (this.enElAire(u)) return;
    this.cruza(u);
    if (u.side === 'e') this.acecha(u);
    if (u.away) u.away = Math.max(0, u.away - STEP);
    this.sale(u);
    const before = u.cool;
    super.act(u);
    // Ya pegó (o no tenía a quién): el próximo golpe, otro viaje.
    if (u.cool > before) this.enCamino.delete(u.id);
    if (!u.intent) this.cargando.delete(u.id);
  }

  /**
   * Rumbo nuevo (R1): el cuerpo a cuerpo se acerca hasta su blanco y se queda allí, sin volver. Si
   * el blanco está en la primera línea (o ya en el frente), al frente, el centro del hueco; si va
   * detrás, hasta él. Solo vuelve a moverse cuando su blanco está en otro sitio. El cobarde
   * (`vuelve`) sigue saliendo, pegando y volviendo a su línea.
   */
  private sale(u: Unit): void {
    if (u.dentro || u.bloque) return;
    if (!cuerpoACuerpo(u) || (u.held ?? 0) > 0 || (u.stun ?? 0) > 0 || this.huyendo(u)) return;
    if (u.vuelve) return this.saleYVuelve(u);
    if ((this.llega.get(u.id) ?? 0) > this.t + 1e-6) return;
    const i = u.intent;
    const carga = i?.move === 'carga';
    const to = carga ? this.unit(i.to[0] ?? '') : this.targetOf(u);
    if (!to || !alive(to)) return;
    if (this.acechando(u)) return;
    // El que sale y vuelve (el cobarde) cuenta en su línea: si no, quien va a por él cambia de
    // puesto cada vez que sale al hueco y vuelve (iban y venían los dos).
    // A por el que se ha colado (o el colado, a por otro de los de detrás): hasta él.
    const dentro = !!to.colado && !u.colado;
    const delante = !dentro && (to.vuelve ? (to.row ?? 0) : this.linea(to)) === 0;
    const a = delante ? HUECO / 2 : dentro ? HUECO - this.donde(to) : HUECO + ENTRE * (to.row ?? 0);
    // (El que se ha colado puede cambiar de sitio: el puesto, con el suyo.)
    const dest = delante ? FRENTE : dentro ? `${to.id}@${a}` : to.id;
    if (this.puesto.get(u.id) === dest) return;
    // Sin nadie delante, va a por los de detrás: con una Trampa puesta en medio, solo hasta ella.
    const cepo = HUECO + ENTRE / 2;
    if (!carga && !dentro && this.donde(u) < cepo && cepo < a && this.tramperos(u).length)
      return this.haciaElCepo(u, to, cepo);
    // (El cojo tarda más en llegar.)
    const go =
      (Math.abs(a - this.donde(u)) / (CORRE * (carga ? CARGA : 1))) * rasgoMult(u.rasgos, 'camino');
    // La carga que atraviesa sale a tiempo de llegar con el golpe: antes, espera en su sitio.
    if (carga && u.slots?.[i!.slot ?? -1]?.use.atraviesa && real(i!.left) > go + 1e-6) return;
    this.puesto.set(u.id, dest);
    this.pasos.set(u.id, a);
    if (dest === FRENTE) this.yaNo(u);
    this.llega.set(u.id, this.t + go);
    u.away = Infinity;
    u.trip = 0;
    // No pega antes de llegar.
    if (!carga && real(u.cool) < go) u.cool = go / RITMO;
    this.emit({
      kind: 'trip',
      from: u.id,
      to: to.id,
      go,
      back: 0,
      stay: true,
      ...(dest === FRENTE ? { frente: true } : {}),
      ...(carga ? { charge: true } : {}),
      ...(dentro ? { dentro: true } : {}),
    });
  }

  /** Anda hasta la Trampa, entre las dos líneas; al llegar la pisa (`cruza`). */
  private haciaElCepo(u: Unit, to: Unit, cepo: number): void {
    const go = (Math.abs(cepo - this.donde(u)) / CORRE) * rasgoMult(u.rasgos, 'camino');
    this.cruzan.set(u.id, this.t + go);
    this.puesto.set(u.id, '');
    this.pasos.set(u.id, cepo);
    this.llega.set(u.id, this.t + go);
    u.away = Infinity;
    u.trip = 0;
    if (real(u.cool) < go) u.cool = go / RITMO;
    this.emit({
      kind: 'trip',
      from: u.id,
      to: to.id,
      go,
      back: 0,
      stay: true,
      cepo: true,
    });
  }

  /** Llega a la Trampa: la pisa, si sigue puesta. Luego (`sale`) continúa desde allí. */
  private cruza(u: Unit): void {
    const cae = this.cruzan.get(u.id);
    if (cae === undefined || this.t < cae - 1e-6) return;
    this.cruzan.delete(u.id);
    this.pisa(u);
  }

  /** Dónde está (pasos desde la primera línea de su bando, hacia el otro): su línea o su puesto. */
  private donde(u: Unit): number {
    if (!this.puesto.has(u.id)) return -ENTRE * (u.row ?? 0);
    return this.pasos.get(u.id) ?? HUECO / 2;
  }

  /**
   * Quien va y vuelve (el clérigo con maza): sale de su línea a tiempo de llegar a su golpe (o a su carga), se apunta el viaje
   * (la escena lo enseña) y queda fuera de su línea hasta volver.
   */
  private saleYVuelve(u: Unit): void {
    const de = u.row ?? 0;
    const i = u.intent;
    if (i?.move === 'carga' && !this.cargando.has(u.id)) {
      const to = this.unit(i.to[0] ?? '');
      if (to && alive(to) && i.left <= ida(de, this.linea(to), true) + 1e-6) {
        this.cargando.add(u.id);
        const back = ida(de, this.linea(to));
        u.away = Math.max(u.away ?? 0, real(i.left) + GOLPE + back);
        this.emit({ kind: 'trip', from: u.id, to: to.id, go: real(i.left), back, charge: true });
      }
    }
    const cojo = rasgoMult(u.rasgos, 'camino');
    if (this.enCamino.has(u.id) || real(u.cool) > ida(de, 1) * cojo + 1e-6) return;
    const to = this.targetOf(u);
    if (!to) return;
    const go = ida(de, this.linea(to)) * cojo;
    if (real(u.cool) > go + 1e-6) return;
    this.enCamino.add(u.id);
    // No pega antes de llegar (el primer golpe, si iba a ser enseguida).
    if (real(u.cool) < go) u.cool = go / RITMO;
    u.trip = go;
    u.away = Math.max(u.away ?? 0, real(u.cool) + GOLPE + go);
    this.emit({ kind: 'trip', from: u.id, to: to.id, go: real(u.cool), back: go });
  }

  /**
   * Si se vacía la línea de delante de un bando, avanzan los que prefieren ir delante (R3); los
   * muertos se quedan donde caen.
   */
  private avanzan(): void {
    for (const side of ['h', 'e'] as const) {
      const vivos = this.units.filter((u) => u.side === side && alive(u));
      if (vivos.some((u) => u.row === 0)) {
        this.conDelante.add(side);
        continue;
      }
      if (!this.conDelante.has(side)) continue;
      for (const u of vivos)
        if (u.forward && u.row === 1) {
          u.row = 0;
          this.emit({ kind: 'line', from: u.id, row: 0 });
        }
    }
  }

  protected override downed(from: Unit, to: Unit): void {
    super.downed(from, to);
    if (to.bloque) this.rompeHielo(to);
    if (to.traga) this.escupe(to);
    this.saltos.delete(to.id);
    this.yaNo(to);
    // Los que le pegaban buscan otro blanco.
    for (const u of this.units) if (u.target === to.id) u.target = this.defaultTarget(u);
  }

  /**
   * Invocar sin caídos (T3.2): uno nuevo como los esbirros de la pelea (sus cifras enteras) o, si
   * no hay ninguno, con parte de la vida y del golpe de quien invoca (`SUMMON_HP`, `SUMMON_ATK`).
   */
  protected override spawn(u: Unit): Unit {
    const like = this.units.find((f) => f.side === u.side && f.kind === 'esbirro');
    const calls = u.slots?.find((s) => s.use.id === 'invocar')?.use.calls;
    const n = this.units.filter((f) => f.kind === 'esbirro').length;
    const base: Unit = like
      ? { ...like }
      : {
          id: '',
          side: u.side,
          name: t('peleas.esbirro'),
          kind: 'esbirro',
          max: Math.max(1, Math.round(u.max * SUMMON_HP)),
          hp: 0,
          atk: u.atk * SUMMON_ATK,
          def: FOE_TUNE_V2.minionDef,
          every: 1.6,
          cool: 0,
        };
    const foe = calls ?? like?.foe;
    return {
      id: `esbirro-${n}`,
      side: base.side,
      name: base.name,
      kind: 'esbirro',
      max: base.max,
      hp: base.max,
      atk: base.atk,
      def: base.def,
      every: base.every,
      cool: 1,
      ...(foe ? { foe } : {}),
      ...(base.shield ? { shield: base.shield } : {}),
      ...(base.brace ? { brace: base.brace } : {}),
      ...(base.ranged ? { ranged: true } : {}),
      // Con las dos líneas, sale delante (donde cayó el suyo; T4.4).
      ...(!this.filas
        ? {}
        : cuerpoACuerpo({ ranged: base.ranged, foe })
          ? { row: 0 as const, forward: true }
          : { row: 1 as const, forward: false }),
    };
  }

  // ---------- Los acechadores (25 dic; `docs/combate-rumbo.md`, parte 2b) ----------

  /** Los de la segunda línea de enfrente (los que no han salido a pegar). */
  protected override presas(u: Unit): Unit[] {
    if (!this.filas) return super.presas(u);
    // (Provocado, no salta: va a por el que le provoca.)
    if (u.colado || this.foesOf(u).some((f) => f.taunt)) return [];
    return this.visibles(u, this.foesOf(u)).filter((f) => f.row === 1 && !f.colado);
  }

  /** Espera detrás a saltar: ni se acerca ni pega. */
  private acechando(u: Unit): boolean {
    return (
      !!foeDef(u.foe)?.acecha && u.row === 1 && !this.puesto.has(u.id) && this.presas(u).length > 0
    );
  }

  /** Lo del acechador antes de su turno: quieto mientras acecha; sin presas detrás, uno más. */
  private acecha(u: Unit): void {
    if (!foeDef(u.foe)?.acecha) return;
    // Provocado: sale de detrás a por el que le provoca.
    if (u.colado && this.foesOf(u).some((f) => f.taunt)) this.yaNo(u);
    if (this.acechando(u)) u.cool = Math.max(u.cool, 0.5);
    else if (u.row === 1 && !this.puesto.has(u.id)) this.adelante(u);
  }

  /** Pasa a la primera línea. */
  private adelante(u: Unit): void {
    if (u.row !== 1) return;
    u.row = 0;
    this.emit({ kind: 'line', from: u.id, row: 0 });
  }

  /** Ya no está colado (cae, le provocan o no queda nadie detrás). */
  private yaNo(u: Unit): void {
    if (!u.colado) return;
    u.colado = undefined;
    this.colados.delete(u.id);
  }

  /** Salta: en el aire `SALTO` s y luego cae sobre él; con una Trampa puesta, en ella. */
  protected override cuela(u: Unit, to: Unit, raw: number, i: Intent): void {
    if (!this.filas) return super.cuela(u, to, raw, i);
    const cepo = this.units.some((h) => h.side !== u.side && h.trampa);
    this.saltos.set(u.id, { cae: this.t + SALTO, to: to.id, raw, i, cepo });
    this.llega.set(u.id, this.t + SALTO);
    this.puesto.set(u.id, to.id);
    this.pasos.set(u.id, HUECO + ENTRE * (cepo ? 0.5 : 1));
    u.away = Infinity;
    u.trip = 0;
    this.emit({
      kind: 'trip',
      from: u.id,
      to: to.id,
      go: SALTO,
      back: 0,
      stay: true,
      salto: true,
      ...(cepo ? { cepo: true } : {}),
    });
  }

  /** En el aire no hace nada; al caer, pega y se queda (o le muerde la Trampa). */
  private enElAire(u: Unit): boolean {
    const s = this.saltos.get(u.id);
    if (!s) return false;
    if (this.t < s.cae - 1e-6) return true;
    this.saltos.delete(u.id);
    this.adelante(u);
    u.cool = Math.max(u.cool, u.every);
    // (La Trampa vuelve a mirarse: el que cargó mientras saltaba puede haberla gastado.)
    if (s.cepo && this.pisa(u)) {
      // Clavado entre las dos líneas; al soltarse, vuelve al frente.
      this.puesto.set(u.id, '');
      u.target = undefined;
      return true;
    }
    u.colado = true;
    this.colados.set(u.id, { t: this.t });
    const to = this.unit(s.to);
    u.target = s.to;
    if (to && alive(to)) this.pega(u, to, s.raw, s.i);
    return true;
  }

  /**
   * Con «Auto», solo se gira uno a por el que se ha colado, y tras un momento (`GIRA`), para que
   * pegue antes: el que lleva Provocar, si no el de cuerpo a cuerpo de delante y, si no, quien quede.
   */
  private seGiran(): void {
    for (const [id, c] of this.colados) {
      const foe = this.unit(id);
      if (!foe || !alive(foe)) {
        this.colados.delete(id);
        continue;
      }
      if (this.t < c.t + GIRA) continue;
      const ya = c.quien ? this.unit(c.quien) : undefined;
      if (ya && alive(ya) && ya.target === id) continue;
      const ocupados = new Set([...this.colados.values()].map((x) => x.quien));
      const libres = this.units.filter(
        (h) => h.side !== foe.side && alive(h) && !this.mano(h) && !this.huyendo(h),
      );
      const peso = (h: Unit) =>
        (ocupados.has(h.id) ? 8 : 0) +
        (h.ability === 'provocar' || h.ability2 === 'provocar' ? 0 : 1) +
        (cuerpoACuerpo(h) && h.row !== 1 ? 0 : 2);
      const quien = libres.sort((a, b) => peso(a) - peso(b))[0];
      if (!quien) continue;
      c.quien = quien.id;
      quien.target = id;
    }
  }

  // ---------- A quién pegan (25 dic) ----------

  /** De vez en cuando, un enemigo cambia de blanco entre los que alcanza (el que provoca manda). */
  protected override targetOf(u: Unit): Unit | undefined {
    if (this.filas && u.side === 'e' && !u.colado && !u.intent) {
      const foes = this.visibles(u, this.reach(u, this.foesOf(u), 'golpe'));
      const hasta = this.cambia.get(u.id);
      if (foes.length > 1 && (hasta === undefined || this.t >= hasta)) {
        const [a, b] = CAMBIA;
        this.cambia.set(u.id, this.t + a + (b - a) * this.rng.next());
        const otros = foes.filter((f) => f.id !== u.target);
        if (hasta !== undefined && otros.length) u.target = this.pick(u, otros).id;
      }
    }
    return super.targetOf(u);
  }

  /**
   * Blanco nuevo. Los enemigos, con las dos líneas, se reparten: cuantos más van ya a por uno, menos
   * le eligen. Los héroes de «Auto» dejan al que se ha colado para el que se gira (`seGiran`).
   */
  protected override pick(u: Unit, foes: Unit[]): Unit {
    if (!this.filas || foes.length < 2) return super.pick(u, foes);
    if (u.side === 'h') {
      const resto = foes.filter((f) => !f.colado);
      return super.pick(u, resto.length ? resto : foes);
    }
    const van = (f: Unit) =>
      this.units.filter((e) => e !== u && e.side === u.side && alive(e) && e.target === f.id)
        .length;
    const menos = Math.min(...foes.map(van));
    return super.pick(
      u,
      foes.filter((f) => van(f) === menos),
    );
  }

  /** Un especial no va al mismo al que ya apunta otro de los suyos, si hay más. */
  protected override libres(u: Unit, foes: Unit[]): Unit[] {
    if (!this.filas || u.side !== 'e') return foes;
    const ya = new Set(
      this.units.flatMap((e) =>
        e !== u && e.side === u.side && alive(e) && e.intent ? e.intent.to : [],
      ),
    );
    const otros = foes.filter((f) => !ya.has(f.id));
    return otros.length ? otros : foes;
  }

  /** «Auto» no gasta la Trampa si ninguno de los que quedan salta, carga ni llega andando. */
  protected override cazaria(id: AbilityId): boolean {
    if (!this.filas || !ATAQUES[id].espera) return true;
    return this.foes().some(
      (f) =>
        alive(f) &&
        ((cuerpoACuerpo(f) && !f.bloque && !f.colado) ||
          f.slots?.some((s) => s.use.id === 'salto' || s.use.id === 'carga')),
    );
  }

  /** La Trampa se queda puesta hasta que uno salte, cargue o pase andando por encima. */
  protected override ponTrampa(u: Unit, id: AbilityId): boolean {
    if (!this.filas) return false;
    u.trampa = u.ability2 === id ? 2 : 1;
    this.emit({ kind: 'trampa', from: u.id });
    return true;
  }

  // ---------- Las revanchas de los jefes (`core/revanchas.ts`) ----------

  private vaLuego(): void {
    const ya = this.luego.filter((x) => x.t <= this.t + 1e-6);
    if (!ya.length) return;
    this.luego = this.luego.filter((x) => !ya.includes(x));
    for (const x of ya) x.hace();
  }

  /** Dentro de `s` segundos, si `u` sigue en pie. */
  private tras(u: Unit, s: number, hace: () => void): void {
    this.luego.push({ t: this.t + s, hace: () => alive(u) && hace() });
  }

  protected override golpeRevancha(u: Unit, to: Unit[], m: Move, i: Intent): void {
    const raw = u.atk * m.power;
    const a = to[0];
    if (!a) return;
    const amparo = (h: Unit) => 1 - (h.brace ?? 0);
    switch (m.id) {
      case 'espalda':
        return this.saltaDetras(u, a, raw, i);
      case 'calla': {
        const { llega, cada, s } = REVANCHA.calla;
        // La onda, del más cercano al último.
        const orden = [...to].sort((x, y) => this.linea(x) - this.linea(y));
        orden.forEach((h, k) =>
          this.tras(u, llega + k * cada, () => {
            if (!alive(h) || h.dentro) return;
            this.suelto = true;
            this.hit(u, h, raw * amparo(h), false);
            this.suelto = false;
            if (!alive(h)) return;
            if (h.aviso) this.pierde(h);
            this.pon(h, 'maldito', s / RITMO);
            this.queda(u, h, 'callado', s / RITMO);
          }),
        );
        return;
      }
      case 'remolino': {
        const { s, quieto, golpe } = REVANCHA.remolino;
        const traidos: Unit[] = [];
        for (const h of to) {
          this.hit(u, h, raw * amparo(h), false);
          if (!alive(h) || h.ef?.inmuneMorado) continue;
          traidos.push(h);
          this.pon(h, 'remolino', s / RITMO);
          this.queda(u, h, 'remolino', s / RITMO);
          h.cool = Math.max(h.cool, quieto / RITMO);
        }
        if (!traidos.length) return;
        // Que mientras están delante les caiga al menos un golpe de los de esa línea.
        const cerca = this.alliesOf(u).filter(cuerpoACuerpo);
        for (const [k, e] of cerca.entries()) {
          e.target = traidos[k % traidos.length]!.id;
          e.cool = Math.min(e.cool, (golpe + k * 0.3) / RITMO);
          this.cambia.set(e.id, this.t + s);
        }
        return;
      }
      case 'engulle': {
        this.pega(u, a, raw, i);
        if (!alive(a) || this.vivosFuera(a) < 1) return;
        const { vida, cada, flojo, max } = REVANCHA.engulle;
        const total = Math.max(1, Math.round(u.max * vida));
        this.mete(a, 'tragado');
        u.traga = { id: a.id, falta: total, total };
        const este = u.traga;
        this.queda(u, a, 'tragado', max / RITMO, total);
        for (let t = cada; t < max; t += cada)
          this.tras(u, t, () => {
            if (u.traga !== este) return;
            this.suelto = true;
            this.wound(u, a, Math.max(1, Math.round(u.atk * flojo)), false);
            this.suelto = false;
            if (!alive(a)) this.escupe(u);
          });
        this.tras(u, max, () => u.traga === este && this.escupe(u));
        return;
      }
      case 'piara': {
        const { delante, detras, cada } = REVANCHA.piara;
        const van = [0, 0];
        for (const h of to) {
          const l = this.linea(h);
          const s = (l ? detras : delante) + van[l]!++ * cada;
          this.tras(u, s, () => {
            if (!alive(h) || h.dentro) return;
            this.suelto = true;
            this.hit(u, h, raw * amparo(h), false);
            this.suelto = false;
          });
        }
        return;
      }
      case 'hilos': {
        if (a.ef?.inmuneMorado) return;
        const { golpes, s } = REVANCHA.hilos;
        if (a.aviso) this.pierde(a);
        this.pon(a, 'hilos', s / RITMO);
        a.held = s / RITMO;
        this.queda(u, a, 'hilos', s / RITMO);
        for (const t of golpes)
          this.tras(u, t, () => {
            // (Si le sueltan antes, ya no.)
            if (!alive(a) || !a.held || !a.ef?.hilos) return;
            const otros = this.alliesOf(a).filter((x) => x !== a && !x.dentro);
            if (!otros.length) return;
            const h = this.rng.pick(otros);
            this.emit({ kind: 'hilo', from: a.id, to: h.id });
            this.suelto = true;
            this.hit(u, h, raw, false);
            this.suelto = false;
          });
        return;
      }
      case 'hielo': {
        this.hit(u, a, raw * amparo(a), false);
        if (!alive(a) || a.ef?.inmuneMorado || this.vivosFuera(a) < 1) return;
        const { vida, auto, max } = REVANCHA.hielo;
        const n = this.units.filter((f) => f.kind === 'esbirro').length;
        const hp = Math.max(1, Math.round(u.max * vida));
        const b: Unit = {
          id: `esbirro-${n}`,
          side: u.side,
          name: t('peleas.bloque_hielo'),
          kind: 'esbirro',
          max: hp,
          hp,
          atk: 0,
          def: 0,
          every: 99,
          cool: 99,
          row: 0,
          bloque: a.id,
        };
        // Está donde el encerrado: los de cuerpo a cuerpo se dan la vuelta y van hasta él.
        b.colado = true;
        this.puesto.set(b.id, a.id);
        this.pasos.set(b.id, HUECO - this.donde(a));
        this.mete(a, 'hielo');
        this.units.push(b);
        this.emit({ kind: 'summon', from: u.id, to: b.id, nuevo: true });
        this.queda(u, a, 'hielo', max / RITMO, hp);
        this.emit({
          kind: 'trip',
          from: b.id,
          to: a.id,
          go: 0,
          back: 0,
          stay: true,
          dentro: true,
        });
        this.tras(u, auto, () => {
          if (!alive(b)) return;
          for (const h of this.alliesOf(a)) if (!this.mano(h) && !h.dentro) h.target = b.id;
        });
        this.tras(u, max, () => {
          if (!alive(b)) return;
          b.hp = 0;
          this.downed(b, b);
        });
        return;
      }
    }
  }

  /** Los suyos en pie que no están dentro de nada, sin contarle. */
  private vivosFuera(h: Unit): number {
    return this.alliesOf(h).filter((x) => x !== h && !x.dentro).length;
  }

  /** Lo saca de la pelea: pierde lo que cargaba y nadie le apunta. */
  private mete(h: Unit, como: 'tragado' | 'hielo' | 'tierra'): void {
    if (h.aviso) this.pierde(h);
    h.dentro = como;
    h.taunt = 0;
    for (const e of this.units) if (e.target === h.id && e.side !== h.side) e.target = undefined;
  }

  /** Sale: tarda un momento en volver a pegar. */
  private saca(h: Unit | undefined, que: 'tragado' | 'hielo', de: Unit): void {
    if (!h) return;
    h.dentro = undefined;
    this.emit({ kind: 'libra', from: de.id, to: h.id, que });
    h.cool = Math.max(h.cool, 0.8 / RITMO);
  }

  private escupe(u: Unit): void {
    const h = u.traga && this.unit(u.traga.id);
    u.traga = undefined;
    this.saca(h, 'tragado', u);
  }

  private rompeHielo(b: Unit): void {
    this.saca(this.unit(b.bloque!), 'hielo', b);
  }

  /** Lo que le quitan con uno dentro: al llegar a lo suyo, lo escupe. */
  protected override wound(
    from: Unit,
    to: Unit,
    amount: number,
    crit: boolean,
    counter = false,
  ): void {
    const antes = to.hp;
    super.wound(from, to, amount, crit, counter);
    if (!to.traga || !alive(to)) return;
    to.traga.falta -= antes - to.hp;
    if (to.traga.falta <= 0) this.escupe(to);
  }

  /**
   * Se hunde, sale debajo de `to`, le pega, se queda un momento a la vista y vuelve igual al frente.
   * Bajo tierra no le alcanza nadie, y la Trampa no se entera: no pasa por encima.
   */
  protected override vaPorAbajo(u: Unit, to: Unit, raw: number, i: Intent): void {
    if (!this.filas) return super.vaPorAbajo(u, to, raw, i);
    const { va, fuera } = TUNEL;
    const viaje = (a: Unit, frente: boolean) => {
      this.mete(u, 'tierra');
      this.puesto.set(u.id, frente ? FRENTE : a.id);
      this.pasos.set(u.id, frente ? HUECO / 2 : HUECO + ENTRE * (a.row ?? 0));
      u.away = Infinity;
      u.trip = 0;
      this.emit({
        kind: 'trip',
        from: u.id,
        to: a.id,
        go: va,
        back: 0,
        stay: true,
        tunel: true,
        ...(frente ? { frente } : {}),
      });
    };
    const vuelve = () => {
      // Aturdido o clavado, espera.
      if (u.stun || u.held) {
        this.llega.set(u.id, this.t + 0.4);
        this.tras(u, 0.2, vuelve);
        return;
      }
      viaje(this.foesOf(u)[0] ?? to, true);
      this.tras(u, va, () => {
        u.dentro = undefined;
        u.cool = Math.max(u.cool, 0.3 / RITMO);
      });
    };
    viaje(to, false);
    this.tras(u, va, () => {
      u.dentro = undefined;
      this.llega.set(u.id, this.t + fuera + 0.1);
      u.cool = Math.max(u.cool, (fuera + 0.2) / RITMO);
      if (alive(to) && !to.dentro) this.pega(u, to, raw, i);
      this.tras(u, fuera, vuelve);
    });
  }

  /** Salta a la espalda: pega dos veces a uno de atrás y vuelve. La Trampa lo caza antes. */
  private saltaDetras(u: Unit, to: Unit, raw: number, i: Intent): void {
    if (!this.filas) return super.cuela(u, to, raw, i);
    const { otra, floja, vuelve } = REVANCHA.espalda;
    const cepo = this.units.some((h) => h.side !== u.side && h.trampa);
    const vuelo = (a: Unit, frente: boolean) => {
      this.llega.set(u.id, this.t + SALTO);
      this.puesto.set(u.id, frente ? FRENTE : a.id);
      this.pasos.set(u.id, frente ? HUECO / 2 : HUECO + ENTRE * (cepo ? 0.5 : 1));
      u.away = Infinity;
      u.trip = 0;
      this.emit({
        kind: 'trip',
        from: u.id,
        to: a.id,
        go: SALTO,
        back: 0,
        stay: true,
        salto: true,
        ...(frente ? { frente } : {}),
        ...(cepo && !frente ? { cepo } : {}),
      });
    };
    vuelo(to, false);
    const fuera = SALTO + vuelve + SALTO;
    // Mientras, ni pega lo de siempre ni le alcanzan los de delante (están de espaldas).
    u.cool = Math.max(u.cool, (fuera + 0.3) / RITMO);
    this.tras(u, SALTO, () => {
      if (cepo && this.pisa(u)) {
        this.llega.delete(u.id);
        this.puesto.set(u.id, '');
        u.target = undefined;
        return;
      }
      this.llega.set(u.id, this.t + vuelve + SALTO);
      for (const h of this.foesOf(u))
        if (cuerpoACuerpo(h) && this.linea(h) === 0)
          h.cool = Math.max(h.cool, (vuelve + SALTO) / RITMO);
      if (alive(to)) this.pega(u, to, raw, i);
      this.tras(u, otra, () => {
        if (alive(to) && !u.stun) this.pega(u, to, raw * floja, i);
      });
      this.tras(u, vuelve, () => vuelo(this.foesOf(u)[0] ?? to, true));
    });
  }

  private defaultTarget(u: Unit): string | undefined {
    const foes = this.reach(u, this.foesOf(u), 'golpe');
    return foes.length ? this.pick(u, foes).id : undefined;
  }
}

/**
 * Juega una pelea entera con el motor en uso: sin órdenes (se las apañan) o repitiendo las del
 * jugador. Para repetir una pelea guardada, con el motor de su versión: `replayCombat`
 * (`motor/index.ts`).
 */
export function runCombat(setup: CombatSetup, orders?: readonly Order[]): CombatResult {
  return new Combat(setup, orders ?? [], !orders).run();
}

/**
 * Con Beta (sin ella, nada), la fuerza de un jefe de historia para un grupo de estos niveles. Cuenta
 * la media de los tres más altos (llevar a un novato de relleno no lo hace más flojo), y no cuántos van:
 * `para`, cuántos pide el encargo (`jefePara`).
 */
export function jefeFuerza(
  boss: BossKind,
  niveles: readonly number[],
  para: 3 | 4,
): number | undefined {
  if (engineNuevo() < 2 || !niveles.length) return undefined;
  return (
    fuerzaNivel(Math.max(nivelGrupo(niveles), JEFE_NIVEL_MIN[boss] ?? 1)) *
    (JEFE_PESO[boss] ?? 1) *
    JEFE_GRUPO[para]
  );
}
/** Para cuántos está pensado el encargo de un jefe (`JEFE_GRUPO`). */
export const jefePara = (boss: BossKind, q: { slots: number; revancha?: number }): 3 | 4 =>
  q.slots >= JEFE_PLAZAS && (q.revancha || JEFES_DE_CUATRO.includes(boss)) ? 4 : 3;
/** El nivel de un grupo contra un jefe: la media de los tres más altos. */
export function nivelGrupo(niveles: readonly number[]): number {
  const altos = [...niveles].sort((a, b) => b - a).slice(0, 3);
  return altos.reduce((a, b) => a + b, 0) / altos.length;
}
/** La fuerza común a ese nivel (`JEFE_NIVEL`, en línea recta entre sus puntos). */
function fuerzaNivel(nv: number): number {
  const k = JEFE_NIVEL.findIndex(([n]) => n >= nv);
  if (k <= 0) return JEFE_NIVEL.at(k)![1];
  const [[n0, f0], [n1, f1]] = [JEFE_NIVEL[k - 1]!, JEFE_NIVEL[k]!];
  return f0 + ((f1 - f0) * (nv - n0)) / (n1 - n0);
}
/** Lo que multiplica esa fuerza en su revancha número `vez` (1, si no es una). */
export const fuerzaRevancha = (vez: number | undefined): number =>
  vez ? FUERZA_REVANCHA[Math.min(vez, FUERZA_REVANCHA.length) - 1]! : 1;
/** El jefe (el primero), con su golpe de revancha y su versión en el nombre. */
export const conGolpe = (boss: BossKind, foes: readonly Unit[], vez = 1): Unit[] =>
  foes.map((u, k) =>
    k ? u : { ...u, name: `${u.name} (${versionDe(vez)})`, mas: GOLPE_REVANCHA[boss] },
  );

/** Las pruebas con que se mide esa fuerza (`foeUnits`: a más pruebas, más vida y golpe). */
const JEFE_PRUEBAS = 3;

/**
 * La pelea de un grupo contra el jefe de su encargo (o null si no hay jefe). La semilla sale
 * del grupo: la interfaz y el núcleo arman la misma.
 */
export function missionCombat(s: GameState, m: Mission, boss: BossKind): CombatSetup {
  const party = m.heroIds
    .map((id) => s.heroes.find((h) => h.id === id))
    .filter((h) => !!h && h.status !== 'muerto' && h.status !== 'desaparecido');
  const armed = equip(party as NonNullable<(typeof party)[number]>[], s.fac);
  // Cada uno en la fila con que salió (T4.4: la formación de esta salida).
  const heroes = armed.map((h) =>
    heroUnit(h, { fac: s.fac, party: armed, arbol: s.arbol, paga: m.quest.reward }),
  );
  const seed = `pelea-${m.id}`;
  const guardian = guardianDe(m.quest.grande?.guardian ?? '')?.rival;
  const vez = m.quest.revancha;
  const fuerza = jefeFuerza(
    boss,
    armed.map((h) => h.lvl),
    jefePara(boss, m.quest),
  );
  const foes = guardian
    ? guardianUnits(guardian, m.quest.challenges[0]?.diff ?? 6, templeRoll(seed))
    : questFoes(boss, m.quest.challenges, seed, fuerza && fuerza * fuerzaRevancha(vez));
  const setup = setupCombat(seed, boss, heroes, vez ? conGolpe(boss, foes, vez) : foes);
  if (vez) setup.revancha = vez;
  // Cada héroe entra con la vida que le queda (la que se guarda entre peleas).
  for (const u of setup.units) {
    const h = party.find((x) => x?.id === u.id);
    if (h) u.hp = Math.max(1, Math.round(u.max * hpOf(h)));
  }
  return setup;
}
