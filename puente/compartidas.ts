/**
 * Las expediciones con amigos, en el puente (`buzon.ts`; `docs/palomar.md`). Cada una vive en el buzón de quien
 * invitó: quiénes van, por dónde anda su reloj, lo que se vota y el viaje en un solo texto comprimido que el
 * puente no abre (`src/core/compartida.ts`). Los demás guardan un apunte de dónde está.
 *
 * Antes de salir es una mesa (`mesa`): cada uno va poniendo lo suyo, lo ven los demás al momento, y dice cuándo está
 * listo. Con todos listos, la pone en marcha cualquiera. (Las de un juego de antes, `juntosInvita` y `juntosSi`,
 * salen solas al contestar todos.)
 *
 * El viaje lo pone al día el juego de cualquiera de los que van: sube el texto nuevo diciendo sobre cuál lo ha
 * hecho (`v`) y, si otro se ha adelantado, se le devuelve el bueno. El reloj lo lleva el puente: con todos
 * jugando corre como la taberna a x1; si falta alguien, un día por cada día de verdad.
 */
import type { CableBuzon, Cara, DeBuzon } from './buzon';
import type { Almacen } from './sala';

/**
 * Los segundos de un día de viaje con todos jugando y lo que corre si falta alguien. Son los del juego
 * (`DAY_SECONDS`, `AWAY_DAY_SECONDS`), que el puente no lee: si dejan de coincidir, falla una prueba.
 */
export const DIA_VIVO = 360;
export const LENTO = DIA_VIVO / 86_400;
/** Cuántos héroes caben, en cuántas se puede estar a la vez, y cuántas invitaciones pueden esperarle. */
export const CABEN = 6;
export const MAX_COMPARTIDAS = 3;
const MAX_APUNTES = 12;
/** Lo que espera una invitación, y un viaje que nadie mira (ms). */
export const DURA_INVITA = 2 * 24 * 60 * 60_000;
export const DURA_VIAJE = 45 * 24 * 60 * 60_000;
/** Con todos jugando se sube algo a menudo: si no llega nada en este rato, es que alguno se ha caído (ms). */
export const PULSO = 4 * 60_000;
/** A cuántos se invita a la vez, como mucho. */
export const MAX_INVITADOS = 3;
/** Los sitios que le quedan a uno: a cada uno de los que no han contestado se le guarda uno. */
export const libres = (gente: readonly Pick<Va, 'id' | 'n'>[], id: string): number =>
  gente.reduce((n, x) => (x.id === id ? n : n - (x.n || 1)), CABEN);

/** Lo más que ocupan los héroes de uno y el viaje, en letras. */
export const MAX_PARTE = 20_000;
export const MAX_VIAJE = 80_000;
const MAX_VOTACIONES = 4;
/** De cuántos de los que se unen por el camino se guarda quién los quiere. */
const MAX_UNIDOS = 12;

export interface Votacion {
  clave: string;
  /** Cuándo se abrió (s de viaje). */
  desde: number;
  votos: Record<string, string>;
}
/** Uno de los que van. Su puesto es su sitio en la lista (el primero, quien invitó). */
export interface Va {
  id: string;
  nombre: string;
  casa?: string;
  cara?: Cara;
  /** Cuántos héroes ha puesto, y si ya lo tiene decidido. */
  n: number;
  listo?: boolean;
  /** De qué partida son (en el mismo navegador puede haber otras). */
  partida: string;
  aqui: boolean;
  /** Ya ha recogido lo suyo, o los ha sacado. */
  fuera?: true;
}
/** Como la ve cada juego. */
export interface Vista {
  id: string;
  /** El buzón donde vive. */
  de: string;
  rumbo: string;
  racion: number;
  gente: Va[];
  /** Se prepara entre todos (no la entiende un juego de antes). */
  mesa?: true;
  /** Lo que ha puesto cada uno, mientras nadie haya subido el viaje. */
  partes?: string[];
  /** Cuántas veces se ha guardado: para no quedarse con una más vieja que llegue tarde. */
  c?: number;
  /** Cuántas veces ha cambiado, y el viaje ('' si aún no hay; sin él, el que ya se tiene). */
  v: number;
  viaje?: string;
  /** Han salido. */
  va: boolean;
  /** Los segundos de viaje, ahora, y si corren deprisa. */
  seg: number;
  vivo: boolean;
  votaciones: Votacion[];
  /** Quién quiere en su gremio a los que se unen por el camino (por héroe y jugador). */
  quieren?: Quieren;
}

