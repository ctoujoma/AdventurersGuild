/**
 * El buzón de un jugador: le dice cuáles de sus amigos tienen el juego delante, le trae sus retos y le
 * guarda las peticiones de amistad hasta que vuelva.
 *
 * Dos son amigos si cada uno tiene al otro en su lista: a quien no está en la tuya, ni se le dice si
 * estás ni te llega nada suyo, salvo una petición si sabe tu código. Quién eres lo prueba tu llave
 * (`idDe`). Cada juego lleva su propia lista y la enseña al entrar: aquí solo vive mientras está
 * conectado (en su propio cable). Lo único que se guarda es la `Carta`, y solo de quien quiere código, los retos
 * pendientes, lo de las visitas (`visitas.ts`), lo de practicar contra el grupo de otro (`practicas.ts`) y las expediciones con
 * amigos (`compartidas.ts`).
 *
 * Un reto pendiente es para quien no está: uno por pareja, apuntado en los dos buzones. Al volver, el otro se
 * apunta (o no); desde entonces, sus juegos les avisan en cuanto coincidan. Se borra al jugarlo o a los siete días.
 */
import { LARGO_FIJO, esId, idDe, leeCodigo, leeFijo, limpia, nuevoCodigo } from './codigo';
import {
  Compartidas,
  MAX_PARTE,
  MAX_VIAJE,
  deCompartida,
  esDeCompartidas,
  type ACompartidas,
  type DeCompartidas,
  type RecadoCompartida,
  type VueltaCompartida,
} from './compartidas';
import {
  MAX_GRUPO,
  MAX_PELEA,
  Practicas,
  esDePracticas,
  type APracticas,
  type DePracticas,
  type RecadoPractica,
  type VueltaPractica,
} from './practicas';
import type { Almacen, Cable } from './sala';
import {
  MAX_FOTO,
  Visitas,
  type AVisitas,
  type DeVisitas,
  type RecadoVisita,
  type VueltaVisita,
} from './visitas';

/** Cuántos amigos caben (en un cable no cabe mucho más, ni se puede llamar a más de una vez). */
export const MAX_AMIGOS = 40;
export const POR_SEGUNDO = 10;
/** Las peticiones sin contestar que caben, de otros y a otros, y lo que esperan (ms). */
export const MAX_PIDEN = 20;
export const DURA_PETICION = 30 * 24 * 60 * 60_000;
/** Lo que dura un reto pendiente, desde que se deja o se acepta (ms). */
export const DURA_PENDIENTE = 7 * 24 * 60 * 60_000;
/** Los rechazados que se recuerdan (para que no vuelvan a pedirlo mientras dure). */
const MAX_NO = 100;

