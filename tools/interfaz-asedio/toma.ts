/**
 * Tanteo de «tomar una base» para la maqueta (`docs/encargos/asedio.md`): el asalto de siempre
 * (`core/assault.ts`) con los bandidos repartidos por sus salas y los nuestros entrando por el patio. No es el
 * motor del asedio ni se usa en el juego: solo sirve para ver cómo quedaría en la escena.
 */
import { Assault, YARD, type AssaultSetup, type RaidOrder } from '../../src/core/assault';
import { RAID_STEP } from '../../src/core/balance';
import type { Rng } from '../../src/core/rng';

/** Las tripas del asalto que aquí se llaman desde fuera. */
interface Tripas {
  log: unknown[];
  start: Record<string, string>;
  doorOpen: boolean;
  playOrders(): void;
  turnos(): void;
  seGiran(): void;
  brawl(): void;
  vuelven(): void;
  chase(t: number): void;
  finish(): void;
  note(e: object): void;
}

export class Toma extends Assault {
  constructor(
    setup: AssaultSetup,
    rng: Rng | string,
    puestos: readonly string[],
    orders: readonly RaidOrder[] = [],
  ) {
    super(
      {
        ...setup,
        arrive: 0.1,
        yard: 0,
        defenders: setup.defenders
          .filter((d) => !d.worker)
          .map((d) => ({ ...d, at: YARD, guard: true, vault: false, balcon: false, wake: 0 })),
      },
      rng,
      orders,
    );
    const yo = this as unknown as Tripas;
    yo.log.length = 0;
    yo.doorOpen = true;
    for (const d of this.defs()) {
      d.awake = true;
      d.hold = YARD;
      yo.start[d.id] = YARD;
    }
    yo.note({ kind: 'move', ids: this.defs().map((d) => d.id), to: YARD, dur: 0.1 });
    this.bands().forEach((b, i) => {
      b.node = puestos[i % puestos.length]!;
      b.to = null;
      yo.note({ kind: 'move', ids: [b.id], to: b.node, dur: 0.1 });
    });
  }

  override tick(): void {
    if (this.result) return;
    const yo = this as unknown as Tripas;
    yo.playOrders();
    for (const u of this.units)
      if (u.to && this.t >= u.until - 1e-6) {
        u.node = u.to;
        u.to = null;
        u.llego = Math.round(this.t * 10);
      }
    yo.turnos();
    yo.seGiran();
    yo.brawl();
    yo.vuelven();
    const vivo = (u: { hp: number; down: boolean; gone: boolean }) =>
      u.hp > 0 && !u.down && !u.gone;
    if (!this.bands().some(vivo) || !this.defs().some(vivo) || this.step * RAID_STEP > 400)
      return yo.finish();
    yo.chase(this.t);
    this.step++;
  }
}