type Quieren = Record<string, Record<string, boolean>>;
type Parte = { n: number; parte: string; partida: string };
export type ACompartidas =
  /** Abrir la mesa e invitar a unos amigos; quien invita puede cambiar a dónde. */
  | { k: 'juntosMesa'; id: string; a: string[]; rumbo: string; partida: string }
  | { k: 'juntosRumbo'; id: string; en: string; rumbo: string }
  /** Lo que pone cada uno (sin nadie, `parte` vacía), y si ya lo tiene decidido. */
  | ({ k: 'juntosPone'; id: string; en: string; listo: boolean } & Parte)
  /** (De un juego de antes.) Invitar a unos amigos, con los suyos ya elegidos. */
  | ({ k: 'juntosInvita'; id: string; a: string[]; rumbo: string; racion: number } & Parte)
  /** (En las demás, `en`: el buzón donde vive.) Apuntarse; salirse, decir que no o ya recogido. */
  | ({ k: 'juntosSi'; id: string; en: string } & Parte)
  | { k: 'juntosFuera'; id: string; en: string }
  /** Que salgan: cualquiera, si están todos listos; quien invitó, también sin esperar a los que falten. */
  | { k: 'juntosYa'; id: string; en: string }
  | { k: 'juntosVota'; id: string; en: string; clave: string; voto: string }
  /** Uno que se ha unido por el camino: si lo quiere en su gremio o no. */
  | { k: 'juntosQuiere'; id: string; en: string; heroe: string; si: boolean }
  /** El viaje puesto al día sobre el `v` que se tenía, y las votaciones que ya no hacen falta. */
  | {
      k: 'juntosPaso';
      id: string;
      en: string;
      v: number;
      viaje: string;
      cierra: string[];
      llego?: true;
    };
export type DeCompartidas =
  /** Las suyas, al entrar: las que falten ya no existen. */
  | { k: 'juntosHay'; ids: string[]; mesa?: true; tarde?: Tarde[] }
  | { k: 'juntos'; va: Vista }
  /** Esa ya no existe (o no se ha podido). `tarde`: se preparaba, y él no llegó a decir que estaba listo. */
  | { k: 'juntosNo'; id: string; por: PorJuntos; tarde?: Tarde };
/** Una a la que le invitaron y ya no está: salieron sin él, la cancelaron o se pasó el plazo. */
export interface Tarde {
  id: string;
  /** Quién invitaba. */
  de: string;
  rumbo: string;
  por: 'salieron' | 'cancelada' | 'caduca';
}
/** (`caben`: otro ha ocupado antes ese sitio.) */
export type PorJuntos = 'nada' | 'llena' | 'muchas' | 'fallo' | 'caben';
export type RecadoCompartida =
  | { k: 'juntosLlega'; id: string; mesa?: boolean }
  | { k: 'juntosDame'; id: string; aqui: boolean }
  | { k: 'juntosEsta'; aqui: boolean }
  | { k: 'juntosCambia'; va: Vista }
  | { k: 'juntosBorra'; id: string; tarde?: Tarde }
  | Exclude<ACompartidas, { k: 'juntosInvita' | 'juntosMesa' }>;
export interface VueltaCompartida {
  /** Cómo está ahora, o por qué no. */
  juntos?: Vista | PorJuntos;
  /** Al invitarle: está jugando (y su juego lo entiende). */
  esta?: boolean;
}
type Yo = { de: string; nombre: string; casa?: string; cara?: Cara };

