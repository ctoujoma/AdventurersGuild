/**
 * El motor común de las peleas: jefes (`combat.ts`), asaltos (`assault.ts`) y el ladrón
 * (`incidents.ts`) pelean igual. Cada uno a su ritmo: golpe con enfriamiento, daño contra la
 * defensa, críticos con ocasión (que el jugador coge a tiempo o, sin él, la IA a veces),
 * habilidad por clase con su recarga y, el jefe, su golpe fuerte con aviso y «¡Cubríos!».
 *
 * Determinista: avanza a pasos fijos con una semilla, y las órdenes llevan el paso en que se
 * dieron. Cada pelea pone el sitio (quién tiene delante a quién: todos en la arena del jefe, por
 * salas en el asalto), lo que pasa alrededor (andar, la puerta, la cámara…) y su registro para
 * la escena: el jefe y el asalto apuntan los sucesos comunes tal cual (`FightEvent`, con su paso
 * o su segundo) y el ladrón sus golpes (`DuelHit`, que la escena lee con `duelLog`). Las escenas
 * los enseñan igual (`world/fightLook.ts`) y la barra de los nuestros es una (`ui/FightCrew`).
 *
 * Ojo: los informes guardan la pelea (montaje, semilla y órdenes) para repetirla, con la versión
 * del motor con que se jugó (CB10). Este es el motor en uso (`ENGINE`, `motor/version.ts`); la v1
 * está congelada en `motor/v1/` y las peleas guardadas se repiten con el de su versión
 * (`motor/index.ts`). Para cambiar reglas u orden de tiradas, sube antes `ENGINE`. Las peleas de
 * referencia (`peleas.test.ts`) lo comprueban.
 */
import type { ClassId } from './party';
import { Rng } from './rng';
import { t } from '../textos';
import { foeDef, type FoeDef } from '../data/enemigos';
import {
  FURY_ATK,
  FURY_EVERY,
  HEAL_BELOW,
  MOVES,
  moveOf,
  type Counter,
  type Intent,
  type MoveId,
  type MoveUse,
} from './movimientos';

/** Paso fijo de la simulación (s). */
export const STEP = 0.1;
/** Una habilidad lista que el jugador no usa se lanza sola al cabo de esto (s). */
export const AUTO_SKILL = 5;
/** Probabilidad de crítico de los enemigos y cuánto multiplica. */
export const CRIT = 0.1;
export const CRIT_MULT = 1.8;
/**
 * Críticos de los héroes, con gesto: tras un golpe, a veces queda abierta la ocasión de un
 * crítico en el siguiente; si el jugador lo toca a tiempo (orden `crit`), entra. La ocasión que
 * el jugador no toca la lleva la IA, que acierta esta parte de las veces (en total, como el 10 %
 * de antes).
 */
export const CRIT_OPEN = 0.2;
export const AI_CRIT = 0.5;
/** Cuánto antes avisa el jefe de su golpe fuerte (s), y lo que hace si se cubren. */
export const WARN = 2.2;
export const COVERED = 0.3;
/** Si el jugador no se cubre ante un aviso, la IA se cubre a tiempo esta parte de las veces. */
export const AI_COVER = 0.4;

/**
 * Desde la v2 (CB2): la defensa quita una parte de cada golpe, `golpe × DEF_SCALE / (DEF_SCALE +
 * defensa)` (con 5, un 20 %; con 10, un 33 %), y cada golpe puede fallar (`MISS`, todos) o
 * esquivarse (la esquiva de quien lo recibe, `FightUnit.dodge`, de su Destreza).
 */
export const DEF_SCALE = 20;
export const MISS = 0.05;
/** Lo que cura «Curar» (parte de la vida entera de quien la recibe, por la Mente de quien cura). */
export const HEAL = 0.3;

export type AbilityId = 'provocar' | 'punalada' | 'bola' | 'curar' | 'andanada';

/** Nombre y texto de una habilidad (`peleas.habilidades.<id>`). */
const ability = (id: string) => ({
  name: t(`peleas.habilidades.${id}.nombre`),
  text: t(`peleas.habilidades.${id}.texto`),
});

export const ABILITIES: Record<
  AbilityId,
  { name: string; every: number; text: string; cls: ClassId }
> = {
  provocar: { cls: 'guerrero', every: 12, ...ability('provocar') },
  punalada: { cls: 'picaro', every: 10, ...ability('punalada') },
  bola: { cls: 'mago', every: 14, ...ability('bola') },
  curar: { cls: 'clerigo', every: 12, ...ability('curar') },
  andanada: { cls: 'explorador', every: 10, ...ability('andanada') },
};

/** Los de casa (héroes y trabajadores) y los de fuera (jefes, esbirros, bandidos, el ladrón). */
export type Side = 'h' | 'e';

