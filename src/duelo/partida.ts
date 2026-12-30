/**
 * Una partida de duelos con otro jugador, de principio a fin: se saludan, eligen equipo, pelean y
 * se apunta quién va ganando (al mejor de tres). Solo sabe de mensajes (`Enlace`): le da igual que
 * al otro lado haya un amigo o el rival de prácticas (`practica`), que puede ser el grupo de un amigo que no
 * está (`practicaContra`). Una pelea ya jugada se vuelve a ver con `Repeticion`.
 */
import { SEMILLA_PAJA } from '../art/heroes/paja';
import {
  Duelo,
  EQUIPO_SERIE,
  NIVEL_DUELO,
  Maquina,
  equipoValido,
  otroBando,
  type Bando,
  type Elegido,
  type Equipo,
  type OrdenDuelo,
} from '../core/duelo';
import { Sincro, type MsgPaso } from '../core/duelo-sincro';
import { conFichas, nivelMedio } from '../core/duelo-ficha';
import { CLASS_NAMES } from '../data/labels';
import { t } from '../textos';
import { esId } from '../../puente/codigo';
import type { Pelea } from './pelea-guardada';
import { Conductor } from './tacticas';
import type { GrupoDuelo } from './grupo';
import type { Enlace, EstadoEnlace } from '../platform/online';

/** Rondas que hay que ganar. */
export const GANA_CON = 2;
/** Segundos de pausa al empezar, para elegir blancos (sin «Auto», decidido en el rework). */
export const PREVIA = 15;
/** Lo que se ve quieto antes de empezar una repetición (s). */
const MIRA = 1;
const PASO = 100;
/** Lo que se puede llevar de retraso para luego correr (ms): lo demás se pierde. */
const ATRASO = 400;

export type Fase = 'saluda' | 'sala' | 'pelea' | 'fin' | 'roto';

type Msg =
  | { k: 'hola'; v: string; nombre: string; id?: string | null }
  /** Quiere que os guardéis como amigos (o ya te tiene). */
  | { k: 'amigo' }
  | { k: 'listo'; equipo: Equipo; n: string; real: boolean }
  | { k: 'modo'; real: boolean }
  | { k: 'ping' | 'pong'; t: number }
  | MsgPaso;

/** Lo que mueve una pelea paso a paso: los dos ordenadores a la vez, o una guardada. */
type Motor = Pick<Sincro, 'duelo' | 'esperando' | 'distinto' | 'pide' | 'recibe' | 'avanza'>;

interface Listo {
  equipo: Equipo;
  n: string;
  real: boolean;
}

/** Desde aquí, la conexión se nota (ms de ida y vuelta). */
export const LENTA = 400;

export class Partida {
  fase: Fase = 'saluda';
  otro = '';
  /** Quién es en el puente (`platform/amigos.ts`); null: no se puede guardar. */
  otroId: string | null = null;
  /** Quién ha dicho de guardarse como amigos: con los dos, hecho. */
  readonly amigar = { yo: false, el: false };
  /** El otro lleva otra versión del juego: podrían no ver la misma pelea. */
  otraVersion = false;
  marcador: Record<Bando, number> = { a: 0, b: 0 };
  /** Quién ha ganado las que hacían falta (hasta que empieza otra). */
  campeon: Bando | null = null;
  ronda = 0;
  /** Con las fichas de verdad (nivel, rasgos y equipo) o todos igualados: lo elige quien invita. */
  real = true;
  sincro: Motor | null = null;
  /** Lo que queda de la pausa del principio (s). */
  previa = 0;
  /** Lo que tarda un mensaje en ir y volver (ms). */
  ms: number | null = null;
  onCambio: () => void = () => {};
  /** Contra el juego, no contra otra persona. */
  practica = false;
  /** Solo se mira: ya se jugó. */
  readonly mira: boolean = false;
  /** Rondas que hay que ganar. */
  ganaCon = GANA_CON;
  /** Lo que se ha ordenado en esta ronda (practicando), para poder repetirla. */
  ordenes: Pelea['o'] = [];
  /** De donde ha salido esta ronda. */
  montada: Omit<Pelea, 'o' | 'fin'> | null = null;
  private listos: Record<Bando, Listo | null> = { a: null, b: null };
  private ultimo = 0;
  private debe = 0;
  private sondeo = 0;