/** De cada una en la que está (o le han invitado), dónde vive. */
interface Apunte {
  id: string;
  en: string;
  /** Va (no es una invitación sin contestar). */
  si?: true;
}
interface Guardada {
  id: string;
  rumbo: string;
  racion: number;
  mesa?: true;
  gente: (Va & { parte: string })[];
  c?: number;
  v: number;
  viaje: string;
  /** Han salido; y ya están en casa (el reloj se para). */
  va?: true;
  llego?: true;
  reloj: { seg: number; t: number; vivo: boolean };
  votaciones: Votacion[];
  quieren?: Quieren;
  /** Cuándo se invitó, y lo último que ha hecho un juego. */
  nace: number;
  t: number;
}

const DE_JUNTOS: readonly unknown[] = [
  'juntosMesa',
  'juntosRumbo',
  'juntosPone',
  'juntosInvita',
  'juntosSi',
  'juntosFuera',
  'juntosYa',
  'juntosVota',
  'juntosQuiere',
  'juntosPaso',
];
export const deCompartida = (m: { k: string }): m is RecadoCompartida => m.k.startsWith('juntos');
export const esDeCompartidas = (m: { k?: unknown }): m is ACompartidas => DE_JUNTOS.includes(m?.k);
const di = (m: DeBuzon): string => JSON.stringify(m);
const clave = (x: unknown): x is string => typeof x === 'string' && /^[\w-]{1,40}$/.test(x);
const entero = (x: unknown, min: number, max: number): x is number =>
  Number.isInteger(x) && (x as number) >= min && (x as number) <= max;
const cabe = (x: unknown, max: number): x is string =>
  typeof x === 'string' && !!x && x.length <= max;
const buenaParte = (m: Parte, max = CABEN - 1) =>
  entero(m.n, 1, max) && cabe(m.parte, MAX_PARTE) && clave(m.partida);
const buenRumbo = (x: unknown): x is string => typeof x === 'string' && /^[a-z]{1,12}$/.test(x);
const listos = (d: Guardada) => d.gente.every((x) => x.listo);
/** Las que se le guardan hasta que vuelva. */
const MAX_TARDE = 5;
const caja = (id: string) => `juntos:${id}`;

export class Compartidas {
  constructor(
    private readonly cables: () => CableBuzon[],
    /** A otro buzón; si no se llega, falla. */
    private readonly otro: (id: string, m: Yo & RecadoCompartida) => Promise<VueltaCompartida>,
    private readonly almacen: Almacen,
    private readonly ahora: () => number,
    private readonly alarma: () => Promise<void>,
  ) {}

  // ---------- Lo que hace su juego ----------

  async mensaje(c: CableBuzon, yo: Yo, m: ACompartidas): Promise<void> {
    if (!clave(m.id)) return;
    if (m.k === 'juntosInvita' || m.k === 'juntosMesa') return this.invita(c, yo, m);
    const en = m.en;
    if (!(await this.apuntes()).some((x) => x.id === m.id && x.en === en)) return;
    let r: VueltaCompartida;
    try {
      r = en === yo.de ? await this.enCasa(yo, m) : await this.otro(en, { ...yo, ...m });
    } catch {
      return c.send(di({ k: 'juntosNo', id: m.id, por: 'fallo' }));
    }
    if (m.k === 'juntosFuera') await this.olvida(m.id);
    if (r.juntos && typeof r.juntos !== 'string') {
      if (m.k === 'juntosSi' || (m.k === 'juntosPone' && m.listo))
        await this.apunta({ id: m.id, en, si: true });
      return this.cuenta(r.juntos, c);
    }
    if (r.juntos) c.send(di({ k: 'juntosNo', id: m.id, por: r.juntos }));
    if (r.juntos === 'nada') await this.olvida(m.id);
  }

