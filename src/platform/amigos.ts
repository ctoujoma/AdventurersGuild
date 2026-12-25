/**
 * Los amigos de este juego (`docs/online.md`, fase 2): la lista, quién está y los retos. La lista y la
 * llave viven solo en este navegador; el puente (`puente/buzon.ts`) los ve mientras está conectado y
 * no los guarda. Sin amigos, no se conecta a nada.
 */
import { MAX_AMIGOS, type ABuzon, type DeBuzon, type PorNo } from '../../puente/buzon';
import { esId, idDe } from '../../puente/codigo';
import { Cable } from './cable';
import { PUENTE } from './puente';

const GUARDA = 'jarro:amigos';
/** Lo que dura un reto sin contestar (ms). */
export const DURA_RETO = 120_000;
const REINTENTOS = [2000, 5000, 15000, 60000];

export interface Amigo {
  id: string;
  nombre: string;
}
export interface Reto {
  de: string;
  nombre: string;
  codigo: string;
}

interface Guardado {
  llave: string;
  lista: Amigo[];
}

export class Amigos {
  lista: Amigo[] = [];
  /** Los que tienen el juego delante. */
  aqui = new Set<string>();
  /** Se ha llegado al puente y se sabe quién está. */
  dentro = false;
  reto: Reto | null = null;
  /** En una partida: a los retos se contesta solo. */
  ocupado = false;
  /** Quién es este juego (null hasta saberlo, o si el navegador no puede). */
  id: string | null = null;
  /** A quien se ha retado, ha dicho que no (o no está). */
  onNo: (de: string, por: PorNo) => void = () => {};

  private llave = '';
  private nombre = '';
  private usos = 0;
  private cable: Cable | null = null;
  private fallos = 0;
  private vuelve: ReturnType<typeof setTimeout> | undefined;
  private caduca: ReturnType<typeof setTimeout> | undefined;
  private readonly oyentes = new Set<() => void>();
  private readonly mira = () => {
    if (this.cable?.abierto) this.presenta();
    else if (!document.hidden) this.conecta(true);
  };
  private readonly otraPestana = (e: StorageEvent) => {
    if (e.key !== GUARDA) return;
    this.lee();
    this.cambia();
  };

  constructor(private readonly url: string) {}

  /** Avisa de cada cambio; devuelve cómo dejar de oír. */
  oye(f: () => void): () => void {
    this.oyentes.add(f);
    return () => void this.oyentes.delete(f);
  }

  private avisa(): void {
    for (const f of [...this.oyentes]) f();
  }

  /** Mientras alguna pantalla lo use, conectado. Devuelve cómo dejarlo. */
  enciende(nombre: string): () => void {
    this.nombre = nombre;
    if (!this.usos++) {
      this.lee();
      document.addEventListener('visibilitychange', this.mira);
      addEventListener('online', this.mira);
      addEventListener('storage', this.otraPestana);
      void this.quien().then(() => this.cambia());
    } else this.presenta();
    return () => {
      if (--this.usos) return;
      document.removeEventListener('visibilitychange', this.mira);
      removeEventListener('online', this.mira);
      removeEventListener('storage', this.otraPestana);
      this.desconecta();
    };
  }

  esAmigo(id: string | null): boolean {
    return !!id && this.lista.some((x) => x.id === id);
  }

  get lleno(): boolean {
    return this.lista.length >= MAX_AMIGOS;
  }

  guarda(a: Amigo): void {
    if (!esId(a.id) || a.id === this.id) return;
    const nombre = a.nombre.trim().slice(0, 20) || '?';
    const ya = this.lista.find((x) => x.id === a.id);
    if (ya ? ya.nombre === nombre : this.lleno) return;
    this.lista = ya
      ? this.lista.map((x) => (x === ya ? { ...x, nombre } : x))
      : [...this.lista, { id: a.id, nombre }];
    this.escribe();
    if (!ya) this.cambia();
    else this.avisa();
  }

  quita(id: string): void {
    this.lista = this.lista.filter((x) => x.id !== id);
    this.aqui.delete(id);
    if (this.reto?.de === id) this.olvida();
    this.escribe();
    this.cambia();
  }

  // ---------- Retos ----------

  reta(a: string, codigo: string): void {
    if (this.cable?.abierto) this.di({ k: 'reta', a, codigo });
    else this.onNo(a, 'ausente');
  }

  retira(a: string): void {
    this.di({ k: 'retira', a });
  }

  /** El reto que hay, para aceptarlo (ya no se enseña más). */
  coge(): Reto | null {
    const r = this.reto;
    this.olvida();
    return r;
  }

  rechaza(): void {
    const r = this.coge();
    if (r) this.di({ k: 'no', a: r.de, por: 'no' });
  }