/** Cómo se le ve: su paloma (cuatro letras: cuerpo, cuello, alas y lazo; '' sin pintar) y su escudo. */
export interface Cara {
  paloma: string;
  escudo: [color: string, simbolo: string];
}
export interface Quien {
  id: string;
  /** Su apodo (sin él, el de la taberna). */
  nombre: string;
  /** El de su taberna. */
  casa: string;
  /** Solo de quien está (y si su juego la manda). */
  cara?: Cara;
}
export interface Ficha {
  nombre: string;
  casa?: string;
  cara?: Cara;
  /** Tiene el juego delante (no detrás de otra app). */
  aqui: boolean;
  amigos: string[];
  /** Quiere código, y entiende lo que se le mande de las peticiones. */
  fijo?: boolean;
  /** Entiende los retos pendientes, las visitas y las prácticas contra su grupo. */
  retos?: boolean;
  visitas?: boolean;
  practicas?: boolean;
  /** Su juego entiende lo que hacen las visitas (`va` y `gesto`). */
  gestos?: boolean;
  /** Y los regalos (`regalo` y `gracias`). */
  regalos?: boolean;
  /** Y las expediciones con amigos; `mesa`: y prepararlas entre todos. */
  compartidas?: boolean;
  mesa?: boolean;
  /** En qué taberna está de visita. */
  visita?: string;
}
export interface CableBuzon extends Cable {
  /** Cuál es (el mismo cable puede venir envuelto en objetos distintos). */
  clave: unknown;
  id: string;
  ficha: Ficha | null;
  pon(f: Ficha): void;
}
/** Lo que se guarda de quien tiene código. */
interface Carta {
  codigo: string;
  /** Le piden amistad. `no`: rechazado; se queda para no volver a preguntar. */
  piden: (Quien & { t: number; no?: true })[];
  /** Se la ha pedido él, y no se sabe aún. */
  pedidas: { id: string; codigo: string; t: number }[];
  /** Le han dicho que sí y su juego aún no lo sabe. */
  aceptan: (Quien & { t: number })[];
}
/** Un reto pendiente con un amigo, como lo ve su juego. */
export interface Pendiente {
  id: string;
  /** Lo dejó él (si no, el amigo). */
  mio: boolean;
  /** Lo quieren los dos. */
  si: boolean;
  /** Cuándo caduca. */
  hasta: number;
}
/** Como se guarda. `no`: dijo que no; al otro no se le dice, y mientras dure no se le vuelve a preguntar. */
interface Reto {
  id: string;
  t: number;
  mio: boolean;
  si?: true;
  no?: true;
}
export type PorNo = 'ausente' | 'ocupado' | 'no';
/** Cómo ha ido una petición. `juntos`: el otro también la había pedido. */
export type Pedida = 'bien' | 'juntos' | 'nadie' | 'tuyo' | 'ya' | 'llena' | 'muchas' | 'fallo';
export type ABuzon =
  | {
      k: 'soy';
      llave: string;
      nombre: string;
      casa?: string;
      cara?: Cara;
      aqui: boolean;
      amigos: string[];
      fijo?: boolean;
      retos?: boolean;
      visitas?: boolean;
      practicas?: boolean;
      gestos?: boolean;
      regalos?: boolean;
      compartidas?: boolean;
      mesa?: boolean;
    }
  | AVisitas
  | APracticas
  | ACompartidas
  | { k: 'reta'; a: string; codigo: string }
  | { k: 'retira'; a: string }
  | { k: 'no'; a: string; por: PorNo }
  /** Retos pendientes: dejarle uno a quien no está, apuntarse al suyo, decirle que no, y borrarlo (o ya jugado). */
  | { k: 'deja'; a: string }
  | { k: 'apunta'; a: string }
  | { k: 'pasa'; a: string }
  | { k: 'recoge'; a: string }
  /** Pedir amistad al del código, y contestar a quien la pide. */
  | { k: 'pide'; codigo: string }
  | { k: 'acepta'; a: string }
  | { k: 'rechaza'; a: string }
  /** Ya tiene en su lista a los que le dijeron que sí. */
  | { k: 'visto'; ids: string[] }
  /** Otro código (el de antes deja de valer). */
  | { k: 'otro' }
  /** Fuera el código y las peticiones. */
  | { k: 'borra' };
export type DeBuzon =
  | DeVisitas
  | DePracticas
  | DeCompartidas
  /** Los que están, al entrar. */
  | { k: 'amigos'; aqui: Quien[] }
  | { k: 'amigo'; id: string; nombre: string; casa?: string; cara?: Cara; aqui: boolean }
  | { k: 'reto'; de: string; nombre: string; codigo: string }
  | { k: 'retira'; de: string }
  | { k: 'no'; de: string; por: PorNo }
  /** Su código y sus peticiones, enteras cada vez que cambian. */
  | { k: 'carta'; codigo: string; piden: Quien[]; esperan: string[]; aceptan: Quien[] }
  | { k: 'pedida'; codigo: string; que: Pedida }
  /** Sus retos pendientes, enteros cada vez que cambian; y uno que no se ha podido dejar. */
  | { k: 'retos'; hay: Pendiente[] }
  | { k: 'sinDejar'; a: string };
