import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { idDe } from '../../puente/codigo';
import type { DeBuzon } from '../../puente/buzon';
import {
  CADA_FOTO,
  CADA_GESTO,
  DURA_CASA,
  MAX_FOTO,
  UNA_AL_DIA,
  leeRegalo,
  leeVisitante,
  type DeVisitas,
  type Regalo,
  type Suceso,
  type Visitante,
} from '../../puente/visitas';
import type { Envio, Paquete } from './visitas';
import { pueblo } from './pueblo';

const [ANA, LEO, EVA] = (await Promise.all(
  ['Ana', 'Leo', 'Eva'].map((x) => idDe(`llave-${x}`)),
)) as [string, string, string];
const LOBO: Visitante = { nombre: 'Lobo', seed: 'x1', cls: 'explorador', sex: 'm', lvl: 7 };
const luego = () => new Promise((r) => setTimeout(r));

/** Ana tiene la taberna; Leo es su amigo. */
async function dos() {
  const entra = pueblo();
  const con = async (nombre: string, id: string, amigos: string[], aqui = true) => {
    const c = entra(id);
    const soy = (xs = amigos) =>
      c.di({ k: 'soy', llave: `llave-${nombre}`, nombre, aqui, amigos: xs, visitas: true });
    await soy();
    const de = <K extends DeBuzon['k']>(k: K) =>
      c.oye.filter((x): x is Extract<DeBuzon, { k: K }> => x.k === k).at(-1);
    return Object.assign(c, {
      soy_: soy,
      de,
      visita: (a: string) => c.di({ k: 'visita', a, heroe: LOBO }),
      casa: (foto: string, nivel = 2) => c.di({ k: 'casa', foto, nivel }),
    });
  };
  const ana = await con('Ana', ANA, [LEO]);
  const leo = await con('Leo', LEO, [ANA]);
  return { entra, con, ana, leo };
}

