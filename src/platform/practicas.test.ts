import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { idDe } from '../../puente/codigo';
import type { DeBuzon } from '../../puente/buzon';
import { MAX_GRUPO, MAX_PELEA, type DePracticas, type Practica } from '../../puente/practicas';
import { DURA_CASA, UNA_AL_DIA } from '../../puente/visitas';
import { pueblo } from './pueblo';

const [ANA, LEO, EVA] = (await Promise.all(
  ['Ana', 'Leo', 'Eva'].map((x) => idDe(`llave-${x}`)),
)) as [string, string, string];
const luego = () => new Promise((r) => setTimeout(r));

/** Ana ha dejado su grupo; Leo es su amigo. */
async function dos() {
  const entra = pueblo();
  const con = async (nombre: string, id: string, amigos: string[]) => {
    const c = entra(id);
    const soy = (xs = amigos) =>
      c.di({ k: 'soy', llave: `llave-${nombre}`, nombre, aqui: true, amigos: xs, practicas: true });
    await soy();
    const de = <K extends DeBuzon['k']>(k: K) =>
      c.oye.filter((x): x is Extract<DeBuzon, { k: K }> => x.k === k).at(-1);
    return Object.assign(c, {
      soy_: soy,
      de,
      ve: (a: string) => c.di({ k: 'verGrupo', a }),
      cuenta: (a: string, gano = true, pelea = 'p') =>
        c.di({ k: 'practica', a, gano, vivos: 2, pelea }),
    });
  };
  const ana = await con('Ana', ANA, [LEO]);
  const leo = await con('Leo', LEO, [ANA]);
  return { entra, con, ana, leo };
}

describe('practicar contra un grupo, en el puente', () => {
  it('el grupo se pide aunque su dueño no esté; sin él, se dice', async () => {
    const { ana, leo } = await dos();
    // (Con esto sabe su juego que el puente lo entiende.)
    expect(ana.de('practicas')).toEqual({ k: 'practicas', hay: [] });
    await leo.ve(ANA);
    expect(leo.de('grupo')).toEqual({ k: 'grupo', de: ANA, grupo: '', por: 'nada' });
    await ana.di({ k: 'grupo', grupo: 'cuatro' });
    await ana.sale();
    await leo.ve(ANA);
    expect(leo.de('grupo')).toEqual({ k: 'grupo', de: ANA, grupo: 'cuatro' });
  });

  it('cómo ha ido le espera a la vuelta, una al día por amigo', async () => {
    const { entra, con, ana, leo } = await dos();
    await ana.di({ k: 'grupo', grupo: 'cuatro' });
    await ana.sale();
    await leo.cuenta(ANA, false);
    await leo.cuenta(ANA, true);
    const vuelve = await con('Ana', ANA, [LEO]);
    const { hay } = vuelve.de('practicas')!;
    expect(hay).toMatchObject([{ id: LEO, nombre: 'Leo', gano: false, vivos: 2, pelea: 'p' }]);
    await vuelve.di({ k: 'practicasVistas', t: hay[0]!.t });
    expect(entra.datos(ANA).get('practicas')).toMatchObject({ hay: [] });
    // Al día siguiente, otra; y si está jugando, le llega.
    await entra.pasa(UNA_AL_DIA);
    await leo.cuenta(ANA);
    expect(vuelve.de('practicas')!.hay).toMatchObject([{ gano: true }]);
  });

  it('solo entre amigos de los dos lados', async () => {
    const { con, ana, leo } = await dos();
    await ana.di({ k: 'grupo', grupo: 'cuatro' });
    const eva = await con('Eva', EVA, [ANA]);
    await eva.ve(ANA);
    expect(eva.de('grupo')).toMatchObject({ grupo: '', por: 'nada' });
    await eva.cuenta(ANA);
    expect(ana.de('practicas')!.hay).toEqual([]);
    // Si lo quita, deja de verlo.
    await ana.soy_([]);
    await leo.ve(ANA);
    expect(leo.de('grupo')).toMatchObject({ grupo: '' });
  });

  it('se borra al desconectarse o a los noventa días', async () => {
    const { entra, ana, leo } = await dos();
    await ana.di({ k: 'grupo', grupo: 'cuatro' });
    await ana.di({ k: 'cierra' });
    expect(entra.datos(ANA).get('grupo')).toBeNull();
    await ana.di({ k: 'grupo', grupo: 'cuatro' });
    await leo.cuenta(ANA);
    await entra.pasa(DURA_CASA);
    expect(entra.datos(ANA).get('grupo')).toBeNull();
    expect(entra.datos(ANA).get('practicas')).toMatchObject({ hay: [], hechas: {} });
  });

  it('caben un grupo y una pelea, y nada más largo; a quien no lo entiende no le llega nada', async () => {
    const { entra, ana, leo } = await dos();
    await ana.di({ k: 'grupo', grupo: 'x'.repeat(MAX_GRUPO) });
    await leo.cuenta(ANA, true, 'y'.repeat(MAX_PELEA));
    expect(ana.de('practicas')!.hay[0]!.pelea).toHaveLength(MAX_PELEA);
    const viejo = entra(EVA);
    await viejo.soy('Eva', [ANA]);
    expect(viejo.oye.map((x) => x.k)).toEqual(['amigos']);
    await leo.cuenta(ANA, true, 'y'.repeat(MAX_PELEA + 500));
    expect(leo.cerrado).toBe(true);
  });
});

