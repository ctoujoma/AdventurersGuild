import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GESTOS } from '../world/visor/gestos';
import {
  COLOR_ESPECIAL,
  Duelo,
  EQUIPO_SERIE,
  Maquina,
  deClase,
  deHeroe,
  equipoDe,
  equipoValido,
  ordenValida,
  turnoDe,
  type Bando,
  type Elegido,
  type Equipo,
  type OrdenDuelo,
} from './duelo';
import { RETARDO, Sincro, type MsgPaso } from './duelo-sincro';
import { delArbol } from './clases';
import { CLASSES, generateHero } from './generate';
import { Rng } from './rng';
import { setBeta } from './motor/beta';

const eq = (semilla: string, heroes: readonly Elegido[] = EQUIPO_SERIE): Equipo => ({
  semilla,
  heroes: [...heroes],
});
const con = (cls: Elegido['cls'], mas: Partial<Elegido>): Elegido => ({ ...deClase(cls), ...mas });

/** Espera a que esa orden valga (y falla si no llega nunca). */
function hasta(d: Duelo, b: Bando, o: OrdenDuelo): void {
  for (let i = 0; i < 400; i++) {
    if (d.ordena(b, o)) return;
    d.tick();
  }
  throw new Error('la orden no ha valido nunca');
}

/** Juega un duelo entero con dos máquinas. */
function juega(semilla: string, a: Equipo, b: Equipo, tino = 0.6): Duelo {
  const d = new Duelo(semilla, a, b);
  const ms = {
    a: new Maquina('a', `${semilla}-a`, tino),
    b: new Maquina('b', `${semilla}-b`, tino),
  };
  while (!d.fin) {
    for (const k of turnoDe(d.step)) for (const o of ms[k].piensa(d)) d.ordena(k, o);
    d.tick();
  }
  return d;
}