/** De un buzón a otro. */
export type Recado = { de: string; nombre: string; casa?: string; cara?: Cara } & (
  | { k: 'esta'; aqui: boolean }
  | { k: 'reto'; codigo: string }
  | { k: 'retira' }
  | { k: 'no'; por: PorNo }
  | { k: 'pide' }
  | { k: 'acepta' }
  | { k: 'deja' }
  | { k: 'apunta' }
  | { k: 'recoge' }
  | RecadoVisita
  | RecadoPractica
  | RecadoCompartida
);
export interface Vuelta
  extends Partial<Omit<VueltaVisita, 'vale'>>, VueltaPractica, VueltaCompartida {
  aqui: boolean;
  nombre: string;
  casa?: string;
  cara?: Cara;
  /** No le caben más peticiones. */
  llena?: true;
  /** El reto pendiente queda apuntado también allí; y lo quieren los dos. */
  vale?: true;
  si?: true;
}
/** De quién es cada código. */
export interface Codigos {
  /** Se lo queda si está libre. */
  toma(codigo: string, id: string): Promise<boolean>;
  suelta(codigo: string): Promise<void>;
  de(codigo: string): Promise<string | null>;
}

const NADIE: Vuelta = { aqui: false, nombre: '' };
const DE_VISITAS: readonly unknown[] = [
  'casa',
  'cierra',
  'visita',
  'sale',
  'propina',
  'firma',
  'regalo',
  'gracias',
  'invita',
  'recogidas',
  'va',
  'gesto',
];
const MOTIVOS: readonly unknown[] = ['ausente', 'ocupado', 'no'];

export class Buzon {
  private ritmo = { t: 0, n: 0 };
  private readonly visitas: Visitas;
  private readonly practicas: Practicas;
  private readonly compartidas: Compartidas;

  constructor(
    private readonly cables: () => CableBuzon[],
    private readonly otro: (id: string, m: Recado) => Promise<Vuelta>,
    private readonly almacen: Almacen,
    private readonly codigos: Codigos,
    private readonly ahora: () => number = Date.now,
  ) {
    this.visitas = new Visitas(cables, otro, almacen, ahora, () => this.alarma());
    this.practicas = new Practicas(cables, otro, almacen, ahora, () => this.alarma());
    this.compartidas = new Compartidas(cables, otro, almacen, ahora, () => this.alarma());
  }

