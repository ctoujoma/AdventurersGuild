/**
 * Lo que el juego le pide a la red (`docs/online.md`): hablar con otro jugador por conexión directa
 * (WebRTC). Aquí, pasándose dos códigos largos, sin servidor nuestro; con uno de cinco letras,
 * `puente.ts`, que usa esta misma conexión. El resto del juego solo ve `Enlace`.
 *
 * Para saber cómo se le ve desde fuera, cada navegador pregunta a un servidor STUN público (solo ve
 * la dirección, nada de la partida). Sin TURN (que cuesta dinero): si las dos redes son muy
 * cerradas, no conecta, y hay que decirlo.
 */
import {
  aCodigo,
  cuentaSitios,
  deCodigo,
  hazSdp,
  leeSdp,
  lineaSitio,
  type Senas,
} from './online-codigo';

const STUN = ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'];
/** Lo más que se espera a que el navegador encuentre sus direcciones (ms). */
const BUSCA = 4000;
/** Cada cuánto se vuelve a llamar mientras no conecta (ms): menos de lo que tarda en cansarse. */
const REINTENTA = 12000;

export type EstadoEnlace = 'esperando' | 'conectado' | 'roto';

/** Un canal con el otro jugador: ordenado y sin pérdidas. */
export interface Enlace {
  readonly estado: EstadoEnlace;
  envia(m: unknown): void;
  cierra(): void;
  onEstado: (e: EstadoEnlace) => void;
  onMensaje: (m: unknown) => void;
  /** Se ha dejado de oír al otro y se intenta volver: desde cuándo (`Date.now`). */
  readonly cortado?: number | null;
}

/** El que llega: `Enlace` y, el de quien invita, dónde poner la respuesta. */
export interface Invitacion {
  /** El código para mandar al otro. */
  codigo: string;
  enlace: Enlace;
}
export interface InvitacionAbierta extends Invitacion {
  /** Pone la respuesta del otro; false si el código no vale. */
  responde(codigo: string): Promise<boolean>;
  /** Lo que hay para encontrarse, por si no conecta. */
  datos(): DatosConexion;
}

type Sitios = ReturnType<typeof cuentaSitios>;
export interface DatosConexion {
  aqui: Sitios;
  alli: Sitios;
  estado: string;
}

export const hayOnline = (): boolean => typeof RTCPeerConnection !== 'undefined';

/**
 * En la misma wifi, los navegadores esconden la dirección de casa tras un nombre que muchas redes no
 * saben encontrar. Solo la enseñan a la página que tiene permiso para el micrófono: se pide, no se
 * escucha nada y se suelta en cuanto está el código (`f`). `false`: no ha dado permiso (`f` va igual).
 */
export async function aLaVista<T>(f: () => Promise<T>): Promise<[T, boolean]> {
  let voz: MediaStream | null = null;
  try {
    voz = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    // Sin permiso o sin micrófono: como siempre.
  }
  try {
    return [await f(), !!voz];
  } finally {
    voz?.getTracks().forEach((x) => x.stop());
  }
}

/** La conexión directa (la usan los códigos largos y, con código de sala, `puente.ts`). */
export class Directo implements Enlace {
  estado: EstadoEnlace = 'esperando';
  onEstado: (e: EstadoEnlace) => void = () => {};
  onMensaje: (m: unknown) => void = () => {};
  readonly pc = new RTCPeerConnection({ iceServers: [{ urls: STUN }] });
  /** El mismo canal por los dos lados (`negotiated`): no hay que esperar a que lo abra uno. */
  private readonly canal = this.pc.createDataChannel('jarro', { negotiated: true, id: 1 });
  private reloj: ReturnType<typeof setInterval> | undefined;
  private vez = 0;

  constructor() {
    this.canal.onopen = () => this.pasa('conectado');
    this.canal.onclose = () => this.pasa('roto');
    this.canal.onmessage = (e) => {
      try {
        this.onMensaje(JSON.parse(String(e.data)));
      } catch {
        // Algo que no es nuestro: nada.
      }
    };
    // Conectado y luego sin noticias mucho rato: el navegador lo da por perdido.
    this.pc.onconnectionstatechange = () => {
      if (this.estado === 'conectado' && this.pc.connectionState === 'failed') this.pasa('roto');
    };
  }

  private pasa(e: EstadoEnlace): void {
    if (this.estado === e || this.estado === 'roto') return;
    this.estado = e;
    if (e !== 'esperando') clearInterval(this.reloj);
    this.onEstado(e);
  }

  envia(m: unknown): void {
    if (this.canal.readyState === 'open') this.canal.send(JSON.stringify(m));
  }

  cierra(): void {
    this.pasa('roto');
    clearInterval(this.reloj);
    this.canal.close();
    this.pc.close();
  }

