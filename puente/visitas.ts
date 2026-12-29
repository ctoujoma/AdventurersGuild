/**
 * Las visitas a la taberna de un amigo, en el buzón de su dueño (`buzon.ts`; `docs/palomar.md`).
 *
 * Su juego deja una copia de cómo está la taberna (una sola, comprimida: el puente no la abre). La pueden
 * pedir los que se tienen los dos en la lista, también con el dueño fuera; por eso se guardan sus lazos con
 * los amigos, que no dicen quiénes son. Se borra al echar los postigos o a los noventa días sin jugar.
 *
 * Lo que dejan las visitas (que han venido, una propina de tres posibles, una firma con una frase hecha) espera
 * hasta que su juego lo recoge. Propina y firma, una al día de cada amigo.
 *
 * También sin ir: un regalo al día de cada amigo (una ronda para su gente, materiales o una pieza de equipo,
 * todo en claves), que sube en la cesta; al abrirlo, lo sabe quien lo mandó.
 *
 * Con el dueño en el juego, ve a qué sala va el que ha venido y sus gestos: claves que pasan y no se guardan.
 */
import type { CableBuzon, Cara, DeBuzon, Quien } from './buzon';
import { limpia } from './codigo';
import type { Almacen } from './sala';
import { lazo } from './tablon';

/** Lo más que ocupa una copia, en letras, y cada cuánto se admite otra (ms). */
export const MAX_FOTO = 60_000;
export const CADA_FOTO = 2000;
/** Lo que duran la copia y lo que dejan las visitas, si nadie vuelve (ms). */
export const DURA_CASA = 90 * 24 * 60 * 60_000;
/** «Una al día»: algo menos, para que quien juega siempre a la misma hora no se quede sin ella. */
export const UNA_AL_DIA = 20 * 60 * 60_000;
/** Lo que se da por dentro a quien no ha dicho que se va (ms). */
const DURA_DENTRO = 30 * 60_000;
export const PROPINAS: readonly number[] = [10, 25, 50];
/** Desde qué nivel de su torre se le pueden dejar cosas. */
export const DEJA_DESDE = 2;
const MAX_SUCESOS = 150;
/** Lo que puede hacer el que está de visita, y cada cuánto pasa uno (ms). */
export const GESTOS = ['saluda', 'brinda', 'rie'] as const;
export type GestoVisita = (typeof GESTOS)[number];
export const CADA_GESTO = 1500;

/** El héroe que va de visita: lo justo para dibujarlo. */
export interface Visitante {
  nombre: string;
  seed: string;
  cls: string;
  sex: 'm' | 'f';
  lvl: number;
  dye?: string;
  garment?: string;
}
/** Lo que se puede regalar. De una pieza, su modelo, su calidad y sus mejoras: allí se vuelve a montar. */
export type Regalo =
  | { k: 'ronda' }
  | { k: 'mat'; m: string; n: number }
  | { k: 'pieza'; id: string; r: number; mas: number };
export type Suceso = Quien & {
  t: number;
  /** El héroe que vino. */
  heroe: string;
} & (
    | { k: 'vino' }
    | { k: 'propina'; n: number }
    | { k: 'firma'; frase: string }
    /** Sin venir: manda un regalo, o ha abierto el que se le mandó. */
    | { k: 'regalo'; r: Regalo }
    | { k: 'gracias'; que: Regalo['k'] }
  );
/** Los que un juego de antes no entiende: se le guardan hasta que se ponga al día (`Ficha.regalos`). */
const NUEVOS: readonly Suceso['k'][] = ['regalo', 'gracias'];
/** Quién está ahora en la taberna, y con quién. */
export interface Dentro extends Quien {
  heroe: Visitante;
}
export interface Copia {
  foto: string;
  t: number;
  /** El nivel de su torre. */
  nivel: number;
}
export type AVisitas =
  /** La copia de su taberna, y fuera la que hay. */
  | { k: 'casa'; foto: string; nivel: number }
  | { k: 'cierra' }
  /** Entrar en la de un amigo, irse, y lo que se le deja. */
  | { k: 'visita'; a: string; heroe: Visitante }
  | { k: 'sale' }
  | { k: 'propina'; a: string; n: number }
  | { k: 'firma'; a: string; frase: string }
  /** Sin ir: un regalo, y que se ha abierto el suyo. */
  | { k: 'regalo'; a: string; r: Regalo }
  | { k: 'gracias'; a: string; que: Regalo['k'] }
  /** Lo que hace el suyo allí: acercarse a una sala (su id) y un gesto. */
  | { k: 'va'; sala: string }
  | { k: 'gesto'; que: GestoVisita }
  /** Invitar a una jarra al que está dentro. */
  | { k: 'invita'; a: string }
  /** Su juego ya tiene lo que dejaron, hasta ese momento. */
  | { k: 'recogidas'; t: number };