/** Uno en cualquier pelea: su vida, cómo pega y lo que lleva de habilidad y críticos. */
export interface FightUnit {
  id: string;
  side: Side;
  hp: number;
  max: number;
  atk: number;
  def: number;
  /** Segundos entre golpes, y lo que falta para el siguiente. */
  every: number;
  cool: number;
  /** A quién pega (id). */
  target?: string;
  /** Habilidad (los héroes): lo que falta para tenerla y desde cuándo está lista. */
  ability?: AbilityId;
  charge?: number;
  readyFor?: number;
  /** Provocando: le pegan a él (s que quedan). */
  taunt?: number;
  /** Ocasión de crítico abierta para su próximo golpe, y si el jugador la ha cogido. */
  critOpen?: boolean;
  critTaken?: boolean;
  /** Golpe fuerte (el jefe): lo que falta. */
  special?: number;
  /** De lejos (no se pone delante). */
  ranged?: boolean;
  /** Trabajador: se defiende, pero sin críticos. */
  worker?: boolean;
  /** Se ha ido (el bandido que se pierde por el camino): ya no pelea. */
  gone?: boolean;
  /**
   * Sobredaño (CB5): cuánto por debajo de 0 le dejó el golpe que le tumbó (puntos de vida). De él
   * sale la probabilidad de morir de quien cae (`deathOdds`, `core/balance.ts`).
   */
  over?: number;
  // Desde la v2, de la ficha de combate (`core/ficha.ts`); sin ellas, como en la v1.
  /** Probabilidad de esquivar un golpe (aparte de `MISS`). */
  dodge?: number;
  /** Probabilidad de que tras su golpe quede la ocasión de crítico (sin ella, `CRIT_OPEN`). */
  crit?: number;
  /** Parte del daño que se quita (Bloqueo, el efecto `guard`). */
  shield?: number;
  /** Parte del daño del golpe fuerte que se quita (Amparo, `ward`). */
  brace?: number;
  /** Lo que multiplica sus habilidades y sus curas (Mente). */
  mind?: number;
  /**
   * Veces que se libra de caer (afortunado y Suerte, U3/U4): el golpe que le tumbaría le deja en
   * pie con 1 de vida.
   */
  luck?: number;
  /** Fallos de más en sus golpes (el gafe de su grupo, U3). */
  miss?: number;
  // Desde la v2, los enemigos con ficha (T3.1, `data/enemigos.ts`): sus movimientos y fases.
  /** Su ficha (`FOES`): de ella salen sus movimientos, a quién prefiere y sus fases. */
  foe?: string;
  /** Sus movimientos en marcha (los de su fase): lo que falta para soltar cada uno. */
  slots?: MoveSlot[];
  /** Lo que va a hacer, mientras avisa: lo que pinta la interfaz (T3.3) y paran las respuestas (T3.2). */
  intent?: Intent;
  /** En qué fase va (los jefes; 0, la primera). */
  phase?: number;
  /** Envenenado: lo que le queda por quitar, en cuántos segundos y quién se lo echó. */
  poison?: { dmg: number; left: number; from: string; acc: number };
  /** Agarrado: segundos que le quedan sin poder pegar ni lanzar nada. */
  held?: number;
  /** Barrera: lo que aún se come del daño y cuánto le dura. */
  barrier?: number;
  barrierLeft?: number;
  /** Enfurecido (ya no se le pasa). */
  fury?: boolean;
}

/** Un movimiento de la ficha en marcha: cuál, lo que falta para soltarlo y cuántas veces lo hizo. */
/** Un movimiento con sus cifras en la ficha. */
type Move = ReturnType<typeof moveOf>;

export interface MoveSlot {
  use: MoveUse;
  left: number;
  used: number;
}

/** Un héroe, un jefe o un esbirro, con nombre (las peleas de jefe se guardan así). */
export interface Unit extends FightUnit {
  name: string;
  /** Clase del héroe, o el jefe y sus esbirros. */
  kind: ClassId | 'jefe' | 'esbirro';
}

export const alive = (u: FightUnit) => u.hp > 0 && !u.gone;

/** El sobredaño en partes de la vida entera (CB5), redondeado a milésimas (para guardarlo). */
export const overOf = (over: number, max: number) =>
  Math.round((1000 * Math.max(0, over)) / Math.max(1, max)) / 1000;

/** Lo que lleva cargada la habilidad (0–1; 1, lista), para las barras de las interfaces. */
export const skillCharge = (u: FightUnit) =>
  u.ability ? 1 - (u.charge ?? 0) / ABILITIES[u.ability].every : 0;

/** Tiene abierta la ocasión de crítico y aún no la ha cogido: ¡ahora! */
export const critReady = (u: FightUnit) => alive(u) && !!u.critOpen && !u.critTaken;

/** Órdenes del jugador, con el paso en que se dieron (para repetir la pelea igual). */
export type FightOrder = { step: number; who: string } & (
  | { kind: 'target'; to: string }
  | { kind: 'skill' }
  /** ¡Cubríos! (cualquier héroe): el golpe fuerte del jefe que viene hace mucho menos. */
  | { kind: 'cover' }
  /** Coger la ocasión de crítico de un héroe (tocarlo a tiempo). */
  | { kind: 'crit' }
  /** Ir a una sala y quedarse allí (solo donde hay salas: el asalto). */
  | { kind: 'move'; to: string }
);

