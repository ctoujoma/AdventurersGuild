/**
 * Encontrarse por el puente (`puente/`, en Cloudflare) con un código de cinco letras. Ya juntos, los
 * dos navegadores prueban a hablarse directamente (WebRTC, `online.ts`); si en unos segundos no
 * pueden, siguen por el puente. Para la partida es un `Enlace` más.
 *
 * La sala sigue abierta toda la partida: si a uno se le corta (cambia de app, de wifi a datos…), los
 * dos vuelven a encontrarse en ella y siguen donde estaban, sin perder nada (`hilo.ts`).
 */
import type { DeSala, Pega } from '../../puente/sala';
import { Cable } from './cable';
import { Hilo, type Trozo } from './hilo';
import { Directo, hayOnline, responde, type Enlace, type EstadoEnlace } from './online';
import { deCodigo } from './online-codigo';

/** Dónde está el puente. `VITE_PUENTE` pone otro (el de pruebas); vacío, solo códigos largos. */
export const PUENTE: string =
  import.meta.env.VITE_PUENTE ?? 'wss://jarro-puente.placeholderapps.workers.dev';

/** Lo que se intenta ir directos antes de seguir por el puente, y lo que se buscan direcciones (ms). */
const DIRECTOS = 7000;
const BUSCA = 1500;
/** Entre una llamada al puente y otra (ms). */
const REINTENTA = 1500;
/** Intentos sin haber llegado nunca al puente antes de rendirse. */
const INTENTOS = 4;
/** Segundos sin oír al otro (que habla cada uno) para darlo por cortado. */
const MUDO = 6;
/** Cada cuánto se intenta volver, y cuánto se espera al otro antes de dejarlo (ms). */
const INSISTE = 8000;
export const GRACIA = 120_000;
/** Cambia cuando los dos juegos dejan de entenderse por el puente. */
const HABLA = 2;

/** Con esto, quien espera se saca otro código solo. */
const RENUEVA: readonly Pega[] = ['vacia', 'caduca'];

export type AvisoPuente = 'llamando' | 'espera' | 'juntando' | 'red' | 'version' | Pega;

/** Lo que se dicen los dos juegos para ponerse de acuerdo, y los trozos de la partida. */
type Recado =
  | { via: 'oferta'; c: string; r: string; p?: number }
  | { via: 'respuesta'; c: string | null; r: string; p?: number }
  | { via: 'directo' | 'puente' }
  /** El invitado ha dejado de oír: que quien invita empiece otra vez. */
  | { via: 'otra' }
  | Trozo;

export class PorPuente implements Enlace {
  estado: EstadoEnlace = 'esperando';
  onEstado: (e: EstadoEnlace) => void = () => {};
  onMensaje: (m: unknown) => void = () => {};
  onAviso: () => void = () => {};
  aviso: AvisoPuente = 'llamando';
  /** Por dónde van, ya conectados. */
  via: 'directo' | 'puente' | null = null;
  /** Desde cuándo no se oye al otro (con la partida empezada). */
  cortado: number | null = null;

  /** El código ha cambiado mientras esperaba: el de antes ya no vale. */
  renovado = false;

  private cable: Cable | null = null;
  private llave = '';
  private fallos = 0;
  /** Están los dos en la sala. */
  private juntos = false;
  /** La sala ya no existe: si se corta, no hay dónde volver. */
  private sinSala = false;
  private directo: Directo | null = null;
  /** El intento de ir directos de ahora: lo que llegue de otro no vale. */
  private r = '';
  private dichoDirecto = false;
  private ultima: 'directo' | 'puente' = 'directo';
  private callado = 0;
  private decide: ReturnType<typeof setTimeout> | undefined;
  private vuelve: ReturnType<typeof setTimeout> | undefined;
  private limite: ReturnType<typeof setTimeout> | undefined;
  private insiste: ReturnType<typeof setInterval> | undefined;
  private readonly escucha: ReturnType<typeof setInterval>;
  private readonly hilo = new Hilo(
    (t) => {
      if (this.via === 'directo') this.directo?.envia(t);
      else if (this.via === 'puente') this.di(t);
    },
    (d) => this.onMensaje(d),
  );

