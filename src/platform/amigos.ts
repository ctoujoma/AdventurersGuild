/**
 * Los amigos de este juego (`docs/online.md`, fase 2): el apodo, la lista, quién está, los retos y las
 * peticiones de amistad. La lista y la llave viven solo en este navegador; el puente (`puente/buzon.ts`)
 * las ve mientras está conectado y no las guarda. Con apodo, el puente da un código fijo y guarda las
 * peticiones hasta que se contestan. Sin amigos ni apodo, no se conecta a nada.
 */
import {
  MAX_AMIGOS,
  leeCara,
  type ABuzon,
  type Cara,
  type DeBuzon,
  type Pedida,
  type Pendiente,
  type PorNo,
  type Quien,
} from '../../puente/buzon';
import { esId, idDe, leeFijo } from '../../puente/codigo';
import type { ACompartidas, DeCompartidas } from '../../puente/compartidas';
import type { APracticas, DePracticas } from '../../puente/practicas';
import type { AVisitas, DeVisitas } from '../../puente/visitas';
import { Cable } from './cable';
import { repasaInvitacion, type Invitacion } from './invitacion';
import { PUENTE } from './puente';
import { tardes } from './tardes';

const GUARDA = 'jarro:amigos';
/** Lo que dura un reto sin contestar (ms). */
export const DURA_RETO = 120_000;
/** Lo que se espera a mandar la paloma o el escudo: que se pueda ir probando (ms). */
const POSA_CARA = 1500;
const REINTENTOS = [2000, 5000, 15000, 60000];

/** Lo largo que puede ser un apodo. */
export const LARGO_APODO = 20;
/** Los quitados que se recuerdan. */
const MAX_QUITADOS = 100;

export interface Amigo {
  id: string;
  /** Su apodo (o su taberna, si no tiene). */
  nombre: string;
  /** Su taberna, si se sabe y no es lo mismo. */
  casa?: string;
  /** Cómo le vio la última vez: su paloma y su escudo (`Cara`). */
  paloma?: string;
  escudo?: readonly [string, string];
}
export interface Reto {
  de: string;
  nombre: string;
  codigo: string;
}

interface Guardado {
  llave: string;
  lista: Amigo[];
  /** Cómo le llaman sus amigos. Al ponerlo acepta tener código. */
  apodo?: string;
  /** El de siempre, para enseñarlo aunque aún no se haya llegado al puente. */
  codigo?: string;
  /** Los que ha quitado: si lo piden otra vez, se les dice que no sin molestar. */
  quitados?: string[];
  /** La invitación del enlace con el que le invitaron, hasta que la use. */
  invita?: Invitacion;
}

const texto = (x: unknown): string => (typeof x === 'string' ? x.trim().slice(0, LARGO_APODO) : '');

export class Amigos {
  lista: Amigo[] = [];
  /** Los que tienen el juego delante. */
  aqui = new Set<string>();
  /** Se ha llegado al puente y se sabe quién está. */
  dentro = false;
  /** El puente ha dado su código y sus peticiones: se puede pedir y contestar. */
  conCarta = false;
  reto: Reto | null = null;
  /** Los retos pendientes con quien no estaba, y si el puente los guarda ya. */
  pendientes: Pendiente[] = [];
  conRetos = false;
  /** A quién no se le ha podido dejar uno. */
  sinDejar = '';
  /** El puente entiende las visitas; lo que diga de ellas lo oye `platform/visitas.ts`. */
  conVisitas = false;
  onVisitas: (m: DeVisitas) => void = () => {};
  /** Lo mismo con practicar contra el grupo de otro (`platform/practicas.ts`). */
  conPracticas = false;
  onPracticas: (m: DePracticas) => void = () => {};
  /** Y con las expediciones con amigos (`platform/compartidas.ts`). */
  conCompartidas = false;
  onCompartidas: (m: DeCompartidas) => void = () => {};
  /** En una partida: a los retos se contesta solo. */
  ocupado = false;
  /** Quién es este juego (null hasta saberlo, o si el navegador no puede). */
  id: string | null = null;
  /** A quien se ha retado, ha dicho que no (o no está). */
  onNo: (de: string, por: PorNo) => void = () => {};

