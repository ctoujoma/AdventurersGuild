/**
 * Quien lleva a un grupo sin su jugador: cada héroe sigue sus tácticas (las de su ficha, `core/clases.ts`), con
 * los reflejos que tenga, como en las peleas que se resuelven solas. En el duelo el «Auto» del motor no vale para un
 * solo bando; esto da órdenes como un jugador, sin tocar la pelea (`Maquina`, el muñeco, tiene reglas fijas).
 */
import {
  ATAQUES,
  COLOR_ESPECIAL,
  CONDICIONES,
  MAX_REGLAS,
  RESPUESTAS,
  limpiaTacticas,
  reglasDeSerie,
  type AtaqueId,
  type Condicion,
  type Tactica,
} from '../core/clases';
import type { Bando, Duelo, Elegido, OrdenDuelo } from '../core/duelo';
import { IA_HEROES, alive, momento, type Unit } from '../core/fight';
import type { Hero } from '../core/model';
import { MOVES, type MoveId } from '../core/movimientos';
import { Rng } from '../core/rng';

/** Los que cuidan, con su segundo especial: si alguno de los suyos baja de esto (como el motor). */
const CUIDA_BAJO = 0.6;

/** Las tácticas de uno del grupo: las que tenga puestas en su ficha o las de serie de lo que lleva. */
export function tacticasDuelo(e: Elegido, h: Hero | undefined): Tactica[] {
  const suyas = h?.kit?.tacticas;
  return suyas ? limpiaTacticas(suyas) : reglasDeSerie(e.cls, e.ataque);
}

/** Las que manda el juego de otro, campo a campo; null si algo no vale. */
export function tacticasValidas(x: unknown): Tactica[] | null {
  if (!Array.isArray(x) || x.length > MAX_REGLAS) return null;
  const out: Tactica[] = [];
  for (const y of x as Partial<Tactica>[]) {
    const c = (y?.cuando ?? {}) as { si?: unknown; bajo?: unknown; n?: unknown; mov?: unknown };
    const de = CONDICIONES.find((k) => k.si === c.si);
    if (!de || !y.usa || !de.usa.includes(y.usa)) return null;
    let cuando: Condicion;
    if (de.si === 'aliado_bajo' || de.si === 'yo_bajo') {
      if (typeof c.bajo !== 'number' || !(c.bajo >= 0 && c.bajo <= 1)) return null;
      cuando = { si: de.si, bajo: c.bajo };
    } else if (de.si === 'enemigos') {
      if (typeof c.n !== 'number' || !Number.isFinite(c.n)) return null;
      cuando = { si: de.si, n: c.n };
    } else if (de.si === 'intencion') {
      if (c.mov !== undefined && !(typeof c.mov === 'string' && Object.hasOwn(MOVES, c.mov)))
        return null;
      cuando = { si: de.si, ...(c.mov ? { mov: c.mov as MoveId } : {}) };
    } else cuando = { si: de.si };
    out.push({ usa: y.usa, cuando });
  }
  return out;
}

export class Conductor {
  private readonly rng: Rng;
  /** Contra cada especial que carga un rival, quién lo parará y cuándo (lo que le quede de aviso). */
  private planes = new Map<string, { quien: string; left: number } | null>();

  constructor(
    readonly bando: Bando,
    semilla: string,
    /** Las de cada uno, por su sitio en el grupo. */
    private readonly tacticas: readonly (readonly Tactica[])[],
  ) {
    this.rng = new Rng(`conductor:${semilla}`);
  }

  piensa(d: Duelo): OrdenDuelo[] {
    // (Por su nombre y no por su sitio: el motor los cambia de orden.)
    const mios = d.bando(this.bando).filter(alive);
    const suyos = d.bando(this.bando === 'a' ? 'b' : 'a').filter(alive);
    const out: OrdenDuelo[] = [];
    for (const e of suyos) this.vePara(d, e, mios, out);
    for (const u of mios) {
      const ch = d.choices(u.id);
      const r = ch.respuesta;
      // Sin nada que parar, solo las verdes: quitan lo que ya tengan los suyos.
      if (
        r?.ready &&
        !r.para.length &&
        r.to.length &&
        RESPUESTAS[r.id].color === 'verde' &&
        this.reglas(u).some(
          (t) =>
            t.usa === 'respuesta' &&
            t.cuando.si !== 'intencion' &&
            this.cumple(d, u, t.cuando, mios, suyos),
        )
      )
        out.push({ kind: 'respond', who: u.id });
      if (ch.ataque?.ready) {
        const to = this.ataca(d, u, mios, suyos);
        if (to) {
          out.push({ kind: 'skill', who: u.id, ...(to === true ? {} : { to: to.id }) });
          continue;
        }
      }
      if (ch.ataque2?.ready && this.segundo(ch.ataque2.id as AtaqueId, mios))
        out.push({ kind: 'skill', who: u.id, r: 2 });
    }
    return out;
  }