describe('el duelo', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  it('cada especial tiene su color, el de su gesto en la escena', () => {
    for (const cls of CLASSES)
      for (const id of delArbol(cls).ataques) expect(COLOR_ESPECIAL[id]).toBe(GESTOS[id]?.color);
  });

  it('las fichas de los dos son iguales; nombre y cara, de cada jugador', () => {
    const d = new Duelo('x', eq('ana'), eq('leo'));
    const [a, b] = [d.bando('a'), d.bando('b')];
    a.forEach((u, i) => {
      for (const k of ['max', 'atk', 'def', 'every', 'charge', 'row'] as const)
        expect(u[k]).toBe(b[i]![k]);
    });
    expect(new Set(a.map((u) => u.name)).size).toBe(3);
    expect(a.map((u) => u.name)).not.toEqual(b.map((u) => u.name));
  });

  it('misma semilla y mismas órdenes, la misma pelea', () => {
    const [x, y] = [1, 2].map(() => juega('igual', eq('ana'), eq('leo')));
    expect(x!.step).toBe(y!.step);
    expect(x!.huella()).toBe(y!.huella());
    expect(x!.fin).toEqual(y!.fin);
  });

  it('la Trampa no se queda esperando: clava a su blanco', () => {
    const d = new Duelo('trampa', eq('ana', [con('explorador', { ataque: 'trampa' })]), eq('leo'));
    hasta(d, 'a', { kind: 'skill', who: 'a0' });
    let clavado = false;
    for (let i = 0; i < 60 && !clavado; i++) {
      d.tick();
      clavado = d.bando('b').some((u) => (u.stun ?? 0) > 0);
    }
    expect(clavado).toBe(true);
    expect(d.unit('a0')!.trampa).toBeUndefined();
  });

  it('no gana siempre el mismo lado', () => {
    let a = 0;
    let empates = 0;
    const n = 120;
    for (let i = 0; i < n; i++) {
      const f = juega(`lado-${i}`, eq('ana'), eq('leo')).fin!;
      if (f.gana === 'a') a++;
      else if (!f.gana) empates++;
    }
    expect(empates).toBeLessThan(n * 0.1);
    expect(a / (n - empates)).toBeGreaterThan(0.36);
    expect(a / (n - empates)).toBeLessThan(0.64);
  });

  it.each(['a', 'b'] as Bando[])('sin botones, los de «%s» no lanzan especiales', (b) => {
    const d = new Duelo('quietos', eq('ana'), eq('leo'));
    while (!d.fin) d.tick();
    const suyos = new Set(d.bando(b).map((u) => u.id));
    expect(d.events.some((e) => e.kind === 'hit' && suyos.has(e.from))).toBe(true);
    expect(d.events.some((e) => e.kind === 'carga' || e.kind === 'respond')).toBe(false);
  });

  it.each(['a', 'b'] as Bando[])('una reacción de «%s» para el especial de su color', (b) => {
    const otro: Bando = b === 'a' ? 'b' : 'a';
    const lanza = [con('guerrero', { ataque: 'golpe_brutal' }), deClase('mago'), deClase('mago')];
    const para = [con('guerrero', { respuesta: 'interponerse' }), deClase('mago'), deClase('mago')];
    const equipos = { [otro]: eq('ana', lanza), [b]: eq('leo', para) } as Record<Bando, Equipo>;
    const d = new Duelo('para', equipos.a, equipos.b);
    hasta(d, otro, { kind: 'skill', who: `${otro}0` });
    expect(d.choices(`${b}0`).respuesta!.para).toEqual([`${otro}0`]);
    // Mirarlo no cambia nada; y uno no puede mandar en los del otro.
    const h = d.huella();
    d.choices(`${b}0`);
    expect(d.huella()).toBe(h);
    expect(d.ordena(otro, { kind: 'respond', who: `${b}0` })).toBe(false);
    expect(d.ordena(b, { kind: 'respond', who: `${b}0` })).toBe(true);
    const e = d.unit(`${otro}0`)!;
    expect(e.aviso).toBeUndefined();
    expect(e.stun).toBeGreaterThan(0);
    expect(d.events.some((x) => x.kind === 'answer' && x.color === 'rojo')).toBe(true);
    // Parado: no llega a salir.
    for (let i = 0; i < 40; i++) d.tick();
    expect(d.events.some((x) => x.kind === 'skill' && x.from === `${otro}0`)).toBe(false);
  });

  it('una reacción de otro color, en falso; y sin parar, el especial sale contra quien iba', () => {
    const d = new Duelo('falso', eq('ana'), eq('leo'));
    hasta(d, 'a', { kind: 'skill', who: 'a0', to: 'b0' });
    expect(d.ordena('b', { kind: 'respond', who: 'b1' })).toBe(true);
    expect(d.events.some((x) => x.kind === 'fallo' && x.from === 'b1')).toBe(true);
    d.ordena('a', { kind: 'target', who: 'a0', to: 'b1' });
    for (let i = 0; i < 40; i++) d.tick();
    const sale = d.events.find((x) => x.kind === 'skill' && x.from === 'a0');
    expect(sale).toMatchObject({ to: 'b0' });
  });

  it('rendirse acaba la pelea', () => {
    const d = new Duelo('r', eq('ana'), eq('leo'));
    d.ordena('a', { kind: 'rendir', who: '' });
    expect(d.fin).toEqual({ gana: 'b', por: 'rendido' });
  });

  it('lo que llega de fuera se mira antes', () => {
    expect(equipoValido(eq('ana'))).toEqual(eq('ana'));
    expect(equipoValido(null)).toBeNull();
    expect(equipoValido({ semilla: 'x', heroes: [] })).toBeNull();
    const malo = con('guerrero', { ataque: 'bola' });
    expect(equipoValido(eq('x', [malo, malo, malo]))).toBeNull();
    expect(ordenValida({ kind: 'auto', who: 'a0', on: true })).toBeNull();
    expect(ordenValida({ kind: 'skill', who: 'a0', to: 'b1', x: 1 })).toEqual({
      kind: 'skill',
      who: 'a0',
      to: 'b1',
    });
    expect(ordenValida('hola')).toBeNull();
  });
});

