import { describe, expect, it } from 'vitest';
import {
  Buzon,
  DURA_PENDIENTE,
  DURA_PETICION,
  MAX_AMIGOS,
  MAX_PIDEN,
  leeCara,
  type ABuzon,
  type CableBuzon,
  type DeBuzon,
  type Ficha,
} from '../../puente/buzon';
import { LARGO_FIJO, escribeFijo, esId, idDe, leeCodigo, leeFijo } from '../../puente/codigo';
import type { Almacen } from '../../puente/sala';

/** Los buzones de todos, en memoria. */
function pueblo() {
  interface Casa {
    b: Buzon;
    cables: Falso[];
    datos: Map<string, unknown>;
  }
  let ahora = 1e12;
  const codigos = new Map<string, string>();
  const caidos = new Set<string>();
  const buzones = new Map<string, Casa>();
  const de = (id: string): Casa => {
    let x = buzones.get(id);
    if (!x) {
      const cables: Falso[] = [];
      const datos = new Map<string, unknown>();
      const almacen: Almacen = {
        get: <T>(k: string) => Promise.resolve(structuredClone(datos.get(k)) as T | undefined),
        put: (k, v) => Promise.resolve(void datos.set(k, structuredClone(v))),
        deleteAll: () => Promise.resolve(datos.clear()),
        setAlarm: () => Promise.resolve(),
      };
      const b = new Buzon(
        () => cables,
        (a, m) => (caidos.has(a) ? Promise.reject(new Error('caído')) : de(a).b.deOtro(m)),
        almacen,
        {
          toma: (c, a) => Promise.resolve(!codigos.has(c) && !!codigos.set(c, a)),
          suelta: (c) => Promise.resolve(void codigos.delete(c)),
          de: (c) => Promise.resolve(codigos.get(c) ?? null),
        },
        () => ahora,
      );
      buzones.set(id, (x = { b, cables, datos }));
    }
    return x;
  };
  class Falso implements CableBuzon {
    clave = this;
    ficha: Ficha | null = null;
    oye: DeBuzon[] = [];
    cerrado = false;
    constructor(readonly id: string) {
      de(id).cables.push(this);
    }
    pon(f: Ficha) {
      this.ficha = f;
    }
    send(x: string) {
      this.oye.push(JSON.parse(x) as DeBuzon);
    }
    close() {
      this.cerrado = true;
    }
    di(m: ABuzon) {
      return de(this.id).b.mensaje(this, JSON.stringify(m));
    }
    soy(nombre: string, amigos: string[], aqui = true, llave = `llave-${nombre}`) {
      return this.di({ k: 'soy', llave, nombre, aqui, amigos });
    }
    /** Con apodo: quiere código. */
    con(nombre: string, amigos: string[] = []) {
      return this.di({
        k: 'soy',
        llave: `llave-${nombre}`,
        nombre,
        casa: `Casa de ${nombre}`,
        aqui: true,
        amigos,
        fijo: true,
      });
    }
    get carta() {
      const cartas = this.oye.filter((x) => x.k === 'carta');
      return cartas.at(-1)!;
    }
    get pedida() {
      return this.oye.filter((x) => x.k === 'pedida').at(-1)?.que;
    }
    async sale() {
      const { b, cables } = de(this.id);
      await b.corta(this);
      cables.splice(cables.indexOf(this), 1);
    }
    get ultimo() {
      return this.oye.at(-1);
    }
  }
  return Object.assign((id: string) => new Falso(id), {
    codigos,
    caidos,
    datos: (id: string) => de(id).datos,
    pasa: async (ms: number) => {
      ahora += ms;
      for (const x of buzones.values()) await x.b.repasa();
    },
  });
}
const [ANA, LEO, EVA] = await Promise.all(['Ana', 'Leo', 'Eva'].map((x) => idDe(`llave-${x}`)));

