import { describe, expect, it } from 'vitest';
import {
  Buzon,
  MAX_AMIGOS,
  type ABuzon,
  type CableBuzon,
  type DeBuzon,
  type Ficha,
} from '../../puente/buzon';
import { esId, idDe } from '../../puente/codigo';

/** Los buzones de todos, en memoria. */
function pueblo() {
  interface Casa {
    b: Buzon;
    cables: Falso[];
  }
  const buzones = new Map<string, Casa>();
  const de = (id: string): Casa => {
    let x = buzones.get(id);
    if (!x) {
      const cables: Falso[] = [];
      const b = new Buzon(
        () => cables,
        (a, m) => Promise.resolve(de(a).b.deOtro(m)),
      );
      buzones.set(id, (x = { b, cables }));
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
    async sale() {
      const { b, cables } = de(this.id);
      await b.corta(this);
      cables.splice(cables.indexOf(this), 1);
    }
    get ultimo() {
      return this.oye.at(-1);
    }
  }
  return (id: string) => new Falso(id);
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
    expect(leo.ultimo).toEqual({ k: 'amigos', aqui: [{ id: ANA, nombre: 'Ana' }] });
    expect(ana.ultimo).toEqual({ k: 'amigo', id: LEO, nombre: 'Leo', aqui: true });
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