export type DeVisitas =
  /** Lo que han dejado y quién está dentro, enteros cada vez que cambian. */
  | { k: 'visitas'; hay: Suceso[]; dentro: Dentro[] }
  /** La taberna del amigo (al entrar y cada vez que cambia), y si aún se le puede dejar algo hoy. */
  | ({ k: 'casa'; de: string; propina?: boolean; firma?: boolean } & Copia)
  /** No se puede entrar (o ha echado los postigos con él dentro). */
  | { k: 'sinCasa'; de: string; por: PorSinCasa }
  | {
      k: 'dejado';
      de: string;
      que: 'propina' | 'firma' | 'regalo';
      bien: boolean;
      por?: PorSinDejar;
    }
  | { k: 'invita'; de: string }
  | { k: 'invitado'; a: string; bien: boolean }
  /** Lo que hace el que está en la suya (solo a los juegos que lo entienden, `Ficha.gestos`). */
  | { k: 'va'; de: string; sala: string }
  | { k: 'gesto'; de: string; que: GestoVisita }
  /** Ya no hay copia. */
  | { k: 'cerrada' };
/** `nada`: no hay copia (o no le tiene en su lista: no se dice). `fallo`: no se ha llegado. */
export type PorSinCasa = 'nada' | 'fallo';
/** Por qué no se queda (sin nada, no se ha llegado): ya van las de hoy, le falta la polea o no se puede. */
export type PorSinDejar = 'hoy' | 'polea' | 'nada';
export type RecadoVisita =
  | { k: 'visita'; heroe: Visitante }
  | { k: 'sale' }
  | { k: 'propina'; n: number }
  | { k: 'firma'; frase: string }
  | { k: 'regalo'; r: Regalo }
  | { k: 'gracias'; que: Regalo['k'] }
  | { k: 'invita' }
  | { k: 'va'; sala: string }
  | { k: 'gesto'; que: GestoVisita }
  | ({ k: 'casa' } & Copia)
  | { k: 'cierra' };
export interface VueltaVisita extends Partial<Copia> {
  vale?: true;
  propina?: true;
  firma?: true;
  por?: PorSinDejar;
}
type Yo = { de: string; nombre: string; casa?: string; cara?: Cara };

interface Casa extends Copia {
  /** De quién es, y sus lazos con los amigos. */
  id: string;
  lazos: string[];
}
interface Guardado {
  hay: Suceso[];
  dentro: (Dentro & { t: number })[];
  /** Cuándo hizo cada amigo cada cosa por última vez. */
  hechas: Record<string, Partial<Record<Suceso['k'], number>>>;
}

const di = (m: DeBuzon): string => JSON.stringify(m);
const CLAVE = /^[\w-]{1,24}$/;
const clave = (x: unknown): string | undefined =>
  typeof x === 'string' && CLAVE.test(x) ? x : undefined;

/** Como venga, solo lo que hace falta; null si no vale. */
export function leeVisitante(x: unknown): Visitante | null {
  const h = (x ?? {}) as Partial<Record<keyof Visitante, unknown>>;
  const [cls, dye, garment] = [clave(h.cls), clave(h.dye), clave(h.garment)];
  if (!cls || typeof h.seed !== 'string' || h.seed.length > 80) return null;
  return {
    nombre: limpia(h.nombre) || '?',
    seed: h.seed,
    cls,
    sex: h.sex === 'f' ? 'f' : 'm',
    lvl: Math.min(99, Math.max(1, Math.floor(Number(h.lvl)) || 1)),
    ...(dye ? { dye } : {}),
    ...(garment ? { garment } : {}),
  };
}

const REGALOS: readonly unknown[] = ['ronda', 'mat', 'pieza'];
const entero = (x: unknown, max: number): x is number =>
  Number.isInteger(x) && (x as number) >= 0 && (x as number) <= max;
