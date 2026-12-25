import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ATAQUES, RESPUESTAS, delArbol, type AtaqueId, type RespuestaId } from '../core/clases';
import { COLOR_ESPECIAL, Duelo, deClase, type Bando, type Equipo } from '../core/duelo';
import { STEP } from '../core/fight';
import { CLASSES } from '../core/generate';
import { setBeta } from '../core/motor/beta';
import { PAUSE_PARADO } from '../ui/impact';
import { ESCRITORIO } from '../world/visor/encuadre';
import { EscenaDuelo } from './escena';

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
  const sonidos: { t: number; color: string }[] = [];
  const quieto: number[] = [];
  const escena = conEscena ? new EscenaDuelo(ESCRITORIO, d, 'a') : null;
  let ahora = 0;
  if (escena) escena.onParada = (color) => sonidos.push({ t: ahora, color });
  let hecho = -1;
  let anterior = '';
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
        const px = escena.pinta(ahora, ahora).data;
        const igual = String(px.reduce((h, v) => (Math.imul(h, 31) + v) | 0, 7));
        if (igual === anterior) quieto.push(ahora);
        anterior = igual;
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
      expect(con.sonidos.map((x) => x.color)).toEqual([RESPUESTAS[r].color]);
      // El choque, un poco después de pulsar; y ahí se queda quieto el dibujo, no el motor.
      const t = con.sonidos[0]!.t;
      expect(t - con.hecho).toBeGreaterThan(0.2);
      expect(t - con.hecho).toBeLessThan(0.4);
      expect(con.quieto.some((q) => q > t && q <= t + PAUSE_PARADO + STEP)).toBe(true);
      expect(con.d.step).toBe(sin.d.step);
      expect(con.d.huella()).toBe(sin.d.huella());
      expect(con.d.events).toEqual(sin.d.events);
    }
  });
});