  async mensaje(c: CableBuzon, texto: string): Promise<void> {
    const t = Math.floor(Date.now() / 1000);
    this.ritmo = this.ritmo.t === t ? { t, n: this.ritmo.n + 1 } : { t, n: 1 };
    const tope = topeDe(c.ficha, texto);
    if (texto.length > tope || this.ritmo.n > POR_SEGUNDO) return c.close(4001, 'abuso');
    let m: ABuzon;
    try {
      m = JSON.parse(texto) as ABuzon;
    } catch {
      return c.close(4001, 'abuso');
    }
    if (m?.k === 'soy') return this.soy(c, m);
    // Hasta decir quién es, nada.
    if (!c.ficha) return;
    const yo = quienEs(c.ficha, c.id);
    if (m?.k === 'reta' || m?.k === 'retira' || m?.k === 'no') {
      // Solo con los suyos.
      if (!c.ficha.amigos.includes(m.a)) return;
      if (m.k === 'reta') {
        const codigo = leeCodigo(String(m.codigo));
        if (!codigo) return;
        const { aqui } = await this.llama(m.a, { ...yo, k: 'reto', codigo });
        if (!aqui) c.send(di({ k: 'no', de: m.a, por: 'ausente' }));
      } else if (m.k === 'retira') await this.llama(m.a, { ...yo, k: 'retira' });
      else if (MOTIVOS.includes(m.por)) await this.llama(m.a, { ...yo, k: 'no', por: m.por });
      return;
    }
    if (m?.k === 'deja' || m?.k === 'apunta' || m?.k === 'pasa' || m?.k === 'recoge') {
      if (c.ficha.amigos.includes(m.a)) await this.pendiente(c, yo, m.k, m.a);
      return;
    }
    if (esDeCompartidas(m)) return this.compartidas.mensaje(c, yo, m);
    if (esDePracticas(m)) return this.practicas.mensaje(c, yo, m);
    if (m?.k === 'cierra') await this.practicas.cierra();
    if (DE_VISITAS.includes(m?.k)) return this.visitas.mensaje(c, yo, m as AVisitas);
    if (!c.ficha.fijo) return;
    if (m?.k === 'pide') {
      const codigo = leeFijo(String(m.codigo));
      const que = codigo ? await this.pide(c, codigo) : 'nadie';
      c.send(di({ k: 'pedida', codigo: codigo ?? '', que }));
    } else if (m?.k === 'acepta') {
      const s = await this.carta();
      if (!s?.piden.some((x) => x.id === m.a)) return;
      // (Si no se llega al otro, la petición se queda y se vuelve a intentar.)
      try {
        await this.otro(m.a, { ...yo, k: 'acepta' });
      } catch {
        return;
      }
      await this.cambia((x) => void (x.piden = x.piden.filter((y) => y.id !== m.a)));
    } else if (m?.k === 'rechaza')
      await this.cambia((s) => {
        const x = s.piden.find((y) => y.id === m.a);
        if (x) x.no = true;
      });
    else if (m?.k === 'visto' && Array.isArray(m.ids))
      await this.cambia((s) => void (s.aceptan = s.aceptan.filter((x) => !m.ids.includes(x.id))));
    else if (m?.k === 'otro') {
      const antes = (await this.carta())?.codigo;
      const codigo = await this.saca(c.id);
      await this.cambia((s) => void (s.codigo = codigo));
      if (antes) await this.codigos.suelta(antes);
    } else if (m?.k === 'borra') {
      const s = await this.carta();
      for (const x of await this.retos()) void this.llama(x.id, { ...yo, k: 'recoge' });
      await this.compartidas.deja(yo);
      await this.almacen.deleteAll();
      for (const x of this.cables()) if (x.ficha?.retos) this.cuentaRetos(x, []);
      if (s) await this.codigos.suelta(s.codigo);
      // Que ninguna de sus ventanas lo vuelva a sacar sin querer.
      for (const x of this.cables())
        if (x.ficha?.fijo) x.pon((x.ficha = { ...x.ficha, fijo: false }));
    }
  }

  private async soy(c: CableBuzon, m: Extract<ABuzon, { k: 'soy' }>): Promise<void> {
    if (typeof m.llave !== 'string' || (await idDe(m.llave)) !== c.id || !Array.isArray(m.amigos))
      return c.close(4003, 'llave');
    const antes = c.ficha;
    const estaba = this.aqui();
    const amigos = [...new Set(m.amigos.filter((x) => esId(x) && x !== c.id))].slice(0, MAX_AMIGOS);
    const cara = leeCara(m.cara);
    c.ficha = {
      nombre: limpia(m.nombre),
      casa: limpia(m.casa),
      ...(cara ? { cara } : {}),
      aqui: m.aqui === true,
      amigos,
      ...(m.fijo === true ? { fijo: true } : {}),
      ...(m.retos === true ? { retos: true } : {}),
      ...(m.visitas === true ? { visitas: true } : {}),
      ...(m.practicas === true ? { practicas: true } : {}),
      ...(m.gestos === true ? { gestos: true } : {}),
      ...(m.regalos === true ? { regalos: true } : {}),
      ...(m.compartidas === true ? { compartidas: true } : {}),
      ...(m.mesa === true ? { mesa: true } : {}),
      ...(antes?.visita && amigos.includes(antes.visita) ? { visita: antes.visita } : {}),
    };
    c.pon(c.ficha);
    if (c.ficha.fijo) await this.estrena(c);
    const aqui = this.aqui();
    const yo = { ...quienEs(c.ficha, c.id), k: 'esta' } as const;
    if (c.ficha.retos && !(antes && igual(antes.amigos, amigos))) await this.repasaRetos(c);
    if (c.ficha.visitas && !(antes?.visitas && igual(antes.amigos, amigos)))
      await this.visitas.entra(c);
    if (c.ficha.practicas && !(antes?.practicas && igual(antes.amigos, amigos)))
      await this.practicas.entra(c);
    if (c.ficha.compartidas && !(antes?.compartidas && igual(antes.amigos, amigos)))
      await this.compartidas.entra(c, yo, aqui);
    else if (estaba !== aqui) await this.compartidas.esta(yo, aqui);
    // A los que ha quitado, que ya no está; a los demás, si ha cambiado algo.
    const fuera = antes?.amigos.filter((x) => !amigos.includes(x)).slice(0, 5) ?? [];
    for (const id of fuera) void this.llama(id, { ...yo, aqui: false });
    if (
      antes &&
      estaba === aqui &&
      antes.nombre === c.ficha.nombre &&
      antes.casa === c.ficha.casa &&
      JSON.stringify(antes.cara) === JSON.stringify(cara) &&
      igual(antes.amigos, amigos)
    )
      return;
    const estan = await Promise.all(
      amigos.map(async (id) => ({ id, ...(await this.llama(id, { ...yo, aqui })) })),
    );
    c.send(
      di({
        k: 'amigos',
        aqui: estan.flatMap((x) =>
          x.aqui ? { id: x.id, nombre: x.nombre, casa: x.casa ?? '', cara: x.cara } : [],
        ),
      }),
    );
  }

