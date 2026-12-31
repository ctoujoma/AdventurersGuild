/**
 * Visitar la taberna de un amigo y que visiten la tuya (`docs/palomar.md`; en el puente, `puente/visitas.ts`).
 *
 * Con El Palomar abierto, este juego deja en el puente una copia de cómo está la taberna (`ui/retrato.ts`),
 * comprimida: la de ahora, sin nada de antes. Así se puede visitar aunque su dueño no esté; si está, el que
 * entra la ve cambiar. Lo que dejan las visitas se recoge del puente y se guarda en este navegador, en el libro.
 */
import type {
  DeVisitas,
  Dentro,
  GestoVisita,
  PorSinCasa,
  PorSinDejar,
  Regalo,
  Suceso,
  Visitante,
} from '../../puente/visitas';
import { GESTOS, MAX_FOTO, UNA_AL_DIA } from '../../puente/visitas';
import { amigos, type Amigo } from './amigos';
import { Cable } from './cable';
import { PUENTE } from './puente';

const GUARDA = 'jarro:visitas';
/** Cada cuánto se deja copia (ms): sin nadie dentro y con alguien mirando. */
export const CADA_COPIA = 5 * 60_000;
export const CADA_MIRA = 8000;
/** Lo que se espera a que contesten al llamar a su puerta (ms). */
const ESPERA = 12_000;
export const MAX_LIBRO = 200;
/** Lo más que ocupa una copia abierta, en letras: nada de una que se infle sin fin. */
const MAX_ABIERTA = 1_500_000;

/** Lo que ha dejado alguien. `cobrada`: su propina ya está en la bolsa, o su regalo, abierto. `visto`: ya se ha leído. */
export type Apunte = Suceso & { cobrada?: true; visto?: true };
interface Guardado {
  libro: Apunte[];
  /** La última vez que un héroe volvió animado (ms). */
  moral?: number;
  /** Hay copia suya en el puente. */
  fuera?: true;
  /** Cuándo mandó el último regalo a cada amigo (ms). */
  regalos?: Record<string, number>;
  /** Y cuándo se contó la última visita a cada uno (ms). */
  idas?: Record<string, number>;
}
/** A qué sala va; `n` cambia cada vez que se le manda, aunque sea la misma. */
export interface Va {
  sala: string;
  n: number;
}
/** El que está en la tuya, y a dónde va. */
export type EnCasa = Dentro & { va?: Va };
/** La visita que se está haciendo. */
export interface Visita {
  amigo: Amigo;
  heroe: Visitante;
  fase: 'llama' | 'dentro' | 'no';
  por?: PorSinCasa | 'rota';
  /** La copia, abierta (el texto de `retratoDe`), y cuándo se hizo. */
  texto: string;
  t: number;
  /** El nivel de su torre, y lo que aún se le puede dejar hoy. */
  nivel: number;
  propina: boolean;
  firma: boolean;
  va?: Va;
}

// ---------- La copia ----------

export async function comprime(texto: string): Promise<string | null> {
  if (typeof CompressionStream === 'undefined') return null;
  const sale = new Blob([texto]).stream().pipeThrough(new CompressionStream('gzip'));
  const bytes = new Uint8Array(await new Response(sale).arrayBuffer());
  let bin = '';
  for (let i = 0; i < bytes.length; i += 8192)
    bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(bin);
}

export async function descomprime(foto: string): Promise<string> {
  const bytes = Uint8Array.from(atob(foto), (c) => c.charCodeAt(0));
  const lee = new Blob([bytes])
    .stream()
    .pipeThrough(new DecompressionStream('gzip'))
    .pipeThrough(new TextDecoderStream())
    .getReader();
  let out = '';
  for (;;) {
    const { done, value } = await lee.read();
    if (done) return out;
    out += value;
    if (out.length > MAX_ABIERTA) {
      void lee.cancel();
      throw new Error('demasiado grande');
    }
  }
}