  private async invita(
    c: CableBuzon,
    yo: Yo,
    m: Extract<ACompartidas, { k: 'juntosInvita' | 'juntosMesa' }>,
  ): Promise<void> {
    const no = (por: PorJuntos) => c.send(di({ k: 'juntosNo', id: m.id, por }));
    if (!Array.isArray(m.a) || new Set(m.a).size !== m.a.length) return;
    if (!entero(m.a.length, 1, MAX_INVITADOS) || !buenRumbo(m.rumbo) || !clave(m.partida)) return;
    const mesa = m.k === 'juntosMesa';
    if (!mesa && !(buenaParte(m, CABEN - m.a.length) && entero(m.racion, 1, 30))) return;
    if (!m.a.every((x) => x !== yo.de && c.ficha!.amigos.includes(x))) return;
    if ((await this.apuntes()).filter((x) => x.si).length >= MAX_COMPARTIDAS) return no('muchas');
    if (await this.almacen.get(caja(m.id))) return;
    // Con los que se pueda. (A quien no, el juego lo echa en falta y lo dice.)
    const van: { id: string; aqui: boolean }[] = [];
    let por: PorJuntos = 'fallo';
    for (const a of m.a) {
      try {
        const r = await this.otro(a, { ...yo, k: 'juntosLlega', id: m.id, mesa });
        if (r.juntos) por = r.juntos as PorJuntos;
        else van.push({ id: a, aqui: !!r.esta });
      } catch {
        // No se ha llegado a él.
      }
    }
    if (!van.length) return no(por);
    const t = this.ahora();
    const { de: id, nombre, casa, cara } = yo;
    const pone = mesa ? { n: 0, parte: '' } : { n: m.n, parte: m.parte, listo: true };
    const d: Guardada = {
      id: m.id,
      rumbo: m.rumbo,
      // (En la mesa cada uno lleva las suyas.)
      racion: mesa ? 0 : m.racion,
      ...(mesa ? { mesa } : {}),
      gente: [
        { id, nombre, casa, cara, ...pone, partida: m.partida, aqui: true },
        // (Su nombre se sabe cuando conteste: hasta entonces lo pone quien invita, de su lista.)
        ...van.map((x) => ({ ...x, nombre: '', n: 0, partida: '', parte: '' })),
      ],
      v: 0,
      viaje: '',
      reloj: { seg: 0, t, vivo: false },
      votaciones: [],
      nace: t,
      t,
    };
    await this.apunta({ id: m.id, en: id, si: true });
    await this.almacen.put('juntosCasa', [...(await this.enEsta()), m.id]);
    await this.guarda(d);
    // Que la vean los invitados (a quien esté, le llega ya).
    const va = this.vista(d);
    await Promise.all(
      van.map((x) => this.otro(x.id, { ...yo, k: 'juntosCambia', va }).catch(() => {})),
    );
    this.cuenta(this.vista(d));
  }

  // ---------- En el buzón donde vive ----------

