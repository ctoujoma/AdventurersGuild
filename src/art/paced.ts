/**
 * Un trabajo largo que se puede hacer a ratos: un generador que hace una pausa (`yield`) cada poco.
 * Se adelanta con `step` en los ratos libres, y con `get` se acaba de golpe lo que falte.
 */
export class Paced<T> {
  private gen: Generator<void, T> | null;
  private out: T | undefined;

  constructor(steps: Generator<void, T>) {
    this.gen = steps;
  }

  /** Trabaja hasta `ms` milisegundos (algo más si una parte se alarga). ¿Ha acabado? */
  step(ms: number): boolean {
    const end = performance.now() + ms;
    while (this.gen) {
      const r = this.gen.next();
      if (r.done) {
        this.out = r.value;
        this.gen = null;
      } else if (performance.now() >= end) return false;
    }
    return true;
  }

  get(): T {
    this.step(Infinity);
    return this.out as T;
  }
}

/** Hace de golpe un trabajo a ratos. */
export const allAtOnce = <T>(steps: Generator<void, T>): T => new Paced(steps).get();
