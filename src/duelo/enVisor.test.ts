import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ATAQUES, RESPUESTAS, delArbol, type AtaqueId, type RespuestaId } from '../core/clases';
import { COLOR_ESPECIAL, Duelo, Maquina, deClase, type Bando, type Equipo } from '../core/duelo';
import { STEP } from '../core/fight';
import { CLASSES } from '../core/generate';
import { setBeta } from '../core/motor/beta';
import { PAUSE_PARADO } from '../ui/impact';
import { PARA_SON } from '../ui/sonPelea';
import { ESCRITORIO, MOVIL } from '../world/visor/encuadre';
import { DETRAS, DueloEnVisor } from './enVisor';

/** Los sonidos de parar. */
const PARAR = [...Object.values(PARA_SON), 'parry'];
const CUADROS = 3;

/** Un duelo en que `b` para con `respuesta` el especial de su color que le lanza el otro. */
function parada(respuesta: RespuestaId, b: Bando) {
  const otro: Bando = b === 'a' ? 'b' : 'a';
  const color = RESPUESTAS[respuesta].color;
  const suyos = (Object.keys(COLOR_ESPECIAL) as AtaqueId[]).filter(
    (a) => COLOR_ESPECIAL[a] === color,
  );
  // (Mejor uno que vaya a por quien se le diga: las de apartarse solo paran lo que va a por él.)
  const ataque = suyos.find((a) => ATAQUES[a].a === 'uno') ?? suyos[0]!;
  // Cada uno, de una clase que lo tenga.
  const lanza = CLASSES.find((c) => delArbol(c).ataques.includes(ataque))!;
  const para = CLASSES.find((c) => delArbol(c).respuestas.includes(respuesta))!;
  const eq = (semilla: string, uno: Equipo['heroes'][0]): Equipo => ({
    semilla,
    heroes: [uno, deClase('mago'), deClase('clerigo')],
  });
  const eqs = {
    [otro]: eq('ana', { ...deClase(lanza), ataque }),
    [b]: eq('leo', { ...deClase(para), respuesta }),
  } as Record<Bando, Equipo>;
  return { d: new Duelo('escena', eqs.a, eqs.b), otro };
}

/** Lo juega entero, con la escena delante o sin ella, y para en cuanto se puede. */
function juega(respuesta: RespuestaId, b: Bando, conEscena: boolean) {
  const { d, otro } = parada(respuesta, b);
  const sonidos: { t: number; son: string }[] = [];
  const quieto: number[] = [];
  let ahora = 0;
  const escena = conEscena
    ? new DueloEnVisor(ESCRITORIO, d, 'a', true, (son) => sonidos.push({ t: ahora, son }))
    : null;
  let hecho = -1;
  let anterior = -1;
  for (let i = 0; i < 400 && !d.fin && (hecho < 0 || d.step < hecho + 15); i++) {
    if (hecho < 0) {
      d.ordena(otro, { kind: 'skill', who: `${otro}0`, to: `${b}0` });
      if (d.choices(`${b}0`).respuesta?.para.includes(`${otro}0`)) {
        d.ordena(b, { kind: 'respond', who: `${b}0`, to: `${otro}0` });
        hecho = d.step;
      }
    }
    if (escena && (hecho >= 0 || d.unit(`${otro}0`)!.aviso))
      // (Hasta que para, un cuadro por paso.)
      for (let k = 0; k < (hecho < 0 ? 1 : CUADROS); k++) {
        ahora = (d.step + k / CUADROS) * STEP;
        escena.pinta(ahora, ahora);
        if (escena.va === anterior) quieto.push(ahora);
        anterior = escena.va;
      }
    d.tick();
  }
  return { d, sonidos, quieto, hecho: hecho * STEP };
}

