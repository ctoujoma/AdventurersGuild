/**
 * Practicar contra el grupo de un amigo que no está, en el buzón de su dueño (`buzon.ts`; `docs/palomar.md`).
 *
 * Su juego deja su grupo de duelo: cuatro héroes y sus tácticas, en un solo texto comprimido que el puente no
 * abre. Lo pueden pedir los que se tienen los dos en la lista, como la copia de la taberna (`visitas.ts`), y se
 * borra igual: al desconectarse o a los noventa días sin jugar.
 *
 * Quien practica le deja cómo ha ido, con la pelea para que la vea: la primera del día de cada amigo.
 */
import type { CableBuzon, Cara, DeBuzon, Quien } from './buzon';
import type { Almacen } from './sala';
import { lazo } from './tablon';
import { DURA_CASA, UNA_AL_DIA } from './visitas';

/** Lo más que ocupan un grupo y una pelea, en letras. */
export const MAX_GRUPO = 12_000;
export const MAX_PELEA = 8000;
/** Las prácticas que esperan a que vuelva, y cuántas con su pelea (las de antes se quedan en el resultado). */
const MAX_HAY = 40;
const CON_PELEA = 10;

/** Cómo le fue a un amigo contra el grupo de quien lo recibe. */
export interface Practica extends Quien {
  t: number;
  /** Ganó quien practicaba; y cuántos quedaron en pie de los que ganaron. */
  gano: boolean;
  vivos: number;
  /** La pelea, para volver a verla ('' si no cabía). */
  pelea: string;
}
type Hecha = Pick<Practica, 'gano' | 'vivos' | 'pelea'>;
export type APracticas =
  /** Su grupo, y fuera el que hay. */
  | { k: 'grupo'; grupo: string }
  /** El de un amigo, y cómo le ha ido contra él. */
  | { k: 'verGrupo'; a: string }
  | ({ k: 'practica'; a: string } & Hecha)
  /** Su juego ya tiene las prácticas, hasta ese momento. */
  | { k: 'practicasVistas'; t: number };
export type DePracticas =
  /** Las que esperan, enteras cada vez que cambian. */
  | { k: 'practicas'; hay: Practica[] }
  /** El grupo de un amigo; sin él, por qué. */
  | { k: 'grupo'; de: string; grupo: string; por?: 'nada' | 'fallo' };
export type RecadoPractica = { k: 'verGrupo' } | ({ k: 'practica' } & Hecha);
export interface VueltaPractica {
  grupo?: string;
}
type Yo = { de: string; nombre: string; casa?: string; cara?: Cara };

interface Grupo {
  id: string;
  grupo: string;
  t: number;
  lazos: string[];
}
interface Guardado {
  hay: Practica[];
  /** La última de cada amigo. */
  hechas: Record<string, number>;
}

const DE_PRACTICAS: readonly unknown[] = ['grupo', 'verGrupo', 'practica', 'practicasVistas'];
export const esDePracticas = (m: { k?: unknown }): m is APracticas => DE_PRACTICAS.includes(m?.k);
const di = (m: DeBuzon): string => JSON.stringify(m);
const cabe = (x: unknown, max: number): x is string => typeof x === 'string' && x.length <= max;

export class Practicas {
  constructor(
    private readonly cables: () => CableBuzon[],
    /** A otro buzón; si no se llega, falla. */
    private readonly otro: (id: string, m: Yo & RecadoPractica) => Promise<VueltaPractica>,
    private readonly almacen: Almacen,
    private readonly ahora: () => number,
    private readonly alarma: () => Promise<void>,
  ) {}