/** Una orden tal como la da el jugador (el paso lo pone la pelea). */
export type OrderInput<O extends FightOrder> = O extends FightOrder ? Omit<O, 'step'> : never;

/** Lo que pasa en una pelea, igual en todas; cada una lo apunta a su manera para su escena. */
export type FightEvent =
  /**
   * Un golpe: lo que quita (`amount`) y lo que había de vida para quitar (`dealt`). `saved`: le
   * iba a tumbar y su suerte le dejó en pie (desde la v2).
   */
  | {
      kind: 'hit';
      from: string;
      to: string;
      amount: number;
      dealt: number;
      crit: boolean;
      saved?: boolean;
    }
  /** Desde la v2, un golpe que no entra: falla (`dodge` false) o lo esquiva quien lo recibe. */
  | { kind: 'miss'; from: string; to: string; dodge: boolean }
  /** Cae; `over`: el sobredaño del golpe que le tumbó (puntos por debajo de 0; CB5). */
  | { kind: 'down'; from: string; to: string; over?: number }
  | { kind: 'skill'; from: string; skill: AbilityId }
  /** Una cura: lo que cura (`amount`) y lo que le faltaba para estar entero (`dealt`). */
  | { kind: 'heal'; from: string; to: string; amount: number; dealt: number }
  /** Se abre la ocasión de crítico de un héroe (hasta su siguiente golpe). */
  | { kind: 'chance'; from: string }
  /**
   * El jefe avisa de su golpe fuerte (`WARN` s antes), se cubren y lo descarga. Desde T3.1 es el
   * movimiento `barrido` (con `intent` y `unleash` también): se siguen apuntando para la interfaz de hoy.
   */
  | { kind: 'warn'; from: string }
  | { kind: 'cover'; from: string }
  | { kind: 'special'; from: string; covered: boolean }
  /**
   * Desde T3.1 (v2): un enemigo empieza a avisar de un movimiento (`to`: a quién; vacío, a todos o
   * a sí mismo; `warn`: segundos de aviso; `name`: su nombre propio) y lo suelta (`unleash`).
   */
  | { kind: 'intent'; from: string; move: MoveId; to: string[]; warn: number; name?: string }
  | { kind: 'unleash'; from: string; move: MoveId; to: string[]; name?: string }
  /** Un jefe pasa de fase (`phase`: la nueva, desde 1). */
  | { kind: 'phase'; from: string; phase: number }
  /** Levanta a uno de los suyos que había caído (invocar). */
  | { kind: 'summon'; from: string; to: string }
  /** Se escabulle con lo que lleva (huir con botín). */
  | { kind: 'flee'; from: string }
  /** Le cortan lo que avisaba (`by`: con qué; las respuestas de T3.2). */
  | { kind: 'cut'; from: string; move: MoveId; by: Counter };

/**
 * Una pelea en marcha: se avanza paso a paso (`tick`, que pone cada pelea) y se le pueden dar
 * órdenes. Aquí está lo que es igual en todas: las órdenes, el golpe, la habilidad, el crítico
 * y el golpe fuerte; cada pelea dice quién tiene delante a quién y cómo lo apunta.
 */
export abstract class Fight<U extends FightUnit, O extends FightOrder, R> {
  step = 0;
  /** Órdenes dadas (para volver a jugarla igual). */
  readonly orders: O[] = [];
  result: R | null = null;
  protected readonly rng: Rng;
  private pending: O[];
  /** Héroes a los que el jugador ya maneja la habilidad. */
  private manual = new Set<string>();
  /** Se han cubierto para el golpe fuerte que viene, y si la IA se cubrirá (decidido al avisar). */
  private covered = false;
  private aiCover = false;

  /**
   * `orders`: las de una pelea ya jugada (se aplican en su paso). `auto`: las habilidades se
   * usan en cuanto están listas (sin jugador); si no, las que maneja el jugador se lanzan solas
   * al cabo de `AUTO_SKILL`.
   */
  /**
   * Con qué reglas pelea (la versión del motor): desde la 2, defensa que multiplica, fallos,
   * esquivas y las ventajas de la ficha. Solo el ladrón (`clockDuel`) juega aún las de la 1 con
   * Beta apagada; el resto de peleas de la v1 van a su copia congelada (`motor/v1/`).
   */
  protected rules = 2;

  constructor(
    readonly units: U[],
    rng: Rng,
    orders: readonly O[],
    private auto: boolean,
    private dt = STEP,
  ) {
    this.rng = rng;
    this.pending = [...orders].sort((a, b) => a.step - b.step);
    for (const u of this.units) if (foeDef(u.foe)) this.arm(u, u.phase ?? 0);
  }

  abstract tick(): void;

  unit(id: string): U | undefined {
    return this.units.find((u) => u.id === id);
  }

  /** Orden del jugador para el paso de ahora (se guarda para repetirla). */
  order(o: OrderInput<O>): boolean {
    if (this.result) return false;
    const full = { ...o, step: this.step } as O;
    if (!this.apply(full)) return false;
    this.orders.push(full);
    return true;
  }

