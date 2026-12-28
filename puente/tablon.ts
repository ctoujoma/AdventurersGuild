/**
 * El tablón de renombre de un mes: una fila por jugador con lo ganado en la temporada. Se borra solo
 * al acabar el mes siguiente.
 *
 * Cada fila la ven los amigos (los que se tienen los dos en la lista) y, si su dueño quiere, todos en
 * la Comarca. De la Comarca no sale quién es cada uno: solo el nombre por piezas, el escudo y las cifras.
 *
 * Con la gaceta (`docs/palomar.md`), además, lo más sonado de cada uno: qué ha pasado, cuál y cuándo, en
 * claves cortas (nunca texto) y solo para sus amigos. Va en otra tabla, y en otra, por qué noticias de sus
 * amigos ha brindado: quién brinda lo ve solo el dueño de la noticia; los demás, cuántos van.
 *
 * Las cifras las manda cada juego, así que se pueden falsear: aquí solo se vigila que no suban más
 * deprisa de lo posible (`TOPES`). Lo que se pase un poco se recorta; quien se pase mucho, fuera de la
 * Comarca ese mes.
 */
import { esId, sha } from './codigo';

export const CUALES = ['fama', 'jefes', 'asaltos', 'encargos'] as const;
export type Cual = (typeof CUALES)[number];
export type Cifras = Record<Cual, number>;

/**
 * Lo más que se puede ganar por minuto real, y de golpe (premios, volver de estar fuera). A ×4 un día
 * dura minuto y medio: diez encargos brillantes con trofeo son unas 75 de fama por minuto.
 */
export const TOPES: Record<Cual, { minuto: number; golpe: number }> = {
  fama: { minuto: 100, golpe: 400 },
  jefes: { minuto: 4, golpe: 15 },
  asaltos: { minuto: 1, golpe: 10 },
  encargos: { minuto: 10, golpe: 40 },
};
export const ARRIBA = 50;

/** Una noticia: qué, cuál y cuándo (ms). */
export interface Noticia {
  k: string;
  q: string;
  t: number;
}
/** Lo que dura una noticia (ms), y las que caben de cada uno (y brindis). */
export const DURA_NOTICIA = 7 * 24 * 60 * 60_000;
export const MAX_NOTICIAS = 3;
export const MAX_BRINDIS = 30;

export interface Tarjeta {
  /** Qué piezas forman su nombre en la Comarca. */
  nombre: [number, number, number];
  escudo: [color: string, simbolo: string];
  /** El escalón de siempre (`gradoDe`). */
  grado: number;
  cifras: Cifras;
}
export interface Puesto extends Omit<Tarjeta, 'cifras'> {
  puesto: number;
  valor: number;
  yo?: true;
}
export interface DeAmigo extends Omit<Tarjeta, 'nombre'> {
  id: string;
  /** Cuándo lo mandó (ms). */
  t: number;
  /** Lo sonado de su casa (con cuántos han brindado), y lo de la tuya por lo que ha brindado. */
  hechos?: (Noticia & { n?: number })[];
  brindis?: Noticia[];
}
export interface Peticion {
  llave: string;
  /** El mes en que cree estar el juego: si no es este, no se apunta. */
  mes: string;
  apunta?: Tarjeta & {
    comarca: boolean;
    lazos: string[];
    /** Para la gaceta, si lo ha aceptado (`a`: el lazo con aquel por quien brinda). */
    hechos?: Noticia[];
    brindis?: (Noticia & { a: string })[];
  };
  mira?: { cual: Cual; amigos: string[] };
  /** El podio del mes pasado (en vez del de este). */
  pasado?: boolean;
  borra?: boolean;
  /** Quita solo lo suyo de la gaceta, de este mes y del pasado. */
  calla?: boolean;
}
export interface Respuesta {
  mes: string;
  arriba: Puesto[];
  /** Su puesto en la Comarca, si está. */
  yo: Puesto | null;
  total: number;
  amigos: DeAmigo[];
  /** Fuera de la Comarca por cifras imposibles. */
  fuera: boolean;
}

/** Lo que se usa de la base de datos de Cloudflare. */
export interface Sql {
  exec(q: string, ...b: (string | number)[]): { toArray(): Record<string, unknown>[] };
}

/** La marca de que dos se tienen: quien no sepa los dos ids no puede saber de quiénes es. */
export const lazo = async (a: string, b: string): Promise<string> =>
  (await sha([a, b].sort().join('+'))).slice(0, 10);

