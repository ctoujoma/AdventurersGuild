/**
 * Motor de pelea v1, congelado: no tocar.
 *
 * Copia de `Combat` (`core/combat.ts`) tal como era al congelarlo (CB10, T0.2): la pelea contra
 * un jefe, de expedición o de encargo, todos en el mismo sitio. Solo lo que hace falta para
 * repetir una pelea guardada: el montaje (`CombatSetup`) ya trae las cifras de cada uno, así que
 * no depende de los datos del juego (jefes, `FOE_TUNE`, `heroUnit`, equipo…).
 */
import {
  Fight,
  STEP,
  alive,
  type FightEvent,
  type FightOrder,
  type OrderInput,
  type Unit,
} from './fight';
import { Rng } from './rng';

/** Si nadie ha caído del todo en este tiempo, el grupo se retira (cuenta como perder). */
export const MAX_TIME = 90;

/** Las órdenes de la pelea contra un jefe (las comunes menos la de mover: no hay salas). */
export type Order = Exclude<FightOrder, { kind: 'move' }>;

/** Lo que pasa en la pelea de un jefe: el registro común (`FightEvent`) con el paso en que pasó. */
export type CombatEvent = FightEvent & { step: number };

export interface CombatSetup {
  seed: string;
  /** El jefe o la criatura (solo para la escena: aquí no cuenta). */
  boss: string;
  units: Unit[];
  /** Versión del motor con que se jugó (sin ella, la 1). */
  engine?: number;
}

export interface CombatResult {
  won: boolean;
  /** Héroes que acabaron en el suelo. */
  downed: string[];
  steps: number;
  /** La vida con la que acabó cada héroe (0–1): se guarda (`core/health.ts`). */
  hp?: Record<string, number>;
}

/**
 * La pelea en marcha: se avanza paso a paso y se le pueden dar órdenes. Todos en el mismo sitio:
 * cada uno tiene delante a todos los del otro bando.
 */
export class Combat extends Fight<Unit, Order, CombatResult> {
  readonly events: CombatEvent[] = [];

  /**
   * `orders`: las de una pelea ya jugada (se aplican en su paso). `auto`: las habilidades se
   * usan en cuanto están listas (sin jugador); si no, se lanzan solas al cabo de `AUTO_SKILL`.
   */
  constructor(setup: CombatSetup, orders: readonly Order[] = [], auto = true) {
    super(
      setup.units.map((u) => ({ ...u })),
      new Rng(setup.seed),
      orders,
      auto,
    );
    for (const u of this.units) u.target = this.defaultTarget(u);
  }

  get t(): number {
    return this.step * STEP;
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
    for (const u of this.units) if (alive(u)) this.act(u);
    this.step++;
    const hs = this.heroes();
    const fs = this.foes();
    const downed = hs.filter((h) => !alive(h)).map((h) => h.id);
    const hp = () => Object.fromEntries(hs.map((h) => [h.id, Math.max(0, h.hp) / h.max]));
    if (!fs.some(alive)) this.result = { won: true, downed, steps: this.step, hp: hp() };
    else if (!hs.some(alive) || this.t >= MAX_TIME)
      this.result = { won: false, downed, steps: this.step, hp: hp() };
  }

  protected foesOf(u: Unit): Unit[] {
    return this.units.filter((f) => f.side !== u.side && alive(f));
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

  protected override downed(from: Unit, to: Unit): void {
    super.downed(from, to);
    // Los que le pegaban buscan otro blanco.
    for (const u of this.units) if (u.target === to.id) u.target = this.defaultTarget(u);
  }

  private defaultTarget(u: Unit): string | undefined {
    const foes = this.foesOf(u);
    return foes.length ? this.pick(u, foes).id : undefined;
  }
}

/** Juega una pelea entera: sin órdenes (se las apañan) o repitiendo las del jugador. */
export function runCombat(setup: CombatSetup, orders?: readonly Order[]): CombatResult {
  return new Combat(setup, orders ?? [], !orders).run();
}