describe('practicar contra un grupo, en el juego', () => {
  const datos = new Map<string, string>();
  beforeEach(() => {
    datos.clear();
    vi.resetModules();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => datos.get(k) ?? null,
      setItem: (k: string, v: string) => void datos.set(k, v),
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  async function carga() {
    const { amigos } = await import('./amigos');
    const { practicas } = await import('./practicas');
    const { comprime } = await import('./visitas');
    amigos.lista = [{ id: LEO, nombre: 'Leo' }];
    amigos.conPracticas = true;
    const manda = vi.spyOn(amigos, 'practicas').mockReturnValue(true);
    return { practicas, comprime, manda, llega: (x: DePracticas) => amigos.onPracticas(x) };
  }
  const una = (t: number, k: Partial<Practica> = {}): Practica => ({
    id: LEO,
    nombre: 'Leo',
    casa: '',
    gano: true,
    vivos: 2,
    pelea: '',
    t,
    ...k,
  });

  it('deja su grupo solo cuando cambia', async () => {
    const { practicas, manda } = await carga();
    expect(practicas.toca()).toBe(true);
    await practicas.deja('uno');
    await practicas.deja('uno');
    expect(manda).toHaveBeenCalledTimes(1);
    expect(practicas.toca()).toBe(false);
    await practicas.deja('dos');
    expect(manda).toHaveBeenCalledTimes(2);
  });

  it('pide el de un amigo y lo abre; el que no se entiende, no', async () => {
    const { practicas, comprime, llega, manda } = await carga();
    practicas.pide(LEO);
    practicas.pide(LEO);
    expect(manda).toHaveBeenCalledTimes(1);
    expect(practicas.de(LEO)).toEqual({ fase: 'pide' });
    llega({ k: 'grupo', de: LEO, grupo: (await comprime('el grupo'))! });
    await vi.waitFor(() => expect(practicas.de(LEO)).toMatchObject({ texto: 'el grupo' }));
    llega({ k: 'grupo', de: LEO, grupo: 'esto no es' });
    await vi.waitFor(() => expect(practicas.de(LEO)).toEqual({ fase: 'no', por: 'nada' }));
  });

  it('las veces vencido: una al día, y de cero si cambia el grupo', async () => {
    vi.useFakeTimers();
    const { practicas } = await carga();
    practicas.vence(LEO, 'a|b');
    practicas.vence(LEO, 'a|b');
    expect(practicas.vencido(LEO, 'a|b')).toBe(1);
    vi.advanceTimersByTime(UNA_AL_DIA);
    practicas.vence(LEO, 'a|b');
    expect(practicas.vencido(LEO, 'a|b')).toBe(2);
    expect(practicas.vencido(LEO, 'a|c')).toBe(0);
    practicas.vence(LEO, 'a|c');
    expect(practicas.vencido(LEO, 'a|c')).toBe(1);
  });

  it('se queda con la última de cada amigo, hasta que la vea y una semana más', async () => {
    const { practicas, llega, manda } = await carga();
    const t = Date.now();
    llega({ k: 'practicas', hay: [una(t - 9), una(t - 5, { gano: false }), una(t, { id: EVA })] });
    await luego();
    expect(manda).toHaveBeenLastCalledWith({ k: 'practicasVistas', t });
    expect(practicas.porVer).toMatchObject([{ id: LEO, gano: false }]);
    practicas.vista(LEO);
    expect(practicas.porVer).toEqual([]);
    expect(practicas.recibida(LEO)).toMatchObject({ gano: false });
    // La misma otra vez no vuelve a avisar.
    llega({ k: 'practicas', hay: [una(t - 5)] });
    await luego();
    expect(practicas.porVer).toEqual([]);
    vi.useFakeTimers({ now: t + 8 * 86_400_000 });
    expect(practicas.recibida(LEO)).toBeUndefined();
  });
});
