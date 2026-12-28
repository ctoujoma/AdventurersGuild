import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DeAmigo, Noticia } from '../../puente/tablon';
import { idDe } from '../../puente/codigo';
import { HECHOS, type Hecho } from '../core/gaceta';
import { cuenta, porLoDe, seCuenta } from '../duelo/noticias';

const leo = await idDe('leo');
const DIA = 86_400_000;
const T0 = Date.UTC(2026, 11, 20);
const datos = new Map<string, string>();
const n = (k: string, q: string, t = T0): Noticia => ({ k, q, t });
const de = (hechos: Noticia[], brindis: Noticia[] = [], id = leo) =>
  [{ id, hechos, brindis }] as unknown as DeAmigo[];

beforeEach(() => {
  datos.clear();
  vi.useFakeTimers({ now: T0 });
  vi.resetModules();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => datos.get(k) ?? null,
    setItem: (k: string, v: string) => void datos.set(k, v),
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
async function carga() {
  const { amigos } = await import('./amigos');
  amigos.lista = [{ id: leo, nombre: 'Leo' }];
  return import('./gaceta');
}

describe('los números de la gaceta', () => {
  it('uno al día como mucho, sin repetir, y sin noticias no viene', async () => {
    const g = await carga();
    const jefe = n('jefe', 'bestia');
    await g.pideGaceta(() => Promise.resolve(de([jefe])));
    expect(g.numeros()).toEqual([]);
    expect(g.entregaGaceta()).toBe(true);
    expect(g.entregaGaceta()).toBe(false);
    expect(g.numeros()[0]).toMatchObject({ n: 1, lineas: [{ ...jefe, de: leo, nombre: 'Leo' }] });
    expect(g.porLeer()).toBe(true);
    g.lee();
    expect(g.porLeer()).toBe(false);
    // El mismo día no se mira más.
    const mira = vi.fn(() => Promise.resolve(de([jefe])));
    vi.setSystemTime(T0 + DIA / 2);
    await g.pideGaceta(mira);
    expect(mira).not.toHaveBeenCalled();
    // Al día siguiente, solo lo nuevo; si no hay, no viene.
    vi.setSystemTime(T0 + DIA);
    await g.pideGaceta(mira);
    expect(mira).toHaveBeenCalledOnce();
    expect(g.entregaGaceta()).toBe(false);
    vi.setSystemTime(T0 + DIA + 3_600_000);
    await g.pideGaceta(() => Promise.resolve(de([jefe, n('rango', '6', T0 + DIA)])));
    expect(g.entregaGaceta()).toBe(true);
    expect(g.numeros().map((x) => x.lineas.map((l) => l.k))).toEqual([['rango'], ['jefe']]);
  });

  it('sin amigos no se pregunta; lo que no se conoce o es de otro, fuera', async () => {
    const g = await carga();
    const cosas = de([n('volcan', 'x'), n('jefe', 'bestia', T0 - 9 * DIA)]);
    expect(g.noticiasDe(cosas, T0)).toEqual([]);
    expect(g.noticiasDe(de([n('jefe', 'bestia')], [], 'otro'), T0)).toEqual([]);
    const { amigos } = await import('./amigos');
    amigos.lista = [];
    const mira = vi.fn(() => Promise.resolve([]));
    await g.pideGaceta(mira);
    expect(mira).not.toHaveBeenCalled();
  });

  it('brindar se manda una vez a su dueño, y la racha de duelos también se cuenta', async () => {
    const g = await carga();
    const { newGame } = await import('../core/game');
    const { lazo } = await import('../../puente/tablon');
    const s = newGame('gaceta');
    const jefe = n('jefe', 'bestia');
    await g.pideGaceta(() => Promise.resolve(de([jefe], [n('rango', '6')])));
    g.entregaGaceta();
    const [linea, mio] = g.numeros()[0]!.lineas;
    expect(mio).toMatchObject({ k: 'rango', mio: true });
    g.brinda(linea!);
    // El contador: el tuyo al momento; luego, lo que diga el puente. Por lo tuyo, quiénes.
    expect(g.numeros()[0]!.lineas[0]).toMatchObject({ salud: true, n: 1 });
    g.cuentaBrindis(de([{ ...jefe, n: 4 } as Noticia], [n('rango', '6')]));
    expect(g.numeros()[0]!.lineas[0]).toMatchObject({ salud: true, n: 4 });
    expect(g.brindanPor(n('rango', '6'))).toEqual(['Leo']);
    expect(g.brindanPor(n('rango', '7'))).toEqual([]);
    for (const pierde of [false, true, false, false, false]) g.sumaRacha(pierde, T0);
    expect(await g.loMio(s, 'yo')).toEqual({
      hechos: [n('duelos', '3')],
      brindis: [{ ...jefe, a: await lazo('yo', leo) }],
    });
  });
});

it('toda noticia se sabe contar, y por todas se puede brindar', () => {
  const q: Record<Hecho['k'], string> = {
    copa: 'oro-2026-11',
    historia: 'ahogado',
    jefe: 'archivero',
    rango: '6',
    legendario: 'arma',
    caido: 'mago',
    duelos: '4',
    asalto: '1',
    expedicion: '12',
  };
  for (const k of HECHOS)
    for (let i = 0; i < 6; i++) {
      const x = { k, q: q[k], t: T0 + i, de: leo, nombre: 'Leo' };
      expect(seCuenta(x)).toBe(true);
      expect(cuenta(x)).toContain('Leo');
      expect(cuenta(x) + porLoDe(x)).not.toMatch(/[{}]|undefined|\b(a|de) el\b/);
    }
  expect(porLoDe({ k: 'jefe', q: 'archivero', t: 0 })).toBe('lo del Archivero');
  expect(cuenta({ k: 'asalto', q: '', t: T0, de: leo, nombre: 'Leo' })).toContain('bandidos');
  expect(seCuenta({ k: 'jefe', q: 'nuevo', t: T0 })).toBe(false);
});