/** Un regalo como venga, si tiene su forma; si existe y cuánto vale, lo mira el juego que lo recibe. */
export function leeRegalo(x: unknown): Regalo | null {
  const r = (x ?? {}) as Partial<Record<string, unknown>>;
  const [m, id] = [clave(r.m), clave(r.id)];
  if (r.k === 'ronda') return { k: 'ronda' };
  if (r.k === 'mat') return m && entero(r.n, 99) && r.n ? { k: 'mat', m, n: r.n } : null;
  if (r.k !== 'pieza' || !id || !entero(r.r, 9) || !entero(r.mas, 9)) return null;
  return { k: 'pieza', id, r: r.r, mas: r.mas };
}

export class Visitas {
  private ultima = -Infinity;
  private gesto = -Infinity;

  constructor(
    private readonly cables: () => CableBuzon[],
    /** A otro buzón; si no se llega, falla. */
    private readonly otro: (id: string, m: Yo & RecadoVisita) => Promise<VueltaVisita>,
    private readonly almacen: Almacen,
    private readonly ahora: () => number,
    private readonly alarma: () => Promise<void>,
  ) {}

  // ---------- Lo que manda él ----------

  async mensaje(c: CableBuzon, yo: Yo, m: AVisitas): Promise<void> {
    const f = c.ficha!;
    if (m.k === 'casa') return this.copia(c, yo, m);
    if (m.k === 'cierra') {
      const { dentro } = await this.lee();
      await this.almacen.put('casa', null);
      if (dentro.length) await this.cambia((v) => void (v.dentro = []));
      c.send(di({ k: 'cerrada' }));
      await Promise.all(dentro.map((x) => this.llama(x.id, { ...yo, k: 'cierra' })));
      return;
    }
    if (m.k === 'recogidas') {
      const t = Number(m.t);
      const quedan = (x: Suceso) => x.t > t || (!f.regalos && NUEVOS.includes(x.k));
      await this.cambia((v) => void (v.hay = v.hay.filter(quedan)));
      return;
    }
    if (m.k === 'sale') return this.sale(c, yo);
    if (m.k === 'va' || m.k === 'gesto') return this.hace(f.visita, yo, m);
    if (!f.amigos.includes(m.a)) return;
    if (m.k === 'invita') {
      const v = await this.llama(m.a, { ...yo, k: 'invita' });
      return c.send(di({ k: 'invitado', a: m.a, bien: !!v.vale }));
    }
    if (m.k === 'visita') {
      const heroe = leeVisitante(m.heroe);
      if (!heroe) return;
      if (f.visita && f.visita !== m.a) await this.sale(c, yo);
      // (Apuntado antes de llamar: la copia nueva puede llegar enseguida.)
      c.pon((c.ficha = { ...c.ficha!, visita: m.a }));
      let v: VueltaVisita | null = null;
      try {
        v = await this.otro(m.a, { ...yo, k: 'visita', heroe });
      } catch {
        // No se ha llegado.
      }
      if (v?.foto) {
        const { foto, t = 0, nivel = 1, propina, firma } = v;
        return c.send(
          di({ k: 'casa', de: m.a, foto, t, nivel, propina: !!propina, firma: !!firma }),
        );
      }
      c.pon((c.ficha = { ...c.ficha!, visita: undefined }));
      return c.send(di({ k: 'sinCasa', de: m.a, por: v ? 'nada' : 'fallo' }));
    }
    if (m.k === 'gracias') {
      if (REGALOS.includes(m.que)) await this.llama(m.a, { ...yo, k: 'gracias', que: m.que });
      return;
    }
    const r = m.k === 'regalo' ? leeRegalo(m.r) : null;
    const que =
      m.k === 'regalo'
        ? r && ({ k: 'regalo', r } as const)
        : m.k === 'propina'
          ? PROPINAS.includes(m.n) && ({ k: 'propina', n: m.n } as const)
          : clave(m.frase) && ({ k: 'firma', frase: m.frase } as const);
    if (!que) return;
    const v = await this.llama(m.a, { ...yo, ...que });
    c.send(di({ k: 'dejado', de: m.a, que: que.k, bien: !!v.vale, por: v.por }));
  }