describe('los héroes de la partida', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  const suyo = (id: string, cls: Elegido['cls'], lvl: number) => ({
    ...generateHero(new Rng(id), id, { rank: 0, tab: 1, cls }),
    lvl,
    dress: { dye: 'mar' as const },
  });

  it('van los de más nivel, con lo suyo, y el resto de serie', () => {
    const [x, y] = [suyo('x', 'explorador', 2), suyo('y', 'picaro', 7)];
    const eqs = equipoDe([x, y, { ...suyo('z', 'mago', 9), status: 'muerto' }]);
    expect(eqs.map((e) => e.quien?.id)).toEqual(['y', 'x', undefined]);
    // Llega entero al otro lado.
    const viaja = JSON.parse(JSON.stringify(eq('ana', eqs))) as unknown;
    expect(equipoValido(viaja)).toEqual(eq('ana', eqs));
    const d = new Duelo('suyos', eq('ana', eqs), eq('leo'));
    expect(d.heroesDe.a[0]).toMatchObject({ id: 'a0', name: y.name, seed: y.seed, dress: y.dress });
  });

  it('el nivel no cuenta: la misma ficha que uno de prueba', () => {
    for (const cls of CLASSES) {
      const e = deHeroe(suyo(`n-${cls}`, cls, 20));
      expect(equipoValido(eq('x', [e, e, e]))).not.toBeNull();
      const prueba = { ...e, quien: undefined };
      const d = new Duelo('n', eq('x', [e]), eq('x', [prueba]));
      const [a, b] = [d.unit('a0')!, d.unit('b0')!];
      expect([a.max, a.atk, a.def, a.every]).toEqual([b.max, b.atk, b.def, b.every]);
    }
  });

  it('no traga nombres ni ropas raros', () => {
    const e = deHeroe(suyo('q', 'mago', 3));
    const con = (q: object) => equipoValido(eq('x', Array(3).fill({ ...e, quien: q })));
    expect(con({ ...e.quien, name: 'x'.repeat(99) })).toBeNull();
    expect(con({ ...e.quien, sex: 'z' })).toBeNull();
    expect(
      con({ ...e.quien, dress: { dye: 'toString' } })!.heroes[0]!.quien!.dress,
    ).toBeUndefined();
  });
});

describe('los dos al mismo paso', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  /** Dos jugadores con la red de por medio: cada mensaje tarda lo suyo (en turnos), en orden. */
  function dos(tarda: () => number) {
    const cola: { a: number; para: Bando; m: MsgPaso }[] = [];
    let ahora = 0;
    const ultimo = { a: 0, b: 0 };
    const crea = (yo: Bando) => {
      const para: Bando = yo === 'a' ? 'b' : 'a';
      return new Sincro(new Duelo('red', eq('ana'), eq('leo')), yo, 1, (m) => {
        ultimo[para] = Math.max(ultimo[para], ahora + tarda());
        cola.push({ a: ultimo[para], para, m: JSON.parse(JSON.stringify(m)) as MsgPaso });
      });
    };
    const s = { a: crea('a'), b: crea('b') };
    const turno = (quien: Bando[]) => {
      ahora++;
      for (let i = 0; i < cola.length;)
        if (cola[i]!.a <= ahora) {
          const [c] = cola.splice(i, 1);
          s[c!.para].recibe(c!.m);
        } else i++;
      for (const b of quien) s[b].avanza();
    };
    return { s, turno };
  }

  it('con retrasos y parones, acaban igual', () => {
    let n = 0;
    const { s, turno } = dos(() => [0, 1, 5, 2, 0, 9][n++ % 6]!);
    const ms = { a: new Maquina('a', 'ma'), b: new Maquina('b', 'mb') };
    let paso = { a: -1, b: -1 };
    for (let i = 0; i < 20000 && !(s.a.duelo.fin && s.b.duelo.fin); i++) {
      for (const b of ['a', 'b'] as Bando[]) {
        const d = s[b].duelo;
        if (paso[b] === d.step) continue;
        paso = { ...paso, [b]: d.step };
        for (const o of ms[b].piensa(d) as OrdenDuelo[]) s[b].pide(o);
      }
      // A ratos, uno se queda parado (la pestaña en segundo plano).
      turno(i % 400 < 30 ? ['a'] : ['a', 'b']);
    }
    expect(s.a.duelo.fin).not.toBeNull();
    expect(s.a.duelo.fin).toEqual(s.b.duelo.fin);
    expect(s.a.duelo.huella()).toBe(s.b.duelo.huella());
    expect(s.a.duelo.events.some((e) => e.kind === 'answer')).toBe(true);
    expect([s.a.distinto, s.b.distinto]).toEqual([null, null]);
  });

  it('sin noticias del otro, espera; y avisa si no ven lo mismo', () => {
    const { s, turno } = dos(() => 0);
    for (let i = 0; i < 20; i++) turno(['a']);
    expect(s.a.duelo.step).toBe(RETARDO);
    expect(s.a.esperando).toBe(true);
    s.b.duelo.unit('a0')!.hp -= 5;
    for (let i = 0; i < 40; i++) turno(['a', 'b']);
    expect(s.a.duelo.step).toBeGreaterThan(20);
    expect(s.a.distinto).toBe(10);
  });
});