/** Un regalo sin abrir. */
export type Paquete = Extract<Apunte, { k: 'regalo' }>;
export const sinAbrir = (x: Apunte): x is Paquete => x.k === 'regalo' && !x.cobrada;
/** Eso, o una propina sin recoger: se queda en la cesta, visto o no. */
export const espera = (x: Apunte): boolean => sinAbrir(x) || (x.k === 'propina' && !x.cobrada);

const claveDe = (x: Suceso) => `${x.id}|${x.k}|${x.t}`;
const esApunte = (x: Partial<Apunte> | null): x is Apunte =>
  !!x && !!x.id && !!x.nombre && Number.isFinite(x.t) && !!x.k;

/** Lo que se manda, y de qué objeto del arcón sale, si es una pieza. */
export interface Envio {
  a: string;
  r: Regalo;
  item?: string;
}

export class Visitas {
  /** Quién está ahora en la tuya. */
  dentro: EnCasa[] = [];
  /** La que estás haciendo. */
  visita: Visita | null = null;
  /** Le ha invitado a una jarra quien le recibe, o la suya ha llegado: que lo vean. */
  onBrindis: (de: string, mio: boolean) => void = () => {};
  /** Cómo ha ido lo que se ha querido dejar. */
  onDejado: (que: 'propina' | 'firma', bien: boolean) => void = () => {};
  /** Cómo ha ido el regalo que se ha mandado (sin `por`, no ha llegado), y cuál era. */
  onRegalo: (x: Envio, bien: boolean, por?: PorSinDejar) => void = () => {};
  /** El que se está mandando. (El último sigue en `enviado`: la respuesta puede tardar más de la cuenta.) */
  mandando = false;
  private enviado: Envio | null = null;
  /** Han llegado del puente estas visitas nuevas. */
  onVienen: (n: number) => void = () => {};
  /** Alguien acaba de entrar en la tuya. */
  onLlega: (x: Dentro) => void = () => {};
  /** El que está en la tuya hace un gesto. */
  onGesto: (x: Dentro, que: GestoVisita) => void = () => {};

  private g: Guardado | null = null;
  private readonly oyentes = new Set<() => void>();
  private espera: ReturnType<typeof setTimeout> | undefined;
  private tarda: ReturnType<typeof setTimeout> | undefined;
  private cortado = false;
  private ultima = 0;
  private haciendo = false;
  private vez = 0;

  constructor() {
    // (Otra pestaña del juego ha apuntado algo.)
    globalThis.addEventListener?.('storage', (e) => {
      if (e.key !== GUARDA) return;
      this.g = null;
      this.avisa();
    });
    amigos.onVisitas = (m) => void this.recibe(m);
    amigos.oye(() => {
      if (amigos.conVisitas) return;
      this.cortado = true;
      this.ultima = 0;
      if (this.dentro.length) this.dentro = [];
    });
  }

  oye(f: () => void): () => void {
    this.oyentes.add(f);
    return () => void this.oyentes.delete(f);
  }

  private avisa(): void {
    for (const f of [...this.oyentes]) f();
  }

  // ---------- La tuya ----------

  /** ¿Toca dejar copia? `ya`: al esconder el juego, aunque sea pronto. */
  toca(ya = false): boolean {
    if (!amigos.conVisitas || this.haciendo) return false;
    const hace = Date.now() - this.ultima;
    return hace >= (ya || this.dentro.length ? CADA_MIRA : CADA_COPIA);
  }

  /** Deja la copia de cómo está ahora. */
  async deja(texto: string, nivel: number): Promise<void> {
    this.haciendo = true;
    this.ultima = Date.now();
    try {
      const foto = await comprime(texto);
      if (foto && foto.length <= MAX_FOTO && amigos.visitas({ k: 'casa', foto, nivel }))
        this.apunta({ fuera: true });
    } catch {
      // Este navegador no puede: sin copia, y se le dice a quien venga.
    } finally {
      this.haciendo = false;
    }
  }

