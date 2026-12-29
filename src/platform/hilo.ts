/**
 * Que no se pierda nada aunque se corte y se siga por otro lado: cada mensaje va numerado y se guarda
 * hasta que el otro dice que lo tiene. Al volver, cada uno dice por dónde va (`sigo`) y el otro le
 * repite lo que falte, en orden. La pelea necesita todos los pasos: con uno menos, no sigue.
 */
export type Trozo = { n: number; a: number; d: unknown } | { sigo: number };

export class Hilo {
  private enviado = 0;
  private recibido = 0;
  private cola: { n: number; d: unknown }[] = [];

  constructor(
    private readonly manda: (t: Trozo) => void,
    private readonly llega: (d: unknown) => void,
  ) {}

  envia(d: unknown): void {
    const x = { n: ++this.enviado, d };
    this.cola.push(x);
    this.manda({ ...x, a: this.recibido });
  }

  /** Hay camino (nuevo o el primero): por dónde voy. */
  sigue(): void {
    this.manda({ sigo: this.recibido });
  }

  recibe(t: Trozo): void {
    if ('sigo' in t) {
      this.suelta(t.sigo);
      for (const x of this.cola) this.manda({ ...x, a: this.recibido });
      return;
    }
    this.suelta(t.a);
    // Repetido, o falta uno antes (vendrá repetido en orden).
    if (t.n !== this.recibido + 1) return;
    this.recibido = t.n;
    this.llega(t.d);
  }

  private suelta(hasta: number): void {
    if (this.cola[0] && this.cola[0].n <= hasta) this.cola = this.cola.filter((x) => x.n > hasta);
  }
}
