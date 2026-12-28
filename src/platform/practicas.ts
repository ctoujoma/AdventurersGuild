/**
 * Practicar contra el grupo de un amigo que no está, y que practiquen contra el tuyo (`docs/palomar.md`; en el
 * puente, `puente/practicas.ts`). Este juego deja allí su grupo de duelo comprimido, pide el de quien se mira y
 * recoge cómo les ha ido a los demás contra el suyo. Aquí solo van textos: qué dicen, en `duelo/grupo.ts` y
 * `duelo/pelea-guardada.ts`. Las veces que se le ha vencido y lo recogido viven en este navegador.
 */
import { MAX_GRUPO, MAX_PELEA, type DePracticas, type Practica } from '../../puente/practicas';
import { UNA_AL_DIA } from '../../puente/visitas';
import { amigos } from './amigos';
import { comprime, descomprime, visitas } from './visitas';

const GUARDA = 'jarro:practicas';
/** Cada cuánto se mira si ha cambiado el grupo, y lo que vale el que se ha pedido (ms). */
export const CADA_GRUPO = 60_000;
const FRESCO = 60_000;
/** Lo que se espera a que contesten (ms). */
const ESPERA = 12_000;
/** Lo que se sigue enseñando en la hoja del amigo una práctica ya vista (ms). */
const SE_ENSENA = 7 * 24 * 60 * 60_000;

/** La última de un amigo contra el suyo. */
export type Recibida = Practica & { vista?: true };
interface Vencido {
  /** Quiénes eran: si cambia alguno, se empieza de cero. */
  grupo: string;
  n: number;
  /** La última vez que contó. */
  t: number;
}
interface Guardado {
  vencidos: Record<string, Vencido>;
  recibidas: Recibida[];
}
/** El grupo que se ha pedido a un amigo (`texto`, como lo dejó su juego). */
export type Pedido =
  | { fase: 'pide' }
  | { fase: 'hay'; texto: string; t: number }
  | { fase: 'no'; por: 'nada' | 'fallo' };

export class Practicas {
  private readonly pedidos = new Map<string, Pedido>();
  private readonly esperas = new Map<string, ReturnType<typeof setTimeout>>();
  private g: Guardado | null = null;
  private readonly oyentes = new Set<() => void>();
  private ultimo = '';
  private mirado = 0;

  constructor() {
    // (Otra pestaña del juego ha apuntado algo.)
    globalThis.addEventListener?.('storage', (e) => {
      if (e.key !== GUARDA) return;
      this.g = null;
      this.avisa();
    });
    amigos.onPracticas = (m) => void this.recibe(m);
    amigos.oye(() => {
      // (Al volver se deja otra vez: el puente ha podido borrarlo.)
      if (!amigos.conPracticas) this.ultimo = '';
    });
  }

  oye(f: () => void): () => void {
    this.oyentes.add(f);
    return () => void this.oyentes.delete(f);
  }

  private avisa(): void {
    for (const f of [...this.oyentes]) f();
  }

  // ---------- El suyo ----------

  /** ¿Toca mirar si ha cambiado su grupo? `ya`: al esconder el juego. */
  toca(ya = false): boolean {
    if (!amigos.conPracticas) return false;
    return ya || !this.ultimo || Date.now() - this.mirado >= CADA_GRUPO;
  }

  /** Deja su grupo en el puente, si ha cambiado. */
  async deja(texto: string): Promise<void> {
    this.mirado = Date.now();
    if (texto === this.ultimo) return;
    this.ultimo = texto;
    try {
      const grupo = await comprime(texto);
      if (grupo && grupo.length <= MAX_GRUPO && amigos.practicas({ k: 'grupo', grupo }))
        visitas.hayFuera();
    } catch {
      // Este navegador no puede: contra el suyo no se practica.
    }
  }

  // ---------- El de un amigo ----------

  de(id: string): Pedido | undefined {
    return this.pedidos.get(id);
  }

  /** Pide el grupo de un amigo (si no se acaba de pedir). */
  pide(id: string): void {
    const p = this.pedidos.get(id);
    if (p?.fase === 'pide' || (p?.fase === 'hay' && Date.now() - p.t < FRESCO)) return;
    const va = amigos.practicas({ k: 'verGrupo', a: id });
    if (va)
      this.esperas.set(
        id,
        setTimeout(() => this.pon(id, { fase: 'no', por: 'fallo' }), ESPERA),
      );
    this.pon(id, va ? { fase: 'pide' } : { fase: 'no', por: 'fallo' });
  }

  private pon(id: string, p: Pedido): void {
    clearTimeout(this.esperas.get(id));
    this.esperas.delete(id);
    this.pedidos.set(id, p);
    this.avisa();
  }

