import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DeBuzon } from '../../puente/buzon';
import { idDe } from '../../puente/codigo';
import {
  DURA_INVITA,
  DURA_VIAJE,
  LENTO,
  MAX_COMPARTIDAS,
  MAX_VIAJE,
  PULSO,
} from '../../puente/compartidas';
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
      });
    await soy();
    const de = <K extends DeBuzon['k']>(k: K) =>
      c.oye.filter((x): x is Extract<DeBuzon, { k: K }> => x.k === k).at(-1);
    const en = { id: 'x', en: ANA };
    return Object.assign(c, {
      soy_: soy,
      de,
      va: () => de('juntos')!.va,
      invita: (id = 'x', a = LEO, p = parte()) =>
        c.di({ k: 'juntosInvita', id, a, rumbo: 'sierra', racion: 8, ...p }),
      si: (p = parte()) => c.di({ k: 'juntosSi', ...en, ...p }),
      fuera: () => c.di({ k: 'juntosFuera', ...en }),
      vota: (voto: string) => c.di({ k: 'juntosVota', ...en, clave: 'puente-5', voto }),
      paso: (v: number, viaje: string, llego?: true, cierra: string[] = []) =>
        c.di({ k: 'juntosPaso', ...en, v, viaje, cierra, llego }),
    });
  };
  const ana = await con('Ana', ANA, [LEO]);
  const leo = await con('Leo', LEO, [ANA]);
  return { entra, con, ana, leo };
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
    expect(ana.de('juntosHay')).toEqual({ k: 'juntosHay', ids: [] });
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
    expect(ana.va().seg).toBeCloseTo(60 + 360);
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
    const { entra, con, ana, leo } = await dos();
    const eva = await con('Eva', EVA, [ANA]);
    await ana.invita('x', LEO, parte(2));
    // (Aún no se puede invitar a dos desde el juego: se añade aquí a la tercera.)
    const d = entra.datos(ANA).get('juntos:x') as { gente: object[] };
    d.gente.push({ id: EVA, nombre: '', n: 0, partida: '', parte: '', aqui: false });
    entra.datos(EVA).set('juntos', [{ id: 'x', en: ANA }]);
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
    const { entra, ana, leo } = await dos();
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
        yo: compartidas,
        lineas: [] as ExpLine[],
        /** La pantalla: hace en la partida lo que toque. */
        cuadra() {
          for (let x = compartidas.toca(g.s); x; x = compartidas.toca(g.s))
            g.s =
              x.que === 'va'
                ? reduce(g.s, { type: 'compartidaVa', id: x.id })
                : x.que === 'suelta'
                  ? reduce(g.s, { type: 'compartidaSuelta', id: x.id })
                  : reduce(g.s, { ...x, type: 'compartidaRecoge' });
        },
        conecta(si: boolean) {
          amigos.conCompartidas = si;
        },
        sale: (x: Parameters<Parameters<typeof compartidas.invita>[5]>[0]) => {
          g.s = reduce(g.s, { type: 'compartidaSale', c: x });
        },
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
    return { entra, a, b, asienta, pasa };
  }

  it('de la invitación a la vuelta: los dos ven lo mismo y cada uno recoge lo suyo', async () => {
    const { a, b, asienta, pasa } = await mundo();
    expect(await a.yo.invita(a.s, LEO, 'sierra', 3, ['h1', 'h2', 'h3'], a.sale)).toBe(true);
    await asienta();
    expect(a.s.compartidas).toMatchObject([{ con: 'Leo', raciones: 9 }]);
    expect(a.s.compartidas![0]!.va).toBeUndefined();
    expect(b.mia.vista.rumbo).toBe('sierra');
    expect(await b.yo.acepta(b.s, b.mia, ['h1', 'h2'], b.sale)).toBe(true);
    await asienta();
    for (const g of [a, b]) {
      expect(g.s.compartidas![0]!.va).toBe(true);
      expect(g.mia.viaje!.e.heroIds).toEqual(['0.h1', '0.h2', '0.h3', '1.h1', '1.h2']);
    }
    // Una hora de viaje cada 15 s, y la ven los dos.
    await pasa(15_000);
    expect(a.mia.viaje!.e.hours).toBe(1);
    expect(b.mia.viaje).toEqual(a.mia.viaje);
    for (let i = 0; i < 400 && a.s.compartidas!.length; i++) await pasa(15_000);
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

  it('si conduce quien va delante y se cuelga, sigue el otro', async () => {
    const { a, b, asienta, pasa } = await mundo();
    await a.yo.invita(a.s, LEO, 'bosque', 6, ['h1'], a.sale);
    await asienta();
    await b.yo.acepta(b.s, b.mia, ['h1'], b.sale);
    await asienta();
    a.yo.tic = () => {};
    await pasa(15_000);
    expect(b.mia.viaje!.e.hours).toBe(0);
    await pasa(6000);
    expect(b.mia.viaje!.e.hours).toBe(1);
  });

  it('retirada, rechazada o sin llegar: vuelven con sus raciones', async () => {
    const { entra, a, b, asienta } = await mundo();
    const invita = () => a.yo.invita(a.s, LEO, 'bosque', 5, ['h1'], a.sale);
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

  it('sin conexión no se toca nada; una partida que ya no los tiene fuera, se sale', async () => {
    const { entra, a, b, asienta } = await mundo();
    const antes = a.s;
    await a.yo.invita(a.s, LEO, 'bosque', 5, ['h1'], a.sale);
    await asienta();
    await b.yo.acepta(b.s, b.mia, ['h1'], b.sale);
    await asienta();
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