  /** Juega hasta el final (sin jugador, o repitiendo órdenes). */
  run(): R {
    while (!this.result) this.tick();
    return this.result!;
  }

  // ---------- Lo que pone cada pelea ----------

  /** Los enemigos que tiene delante (en pie). */
  protected abstract foesOf(u: U): U[];
  /** Los suyos que tiene al lado (en pie): a quién puede curar. */
  protected abstract alliesOf(u: U): U[];
  /** A quién pega un héroe que no tiene blanco (los de fuera, a uno cualquiera). */
  protected abstract heroPick(u: U, foes: U[]): U;
  /** Apunta lo que pasa en su registro. */
  protected abstract emit(e: FightEvent): void;

  /** Cuánto multiplica su golpe por donde pelea (la empalizada en el patio). */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  protected boost(_u: U): number {
    return 1;
  }

  /** Si su golpe entra crítico: los héroes, con la ocasión; los demás, a veces. */
  protected crit(u: U): boolean {
    return u.side === 'h' ? this.heroCrit(u) : this.rng.chance(CRIT);
  }

  /** Si tras su golpe se le puede abrir la ocasión de crítico. */
  protected chances(u: U): boolean {
    return u.side === 'h' && !u.worker;
  }

  /** Cae: se apunta, con su sobredaño (y cada pelea hace lo suyo). */
  protected downed(from: U, to: U): void {
    this.emit({ kind: 'down', from: from.id, to: to.id, over: to.over ?? 0 });
  }

  /** Orden de ir a una sala: solo donde hay salas. */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  protected moveTo(_u: U, _to: string): boolean {
    return false;
  }

  // ---------- Lo común ----------

  /** Las órdenes de una pelea ya jugada, en su paso (y cuentan como dadas, igual que en directo). */
  protected playOrders(): void {
    while (this.pending.length && this.pending[0]!.step <= this.step) {
      const o = this.pending.shift()!;
      if (this.apply(o)) this.orders.push(o);
    }
  }

  protected apply(o: O): boolean {
    const u = this.unit(o.who);
    if (!u || u.side !== 'h' || !alive(u)) return false;
    switch (o.kind) {
      case 'move':
        return this.moveTo(u, o.to);
      case 'target': {
        const to = this.unit(o.to);
        if (!to || to.side !== 'e' || !alive(to)) return false;
        u.target = to.id;
        return true;
      }
      case 'crit':
        if (!u.critOpen || u.critTaken) return false;
        u.critTaken = true;
        return true;
      case 'cover': {
        // Solo sirve con el aviso dado: antes de tiempo no se aguanta la guardia.
        if (!this.coverable() || this.covered) return false;
        this.covered = true;
        this.emit({ kind: 'cover', from: u.id });
        return true;
      }
      case 'skill':
        if (!u.ability || (u.charge ?? 0) > 0 || !this.foesOf(u).length) return false;
        this.manual.add(u.id);
        this.useSkill(u);
        return true;
    }
  }

  /** Lo que hace uno en pie en un paso: habilidad, golpe fuerte y su golpe, cada cosa a su ritmo. */
  protected act(u: U): void {
    const dt = this.dt;
    if (u.taunt) u.taunt = Math.max(0, u.taunt - dt);
    if (u.poison) this.venom(u);
    if (!alive(u)) return;
    if (u.barrierLeft !== undefined && (u.barrierLeft -= dt) <= 0) {
      u.barrier = 0;
      u.barrierLeft = undefined;
    }
    // Agarrado: ni pega ni lanza nada mientras le dura.
    if (u.held && (u.held = Math.max(0, u.held - dt)) > 0) return;
    if (u.ability !== undefined) {
      // La Mente (desde la v2) también la recarga antes.
      if ((u.charge ?? 0) > 0) u.charge = Math.max(0, u.charge! - dt * (u.mind ?? 1));
      else {
        u.readyFor = (u.readyFor ?? 0) + dt;
        if (this.wantsSkill(u)) this.useSkill(u);
      }
    }
    if (u.special !== undefined) this.special(u);
    if (u.slots) this.moves(u);
    if (!alive(u)) return;
    u.cool -= dt;
    if (u.cool > 0) return;
    u.cool += u.every;
    const to = this.targetOf(u);
    if (!to) return;
    if (this.rules >= 2) {
      // Falla (todos, a veces; más con un gafe en el grupo) o lo esquiva quien lo recibe (su
      // Destreza).
      const r = this.rng.next();
      const miss = MISS + (u.miss ?? 0);
      if (r < miss + (to.dodge ?? 0)) {
        this.emit({ kind: 'miss', from: u.id, to: to.id, dodge: r >= miss });
        return;
      }
    }
    const crit = this.crit(u);
    const raw = u.atk * this.boost(u) * (0.85 + this.rng.next() * 0.3) * (crit ? CRIT_MULT : 1);
    this.hit(u, to, raw, crit);
    // Tras su golpe, a veces queda la ocasión de un crítico en el siguiente.
    if (this.chances(u) && alive(u) && this.rng.chance(u.crit ?? CRIT_OPEN)) {
      u.critOpen = true;
      this.emit({ kind: 'chance', from: u.id });
    }
  }