  apodo = '';
  /** Su código fijo (vacío hasta que el puente lo da). */
  codigo = '';
  /** Quién le pide amistad, y los códigos a los que se la ha pedido él. */
  piden: Quien[] = [];
  esperan: string[] = [];
  /** Quién le invitó con un enlace, sin usar aún. */
  invita: Invitacion | null = null;
  /** Cómo ha ido lo último que ha pedido (null, esperando). */
  pedida: { codigo: string; que: Pedida } | null = null;
  /** Los que han dicho que sí a su petición, hasta que se le cuente. */
  nuevos: Amigo[] = [];

  private llave = '';
  private casa = '';
  private cara: Cara | undefined;
  private posa: ReturnType<typeof setTimeout> | undefined;
  private quitados: string[] = [];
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

  /** Cómo se le llama fuera: su apodo o, sin él, su taberna. */
  get nombre(): string {
    return this.apodo || this.casa;
  }

  /** Mientras alguna pantalla lo use, conectado. Devuelve cómo dejarlo. `casa`: su taberna. */
  enciende(casa: string): () => void {
    this.casa = casa;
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
    const nombre = texto(a.nombre) || '?';
    const ya = this.lista.find((x) => x.id === a.id);
    if (ya ? ya.nombre === nombre : this.lleno) return;
    this.lista = ya
      ? this.lista.map((x) => (x === ya ? { ...x, nombre } : x))
      : [...this.lista, conCasa({ id: a.id, nombre }, a.casa)];
    this.quitados = this.quitados.filter((x) => x !== a.id);
    this.escribe();
    if (!ya) this.cambia();
    else this.avisa();
  }

  quita(id: string): void {
    this.lista = this.lista.filter((x) => x.id !== id);
    this.quitados = [...this.quitados.filter((x) => x !== id), id].slice(-MAX_QUITADOS);
    this.aqui.delete(id);
    if (this.reto?.de === id) this.olvida();
    this.escribe();
    this.cambia();
  }

  /** Su paloma y su escudo, para que los vean sus amigos. */
  ponCara(paloma: string, escudo: Cara['escudo']): void {
    const cara = leeCara({ paloma, escudo });
    if (JSON.stringify(cara) === JSON.stringify(this.cara)) return;
    const primera = !this.cara;
    this.cara = cara;
    clearTimeout(this.posa);
    this.posa = setTimeout(() => this.cable?.abierto && this.presenta(), primera ? 0 : POSA_CARA);
  }

  /** El suyo, como lo ven. */
  get escudo(): Cara['escudo'] | undefined {
    return this.cara?.escudo;
  }

  /** El escudo de un amigo, sabido por otro lado (el tablón). */
  ponEscudo(id: string, [color, simbolo]: Cara['escudo']): void {
    const paloma = this.lista.find((x) => x.id === id)?.paloma ?? '';
    if (this.retrata(id, leeCara({ paloma, escudo: [color, simbolo] }))) this.avisa();
  }

  // ---------- El apodo, el código y las peticiones ----------

  /** Ponerse apodo (el primero trae el código) o cambiarlo. */
  ponApodo(x: string): void {
    const apodo = texto(x);
    if (!this.usos) this.lee();
    if (!apodo || apodo === this.apodo) return;
    this.apodo = apodo;
    this.escribe();
    this.cambia();
  }

  /** Pide amistad al dueño de un código. La respuesta, en `pedida`. */
  pide(escrito: string): void {
    const codigo = leeFijo(escrito) ?? '';
    this.pedida = null;
    if (codigo && codigo === this.invita?.codigo) this.ponInvita(null);
    if (!codigo) this.pedida = { codigo, que: 'nadie' };
    else if (!this.conCarta) this.pedida = { codigo, que: 'fallo' };
    else this.di({ k: 'pide', codigo });
    this.avisa();
  }