describe('las visitas, en el puente', () => {
  it('se entra en la de un amigo, esté o no; él ve quién ha venido', async () => {
    const { ana, leo } = await dos();
    await leo.visita(ANA);
    expect(leo.de('sinCasa')).toEqual({ k: 'sinCasa', de: ANA, por: 'nada' });
    await ana.casa('una');
    await leo.visita(ANA);
    expect(leo.de('casa')).toMatchObject({ foto: 'una', nivel: 2, propina: true, firma: true });
    expect(ana.de('visitas')).toMatchObject({
      hay: [{ k: 'vino', id: LEO, nombre: 'Leo', heroe: 'Lobo' }],
      dentro: [{ id: LEO, heroe: LOBO }],
    });
    // Mientras está dentro, ve los cambios.
    await luego();
    await leo.sale();
    await luego();
    expect(ana.de('visitas')!.dentro).toEqual([]);
  });

  it('con él dentro, le llega cada copia nueva; y si se echan los postigos, sale', async () => {
    const { entra, ana, leo } = await dos();
    await ana.casa('una');
    await leo.visita(ANA);
    // (Demasiado seguidas, no.)
    await ana.casa('pronto');
    expect(leo.de('casa')!.foto).toBe('una');
    await entra.pasa(CADA_FOTO);
    await ana.casa('dos');
    expect(leo.de('casa')).toMatchObject({ foto: 'dos', de: ANA });
    await ana.di({ k: 'cierra' });
    expect(ana.de('cerrada')).toBeDefined();
    expect(leo.de('sinCasa')).toMatchObject({ por: 'nada' });
    expect(ana.de('visitas')!.dentro).toEqual([]);
    expect(entra.datos(ANA).get('casa')).toBeNull();
  });

  it('con el dueño fuera también, y lo que se deja le espera', async () => {
    const { entra, con, ana, leo } = await dos();
    await ana.casa('una');
    await ana.sale();
    await leo.visita(ANA);
    expect(leo.de('casa')!.foto).toBe('una');
    await leo.di({ k: 'propina', a: ANA, n: 25 });
    expect(leo.de('dejado')).toEqual({ k: 'dejado', de: ANA, que: 'propina', bien: true });
    await leo.di({ k: 'firma', a: ANA, frase: 'cocina' });
    // Una al día de cada cosa.
    await leo.di({ k: 'propina', a: ANA, n: 50 });
    expect(leo.de('dejado')).toMatchObject({ que: 'propina', bien: false });
    const vuelve = await con('Ana', ANA, [LEO]);
    const { hay } = vuelve.de('visitas')!;
    expect(hay.map((x) => x.k)).toEqual(['vino', 'propina', 'firma']);
    expect(hay[1]).toMatchObject({ n: 25, heroe: 'Lobo' });
    expect(hay[2]).toMatchObject({ frase: 'cocina' });
    // Recogido, fuera; pero hoy no vale otra.
    await vuelve.di({ k: 'recogidas', t: hay[2]!.t });
    expect(vuelve.de('visitas')!.hay).toEqual([]);
    await leo.visita(ANA);
    expect(leo.de('casa')).toMatchObject({ propina: false, firma: false });
    expect(vuelve.de('visitas')!.hay).toEqual([]);
    await entra.pasa(UNA_AL_DIA);
    await leo.visita(ANA);
    expect(leo.de('casa')).toMatchObject({ propina: true, firma: true });
  });

  it('quien no es amigo de los dos, no entra; ni el que ya se ha quitado', async () => {
    const { con, ana, leo } = await dos();
    await ana.casa('una');
    const eva = await con('Eva', EVA, [ANA]);
    await eva.visita(ANA);
    await eva.di({ k: 'propina', a: ANA, n: 10 });
    expect(eva.de('sinCasa')).toMatchObject({ por: 'nada' });
    expect(eva.de('dejado')).toMatchObject({ bien: false });
    await ana.soy_([]);
    await leo.visita(ANA);
    expect(leo.de('casa')).toBeUndefined();
    expect(ana.de('visitas')).toEqual({ k: 'visitas', hay: [], dentro: [] });
  });

  it('con la torre a nivel 1 no se deja nada; ni otra cantidad, ni una frase propia', async () => {
    const { entra, ana, leo } = await dos();
    await ana.casa('una', 1);
    await leo.visita(ANA);
    expect(leo.de('casa')).toMatchObject({ nivel: 1, propina: false, firma: false });
    await leo.di({ k: 'propina', a: ANA, n: 25 });
    expect(leo.de('dejado')).toMatchObject({ bien: false });
    await entra.pasa(CADA_FOTO);
    await ana.casa('una', 2);
    const n = leo.oye.length;
    await leo.di({ k: 'propina', a: ANA, n: 9999 });
    await leo.di({ k: 'firma', a: ANA, frase: 'una frase <propia>' });
    expect(leo.oye).toHaveLength(n);
  });

  it('se le manda un regalo sin ir a verle, uno al día; y al abrirlo, lo sabe quien lo mandó', async () => {
    const { entra, con, ana, leo } = await dos();
    const espada: Regalo = { k: 'pieza', id: 'espada_guardia', r: 2, mas: 1 };
    const manda = async (r: Regalo = espada) => {
      await leo.di({ k: 'regalo', a: ANA, r });
      return leo.de('dejado');
    };
    expect(await manda()).toMatchObject({ que: 'regalo', bien: false, por: 'nada' });
    await ana.casa('una', 1);
    expect(await manda()).toMatchObject({ bien: false, por: 'polea' });
    await entra.pasa(CADA_FOTO);
    await ana.casa('una');
    expect(await manda()).toEqual({ k: 'dejado', de: ANA, que: 'regalo', bien: true });
    // Uno al día, sea lo que sea.
    expect(await manda({ k: 'ronda' })).toMatchObject({ bien: false, por: 'hoy' });
    // Su juego es de antes: no la ve, y recoger lo demás no la pierde.
    expect(ana.de('visitas')!.hay).toEqual([]);
    await ana.di({ k: 'recogidas', t: 9e15 });
    const soy = { k: 'soy', llave: 'llave-Ana', nombre: 'Ana', aqui: true, visitas: true } as const;
    await ana.sale();
    const vuelve = await con('Ana', ANA, []);
    await vuelve.di({ ...soy, amigos: [LEO], regalos: true });
    expect(vuelve.de('visitas')!.hay).toMatchObject([{ k: 'regalo', id: LEO, r: espada }]);
    await vuelve.di({ k: 'recogidas', t: 9e15 });
    expect(vuelve.de('visitas')!.hay).toEqual([]);
    // Las gracias: Leo tiene su torre abierta.
    await leo.casa('la suya');
    await leo.di({ ...soy, llave: 'llave-Leo', nombre: 'Leo', amigos: [ANA], regalos: true });
    await vuelve.di({ k: 'gracias', a: LEO, que: 'pieza' });
    await vuelve.di({ k: 'gracias', a: LEO, que: 'pieza' });
    expect(leo.de('visitas')!.hay).toMatchObject([{ k: 'gracias', id: ANA, que: 'pieza' }]);
    await entra.pasa(UNA_AL_DIA);
    expect(await manda()).toMatchObject({ bien: true });
  });

  it('de un regalo solo pasan claves y cifras, sin nada de más', () => {
    expect(leeRegalo({ k: 'mat', m: 'hierro', n: 10, name: 'Hola' })).toEqual({
      k: 'mat',
      m: 'hierro',
      n: 10,
    });
    for (const x of [
      null,
      { k: 'oro', n: 5 },
      { k: 'mat', m: 'hierro', n: 0 },
      { k: 'mat', m: 'Escríbeme a casa', n: 1 },
      { k: 'pieza', id: 'capa', r: 1.5, mas: 0 },
      { k: 'pieza', id: 'capa', r: 1 },
    ])
      expect(leeRegalo(x)).toBeNull();
  });

  it('se invita a una jarra solo a quien está dentro', async () => {
    const { ana, leo } = await dos();
    await ana.casa('una');
    await ana.di({ k: 'invita', a: LEO });
    expect(ana.de('invitado')).toMatchObject({ bien: false });
    await leo.visita(ANA);
    await ana.di({ k: 'invita', a: LEO });
    expect(ana.de('invitado')).toMatchObject({ a: LEO, bien: true });
    expect(leo.de('invita')).toEqual({ k: 'invita', de: ANA });
    await leo.di({ k: 'sale' });
    await ana.di({ k: 'invita', a: LEO });
    expect(ana.de('invitado')).toMatchObject({ bien: false });
  });

  it('quien vive ahí ve a qué sala va y lo que hace, si su juego lo entiende', async () => {
    const { entra, ana, leo } = await dos();
    await ana.casa('una');
    // Sin estar dentro, nada.
    await leo.di({ k: 'gesto', que: 'saluda' });
    await leo.visita(ANA);
    await leo.di({ k: 'va', sala: 't3' });
    await leo.di({ k: 'gesto', que: 'saluda' });
    // (Un juego de antes no lo entiende: no se le manda.)
    expect([ana.de('va'), ana.de('gesto')]).toEqual([undefined, undefined]);
    const soy = { k: 'soy', llave: 'llave-Ana', nombre: 'Ana', aqui: true } as const;
    await ana.di({ ...soy, amigos: [LEO], visitas: true, gestos: true });
    await leo.di({ k: 'va', sala: 't3' });
    expect(ana.de('va')).toEqual({ k: 'va', de: LEO, sala: 't3' });
    await entra.pasa(CADA_GESTO);
    await leo.di({ k: 'gesto', que: 'saluda' });
    expect(ana.de('gesto')).toEqual({ k: 'gesto', de: LEO, que: 'saluda' });
    // Ni seguidos, ni otra cosa, ni un texto.
    const n = ana.oye.length;
    await leo.di({ k: 'gesto', que: 'rie' });
    await entra.pasa(CADA_GESTO);
    await leo.di({ k: 'gesto', que: 'insulta' as never });
    await leo.di({ k: 'va', sala: 'una frase <propia>' });
    await leo.di({ k: 'sale' });
    const m = ana.oye.length;
    await leo.di({ k: 'va', sala: 't3' });
    expect(m).toBe(n + 1);
    expect(ana.oye).toHaveLength(m);
  });

  it('la copia caduca, no crece sin fin y un juego de antes ni se entera', async () => {
    const { entra, ana, leo } = await dos();
    await ana.casa('una');
    await entra.pasa(DURA_CASA);
    expect(entra.datos(ANA).get('casa')).toBeNull();
    await leo.visita(ANA);
    expect(leo.de('sinCasa')).toMatchObject({ por: 'nada' });
    await ana.casa('x'.repeat(MAX_FOTO + 500));
    expect(ana.cerrado).toBe(true);
    const viejo = entra(EVA);
    await viejo.soy('Eva', [ANA]);
    expect(viejo.oye.map((x) => x.k)).toEqual(['amigos']);
  });

  it('del héroe solo pasa lo que hace falta', () => {
    expect(leeVisitante({ ...LOBO, lvl: 1e9, extra: 'x', dye: 'mar' })).toEqual({
      ...LOBO,
      lvl: 99,
      dye: 'mar',
    });
    expect(leeVisitante({ ...LOBO, cls: '<b>' })).toBeNull();
    expect(leeVisitante(null)).toBeNull();
  });
});