describe('el buzón de amigos', () => {
  it('quién eres sale de tu llave, y sin ella no entras', async () => {
    expect(esId(ANA)).toBe(true);
    const c = pueblo()(ANA!);
    await c.soy('Ana', [], true, 'otra');
    expect(c.cerrado).toBe(true);
    expect(c.ficha).toBeNull();
  });

  it('se ven los que se tienen los dos; a quien no tienes, ni sabe que estás', async () => {
    const entra = pueblo();
    const [ana, leo, eva] = [entra(ANA!), entra(LEO!), entra(EVA!)];
    await ana.soy('Ana', [LEO!]);
    await eva.soy('Eva', [ANA!]);
    expect(eva.ultimo).toEqual({ k: 'amigos', aqui: [] });
    expect(ana.oye).toHaveLength(1);
    await leo.soy('Leo', [ANA!, EVA!]);
    expect(leo.ultimo).toEqual({ k: 'amigos', aqui: [{ id: ANA, nombre: 'Ana', casa: '' }] });
    expect(ana.ultimo).toEqual({ k: 'amigo', id: LEO, nombre: 'Leo', casa: '', aqui: true });
    // Con el juego detrás no está; y al irse, tampoco.
    await leo.soy('Leo', [ANA!], false);
    expect(ana.ultimo).toMatchObject({ id: LEO, aqui: false });
    await leo.soy('Leo', [ANA!], true);
    expect(ana.ultimo).toMatchObject({ id: LEO, aqui: true });
    await leo.sale();
    expect(ana.ultimo).toMatchObject({ id: LEO, aqui: false });
  });

  it('con dos ventanas abiertas, está mientras quede una', async () => {
    const entra = pueblo();
    const [ana, leo, leo2] = [entra(ANA!), entra(LEO!), entra(LEO!)];
    await ana.soy('Ana', [LEO!]);
    await leo.soy('Leo', [ANA!]);
    await leo2.soy('Leo', [ANA!]);
    const n = ana.oye.length;
    await leo2.sale();
    expect(ana.oye).toHaveLength(n);
    await leo.sale();
    expect(ana.ultimo).toMatchObject({ aqui: false });
  });

  it('el reto llega al amigo, y la respuesta vuelve', async () => {
    const entra = pueblo();
    const [ana, leo] = [entra(ANA!), entra(LEO!)];
    await ana.soy('Ana', [LEO!]);
    await ana.di({ k: 'reta', a: LEO!, codigo: 'BCDFG' });
    expect(ana.ultimo).toEqual({ k: 'no', de: LEO, por: 'ausente' });
    await leo.soy('Leo', [ANA!]);
    await ana.di({ k: 'reta', a: LEO!, codigo: 'BCDFG' });
    expect(leo.ultimo).toEqual({ k: 'reto', de: ANA, nombre: 'Ana', codigo: 'BCDFG' });
    await leo.di({ k: 'no', a: ANA!, por: 'no' });
    expect(ana.ultimo).toEqual({ k: 'no', de: LEO, por: 'no' });
    await ana.di({ k: 'retira', a: LEO! });
    expect(leo.ultimo).toEqual({ k: 'retira', de: ANA });
  });

  it('quitado de la lista, ni te ve ni te puede retar', async () => {
    const entra = pueblo();
    const [ana, leo] = [entra(ANA!), entra(LEO!)];
    await ana.soy('Ana', [LEO!]);
    await leo.soy('Leo', [ANA!]);
    await ana.soy('Ana', []);
    expect(leo.ultimo).toMatchObject({ k: 'amigo', id: ANA, aqui: false });
    const n = ana.oye.length;
    await leo.di({ k: 'reta', a: ANA!, codigo: 'BCDFG' });
    expect(ana.oye).toHaveLength(n);
    expect(leo.ultimo).toMatchObject({ k: 'no', por: 'ausente' });
  });

  it('no traga cualquier cosa', async () => {
    const entra = pueblo();
    const ana = entra(ANA!);
    // Sin haberse presentado, nada.
    await ana.di({ k: 'reta', a: LEO!, codigo: 'BCDFG' });
    expect(ana.oye).toHaveLength(0);
    const muchos = await Promise.all(Array.from({ length: 60 }, (_, i) => idDe(`x${i}`)));
    await ana.soy('Ana'.repeat(20), ['malo', ANA!, ...muchos], true, 'llave-Ana');
    expect(ana.ficha!.amigos).toHaveLength(MAX_AMIGOS);
    expect(ana.ficha!.nombre).toHaveLength(20);
    // Cabe en lo que Cloudflare deja guardar en un cable.
    expect(JSON.stringify(ana.ficha).length).toBeLessThan(2000);
    for (let i = 0; i < 30; i++) await ana.di({ k: 'retira', a: muchos[0]! });
    expect(ana.cerrado).toBe(true);
  });
});