  constructor(
    private readonly url: string,
    private readonly yo: 'a' | 'b',
    /** El de la sala (quien invita lo recibe del puente). */
    public codigo = '',
  ) {
    // Se cuentan vueltas y no la hora: al despertar de un sueño, primero se atiende lo que ha llegado.
    this.escucha = setInterval(() => {
      if (this.via && !this.cortado && ++this.callado >= MUDO) this.pierde();
    }, 1000);
    this.llama();
  }

  // ---------- El cable con el puente ----------

  private llama(): void {
    clearTimeout(this.vuelve);
    const ruta = this.codigo ? `/sala/${this.codigo}` : '/nueva';
    this.cable = new Cable(this.url + ruta + (this.llave ? `?llave=${this.llave}` : ''), {
      texto: (s) => {
        try {
          if (s[0] === 's') this.sala(JSON.parse(s.slice(1)) as DeSala);
          else if (s[0] === 'm') void this.recado(JSON.parse(s.slice(1)) as Recado);
        } catch {
          // Algo que no es nuestro: nada.
        }
      },
      corta: () => this.sinCable(),
    });
  }

  private sinCable(): void {
    this.cable = null;
    this.juntos = false;
    if (this.estado === 'roto' || this.sinSala) return;
    if (this.via === 'puente') this.pierde();
    if (!this.llave && ++this.fallos >= INTENTOS) return this.falla('red');
    if (this.estado === 'esperando') {
      this.dejaDirecto();
      this.avisa('llamando');
    }
    this.vuelve = setTimeout(() => this.llama(), REINTENTA);
  }

  private di(m: Recado): void {
    this.cable?.envia(`m${JSON.stringify(m)}`);
  }

  private sala(m: DeSala): void {
    if (m.k === 'sala') {
      this.codigo = m.codigo;
      this.llave = m.llave;
      this.fallos = 0;
      this.onAviso();
    } else if (m.k === 'adios') this.acaba();
    else if (m.k === 'no') {
      if (this.via === 'directo') this.sinSala = true;
      else if (this.yo === 'a' && this.estado === 'esperando' && RENUEVA.includes(m.por)) {
        // Nadie ha llegado a entrar y la sala ya no está: otra, con otro código.
        this.codigo = this.llave = '';
        this.renovado = true;
        this.avisa('llamando');
      } else this.falla(m.por);
    } else if (m.k === 'dentro') {
      this.juntos = true;
      if (this.estado === 'conectado') return this.reinicia();
      this.avisa('juntando');
      if (this.yo === 'a') void this.ofrece();
    } else {
      this.juntos = false;
      if (this.via === 'puente') this.pierde();
      if (this.estado === 'conectado') return;
      this.dejaDirecto();
      this.avisa('espera');
    }
  }

  // ---------- Volver si se corta ----------

  /** La partida estaba en marcha y no se oye al otro. */
  private pierde(): void {
    if (this.estado !== 'conectado') return;
    if (this.sinSala) return this.acaba();
    this.via = null;
    this.dejaDirecto();
    if (this.cortado) return;
    this.cortado = Date.now();
    this.limite = setTimeout(() => this.acaba(), GRACIA);
    this.insiste = setInterval(() => this.reinicia(), INSISTE);
    // Puede ser nuestro cable el que esté muerto sin saberlo.
    this.cable?.late();
    this.onAviso();
    this.reinicia();
  }

  private reinicia(): void {
    if (!this.cortado || !this.juntos || !this.cable?.abierto) return;
    if (this.yo === 'b') this.di({ via: 'otra' });
    else if (this.decide !== undefined) return;
    else if (this.ultima === 'puente') this.elige('puente');
    else void this.ofrece();
  }

  /** Se le oye. */
  private oye(t: Trozo): void {
    this.callado = 0;
    if (this.cortado) {
      this.cortado = null;
      clearTimeout(this.limite);
      clearInterval(this.insiste);
      this.onAviso();
    }
    this.hilo.recibe(t);
  }

  // ---------- Directos, si se puede ----------