describe('las visitas, en el juego', () => {
  const datos = new Map<string, string>();
  beforeEach(() => {
    datos.clear();
    vi.resetModules();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => datos.get(k) ?? null,
      setItem: (k: string, v: string) => void datos.set(k, v),
    });
  });
  afterEach(() => vi.unstubAllGlobals());
  async function carga() {
    const { amigos } = await import('./amigos');
    const m = await import('./visitas');
    amigos.lista = [{ id: LEO, nombre: 'Leo' }];
    amigos.conVisitas = true;
    const manda = vi.spyOn(amigos, 'visitas').mockReturnValue(true);
    return { ...m, manda, llega: (x: DeVisitas) => amigos.onVisitas(x), leo: amigos.lista[0]! };
  }
  const de = (k: object, t: number) => ({
    id: LEO,
    nombre: 'Leo',
    casa: '',
    heroe: 'Lobo',
    t,
    ...k,
  });
  const vino = (t: number) => de({ k: 'vino' }, t) as Suceso;
  const propina = (t: number) => de({ k: 'propina', n: 25 }, t) as Suceso;

  it('la copia va y vuelve entera', async () => {
    const { comprime, descomprime } = await carga();
    const texto = JSON.stringify({ sala: 'cocina ñ', n: Array.from({ length: 500 }, (_, i) => i) });
    const foto = (await comprime(texto))!;
    expect(foto.length).toBeLessThan(texto.length);
    expect(await descomprime(foto)).toBe(texto);
    await expect(descomprime((await comprime('a'.repeat(2_000_000)))!)).rejects.toThrow();
  });

  it('lo que dejan se guarda una vez, se recoge del puente y espera a que lo vea', async () => {
    const { visitas, llega, manda } = await carga();
    llega({ k: 'visitas', hay: [vino(1), propina(2)], dentro: [] });
    llega({ k: 'visitas', hay: [vino(1), propina(2)], dentro: [] });
    expect(visitas.libro.map((x) => x.k)).toEqual(['propina', 'vino']);
    expect(manda).toHaveBeenCalledWith({ k: 'recogidas', t: 2 });
    expect(visitas.porVer).toBe(2);
    visitas.visto();
    expect(visitas.porVer).toBe(1);
    visitas.cobra(visitas.libro[0]!);
    expect(visitas.porVer).toBe(0);
    expect(datos.get('jarro:visitas')).toContain('"cobrada":true');
  });

  it('dice lo que consta de antes, avisa de las que vienen y cuenta una ida al día por amigo', async () => {
    const { visitas, llega } = await carga();
    const vienen = vi.fn();
    visitas.onVienen = vienen;
    expect(visitas.consta()).toEqual({ visitas: 0, recibidas: 0, regalos: 0 });
    const gracias = (t: number) => de({ k: 'gracias', que: 'ronda' }, t) as Suceso;
    llega({
      k: 'visitas',
      hay: [vino(1), propina(2), vino(3), gracias(4), gracias(5)],
      dentro: [],
    });
    llega({ k: 'visitas', hay: [vino(3)], dentro: [] });
    expect(vienen.mock.calls).toEqual([[2]]);
    expect(visitas.ida(LEO)).toBe(true);
    expect(visitas.ida(LEO)).toBe(false);
    expect(visitas.ida('otro')).toBe(true);
    expect(visitas.consta()).toEqual({ visitas: 2, recibidas: 2, regalos: 2 });
    // Al volver a abrir el juego, igual.
    vi.resetModules();
    const otra = (await carga()).visitas;
    expect(otra.ida(LEO)).toBe(false);
    expect(otra.consta()).toEqual({ visitas: 2, recibidas: 2, regalos: 2 });
  });

  it('avisa del que entra, una vez', async () => {
    const { visitas, llega } = await carga();
    const oye = vi.fn();
    visitas.onLlega = oye;
    const dentro = [{ id: LEO, nombre: 'Leo', casa: '', heroe: LOBO }];
    llega({ k: 'visitas', hay: [], dentro });
    llega({ k: 'visitas', hay: [], dentro });
    expect(oye).toHaveBeenCalledTimes(1);
  });

  it('lo que hace el que está en la suya, sin perderlo cuando entra otro', async () => {
    const { visitas, llega } = await carga();
    const oye = vi.fn();
    visitas.onGesto = oye;
    const x = { id: LEO, nombre: 'Leo', casa: '', heroe: LOBO };
    llega({ k: 'gesto', de: LEO, que: 'rie' });
    expect(oye).not.toHaveBeenCalled();
    llega({ k: 'visitas', hay: [], dentro: [x] });
    llega({ k: 'gesto', de: LEO, que: 'rie' });
    expect(oye).toHaveBeenCalledWith(expect.objectContaining({ id: LEO }), 'rie');
    llega({ k: 'va', de: LEO, sala: 't3' });
    const { va } = visitas.dentro[0]!;
    expect(va).toMatchObject({ sala: 't3' });
    llega({ k: 'visitas', hay: [], dentro: [x] });
    expect(visitas.dentro[0]!.va).toEqual(va);
    // La misma sala otra vez: vuelve a ir.
    llega({ k: 'va', de: LEO, sala: 't3' });
    expect(visitas.dentro[0]!.va!.n).toBeGreaterThan(va!.n);
    // Se va y vuelve: empieza de nuevo.
    llega({ k: 'visitas', hay: [], dentro: [] });
    llega({ k: 'visitas', hay: [], dentro: [x] });
    expect(visitas.dentro[0]!.va).toBeUndefined();
  });

  it('entra, deja una propina y sale', async () => {
    const { visitas, comprime, llega, leo, manda } = await carga();
    visitas.entra(leo, LOBO);
    expect(visitas.visita!.fase).toBe('llama');
    const foto = (await comprime('{"v":1}'))!;
    llega({ k: 'casa', de: LEO, foto, t: 5, nivel: 2, propina: true, firma: true });
    await vi.waitFor(() => expect(visitas.visita!.fase).toBe('dentro'));
    expect(visitas.visita!.texto).toBe('{"v":1}');
    visitas.va('t3');
    expect(manda).toHaveBeenLastCalledWith({ k: 'va', sala: 't3' });
    visitas.gesto('brinda');
    expect(manda).toHaveBeenLastCalledWith({ k: 'gesto', que: 'brinda' });
    expect(visitas.visita!.va).toMatchObject({ sala: 't3' });
    expect(visitas.propina(10)).toBe(true);
    llega({ k: 'dejado', de: LEO, que: 'propina', bien: true });
    await luego();
    expect(visitas.propina(10)).toBe(false);
    visitas.sal();
    expect(manda).toHaveBeenLastCalledWith({ k: 'sale' });
    expect(visitas.visita).toBeNull();
  });

  it('el regalo: uno al día por amigo, y el suyo espera en la cesta hasta abrirlo', async () => {
    const { visitas, llega, manda } = await carga();
    const oye = vi.fn();
    visitas.onRegalo = oye;
    const x: Envio = { a: LEO, r: { k: 'pieza', id: 'capa', r: 1, mas: 0 }, item: 'i7' };
    visitas.regala(x);
    expect(manda).toHaveBeenLastCalledWith({ k: 'regalo', a: LEO, r: x.r });
    expect(visitas.mandando).toBe(true);
    llega({ k: 'dejado', de: LEO, que: 'regalo', bien: false, por: 'polea' });
    expect(oye).toHaveBeenLastCalledWith(x, false, 'polea');
    expect(visitas.tocaRegalo(LEO)).toBe(true);
    visitas.regala(x);
    llega({ k: 'dejado', de: LEO, que: 'regalo', bien: true });
    expect(oye).toHaveBeenLastCalledWith(x, true, undefined);
    expect([visitas.tocaRegalo(LEO), visitas.tocaRegalo(ANA)]).toEqual([false, true]);
    expect(datos.get('jarro:visitas')).toContain('"regalos"');
    // El que le mandan a él.
    llega({ k: 'visitas', hay: [de({ k: 'regalo', r: { k: 'ronda' } }, 3) as Suceso], dentro: [] });
    visitas.visto();
    expect(visitas.porVer).toBe(1);
    visitas.abreRegalo(visitas.libro[0] as Paquete);
    expect(visitas.porVer).toBe(0);
    expect(manda).toHaveBeenLastCalledWith({ k: 'gracias', a: LEO, que: 'ronda' });
  });

  it('una copia que no se puede abrir no entra, y el ánimo es una vez al día', async () => {
    const { visitas, llega, leo } = await carga();
    visitas.entra(leo, LOBO);
    llega({ k: 'casa', de: LEO, foto: 'esto no es', t: 5, nivel: 2 });
    await vi.waitFor(() => expect(visitas.visita).toMatchObject({ fase: 'no', por: 'rota' }));
    visitas.sal();
    expect([visitas.anima(), visitas.anima()]).toEqual([true, false]);
  });
});
