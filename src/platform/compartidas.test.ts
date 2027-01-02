import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DeBuzon } from '../../puente/buzon';
import { idDe } from '../../puente/codigo';
import {
  DURA_INVITA,
  DURA_VIAJE,
  libres,
  LENTO,
  DIA_VIVO,
  MAX_COMPARTIDAS,
  MAX_VIAJE,
  PULSO,
} from '../../puente/compartidas';
import { AWAY_DAY_SECONDS, DAY_SECONDS } from '../core/balance';
import { HOUR } from '../core/expedition';
import { newGame, reduce } from '../core/game';
import { generateHero } from '../core/generate';
import type { ExpLine, GameState } from '../core/model';
import { setBeta } from '../core/motor/beta';
import { Rng } from '../core/rng';
import { pueblo } from './pueblo';

const [ANA, LEO, EVA] = (await Promise.all(
  ['Ana', 'Leo', 'Eva'].map((x) => idDe(`llave-${x}`)),
)) as [string, string, string];
const HORA = 3_600_000;
const parte = (n = 3) => ({ n, parte: `los-${n}`, partida: 'p1' });

async function dos() {
  const entra = pueblo();
  const con = async (nombre: string, id: string, amigos: string[]) => {
    const c = entra(id);
    const soy = (aqui = true, xs = amigos) =>
      c.di({
        k: 'soy',
        llave: `llave-${nombre}`,
        nombre,
        aqui,
        amigos: xs,
        compartidas: true,
        mesa: true,
      });
    await soy();
    const de = <K extends DeBuzon['k']>(k: K) =>
      c.oye.filter((x): x is Extract<DeBuzon, { k: K }> => x.k === k).at(-1);
    const en = { id: 'x', en: ANA };
    return Object.assign(c, {
      soy_: soy,
      de,
      va: () => de('juntos')!.va,
      invita: (id = 'x', a: string | string[] = LEO, p = parte()) =>
        c.di({ k: 'juntosInvita', id, a: [a].flat(), rumbo: 'sierra', racion: 8, ...p }),
      abre: (a: string[] = [LEO], id = 'x') =>
        c.di({ k: 'juntosMesa', id, a, rumbo: 'bosque', partida: 'p1' }),
      pone: (n: number, listo = false) =>
        c.di({ k: 'juntosPone', ...en, listo, ...(n ? parte(n) : { ...parte(0), parte: '' }) }),
      rumbo: (rumbo: string) => c.di({ k: 'juntosRumbo', ...en, rumbo }),
      si: (p = parte()) => c.di({ k: 'juntosSi', ...en, ...p }),
      fuera: () => c.di({ k: 'juntosFuera', ...en }),
      ya: () => c.di({ k: 'juntosYa', ...en }),
      vota: (voto: string) => c.di({ k: 'juntosVota', ...en, clave: 'puente-5', voto }),
      quiere: (si: boolean) => c.di({ k: 'juntosQuiere', ...en, heroe: 'h7', si }),
      paso: (v: number, viaje: string, llego?: true, cierra: string[] = []) =>
        c.di({ k: 'juntosPaso', ...en, v, viaje, cierra, llego }),
    });
  };
  const ana = await con('Ana', ANA, [LEO]);
  const leo = await con('Leo', LEO, [ANA]);
  return { entra, con, ana, leo };
}
/** Y una tercera, que solo conoce a Ana. */
async function tres() {
  const d = await dos();
  await d.ana.soy_(true, [LEO, EVA]);
  return { ...d, eva: await d.con('Eva', EVA, [ANA]) };
}
/** Ya de camino. */
async function va() {
  const d = await dos();
  await d.ana.invita();
  await d.leo.si();
  return d;
}