  private async copia(c: CableBuzon, yo: Yo, m: { foto: string; nivel: number }): Promise<void> {
    const t = this.ahora();
    if (typeof m.foto !== 'string' || !m.foto || m.foto.length > MAX_FOTO) return;
    if (t - this.ultima < CADA_FOTO) return;
    this.ultima = t;
    const lazos = await this.lazos(c);
    const nivel = Math.min(3, Math.max(1, Math.floor(Number(m.nivel)) || 1));
    const casa: Casa = { id: c.id, foto: m.foto, t, nivel, lazos };
    await this.almacen.put('casa', casa);
    await this.alarma();
    const { dentro } = await this.lee();
    const { foto } = casa;
    await Promise.all(dentro.map((x) => this.llama(x.id, { ...yo, k: 'casa', foto, t, nivel })));
  }

  /** Lo que hace su héroe en la taberna en la que está. */
  private async hace(
    a: string | undefined,
    yo: Yo,
    m: Extract<AVisitas, { k: 'va' | 'gesto' }>,
  ): Promise<void> {
    if (!a) return;
    if (m.k === 'va') {
      const sala = clave(m.sala);
      if (sala) await this.llama(a, { ...yo, k: 'va', sala });
      return;
    }
    const t = this.ahora();
    if (!GESTOS.includes(m.que) || t - this.gesto < CADA_GESTO) return;
    this.gesto = t;
    await this.llama(a, { ...yo, k: 'gesto', que: m.que });
  }

  /** Se va de donde esté de visita. */
  async sale(c: CableBuzon, yo: Yo): Promise<void> {
    const a = c.ficha?.visita;
    if (!a) return;
    c.pon((c.ficha = { ...c.ficha!, visita: undefined }));
    await this.llama(a, { ...yo, k: 'sale' });
  }

  /** Al entrar o cambiar su lista: con ella, quién puede ver la copia; y lo que le han dejado. */
  async entra(c: CableBuzon): Promise<void> {
    const lazos = await this.lazos(c);
    const casa = await this.almacen.get<Casa | null>('casa');
    if (casa) await this.almacen.put('casa', { ...casa, lazos });
    this.cuenta(c, await this.lee());
  }

  // ---------- Lo que llega de otro ----------

  async deOtro(m: Yo & RecadoVisita): Promise<VueltaVisita> {
    // De la taberna en la que está.
    if (m.k === 'casa' || m.k === 'cierra' || m.k === 'invita') {
      const suyos = this.cables().filter((c) => c.ficha?.visita === m.de);
      for (const c of suyos) {
        if (m.k === 'casa') {
          const { de, foto, t, nivel } = m;
          c.send(di({ k: 'casa', de, foto, t, nivel }));
        } else if (m.k === 'invita') c.send(di({ k: 'invita', de: m.de }));
        else {
          c.pon((c.ficha = { ...c.ficha!, visita: undefined }));
          c.send(di({ k: 'sinCasa', de: m.de, por: 'nada' }));
        }
      }
      return suyos.length ? { vale: true } : {};
    }
    if (m.k === 'sale') {
      await this.cambia((v) => void (v.dentro = v.dentro.filter((x) => x.id !== m.de)));
      return {};
    }
    if (m.k === 'va' || m.k === 'gesto') {
      const { dentro } = await this.lee();
      if (!dentro.some((x) => x.id === m.de)) return {};
      const dice: DeVisitas =
        m.k === 'va' ? { k: 'va', de: m.de, sala: m.sala } : { k: 'gesto', de: m.de, que: m.que };
      for (const c of this.cables()) if (c.ficha?.gestos) c.send(di(dice));
      return {};
    }
    // De quien está en la suya: solo si se tienen los dos.
    const casa = await this.almacen.get<Casa | null>('casa');
    if (!casa || casa.t + DURA_CASA <= this.ahora()) return { por: 'nada' };
    if (!casa.lazos.includes(await lazo(m.de, casa.id))) return { por: 'nada' };
    const t = this.ahora();
    const quien: Quien = { id: m.de, nombre: m.nombre, casa: m.casa ?? '', cara: m.cara };
    let vale = false;
    let por: PorSinDejar | undefined;
    const v = await this.cambia((g) => {
      const suyas = (g.hechas[m.de] ??= {});
      const toca = (k: Suceso['k']) => t - (suyas[k] ?? -Infinity) >= UNA_AL_DIA;
      if (m.k === 'visita') {
        g.dentro = [
          ...g.dentro.filter((x) => x.id !== m.de),
          { ...quien, heroe: m.heroe, t },
        ].slice(-40);
        if (!toca('vino')) return;
      } else {
        por = casa.nivel < DEJA_DESDE ? 'polea' : toca(m.k) ? undefined : 'hoy';
        if (por) return;
      }
      vale = true;
      const heroe = m.k === 'visita' ? m.heroe : g.dentro.find((x) => x.id === m.de)?.heroe;
      const que =
        m.k === 'visita'
          ? ({ k: 'vino' } as const)
          : m.k === 'propina'
            ? ({ k: 'propina', n: m.n } as const)
            : m.k === 'firma'
              ? ({ k: 'firma', frase: m.frase } as const)
              : m.k === 'regalo'
                ? ({ k: 'regalo', r: m.r } as const)
                : ({ k: 'gracias', que: m.que } as const);
      suyas[que.k] = t;
      // (Cada uno, con su momento: por él se recogen.)
      const ultimo = g.hay.at(-1)?.t ?? 0;
      g.hay.push({ ...quien, t: Math.max(t, ultimo + 1), heroe: heroe?.nombre ?? '', ...que });
      // Si no cabe, fuera antes las que no dejaron nada.
      while (g.hay.length > MAX_SUCESOS) {
        const i = g.hay.findIndex((x) => x.k === 'vino');
        g.hay.splice(Math.max(0, i), 1);
      }
    });
    if (m.k !== 'visita') return vale ? { vale: true } : { por };
    const libre = (k: 'propina' | 'firma') =>
      casa.nivel >= DEJA_DESDE && t - (v.hechas[m.de]?.[k] ?? -Infinity) >= UNA_AL_DIA;
    return {
      foto: casa.foto,
      t: casa.t,
      nivel: casa.nivel,
      ...(libre('propina') ? { propina: true } : {}),
      ...(libre('firma') ? { firma: true } : {}),
    };
  }

