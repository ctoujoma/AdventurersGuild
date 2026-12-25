/**
 * Una sala del puente: junta a dos jugadores y se pasan los mensajes tal cual, sin mirarlos ni
 * guardarlos. Solo guarda su código, la llave de cada uno (para volver a su sitio si se le corta) y
 * cuándo nació; se borra sola.
 *
 * Por el cable: `s` + JSON, cosas de la sala; `m` + lo que sea, para el otro.
 */
export type Papel = 'a' | 'b';
export interface Cable {
  send(texto: string): void;
  close(codigo?: number, por?: string): void;
}
export interface Almacen {
  get<T>(k: string): Promise<T | undefined>;
  put(k: string, v: unknown): Promise<void>;
  deleteAll(): Promise<void>;
  setAlarm(t: number): Promise<void>;
}
/** Por qué no se entra: no existe (o ya caducó), ya son dos, se acabó su tiempo o abusa. */
export type Pega = 'vacia' | 'llena' | 'caduca' | 'abuso';
export type DeSala =
  | { k: 'sala'; codigo: string; llave: string }
  /** Están los dos (también cada vez que uno vuelve). */
  | { k: 'dentro' }
  /** El otro no está (aún, o se le ha cortado). */
  | { k: 'falta' }
  /** El otro se ha ido del todo. */
  | { k: 'adios' }
  | { k: 'no'; por: Pega };

/** Lo que espera una sala sin nadie, y lo que dura como mucho (ms). */
export const ESPERA = 10 * 60_000;
export const DURA = 3 * 60 * 60_000;
/** Lo más largo de un mensaje (letras) y los que admite por segundo de cada uno. */
export const TOPE = 64_000;
export const POR_SEGUNDO = 80;

interface Guardada {
  codigo: string;
  llaves: Partial<Record<Papel, string>>;
  nace: number;
  /** Desde cuándo no hay nadie (con uno esperando, la sala no caduca). */
  solo?: number;
}

const otro = (p: Papel): Papel => (p === 'a' ? 'b' : 'a');
export const diSala = (m: DeSala): string => `s${JSON.stringify(m)}`;

export class Sala {
  private ritmo: Record<Papel, { t: number; n: number }> = { a: { t: 0, n: 0 }, b: { t: 0, n: 0 } };

  constructor(
    private readonly almacen: Almacen,
    /** Los cables abiertos de ese lado (alguno puede ser de antes de cortarse). */
    private readonly cables: (p: Papel) => Cable[],
    private readonly ahora: () => number = Date.now,
  ) {}

  /** La estrena quien invita; false si ese código está en uso. */
  async abre(codigo: string): Promise<boolean> {
    if (await this.almacen.get('sala')) return false;
    await this.almacen.put('sala', {
      codigo,
      llaves: { a: crypto.randomUUID() },
      nace: this.ahora(),
    } satisfies Guardada);
    await this.almacen.setAlarm(this.ahora() + ESPERA);
    return true;
  }

  /** Qué lado le toca al que llega (con llave, el suyo), o por qué no entra. */
  async sitio(llave: string | null): Promise<Papel | Pega> {
    const s = await this.almacen.get<Guardada>('sala');
    if (!s) return 'vacia';
    if (llave) return s.llaves.a === llave ? 'a' : s.llaves.b === llave ? 'b' : 'vacia';
    if (s.llaves.b) return 'llena';
    s.llaves.b = crypto.randomUUID();
    await this.almacen.put('sala', s);
    return 'b';
  }

  /** Su cable ya está puesto: fuera el de antes, y si están los dos, se les dice. */
  async llega(p: Papel, cable: Cable): Promise<void> {
    const s = await this.almacen.get<Guardada>('sala');
    if (!s) return;
    if (s.solo !== undefined) {
      delete s.solo;
      await this.almacen.put('sala', s);
    }
    for (const c of this.cables(p)) if (c !== cable) c.close(4000, 'otro');
    cable.send(diSala({ k: 'sala', codigo: s.codigo, llave: s.llaves[p]! }));
    const suyo = this.cables(otro(p));
    if (!suyo.length) return cable.send(diSala({ k: 'falta' }));
    for (const c of [cable, ...suyo]) c.send(diSala({ k: 'dentro' }));
  }

  async mensaje(p: Papel, cable: Cable, texto: string): Promise<void> {
    const t = Math.floor(this.ahora() / 1000);
    const r = this.ritmo[p];
    this.ritmo[p] = r.t === t ? { t, n: r.n + 1 } : { t, n: 1 };
    if (texto.length > TOPE || this.ritmo[p].n > POR_SEGUNDO) {
      cable.send(diSala({ k: 'no', por: 'abuso' }));
      return cable.close(4001, 'abuso');
    }
    if (texto === 'adios') {
      for (const c of this.cables(otro(p))) c.send(diSala({ k: 'adios' }));
      return this.borra();
    }
    if (texto[0] === 'm') for (const c of this.cables(otro(p))) c.send(texto);
  }

  /** Se ha cortado un cable (no el de antes, al cambiarlo por otro). */
  async corta(p: Papel, cable: Cable): Promise<void> {
    if (this.cables(p).some((c) => c !== cable)) return;
    for (const c of this.cables(otro(p))) c.send(diSala({ k: 'falta' }));
    if (this.cables(otro(p)).length) return;
    // Sin nadie: se guarda un rato, por si vuelven.
    const s = await this.almacen.get<Guardada>('sala');
    if (!s || s.solo !== undefined) return;
    s.solo = this.ahora();
    await this.almacen.put('sala', s);
    await this.almacen.setAlarm(s.solo + ESPERA);
  }

  /** Cada rato: si hay alguien (o lo había hace poco), sigue; si no, o si dura demasiado, se borra. */
  async repasa(): Promise<void> {
    const s = await this.almacen.get<Guardada>('sala');
    const t = this.ahora();
    const hasta = (s?.solo ?? t) + ESPERA;
    if (s && t - s.nace < DURA && t < hasta) return this.almacen.setAlarm(hasta);
    for (const c of [...this.cables('a'), ...this.cables('b')])
      c.send(diSala({ k: 'no', por: 'caduca' }));
    await this.borra();
  }

  private async borra(): Promise<void> {
    await this.almacen.deleteAll();
    for (const c of [...this.cables('a'), ...this.cables('b')]) c.close(1000, 'fin');
  }
}