describe('el código de siempre y las peticiones', () => {
  const quien = (id: string | undefined, nombre: string) => ({
    id,
    nombre,
    casa: `Casa de ${nombre}`,
  });

  it('son ocho letras, y se entiende como lo escriban', () => {
    expect(leeFijo('bcdf-ghjk')).toBe('BCDFGHJK');
    expect(leeFijo('https://x.es/juego/#amigo=BCDFGHJK')).toBe('BCDFGHJK');
    expect(leeFijo(escribeFijo('BCDFGHJK'))).toBe('BCDFGHJK');
    expect(leeFijo('BCDFG')).toBeNull();
    expect(leeCodigo('BCDFGHJK')).toBeNull();
  });

  it('el código es siempre el mismo; sin pedirlo, ni hay código ni se guarda nada', async () => {
    const entra = pueblo();
    const eva = entra(EVA!);
    await eva.soy('Eva', [ANA!]);
    expect(entra.datos(EVA!).size).toBe(0);
    expect(eva.oye.some((x) => x.k === 'carta')).toBe(false);
    const ana = entra(ANA!);
    await ana.con('Ana');
    const { codigo } = ana.carta;
    expect(codigo).toHaveLength(LARGO_FIJO);
    await ana.sale();
    const otra = entra(ANA!);
    await otra.con('Ana');
    expect(otra.carta.codigo).toBe(codigo);
    expect(entra.codigos.size).toBe(1);
  });

  it('se pide a quien no está, contesta otro día y el que pidió se entera al volver', async () => {
    const entra = pueblo();
    const ana = entra(ANA!);
    await ana.con('Ana');
    const { codigo } = ana.carta;
    await ana.sale();
    const leo = entra(LEO!);
    await leo.con('Leo');
    await leo.di({ k: 'pide', codigo: escribeFijo(codigo) });
    expect(leo.pedida).toBe('bien');
    expect(leo.carta.esperan).toEqual([codigo]);
    await leo.sale();
    await entra.pasa(DURA_PETICION / 2);

    const ana2 = entra(ANA!);
    await ana2.con('Ana');
    expect(ana2.carta.piden).toEqual([quien(LEO, 'Leo')]);
    await ana2.di({ k: 'acepta', a: LEO! });
    expect(ana2.carta.piden).toEqual([]);
    await ana2.con('Ana', [LEO!]);

    const leo2 = entra(LEO!);
    await leo2.con('Leo');
    expect(leo2.carta).toMatchObject({ esperan: [], aceptan: [quien(ANA, 'Ana')] });
    await leo2.con('Leo', [ANA!]);
    await leo2.di({ k: 'visto', ids: [ANA!] });
    expect(leo2.carta.aceptan).toEqual([]);
    // Y ya se ven.
    expect(ana2.oye).toContainEqual({
      k: 'amigo',
      id: LEO,
      nombre: 'Leo',
      casa: 'Casa de Leo',
      aqui: true,
    });
  });

  it('si los dos se la piden, ya son amigos', async () => {
    const entra = pueblo();
    const [ana, leo] = [entra(ANA!), entra(LEO!)];
    await ana.con('Ana');
    await leo.con('Leo');
    await leo.di({ k: 'pide', codigo: ana.carta.codigo });
    await ana.di({ k: 'pide', codigo: leo.carta.codigo });
    expect(ana.pedida).toBe('juntos');
    expect(ana.carta).toMatchObject({ piden: [], esperan: [], aceptan: [{ id: LEO }] });
    expect(leo.carta).toMatchObject({ piden: [], esperan: [], aceptan: [{ id: ANA }] });
  });

  it('al rechazado no se le dice, y no vuelve a salir aunque insista', async () => {
    const entra = pueblo();
    const [ana, leo] = [entra(ANA!), entra(LEO!)];
    await ana.con('Ana');
    await leo.con('Leo');
    await leo.di({ k: 'pide', codigo: ana.carta.codigo });
    await ana.di({ k: 'rechaza', a: LEO! });
    await leo.di({ k: 'pide', codigo: ana.carta.codigo });
    expect(leo.pedida).toBe('bien');
    expect(ana.carta.piden).toEqual([]);
  });

  it('nadie se mete en la lista de otro sin que se lo pida', async () => {
    const entra = pueblo();
    const [ana, leo] = [entra(ANA!), entra(LEO!)];
    await ana.con('Ana');
    await leo.con('Leo');
    await leo.di({ k: 'acepta', a: ANA! });
    expect(ana.carta.aceptan).toEqual([]);
    expect(ana.carta.piden).toEqual([]);
  });

  it('caduca a los 30 días y no queda rastro', async () => {
    const entra = pueblo();
    const [ana, leo] = [entra(ANA!), entra(LEO!)];
    await ana.con('Ana');
    await leo.con('Leo');
    await leo.di({ k: 'pide', codigo: ana.carta.codigo });
    await entra.pasa(DURA_PETICION);
    expect(entra.datos(ANA!).get('carta')).toMatchObject({ piden: [] });
    expect(leo.carta.esperan).toEqual([]);
  });

  it('con otro código, el de antes no vale; y al borrarlo no queda nada', async () => {
    const entra = pueblo();
    const [ana, leo] = [entra(ANA!), entra(LEO!)];
    await ana.con('Ana');
    await leo.con('Leo');
    const antes = ana.carta.codigo;
    await ana.di({ k: 'otro' });
    const { codigo } = ana.carta;
    expect(codigo).not.toBe(antes);
    await leo.di({ k: 'pide', codigo: antes });
    expect(leo.pedida).toBe('nadie');
    await leo.di({ k: 'pide', codigo });
    expect(leo.pedida).toBe('bien');
    await ana.di({ k: 'borra' });
    expect(entra.datos(ANA!).size).toBe(0);
    expect([...entra.codigos.values()]).toEqual([LEO]);
  });

  it('con tope, y dice por qué no', async () => {
    const entra = pueblo();
    const ana = entra(ANA!);
    await ana.con('Ana');
    const { codigo } = ana.carta;
    await ana.di({ k: 'pide', codigo });
    expect(ana.pedida).toBe('tuyo');
    await ana.di({ k: 'pide', codigo: 'nada' });
    expect(ana.pedida).toBe('nadie');
    for (let i = 0; i <= MAX_PIDEN; i++) {
      const x = entra(await idDe(`llave-n${i}`));
      await x.con(`n${i}`);
      await x.di({ k: 'pide', codigo });
      expect(x.pedida).toBe(i < MAX_PIDEN ? 'bien' : 'llena');
      if (i === MAX_PIDEN) expect(x.carta.esperan).toEqual([]);
    }
    expect(ana.carta.piden).toHaveLength(MAX_PIDEN);
    const leo = entra(LEO!);
    await leo.con('Leo', [ANA!]);
    await leo.di({ k: 'pide', codigo });
    expect(leo.pedida).toBe('ya');
  });

  it('si no se llega al otro, ni se pierde la petición ni se da por hecha', async () => {
    const entra = pueblo();
    const [ana, leo] = [entra(ANA!), entra(LEO!)];
    await ana.con('Ana');
    await leo.con('Leo');
    entra.caidos.add(ANA!);
    await leo.di({ k: 'pide', codigo: ana.carta.codigo });
    expect(leo.pedida).toBe('fallo');
    expect(leo.carta.esperan).toEqual([]);
    entra.caidos.clear();
    await leo.di({ k: 'pide', codigo: ana.carta.codigo });
    entra.caidos.add(LEO!);
    await ana.di({ k: 'acepta', a: LEO! });
    await ana.con('Ana');
    expect(ana.carta.piden).toHaveLength(1);
  });
});