  constructor(
    private readonly enlace: Enlace,
    readonly yo: Bando,
    readonly nombre: string,
    private readonly version: string,
    private readonly id: string | null = null,
  ) {
    enlace.onMensaje = (m) => this.recibe(m as Msg);
    enlace.onEstado = (e) => this.estado(e);
    if (enlace.estado !== 'esperando') this.estado(enlace.estado);
  }

  get rival(): Bando {
    return otroBando(this.yo);
  }

  get duelo(): Duelo | null {
    return this.sincro?.duelo ?? null;
  }

  /** El modo de la próxima ronda (solo quien invita, y mientras no haya dicho que está listo). */
  ponModo(real: boolean): void {
    if (this.yo !== 'a' || this.listos.a) return;
    this.real = real;
    this.enlace.envia({ k: 'modo', real } satisfies Msg);
    this.onCambio();
  }

  /** Se ha cortado y se intenta volver: desde cuándo (`Date.now`). */
  get cortado(): number | null {
    return this.enlace.cortado ?? null;
  }

  amiga(): void {
    if (this.amigar.yo) return;
    this.amigar.yo = true;
    this.enlace.envia({ k: 'amigo' } satisfies Msg);
    this.onCambio();
  }

  /** Lo que lleva el otro, cuando ya está listo. */
  get equipoRival(): Equipo | null {
    return this.listos[this.rival]?.equipo ?? null;
  }

  estaListo(b: Bando): boolean {
    return !!this.listos[b];
  }

  /** Con este equipo, a pelear (cuando el otro también quiera). */
  listo(equipo: Equipo): void {
    if (this.listos[this.yo] || this.fase === 'pelea' || this.fase === 'roto') return;
    const l: Listo = { equipo, real: this.real, n: Math.random().toString(36).slice(2, 10) };
    this.listos[this.yo] = l;
    this.enlace.envia({ k: 'listo', ...l } satisfies Msg);
    this.empieza();
    this.onCambio();
  }

  pide(o: OrdenDuelo): void {
    if (this.fase === 'pelea') this.sincro?.pide(o);
  }

  sal(): void {
    this.enlace.cierra();
  }

  /** Lo que ha pasado del paso de ahora (0–1): para que la escena no vaya a saltos. */
  get entre(): number {
    return this.sincro?.esperando || this.previa > 0 ? 0 : Math.min(1, this.debe / PASO);
  }

  /** Avanza lo que toque hasta `ahora` (ms). Se llama a menudo, y al llegar cada mensaje. */
  mueve(ahora: number): void {
    const dt = Math.max(0, ahora - (this.ultimo || ahora));
    this.ultimo = ahora;
    const oye = this.fase !== 'roto' && this.fase !== 'saluda' && !this.cortado;
    if (oye && ahora - this.sondeo > 1000) {
      this.sondeo = ahora;
      this.enlace.envia({ k: 'ping', t: ahora } satisfies Msg);
    }
    const s = this.sincro;
    if (this.fase !== 'pelea' || !s) return;
    if (this.previa > 0) {
      this.previa = Math.max(0, this.previa - dt / 1000);
      return;
    }
    this.debe = Math.min(ATRASO, this.debe + dt);
    while (this.debe >= PASO && s.avanza()) this.debe -= PASO;
    if (s.duelo.fin) this.acaba(s.duelo);
  }

  private estado(e: EstadoEnlace): void {
    if (e === 'conectado')
      this.enlace.envia({
        k: 'hola',
        v: this.version,
        nombre: this.nombre,
        id: this.id,
      } satisfies Msg);
    else if (e === 'roto') this.fase = 'roto';
    this.onCambio();
  }