  /** Le ha invitado alguien con un enlace: se apunta hasta que pueda pedirlo. (El suyo propio, no.) */
  ponInvita(i: Invitacion | null): void {
    if (!this.usos) this.lee();
    if (i?.codigo && i.codigo === this.codigo) return;
    this.invita = i;
    this.escribe();
    this.avisa();
  }

  /** Quién le invitó, también sin la torre (cuando aún no se ha leído lo guardado). */
  quienInvita(): Invitacion | null {
    if (!this.usos) this.lee();
    return this.invita;
  }

  /** Ya se le ha contado que es amigo suyo. */
  contado(id: string): void {
    this.nuevos = this.nuevos.filter((x) => x.id !== id);
    this.avisa();
  }

  acepta(q: Quien): void {
    if (this.lleno && !this.esAmigo(q.id)) return;
    // (Va antes de presentar la lista nueva: así el otro ya le tiene cuando se le dice que está.)
    this.di({ k: 'acepta', a: q.id });
    this.piden = this.piden.filter((x) => x.id !== q.id);
    this.guarda(q);
    this.avisa();
  }

  /** A quien se rechaza no se le dice; no vuelve a molestar en 30 días. */
  niega(id: string): void {
    this.di({ k: 'rechaza', a: id });
    this.piden = this.piden.filter((x) => x.id !== id);
    this.avisa();
  }

  otroCodigo(): void {
    this.di({ k: 'otro' });
  }

  /** Deja de tener apodo y código: el puente borra lo que guardaba. Los amigos se quedan. */
  borraCodigo(): boolean {
    if (!this.conCarta) return false;
    this.di({ k: 'borra' });
    this.apodo = this.codigo = '';
    this.piden = [];
    this.esperan = [];
    this.pedida = null;
    this.escribe();
    this.cambia();
    return true;
  }

  // ---------- Retos ----------

  reta(a: string, codigo: string): void {
    if (this.cable?.abierto) this.di({ k: 'reta', a, codigo });
    else this.onNo(a, 'ausente');
  }

  retira(a: string): void {
    this.di({ k: 'retira', a });
  }

  /** El reto pendiente con un amigo, si lo hay. */
  pendiente(id: string): Pendiente | undefined {
    return this.pendientes.find((x) => x.id === id);
  }

  /** Dejarle un reto a quien no está, apuntarse al suyo, decirle que no, o borrarlo (también al jugarlo). */
  queda(k: 'deja' | 'apunta' | 'pasa' | 'recoge', a: string): void {
    this.sinDejar = '';
    if (this.conRetos) this.di({ k, a });
    this.avisa();
  }

  /** De las visitas a tabernas (`platform/visitas.ts`). Dice si ha podido salir. */
  visitas(m: AVisitas): boolean {
    if (!this.conVisitas) return false;
    this.di(m);
    return true;
  }

  /** De las prácticas contra el grupo de otro (`platform/practicas.ts`). Dice si ha podido salir. */
  practicas(m: APracticas): boolean {
    if (!this.conPracticas) return false;
    this.di(m);
    return true;
  }