  /** Las veces que se ha vencido a ese grupo (`quienes`: los que son ahora). */
  vencido(id: string, quienes: string): number {
    const v = this.lee().vencidos[id];
    return v?.grupo === quienes ? v.n : 0;
  }

  /** Ha vencido al grupo: suma una al día como mucho. */
  vence(id: string, quienes: string): void {
    const n = this.vencido(id, quienes);
    const t = Date.now();
    if (n && t - this.lee().vencidos[id]!.t < UNA_AL_DIA) return;
    this.apunta({
      vencidos: { ...this.lee().vencidos, [id]: { grupo: quienes, n: n + 1, t } },
    });
  }

  /** Le cuenta a un amigo cómo ha ido contra su grupo (el puente se queda con la primera del día). */
  async cuenta(id: string, gano: boolean, vivos: number, pelea: string): Promise<void> {
    const texto = await comprime(pelea).catch(() => null);
    const cabe = texto && texto.length <= MAX_PELEA ? texto : '';
    amigos.practicas({ k: 'practica', a: id, gano, vivos, pelea: cabe });
  }

  // ---------- Los que practican contra el suyo ----------

  /** La última de ese amigo, si aún se enseña. */
  recibida(id: string): Recibida | undefined {
    const x = this.lee().recibidas.find((y) => y.id === id);
    return x && (!x.vista || Date.now() - x.t < SE_ENSENA) ? x : undefined;
  }

  /** Las que no ha visto, lo último primero. */
  get porVer(): Recibida[] {
    return this.lee()
      .recibidas.filter((x) => !x.vista && amigos.esAmigo(x.id))
      .sort((a, b) => b.t - a.t);
  }

  vista(id?: string): void {
    const { recibidas } = this.lee();
    const toca = (x: Recibida) => !x.vista && (!id || x.id === id);
    if (!recibidas.some(toca)) return;
    this.apunta({ recibidas: recibidas.map((x) => (toca(x) ? { ...x, vista: true } : x)) });
  }

  /** La pelea guardada, abierta (null si no la hay o no se entiende). */
  async pelea(id: string): Promise<string | null> {
    const x = this.recibida(id);
    return x?.pelea ? descomprime(x.pelea).catch(() => null) : null;
  }

  // ---------- Lo que llega ----------

  private async recibe(m: DePracticas): Promise<void> {
    if (m.k === 'practicas') {
      const nuevas = m.hay.filter((x) => amigos.esAmigo(x.id) && Number.isFinite(x.t));
      const ya = this.lee().recibidas;
      const hay = new Map(ya.map((x): [string, Recibida] => [x.id, x]));
      for (const x of nuevas) if ((hay.get(x.id)?.t ?? 0) < x.t) hay.set(x.id, x);
      // Ya guardadas aquí: el puente puede olvidarlas.
      const recibidas = [...hay.values()].filter((x) => amigos.esAmigo(x.id));
      if (m.hay.length && (!nuevas.length || this.apunta({ recibidas })))
        amigos.practicas({ k: 'practicasVistas', t: Math.max(...m.hay.map((x) => x.t)) });
      return this.avisa();
    }
    if (!m.grupo) return this.pon(m.de, { fase: 'no', por: m.por ?? 'nada' });
    try {
      this.pon(m.de, { fase: 'hay', texto: await descomprime(m.grupo), t: Date.now() });
    } catch {
      this.pon(m.de, { fase: 'no', por: 'nada' });
    }
  }

  // ---------- Lo guardado ----------

  private lee(): Guardado {
    if (this.g) return this.g;
    this.g = { vencidos: {}, recibidas: [] };
    try {
      const g = JSON.parse(localStorage.getItem(GUARDA) ?? 'null') as Partial<Guardado> | null;
      const vencidos = Object.entries(g?.vencidos ?? {}).filter(
        ([, v]) => typeof v?.grupo === 'string' && v.n > 0 && Number.isFinite(v.t),
      );
      const recibidas = (Array.isArray(g?.recibidas) ? g.recibidas : []).filter(
        (x) => !!x?.id && Number.isFinite(x.t),
      );
      this.g = { vencidos: Object.fromEntries(vencidos), recibidas };
    } catch {
      // Sin guardado o roto: de cero.
    }
    return this.g;
  }

  /** Dice si se ha podido guardar. */
  private apunta(x: Partial<Guardado>): boolean {
    this.g = { ...this.lee(), ...x };
    let bien = true;
    try {
      localStorage.setItem(GUARDA, JSON.stringify(this.g));
    } catch {
      bien = false;
    }
    this.avisa();
    return bien;
  }
}

export const practicas = new Practicas();
