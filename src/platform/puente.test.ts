import { describe, expect, it } from 'vitest';
import { LARGO, LETRAS, leeCodigo, nuevoCodigo } from '../../puente/codigo';
import {
  DURA,
  ESPERA,
  POR_SEGUNDO,
  Sala,
  TOPE,
  type Almacen,
  type Cable,
  type Papel,
} from '../../puente/sala';

/** Un sitio como el de Cloudflare, en memoria. */
function sitio() {
  let ahora = 1e6;
  let alarma = 0;
  const datos = new Map<string, unknown>();
  const puestos: Record<Papel, Falso[]> = { a: [], b: [] };
  class Falso implements Cable {
    oye: string[] = [];
    constructor(readonly p: Papel) {
      puestos[p].push(this);
    }
    send(x: string) {
      this.oye.push(x);
    }
    close() {
      puestos[this.p] = puestos[this.p].filter((c) => c !== this);
      sala.corta(this.p, this);
    }
    get ultimo() {
      return JSON.parse(this.oye.at(-1)!.slice(1)) as Record<string, string>;
    }
  }
  const almacen: Almacen = {
    get: <T>(k: string) => Promise.resolve(datos.get(k) as T | undefined),
    put: (k, v) => Promise.resolve(void datos.set(k, v)),
    deleteAll: () => Promise.resolve(datos.clear()),
    setAlarm: (t) => Promise.resolve(void (alarma = t)),
  };
  const sala = new Sala(
    almacen,
    (p) => puestos[p],
    () => ahora,
  );
  return {
    sala,
    entra: async (llave: string | null, p?: Papel) => {
      const lado = p ?? (await sala.sitio(llave));
      if (lado !== 'a' && lado !== 'b') return lado;
      const c = new Falso(lado);
      await sala.llega(lado, c);
      return c;
    },
    pasa: async (ms: number) => {
      // Que acabe lo que estaba a medias (el corte apunta la hora).
      await new Promise((ok) => setTimeout(ok));
      ahora += ms;
      if (ahora >= alarma) await sala.repasa();
    },
    vacia: () => !datos.size,
    puestos,
  };
}
type Falso = Cable & { oye: string[]; ultimo: Record<string, string> };

const abierta = async () => {
  const s = sitio();
  expect(await s.sala.abre('BCDFG')).toBe(true);
  const a = (await s.entra(null, 'a')) as Falso;
  return { ...s, a };
};

describe('el código de sala', () => {
  it('son cinco letras, y se entiende como lo escriban', () => {
    for (let i = 0; i < 200; i++) {
      const c = nuevoCodigo();
      expect(c).toHaveLength(LARGO);
      expect([...c].every((x) => LETRAS.includes(x))).toBe(true);
      expect(leeCodigo(c)).toBe(c);
    }
    expect(leeCodigo(' bc-d f g ')).toBe('BCDFG');
    expect(leeCodigo('https://x.es/duelo/#BCDFG')).toBe('BCDFG');
    for (const x of ['', 'BCDF', 'BCDFGH', 'BCDFA', 'BCDF1', 'JARRO1abc'])
      expect(leeCodigo(x)).toBeNull();
  });
});

describe('la sala del puente', () => {
  it('junta a dos, pasa lo que se dicen y no deja entrar a un tercero', async () => {
    const s = await abierta();
    expect(await s.sala.abre('BCDFG')).toBe(false);
    expect(s.a.ultimo.k).toBe('falta');
    const b = (await s.entra(null)) as Falso;
    expect([s.a.ultimo.k, b.ultimo.k]).toEqual(['dentro', 'dentro']);
    await s.sala.mensaje('a', s.a, 'm{"d":1}');
    expect(b.oye.at(-1)).toBe('m{"d":1}');
    // Lo de la sala no se puede fingir desde fuera.
    const n = b.oye.length;
    await s.sala.mensaje('a', s.a, 's{"k":"adios"}');
    expect(b.oye).toHaveLength(n);
    expect(await s.entra(null)).toBe('llena');
    expect(await s.entra('otra-llave')).toBe('vacia');
  });

  it('a quien se le corta, vuelve a su sitio con su llave', async () => {
    const s = await abierta();
    const llave = (JSON.parse(s.a.oye[0]!.slice(1)) as { llave: string }).llave;
    s.a.close();
    const b = (await s.entra(null)) as Falso;
    expect(b.ultimo.k).toBe('falta');
    const a2 = (await s.entra(llave)) as Falso;
    expect([a2.ultimo.k, b.ultimo.k]).toEqual(['dentro', 'dentro']);
    // Y si el cable viejo seguía puesto, sale sin que el otro lo note.
    const n = b.oye.length;
    await s.entra(llave);
    expect(s.puestos.a).toHaveLength(1);
    expect(b.oye.slice(n).map((x) => (JSON.parse(x.slice(1)) as { k: string }).k)).toEqual([
      'dentro',
    ]);
  });

  it('no caduca con alguien esperando; se borra al irse, al rato sin nadie o si dura demasiado', async () => {
    const s = await abierta();
    for (let i = 0; i < 6; i++) await s.pasa(ESPERA);
    expect(s.a.ultimo).toEqual({ k: 'falta' });
    s.a.close();
    await s.pasa(ESPERA - 1000);
    expect(s.vacia()).toBe(false);
    await s.pasa(1000);
    expect(s.vacia()).toBe(true);
    expect(await s.entra(null)).toBe('vacia');

    const u = await abierta();
    const b = (await u.entra(null)) as Falso;
    for (let t = 0; t < DURA - ESPERA; t += ESPERA) await u.pasa(ESPERA);
    expect(u.vacia()).toBe(false);
    await u.pasa(ESPERA);
    expect(b.oye.some((x) => x.includes('caduca'))).toBe(true);

    const v = await abierta();
    const c = (await v.entra(null)) as Falso;
    await v.sala.mensaje('a', v.a, 'adios');
    expect(c.oye.map((x) => (JSON.parse(x.slice(1)) as { k: string }).k)).toContain('adios');
    expect(v.vacia()).toBe(true);
  });

  it('si se cortan los dos, se les guarda el sitio diez minutos desde el último corte', async () => {
    const s = await abierta();
    const llave = (JSON.parse(s.a.oye[0]!.slice(1)) as { llave: string }).llave;
    const b = (await s.entra(null)) as Falso & { close(): void };
    await s.pasa(ESPERA * 3 - 1000);
    s.a.close();
    await s.pasa(2000);
    expect(s.vacia()).toBe(false);
    const a = (await s.entra(llave)) as Falso;
    expect(a.ultimo.k).toBe('dentro');
    a.close();
    await s.pasa(ESPERA + 1);
    expect(s.vacia()).toBe(false);
    b.close();
    await s.pasa(ESPERA + 1);
    expect(s.vacia()).toBe(true);
  });

  it('echa a quien abusa', async () => {
    const s = await abierta();
    await s.sala.mensaje('a', s.a, 'm'.repeat(TOPE + 1));
    expect(s.a.ultimo.por).toBe('abuso');
    const u = await abierta();
    for (let i = 0; i < POR_SEGUNDO; i++) await u.sala.mensaje('a', u.a, 'mx');
    expect(u.puestos.a).toHaveLength(1);
    await u.sala.mensaje('a', u.a, 'mx');
    expect(u.puestos.a).toHaveLength(0);
  });
});