  /** Hay algo suyo en el puente que habrá que borrar (también su grupo, `platform/practicas.ts`). */
  hayFuera(): void {
    if (!this.sobra) this.apunta({ fuera: true });
  }

  /** ¿Queda una copia en el puente con la torre desconectada? */
  get sobra(): boolean {
    return !!this.lee().fuera;
  }

  /**
   * Borra la copia del puente, ya desconectado: entra un momento por su cuenta, sin decirle a nadie que
   * está. Si no se llega, se vuelve a probar al abrir el juego.
   */
  async borraCopia(): Promise<void> {
    if (!this.sobra || !PUENTE) return;
    const yo = await amigos.prueba();
    if (!yo) return;
    const dice = (m: object) => cable.envia(JSON.stringify(m));
    const cable: Cable = new Cable(`${PUENTE}/casa/${yo.id}`, {
      abre: () =>
        dice({ k: 'soy', llave: yo.llave, nombre: '', aqui: false, amigos: [], visitas: true }),
      texto: (s) => {
        const k = (JSON.parse(s) as { k?: string }).k;
        // (Cuando ya sabe quién es.)
        if (k === 'amigos') dice({ k: 'cierra' });
        if (k !== 'cerrada') return;
        this.apunta({ fuera: undefined });
        cable.cierra();
      },
      corta: () => {},
    });
    setTimeout(() => cable.cierra(), ESPERA);
  }

  /** Invita a una jarra al que está dentro. */
  invita(a: string): void {
    amigos.visitas({ k: 'invita', a });
  }

  // ---------- El libro ----------

  /** Lo que han dejado, lo último primero. */
  get libro(): readonly Apunte[] {
    return this.lee().libro;
  }
  /** Lo que aún no se ha leído, y las propinas por recoger: la cesta sube llena. */
  get porVer(): number {
    return this.libro.filter((x) => !x.visto || espera(x)).length;
  }
  /** Ya ha leído el libro. */
  visto(): void {
    if (this.libro.some((x) => !x.visto))
      this.apunta({ libro: this.libro.map((x) => ({ ...x, visto: true as const })) });
  }
  /** Se guarda en la bolsa una propina, o se abre un regalo. */
  cobra(x: Apunte): void {
    this.apunta({
      libro: this.libro.map((y) => (claveDe(y) === claveDe(x) ? { ...y, cobrada: true } : y)),
    });
  }

  private recoge(hay: readonly Suceso[]): void {
    if (!hay.length) return;
    const ya = new Set(this.libro.map(claveDe));
    const nuevos = hay.filter((x) => esApunte(x) && !ya.has(claveDe(x)));
    if (nuevos.length) {
      const todo: Apunte[] = [...nuevos, ...this.libro].sort((a, b) => b.t - a.t);
      // (Lo que está sin recoger no se cae por el final.)
      const libro = todo.filter((x, i) => i < MAX_LIBRO || espera(x));
      if (!this.apunta({ libro })) return;
      const vienen = nuevos.filter((x) => x.k === 'vino').length;
      if (vienen) this.onVienen(vienen);
    }
    // Ya guardado aquí: el puente puede olvidarlo.
    amigos.visitas({ k: 'recogidas', t: Math.max(...hay.map((x) => x.t)) });
  }

  /**
   * Lo que consta aquí de lo hecho con amigos, para las partidas de antes de contarlo: las visitas
   * recibidas, los regalos (los que han dado las gracias, y al menos uno por amigo) y si se ha ido a
   * alguna. Es lo menos que ha pasado: el libro no lo guarda todo.
   */
  consta(): { visitas: number; recibidas: number; regalos: number } {
    const { libro, regalos = {}, moral, idas } = this.lee();
    const gracias: Record<string, number> = {};
    for (const x of libro) if (x.k === 'gracias') gracias[x.id] = (gracias[x.id] ?? 0) + 1;
    const quienes = new Set([...Object.keys(regalos), ...Object.keys(gracias)]);
    return {
      visitas: Math.max(moral ? 1 : 0, Object.keys(idas ?? {}).length),
      recibidas: libro.filter((x) => x.k === 'vino').length,
      regalos: [...quienes].reduce((n, a) => n + Math.max(1, gracias[a] ?? 0), 0),
    };
  }

