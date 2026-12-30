/**
 * A lo que ha llegado tarde (`docs/palomar.md`): una expedición a la que le invitaban y ya no está, o un reto
 * que se ha pasado sin contestar. Se queda en este navegador hasta que lo mire, y sale en la campana.
 */
import type { Tarde as Expedicion } from '../../puente/compartidas';

export type Tarde = { t: number } & (
  | ({ k: 'juntos' } & Expedicion)
  /** El último reto de ese amigo. (`id`: el suyo.) */
  | { k: 'reto'; id: string }
);

const GUARDA = 'jarro:tardes';
const CABEN = 8;
/** Pasada una semana ya no le importa a nadie (ms). */
const DURA = 7 * 86_400_000;

const texto = (x: unknown): x is string => typeof x === 'string' && !!x && x.length <= 60;
const vale = (x: Partial<Tarde> | null): x is Tarde =>
  !!x &&
  texto(x.id) &&
  typeof x.t === 'number' &&
  (x.k === 'reto' ||
    (x.k === 'juntos' &&
      texto(x.de) &&
      texto(x.rumbo) &&
      ['salieron', 'cancelada', 'caduca'].includes(x.por!)));

class Tardes {
  private xs: Tarde[] | null = null;
  private readonly oyentes = new Set<() => void>();

  oye(f: () => void): () => void {
    this.oyentes.add(f);
    return () => void this.oyentes.delete(f);
  }

  get lista(): Tarde[] {
    if (!this.xs) {
      try {
        const g = JSON.parse(localStorage.getItem(GUARDA) ?? '[]') as unknown;
        this.xs = Array.isArray(g) ? g.filter(vale) : [];
      } catch {
        this.xs = [];
      }
    }
    return this.xs.filter((x) => Date.now() - x.t < DURA);
  }
  una(k: Tarde['k'], id: string): Tarde | undefined {
    return this.lista.find((x) => x.k === k && x.id === id);
  }

  apunta(x: ({ k: 'juntos' } & Expedicion) | { k: 'reto'; id: string }): void {
    const y = { ...x, t: Date.now() } as Tarde;
    if (vale(y)) this.pon([...this.lista.filter((z) => z.k !== y.k || z.id !== y.id), y]);
  }
  quita(k: Tarde['k'], id: string): void {
    if (this.una(k, id)) this.pon(this.lista.filter((x) => x.k !== k || x.id !== id));
  }

  private pon(xs: Tarde[]): void {
    this.xs = xs.slice(-CABEN);
    try {
      localStorage.setItem(GUARDA, JSON.stringify(this.xs));
    } catch {
      // Sin almacenamiento: hasta que cierre el juego.
    }
    for (const f of [...this.oyentes]) f();
  }
}

export const tardes = new Tardes();
