/**
 * Encontrarse por el puente (`puente/`, en Cloudflare) con un código de cinco letras. Ya juntos, los
 * dos navegadores prueban a hablarse directamente (WebRTC, `online.ts`); si en unos segundos no
 * pueden, siguen por el puente. Para la partida es un `Enlace` más.
 *
 * Mientras no han empezado, si a uno se le corta (el móvil duerme la página) vuelve solo a su sitio.
 */
import type { DeSala, Pega } from '../../puente/sala';
import { Directo, hayOnline, responde, type Enlace, type EstadoEnlace } from './online';
import { deCodigo } from './online-codigo';

/** Dónde está el puente. `VITE_PUENTE` pone otro (el de pruebas); vacío, solo códigos largos. */
export const PUENTE: string =
  import.meta.env.VITE_PUENTE ?? 'wss://jarro-puente.placeholderapps.workers.dev';

/** Lo que se intenta ir directos antes de seguir por el puente, y lo que se buscan direcciones (ms). */
const DIRECTOS = 7000;
const BUSCA = 1500;
/** Cada cuánto se dice «sigo aquí», cuánto se espera la respuesta y entre un intento y otro (ms). */
const LATIDO = 25000;
const CALLADO = 4000;
const REINTENTA = 1500;
/** Intentos sin haber llegado nunca al puente antes de rendirse. */
const INTENTOS = 4;

export type AvisoPuente = 'llamando' | 'espera' | 'juntando' | 'red' | Pega;

/** Lo que se dicen los dos juegos para ponerse de acuerdo; `d`: ya es de la partida. */
type Recado =
  | { via: 'oferta'; c: string; r: string }
  | { via: 'respuesta'; c: string | null; r: string }
  | { via: 'directo' | 'puente' }
  | { d: unknown };

export class PorPuente implements Enlace {
  estado: EstadoEnlace = 'esperando';
  onEstado: (e: EstadoEnlace) => void = () => {};
  onMensaje: (m: unknown) => void = () => {};
  onAviso: () => void = () => {};
  aviso: AvisoPuente = 'llamando';
  /** Por dónde van, ya conectados. */
  via: 'directo' | 'puente' | null = null;

  private ws: WebSocket | null = null;
  private llave = '';
  private fallos = 0;
  private directo: Directo | null = null;
  /** El intento de ir directos de ahora: lo que llegue de otro no vale. */
  private r = '';
  private dichoDirecto = false;
  private decide: ReturnType<typeof setTimeout> | undefined;
  private vuelve: ReturnType<typeof setTimeout> | undefined;
  private mudo: ReturnType<typeof setTimeout> | undefined;
  private readonly latido: ReturnType<typeof setInterval>;
  private readonly alVolver = () => {
    if (!document.hidden) this.late();
  };

  constructor(
    private readonly url: string,
    private readonly yo: 'a' | 'b',
    /** El de la sala (quien invita lo recibe del puente). */
    public codigo = '',
  ) {
    this.latido = setInterval(() => this.late(), LATIDO);
    document.addEventListener('visibilitychange', this.alVolver);
    this.llama();
  }

  // ---------- El cable con el puente ----------

  private llama(): void {
    clearTimeout(this.vuelve);
    clearTimeout(this.mudo);
    this.mudo = undefined;
    const ruta = this.codigo ? `/sala/${this.codigo}` : '/nueva';
    const ws = new WebSocket(this.url + ruta + (this.llave ? `?llave=${this.llave}` : ''));
    this.ws = ws;
    ws.onmessage = (e) => {
      if (this.ws !== ws) return;
      const s = String(e.data);
      clearTimeout(this.mudo);
      this.mudo = undefined;
      try {
        if (s[0] === 's') this.sala(JSON.parse(s.slice(1)) as DeSala);
        else if (s[0] === 'm') void this.recado(JSON.parse(s.slice(1)) as Recado);
      } catch {
        // Algo que no es nuestro: nada.
      }
    };
    ws.onclose = () => {
      if (this.ws === ws) this.cortado();
    };
  }

  private cortado(): void {
    this.ws = null;
    if (this.estado === 'roto' || this.via === 'directo') return;
    if (this.via === 'puente') return this.acaba();
    if (!this.llave && ++this.fallos >= INTENTOS) return this.falla('red');
    this.avisa('llamando');
    this.vuelve = setTimeout(() => this.llama(), REINTENTA);
  }

  /** «Sigo aquí»: si no contestan, el cable está muerto aunque no lo parezca. */
  private late(): void {
    const ws = this.ws;
    if (ws?.readyState !== WebSocket.OPEN || this.mudo) return;
    ws.send('ping');
    this.mudo = setTimeout(() => {
      if (this.ws !== ws) return;
      ws.onclose = null;
      ws.close();
      this.cortado();
    }, CALLADO);
  }