  /** De otro buzón: solo si es amigo de este (o si pide serlo). Contesta si está. */
  async deOtro(m: Recado): Promise<Vuelta> {
    if (m.k === 'pide') return this.llegaPeticion(m);
    if (m.k === 'acepta') {
      await this.cambia((s) => {
        // Solo vale de alguien a quien se le pidió: nadie se cuela en la lista de otro.
        if (!s.pedidas.some((x) => x.id === m.de)) return;
        s.pedidas = s.pedidas.filter((x) => x.id !== m.de);
        this.junta(s, m);
      });
      return NADIE;
    }
    if (m.k === 'deja' || m.k === 'apunta' || m.k === 'recoge') return this.llegaPendiente(m);
    if (m.k === 'verGrupo' || m.k === 'practica')
      return { ...NADIE, ...(await this.practicas.deOtro(m)) };
    if (deCompartida(m)) return { ...NADIE, ...(await this.compartidas.deOtro(m)) };
    if (m.k !== 'esta' && m.k !== 'reto' && m.k !== 'retira' && m.k !== 'no')
      return { ...NADIE, ...(await this.visitas.deOtro(m)) };
    const suyos = this.cables().filter((c) => c.ficha?.amigos.includes(m.de));
    const f = suyos.find((c) => c.ficha!.aqui)?.ficha;
    const { de, nombre, casa = '', cara } = m;
    const sale: DeBuzon =
      m.k === 'esta'
        ? { k: 'amigo', id: de, nombre, casa, cara, aqui: m.aqui }
        : m.k === 'reto'
          ? { k: 'reto', de, nombre, codigo: m.codigo }
          : m.k === 'retira'
            ? { k: 'retira', de }
            : { k: 'no', de, por: m.por };
    if (m.k !== 'reto' || f) for (const c of suyos) c.send(di(sale));
    return f ? { aqui: true, nombre: f.nombre, casa: f.casa ?? '', cara: f.cara } : NADIE;
  }

  /** Se ha ido uno de sus cables: si era el último que miraba, se les dice a sus amigos. */
  async corta(c: CableBuzon): Promise<void> {
    if (c.ficha?.visita) await this.visitas.sale(c, quienEs(c.ficha, c.id));
    if (!c.ficha?.aqui || this.aqui(c.clave)) return;
    const m = { ...quienEs(c.ficha, c.id), k: 'esta', aqui: false } as const;
    await this.compartidas.esta(m, false);
    await Promise.all(c.ficha.amigos.map((id) => this.llama(id, m)));
  }