describe('cómo se le ve a cada uno (su paloma y su escudo)', () => {
  const soy = (nombre: string, amigos: string[], cara?: unknown): ABuzon =>
    ({ k: 'soy', llave: `llave-${nombre}`, nombre, aqui: true, amigos, cara }) as ABuzon;
  const CARA = { paloma: 'brav', escudo: ['mar', 'llave'] };

  it('llega a los amigos al entrar y al cambiarla', async () => {
    const entra = pueblo();
    const [ana, leo] = [entra(ANA!), entra(LEO!)];
    await ana.di(soy('Ana', [LEO!], CARA));
    await leo.di(soy('Leo', [ANA!], { paloma: '', escudo: ['oro', 'luna'] }));
    expect(leo.ultimo).toMatchObject({ k: 'amigos', aqui: [{ id: ANA, cara: CARA }] });
    expect(ana.ultimo).toMatchObject({ id: LEO, cara: { paloma: '', escudo: ['oro', 'luna'] } });
    const n = leo.oye.length;
    await ana.di(soy('Ana', [LEO!], CARA));
    expect(leo.oye).toHaveLength(n);
    await ana.di(soy('Ana', [LEO!], { ...CARA, paloma: 'rrrr' }));
    expect(leo.ultimo).toMatchObject({ k: 'amigo', id: ANA, cara: { paloma: 'rrrr' } });
  });

  it('un juego anterior no la manda, y todo lo demás va igual', async () => {
    const entra = pueblo();
    const [ana, leo] = [entra(ANA!), entra(LEO!)];
    await ana.soy('Ana', [LEO!]);
    await leo.di(soy('Leo', [ANA!], CARA));
    expect(leo.ultimo).toEqual({ k: 'amigos', aqui: [{ id: ANA, nombre: 'Ana', casa: '' }] });
    expect(ana.ultimo).toMatchObject({ k: 'amigo', id: LEO, nombre: 'Leo', aqui: true });
  });

  it('solo pasan claves cortas', () => {
    expect(leeCara(CARA)).toEqual(CARA);
    for (const mala of [
      undefined,
      null,
      'brav',
      { paloma: 'brav' },
      { ...CARA, paloma: 'hola que tal' },
      { ...CARA, paloma: 'BRAV' },
      { ...CARA, escudo: ['mar'] },
      { ...CARA, escudo: ['mar', 'una frase'] },
      { ...CARA, escudo: ['mar', 7] },
    ])
      expect(leeCara(mala)).toBeUndefined();
  });
});