  /** El golpe fuerte del jefe a todos: avisa antes y, si se cubren a tiempo, hace menos. */
  private special(u: U): void {
    const before = u.special!;
    u.special = before - this.dt;
    if (before > WARN && u.special <= WARN) {
      this.emit({ kind: 'warn', from: u.id });
      this.covered = false;
      this.aiCover = this.rng.chance(AI_COVER);
    }
    if (u.special > 0) return;
    u.special = 9;
    // IA justa (principio 3): cada aviso es suyo. Si el jugador se cubre, cubiertos; si no, la IA
    // se cubre a veces, como sin jugador (haberse cubierto antes no le quita la suya).
    const covered = this.covered || this.aiCover;
    this.emit({ kind: 'special', from: u.id, covered });
    const raw = u.atk * 1.1 * (covered ? COVERED : 1);
    // El amuleto quita parte del golpe fuerte (`brace`, desde la v2).
    for (const h of this.foesOf(u)) this.hit(u, h, raw * (1 - (h.brace ?? 0)), false);
    this.covered = false;
  }

  // ---------- Los movimientos de las fichas (T3.1, v2) ----------

  /** Pone en marcha los movimientos de su ficha para esa fase (0, los de serie). */
  private arm(u: U, phase: number): void {
    const def = foeDef(u.foe)!;
    const uses = phase ? (def.fases?.[phase - 1]?.moves ?? []) : def.moves;
    u.phase = phase;
    u.intent = undefined;
    u.slots = uses.map((use) => {
      const m = moveOf(use);
      return { use, left: m.first ?? m.every, used: 0 };
    });
  }

  /** ¿Hay un golpe a todos avisando que «¡Cubríos!» pare? */
  private coverable(): boolean {
    return this.units.some(
      (f) =>
        f.side === 'e' &&
        alive(f) &&
        // (Los montajes de antes de las fichas: el golpe fuerte de siempre.)
        (f.special !== undefined
          ? f.special <= WARN
          : !!f.intent && MOVES[f.intent.move].para.includes('cubrirse')),
    );
  }

  /**
   * Gancho para las respuestas de los héroes (T3.2): corta lo que avisa `u` si `by` lo corta
   * (`MoveDef.corta`: la Puñalada o el Tiro certero cortan conjuros y curas). Lo que cortan no se
   * suelta y vuelve a su recarga. Devuelve si lo cortó.
   */
  interrupt(u: U, by: Counter): boolean {
    const i = u.intent;
    if (!i || !MOVES[i.move].corta.includes(by)) return false;
    const s = u.slots![i.slot!]!;
    s.left = moveOf(s.use).every;
    u.intent = undefined;
    this.emit({ kind: 'cut', from: u.id, move: i.move, by });
    return true;
  }

  /**
   * Sus movimientos, cada uno a su recarga: al entrar en su aviso enseña la intención (y a quién va)
   * y al acabarse lo suelta. Uno a la vez: mientras avisa de uno, los demás esperan. Si no puede
   * (nadie a quien curar, nadie caído que levantar…), espera en el borde del aviso.
   */
  private moves(u: U): void {
    const slots = u.slots!;
    for (let k = 0; k < slots.length; k++) {
      const s = slots[k]!;
      const mine = u.intent?.slot === k;
      if (u.intent && !mine) continue;
      const m = moveOf(s.use);
      if (!mine) {
        if (m.id === 'furia') {
          if (!s.used && u.hp <= u.max * m.power) {
            s.left = m.warn;
            this.begin(u, k, m);
          }
          continue;
        }
        const before = s.left;
        s.left = before - this.dt;
        if (before > m.warn && s.left <= m.warn) {
          if (!this.ready(u, s, m)) s.left = before;
          else this.begin(u, k, m);
        }
        continue;
      }
      s.left -= this.dt;
      u.intent!.left = Math.max(0, s.left);
      if (s.left > 0) continue;
      s.left = m.every;
      s.used++;
      this.release(u, u.intent!, m);
      if (!alive(u)) return;
    }
  }

  /** Si puede empezar ese movimiento ahora. */
  private ready(u: U, s: MoveSlot, m: Move): boolean {
    switch (m.id) {
      case 'barrido':
        return true;
      case 'cura':
        return this.alliesOf(u).some((a) => a.hp < a.max * HEAL_BELOW);
      case 'invocar':
        return (m.max === undefined || s.used < m.max) && !!this.fallen(u);
      case 'barrera':
        return !u.barrier && this.foesOf(u).length > 0;
      case 'huir':
        return this.loot(u) > 0;
      default:
        return this.foesOf(u).length > 0;
    }
  }