  /** Lo que hace uno de los que van (él mismo, si es el que invitó). */
  private async enCasa(
    yo: Yo,
    m: Extract<RecadoCompartida, { en: string }> | { k: 'juntosDame'; id: string; aqui: boolean },
  ): Promise<VueltaCompartida> {
    const d = await this.lee(m.id);
    const suyo = d?.gente.find((x) => x.id === yo.de);
    if (!d || !suyo || suyo.fuera) return { juntos: 'nada' };
    const t = this.ahora();
    Object.assign(suyo, { nombre: yo.nombre || suyo.nombre, casa: yo.casa, cara: yo.cara });
    if (m.k === 'juntosDame') suyo.aqui = m.aqui;
    else suyo.aqui = true;

    if (m.k === 'juntosFuera') {
      // Antes de salir: sin quien invitó, o si se queda solo, no hay viaje.
      if (!d.va) {
        const quedan = d.gente.filter((x) => x !== suyo);
        if (suyo === d.gente[0] || quedan.length < 2) {
          await this.borra(d, yo, 'cancelada');
          return {};
        }
        d.gente = quedan;
        if (!d.mesa && listos(d)) this.zarpa(d);
        await this.guarda(d);
        await this.reparte(d, yo);
        return {};
      }
      // (Si se va a medio viaje, ya no entra en el sorteo de nadie.)
      if (!d.llego) for (const x of Object.values(d.quieren ?? {})) x[yo.de] = false;
      suyo.fuera = true;
      suyo.parte = '';
      if (d.gente.every((x) => x.fuera)) {
        await this.borra(d, yo);
        return {};
      }
    } else if (m.k === 'juntosSi' || m.k === 'juntosPone') {
      const si = m.k === 'juntosSi';
      if (d.va || (si && suyo.listo)) return { juntos: this.vista(d) };
      const nadie = !si && !m.listo && m.n === 0 && m.parte === '' && clave(m.partida);
      if (!nadie && !buenaParte(m)) return { juntos: 'fallo' };
      if (m.n > libres(d.gente, yo.de)) return { juntos: si ? 'llena' : 'caben' };
      const listo = si || m.listo === true;
      Object.assign(suyo, { n: m.n, parte: m.parte, partida: m.partida, listo });
      if (!d.mesa && listos(d)) this.zarpa(d);
    } else if (m.k === 'juntosRumbo') {
      if (d.va || !d.mesa || suyo !== d.gente[0] || !buenRumbo(m.rumbo) || m.rumbo === d.rumbo)
        return { juntos: this.vista(d) };
      // Dijeron que sí a otro sitio: que lo vuelvan a decir.
      d.rumbo = m.rumbo;
      for (const x of d.gente) x.listo = false;
    } else if (m.k === 'juntosYa') {
      const puede = !d.va && suyo.listo && (listos(d) || suyo === d.gente[0]);
      if (!puede || !(await this.conLosQueHay(d, yo))) return { juntos: this.vista(d) };
    } else if (m.k === 'juntosVota') {
      if (!d.va || d.llego || !clave(m.clave) || !clave(m.voto)) return {};
      let x = d.votaciones.find((y) => y.clave === m.clave);
      if (!x) {
        if (d.votaciones.length >= MAX_VOTACIONES) return {};
        d.votaciones.push((x = { clave: m.clave, desde: this.seg(d), votos: {} }));
      }
      x.votos[yo.de] = m.voto;
    } else if (m.k === 'juntosQuiere') {
      // (Ya en casa no se cambia: el sorteo tiene que salir igual en todos los juegos.)
      if (!d.va || d.llego || !clave(m.heroe) || typeof m.si !== 'boolean') return {};
      const q = (d.quieren ??= {});
      if (!Object.hasOwn(q, m.heroe) && Object.keys(q).length >= MAX_UNIDOS) return {};
      q[m.heroe] = { ...q[m.heroe], [yo.de]: m.si };
    } else if (m.k === 'juntosPaso') {
      // Otro se ha adelantado (o no vale): aquí está el bueno.
      if (!d.va || m.v !== d.v || !cabe(m.viaje, MAX_VIAJE)) return { juntos: this.vista(d) };
      d.v++;
      d.viaje = m.viaje;
      for (const x of d.gente) x.parte = '';
      const cierra = Array.isArray(m.cierra) ? m.cierra : [];
      d.votaciones = d.votaciones.filter((x) => !cierra.includes(x.clave));
      if (m.llego === true) {
        d.llego = true;
        d.votaciones = [];
      }
    }
    this.pon(d);
    d.t = t;
    await this.guarda(d);
    await this.reparte(d, yo);
    // (A quien ha subido el viaje no se le devuelve el suyo.)
    const { viaje, ...sin } = this.vista(d);
    return { juntos: m.k === 'juntosPaso' ? sin : { ...sin, viaje } };
  }