  private olvida(): void {
    clearTimeout(this.caduca);
    if (!this.reto) return;
    this.reto = null;
    this.avisa();
  }

  // ---------- El cable con el buzón ----------

  private di(m: ABuzon): void {
    this.cable?.envia(JSON.stringify(m));
  }

  private presenta(): void {
    this.di({
      k: 'soy',
      llave: this.llave,
      nombre: this.nombre,
      aqui: !document.hidden,
      amigos: this.lista.map((x) => x.id),
    });
  }

  /** Ha cambiado la lista: conectado si hay alguien, y con la de ahora. */
  private cambia(): void {
    if (!this.lista.length) this.desconecta();
    else if (this.cable?.abierto) this.presenta();
    else this.conecta();
    this.avisa();
  }

  private conecta(ya = false): void {
    if (ya) this.fallos = 0;
    if (this.cable || !this.usos || !this.url || !this.id || !this.lista.length) return;
    clearTimeout(this.vuelve);
    this.cable = new Cable(`${this.url}/casa/${this.id}`, {
      abre: () => this.presenta(),
      texto: (s) => {
        try {
          this.recibe(JSON.parse(s) as DeBuzon);
        } catch {
          // Algo que no es nuestro: nada.
        }
      },
      corta: () => {
        this.cable = null;
        this.dentro = false;
        this.aqui.clear();
        const espera = REINTENTOS[Math.min(this.fallos++, REINTENTOS.length - 1)];
        this.vuelve = setTimeout(() => this.conecta(), espera);
        this.avisa();
      },
    });
  }

  private desconecta(): void {
    clearTimeout(this.vuelve);
    this.cable?.cierra();
    this.cable = null;
    this.dentro = false;
    this.aqui.clear();
    this.olvida();
  }

  private recibe(m: DeBuzon): void {
    if (m.k === 'amigos') {
      this.fallos = 0;
      this.dentro = true;
      this.aqui = new Set(m.aqui.map((x) => x.id));
      for (const x of m.aqui) this.renombra(x.id, x.nombre);
    } else if (m.k === 'amigo') {
      if (!this.esAmigo(m.id)) return;
      if (m.aqui) this.aqui.add(m.id);
      else this.aqui.delete(m.id);
      this.renombra(m.id, m.nombre);
    } else if (!this.esAmigo(m.de)) return;
    else if (m.k === 'reto') {
      if (this.ocupado || (this.reto && this.reto.de !== m.de))
        return this.di({ k: 'no', a: m.de, por: 'ocupado' });
      clearTimeout(this.caduca);
      this.reto = { de: m.de, nombre: m.nombre || '?', codigo: m.codigo };
      this.caduca = setTimeout(() => this.olvida(), DURA_RETO);
    } else if (m.k === 'retira') {
      if (this.reto?.de === m.de) this.olvida();
    } else this.onNo(m.de, m.por);
    this.avisa();
  }

  private renombra(id: string, nombre: string): void {
    const x = this.lista.find((y) => y.id === id);
    if (!x || !nombre || x.nombre === nombre) return;
    this.lista = this.lista.map((y) => (y === x ? { ...y, nombre } : y));
    this.escribe();
  }

  // ---------- Lo guardado ----------

  private lee(): void {
    try {
      const g = JSON.parse(localStorage.getItem(GUARDA) ?? 'null') as Partial<Guardado> | null;
      if (typeof g?.llave === 'string') this.llave = g.llave;
      this.lista = (Array.isArray(g?.lista) ? g.lista : [])
        .filter((x) => esId(x?.id))
        .map((x) => ({ id: x.id, nombre: String(x.nombre).slice(0, 20) }))
        .slice(0, MAX_AMIGOS);
    } catch {
      this.lista = [];
    }
  }

  private escribe(): void {
    try {
      const g: Guardado = { llave: this.llave, lista: this.lista };
      localStorage.setItem(GUARDA, JSON.stringify(g));
    } catch {
      // Sin sitio donde guardar: valen hasta cerrar.
    }
  }

  /** La llave de este juego, para demostrar quién es (null si no puede). */
  async prueba(): Promise<{ id: string; llave: string } | null> {
    if (!this.usos) this.lee();
    if (!this.id) await this.quien();
    return this.id ? { id: this.id, llave: this.llave } : null;
  }

  private async quien(): Promise<void> {
    if (!this.url || !globalThis.crypto?.subtle) return;
    if (!this.llave) {
      this.llave = [...crypto.getRandomValues(new Uint8Array(32))]
        .map((x) => x.toString(16).padStart(2, '0'))
        .join('');
      this.escribe();
    }
    this.id = await idDe(this.llave);
  }
}

export const amigos = new Amigos(PUENTE);