  private di(m: Recado): void {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(`m${JSON.stringify(m)}`);
  }

  private sala(m: DeSala): void {
    if (m.k === 'sala') {
      this.codigo = m.codigo;
      this.llave = m.llave;
      this.onAviso();
    } else if (m.k === 'no') this.falla(m.por);
    else if (this.via === 'directo') return;
    else if (m.k === 'dentro') {
      if (this.via) return;
      this.avisa('juntando');
      if (this.yo === 'a') void this.ofrece();
    } else if (this.via || m.k === 'adios') this.acaba();
    else {
      this.dejaDirecto();
      this.avisa('espera');
    }
  }

  // ---------- Directos, si se puede ----------

  private async ofrece(): Promise<void> {
    this.dejaDirecto();
    const r = (this.r = Math.random().toString(36).slice(2));
    this.decide = setTimeout(() => this.elige('puente'), DIRECTOS);
    if (!hayOnline()) return this.elige('puente');
    const d = this.nuevoDirecto();
    try {
      await d.pc.setLocalDescription(await d.pc.createOffer());
      const c = await d.codigo('offer', BUSCA);
      if (this.r === r) this.di({ via: 'oferta', c, r });
    } catch {
      if (this.r === r) this.elige('puente');
    }
  }

  private nuevoDirecto(): Directo {
    const d = (this.directo = new Directo());
    d.onEstado = (e) => {
      if (this.directo !== d) return;
      if (e === 'roto' && this.via === 'directo') this.acaba();
      if (e !== 'conectado' || this.via) return;
      if (this.yo === 'a') this.elige('directo');
      else if (this.dichoDirecto) this.conecta('directo');
    };
    d.onMensaje = (m) => {
      if (this.directo !== d) return;
      // Puede llegar antes esto que el «vamos directos» del puente.
      if (!this.via) this.conecta('directo');
      this.onMensaje(m);
    };
    return d;
  }

  private dejaDirecto(): void {
    clearTimeout(this.decide);
    const d = this.directo;
    this.directo = null;
    this.dichoDirecto = false;
    this.r = '';
    d?.cierra();
  }

  /** Lo decide quien invita, y vale para los dos. */
  private elige(via: 'directo' | 'puente'): void {
    if (this.via || this.estado === 'roto') return;
    this.di({ via });
    this.conecta(via);
  }

  private conecta(via: 'directo' | 'puente'): void {
    if (this.via) return;
    this.via = via;
    if (via === 'puente') this.dejaDirecto();
    else {
      clearTimeout(this.decide);
      // El puente ya no hace falta (un momento más, a que llegue lo último).
      if (this.yo === 'a') setTimeout(() => this.cuelga(), 2000);
    }
    this.estado = 'conectado';
    this.onEstado('conectado');
  }

  private async recado(m: Recado): Promise<void> {
    if ('d' in m) {
      if (this.via === 'puente') this.onMensaje(m.d);
      return;
    }
    if (this.via) return;
    if (m.via === 'oferta' && this.yo === 'b') {
      this.dejaDirecto();
      this.r = m.r;
      const s = hayOnline() ? deCodigo(m.c) : null;
      const c = s && (await responde(this.nuevoDirecto(), s, BUSCA));
      if (this.r === m.r) this.di({ via: 'respuesta', c, r: m.r });
    } else if (m.via === 'respuesta' && this.yo === 'a' && m.r === this.r) {
      const s = m.c ? deCodigo(m.c) : null;
      if (!s || !(await this.directo?.pon(s))) this.elige('puente');
    } else if (m.via === 'puente' && this.yo === 'b') this.conecta('puente');
    else if (m.via === 'directo' && this.yo === 'b') {
      this.dichoDirecto = true;
      if (this.directo?.estado === 'conectado') this.conecta('directo');
    }
  }

  // ---------- Lo de `Enlace` ----------

  envia(m: unknown): void {
    if (this.via === 'directo') this.directo?.envia(m);
    else if (this.via === 'puente') this.di({ d: m });
  }

  cierra(): void {
    this.acaba();
  }

  private avisa(a: AvisoPuente): void {
    this.aviso = a;
    this.onAviso();
  }

  /** No se puede seguir, y por qué. */
  private falla(por: Pega | 'red'): void {
    this.avisa(por);
    this.acaba();
  }

  private cuelga(): void {
    const ws = this.ws;
    this.ws = null;
    if (ws?.readyState === WebSocket.OPEN) ws.send('adios');
    ws?.close();
  }

  private acaba(): void {
    if (this.estado === 'roto') return;
    this.estado = 'roto';
    clearInterval(this.latido);
    clearTimeout(this.vuelve);
    clearTimeout(this.mudo);
    document.removeEventListener('visibilitychange', this.alVolver);
    this.cuelga();
    this.dejaDirecto();
    this.onEstado('roto');
  }
}