  /** De las expediciones con amigos (`platform/compartidas.ts`). Dice si ha podido salir. */
  compartidas(m: ACompartidas): boolean {
    if (!this.conCompartidas) return false;
    this.di(m);
    return true;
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

  /** Le ha retado y no le ha contestado a tiempo: que lo sepa. */
  private tarde(id: string): void {
    tardes.apunta({ k: 'reto', id });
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
      casa: this.casa,
      ...(this.cara ? { cara: this.cara } : {}),
      ...(this.apodo ? { fijo: true } : {}),
      retos: true,
      visitas: true,
      practicas: true,
      gestos: true,
      regalos: true,
      compartidas: true,
      mesa: true,
      aqui: !document.hidden,
      amigos: this.lista.map((x) => x.id),
    });
  }

  /** Hay con quién hablar, o quien pueda llamar. */
  private get hace(): boolean {
    return this.lista.length > 0 || !!this.apodo;
  }

  /** Ha cambiado la lista o el apodo: conectado si hace falta, y con lo de ahora. */
  private cambia(): void {
    if (!this.hace) this.desconecta();
    else if (this.cable?.abierto) this.presenta();
    else this.conecta();
    this.avisa();
  }

  private conecta(ya = false): void {
    if (ya) this.fallos = 0;
    if (this.cable || !this.usos || !this.url || !this.id || !this.hace) return;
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
        this.nada();
        this.aqui.clear();
        const espera = REINTENTOS[Math.min(this.fallos++, REINTENTOS.length - 1)];
        this.vuelve = setTimeout(() => this.conecta(), espera);
        this.avisa();
      },
    });
  }

  /** Sin cable no se sabe nada, ni qué entiende el puente. */
  private nada(): void {
    this.dentro = this.conCarta = this.conRetos = false;
    this.conVisitas = this.conPracticas = this.conCompartidas = false;
  }

  private desconecta(): void {
    clearTimeout(this.vuelve);
    this.cable?.cierra();
    this.cable = null;
    this.nada();
    this.aqui.clear();
    this.pendientes = [];
    this.olvida();
  }

  private recibe(m: DeBuzon): void {
    if (m.k === 'amigos') {
      this.fallos = 0;
      this.dentro = true;
      this.aqui = new Set(m.aqui.map((x) => x.id));
      for (const x of m.aqui) {
        this.renombra(x.id, x.nombre, x.casa);
        this.retrata(x.id, x.cara);
      }
    } else if (m.k === 'amigo') {
      if (!this.esAmigo(m.id)) return;
      if (m.aqui) this.aqui.add(m.id);
      else this.aqui.delete(m.id);
      this.renombra(m.id, m.nombre, m.casa);
      this.retrata(m.id, m.cara);
    } else if (m.k === 'carta') this.carta(m);
    else if (m.k === 'pedida') this.pedida = { codigo: m.codigo, que: m.que };
    else if (m.k === 'retos') {
      this.pendientes = m.hay;
      this.conRetos = true;
    } else if (m.k === 'sinDejar') this.sinDejar = m.a;
    else if (m.k === 'visitas' || m.k === 'invitado' || m.k === 'cerrada') {
      this.conVisitas = true;
      this.onVisitas(m);
    } else if (m.k === 'practicas') {
      this.conPracticas = true;
      this.onPracticas(m);
    } else if (m.k === 'juntosHay' || m.k === 'juntos' || m.k === 'juntosNo') {
      this.conCompartidas = true;
      this.onCompartidas(m);
    } else if (!this.esAmigo(m.de)) return;
    else if (m.k === 'grupo') this.onPracticas(m);
    else if (m.k === 'casa' || m.k === 'sinCasa' || m.k === 'dejado' || m.k === 'invita')
      this.onVisitas(m);
    else if (m.k === 'va' || m.k === 'gesto') return this.onVisitas(m);
    else if (m.k === 'reto') {
      if (this.ocupado || (this.reto && this.reto.de !== m.de)) {
        this.tarde(m.de);
        return this.di({ k: 'no', a: m.de, por: 'ocupado' });
      }
      clearTimeout(this.caduca);
      tardes.quita('reto', m.de);
      this.reto = { de: m.de, nombre: m.nombre || '?', codigo: m.codigo };
      this.caduca = setTimeout(() => {
        this.tarde(m.de);
        this.olvida();
      }, DURA_RETO);
    } else if (m.k === 'retira') {
      if (this.reto?.de !== m.de) return;
      this.tarde(m.de);
      this.olvida();
    } else if (m.k === 'no') this.onNo(m.de, m.por);
    this.avisa();
  }

  /** Su código y sus peticiones, como están ahora en el puente. */
  private carta(m: Extract<DeBuzon, { k: 'carta' }>): void {
    // (Una que venía de camino al borrarlo: ya no va con él.)
    if (!this.apodo) return;
    this.conCarta = true;
    this.fallos = 0;
    if (this.codigo !== m.codigo) {
      this.codigo = m.codigo;
      this.escribe();
    }
    this.esperan = m.esperan;
    this.piden = [];
    for (const q of m.piden)
      // Si ya está en la lista (el otro le había quitado, o no llegó el sí), no hace falta preguntar.
      if (this.esAmigo(q.id)) this.di({ k: 'acepta', a: q.id });
      else if (this.quitados.includes(q.id)) this.di({ k: 'rechaza', a: q.id });
      else this.piden.push(q);
    const nuevos = m.aceptan.filter((q) => !this.esAmigo(q.id));
    for (const q of nuevos) this.guarda(q);
    // (Los que no caben se quedan en el puente, por si hace sitio.)
    const vistos = m.aceptan.filter((q) => this.esAmigo(q.id)).map((q) => q.id);
    if (vistos.length) this.di({ k: 'visto', ids: vistos });
    this.nuevos.push(...this.lista.filter((x) => nuevos.some((q) => q.id === x.id)));
  }

  private renombra(id: string, nombre: string, casa?: string): void {
    const x = this.lista.find((y) => y.id === id);
    if (!x || !nombre) return;
    const n = conCasa({ ...x, nombre }, casa ?? x.casa);
    if (x.nombre === n.nombre && x.casa === n.casa) return;
    this.lista = this.lista.map((y) => (y === x ? n : y));
    this.escribe();
  }

  /** Apunta cómo se le ve ahora. Dice si ha cambiado. (Si su juego no lo manda, vale lo de antes.) */
  private retrata(id: string, cara: Cara | undefined): boolean {
    const x = this.lista.find((y) => y.id === id);
    if (!x || !cara) return false;
    const n = conCara(x, cara);
    if (JSON.stringify(n) === JSON.stringify(x)) return false;
    this.lista = this.lista.map((y) => (y === x ? n : y));
    this.escribe();
    return true;
  }

  // ---------- Lo guardado ----------

  private lee(): void {
    try {
      const g = JSON.parse(localStorage.getItem(GUARDA) ?? 'null') as Partial<Guardado> | null;
      if (typeof g?.llave === 'string') this.llave = g.llave;
      this.lista = (Array.isArray(g?.lista) ? g.lista : [])
        .filter((x) => esId(x?.id))
        .map((x) =>
          conCara(
            conCasa({ id: x.id, nombre: texto(x.nombre) || '?' }, x.casa),
            leeCara({ paloma: x.paloma ?? '', escudo: x.escudo }),
          ),
        )
        .slice(0, MAX_AMIGOS);
      this.apodo = texto(g?.apodo);
      if (!this.apodo) this.piden = [];
      this.codigo = leeFijo(texto(g?.codigo)) ?? '';
      this.invita = repasaInvitacion(g?.invita);
      this.quitados = (Array.isArray(g?.quitados) ? g.quitados : []).filter(esId);
    } catch {
      this.lista = [];
    }
  }

  private escribe(): void {
    try {
      const g: Guardado = {
        llave: this.llave,
        lista: this.lista,
        ...(this.apodo ? { apodo: this.apodo } : {}),
        ...(this.codigo ? { codigo: this.codigo } : {}),
        ...(this.invita ? { invita: this.invita } : {}),
        ...(this.quitados.length ? { quitados: this.quitados } : {}),
      };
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

/** La taberna, solo si dice algo que no diga ya el nombre. */
function conCasa(a: Amigo, casa: unknown): Amigo {
  const n: Amigo = { ...a, casa: texto(casa) };
  if (!n.casa || n.casa === a.nombre) delete n.casa;
  return n;
}
/** Con su paloma (si la ha pintado) y su escudo. */
function conCara(a: Amigo, cara: Cara | undefined): Amigo {
  if (!cara) return a;
  const n: Amigo = { ...a, ...cara };
  if (!cara.paloma) delete n.paloma;
  return n;
}

export const amigos = new Amigos(PUENTE);