  /** Ha pasado el tiempo: fuera las peticiones y los retos viejos. */
  async repasa(): Promise<void> {
    await this.cambia(() => {});
    if (await this.almacen.get('retos')) await this.cambiaRetos((rs) => rs);
    await this.visitas.repasa();
    await this.practicas.repasa();
    await this.compartidas.repasa();
  }

  // ---------- Los retos pendientes ----------

  private async retos(): Promise<Reto[]> {
    const rs = (await this.almacen.get<Reto[]>('retos')) ?? [];
    return rs.filter((r) => r.t + DURA_PENDIENTE > this.ahora());
  }

  /** Los cambia y se lo cuenta a sus ventanas. (Dentro no se espera a nadie de fuera.) */
  private async cambiaRetos(f: (rs: Reto[]) => Reto[]): Promise<void> {
    const rs = f(await this.retos());
    await this.almacen.put('retos', rs);
    await this.alarma();
    for (const c of this.cables()) if (c.ficha?.retos) this.cuentaRetos(c, rs);
  }

  /** (Los de quien no está en su lista no se enseñan.) */
  private cuentaRetos(c: CableBuzon, rs: Reto[]): void {
    const hay = rs.flatMap(({ id, t, mio, si, no }) =>
      no || !c.ficha!.amigos.includes(id) ? [] : { id, mio, si: !!si, hasta: t + DURA_PENDIENTE },
    );
    c.send(di({ k: 'retos', hay }));
  }

  /** Al entrar o cambiar su lista: los de quien ya no está en ella, fuera. */
  private async repasaRetos(c: CableBuzon): Promise<void> {
    const rs = await this.retos();
    const { amigos } = c.ficha!;
    const sobran = rs.filter((r) => !amigos.includes(r.id));
    if (!sobran.length) return this.cuentaRetos(c, rs);
    await this.cambiaRetos((xs) => xs.filter((r) => amigos.includes(r.id)));
    const yo = quienEs(c.ficha!, c.id);
    for (const r of sobran) void this.llama(r.id, { ...yo, k: 'recoge' });
  }

  /** Lo que hace él con un reto pendiente. */
  private async pendiente(
    c: CableBuzon,
    yo: ReturnType<typeof quienEs>,
    k: 'deja' | 'apunta' | 'pasa' | 'recoge',
    a: string,
  ): Promise<void> {
    const sin = (rs: Reto[]) => rs.filter((r) => r.id !== a);
    if (k === 'pasa')
      return this.cambiaRetos((rs) =>
        rs.map((r) => (r.id === a && !r.mio && !r.si ? { ...r, no: true } : r)),
      );
    if (k === 'recoge') {
      await this.cambiaRetos(sin);
      return void (await this.llama(a, { ...yo, k }));
    }
    const suyo = (r: Reto) => r.id === a && !r.mio;
    if (k === 'apunta' && !(await this.retos()).some(suyo)) return;
    let v: Vuelta;
    try {
      v = await this.otro(a, { ...yo, k });
    } catch {
      return c.send(di({ k: 'sinDejar', a }));
    }
    const t = this.ahora();
    await this.cambiaRetos((rs) => {
      if (!v.vale) return sin(rs);
      // (Mientras se le decía, él ha podido dejar otro: entonces lo quieren los dos.)
      const ya = rs.find((r) => r.id === a);
      if (k === 'deja' && ya?.mio && !v.si) return rs;
      const si = k === 'apunta' || v.si || (ya && !ya.no) ? { si: true as const } : {};
      return [...sin(rs), { id: a, t, mio: k === 'deja', ...si }];
    });
    if (!v.vale && k === 'deja') c.send(di({ k: 'sinDejar', a }));
  }