describe('expedición con amigos, en el puente', () => {
  it('invita, le llega y al decir que sí salen los de los dos', async () => {
    const { ana, leo } = await dos();
    expect(ana.de('juntosHay')).toEqual({ k: 'juntosHay', ids: [], mesa: true });
    await ana.invita();
    expect(ana.va()).toMatchObject({
      va: false,
      seg: 0,
      gente: [
        { id: ANA, n: 3 },
        { id: LEO, n: 0 },
      ],
    });
    expect(leo.va()).toMatchObject({ id: 'x', de: ANA, rumbo: 'sierra', racion: 8, va: false });
    await leo.si(parte(2));
    for (const c of [ana, leo]) {
      expect(c.va()).toMatchObject({
        va: true,
        vivo: true,
        v: 0,
        viaje: '',
        partes: ['los-3', 'los-2'],
      });
      expect(c.va().gente[1]).toMatchObject({ nombre: 'Leo', n: 2, aqui: true });
    }
  });

  it('la invitación espera a quien no está; no caben más de seis', async () => {
    const { con, ana, leo } = await dos();
    await leo.sale();
    await ana.invita('x', LEO, parte(4));
    const vuelve = await con('Leo', LEO, [ANA]);
    expect(vuelve.de('juntosHay')!.ids).toEqual(['x']);
    await vuelve.si(parte(3));
    expect(vuelve.de('juntosNo')).toMatchObject({ por: 'llena' });
    await vuelve.si(parte(2));
    expect(ana.va().va).toBe(true);
  });

  it('antes de salir se puede retirar, decir que no, o caduca', async () => {
    const { entra, ana, leo } = await dos();
    await ana.invita();
    await ana.fuera();
    expect(leo.de('juntosNo')).toMatchObject({ id: 'x', por: 'nada' });
    expect(entra.datos(LEO).get('juntos')).toEqual([]);
    await ana.invita();
    await leo.fuera();
    expect(ana.de('juntosNo')).toMatchObject({ id: 'x', por: 'nada' });
    ana.oye.length = 0;
    await ana.invita();
    await entra.pasa(DURA_INVITA);
    expect(ana.de('juntosNo')).toMatchObject({ id: 'x', por: 'nada' });
    for (const id of [ANA, LEO]) expect(entra.datos(id).get('juntos')).toEqual([]);
    expect(entra.datos(ANA).get('juntos:x')).toBeNull();
  });

  it('la mesa: lo que pone cada uno lo ven los demás; con todos listos la saca cualquiera', async () => {
    const { ana, leo, eva } = await tres();
    await ana.abre([LEO, EVA]);
    expect(leo.va()).toMatchObject({
      mesa: true,
      va: false,
      rumbo: 'bosque',
      partes: ['', '', ''],
    });
    await leo.pone(2);
    await ana.pone(3);
    for (const x of [ana, leo, eva]) {
      expect(x.va()).toMatchObject({ va: false, partes: ['los-3', 'los-2', ''] });
      expect(x.va().gente.some((g) => g.listo)).toBe(false);
    }
    // Se le guarda un sitio a Eva: Leo no puede poner otro.
    await leo.pone(3);
    expect(leo.de('juntosNo')).toMatchObject({ por: 'caben' });
    expect(ana.va().partes![1]).toBe('los-2');
    await leo.pone(0);
    expect(ana.va().partes![1]).toBe('');
    await leo.pone(2, true);
    await ana.pone(3, true);
    // Falta Eva: solo Ana podría salir sin ella.
    await leo.ya();
    expect(ana.va().va).toBe(false);
    await eva.pone(1, true);
    expect(ana.va().va).toBe(false);
    await leo.pone(2);
    await eva.ya();
    expect(ana.va()).toMatchObject({ va: false, gente: [{}, { listo: false }, {}] });
    await leo.pone(2, true);
    await eva.ya();
    for (const x of [ana, leo, eva])
      expect(x.va()).toMatchObject({ va: true, vivo: true, partes: ['los-3', 'los-2', 'los-1'] });
  });

  it('la mesa espera a quien no está: al entrar ve lo de los demás', async () => {
    const { con, ana, leo } = await dos();
    await leo.sale();
    await ana.abre();
    await ana.pone(2, true);
    await ana.ya();
    expect(ana.va().va).toBe(false);
    const vuelve = await con('Leo', LEO, [ANA]);
    expect(vuelve.va()).toMatchObject({
      va: false,
      partes: ['los-2', ''],
      gente: [{ listo: true }, {}],
    });
    await ana.sale();
    await vuelve.pone(1, true);
    await vuelve.ya();
    expect(vuelve.va()).toMatchObject({ va: true, vivo: false });
  });

  it('cambiar a dónde van: solo quien invita, y hay que volver a decir que se está listo', async () => {
    const { ana, leo } = await dos();
    await ana.abre();
    await leo.pone(2, true);
    await leo.rumbo('sierra');
    expect(ana.va()).toMatchObject({ rumbo: 'bosque', gente: [{}, { listo: true }] });
    await ana.rumbo('sierra');
    expect(leo.va()).toMatchObject({ rumbo: 'sierra', gente: [{}, { n: 2, listo: false }] });
  });

  it('quien invita sale sin los que faltan; al caducar, igual, y si no estaba listo no hay viaje', async () => {
    const { entra, ana, leo, eva } = await tres();
    await ana.abre([LEO, EVA]);
    await eva.pone(1);
    await leo.pone(2, true);
    await ana.ya();
    expect(ana.va().va).toBe(false);
    await ana.pone(2, true);
    await ana.ya();
    expect(ana.va()).toMatchObject({ va: true, partes: ['los-2', 'los-2'] });
    expect(eva.de('juntosNo')).toMatchObject({ id: 'x', por: 'nada' });
    await ana.abre([LEO], 'y');
    expect(entra.datos(ANA).get('juntos:y')).toBeTruthy();
    await entra.pasa(DURA_INVITA);
    expect(entra.datos(ANA).get('juntos:y')).toBeNull();
  });

  it('un juego de antes no ve la mesa hasta ponerse al día; las suyas siguen saliendo solas', async () => {
    const { entra, ana, leo, con } = await dos();
    await leo.sale();
    const viejo = entra(LEO);
    const soy = { k: 'soy' as const, llave: 'llave-Leo', nombre: 'Leo', aqui: true, amigos: [ANA] };
    await viejo.di({ ...soy, compartidas: true });
    await ana.abre();
    await ana.pone(2);
    expect(viejo.oye.some((x) => x.k === 'juntos')).toBe(false);
    await viejo.di({ ...soy, compartidas: true, amigos: [ANA, EVA] });
    expect(viejo.oye.filter((x) => x.k === 'juntosHay').at(-1)).toMatchObject({ ids: ['x'] });
    expect(viejo.oye.some((x) => x.k === 'juntos')).toBe(false);
    await viejo.sale();
    expect((await con('Leo', LEO, [ANA])).va()).toMatchObject({ partes: ['los-2', ''] });
    // Invita el de antes: el nuevo pone lo suyo, dice que está listo, y salen.
    await viejo.di({
      k: 'juntosInvita',
      id: 'z',
      a: [ANA],
      rumbo: 'bosque',
      racion: 8,
      ...parte(2),
    });
    await ana.di({ k: 'juntosPone', id: 'z', en: LEO, listo: true, ...parte(1) });
    expect(ana.va()).toMatchObject({ id: 'z', va: true });
  });

  it('el paso del puente es el del juego: si cambia lo que dura un día, hay que cambiar los dos', () => {
    expect(DIA_VIVO).toBe(DAY_SECONDS);
    expect(LENTO).toBe(DAY_SECONDS / AWAY_DAY_SECONDS);
  });

  it('con todos jugando corre como la taberna; si falta uno, a tiempo real', async () => {
    const { entra, con, ana, leo } = await va();
    await entra.pasa(60_000);
    await leo.vota('a');
    expect(ana.va().seg).toBeCloseTo(60);
    await leo.sale();
    expect(ana.va()).toMatchObject({ vivo: false });
    await entra.pasa(24 * HORA);
    // Un día de verdad, un día de viaje.
    await con('Leo', LEO, [ANA]);
    expect(ana.va().vivo).toBe(true);
    expect(ana.va().seg).toBeCloseTo(60 + DIA_VIVO);
    // Detrás de otra app es como no estar.
    await ana.soy_(false);
    expect(leo.va().seg).toBeGreaterThan(0);
    expect(ana.va().vivo).toBe(false);
  });

  it('si alguien se cae sin decirlo, deja de correr al rato', async () => {
    const { entra, ana } = await va();
    await entra.pasa(PULSO + 10 * HORA);
    await ana.vota('a');
    expect(ana.va().seg).toBeCloseTo(PULSO / 1000 + 10 * 3600 * LENTO);
  });

  it('el viaje lo sube uno; a quien llega tarde se le da el bueno', async () => {
    const { ana, leo } = await va();
    await ana.paso(0, 'uno');
    expect(ana.va()).toMatchObject({ v: 1 });
    expect(ana.va().viaje).toBeUndefined();
    expect(leo.va()).toMatchObject({ v: 1, viaje: 'uno' });
    expect(leo.va().partes).toBeUndefined();
    await leo.paso(0, 'otro');
    expect(leo.va()).toMatchObject({ v: 1, viaje: 'uno' });
    await leo.paso(1, 'dos');
    expect(ana.va()).toMatchObject({ v: 2, viaje: 'dos' });
    await leo.paso(2, 'z'.repeat(MAX_VIAJE + 1));
    expect(ana.va().viaje).toBe('dos');
  });

  it('se vota: se ve lo de todos, se puede cambiar, y se cierra al decidir', async () => {
    const { ana, leo } = await va();
    await ana.vota('cruzar');
    await ana.vota('rodear');
    await leo.vota('cruzar');
    const votos = { [ANA]: 'rodear', [LEO]: 'cruzar' };
    expect(ana.va().votaciones).toEqual([{ clave: 'puente-5', desde: 0, votos }]);
    expect(leo.va().votaciones[0]!.votos).toEqual(votos);
    await leo.paso(0, 'uno', undefined, ['puente-5']);
    expect(ana.va().votaciones).toEqual([]);
  });

  it('quién quiere a cada uno que se une: lo ven todos, se puede cambiar y en casa ya no', async () => {
    const { ana, leo } = await va();
    expect(ana.va().quieren).toBeUndefined();
    await ana.quiere(true);
    await leo.quiere(true);
    await leo.quiere(false);
    const quieren = { h7: { [ANA]: true, [LEO]: false } };
    for (const c of [ana, leo]) expect(c.va().quieren).toEqual(quieren);
    // El viaje sigue y no se pierde.
    await leo.paso(0, 'uno');
    expect(ana.va().quieren).toEqual(quieren);
    await leo.paso(1, 'fin', true);
    await leo.quiere(true);
    expect(leo.va().quieren).toEqual(quieren);
  });

  it('quien se va a medio viaje sale del sorteo; quien ya ha recogido, no', async () => {
    const uno = await va();
    await uno.leo.quiere(true);
    await uno.leo.fuera();
    expect(uno.ana.va().quieren).toEqual({ h7: { [LEO]: false } });
    const dos = await va();
    await dos.leo.quiere(true);
    await dos.leo.paso(0, 'fin', true);
    await dos.leo.fuera();
    expect(dos.ana.va().quieren).toEqual({ h7: { [LEO]: true } });
  });

  it('en casa el reloj se para; cada uno recoge lo suyo y con el último se borra', async () => {
    const { entra, con, ana, leo } = await va();
    await leo.paso(0, 'fin', true);
    const { seg } = ana.va();
    await entra.pasa(HORA);
    // Recoge primero quien la guarda: sigue ahí para el otro.
    await leo.sale();
    await ana.fuera();
    expect(entra.datos(ANA).get('juntos')).toEqual([]);
    const vuelve = await con('Leo', LEO, [ANA]);
    expect(vuelve.va()).toMatchObject({ viaje: 'fin', seg, gente: [{ fuera: true }, {}] });
    await vuelve.fuera();
    expect(entra.datos(ANA).get('juntos:x')).toBeNull();
    expect(entra.datos(ANA).get('juntosCasa')).toEqual([]);
    expect(vuelve.de('juntosNo')).toBeUndefined();
  });

  it('con tres: se espera a todos, corre deprisa si están todos y cada voto llega a los demás', async () => {
    const { ana, leo, eva } = await tres();
    await ana.invita('x', [LEO, EVA], parte(2));
    await leo.si(parte(2));
    expect(ana.va().va).toBe(false);
    await eva.si(parte(2));
    for (const x of [ana, leo, eva]) {
      expect(x.va()).toMatchObject({ va: true, vivo: true });
      expect(x.va().gente.map((g) => g.n)).toEqual([2, 2, 2]);
    }
    await leo.vota('cruzar');
    await eva.vota('rodear');
    const votos = { [LEO]: 'cruzar', [EVA]: 'rodear' };
    for (const x of [ana, leo, eva]) expect(x.va().votaciones[0]!.votos).toEqual(votos);
    await eva.soy_(false);
    expect(ana.va().vivo).toBe(false);
    expect(leo.va().vivo).toBe(false);
  });

  it('con tres: quien dice que no solo se quita él; el resto sale', async () => {
    const { entra, ana, leo, eva } = await tres();
    await ana.invita('x', [LEO, EVA], parte(2));
    await leo.si(parte(2));
    await eva.fuera();
    for (const x of [ana, leo]) {
      expect(x.va()).toMatchObject({ va: true, vivo: true, partes: ['los-2', 'los-2'] });
      expect(x.va().gente.map((g) => g.id)).toEqual([ANA, LEO]);
    }
    expect(entra.datos(EVA).get('juntos')).toEqual([]);
    // Si se va el que ya se había apuntado, se sigue esperando al otro; sin nadie, no hay viaje.
    const b = await tres();
    await b.ana.invita('x', [LEO, EVA], parte(2));
    await b.leo.si(parte(2));
    await b.leo.fuera();
    expect(b.ana.va()).toMatchObject({ va: false, gente: [{ id: ANA }, { id: EVA, n: 0 }] });
    await b.eva.fuera();
    expect(b.ana.de('juntosNo')).toMatchObject({ id: 'x', por: 'nada' });
  });

  it('con tres: quien invita puede salir ya; y al caducar salen los que haya', async () => {
    const { ana, leo, eva } = await tres();
    await ana.invita('x', [LEO, EVA], parte(2));
    await ana.ya();
    expect(ana.va().va).toBe(false);
    await leo.si(parte(2));
    await leo.ya();
    expect(ana.va().va).toBe(false);
    await ana.ya();
    expect(ana.va()).toMatchObject({ va: true, vivo: true, seg: 0 });
    expect(leo.va().gente).toHaveLength(2);
    expect(eva.de('juntosNo')).toMatchObject({ id: 'x', por: 'nada' });
    // Llega tarde.
    await eva.si(parte(1));
    expect(ana.va().gente).toHaveLength(2);

    const b = await tres();
    await b.ana.invita('x', [LEO, EVA], parte(2));
    await b.leo.si(parte(2));
    // (Que alguien entre no la alarga.)
    await b.entra.pasa(DURA_INVITA / 2);
    await b.con('Eva', EVA, [ANA]);
    await b.entra.pasa(DURA_INVITA / 2);
    expect(b.leo.va()).toMatchObject({ va: true, gente: [{ id: ANA }, { id: LEO }] });
    expect(b.entra.datos(EVA).get('juntos')).toEqual([]);
  });

  it('con tres: a quien falta se le guarda un sitio, y se invita a los que se pueda', async () => {
    const { entra, ana, leo, eva } = await tres();
    await ana.invita('x', [LEO, EVA], parte(5));
    expect(ana.de('juntos')).toBeUndefined();
    await ana.invita('x', [LEO, EVA], parte(3));
    expect(libres(leo.va().gente, LEO)).toBe(2);
    await leo.si(parte(3));
    expect(leo.de('juntosNo')).toMatchObject({ por: 'llena' });
    await leo.si(parte(2));
    await eva.si(parte(1));
    expect(ana.va().va).toBe(true);
    entra.caidos.add(EVA);
    await ana.invita('y', [LEO, EVA], parte(1));
    expect(ana.va()).toMatchObject({ id: 'y', gente: [{ id: ANA }, { id: LEO }] });
  });

  it('a quien se queda fuera se le dice por qué, también si no estaba', async () => {
    const { entra, con, ana, leo } = await dos();
    await ana.soy_(true, [LEO, EVA]);
    const eva = await con('Eva', EVA, [ANA]);
    await ana.abre([LEO, EVA]);
    await ana.pone(2, true);
    await leo.pone(1, true);
    await eva.sale();
    await ana.ya();
    expect(ana.va().va).toBe(true);
    const tarde = { id: 'x', de: ANA, rumbo: 'bosque', por: 'salieron' };
    const vuelve = await con('Eva', EVA, [ANA]);
    expect(vuelve.de('juntosHay')).toMatchObject({ ids: [], tarde: [tarde] });
    // Una vez.
    expect(entra.datos(EVA).get('juntosTarde')).toEqual([]);
  });

  it('cancelada: lo sabe quien aún no estaba listo; quien sí, no', async () => {
    const { ana, leo } = await dos();
    await ana.abre();
    await ana.fuera();
    expect(leo.de('juntosNo')).toMatchObject({ id: 'x', tarde: { por: 'cancelada', de: ANA } });
    // Listo: los suyos vuelven y ya se le dice.
    await ana.abre();
    await leo.pone(2, true);
    await ana.fuera();
    expect(leo.de('juntosNo')!.tarde).toBeUndefined();
  });

  it('nadie más entra, ni invita quien no es amigo', async () => {
    const { entra, con, ana } = await va();
    const eva = await con('Eva', EVA, [ANA]);
    await eva.vota('a');
    await eva.si();
    expect(ana.va().votaciones).toEqual([]);
    // Eva le tiene en su lista, pero Ana a ella no: no se le enseña, y se quita al volver a entrar.
    ana.oye.length = 0;
    await eva.invita('y', ANA);
    expect(ana.oye).toEqual([]);
    await con('Ana', ANA, [LEO]);
    expect(entra.datos(EVA).get('juntos:y')).toBeNull();
    expect(eva.de('juntosNo')).toMatchObject({ id: 'y', por: 'nada' });
  });

  it('con tope de viajes a la vez; y si no se llega al otro, no hay invitación', async () => {
    const { entra, ana } = await dos();
    for (let i = 0; i < MAX_COMPARTIDAS; i++) await ana.invita(`v${i}`);
    await ana.invita('de-mas');
    expect(ana.de('juntosNo')).toMatchObject({ id: 'de-mas', por: 'muchas' });
    const { entra: e2, ana: a2 } = await dos();
    e2.caidos.add(LEO);
    await a2.invita();
    expect(a2.de('juntosNo')).toMatchObject({ por: 'fallo' });
    expect(e2.datos(ANA).get('juntos:x')).toBeUndefined();
    expect(entra.datos(LEO).get('juntos')).toHaveLength(MAX_COMPARTIDAS);
  });

  it('se borra si nadie la mira en mucho tiempo, o si quien la guarda se va del puente', async () => {
    const { entra, leo } = await va();
    await entra.pasa(DURA_VIAJE);
    expect(leo.de('juntosNo')).toMatchObject({ id: 'x' });
    const b = await dos();
    const ana = b.entra(ANA);
    await ana.con('Ana', [LEO]);
    await b.ana.invita();
    await b.leo.si();
    await ana.di({ k: 'borra' });
    expect(b.leo.de('juntosNo')).toMatchObject({ id: 'x' });
  });

  it('a quien no lo entiende no le llega nada', async () => {
    const { entra, ana } = await dos();
    const viejo = entra(LEO);
    await viejo.soy('Leo', [ANA]);
    await ana.invita();
    expect(viejo.oye.some((x) => x.k.startsWith('juntos'))).toBe(false);
  });
});