  // ---------- Lo guardado ----------

  /** Cuándo caduca lo suyo. */
  async plazos(): Promise<number[]> {
    const casa = await this.almacen.get<Casa | null>('casa');
    const { hay } = await this.lee();
    return [...(casa ? [casa.t] : []), ...hay.slice(0, 1).map((x) => x.t)].map(
      (t) => t + DURA_CASA,
    );
  }

  async repasa(): Promise<void> {
    const casa = await this.almacen.get<Casa | null>('casa');
    if (casa && casa.t + DURA_CASA <= this.ahora()) await this.almacen.put('casa', null);
    if (await this.almacen.get('visitas')) await this.cambia(() => {});
  }

  private async lee(): Promise<Guardado> {
    const g = await this.almacen.get<Guardado>('visitas');
    const t = this.ahora();
    if (!g) return { hay: [], dentro: [], hechas: {} };
    return {
      hay: g.hay.filter((x) => x.t + DURA_CASA > t),
      dentro: g.dentro.filter((x) => x.t + DURA_DENTRO > t),
      hechas: Object.fromEntries(
        Object.entries(g.hechas).filter(([, x]) =>
          Object.values(x).some((y) => y + UNA_AL_DIA > t),
        ),
      ),
    };
  }

  /** Lo cambia y se lo cuenta a sus ventanas. (Dentro no se espera a nadie de fuera.) */
  private async cambia(f: (g: Guardado) => void): Promise<Guardado> {
    const g = await this.lee();
    f(g);
    await this.almacen.put('visitas', g);
    await this.alarma();
    for (const c of this.cables()) if (c.ficha?.visitas) this.cuenta(c, g);
    return g;
  }

  private cuenta(c: CableBuzon, { hay, dentro }: Guardado): void {
    const estan = dentro.map(({ id, nombre, casa, cara, heroe }) => ({
      id,
      nombre,
      casa,
      cara,
      heroe,
    }));
    const suyo = c.ficha?.regalos ? hay : hay.filter((x) => !NUEVOS.includes(x.k));
    c.send(di({ k: 'visitas', hay: suyo, dentro: estan }));
  }

  private lazos(c: CableBuzon): Promise<string[]> {
    return Promise.all(c.ficha!.amigos.map((a) => lazo(a, c.id)));
  }

  private llama(id: string, m: Yo & RecadoVisita): Promise<VueltaVisita> {
    return this.otro(id, m).catch(() => ({}));
  }
}