export const mesDe = (ms: number): string => new Date(ms).toISOString().slice(0, 7);
/** El primer instante del mes que está `n` después. */
export function empieza(mes: string, n = 0): number {
  const [a, m] = mes.split('-').map(Number) as [number, number];
  return Date.UTC(a, m - 1 + n);
}

const entero = (x: unknown, max = 1e9): number =>
  typeof x === 'number' && Number.isFinite(x) ? Math.max(0, Math.min(max, Math.floor(x))) : 0;
const palabra = (x: unknown): string => (typeof x === 'string' && /^[a-z]{1,12}$/.test(x) ? x : '');

/** Solo claves cortas y de estos días: aquí no entra nada escrito por nadie. */
function noticias<T extends Noticia>(xs: T[] | undefined, max: number, ahora: number): T[] {
  return (Array.isArray(xs) ? xs : [])
    .filter(
      (x) =>
        !!palabra(x?.k) &&
        typeof x.q === 'string' &&
        /^[a-z0-9_-]{0,24}$/.test(x.q) &&
        Number.isInteger(x.t) &&
        x.t > ahora - DURA_NOTICIA &&
        x.t < ahora + 60 * 60_000,
    )
    .slice(0, max);
}
const noticia = ({ k, q, t }: Noticia): Noticia => ({ k, q, t });

export class Tablon {
  constructor(
    private readonly sql: Sql,
    private readonly mes: string,
    private readonly ahora: () => number = Date.now,
  ) {
    sql.exec(
      `CREATE TABLE IF NOT EXISTS fila (id TEXT PRIMARY KEY, nombre TEXT, color TEXT, simbolo TEXT,
       grado INTEGER, fama INTEGER, jefes INTEGER, asaltos INTEGER, encargos INTEGER,
       comarca INTEGER, fuera INTEGER, lazos TEXT, t INTEGER)`,
    );
    sql.exec('CREATE TABLE IF NOT EXISTS gaceta (id TEXT PRIMARY KEY, hechos TEXT)');
    sql.exec(
      `CREATE TABLE IF NOT EXISTS brindis (de TEXT, a TEXT, k TEXT, q TEXT, t INTEGER,
       PRIMARY KEY (de, a, k, q, t))`,
    );
    sql.exec('CREATE INDEX IF NOT EXISTS brindis_por ON brindis (t, k, q, a)');
    for (const c of CUALES)
      sql.exec(
        `CREATE INDEX IF NOT EXISTS por_${c} ON fila (${c} DESC, t) WHERE comarca = 1 AND fuera = 0`,
      );
  }

  calla(id: string): void {
    this.sql.exec('DELETE FROM gaceta WHERE id = ?', id);
    this.sql.exec('DELETE FROM brindis WHERE de = ?', id);
  }

  borra(id: string): void {
    this.sql.exec('DELETE FROM fila WHERE id = ?', id);
    this.calla(id);
  }