  private zarpa(d: Guardada): void {
    d.va = true;
    d.t = this.ahora();
    d.reloj = { seg: 0, t: d.t, vivo: false };
    this.pon(d);
  }
  /** Salen los que estén listos; a los demás se les quita la invitación. Falso si no está quien invitó, o nadie más. */
  private async conLosQueHay(d: Guardada, yo: Yo): Promise<boolean> {
    const van = d.gente.filter((x) => x.listo);
    if (van.length < 2 || van[0] !== d.gente[0]) return false;
    const sin = d.gente.filter((x) => !x.listo);
    d.gente = van;
    this.zarpa(d);
    await this.despide(d, sin, yo, 'salieron');
    return true;
  }
  /** Para esos ya no existe. (`por`: se preparaba; a quien no estaba listo se le cuenta qué ha sido de ella.) */
  private async despide(d: Guardada, xs: readonly Va[], yo: Yo, por?: Tarde['por']): Promise<void> {
    const { id, rumbo } = d;
    const de = d.gente[0]!.id;
    const tarde = por && { id, de, rumbo, por };
    await Promise.all(
      xs.map((x) =>
        this.otro(x.id, {
          ...yo,
          de,
          k: 'juntosBorra',
          id,
          ...(tarde && !x.listo ? { tarde } : {}),
        }).catch(() => {}),
      ),
    );
  }

  /** Los segundos de viaje, ahora. */
  private seg(d: Guardada): number {
    const { seg, t, vivo } = d.reloj;
    const pasa = Math.max(0, this.ahora() - t);
    if (!d.va || d.llego) return seg;
    const corre = vivo ? Math.min(pasa, Math.max(0, d.t + PULSO - t)) : 0;
    return seg + corre / 1000 + ((pasa - corre) / 1000) * LENTO;
  }

  /** Apunta el reloj con quién hay ahora. */
  private pon(d: Guardada): void {
    const van = d.gente.filter((x) => !x.fuera);
    d.reloj = {
      seg: this.seg(d),
      t: this.ahora(),
      vivo: !!d.va && !d.llego && van.every((x) => x.aqui),
    };
  }

  private vista(d: Guardada): Vista {
    return {
      id: d.id,
      de: d.gente[0]!.id,
      rumbo: d.rumbo,
      racion: d.racion,
      ...(d.mesa ? { mesa: d.mesa } : {}),
      c: d.c ?? 0,
      gente: d.gente.map((x) => {
        const y: Omit<typeof x, 'parte'> & { parte?: string } = { ...x };
        delete y.parte;
        return y;
      }),
      ...(d.viaje ? {} : { partes: d.gente.map((x) => x.parte) }),
      v: d.v,
      viaje: d.viaje,
      va: !!d.va,
      seg: this.seg(d),
      vivo: d.reloj.vivo,
      votaciones: d.votaciones,
      ...(d.quieren ? { quieren: d.quieren } : {}),
    };
  }

  /** Se la cuenta a los demás que estén jugando. (`yo`: quien la ha cambiado; a él se le contesta.) */
  private async reparte(d: Guardada, yo: Yo): Promise<void> {
    const va = this.vista(d);
    const duena = d.gente[0]!;
    if (yo.de !== duena.id) this.cuenta(va);
    await Promise.all(
      d.gente
        .slice(1)
        .filter((x) => x.id !== yo.de && x.aqui && !x.fuera)
        .map((x) =>
          this.otro(x.id, { ...yo, de: duena.id, k: 'juntosCambia', va }).catch(() => {}),
        ),
    );
  }

  private async borra(d: Guardada, yo: Yo, por?: Tarde['por']): Promise<void> {
    await this.almacen.put(caja(d.id), null);
    await this.almacen.put(
      'juntosCasa',
      (await this.enEsta()).filter((x) => x !== d.id),
    );
    await this.olvida(d.id);
    const duena = d.gente[0]!.id;
    if (yo.de !== duena) this.aSuyos({ k: 'juntosNo', id: d.id, por: 'nada' });
    const demas = d.gente.slice(1).filter((x) => x.id !== yo.de && !x.fuera);
    await this.despide(d, demas, yo, por);
  }

  // ---------- De otro buzón ----------