  /** Empieza a avisar: decide a quién va y lo enseña. */
  private begin(u: U, k: number, m: Move): void {
    const to = this.aimOf(u, m.aim);
    u.intent = {
      move: m.id,
      ...(m.name ? { name: m.name } : {}),
      to: to.map((x) => x.id),
      left: u.slots![k]!.left,
      warn: m.warn,
      slot: k,
    };
    this.emit({
      kind: 'intent',
      from: u.id,
      move: m.id,
      to: u.intent.to,
      warn: m.warn,
      ...(m.name ? { name: m.name } : {}),
    });
    if (m.para.includes('cubrirse')) {
      // El de siempre: se avisa y la IA decide ya si se cubrirá.
      this.emit({ kind: 'warn', from: u.id });
      this.covered = false;
      this.aiCover = this.rng.chance(AI_COVER);
    }
  }

  /** A quién apunta un movimiento (los de enfrente o los suyos); vacío, a todos o a sí mismo. */
  private aimOf(u: U, aim: Move['aim']): U[] {
    const low = (xs: U[]) =>
      xs.reduce<U | undefined>((a, b) => (!a || b.hp / b.max < a.hp / a.max ? b : a), undefined);
    switch (aim) {
      case 'todos':
        return [];
      case 'yo':
        return [u];
      case 'aliado': {
        const a = low(this.alliesOf(u));
        return a ? [a] : [];
      }
      case 'blanco': {
        const to = this.targetOf(u);
        return to ? [to] : [];
      }
      case 'debil': {
        const to = low(this.foesOf(u));
        return to ? [to] : [];
      }
      case 'lejos': {
        const foes = this.foesOf(u);
        const far = foes.filter((f) => f.ranged);
        const to = low(far.length ? far : foes);
        return to ? [to] : [];
      }
    }
  }

  /** Lo suelta: lo que hace cada movimiento. */
  private release(u: U, i: Intent, m: Move): void {
    u.intent = undefined;
    // El blanco que avisó, si sigue delante; si no, otro como él.
    const foes = this.foesOf(u);
    let to = i.to.map((id) => this.unit(id)).filter((x): x is U => !!x && alive(x));
    if (m.aim !== 'todos' && m.aim !== 'yo' && m.aim !== 'aliado')
      to = to.filter((x) => foes.includes(x));
    if (!to.length && m.aim !== 'todos') to = this.aimOf(u, m.aim);
    this.emit({
      kind: 'unleash',
      from: u.id,
      move: m.id,
      to: to.map((x) => x.id),
      ...(m.name ? { name: m.name } : {}),
    });
    const atk = u.atk * m.power;
    switch (m.id) {
      case 'barrido': {
        // IA justa (principio 3): cada aviso es suyo. Si el jugador se cubre, cubiertos; si no, la
        // IA se cubre a veces, como sin jugador (haberse cubierto antes no le quita la suya).
        const covered = this.covered || this.aiCover;
        this.emit({ kind: 'special', from: u.id, covered });
        const raw = atk * (covered ? COVERED : 1);
        // El Amparo quita parte del golpe a todos (`brace`).
        for (const h of foes) this.hit(u, h, raw * (1 - (h.brace ?? 0)), false);
        this.covered = false;
        break;
      }
      case 'tiro':
      case 'carga':
        for (const h of to) this.hit(u, h, atk, false);
        break;
      case 'conjuro':
        for (const h of to) this.hit(u, h, atk * (1 - (h.brace ?? 0)), false);
        break;
      case 'agarre':
        for (const h of to) {
          this.hit(u, h, atk, false);
          if (alive(h)) h.held = m.lasts ?? 0;
        }
        break;
      case 'veneno':
        for (const h of to)
          h.poison = { dmg: atk * (1 - (h.brace ?? 0)), left: m.lasts ?? 1, from: u.id, acc: 0 };
        break;
      case 'cura':
        for (const a of to) {
          const amount = Math.round(a.max * m.power);
          const dealt = Math.min(a.max - a.hp, amount);
          a.hp = Math.min(a.max, a.hp + amount);
          this.emit({ kind: 'heal', from: u.id, to: a.id, amount, dealt });
        }
        break;
      case 'invocar': {
        const f = this.fallen(u);
        if (!f) break;
        f.hp = Math.max(1, Math.round(f.max * m.power));
        f.over = undefined;
        f.target = undefined;
        this.emit({ kind: 'summon', from: u.id, to: f.id });
        break;
      }
      case 'barrera':
        u.barrier = Math.round(u.max * m.power);
        u.barrierLeft = m.lasts ?? 0;
        break;
      case 'huir':
        this.flee(u);
        break;
      case 'furia':
        u.fury = true;
        u.atk *= FURY_ATK;
        u.every *= FURY_EVERY;
        break;
      case 'golpe':
        break;
    }
  }

  /** El veneno quita lo suyo poco a poco (sin defensa), a puntos enteros. */
  private venom(u: U): void {
    const p = u.poison!;
    const dt = Math.min(this.dt, p.left);
    p.acc += (p.dmg * dt) / Math.max(dt, p.left);
    p.dmg -= (p.dmg * dt) / Math.max(dt, p.left);
    p.left -= dt;
    const n = Math.floor(p.acc + 1e-9);
    if (n >= 1 || p.left <= 1e-9) {
      const amount = Math.max(n, p.left <= 1e-9 ? Math.round(p.acc) : 0);
      p.acc -= amount;
      if (amount > 0) this.wound(this.unit(p.from) ?? u, u, amount, false);
    }
    if (p.left <= 1e-9) u.poison = undefined;
  }