describe('expedición con amigos, en los juegos', () => {
  let reloj = 1e12;
  const datos = new Map<string, string>();
  beforeEach(() => {
    datos.clear();
    reloj = 1e12;
    vi.spyOn(Date, 'now').mockImplementation(() => reloj);
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => datos.get(k) ?? null,
      setItem: (k: string, v: string) => void datos.set(k, v),
    });
  });
  afterEach(() => {
    setBeta(false);
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function casa(seed: string): GameState {
    const s = newGame(seed);
    const rng = new Rng(seed);
    s.heroes = [1, 2, 3].map((i) => ({
      ...generateHero(rng, `h${i}`, { rank: 3, tab: 3, usedNames: [] }),
      lvl: 12,
      status: 'ok' as const,
    }));
    s.food = 80;
    return s;
  }

  /** Dos juegos enteros, unidos por el puente de verdad. */
  async function mundo() {
    const { entra, con, ana, leo } = await dos();
    const juego = async (c: typeof ana, amigo: string, seed: string) => {
      vi.resetModules();
      const { amigos } = await import('./amigos');
      const { compartidas } = await import('./compartidas');
      const beta = await import('../core/motor/beta');
      beta.setBeta(true);
      amigos.id = c.id;
      amigos.lista = [{ id: amigo, nombre: amigo === LEO ? 'Leo' : 'Ana' }];
      const g = {
        s: casa(seed),
        c,
        amigos,
        yo: compartidas,
        lineas: [] as ExpLine[],
        /** La pantalla: hace en la partida lo que toque. */
        cuadra() {
          for (let x = compartidas.toca(g.s); x; x = compartidas.toca(g.s))
            g.s =
              x.que === 'va'
                ? reduce(g.s, { ...x, type: 'compartidaVa' })
                : x.que === 'suelta'
                  ? reduce(g.s, { type: 'compartidaSuelta', id: x.id })
                  : reduce(g.s, { ...x, type: 'compartidaRecoge' });
        },
        conecta(si: boolean) {
          amigos.conCompartidas = si;
        },
        /** Pone a esos; con `listo`, los aparta. */
        pone: (ids: string[], raciones: number, listo = true, pociones = 0) =>
          compartidas.pone(
            g.s,
            g.mia,
            ids,
            { raciones, pociones },
            listo ? (c) => void (g.s = reduce(g.s, { type: 'compartidaSale', c })) : undefined,
          ),
        get mia() {
          return compartidas.de(g.s)[0]!;
        },
      };
      compartidas.onPasa = (_, xs) => void g.lineas.push(...xs);
      amigos.compartidas = (m) => {
        if (amigos.conCompartidas) void c.di(m);
        return amigos.conCompartidas;
      };
      c.send = (x: string) => {
        const m = JSON.parse(x) as DeBuzon;
        c.oye.push(m);
        if (m.k !== 'juntos' && m.k !== 'juntosHay' && m.k !== 'juntosNo') return;
        amigos.conCompartidas = true;
        amigos.onCompartidas(m);
      };
      await c.soy_(true, []);
      await c.soy_();
      return g;
    };
    const a = await juego(ana, LEO, 'ana');
    const b = await juego(leo, ANA, 'bea');
    const asienta = async () => {
      for (let i = 0; i < 12; i++) await new Promise((r) => setTimeout(r, 2));
      a.cuadra();
      b.cuadra();
    };
    /** Pasa el tiempo para los dos (y para el puente). */
    const pasa = async (ms: number) => {
      reloj += ms;
      await entra.pasa(ms);
      a.yo.tic();
      b.yo.tic();
      await asienta();
    };
    await asienta();
    return { entra, con, ana, a, b, asienta, pasa };
  }

  it('de la invitación a la vuelta: los dos ven lo mismo y cada uno recoge lo suyo', async () => {
    const { a, b, asienta, pasa } = await mundo();
    expect(a.yo.abre(a.s, [LEO], 'sierra')).toBeTruthy();
    await asienta();
    // Lo que va tocando Ana lo ve Bea, y nadie se aparta.
    await a.pone(['h1', 'h2', 'h3'], 9, false);
    await asienta();
    expect(b.mia.mesa[0]).toMatchObject({ raciones: 9, heroes: [{ id: 'h1' }, {}, {}] });
    expect(a.s.compartidas ?? []).toEqual([]);
    a.s.potions = 2;
    expect(await a.pone(['h1', 'h2', 'h3'], 9, true, 2)).toBe(true);
    await asienta();
    expect(a.s.compartidas).toMatchObject([{ con: 'Leo', raciones: 9, pociones: 2 }]);
    expect(a.s).toMatchObject({ food: 71, potions: 0 });
    // Se lo piensa: vuelven a casa con lo suyo, pero sigue puesto.
    a.yo.cambiaDeIdea(a.s, a.mia);
    expect(a.yo.toca(a.s)).toBeNull();
    for (let i = 0; i < 3; i++) await asienta();
    expect(a.s).toMatchObject({ food: 80, potions: 2, compartidas: [] });
    expect(b.mia.mesa[0]!.heroes).toHaveLength(3);
    await a.pone(['h1', 'h2', 'h3'], 9);
    expect(await b.pone(['h1', 'h2'], 6)).toBe(true);
    await asienta();
    expect(a.s.compartidas![0]!.va).toBeUndefined();
    expect(b.mia.vista.rumbo).toBe('sierra');
    b.yo.ya(b.mia);
    await asienta();
    expect(b.mia.viaje!.e.took).toBe(15);
    for (const g of [a, b]) {
      expect(g.s.compartidas![0]!.va).toBe(true);
      expect(g.mia.viaje!.e.heroIds).toEqual(['0.h1', '0.h2', '0.h3', '1.h1', '1.h2']);
    }
    // Hora a hora, y la ven los dos.
    await pasa(HOUR * 1000);
    expect(a.mia.viaje!.e.hours).toBe(1);
    expect(b.mia.viaje).toEqual(a.mia.viaje);
    for (let i = 0; i < 400 && a.s.compartidas!.length; i++) await pasa(HOUR * 1000);
    for (const g of [a, b]) {
      expect(g.s.compartidas).toEqual([]);
      expect(g.s.heroes.every((h) => h.status === 'ok' || h.status === 'herido')).toBe(true);
      expect(g.s.reports[0]!.exp).toBeTruthy();
      expect(g.yo.de(g.s)).toEqual([]);
    }
    // Contado una vez y en orden, lo mismo a los dos.
    expect(a.lineas).toEqual(b.lineas);
    expect(a.lineas.at(-1)!.k).toBe('llegada');
  }, 20_000);

  /** Uno de cada, y en marcha. */
  type Mundo = Awaited<ReturnType<typeof mundo>>;
  async function salen(a: Mundo['a'], b: Mundo['b'], asienta: () => Promise<void>) {
    a.yo.abre(a.s, [LEO], 'bosque');
    await asienta();
    await a.pone(['h1'], 6);
    await b.pone(['h1'], 6);
    await asienta();
    a.yo.ya(a.mia);
    await asienta();
  }

  it('si cambian a dónde van, quien estaba listo vuelve a casa y se le dice', async () => {
    const { a, b, asienta } = await mundo();
    a.yo.abre(a.s, [LEO], 'bosque');
    await asienta();
    await b.pone(['h1'], 6);
    await asienta();
    expect(b.s.food).toBe(74);
    a.yo.rumbo(a.mia, 'sierra');
    for (let i = 0; i < 12; i++) await new Promise((r) => setTimeout(r, 2));
    expect(b.yo.toca(b.s)).toMatchObject({ que: 'suelta', por: 'cambio' });
    await asienta();
    expect(b.s).toMatchObject({ food: 80, compartidas: [] });
    expect(b.mia.mesa[1]!.heroes).toHaveLength(1);
  });

  it('cada uno marca su actitud, aunque lo hagan a la vez; la ven los dos', async () => {
    const { a, b, asienta, pasa } = await mundo();
    await salen(a, b, asienta);
    a.yo.marcaActitud(a.mia, 'arriesga');
    b.yo.marcaActitud(b.mia, 'cauto');
    expect(b.yo.actitud(b.mia)).toBe('cauto');
    await asienta();
    await pasa(1000);
    for (const g of [a, b]) expect(g.mia.viaje!.e.actitudes).toEqual({ 0: 'arriesga', 1: 'cauto' });
  });

  it('con el juego cerrado no se paran a esperar votos', async () => {
    const { a, b, asienta, pasa } = await mundo();
    await salen(a, b, asienta);
    const tic = a.yo.tic.bind(a.yo);
    a.yo.tic = b.yo.tic = () => {};
    await b.c.soy_(false);
    await a.c.soy_(false);
    await pasa(5 * 24 * 60 * 60_000);
    await a.c.soy_(true);
    await asienta();
    a.yo.tic = tic;
    tic();
    await asienta();
    // (Si ya han vuelto a casa, lo que se ha contado.)
    const e = a.yo.de(a.s)[0]?.viaje?.e;
    const log = e?.log ?? a.lineas;
    expect(log.at(-1)!.h).toBeGreaterThan(24);
    let suceso = 0;
    for (const l of log) {
      if (l.k === 'suceso') suceso = l.h;
      if (typeof l.t === 'object' && l.t.k === 'expediciones.diario.prudencia')
        expect(l.h - suceso).toBeLessThan(2);
    }
  });

  it('si conduce quien va delante y se cuelga, sigue el otro', async () => {
    const { a, b, asienta, pasa } = await mundo();
    await salen(a, b, asienta);
    a.yo.tic = () => {};
    await pasa(HOUR * 1000);
    expect(b.mia.viaje!.e.hours).toBe(0);
    await pasa(6000);
    expect(b.mia.viaje!.e.hours).toBe(1);
  });

  it('retirada, rechazada o sin llegar: vuelven con sus raciones', async () => {
    const { entra, a, b, asienta } = await mundo();
    const invita = async () => {
      a.yo.abre(a.s, [LEO], 'bosque');
      await asienta();
      if (a.yo.de(a.s).length) await a.pone(['h1'], 5);
    };
    await invita();
    await asienta();
    expect(a.s.food).toBe(75);
    a.yo.fuera(a.mia);
    await asienta();
    expect(a.s).toMatchObject({ food: 80, compartidas: [] });
    expect(b.yo.de(b.s)).toEqual([]);
    await invita();
    await asienta();
    b.yo.fuera(b.mia);
    await asienta();
    expect(a.s).toMatchObject({ food: 80, compartidas: [] });
    entra.caidos.add(LEO);
    await invita();
    await asienta();
    expect(a.s).toMatchObject({ food: 80, compartidas: [] });
    expect(a.s.heroes[0]!.status).toBe('ok');
  });

  it('invita a dos y uno dice que no: lo dice, y el viaje lleva a los que van', async () => {
    const { con, ana, a, b, asienta } = await mundo();
    a.amigos.lista = [...a.amigos.lista, { id: EVA, nombre: 'Eva' }];
    await ana.soy_(true, [LEO, EVA]);
    const eva = await con('Eva', EVA, [ANA]);
    const sin: string[][] = [];
    a.yo.onSin = (_, xs) => void sin.push(xs);
    a.yo.abre(a.s, [LEO, EVA], 'bosque');
    await asienta();
    await a.pone(['h1'], 5);
    await asienta();
    expect(a.s.compartidas![0]!.con).toMatch(/^Leo \S+ Eva$/);
    await b.pone(['h1', 'h2'], 10);
    await asienta();
    // (Leo no conoce a Eva, que aún no ha contestado.)
    expect(b.yo.con(b.mia)).toBe('Ana');
    expect(a.s.compartidas![0]!.va).toBeUndefined();
    await eva.di({ k: 'juntosFuera', id: a.mia.id, en: ANA });
    await asienta();
    expect(sin).toEqual([['Eva']]);
    expect(a.yo.faltan(a.mia)).toEqual([]);
    a.yo.ya(a.mia);
    await asienta();
    expect(a.s.compartidas![0]).toMatchObject({ va: true, con: 'Leo' });
    expect(a.mia.viaje!.e.heroIds).toEqual(['0.h1', '1.h1', '1.h2']);
  });

  it('sin conexión no se toca nada; una partida que ya no los tiene fuera, se sale', async () => {
    const { entra, a, b, asienta } = await mundo();
    const antes = a.s;
    await salen(a, b, asienta);
    a.conecta(false);
    expect(a.yo.toca(a.s)).toBeNull();
    a.conecta(true);
    // Otra partida en el mismo navegador: ni se ve ni se toca.
    a.s = casa('otra');
    await asienta();
    expect(a.yo.de(a.s)).toEqual([]);
    expect(b.mia.vista.gente[0]!.fuera).toBeUndefined();
    // Una copia de antes de salir: ya están en casa.
    a.s = antes;
    await asienta();
    await asienta();
    expect(b.mia.vista.gente[0]!.fuera).toBe(true);
    expect(entra.datos(ANA).get('juntos')).toEqual([]);
  });
});