  /** Lo que ha hecho el otro. */
  private async llegaPendiente({ de, k }: Recado): Promise<Vuelta> {
    let v: Vuelta = NADIE;
    await this.cambiaRetos((rs) => {
      const r = rs.find((x) => x.id === de);
      // (Si le dijo que no, se recuerda: no vale recogerlo y dejar otro.)
      if (k === 'recoge') return rs.filter((x) => x !== r || x.no);
      if (r?.mio) {
        v = { ...NADIE, vale: true, si: true };
        return rs.map((x) => (x === r ? { ...x, t: this.ahora(), si: true } : x));
      }
      if (k !== 'deja') return rs;
      if (r) v = { ...NADIE, vale: true, ...(r.si ? { si: true } : {}) };
      else if (rs.length < MAX_AMIGOS) {
        v = { ...NADIE, vale: true };
        return [...rs, { id: de, t: this.ahora(), mio: false }];
      }
      return rs;
    });
    return v;
  }

  /** La próxima vez que algo caduque. */
  private async alarma(): Promise<void> {
    const s = await this.almacen.get<Carta>('carta');
    const rs = (await this.almacen.get<Reto[]>('retos')) ?? [];
    const ts = [
      ...(s ? [...s.piden, ...s.pedidas, ...s.aceptan] : []).map((x) => x.t + DURA_PETICION),
      ...rs.map((x) => x.t + DURA_PENDIENTE),
      ...(await this.visitas.plazos()),
      ...(await this.practicas.plazos()),
      ...(await this.compartidas.plazos()),
    ];
    if (ts.length) await this.almacen.setAlarm(Math.min(...ts));
  }

  // ---------- El código y las peticiones ----------

  /** Lo guardado, sin lo caducado; null si no tiene código. */
  private async carta(): Promise<Carta | null> {
    const s = await this.almacen.get<Carta>('carta');
    if (!s) return null;
    const vale = (x: { t: number }) => x.t + DURA_PETICION > this.ahora();
    return {
      codigo: s.codigo,
      piden: s.piden.filter(vale),
      pedidas: s.pedidas.filter(vale),
      aceptan: s.aceptan.filter(vale),
    };
  }

  /** Cambia lo guardado y se lo cuenta a sus ventanas. (Dentro no se espera a nadie de fuera.) */
  private async cambia(f: (s: Carta) => void): Promise<void> {
    const s = await this.carta();
    if (!s) return;
    f(s);
    await this.guarda(s);
    for (const c of this.cables()) if (c.ficha?.fijo) this.cuenta(c, s);
  }

  private async guarda(s: Carta): Promise<void> {
    await this.almacen.put('carta', s);
    await this.alarma();
  }

  private cuenta(c: CableBuzon, s: Carta): void {
    const quien = ({ id, nombre, casa }: Quien): Quien => ({ id, nombre, casa });
    c.send(
      di({
        k: 'carta',
        codigo: s.codigo,
        piden: s.piden.filter((x) => !x.no).map(quien),
        esperan: s.pedidas.map((x) => x.codigo),
        aceptan: s.aceptan.map(quien),
      }),
    );
  }

  /** Al entrar: su código (el primero se saca ahora) y lo que le ha llegado. */
  private async estrena(c: CableBuzon): Promise<void> {
    let s = await this.carta();
    if (!s) {
      const codigo = await this.saca(c.id);
      // (Otra de sus ventanas ha podido llegar antes.)
      s = await this.carta();
      if (s) await this.codigos.suelta(codigo);
      else await this.guarda((s = { codigo, piden: [], pedidas: [], aceptan: [] }));
    }
    this.cuenta(c, s);
  }

  private async saca(id: string): Promise<string> {
    for (;;) {
      const codigo = nuevoCodigo(LARGO_FIJO);
      if (await this.codigos.toma(codigo, id)) return codigo;
    }
  }

