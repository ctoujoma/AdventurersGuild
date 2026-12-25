/**
 * Los dos ordenadores al mismo paso (*lockstep*): por la red solo viajan los botones, y cada uno
 * juega la pelea entera con ellos (`core/duelo.ts`). Lo que pulsa uno vale `RETARDO` pasos después,
 * en los dos a la vez; un paso no se juega hasta tener lo del otro para ese paso. Cada poco va una
 * huella de la pelea, para saber si dejan de ver lo mismo.
 *
 * No sabe nada de la red: le dan `envia` y le pasan lo que llega (`recibe`).
 */
import { ordenValida, turnoDe, type Bando, type Duelo, type OrdenDuelo } from './duelo';

/** Pasos (de 0,1 s) entre pulsar un botón y que valga: lo que tiene la red para llevarlo. */
export const RETARDO = 3;
/** Cada cuántos pasos va la huella. */
const HUELLA = 10;

/** Lo que manda cada uno para el paso `s`: sus órdenes y, a veces, la huella de uno anterior. */
export interface MsgPaso {
  k: 'paso';
  /** La ronda (lo que llegue tarde de la anterior no cuenta). */
  r: number;
  s: number;
  o: OrdenDuelo[];
  h?: [paso: number, huella: number];
}

export class Sincro {
  /** Lo pulsado que aún no se ha mandado. */
  private mias: OrdenDuelo[] = [];
  private readonly de: Record<Bando, Map<number, OrdenDuelo[]>> = { a: new Map(), b: new Map() };
  private enviado = -1;
  private readonly huellas = new Map<number, number>();
  private suyas = new Map<number, number>();
  /** Espera las órdenes del otro para seguir. */
  esperando = false;
  /** El paso en que se vio que no veían lo mismo (no debería pasar nunca). */
  distinto: number | null = null;

  constructor(
    readonly duelo: Duelo,
    readonly yo: Bando,
    readonly ronda: number,
    private readonly envia: (m: MsgPaso) => void,
  ) {}

  /** Un botón de este jugador. */
  pide(o: OrdenDuelo): void {
    this.mias.push(o);
  }

  /** Lo que ha llegado del otro (lo que no valga, se tira; los dos tiran lo mismo). */
  recibe(m: MsgPaso): void {
    if (m.r !== this.ronda || !Number.isInteger(m.s) || !Array.isArray(m.o)) return;
    const el = this.yo === 'a' ? 'b' : 'a';
    if (this.de[el].has(m.s)) return;
    this.de[el].set(m.s, limpias(m.o));
    if (Array.isArray(m.h)) {
      this.suyas.set(m.h[0], m.h[1]);
      this.compara(m.h[0]);
    }
  }

  /** Juega un paso, si tiene lo del otro. Devuelve si lo ha jugado. */
  avanza(): boolean {
    const d = this.duelo;
    if (d.fin) return false;
    const s = d.step;
    this.manda(s + RETARDO);
    // Los primeros pasos van sin órdenes: aún no ha dado tiempo a que lleguen.
    if (s >= RETARDO) {
      const [a, b] = [this.de.a.get(s), this.de.b.get(s)];
      this.esperando = !a || !b;
      if (!a || !b) return false;
      for (const k of turnoDe(s)) for (const o of k === 'a' ? a : b) d.ordena(k, o);
      this.de.a.delete(s);
      this.de.b.delete(s);
    }
    d.tick();
    if (d.step % HUELLA === 0) {
      this.huellas.set(d.step, d.huella());
      this.compara(d.step);
    }
    return true;
  }

  private manda(s: number): void {
    if (s <= this.enviado) return;
    this.enviado = s;
    const o = limpias(this.mias);
    this.mias = [];
    this.de[this.yo].set(s, o);
    const h = this.huellas.get(this.duelo.step);
    this.envia({
      k: 'paso',
      r: this.ronda,
      s,
      o,
      ...(h !== undefined ? { h: [this.duelo.step, h] as [number, number] } : {}),
    });
  }

  private compara(s: number): void {
    const [a, b] = [this.huellas.get(s), this.suyas.get(s)];
    if (a === undefined || b === undefined) return;
    this.suyas.delete(s);
    if (a !== b) this.distinto ??= s;
  }
}

const limpias = (xs: readonly unknown[]): OrdenDuelo[] =>
  xs.slice(0, 20).flatMap((o) => ordenValida(o) ?? []);