  /** Uno de los suyos que ha caído (y no se ha ido), para levantarlo. */
  private fallen(u: U): U | undefined {
    return this.units.find((f) => f.side === u.side && f !== u && f.hp <= 0 && !f.gone && f.foe);
  }

  /** Lo que lleva encima (el botín de un bandido): sin él no huye. */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  protected loot(_u: U): number {
    return 0;
  }

  /** Se escabulle (huir con botín): deja la pelea. Cada pelea hace lo suyo (el asalto, el oro). */
  protected flee(u: U): void {
    u.gone = true;
    u.intent = undefined;
    this.emit({ kind: 'flee', from: u.id });
  }

  /**
   * Se va sin soltar lo que avisaba (el cabecilla que sale de la sala): lo deja para la próxima
   * pelea, a un segundo de avisar otra vez.
   */
  protected postpone(u: U): void {
    if (u.special !== undefined && u.special <= WARN) u.special = WARN + 1;
    const i = u.intent;
    if (!i) return;
    const s = u.slots![i.slot!]!;
    s.left = moveOf(s.use).warn + 1;
    u.intent = undefined;
  }

  /** Si entra en otra fase con la vida que le queda (los jefes). */
  private phaseUp(u: U, def: FoeDef): void {
    const fases = def.fases ?? [];
    let k = u.phase ?? 0;
    while (k < fases.length && u.hp > 0 && u.hp <= u.max * fases[k]!.at) k++;
    if (k === (u.phase ?? 0)) return;
    this.arm(u, k);
    this.emit({ kind: 'phase', from: u.id, phase: k });
  }

  /**
   * Si el golpe de un héroe entra crítico: la ocasión cogida por el jugador o, si no la toca, la IA
   * a veces. IA justa (principio 3): cada ocasión es suya, así que tocar una no apaga las demás
   * (ni las de ese héroe ni las de los otros). La IA tira siempre, la toque o no el jugador: así
   * tocarla solo cambia esa ocasión y el resto de la pelea sigue igual.
   */
  protected heroCrit(u: U): boolean {
    if (!u.critOpen) return false;
    const taken = !!u.critTaken;
    u.critOpen = false;
    u.critTaken = false;
    const ai = this.rng.chance(AI_CRIT);
    return taken || ai;
  }

  private wantsSkill(u: U): boolean {
    // Si el jugador ya la maneja, espera su orden (y si se le olvida, sale sola al rato).
    if (!this.auto && this.manual.has(u.id)) return (u.readyFor ?? 0) >= AUTO_SKILL;
    // Sin jugador: curar solo si hace falta; lo demás, en cuanto se puede.
    if (u.ability === 'curar') return this.alliesOf(u).some((h) => h.hp < h.max * 0.6);
    return true;
  }

  private useSkill(u: U): void {
    const id = u.ability!;
    u.charge = ABILITIES[id].every;
    u.readyFor = 0;
    this.emit({ kind: 'skill', from: u.id, skill: id });
    const to = this.targetOf(u);
    // La Mente (desde la v2) da más peso a habilidades y curas.
    const mind = u.mind ?? 1;
    if (id === 'provocar') u.taunt = 6;
    else if (id === 'punalada' && to) this.hit(u, to, u.atk * 3 * mind, false);
    else if (id === 'andanada' && to) {
      this.hit(u, to, u.atk * 1.1 * mind, false);
      if (alive(to)) this.hit(u, to, u.atk * 1.1 * mind, false);
    } else if (id === 'bola')
      for (const f of this.foesOf(u)) this.hit(u, f, u.atk * 1.4 * mind, false);
    else if (id === 'curar') {
      const low = this.alliesOf(u).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
      if (low) {
        const amount = Math.round(low.max * HEAL * mind);
        const dealt = Math.min(low.max - low.hp, amount);
        low.hp = Math.min(low.max, low.hp + amount);
        this.emit({ kind: 'heal', from: u.id, to: low.id, amount, dealt });
      }
    }
  }

  protected hit(from: U, to: U, raw: number, crit: boolean): void {
    const def = to.def + (to.taunt ? 3 : 0);
    // v2: la defensa quita una parte (y la guardia, otra); v1 (el ladrón sin Beta): resta fija.
    const amount =
      this.rules >= 2
        ? Math.max(1, Math.round(((raw * DEF_SCALE) / (DEF_SCALE + def)) * (1 - (to.shield ?? 0))))
        : Math.max(1, Math.round(raw - def * 0.5));
    this.wound(from, to, amount, crit);
  }