  private async pide(c: CableBuzon, codigo: string): Promise<Pedida> {
    const yo = quienEs(c.ficha!, c.id);
    const id = await this.codigos.de(codigo);
    if (!id) return 'nadie';
    if (id === c.id) return 'tuyo';
    if (c.ficha!.amigos.includes(id)) return 'ya';
    const s = await this.carta();
    if (!s) return 'fallo';
    if (!s.pedidas.some((x) => x.id === id) && s.pedidas.length >= MAX_PIDEN) return 'muchas';
    const suya = s.piden.find((x) => x.id === id);
    try {
      if (suya) {
        // Él también la había pedido (aunque se le dijera que no): ya lo quieren los dos.
        await this.otro(id, { ...yo, k: 'acepta' });
        await this.cambia((x) => {
          x.piden = x.piden.filter((y) => y.id !== id);
          this.junta(x, { de: id, nombre: suya.nombre, casa: suya.casa });
        });
        return 'juntos';
      }
      // Se apunta antes de mandarla: puede contestar al momento.
      await this.cambia((x) => {
        x.pedidas = x.pedidas.filter((y) => y.id !== id);
        x.pedidas.push({ id, codigo, t: this.ahora() });
      });
      if (!(await this.otro(id, { ...yo, k: 'pide' })).llena) return 'bien';
    } catch {
      await this.olvida(id);
      return 'fallo';
    }
    await this.olvida(id);
    return 'llena';
  }

  private olvida(id: string): Promise<void> {
    return this.cambia((x) => void (x.pedidas = x.pedidas.filter((y) => y.id !== id)));
  }

  private async llegaPeticion(m: Recado): Promise<Vuelta> {
    let llena = false;
    await this.cambia((s) => {
      const ya = s.piden.find((x) => x.id === m.de);
      // (Al rechazado no se le dice: para él, sigue esperando.)
      if (ya) return void Object.assign(ya, { nombre: m.nombre, casa: m.casa ?? '' });
      if (s.piden.filter((x) => !x.no).length >= MAX_PIDEN) return void (llena = true);
      const sobran = s.piden.filter((x) => x.no).slice(0, -MAX_NO);
      s.piden = s.piden.filter((x) => !sobran.includes(x));
      s.piden.push({ id: m.de, nombre: m.nombre, casa: m.casa ?? '', t: this.ahora() });
    });
    return llena ? { ...NADIE, llena: true } : NADIE;
  }

  private junta(s: Carta, m: { de: string; nombre: string; casa?: string }): void {
    s.aceptan = s.aceptan.filter((x) => x.id !== m.de);
    s.aceptan.push({ id: m.de, nombre: m.nombre, casa: m.casa ?? '', t: this.ahora() });
  }

  private aqui(menos?: unknown): boolean {
    return this.cables().some((x) => x.clave !== menos && x.ficha?.aqui);
  }

  private llama(id: string, m: Recado): Promise<Vuelta> {
    return this.otro(id, m).catch(() => NADIE);
  }
}

const di = (m: DeBuzon): string => JSON.stringify(m);
/** Lo largo que puede ser un mensaje: solo pasan de lo normal las copias, y de quien se ha presentado. */
function topeDe(f: Ficha | null, texto: string): number {
  const es = (k: string) => texto.startsWith(`{"k":"${k}"`);
  if (f?.visitas && es('casa')) return MAX_FOTO + 100;
  if (f?.practicas && es('grupo')) return MAX_GRUPO + 100;
  if (f?.practicas && es('practica')) return MAX_PELEA + 200;
  if (f?.compartidas && (es('juntosInvita') || es('juntosSi') || es('juntosPone')))
    return MAX_PARTE + 400;
  if (f?.compartidas && es('juntosPaso')) return MAX_VIAJE + 400;
  return 4000;
}
const quienEs = (f: Ficha, id: string) => ({
  de: id,
  nombre: f.nombre,
  casa: f.casa ?? '',
  cara: f.cara,
});
/** Solo claves cortas: ni un dibujo ni una palabra de nadie. Undefined si no la trae o no vale. */
export function leeCara(x: unknown): Cara | undefined {
  const { paloma, escudo } = (x ?? {}) as Partial<Record<keyof Cara, unknown>>;
  if (typeof paloma !== 'string' || !/^([a-z]{4})?$/.test(paloma)) return;
  if (!Array.isArray(escudo) || escudo.length !== 2) return;
  if (!escudo.every((p) => typeof p === 'string' && /^[a-z]{1,12}$/.test(p))) return;
  return { paloma, escudo: [escudo[0] as string, escudo[1] as string] };
}
const igual = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((x) => b.includes(x));