  // ---------- Los regalos ----------

  /** ¿Se le puede mandar otro? (Uno al día por amigo.) */
  tocaRegalo(a: string): boolean {
    return Date.now() - (this.lee().regalos?.[a] ?? 0) >= UNA_AL_DIA;
  }
  /** Le manda un regalo. Hasta que el puente dice que lo tiene, no sale nada de casa. */
  regala(x: Envio): void {
    if (this.mandando || !this.tocaRegalo(x.a)) return;
    if (!amigos.visitas({ k: 'regalo', a: x.a, r: x.r })) return this.onRegalo(x, false);
    this.mandando = true;
    this.enviado = x;
    this.tarda = setTimeout(() => {
      this.mandando = false;
      this.avisa();
      this.onRegalo(x, false);
    }, ESPERA);
    this.avisa();
  }
  private regaloVa(a: string, bien: boolean, por?: PorSinDejar): void {
    const x = this.enviado;
    if (x?.a !== a) return;
    clearTimeout(this.tarda);
    this.mandando = false;
    this.enviado = null;
    if (bien) this.apunta({ regalos: { ...this.lee().regalos, [a]: Date.now() } });
    else this.avisa();
    this.onRegalo(x, bien, por);
  }
  /** Abre el que le han mandado: que lo sepa quien lo mandó. */
  abreRegalo(x: Paquete): void {
    this.cobra(x);
    amigos.visitas({ k: 'gracias', a: x.id, que: x.r.k });
  }

  // ---------- La visita ----------

  entra(amigo: Amigo, heroe: Visitante): void {
    this.sal();
    this.visita = {
      amigo,
      heroe,
      fase: 'llama',
      texto: '',
      t: 0,
      nivel: 1,
      propina: false,
      firma: false,
    };
    this.cortado = false;
    const va = amigos.visitas({ k: 'visita', a: amigo.id, heroe });
    clearTimeout(this.espera);
    if (va) this.espera = setTimeout(() => this.no('fallo'), ESPERA);
    else this.no('fallo');
    this.avisa();
  }

  sal(): void {
    clearTimeout(this.espera);
    if (!this.visita) return;
    if (this.visita.fase !== 'no') amigos.visitas({ k: 'sale' });
    this.visita = null;
    this.avisa();
  }

  /** No se puede (o no se entiende su copia). */
  no(por: Visita['por']): void {
    clearTimeout(this.espera);
    if (!this.visita || (this.visita.fase !== 'llama' && por === 'fallo')) return;
    this.visita = { ...this.visita, fase: 'no', por };
    this.avisa();
  }

  /** El suyo se acerca a una sala, en las dos pantallas. */
  va(sala: string): void {
    if (this.visita?.fase !== 'dentro') return;
    this.visita = { ...this.visita, va: { sala, n: ++this.vez } };
    amigos.visitas({ k: 'va', sala });
    this.avisa();
  }
  /** El suyo hace un gesto: que lo vea quien vive ahí. */
  gesto(que: GestoVisita): void {
    if (this.visita?.fase === 'dentro') amigos.visitas({ k: 'gesto', que });
  }

  propina(n: number): boolean {
    const v = this.visita;
    return !!v?.propina && amigos.visitas({ k: 'propina', a: v.amigo.id, n });
  }
  firma(frase: string): boolean {
    const v = this.visita;
    return !!v?.firma && amigos.visitas({ k: 'firma', a: v.amigo.id, frase });
  }