  async mensaje(c: CableBuzon, yo: Yo, m: APracticas): Promise<void> {
    if (m.k === 'grupo') {
      if (!m.grupo || !cabe(m.grupo, MAX_GRUPO)) return;
      const g: Grupo = {
        id: c.id,
        grupo: m.grupo,
        t: this.ahora(),
        lazos: await this.lazos(c),
      };
      await this.almacen.put('grupo', g);
      return this.alarma();
    }
    if (m.k === 'practicasVistas') {
      const t = Number(m.t);
      await this.cambia((g) => void (g.hay = g.hay.filter((x) => x.t > t)));
      return;
    }
    if (!c.ficha!.amigos.includes(m.a)) return;
    if (m.k === 'verGrupo') {
      const v = await this.otro(m.a, { ...yo, k: 'verGrupo' }).catch(() => null);
      const por = v ? (v.grupo ? {} : { por: 'nada' as const }) : { por: 'fallo' as const };
      return c.send(di({ k: 'grupo', de: m.a, grupo: v?.grupo ?? '', ...por }));
    }
    const { gano, vivos, pelea } = m;
    if (typeof gano !== 'boolean' || !Number.isInteger(vivos) || vivos < 0 || vivos > 4) return;
    const suya = cabe(pelea, MAX_PELEA) ? pelea : '';
    await this.otro(m.a, { ...yo, k: 'practica', gano, vivos, pelea: suya }).catch(() => {});
  }

  /** Al entrar o cambiar su lista: con ella, quién puede ver su grupo; y las que le esperan. */
  async entra(c: CableBuzon): Promise<void> {
    const g = await this.almacen.get<Grupo | null>('grupo');
    if (g) await this.almacen.put('grupo', { ...g, lazos: await this.lazos(c) });
    this.cuenta(c, await this.lee());
  }

  /** Se desconecta de los demás: fuera su grupo. */
  async cierra(): Promise<void> {
    if (await this.almacen.get('grupo')) await this.almacen.put('grupo', null);
  }

  /** De un amigo (si se tienen los dos). */
  async deOtro(m: Yo & RecadoPractica): Promise<VueltaPractica> {
    const g = await this.almacen.get<Grupo | null>('grupo');
    const t = this.ahora();
    if (!g || g.t + DURA_CASA <= t || !g.lazos.includes(await lazo(m.de, g.id))) return {};
    if (m.k === 'verGrupo') return { grupo: g.grupo };
    await this.cambia((x) => {
      if (t - (x.hechas[m.de] ?? -Infinity) < UNA_AL_DIA) return;
      x.hechas[m.de] = t;
      const { de: id, nombre, casa = '', gano, vivos, pelea } = m;
      // (Cada una, con su momento: por él se recogen.)
      const suya = {
        id,
        nombre,
        casa,
        gano,
        vivos,
        pelea,
        t: Math.max(t, (x.hay.at(-1)?.t ?? 0) + 1),
      };
      x.hay = [...x.hay, suya].slice(-MAX_HAY);
      for (const y of x.hay.slice(0, -CON_PELEA)) y.pelea = '';
    });
    return {};
  }

  /** Cuándo caduca lo suyo. */
  async plazos(): Promise<number[]> {
    const g = await this.almacen.get<Grupo | null>('grupo');
    const { hay } = await this.lee();
    return [...(g ? [g.t] : []), ...hay.slice(0, 1).map((x) => x.t)].map((t) => t + DURA_CASA);
  }

  async repasa(): Promise<void> {
    const g = await this.almacen.get<Grupo | null>('grupo');
    if (g && g.t + DURA_CASA <= this.ahora()) await this.almacen.put('grupo', null);
    if (await this.almacen.get('practicas')) await this.cambia(() => {});
  }

  private async lee(): Promise<Guardado> {
    const g = await this.almacen.get<Guardado>('practicas');
    const t = this.ahora();
    return {
      hay: g?.hay.filter((x) => x.t + DURA_CASA > t) ?? [],
      hechas: Object.fromEntries(
        Object.entries(g?.hechas ?? {}).filter(([, x]) => x + UNA_AL_DIA > t),
      ),
    };
  }

  /** Lo cambia y, si hay algo nuevo, se lo cuenta a sus ventanas. (Dentro no se espera a nadie de fuera.) */
  private async cambia(f: (g: Guardado) => void): Promise<void> {
    const g = await this.lee();
    const antes = g.hay.at(-1)?.t;
    f(g);
    await this.almacen.put('practicas', g);
    await this.alarma();
    if (!g.hay.length || g.hay.at(-1)!.t === antes) return;
    for (const c of this.cables()) if (c.ficha?.practicas) this.cuenta(c, g);
  }

  private cuenta(c: CableBuzon, { hay }: Guardado): void {
    c.send(di({ k: 'practicas', hay }));
  }

  private lazos(c: CableBuzon): Promise<string[]> {
    return Promise.all(c.ficha!.amigos.map((a) => lazo(a, c.id)));
  }
}
