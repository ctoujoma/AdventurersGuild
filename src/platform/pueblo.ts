/** Para las pruebas: los buzones del puente de todo un pueblo, en memoria (`puente/buzon.ts`). */
import { Buzon, type ABuzon, type CableBuzon, type DeBuzon, type Ficha } from '../../puente/buzon';
import type { Almacen } from '../../puente/sala';

export function pueblo() {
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
        casa: `casa-${nombre}`,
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