  /**
   * Mientras se espera la respuesta, la puerta que la operadora ha abierto para este código se cierra
   * si no sale nada por ella, y en datos móviles el navegador deja de cuidarla a los 2 minutos. Con
   * una respuesta provisional de nadie (la de verdad la cambia luego) sigue llamando y no se cierra.
   */
  async sujeta(): Promise<void> {
    const s = leeSdp('offer', this.pc.localDescription?.sdp ?? '');
    const fuera = s?.sitios.filter((x) => x.tipo === 'srflx').slice(0, 2) ?? [];
    if (!fuera.length) return;
    const nadie: Senas = {
      tipo: 'answer',
      ufrag: 'nadie000',
      pwd: 'nadie000nadie000nadie000',
      huella: [...crypto.getRandomValues(new Uint8Array(32))],
      // A nuestra propia dirección de fuera: sale por la puerta sin molestar a nadie.
      sitios: fuera,
    };
    try {
      await this.pc.setRemoteDescription({ type: 'pranswer', sdp: hazSdp(nadie) });
      if (this.pc.signalingState === 'have-remote-pranswer') this.busca(nadie);
    } catch {
      // Un navegador sin respuestas provisionales: como antes.
    }
  }

  /** El código con lo nuestro, cuando el navegador ya sabe sus direcciones. */
  async codigo(tipo: Senas['tipo'], tope = BUSCA): Promise<string> {
    await new Promise<void>((ok) => {
      if (this.pc.iceGatheringState === 'complete') return ok();
      const t = setTimeout(ok, tope);
      this.pc.addEventListener('icegatheringstatechange', () => {
        if (this.pc.iceGatheringState !== 'complete') return;
        clearTimeout(t);
        ok();
      });
    });
    const s = leeSdp(tipo, this.pc.localDescription?.sdp ?? '');
    if (!s) throw new Error('El navegador no ha dado sus señas');
    return aCodigo(s);
  }

  /** Quien invita: la respuesta del otro. */
  async pon(s: Senas): Promise<boolean> {
    if (s.tipo !== 'answer') return false;
    try {
      await this.pc.setRemoteDescription({ type: 'answer', sdp: hazSdp(s) });
    } catch {
      return false;
    }
    this.busca(s);
    return true;
  }

  /**
   * Por dónde se encuentra al otro. A los 15 s sin respuesta el navegador deja de llamar, y si se le
   * repite la misma dirección no hace caso: cada vez va con otra `generation`, que cuenta como nueva.
   * Así se sigue llamando (y la puerta de este lado, abierta) lo que tarden en pasarse el código.
   */
  busca(s: Senas): void {
    clearInterval(this.reloj);
    const prueba = () => {
      this.vez++;
      s.sitios.forEach((x, i) => {
        const candidate = `${lineaSitio(x, i)} generation ${this.vez}`;
        void this.pc.addIceCandidate({ candidate, sdpMid: '0', sdpMLineIndex: 0 }).catch(() => {
          // Una dirección que este navegador no entiende: quedan las demás.
        });
      });
    };
    prueba();
    this.reloj = setInterval(prueba, REINTENTA);
  }
}

/** Acepta la oferta de otro: el código de la respuesta (null si no se puede). */
export async function responde(d: Directo, s: Senas, tope?: number): Promise<string | null> {
  try {
    await d.pc.setRemoteDescription({ type: 'offer', sdp: hazSdp(s) });
    await d.pc.setLocalDescription(await d.pc.createAnswer());
    const mio = await d.codigo('answer', tope);
    d.busca(s);
    return mio;
  } catch {
    d.cierra();
    return null;
  }
}

/** Crea una invitación: su código, para mandárselo a un amigo. */
export async function invita(): Promise<InvitacionAbierta> {
  const d = new Directo();
  await d.pc.setLocalDescription(await d.pc.createOffer());
  let puesta = false;
  let alli = cuentaSitios([]);
  const codigo = await d.codigo('offer');
  await d.sujeta();
  return {
    codigo,
    enlace: d,
    async responde(codigo) {
      const s = deCodigo(codigo);
      if (!s || s.tipo !== 'answer') return false;
      if (puesta) return true;
      puesta = true;
      if (!(await d.pon(s))) {
        puesta = false;
        return false;
      }
      alli = cuentaSitios(s.sitios);
      return true;
    },
    datos: () => ({
      aqui: cuentaSitios(leeSdp('offer', d.pc.localDescription?.sdp ?? '')?.sitios ?? []),
      alli,
      estado: d.pc.iceConnectionState,
    }),
  };
}

/** Acepta la invitación de otro: la respuesta que hay que devolverle (null si no vale). */
export async function acepta(codigo: string): Promise<Invitacion | null> {
  const s = deCodigo(codigo);
  if (!s || s.tipo !== 'offer') return null;
  const d = new Directo();
  const mio = await responde(d, s);
  return mio ? { codigo: mio, enlace: d } : null;
}