  async deOtro(m: Yo & RecadoCompartida): Promise<VueltaCompartida> {
    if (m.k === 'juntosLlega') {
      const xs = await this.apuntes();
      if (xs.length >= MAX_APUNTES) return { juntos: 'llena' };
      await this.apunta({ id: m.id, en: m.de });
      const entiende = (f: CableBuzon['ficha']) => f?.compartidas && (f.mesa || !m.mesa);
      return { esta: this.cables().some((c) => entiende(c.ficha) && c.ficha!.aqui) };
    }
    if (m.k === 'juntosCambia' || m.k === 'juntosBorra') {
      const id = m.k === 'juntosCambia' ? m.va.id : m.id;
      if (!(await this.apuntes()).some((x) => x.id === id && x.en === m.de)) return {};
      if (m.k === 'juntosCambia') this.cuenta(m.va);
      else {
        await this.olvida(id);
        const { tarde } = m;
        this.aSuyos({ k: 'juntosNo', id, por: 'nada', ...(tarde ? { tarde } : {}) });
        // Si no está, se le cuenta cuando vuelva.
        if (tarde && !this.cables().some((c) => c.ficha?.mesa)) {
          const xs = await this.tardes();
          await this.almacen.put('juntosTarde', [...xs, tarde].slice(-MAX_TARDE));
        }
      }
      return {};
    }
    if (m.k === 'juntosEsta') {
      for (const d of await this.suyas()) await this.presencia(d, m.de, m.aqui);
      return {};
    }
    return this.enCasa(m, m);
  }

  // ---------- Quién está ----------

  private async presencia(d: Guardada, id: string, aqui: boolean): Promise<void> {
    const x = d.gente.find((y) => y.id === id);
    if (!x || x.fuera || x.aqui === aqui) return;
    // (El reloj, hasta aquí, con los que estaban.)
    this.pon(d);
    x.aqui = aqui;
    this.pon(d);
    if (aqui) d.t = this.ahora();
    await this.guarda(d);
    // (También a quien vuelve: su reloj ha ido a otro paso.)
    await this.reparte(d, { de: '', nombre: x.nombre });
  }

  /** Ha cambiado si está jugando: lo saben sus viajes. */
  async esta(yo: Yo, aqui: boolean): Promise<void> {
    const xs = await this.apuntes();
    for (const d of await this.suyas()) await this.presencia(d, yo.de, aqui);
    const casas = [...new Set(xs.filter((x) => x.en !== yo.de).map((x) => x.en))];
    await Promise.all(
      casas.map((en) => this.otro(en, { ...yo, k: 'juntosEsta', aqui }).catch(() => {})),
    );
  }

  /** Al entrar o cambiar su lista: las suyas, como están. */
  async entra(c: CableBuzon, yo: Yo, aqui: boolean): Promise<void> {
    const vistas: Vista[] = [];
    const ids: string[] = [];
    const { amigos } = c.ficha!;
    for (const x of await this.apuntes()) {
      try {
        const m = { k: 'juntosDame', id: x.id, aqui } as const;
        const { juntos } =
          x.en === yo.de ? await this.enCasa(yo, m) : await this.otro(x.en, { ...yo, ...m });
        const va = juntos && typeof juntos !== 'string' ? juntos : null;
        const mio = va?.gente.find((y) => y.id === yo.de);
        // Una invitación de quien no está en su lista: que no.
        if (va && x.en !== yo.de && !mio?.n && !amigos.includes(x.en))
          await this.otro(x.en, { ...yo, k: 'juntosFuera', id: x.id, en: x.en });
        else if (va) {
          ids.push(x.id);
          // (Un juego de antes no la entiende: cuando se ponga al día.)
          if (!va.mesa || c.ficha!.mesa) vistas.push(va);
          continue;
        }
        await this.olvida(x.id);
      } catch {
        // No se ha llegado: sigue ahí.
        ids.push(x.id);
      }
    }
    // (Una vez: el juego las guarda. Y solo de los que tiene en su lista.)
    const tardes = c.ficha!.mesa ? await this.tardes() : [];
    if (tardes.length) await this.almacen.put('juntosTarde', []);
    const tarde = tardes.filter((x) => amigos.includes(x.de));
    c.send(di({ k: 'juntosHay', ids, mesa: true, ...(tarde.length ? { tarde } : {}) }));
    for (const va of vistas) c.send(di({ k: 'juntos', va }));
  }