describe('las reacciones en el duelo', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  const todas = Object.keys(RESPUESTAS) as RespuestaId[];
  it.each(todas)('%s: para, suena una vez y no cambia la pelea, en los dos sentidos', (r) => {
    for (const b of ['a', 'b'] as Bando[]) {
      const con = juega(r, b, true);
      const sin = juega(r, b, false);
      expect(con.d.events.filter((e) => e.kind === 'answer' && e.by === r)).toHaveLength(1);
      const paradas = con.sonidos.filter((x) => PARAR.includes(x.son));
      expect(paradas.map((x) => x.son)).toEqual([PARA_SON[RESPUESTAS[r].color] ?? 'parry']);
      // El choque, un poco después de pulsar; y ahí se queda quieto el dibujo, no el motor.
      const t = paradas[0]!.t;
      expect(t - con.hecho).toBeGreaterThan(0.2);
      expect(t - con.hecho).toBeLessThan(0.4);
      expect(con.quieto.some((q) => q > t && q <= t + PAUSE_PARADO + STEP)).toBe(true);
      expect(con.d.step).toBe(sin.d.step);
      expect(con.d.huella()).toBe(sin.d.huella());
      expect(con.d.events).toEqual(sin.d.events);
    }
  });
});

describe('el duelo en el visor', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  const serie = (semilla: string): Equipo => ({
    semilla,
    heroes: (['guerrero', 'mago', 'clerigo', 'explorador'] as const).map(deClase),
  });

  /** Un duelo entero entre dos máquinas, visto por `yo`: lo que tarda y lo que se enseña al acabar. */
  function entero(yo: Bando, rinde = false) {
    const d = new Duelo('entero', serie('ana'), serie('leo'));
    const maquinas = [new Maquina('a', 'x', 0.8), new Maquina('b', 'y', 0.8)];
    const v = new DueloEnVisor(MOVIL, d, yo, false, () => {});
    let detras = 0;
    let ahora = 0;
    const cuadro = () => v.pinta(d.step * STEP, ahora);
    while (!d.fin) {
      for (const m of maquinas) for (const o of m.piensa(d)) d.ordena(m.bando, o);
      if (rinde && d.step === 60) d.ordena('a', { kind: 'rendir', who: '' });
      else d.tick();
      ahora += STEP;
      cuadro();
      if (!d.fin && d.step > 5) detras = Math.max(detras, d.step * STEP - v.va);
    }
    const huella = d.huella();
    const fases: Record<string, number> = {};
    let lento = false;
    for (let i = 0; i < 300 && v.fase !== 'fin'; i++) {
      ahora += 1 / 30;
      cuadro();
      fases[v.fase] = (fases[v.fase] ?? 0) + 1 / 30;
      lento ||= v.golpe.bands > 0;
    }
    expect(d.huella()).toBe(huella);
    return { v, d, detras, fases, lento };
  }

  it('va un cuarto de segundo por detrás (algo más tras cada golpe) y nunca se queda atrás', () => {
    const { detras } = entero('a');
    expect(detras).toBeGreaterThanOrEqual(DETRAS);
    expect(detras).toBeLessThan(DETRAS + 0.45);
  }, 20_000);

  // (Pinta el duelo entero: con las demás pruebas a la vez, tarda.)
  it.each(['a', 'b'] as Bando[])(
    'acaba a cámara lenta y con su cartel, como los jefes (lo ve %s)',
    (yo) => {
      const { v, d, fases, lento } = entero(yo);
      expect(v.fase).toBe('fin');
      expect(lento).toBe(true);
      expect(fases.pelea).toBeLessThan(4);
      expect(fases.cartel).toBeGreaterThan(1);
      // De pie, los que ganan; los demás, en el suelo.
      const enPie = d.units.filter((u) => u.hp > 0).map((u) => u.id);
      expect(d.units.filter((u) => v.caja(u.id)).every((u) => enPie.includes(u.id))).toBe(true);
    },
    20_000,
  );

  it('si uno se rinde, sin golpe final: el cartel y ya', () => {
    const { lento, fases } = entero('b', true);
    expect(lento).toBe(false);
    expect(fases.cartel).toBeGreaterThan(1);
  });

  it('el aviso de un especial suena y se ve en cuanto empieza', () => {
    const d = new Duelo('avisa', serie('ana'), serie('leo'));
    const oido: number[] = [];
    let ahora = 0;
    const v = new DueloEnVisor(ESCRITORIO, d, 'a', true, (s) => s === 'swing' && oido.push(ahora));
    while (!d.unit('b0')!.aviso && d.step < 400) {
      d.ordena('b', { kind: 'skill', who: 'b0' });
      d.tick();
      ahora = d.step * STEP;
      v.pinta(ahora, ahora);
    }
    expect(oido).toHaveLength(1);
    const e = d.events.find((x) => x.kind === 'carga')!;
    expect(oido[0]! - e.step * STEP).toBeLessThanOrEqual(STEP + 1e-6);
  });

  it('se toca a cada uno donde está', () => {
    const d = new Duelo('toca', serie('ana'), serie('leo'));
    const v = new DueloEnVisor(ESCRITORIO, d, 'b');
    v.pinta(0, 0);
    for (const u of d.units) {
      const c = v.caja(u.id)!;
      expect(v.en(c.x, c.feet - 14)).toBe(u.id);
      // Los de `yo`, a la izquierda.
      expect(c.x < ESCRITORIO.w / 2).toBe(u.id.startsWith('b'));
    }
    v.elegido = 'b0';
    expect(v.marcas().aros).toHaveLength(2);
  });

  it('la flecha del que se acaba de mandar se queda, a su blanco nuevo, sin tenerlo elegido', () => {
    const d = new Duelo('flecha', serie('ana'), serie('leo'));
    const v = new DueloEnVisor(ESCRITORIO, d, 'a');
    v.pinta(0, 0);
    expect(v.marcas().flechas).toHaveLength(0);
    const punta = (id: string) => {
      const c = v.caja(id)!;
      return [c.x, c.feet];
    };
    for (const to of ['b1', 'b2']) {
      v.mandados.set('a0', to);
      expect(v.marcas().flechas).toHaveLength(1);
      expect(v.marcas().flechas[0]!.slice(2, 4)).toEqual(punta(to));
    }
    v.mandados.set('a1', 'b0');
    expect(v.marcas().flechas).toHaveLength(2);
  });

  it('al arrastrar, la flecha va con el dedo y se engancha al rival que tiene cerca', () => {
    const d = new Duelo('arrastra', serie('ana'), serie('leo'));
    const v = new DueloEnVisor(ESCRITORIO, d, 'a');
    v.pinta(0, 0);
    const c = v.caja('b1')!;
    expect(v.rivalCerca(c.x, c.feet - 10)).toBe('b1');
    // Ni a los tuyos ni al aire.
    const mio = v.caja('a3')!;
    expect(v.rivalCerca(mio.x, mio.feet)).toBeNull();
    v.apunta = { who: 'a0', x: 40, y: 20, to: null };
    expect(v.marcas().flechas[0]!.slice(2, 4)).toEqual([40, 20]);
    v.apunta = { who: 'a0', x: 40, y: 20, to: 'b1' };
    expect(v.marcas().flechas[0]!.slice(2, 4)).toEqual([c.x, c.feet]);
  });

  it('al elegido le late el contorno', () => {
    const d = new Duelo('contorno', serie('ana'), serie('leo'));
    const v = new DueloEnVisor(ESCRITORIO, d, 'a');
    const sin = v.pinta(0, 0).data.slice();
    v.elegido = 'a0';
    const con = v.pinta(0, 0).data.slice();
    expect(con).not.toEqual(sin);
    expect(v.pinta(0, 0.3).data).not.toEqual(con);
    v.elegido = null;
    expect(v.pinta(0, 0).data.slice()).toEqual(sin);
  });
});
