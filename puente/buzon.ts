/**
 * El buzón de un jugador: le dice cuáles de sus amigos tienen el juego delante y le trae sus retos.
 * Cada juego lleva su propia lista y la enseña al entrar; aquí solo vive mientras está conectado (en
 * su propio cable) y no se guarda nada.
 *
 * Dos son amigos si cada uno tiene al otro en su lista: a quien no está en la tuya, ni se le dice si
 * estás ni te llega nada suyo. Quién eres lo prueba tu llave (`idDe`).
 */
import { esId, idDe, leeCodigo } from './codigo';
import type { Cable } from './sala';

/** Cuántos amigos caben (en un cable no cabe mucho más, ni se puede llamar a más de una vez). */
export const MAX_AMIGOS = 40;
export const POR_SEGUNDO = 10;

export interface Ficha {
  nombre: string;
  /** Tiene el juego delante (no detrás de otra app). */
  aqui: boolean;
  amigos: string[];
}
export interface CableBuzon extends Cable {
  /** Cuál es (el mismo cable puede venir envuelto en objetos distintos). */
  clave: unknown;
  id: string;
  ficha: Ficha | null;
  pon(f: Ficha): void;
}
export type PorNo = 'ausente' | 'ocupado' | 'no';
export type ABuzon =
  | { k: 'soy'; llave: string; nombre: string; aqui: boolean; amigos: string[] }
  | { k: 'reta'; a: string; codigo: string }
  | { k: 'retira'; a: string }
  | { k: 'no'; a: string; por: PorNo };
export type DeBuzon =
  /** Los que están, al entrar. */
  | { k: 'amigos'; aqui: { id: string; nombre: string }[] }
  | { k: 'amigo'; id: string; nombre: string; aqui: boolean }
  | { k: 'reto'; de: string; nombre: string; codigo: string }
  | { k: 'retira'; de: string }
  | { k: 'no'; de: string; por: PorNo };
/** De un buzón a otro. */
export type Recado = { de: string; nombre: string } & (
  | { k: 'esta'; aqui: boolean }
  | { k: 'reto'; codigo: string }
  | { k: 'retira' }
  | { k: 'no'; por: PorNo }
);
export interface Vuelta {
  aqui: boolean;
  nombre: string;
}

const NADIE: Vuelta = { aqui: false, nombre: '' };
const MOTIVOS: readonly unknown[] = ['ausente', 'ocupado', 'no'];

export class Buzon {
  private ritmo = { t: 0, n: 0 };

  constructor(
    private readonly cables: () => CableBuzon[],
    private readonly otro: (id: string, m: Recado) => Promise<Vuelta>,
  ) {}

  async mensaje(c: CableBuzon, texto: string): Promise<void> {
    const t = Math.floor(Date.now() / 1000);
    this.ritmo = this.ritmo.t === t ? { t, n: this.ritmo.n + 1 } : { t, n: 1 };
    if (texto.length > 4000 || this.ritmo.n > POR_SEGUNDO) return c.close(4001, 'abuso');
    let m: ABuzon;
    try {
      m = JSON.parse(texto) as ABuzon;
    } catch {
      return c.close(4001, 'abuso');
    }
    if (m?.k === 'soy') return this.soy(c, m);
    // Hasta decir quién es, nada; y luego, solo con los suyos.
    if (!c.ficha || !c.ficha.amigos.includes(m?.a)) return;
    const yo = { de: c.id, nombre: c.ficha.nombre };
    if (m.k === 'reta') {
      const codigo = leeCodigo(String(m.codigo));
      if (!codigo) return;
      const { aqui } = await this.llama(m.a, { ...yo, k: 'reto', codigo });
      if (!aqui) c.send(di({ k: 'no', de: m.a, por: 'ausente' }));
    } else if (m.k === 'retira') await this.llama(m.a, { ...yo, k: 'retira' });
    else if (m.k === 'no' && MOTIVOS.includes(m.por))
      await this.llama(m.a, { ...yo, k: 'no', por: m.por });
  }

  private async soy(c: CableBuzon, m: Extract<ABuzon, { k: 'soy' }>): Promise<void> {
    if (typeof m.llave !== 'string' || (await idDe(m.llave)) !== c.id || !Array.isArray(m.amigos))
      return c.close(4003, 'llave');
    const antes = c.ficha;
    const estaba = this.aqui();
    const amigos = [...new Set(m.amigos.filter((x) => esId(x) && x !== c.id))].slice(0, MAX_AMIGOS);
    c.ficha = {
      nombre: String(m.nombre).trim().slice(0, 20),
      aqui: m.aqui === true,
      amigos,
    };
    c.pon(c.ficha);
    const aqui = this.aqui();
    const yo = { de: c.id, nombre: c.ficha.nombre, k: 'esta' } as const;
    // A los que ha quitado, que ya no está; a los demás, si ha cambiado algo.
    const fuera = antes?.amigos.filter((x) => !amigos.includes(x)).slice(0, 5) ?? [];
    for (const id of fuera) void this.llama(id, { ...yo, aqui: false });
    if (antes && estaba === aqui && antes.nombre === c.ficha.nombre && igual(antes.amigos, amigos))
      return;
    const estan = await Promise.all(
      amigos.map(async (id) => ({ id, ...(await this.llama(id, { ...yo, aqui })) })),
    );
    c.send(
      di({
        k: 'amigos',
        aqui: estan.flatMap((x) => (x.aqui ? { id: x.id, nombre: x.nombre } : [])),
      }),
    );
  }

  /** De otro buzón: solo si es amigo de este. Contesta si está. */
  deOtro(m: Recado): Vuelta {
    const suyos = this.cables().filter((c) => c.ficha?.amigos.includes(m.de));
    const f = suyos.find((c) => c.ficha!.aqui)?.ficha;
    const { de, nombre } = m;
    const sale: DeBuzon =
      m.k === 'esta'
        ? { k: 'amigo', id: de, nombre, aqui: m.aqui }
        : m.k === 'reto'
          ? { k: 'reto', de, nombre, codigo: m.codigo }
          : m.k === 'retira'
            ? { k: 'retira', de }
            : { k: 'no', de, por: m.por };
    if (m.k !== 'reto' || f) for (const c of suyos) c.send(di(sale));
    return f ? { aqui: true, nombre: f.nombre } : NADIE;
  }

  /** Se ha ido uno de sus cables: si era el último que miraba, se les dice a sus amigos. */
  async corta(c: CableBuzon): Promise<void> {
    if (!c.ficha?.aqui || this.aqui(c.clave)) return;
    const m = { de: c.id, nombre: c.ficha.nombre, k: 'esta', aqui: false } as const;
    await Promise.all(c.ficha.amigos.map((id) => this.llama(id, m)));
  }

  private aqui(menos?: unknown): boolean {
    return this.cables().some((x) => x.clave !== menos && x.ficha?.aqui);
  }

  private llama(id: string, m: Recado): Promise<Vuelta> {
    return this.otro(id, m).catch(() => NADIE);
  }
}

const di = (m: DeBuzon): string => JSON.stringify(m);
const igual = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((x) => b.includes(x));
