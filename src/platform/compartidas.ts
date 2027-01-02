/**
 * Las expediciones con amigos, en cada juego (`docs/palomar.md`; en el puente, `puente/compartidas.ts`; el viaje,
 * `core/compartida.ts`). Aquí están las suyas como las cuenta el puente, su reloj y lo que se vota. De los que
 * estén jugando, el primero va poniendo el viaje al día; si tarda, el siguiente. Lo que toca hacer en la partida
 * (que salgan, que vuelvan) lo dice `toca`, y lo hace la pantalla.
 */
import {
  CABEN,
  LENTO,
  MAX_COMPARTIDAS,
  MAX_PARTE,
  MAX_VIAJE,
  type DeCompartidas,
  type PorJuntos,
  type Va,
  type Vista,
} from '../../puente/compartidas';
import {
  aporta,
  avanza,
  escribeViaje,
  leeAporta,
  leeViaje,
  marcaActitud,
  sale,
  sortea,
  type Aporta,
  type SeVa,
  type Viaje,
} from '../core/compartida';
import { HEADINGS, HOUR } from '../core/expedition';
import type { Actitud, Compartida, ExpLine, GameState, Heading } from '../core/model';
import { hashString } from '../core/rng';
import { t } from '../textos';
import { amigos } from './amigos';
import { tardes } from './tardes';
import { comprime, descomprime } from './visitas';

const GUARDA = 'jarro:compartidas';
/** Lo que se espera a que ponga el viaje al día quien va antes, y a que conteste el puente (ms). */
const TURNO = 6000;
const ESPERA = 10_000;
/** A tiempo real, si el viaje lleva este rato sin que nadie lo ponga al día, es que no había nadie jugando (ms). */
const NADIE = 10 * 60_000;

const enLista = (xs: string[]): string => t('general.lista', { xs });

/** Lo que pone uno de su despensa (y la actitud que prefiere). */
export type Lleva = Required<Pick<Aporta, 'raciones' | 'pociones'>> & Pick<Aporta, 'actitud'>;

/** Una de las suyas (o una invitación). */
export interface Mia {
  id: string;
  vista: Omit<Vista, 'viaje' | 'partes'>;
  /** Antes de salir: lo que ha puesto cada uno, en el orden de `vista.gente` (null: nada aún). */
  mesa: (Aporta | null)[];
  /** El viaje, ya abierto; null si aún no han salido. */
  viaje: Viaje | null;
  /** Ha llegado algo que este juego no entiende (es de otra versión). */
  rota?: true;
}
interface Dentro extends Mia {
  /** Cuándo llegó la vista (ms). */
  t: number;
  /** Los textos de los que sale `mesa`: solo se abren los que cambian. */
  textos: string[];
  /** Lo que se está subiendo: sobre cuál, y cuándo. */
  sube?: { v: number; viaje: Viaje; t: number };
  /** Desde cuándo está por poner al día. */
  falta?: number;
}

/** Lo que hay que hacer en la partida. */
export type Toca =
  | { que: 'va'; id: string; con: string }
  /** (`cambio`: ya no vale que dijera que estaba listo, porque quien invita ha cambiado a dónde van.) */
  | { que: 'suelta'; id: string; con: string; va: boolean; por?: PorJuntos | 'cambio' }
  | { que: 'recoge'; id: string; viaje: Viaje; puesto: number; de: number; van: SeVa[] };

/** De qué partida son los suyos: en el mismo navegador puede haber otras. */
export const partidaDe = (s: GameState): string => hashString(s.seed).toString(36);