  /** Se ha ido a ver a un amigo: si cuenta (una al día por amigo, como las que hacen ellos). */
  ida(a: string): boolean {
    const { idas = {} } = this.lee();
    if (Date.now() - (idas[a] ?? 0) < UNA_AL_DIA) return false;
    return this.apunta({ idas: { ...idas, [a]: Date.now() } });
  }
  /** El que vuelve lo hace animado, una vez al día. Dice si toca, y lo apunta. */
  anima(): boolean {
    const ahora = Date.now();
    if (ahora - (this.lee().moral ?? 0) < UNA_AL_DIA) return false;
    return this.apunta({ moral: ahora });
  }

  // ---------- Lo que llega ----------

  private async recibe(m: DeVisitas): Promise<void> {
    if (m.k === 'visitas') {
      const antes = new Map(this.dentro.map((x) => [x.id, x.va]));
      this.dentro = m.dentro
        .filter((x) => amigos.esAmigo(x.id))
        .map((x) => ({ ...x, ...(antes.get(x.id) ? { va: antes.get(x.id)! } : {}) }));
      this.recoge(m.hay);
      for (const x of this.dentro) if (!antes.has(x.id)) this.onLlega(x);
      // Se había cortado con la visita a medias: se vuelve a llamar.
      const v = this.visita;
      if (this.cortado && v?.fase === 'dentro')
        amigos.visitas({ k: 'visita', a: v.amigo.id, heroe: v.heroe });
      this.cortado = false;
    } else if (m.k === 'invitado') {
      if (m.bien) this.onBrindis(m.a, false);
    } else if (m.k === 'va') {
      const va = { sala: m.sala, n: ++this.vez };
      this.dentro = this.dentro.map((x) => (x.id === m.de ? { ...x, va } : x));
    } else if (m.k === 'gesto') {
      const x = this.dentro.find((y) => y.id === m.de);
      if (x && GESTOS.includes(m.que)) this.onGesto(x, m.que);
      return;
    } else if (m.k === 'dejado' && m.que === 'regalo') {
      return this.regaloVa(m.de, m.bien, m.por);
    } else if (m.k !== 'cerrada') {
      if (this.visita?.amigo.id !== m.de) return;
      if (m.k === 'casa') return this.abre(m);
      if (m.k === 'sinCasa') this.no(m.por);
      else if (m.k === 'invita') this.onBrindis(m.de, true);
      else {
        // (Si ya no valía, tampoco vale volver a probar.)
        const que = m.que === 'firma' ? 'firma' : 'propina';
        this.visita = { ...this.visita, [que]: false };
        this.onDejado(que, m.bien);
      }
    }
    this.avisa();
  }

  private async abre(m: Extract<DeVisitas, { k: 'casa' }>): Promise<void> {
    let texto = '';
    try {
      texto = await descomprime(m.foto);
    } catch {
      return this.no('rota');
    }
    // (Mientras se abría ha podido irse, o llegar otra más nueva.)
    const v = this.visita;
    if (v?.amigo.id !== m.de || v.fase === 'no' || m.t < v.t) return;
    clearTimeout(this.espera);
    this.visita = {
      ...v,
      fase: 'dentro',
      texto,
      t: m.t,
      nivel: m.nivel,
      propina: m.propina ?? v.propina,
      firma: m.firma ?? v.firma,
    };
    this.avisa();
  }

  // ---------- Lo guardado ----------

  private lee(): Guardado {
    if (this.g) return this.g;
    try {
      const g = JSON.parse(localStorage.getItem(GUARDA) ?? 'null') as Partial<Guardado> | null;
      this.g = {
        libro: (Array.isArray(g?.libro) ? g.libro : []).filter(esApunte),
        ...(Number.isFinite(g?.moral) ? { moral: g!.moral } : {}),
        ...(g?.fuera ? { fuera: true } : {}),
        ...(g?.regalos && typeof g.regalos === 'object' ? { regalos: g.regalos } : {}),
        ...(g?.idas && typeof g.idas === 'object' ? { idas: g.idas } : {}),
      };
    } catch {
      this.g = { libro: [] };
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

export const visitas = new Visitas();