  apunta(id: string, m: NonNullable<Peticion['apunta']>): void {
    const t = this.ahora();
    const antes = this.sql.exec('SELECT * FROM fila WHERE id = ?', id).toArray()[0];
    // Desde la última vez; la primera, desde que empezó el mes.
    const min = Math.max(0, t - (antes ? Number(antes.t) : empieza(this.mes))) / 60_000;
    let fuera = Number(antes?.fuera ?? 0);
    const c = CUALES.map((k) => {
      const [va, viene] = [Number(antes?.[k] ?? 0), entero(m.cifras?.[k])];
      const cabe = TOPES[k].golpe + TOPES[k].minuto * min;
      if (viene - va > cabe * 3) fuera = 1;
      // (Con otra partida, o una de antes, no se pierde lo ganado.)
      return Math.max(va, Math.min(viene, Math.floor(va + cabe)));
    });
    const nombre = [0, 1, 2].map((i) => entero(m.nombre?.[i], 99));
    const lazos = (Array.isArray(m.lazos) ? m.lazos : [])
      .filter((x) => typeof x === 'string' && x.length === 10)
      .slice(0, 40);
    this.sql.exec(
      `INSERT OR REPLACE INTO fila (id, nombre, color, simbolo, grado, fama, jefes, asaltos, encargos,
       comarca, fuera, lazos, t) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      JSON.stringify(nombre),
      palabra(m.escudo?.[0]),
      palabra(m.escudo?.[1]),
      entero(m.grado, 999),
      ...c,
      m.comarca === true ? 1 : 0,
      fuera,
      JSON.stringify(lazos),
      t,
    );
    const hechos = noticias(m.hechos, MAX_NOTICIAS, t).map(noticia);
    const brindis = noticias(m.brindis, MAX_BRINDIS, t)
      .filter((x) => lazos.includes(x.a))
      .map((x) => ({ ...noticia(x), a: x.a }));
    this.calla(id);
    if (hechos.length)
      this.sql.exec('INSERT INTO gaceta (id, hechos) VALUES (?, ?)', id, JSON.stringify(hechos));
    for (const x of brindis)
      this.sql.exec(
        'INSERT OR IGNORE INTO brindis (de, a, k, q, t) VALUES (?, ?, ?, ?, ?)',
        ...[id, x.a, x.k, x.q, x.t],
      );
  }

  /** Lo de la gaceta de un amigo que ve quien tiene ese lazo con él; `lazos`: los de ese amigo. */
  private suyo(id: string, a: string, lazos: string): Pick<DeAmigo, 'hechos' | 'brindis'> {
    const g = this.sql.exec('SELECT hechos FROM gaceta WHERE id = ?', id).toArray()[0];
    const hechos = g ? (JSON.parse(String(g.hechos)) as Noticia[]) : [];
    return {
      // De cuántos amigos suyos han brindado, solo el número: quiénes, lo ve él.
      hechos: noticias(hechos, MAX_NOTICIAS, this.ahora()).map((x) => ({
        ...x,
        n: Number(
          this.sql
            .exec(
              `SELECT COUNT(*) AS n FROM brindis WHERE k = ? AND q = ? AND t = ?
               AND a IN (SELECT value FROM json_each(?))`,
              ...[x.k, x.q, x.t, lazos],
            )
            .toArray()[0]!.n,
        ),
      })),
      brindis: this.sql
        .exec(
          'SELECT k, q, t FROM brindis WHERE de = ? AND a = ? AND t > ? ORDER BY t DESC',
          ...[id, a, this.ahora() - DURA_NOTICIA],
        )
        .toArray()
        .map((x) => ({ k: String(x.k), q: String(x.q), t: Number(x.t) })),
    };
  }

  async mira(id: string, m: NonNullable<Peticion['mira']>): Promise<Omit<Respuesta, 'mes'>> {
    const cual = CUALES.includes(m.cual) ? m.cual : 'fama';
    const si = 'comarca = 1 AND fuera = 0';
    const filas = this.sql
      .exec(
        `SELECT * FROM fila WHERE ${si} AND ${cual} > 0 ORDER BY ${cual} DESC, t LIMIT ${ARRIBA}`,
      )
      .toArray();
    const puesto = (f: Record<string, unknown>, n: number): Puesto => ({
      puesto: n,
      nombre: JSON.parse(String(f.nombre)) as Tarjeta['nombre'],
      escudo: [String(f.color), String(f.simbolo)],
      grado: Number(f.grado),
      valor: Number(f[cual]),
      ...(f.id === id ? { yo: true as const } : {}),
    });
    const cuenta = (q: string, ...b: number[]) =>
      Number(
        this.sql.exec(`SELECT COUNT(*) AS n FROM fila WHERE ${si} AND ${q}`, ...b).toArray()[0]!.n,
      );
    // Los empatados, en el mismo puesto.
    const arriba: Puesto[] = [];
    filas.forEach((f, i) => {
      const x = arriba.at(-1);
      arriba.push(puesto(f, x?.valor === Number(f[cual]) ? x.puesto : i + 1));
    });
    const mia = this.sql.exec('SELECT * FROM fila WHERE id = ?', id).toArray()[0];
    const estoy = mia && mia.comarca === 1 && mia.fuera === 0;
    const amigos: DeAmigo[] = [];
    for (const a of (Array.isArray(m.amigos) ? m.amigos : []).filter(esId).slice(0, 40)) {
      const f = this.sql.exec('SELECT * FROM fila WHERE id = ?', a).toArray()[0];
      const nudo = await lazo(id, a);
      if (!f || !(JSON.parse(String(f.lazos)) as string[]).includes(nudo)) continue;
      amigos.push({
        id: a,
        escudo: [String(f.color), String(f.simbolo)],
        grado: Number(f.grado),
        cifras: Object.fromEntries(CUALES.map((k) => [k, Number(f[k])])) as Cifras,
        t: Number(f.t),
        ...this.suyo(a, nudo, String(f.lazos)),
      });
    }
    return {
      arriba,
      yo: estoy ? puesto(mia, cuenta(`${cual} > ?`, Number(mia[cual])) + 1) : null,
      total: cuenta(`${cual} > 0`),
      amigos,
      fuera: mia?.fuera === 1,
    };
  }
}