  private async ofrece(): Promise<void> {
    this.dejaDirecto();
    this.via = null;
    const r = (this.r = Math.random().toString(36).slice(2));
    if (!hayOnline()) return this.elige('puente');
    this.decide = setTimeout(() => this.elige('puente'), DIRECTOS);
    const d = this.nuevoDirecto();
    try {
      await d.pc.setLocalDescription(await d.pc.createOffer());
      const c = await d.codigo('offer', BUSCA);
      if (this.r === r) this.di({ via: 'oferta', c, r, p: HABLA });
    } catch {
      if (this.r === r) this.elige('puente');
    }
  }

  private nuevoDirecto(): Directo {
    const d = (this.directo = new Directo());
    d.onEstado = (e) => {
      if (this.directo !== d) return;
      if (e === 'roto' && this.via === 'directo') return this.pierde();
      if (e !== 'conectado' || this.via) return;
      if (this.yo === 'a') this.elige('directo');
      else if (this.dichoDirecto) this.conecta('directo');
    };
    d.onMensaje = (m) => {
      if (this.directo !== d) return;
      // Puede llegar antes esto que el «vamos directos» del puente.
      if (!this.via) this.conecta('directo');
      this.oye(m as Trozo);
    };
    return d;
  }

  private dejaDirecto(): void {
    clearTimeout(this.decide);
    this.decide = undefined;
    const d = this.directo;
    this.directo = null;
    this.dichoDirecto = false;
    this.r = '';
    d?.cierra();
  }

  /** Lo decide quien invita, y vale para los dos. */
  private elige(via: 'directo' | 'puente'): void {
    if (this.estado === 'roto') return;
    this.di({ via });
    this.conecta(via);
  }

  private conecta(via: 'directo' | 'puente'): void {
    if (this.estado === 'roto') return;
    this.via = this.ultima = via;
    this.callado = 0;
    if (via === 'puente') this.dejaDirecto();
    clearTimeout(this.decide);
    this.decide = undefined;
    this.hilo.sigue();
    if (this.estado === 'conectado') return;
    this.estado = 'conectado';
    this.onEstado('conectado');
  }

  private async recado(m: Recado): Promise<void> {
    if (!('via' in m)) {
      if (this.via === 'puente') this.oye(m);
    } else if (this.yo === 'b') {
      if (m.via === 'oferta') {
        if (m.p !== HABLA) return this.falla('version');
        this.pierde();
        this.dejaDirecto();
        this.r = m.r;
        const s = hayOnline() ? deCodigo(m.c) : null;
        const c = s && (await responde(this.nuevoDirecto(), s, BUSCA));
        if (this.r === m.r) this.di({ via: 'respuesta', c, r: m.r, p: HABLA });
      } else if (m.via === 'puente') this.conecta('puente');
      else if (m.via === 'directo' && this.via !== 'directo') {
        this.dichoDirecto = true;
        if (this.directo?.estado === 'conectado') this.conecta('directo');
      }
    } else if (m.via === 'otra') {
      if (this.cortado) this.reinicia();
      else this.pierde();
    } else if (m.via === 'respuesta' && m.r === this.r) {
      if (m.p !== HABLA) return this.falla('version');
      const s = m.c ? deCodigo(m.c) : null;
      if (!s || !(await this.directo?.pon(s))) if (this.r === m.r) this.elige('puente');
    }
  }

  // ---------- Lo de `Enlace` ----------

  envia(m: unknown): void {
    if (this.estado === 'conectado') this.hilo.envia(m);
  }

  cierra(): void {
    this.acaba();
  }

  private avisa(a: AvisoPuente): void {
    this.aviso = a;
    this.onAviso();
  }

  /** No se puede seguir, y por qué. */
  private falla(por: AvisoPuente): void {
    this.avisa(por);
    this.acaba();
  }

  private acaba(): void {
    if (this.estado === 'roto') return;
    this.estado = 'roto';
    clearInterval(this.escucha);
    clearInterval(this.insiste);
    clearTimeout(this.limite);
    clearTimeout(this.vuelve);
    this.cable?.envia('adios');
    this.cable?.cierra();
    this.cable = null;
    this.dejaDirecto();
    this.onEstado('roto');
  }
}