describe('los retos pendientes, para quien no está', () => {
  const pueblo2 = () => {
    const entra = pueblo();
    const con = async (nombre: string, id: string, amigos: string[]) => {
      const c = entra(id);
      await c.di({ k: 'soy', llave: `llave-${nombre}`, nombre, aqui: true, amigos, retos: true });
      return Object.assign(c, {
        hay: () => {
          const m = c.oye.filter((x) => x.k === 'retos').at(-1);
          return m?.hay.map(({ mio, si }) => ({ mio, si }));
        },
      });
    };
    return { entra, con };
  };
  /** Espera a lo que se manda sin esperarlo. */
  const luego = () => new Promise((r) => setTimeout(r, 5));

  it('se deja, lo ve al volver, se apunta aunque el otro ya no esté, y se borra al jugarlo', async () => {
    const { con } = pueblo2();
    let ana = await con('Ana', ANA!, [LEO!]);
    expect(ana.hay()).toEqual([]);
    await ana.di({ k: 'deja', a: LEO! });
    expect(ana.hay()).toEqual([{ mio: true, si: false }]);
    await ana.sale();
    const leo = await con('Leo', LEO!, [ANA!]);
    expect(leo.hay()).toEqual([{ mio: false, si: false }]);
    await leo.di({ k: 'apunta', a: ANA! });
    expect(leo.hay()).toEqual([{ mio: false, si: true }]);
    ana = await con('Ana', ANA!, [LEO!]);
    expect(ana.hay()).toEqual([{ mio: true, si: true }]);
    // Al empezar el duelo lo borran los dos juegos.
    await Promise.all([ana.di({ k: 'recoge', a: LEO! }), leo.di({ k: 'recoge', a: ANA! })]);
    expect([ana.hay(), leo.hay()]).toEqual([[], []]);
  });

  it('uno por pareja: dejar otro no hace otro, y si lo dejan los dos, los dos quieren', async () => {
    const { con } = pueblo2();
    const ana = await con('Ana', ANA!, [LEO!]);
    await ana.di({ k: 'deja', a: LEO! });
    await ana.di({ k: 'deja', a: LEO! });
    expect(ana.hay()).toEqual([{ mio: true, si: false }]);
    const leo = await con('Leo', LEO!, [ANA!]);
    await leo.di({ k: 'deja', a: ANA! });
    expect([ana.hay(), leo.hay()]).toEqual([[{ mio: true, si: true }], [{ mio: true, si: true }]]);
    // También a la vez.
    const otro = pueblo2();
    const [a, b] = [await otro.con('Ana', ANA!, [LEO!]), await otro.con('Leo', LEO!, [ANA!])];
    await Promise.all([a.di({ k: 'deja', a: LEO! }), b.di({ k: 'deja', a: ANA! })]);
    expect([a.hay()![0]!.si, b.hay()![0]!.si]).toEqual([true, true]);
  });

  it('al que dice que no, no se le insiste; el otro no lo sabe', async () => {
    const { con } = pueblo2();
    const [ana, leo] = [await con('Ana', ANA!, [LEO!]), await con('Leo', LEO!, [ANA!])];
    await ana.di({ k: 'deja', a: LEO! });
    await leo.di({ k: 'pasa', a: ANA! });
    expect(leo.hay()).toEqual([]);
    expect(ana.hay()).toEqual([{ mio: true, si: false }]);
    await ana.di({ k: 'recoge', a: LEO! });
    await ana.di({ k: 'deja', a: LEO! });
    expect(leo.hay()).toEqual([]);
    // Pero si cambia de idea, vale.
    await leo.di({ k: 'deja', a: ANA! });
    expect([ana.hay()![0]!.si, leo.hay()![0]!.si]).toEqual([true, true]);
  });

  it('caduca a los siete días, contados desde que se acepta', async () => {
    const { entra, con } = pueblo2();
    const [ana, leo] = [await con('Ana', ANA!, [LEO!]), await con('Leo', LEO!, [ANA!])];
    await ana.di({ k: 'deja', a: LEO! });
    await entra.pasa(DURA_PENDIENTE - 1);
    await leo.di({ k: 'apunta', a: ANA! });
    await entra.pasa(DURA_PENDIENTE - 1);
    expect([ana.hay()![0]!.si, leo.hay()![0]!.si]).toEqual([true, true]);
    await entra.pasa(2);
    expect([ana.hay(), leo.hay()]).toEqual([[], []]);
    expect(entra.datos(ANA!).get('retos')).toEqual([]);
  });

  it('solo entre amigos: el de un extraño ni se enseña ni se queda, y quitarle lo borra', async () => {
    const { entra, con } = pueblo2();
    const eva = await con('Eva', EVA!, [LEO!]);
    await eva.di({ k: 'deja', a: LEO! });
    let leo = await con('Leo', LEO!, [ANA!]);
    await luego();
    expect(leo.hay()).toEqual([]);
    expect(entra.datos(LEO!).get('retos')).toEqual([]);
    expect(eva.hay()).toEqual([]);
    const ana = await con('Ana', ANA!, [LEO!]);
    await ana.di({ k: 'deja', a: EVA! });
    expect(ana.hay()).toEqual([]);
    await ana.di({ k: 'deja', a: LEO! });
    await leo.sale();
    leo = await con('Leo', LEO!, []);
    await luego();
    expect([ana.hay(), leo.hay()]).toEqual([[], []]);
  });

  it('si no se llega al otro, se dice; y un juego de antes ni se entera', async () => {
    const { entra, con } = pueblo2();
    const ana = await con('Ana', ANA!, [LEO!]);
    entra.caidos.add(LEO!);
    await ana.di({ k: 'deja', a: LEO! });
    expect(ana.ultimo).toEqual({ k: 'sinDejar', a: LEO });
    expect(ana.hay()).toEqual([]);
    entra.caidos.clear();
    await ana.di({ k: 'deja', a: LEO! });
    const leo = entra(LEO!);
    await leo.con('Leo', [ANA!]);
    expect(leo.oye.some((x) => x.k === 'retos')).toBe(false);
    // Al borrar el código y lo guardado, también se recoge del otro.
    await leo.di({ k: 'borra' });
    await luego();
    expect(ana.hay()).toEqual([]);
  });
});