  private recibe(m: Msg): void {
    switch (m?.k) {
      case 'hola':
        this.otro = String(m.nombre).trim().slice(0, 20) || '?';
        this.otraVersion = m.v !== this.version;
        this.otroId = esId(m.id) && m.id !== this.id ? m.id : null;
        if (this.fase === 'saluda') this.fase = 'sala';
        if (this.yo === 'a') this.enlace.envia({ k: 'modo', real: this.real } satisfies Msg);
        this.onCambio();
        return;
      case 'listo': {
        const equipo = equipoValido(m.equipo);
        if (!equipo || this.listos[this.rival]) return;
        if (this.yo === 'b') this.real = m.real === true;
        this.listos[this.rival] = { equipo, n: String(m.n).slice(0, 20), real: m.real === true };
        this.empieza();
        this.onCambio();
        return;
      }
      case 'modo':
        if (this.yo === 'b') this.real = m.real === true;
        this.onCambio();
        return;
      case 'amigo':
        this.amigar.el = true;
        this.onCambio();
        return;
      case 'paso':
        this.sincro?.recibe(m);
        // Con la pestaña detrás de otra, el reloj del navegador va a tirones: empujan los mensajes.
        this.mueve(performance.now());
        return;
      case 'ping':
        this.enlace.envia({ k: 'pong', t: m.t } satisfies Msg);
        return;
      case 'pong':
        if (typeof m.t === 'number') this.ms = Math.max(0, Math.round(performance.now() - m.t));
        return;
    }
  }

  /** Si los dos están listos, empieza la ronda: la semilla sale de un número de cada uno. */
  private empieza(): void {
    const { a, b } = this.listos;
    if (!a || !b || this.fase === 'pelea') return;
    this.listos = { a: null, b: null };
    if (this.campeon) {
      this.campeon = null;
      this.marcador = { a: 0, b: 0 };
    }
    this.ronda++;
    this.montada = { semilla: `${a.n}:${b.n}`, a: a.equipo, b: b.equipo, real: a.real };
    this.sincro = new Sincro(this.monta(this.montada), this.yo, this.ronda, (m) =>
      this.enlace.envia(m),
    );
    this.previa = PREVIA;
    this.debe = 0;
    this.fase = 'pelea';
  }

  private monta({ semilla, a, b, real }: Omit<Pelea, 'o' | 'fin'>): Duelo {
    const d = new Duelo(semilla, a, b, real);
    this.ordenes = [];
    if (!this.practica) return d;
    const ordena = d.ordena.bind(d);
    d.ordena = (k, o) => {
      this.ordenes.push([d.step, k, o]);
      return ordena(k, o);
    };
    return d;
  }

  private acaba(d: Duelo): void {
    this.fase = 'fin';
    const g = d.fin!.gana;
    if (g && ++this.marcador[g] >= this.ganaCon) this.campeon = g;
    this.onCambio();
  }
}

/** Un cable entre dos partidas del mismo ordenador (para practicar y para las pruebas). */
export function cable(): [Enlace, Enlace] {
  const nuevo = (): Enlace => ({
    estado: 'conectado',
    envia: () => {},
    cierra: () => {},
    onEstado: () => {},
    onMensaje: () => {},
  });
  const [x, y] = [nuevo(), nuevo()];
  const une = (de: Enlace, a: Enlace) => {
    de.envia = (m) => queueMicrotask(() => a.onMensaje(JSON.parse(JSON.stringify(m))));
    de.cierra = () => queueMicrotask(() => a.onEstado('roto'));
  };
  une(x, y);
  une(y, x);
  return [x, y];
}

/** El que juega solo al otro lado. */
interface Lleva {
  piensa(d: Duelo): OrdenDuelo[];
}