  /** Le quita `amount` (ya con su defensa): la barrera se come lo que pueda y la suerte le salva. */
  protected wound(from: U, to: U, amount: number, crit: boolean): void {
    if (to.barrier) {
      const eat = Math.min(to.barrier, amount);
      to.barrier -= eat;
      amount -= eat;
      if (!amount) {
        this.emit({ kind: 'hit', from: from.id, to: to.id, amount: 0, dealt: 0, crit });
        return;
      }
    }
    // La suerte (v2): el golpe que le tumbaría le deja en pie, con 1 de vida.
    const saved = this.rules >= 2 && !!to.luck && amount >= to.hp;
    if (saved) {
      to.luck = to.luck! - 1;
      amount = Math.max(0, to.hp - 1);
    }
    const dealt = Math.min(to.hp, amount);
    to.hp = Math.max(0, to.hp - amount);
    this.emit({
      kind: 'hit',
      from: from.id,
      to: to.id,
      amount,
      dealt,
      crit,
      ...(saved ? { saved } : {}),
    });
    if (to.hp <= 0) {
      // Lo que le sobró al golpe por debajo de 0: el sobredaño (CB5).
      to.over = amount - dealt;
      to.intent = undefined;
      to.poison = undefined;
      this.downed(from, to);
    } else {
      const fd = foeDef(to.foe);
      if (fd?.fases) this.phaseUp(to, fd);
    }
  }

  /** A quién pega: el que provoca; si no, su blanco si sigue delante; si no, otro. */
  protected targetOf(u: U): U | undefined {
    const foes = this.foesOf(u);
    if (!foes.length) return undefined;
    if (u.side === 'e') {
      const taunter = foes.find((f) => f.taunt);
      if (taunter) return taunter;
    }
    const t = foes.find((f) => f.id === u.target);
    if (t) return t;
    const pick = this.pick(u, foes);
    u.target = pick.id;
    return pick;
  }

  /** Blanco nuevo: los de fuera, a uno cualquiera (más a los de delante). */
  protected pick(u: U, foes: U[]): U {
    if (u.side === 'h') return this.heroPick(u, foes);
    // Los de ficha, a quien prefieren (v2, T3.1); el de siempre, más a los de delante.
    switch (foeDef(u.foe)?.prefer) {
      case 'debil':
        return foes.reduce((a, b) => (b.hp / b.max < a.hp / a.max ? b : a));
      case 'lejos':
        return this.rng.weighted(foes.map((f) => [f, f.ranged ? 2 : 1] as const));
      case 'azar':
        return this.rng.pick(foes);
      default:
        return this.rng.weighted(foes.map((f) => [f, f.ranged ? 1 : 2] as const));
    }
  }
}

/**
 * Uno contra uno con reloj (el ladrón): si `a` tumba a `b` antes de `limit` segundos, gana; si
 * no, `b` se escapa. Sin habilidades ni ocasiones de crítico; solo `a` mete críticos, a veces.
 * `engine`: las reglas (la 1 con Beta apagada; desde la 2, defensa que multiplica, fallos y la
 * ficha: el crítico de `a` sale de su ficha, como el de la IA en las otras peleas).
 */
export function clockDuel(
  a: FightUnit,
  b: FightUnit,
  seed: string,
  limit: number,
  engine = 1,
): {
  won: boolean;
  t: number;
  hits: { t: number; by: 'a' | 'b'; amount: number; crit?: boolean }[];
} {
  const d = new ClockDuel(a, b, seed, limit, engine);
  d.run();
  return { won: d.result!.won, t: d.t, hits: d.hits };
}

class ClockDuel extends Fight<FightUnit, never, { won: boolean }> {
  readonly hits: { t: number; by: 'a' | 'b'; amount: number; crit?: boolean }[] = [];

  constructor(
    a: FightUnit,
    b: FightUnit,
    seed: string,
    private limit: number,
    engine: number,
  ) {
    super(
      [
        { ...a, side: 'h', ability: undefined, target: b.id },
        { ...b, side: 'e', ability: undefined, target: a.id },
      ],
      new Rng(seed),
      [],
      true,
    );
    this.rules = engine;
  }

  /** Segundos, contados en décimas para no arrastrar decimales. */
  get t(): number {
    return this.step / 10;
  }

  tick(): void {
    const [a, b] = this.units as [FightUnit, FightUnit];
    if (this.t >= this.limit || !alive(a) || !alive(b)) {
      this.result = { won: !alive(b) };
      return;
    }
    for (const u of this.units) if (alive(u)) this.act(u);
    this.step++;
  }

  protected foesOf(u: FightUnit): FightUnit[] {
    return this.units.filter((f) => f.side !== u.side && alive(f));
  }

  protected alliesOf(): FightUnit[] {
    return [];
  }

  protected heroPick(_u: FightUnit, foes: FightUnit[]): FightUnit {
    return foes[0]!;
  }

  protected crit(u: FightUnit): boolean {
    if (u.side !== 'h') return false;
    return this.rng.chance(this.rules >= 2 ? (u.crit ?? CRIT_OPEN) * AI_CRIT : CRIT);
  }

  protected chances(): boolean {
    return false;
  }

  protected emit(e: FightEvent): void {
    if (e.kind !== 'hit') return;
    const by = e.from === this.units[0]!.id ? 'a' : 'b';
    this.hits.push({ t: this.t, by, amount: e.dealt, ...(e.crit ? { crit: true } : {}) });
  }
}