export class Compartidas {
  private readonly mias = new Map<string, Dentro>();
  /** Las que el puente dice que existen (null: aún no se sabe), y por qué no ha podido ser alguna. */
  private hay: Set<string> | null = null;
  private readonly porque = new Map<string, PorJuntos>();
  /** ¿Entiende el puente lo de prepararlas entre todos? */
  private conMesa = false;
  /** En las que acaba de decir que está listo (y cuándo), y en las que se ha desdicho. */
  private readonly entra = new Map<string, number>();
  private readonly desdice = new Set<string>();
  /** Lo que se pone va en orden: nada llega después de decir que está listo. */
  private manda: Promise<unknown> = Promise.resolve();
  private readonly saliendo = new Set<string>();
  /** La actitud que acaba de marcar en cada viaje, hasta que esté en él. */
  private readonly marca = new Map<string, Actitud>();
  /** Los que se espera que estén en cada una, antes de salir. */
  private readonly pedidos = new Map<string, string[]>();
  private readonly oyentes = new Set<() => void>();
  private cola: Promise<void> = Promise.resolve();
  private reloj: ReturnType<typeof setInterval> | undefined;
  /** Cuántas líneas del diario se han contado ya, de cada una. */
  private contado: Record<string, number> | null = null;
  /** Esos ya no van (han dicho que no, o no se les ha podido invitar). */
  onSin: (m: Mia, nombres: string[]) => void = () => {};
  /** Ha pasado algo (líneas nuevas del diario) en una de las suyas. `luego`: mientras no miraba. */
  onPasa: (m: Mia, lineas: ExpLine[], luego: boolean) => void = () => {};

  constructor() {
    amigos.onCompartidas = (m) => {
      this.cola = this.cola.then(() => this.recibe(m)).catch(() => {});
    };
    amigos.oye(() => {
      // Sin puente no se sabe qué ha sido de ellas.
      if (amigos.conCompartidas || !this.hay) return;
      this.hay = null;
      this.entra.clear();
      this.saliendo.clear();
      for (const m of this.mias.values()) delete m.sube;
      this.avisa();
    });
  }

  oye(f: () => void): () => void {
    this.oyentes.add(f);
    return () => void this.oyentes.delete(f);
  }
  private avisa(): void {
    for (const f of [...this.oyentes]) f();
  }

  // ---------- Lo que hay ----------

  /** Suyas y de esta partida, y las invitaciones (las de fuera primero). */
  de(s: GameState): Mia[] {
    const p = partidaDe(s);
    return [...this.mias.values()].filter((m) => {
      const yo = this.yo(m);
      return yo && !yo.fuera && !this.saliendo.has(m.id) && (!yo.partida || yo.partida === p);
    });
  }
  una(id: string): Mia | undefined {
    return this.mias.get(id);
  }
  yo(m: Mia): Va | undefined {
    return m.vista.gente.find((x) => x.id === amigos.id);
  }
  /** Los demás. */
  otros(m: Mia): Va[] {
    return m.vista.gente.filter((x) => x.id !== amigos.id);
  }
  nombre(x: Va): string {
    return amigos.lista.find((a) => a.id === x.id)?.nombre ?? (x.nombre || '?');
  }
  /** Los nombres de los demás, o de esos. (De quien no ha contestado y no es amigo suyo no se sabe.) */
  con(m: Mia, xs: readonly Va[] = this.otros(m)): string {
    return enLista(xs.map((x) => this.nombre(x)).filter((x) => x !== '?')) || '?';
  }
  /** Los segundos de viaje, ahora. (Sin conexión, los que llevaba.) */
  seg(m: Mia): number {
    const d = m as Dentro;
    const pasa = this.hay ? Math.max(0, Date.now() - d.t) / 1000 : 0;
    const corre = d.vista.va && !d.viaje?.e.llego ? pasa : 0;
    return d.vista.seg + corre * (d.vista.vivo ? 1 : LENTO);
  }
  get conectadas(): boolean {
    return !!this.hay;
  }
  /** Se puede preparar una. */
  get prepara(): boolean {
    return !!this.hay && this.conMesa;
  }
  /** ¿La ha abierto él? */
  mia(m: Mia): boolean {
    return m.vista.gente[0]?.id === amigos.id;
  }
  /** Los que aún no están listos. */
  faltan(m: Mia): Va[] {
    return m.vista.gente.filter((x) => !x.listo);
  }
  get caben(): boolean {
    const van = [...this.mias.values()].filter(
      (m) => (this.mia(m) || this.yo(m)?.listo) && !this.yo(m)?.fuera,
    );
    return van.length < MAX_COMPARTIDAS;
  }
  /** Acaba de decir que está listo, y aún no ha contestado el puente. */
  mandando(m: Mia): boolean {
    return this.entra.has(m.id);
  }
  /** Por qué no ha podido ser esa. */
  por(id: string): PorJuntos | undefined {
    return this.porque.get(id);
  }