/** Otra partida igual al otro lado, que juega sola: `equipo`, en cuanto ve el tuyo; `lleva`, uno por ronda. */
function sola(
  nombre: string,
  rival: string,
  version: string,
  equipo: (tuyo: Equipo, ronda: number) => Equipo,
  lleva: () => Lleva,
): Partida {
  const [mio, suyo] = cable();
  const el = new Partida(suyo, 'b', rival, version);
  let quien: Lleva | null = null;
  let paso = -1;
  el.onCambio = () => {
    const tuyo = el.equipoRival;
    if (tuyo && !el.estaListo('b') && (el.fase === 'sala' || el.fase === 'fin'))
      el.listo(equipo(tuyo, el.ronda));
    if (el.fase === 'pelea') quien = lleva();
  };
  const yo = new Partida(mio, 'a', nombre, version);
  yo.practica = true;
  const reloj = setInterval(() => {
    if (el.fase === 'roto') return clearInterval(reloj);
    el.mueve(performance.now());
    const d = el.duelo;
    if (!d || !quien || d.fin || d.step === paso) return;
    paso = d.step;
    for (const o of quien.piensa(d)) el.pide(o);
  }, 50);
  return yo;
}

/** Los muñecos: el equipo de serie, con cuerpo de paja y el nombre de su clase (solo cambia cómo se ven). */
export const munecos = (n: number): Elegido[] =>
  EQUIPO_SERIE.slice(0, n).map((e, i) => {
    // (Maga y clériga; el explorador, él: «Exploradora» no cabe en su tarjeta del móvil.)
    const sex = i === 1 || i === 2 ? 'f' : 'm';
    const name = t('duelo.muneco', { clase: CLASS_NAMES[e.cls][sex] });
    return { ...e, quien: { id: `muneco-${i}`, name, sex, seed: `${SEMILLA_PAJA}-${i}` } };
  });

/** Practicar con el muñeco de paja: otros tantos como los tuyos, y de su nivel. */
export const practica = (nombre: string, rival: string, version: string): Partida =>
  sola(
    nombre,
    rival,
    version,
    (tuyo, ronda) => {
      const niveles = tuyo.heroes.flatMap((h) => (h.ficha ? [h.ficha.lvl] : []));
      const suyos = munecos(tuyo.heroes.length);
      return {
        semilla: `maquina-${ronda}`,
        heroes: conFichas(suyos, null, nivelMedio(niveles, NIVEL_DUELO)),
      };
    },
    () => new Maquina('b', String(Math.random())),
  );

/** Practicar contra el grupo de un amigo que no está: una pelea, y lo llevan las tácticas de sus héroes. */
export function practicaContra(
  nombre: string,
  rival: string,
  version: string,
  { equipo, tacticas }: GrupoDuelo,
): Partida {
  const p = sola(
    nombre,
    rival,
    version,
    () => equipo,
    () => new Conductor('b', String(Math.random()), tacticas),
  );
  p.ganaCon = 1;
  return p;
}

/** Una pelea ya jugada, para verla: nadie manda nada. `yo`: de qué lado se mira. */
export class Repeticion extends Partida {
  override readonly mira = true;

  constructor({ semilla, a, b, real, o }: Pelea, yo: Bando, nombre: string, otro: string) {
    super({ ...cable()[0], envia: () => {}, cierra: () => {} }, yo, nombre, '');
    this.otro = otro;
    this.practica = true;
    this.ganaCon = 1;
    this.ronda = 1;
    this.real = real;
    const duelo = new Duelo(semilla, a, b, real);
    let i = 0;
    this.sincro = {
      duelo,
      esperando: false,
      distinto: null,
      pide: () => {},
      recibe: () => {},
      avanza: () => {
        if (duelo.fin) return false;
        for (; i < o.length && o[i]![0] <= duelo.step; i++) duelo.ordena(o[i]![1], o[i]![2]);
        if (!duelo.fin) duelo.tick();
        return true;
      },
    };
    this.previa = MIRA;
    this.fase = 'pelea';
  }

  /** (Lo que mueve una pelea es lo mismo; aquí no hay a quién preguntar.) */
  override pide(): void {}
}