  private reglas(u: Unit): readonly Tactica[] {
    return this.tacticas[Number(u.id.slice(1))] ?? [];
  }

  /** Si el especial que carga `e` es de los de `mov` (sin él, cualquiera). */
  private avisa(d: Duelo, e: Unit, mov?: MoveId): boolean {
    const av = d.avisoVisible(e);
    return !!av && (!mov || MOVES[mov].family === COLOR_ESPECIAL[av.id]);
  }

  /** Al empezar a avisar un rival se decide quién lo para (el primero que llegue) y, a su hora, lo para. */
  private vePara(d: Duelo, e: Unit, mios: readonly Unit[], out: OrdenDuelo[]): void {
    const av = d.avisoVisible(e);
    if (!av) return void this.planes.delete(e.id);
    const quiere = (u: Unit) =>
      this.reglas(u).some(
        (t) =>
          t.usa === 'respuesta' && t.cuando.si === 'intencion' && this.avisa(d, e, t.cuando.mov),
      );
    if (!this.planes.has(e.id)) {
      const dura = av.left / Math.max(0.05, 1 - av.k);
      let plan: { quien: string; left: number } | null = null;
      for (const u of mios) {
        if (!quiere(u)) continue;
        const p = u.reflejo ?? IA_HEROES.responde;
        if (!this.rng.chance(p)) continue;
        const left = Math.max(IA_HEROES.tarde, dura * (1 - momento(p, this.rng.next())));
        if (!plan || left > plan.left) plan = { quien: u.id, left };
      }
      this.planes.set(e.id, plan);
    }
    const plan = this.planes.get(e.id);
    // (Una orden tarda un poco en valer: se da antes de lo justo.)
    if (!plan || av.left > plan.left + 0.4) return;
    const puede = (u: Unit) => {
      const r = d.choices(u.id).respuesta;
      return !!r?.ready && r.para.includes(e.id) && quiere(u);
    };
    const u = mios.find((x) => x.id === plan.quien && puede(x)) ?? mios.find(puede);
    if (!u) return;
    out.push({ kind: 'respond', who: u.id, to: e.id });
    this.planes.set(e.id, null);
  }

  private cumple(
    d: Duelo,
    u: Unit,
    c: Condicion,
    mios: readonly Unit[],
    suyos: readonly Unit[],
  ): boolean | Unit {
    switch (c.si) {
      // («Contra un jefe»: aquí no los hay, y un duelo es para lo que lo guardaba.)
      case 'listo':
      case 'jefe':
        return true;
      case 'aliado_bajo':
        return mios.some((x) => x.hp < x.max * c.bajo);
      case 'yo_bajo':
        return u.hp < u.max * c.bajo;
      case 'enemigos':
        return suyos.length >= c.n;
      case 'delante':
        return (u.row ?? 0) === 0;
      case 'intencion':
        return suyos.find((e) => this.avisa(d, e, c.mov)) ?? false;
    }
  }

  /** La primera de sus reglas del ataque que se cumpla, y contra quién. */
  private ataca(d: Duelo, u: Unit, mios: readonly Unit[], suyos: readonly Unit[]): boolean | Unit {
    if (!suyos.length) return false;
    for (const t of this.reglas(u)) {
      const x = t.usa === 'ataque' && this.cumple(d, u, t.cuando, mios, suyos);
      if (x) return x;
    }
    return false;
  }

  /** El segundo no tiene reglas: los que cuidan, si hace falta; los demás, en cuanto esté. */
  private segundo(id: AtaqueId, mios: readonly Unit[]): boolean {
    const k = ATAQUES[id];
    return !(k.cura || k.barrera) || mios.some((x) => x.hp < x.max * CUIDA_BAJO);
  }
}