  // ---------- Lo que hace él ----------

  /** Abre la mesa e invita a esos amigos. Da su id; null si no ha salido. */
  abre(s: GameState, a: readonly string[], heading: Heading): string | null {
    const id = `j${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    this.pedidos.set(id, [...a]);
    const m = { id, a: [...a], rumbo: heading, partida: partidaDe(s) };
    return this.prepara && amigos.compartidas({ k: 'juntosMesa', ...m }) ? id : null;
  }

  /**
   * Lo que pone de lo suyo, para que lo vean los demás. Con `listos`, ya lo tiene decidido: los suyos se apartan
   * (antes de mandarlo). Dice si ha salido.
   */
  pone(
    s: GameState,
    m: Mia,
    ids: readonly string[],
    lleva: Lleva,
    listos?: (c: Compartida) => void,
  ): Promise<boolean> {
    const { id, de: en, rumbo } = m.vista;
    const va = async () => {
      const parte = ids.length
        ? await comprime(JSON.stringify(aporta(s, ids, lleva))).catch(() => null)
        : '';
      if (parte === null || parte.length > MAX_PARTE || !this.hay) return false;
      if (listos) {
        this.porque.delete(id);
        this.desdice.delete(id);
        this.entra.set(id, Date.now());
        const { raciones, pociones } = lleva;
        const con = this.con(m);
        listos({ id, heading: rumbo as Heading, heroIds: [...ids], raciones, pociones, con });
      }
      const p = { n: ids.length, parte, partida: partidaDe(s) };
      return amigos.compartidas({ k: 'juntosPone', id, en, listo: !!listos, ...p });
    };
    const r = this.manda.then(va, va);
    this.manda = r;
    return r;
  }

  /** Ya no está listo: los suyos vuelven, pero lo que había puesto sigue ahí. */
  cambiaDeIdea(s: GameState, m: Mia): void {
    const yo = m.vista.gente.findIndex((x) => x.id === amigos.id);
    const p = m.mesa[yo];
    if (!p) return;
    this.desdice.add(m.id);
    const { raciones = 0, pociones = 0, actitud } = p;
    void this.pone(
      s,
      m,
      p.heroes.map((h) => h.id),
      { raciones, pociones, ...(actitud ? { actitud } : {}) },
    );
  }

  /** Quien invitó, a dónde van. */
  rumbo(m: Mia, heading: Heading): void {
    amigos.compartidas({ k: 'juntosRumbo', id: m.id, en: m.vista.de, rumbo: heading });
  }

  /** Que salgan. (Quien invitó, también sin los que falten.) */
  ya(m: Mia): void {
    this.pedidos.delete(m.id);
    amigos.compartidas({ k: 'juntosYa', id: m.id, en: m.vista.de });
  }

  /** Decir que no, retirar la invitación, o que ya se ha recogido lo suyo. */
  fuera(m: Mia): void {
    if (this.saliendo.has(m.id)) return;
    if (!amigos.compartidas({ k: 'juntosFuera', id: m.id, en: m.vista.de })) return;
    this.saliendo.add(m.id);
    this.hay?.delete(m.id);
    this.mias.delete(m.id);
    this.avisa();
  }

  vota(m: Mia, clave: string, voto: string): void {
    amigos.compartidas({ k: 'juntosVota', id: m.id, en: m.vista.de, clave, voto });
  }

  /** Si quiere en su gremio a uno de los que se han unido por el camino. */
  quiere(m: Mia, heroe: string, si: boolean): void {
    amigos.compartidas({ k: 'juntosQuiere', id: m.id, en: m.vista.de, heroe, si });
  }

  /** La que ha marcado él para cuando no vote nadie, y marcarla (si otro está subiendo el viaje, se insiste). */
  actitud(m: Mia): Actitud | undefined {
    const puesto = m.vista.gente.findIndex((x) => x.id === amigos.id);
    return this.marca.get(m.id) ?? m.viaje?.e.actitudes?.[puesto];
  }
  marcaActitud(m: Mia, a: Actitud): void {
    this.marca.set(m.id, a);
    this.tic();
    this.avisa();
  }
  /** Lleva al viaje la que ha marcado. Dice si lo está subiendo. */
  private subeMarca(d: Dentro): boolean {
    const a = this.marca.get(d.id);
    if (!a) return false;
    const puesto = d.vista.gente.findIndex((x) => x.id === amigos.id);
    const v = marcaActitud(d.viaje!, puesto, a);
    if (v) void this.sube(d, v, []);
    else this.marca.delete(d.id);
    return !!v;
  }

  /** Algo que hace él en el viaje sin votar (dar una poción). */
  cambia(m: Mia, f: (v: Viaje) => Viaje | null): void {
    const d = m as Dentro;
    const v = d.viaje && !d.sube ? f(d.viaje) : null;
    if (v) void this.sube(d, v, []);
  }

  // ---------- Lo que toca en la partida ----------

  /** Lo siguiente que hay que hacer en la partida para que cuadre con lo que dice el puente. */
  toca(s: GameState): Toca | null {
    if (!this.hay) return null;
    for (const c of s.compartidas ?? []) {
      const m = this.mias.get(c.id);
      const yo = m && this.yo(m);
      const puesto = m ? m.vista.gente.findIndex((x) => x.id === amigos.id) : -1;
      const recoge = () => {
        const { gente, quieren } = m!.vista;
        const viaje = m!.viaje!;
        const ids = gente.map((x) => x.id);
        const van = sortea(viaje, ids, quieren).map((x) =>
          x.puesto === null ? x : { ...x, con: this.nombre(gente[x.puesto]!) },
        );
        return { que: 'recoge', id: c.id, viaje, puesto, de: gente.length, van } as const;
      };
      const por = this.porque.get(c.id);
      const suelta = {
        que: 'suelta',
        id: c.id,
        con: c.con,
        va: !!c.va,
        ...(por ? { por } : {}),
      } as const;
      // Ya no existe: con lo que llevaran, si se sabe.
      if (!this.hay.has(c.id)) return c.va && m?.viaje ? recoge() : suelta;
      if (!m || !yo || this.entra.has(c.id)) continue;
      if (!yo.listo && !m.vista.va)
        return this.desdice.delete(c.id) || por ? suelta : { ...suelta, por: 'cambio' };
      if (m.viaje?.e.llego) return recoge();
      if (m.vista.va && !c.va) return { que: 'va', id: c.id, con: this.con(m) };
    }
    // Lo que ya no está en la partida (recogido, o una copia de antes): fuera.
    const p = partidaDe(s);
    for (const m of this.mias.values()) {
      const yo = this.yo(m);
      const dentro = yo && (yo.listo || m.vista.va);
      if (!dentro || yo.fuera || yo.partida !== p || this.entra.has(m.id)) continue;
      if (s.compartidas?.some((c) => c.id === m.id)) continue;
      if (this.hay.has(m.id)) this.fuera(m);
      else this.mias.delete(m.id);
    }
    return null;
  }

  // ---------- Lo que llega ----------

  private async recibe(m: DeCompartidas): Promise<void> {
    if (m.k === 'juntosHay') {
      this.hay = new Set(m.ids);
      this.conMesa = !!m.mesa;
      this.entra.clear();
      this.saliendo.clear();
      for (const x of m.tarde ?? []) tardes.apunta({ ...x, k: 'juntos' });
      for (const id of [...this.mias.keys()]) if (!this.hay.has(id)) this.quita(id);
    } else if (m.k === 'juntosNo') {
      const d = this.mias.get(m.id);
      this.entra.delete(m.id);
      this.porque.set(m.id, m.por);
      if (m.tarde && !this.saliendo.has(m.id)) tardes.apunta({ ...m.tarde, k: 'juntos' });
      // (Si no se ha llegado, la que ya se tenía sigue ahí.)
      if (d && m.por !== 'nada') delete d.sube;
      else {
        this.hay?.delete(m.id);
        this.quita(m.id);
      }
    } else await this.llega(m.va);
    this.avisa();
  }

  /** (Con el viaje a medias se guarda: la partida lo recoge, `toca`.) */
  private quita(id: string): void {
    if (!this.mias.get(id)?.viaje || this.saliendo.has(id)) this.mias.delete(id);
  }

  private async llega({ viaje: texto, partes, ...vista }: Vista): Promise<void> {
    const antes = this.mias.get(vista.id);
    // (Una que venía de camino, de antes de la que se tiene.)
    if (antes && (vista.v < antes.vista.v || (vista.c ?? 0) < (antes.vista.c ?? 0))) return;
    const d: Dentro = {
      id: vista.id,
      vista,
      viaje: antes?.viaje ?? null,
      mesa: [],
      textos: [],
      t: Date.now(),
      ...(antes?.sube ? { sube: antes.sube } : {}),
      ...(antes?.falta ? { falta: antes.falta } : {}),
    };
    if (d.sube && vista.v !== d.sube.v) {
      // Es la que se ha subido desde aquí; si no, otro se ha adelantado.
      if (texto === undefined) d.viaje = d.sube.viaje;
      delete d.sube;
    }
    try {
      if (texto && (vista.v !== antes?.vista.v || !antes.viaje))
        d.viaje = leeViaje(await descomprime(texto));
      else if (vista.va && !d.viaje && partes) d.viaje = await this.empieza(vista, partes);
      if ((texto || vista.va) && !d.viaje) d.rota = true;
      if (!vista.va && partes) {
        d.textos = partes;
        d.mesa = await Promise.all(
          partes.map(async (x) => {
            const ya = antes?.textos.indexOf(x) ?? -1;
            return !x ? null : ya >= 0 ? antes!.mesa[ya]! : leeAporta(await descomprime(x));
          }),
        );
      }
    } catch {
      d.rota = true;
    }
    if (this.saliendo.has(d.id)) return;
    this.hay?.add(d.id);
    if (vista.va || this.yo(d)?.listo) this.entra.delete(d.id);
    this.mias.set(d.id, d);
    this.echaEnFalta(d);
    this.reloj ??= setInterval(() => this.tic(), 1000);
    this.cuenta(d);
    this.tic();
  }

  /** Antes de salir, ¿se ha caído alguien? */
  private echaEnFalta(d: Dentro): void {
    const van = this.otros(d).map((x) => x.id);
    const sin = (this.pedidos.get(d.id) ?? []).filter((x) => !van.includes(x));
    if (d.vista.va || !this.mia(d)) this.pedidos.delete(d.id);
    else this.pedidos.set(d.id, van);
    const nombres = amigos.lista.filter((x) => sin.includes(x.id)).map((x) => x.nombre);
    if (nombres.length) this.onSin(d, nombres);
  }

  private async empieza(vista: Omit<Vista, 'viaje'>, partes: string[]): Promise<Viaje | null> {
    const xs = await Promise.all(partes.map(async (x) => leeAporta(await descomprime(x))));
    const heading = HEADINGS.find((h) => h === vista.rumbo);
    if (!heading || !xs.every((x) => !!x)) return null;
    if (xs.reduce((n, x) => n + x.heroes.length, 0) > CABEN) return null;
    return sale(vista.id, heading, vista.racion, xs);
  }

  // ---------- Ponerlo al día ----------

  /** Cada segundo: si toca, pone al día las que están en marcha. */
  tic(): void {
    if (!this.mias.size) {
      clearInterval(this.reloj);
      this.reloj = undefined;
      return;
    }
    if (!this.hay || globalThis.document?.hidden) return;
    const t = Date.now();
    // Dijo que estaba listo y no se ha sabido más: vale lo que diga el puente.
    for (const [id, x] of this.entra)
      if (t - x > ESPERA) {
        this.entra.delete(id);
        this.avisa();
      }
    for (const d of this.mias.values()) {
      const { viaje, vista } = d;
      if (!viaje || !vista.va || viaje.e.llego || d.rota) continue;
      if (d.sube && t - d.sube.t < ESPERA) continue;
      if (this.subeMarca(d)) continue;
      const seg = this.seg(d);
      if (viaje.e.hours >= Math.floor(seg / HOUR) && !vista.votaciones.length) {
        delete d.falta;
        continue;
      }
      const aqui = vista.gente.filter((x) => x.aqui && !x.fuera).map((x) => x.id);
      const orden = aqui.indexOf(amigos.id ?? '');
      if (orden < 0) continue;
      // Lo que pasó sin nadie delante no se para a esperar votos.
      const atras = ((seg - (viaje.e.hours + 1) * HOUR) / LENTO) * 1000;
      const nadie = !vista.vivo && atras > NADIE ? seg : 0;
      const r = avanza(viaje, seg, vista.votaciones, aqui, nadie);
      if (r.v === viaje && !r.cierra.length) {
        delete d.falta;
        continue;
      }
      d.falta ??= t;
      if (t - d.falta < orden * TURNO) continue;
      delete d.falta;
      void this.sube(d, r.v, r.cierra);
    }
  }

  private async sube(d: Dentro, viaje: Viaje, cierra: string[]): Promise<void> {
    const { v, de: en } = d.vista;
    d.sube = { v, viaje, t: Date.now() };
    const texto = await comprime(escribeViaje(viaje)).catch(() => null);
    // (Mientras tanto ha podido llegar otra.)
    const ya = this.mias.get(d.id);
    if (ya?.sube?.viaje !== viaje) return;
    const cabe = texto && texto.length <= MAX_VIAJE;
    if (
      !cabe ||
      !amigos.compartidas({
        k: 'juntosPaso',
        id: d.id,
        en,
        v,
        viaje: texto,
        cierra,
        ...(viaje.e.llego ? { llego: true } : {}),
      })
    )
      delete ya.sube;
  }

  // ---------- Contarlo ----------

  /** Lo que ha pasado desde la última vez que se contó. */
  private cuenta(d: Dentro): void {
    if (!d.viaje) return;
    const { log } = d.viaje.e;
    const ya = this.lee();
    const van = ya[d.id];
    if (van === log.length) return;
    this.contado = { ...ya, [d.id]: log.length };
    this.escribe();
    const lineas = log.slice(van ?? 1);
    // Más de una hora de golpe: ha pasado sin él.
    if (lineas.length) this.onPasa(d, lineas, lineas[0]!.h < d.viaje.e.hours - 1);
  }

  private lee(): Record<string, number> {
    if (this.contado) return this.contado;
    try {
      const g = JSON.parse(localStorage.getItem(GUARDA) ?? 'null') as unknown;
      this.contado = g && typeof g === 'object' ? (g as Record<string, number>) : {};
    } catch {
      this.contado = {};
    }
    return this.contado;
  }
  private escribe(): void {
    try {
      const suyas = Object.entries(this.lee()).filter(([id]) => this.mias.has(id));
      localStorage.setItem(GUARDA, JSON.stringify(Object.fromEntries(suyas)));
    } catch {
      // Sin sitio: se volverá a contar.
    }
  }
}

export const compartidas = new Compartidas();