  /** Se va del puente: sale de todas, y las que viven aquí se acaban. */
  async deja(yo: Yo): Promise<void> {
    for (const x of await this.apuntes())
      if (x.en !== yo.de)
        await this.otro(x.en, { ...yo, k: 'juntosFuera', id: x.id, en: x.en }).catch(() => {});
    for (const d of await this.suyas()) await this.borra(d, { de: '', nombre: '' });
  }

  // ---------- Lo guardado ----------

  /** Los ids de las que viven aquí (aunque él ya haya recogido lo suyo). */
  private async enEsta(): Promise<string[]> {
    return (await this.almacen.get<string[]>('juntosCasa')) ?? [];
  }
  private async apuntes(): Promise<Apunte[]> {
    return (await this.almacen.get<Apunte[]>('juntos')) ?? [];
  }
  private async tardes(): Promise<Tarde[]> {
    return (await this.almacen.get<Tarde[]>('juntosTarde')) ?? [];
  }
  private async apunta(x: Apunte): Promise<void> {
    const xs = (await this.apuntes()).filter((y) => y.id !== x.id);
    await this.almacen.put('juntos', [...xs, x]);
  }
  private async olvida(id: string): Promise<void> {
    const xs = await this.apuntes();
    if (xs.some((x) => x.id === id))
      await this.almacen.put(
        'juntos',
        xs.filter((x) => x.id !== id),
      );
  }

  private async lee(id: string): Promise<Guardada | null> {
    const d = (await this.almacen.get<Guardada | null>(caja(id))) ?? null;
    // (En las de un juego de antes, poner a alguien es decir que sí.)
    if (d && !d.mesa) for (const x of d.gente) x.listo = x.n > 0;
    return d;
  }
  private async guarda(d: Guardada): Promise<void> {
    d.c = (d.c ?? 0) + 1;
    await this.almacen.put(caja(d.id), d);
    await this.alarma();
  }
  /** Las que viven en este buzón. */
  private async suyas(): Promise<Guardada[]> {
    const xs = await Promise.all((await this.enEsta()).map((id) => this.lee(id)));
    return xs.filter((d) => !!d);
  }

  private hasta = (d: Guardada) => (d.va ? d.t + DURA_VIAJE : d.nace + DURA_INVITA);
  async plazos(): Promise<number[]> {
    return (await this.suyas()).map(this.hasta);
  }
  async repasa(): Promise<void> {
    const yo = { de: '', nombre: '' };
    for (const d of await this.suyas()) {
      if (this.hasta(d) > this.ahora()) continue;
      // Una invitación que se acaba: salen los que estén listos.
      if (d.va || !(await this.conLosQueHay(d, yo))) {
        await this.borra(d, yo, d.va ? undefined : 'caduca');
        continue;
      }
      await this.guarda(d);
      await this.reparte(d, yo);
    }
  }

  // ---------- A sus ventanas ----------

  private cuenta(v: Vista, quien?: CableBuzon): void {
    for (const c of this.cables()) {
      if (!c.ficha?.compartidas || (v.mesa && !c.ficha.mesa)) continue;
      // (Una invitación de quien no tiene en su lista, no.)
      const va = c.id === v.de || v.gente.find((x) => x.id === c.id)?.n;
      if (!va && !c.ficha.amigos.includes(v.de)) continue;
      // (Otra ventana suya no tiene el viaje que ha subido esta: que lo pida al entrar.)
      if (quien && c.clave !== quien.clave && v.viaje === undefined) continue;
      c.send(di({ k: 'juntos', va: v }));
    }
  }
  private aSuyos(m: DeCompartidas): void {
    for (const c of this.cables()) if (c.ficha?.compartidas) c.send(di(m));
  }
}
