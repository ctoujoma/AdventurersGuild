/**
 * Muestra (24 dic): tres gestos de `gestos.ts` con dibujo propio (`vfx-especiales.ts`), para
 * decidir si se rehacen los demás. Se mueven y pegan igual; solo cambia lo que se ve. Sin enganchar
 * al juego: los pinta `tools/r3c-gestos.ts` con `NUEVOS=1`.
 */
import { GESTOS, type Gesto } from './gestos';
import type { Puesto } from './galeria';
import type { Fx } from './vfx';
import type { FxEspecial } from './vfx-especiales';

const pecho = (p: Puesto) => p.enemigo.feet - 14;
const punta = (p: Puesto, k: number): Fx => ({
  k: 'especial',
  que: 'junta',
  color: 'rojo',
  x: p.heroe.x + 1,
  y: p.heroe.feet - p.heroe.fy - 9,
  x0: 0,
  y0: 0,
  floor: p.floor,
  u: k,
  seed: 4,
});
const especial = (
  que: FxEspecial['que'],
  color: FxEspecial['color'],
  p: Puesto,
  u: number,
  x0 = 12,
  y0 = 16,
): Fx => ({
  k: 'especial',
  que,
  color,
  x: p.enemigo.x - 4,
  y: pecho(p),
  x0: p.heroe.x + x0,
  y0: p.heroe.feet - y0,
  floor: p.floor,
  u,
  seed: 3,
});

const { golpe_brutal, rayo, lluvia } = GESTOS as Record<string, Gesto>;

export const GESTOS_NUEVOS: Readonly<Record<string, Gesto>> = {
  golpe_brutal: {
    ...golpe_brutal!,
    cargaFx: (p, k) => [punta(p, k)],
    accion: (u, d) => ({ ...golpe_brutal!.accion(u, d), tiembla: u > 0.15 && u < 0.5 ? 4 : 0 }),
    fx: (p, u) => [
      especial('brutal', 'rojo', p, u),
      { k: 'dust', x: p.enemigo.x - 6, y: p.floor, a: (u - 0.15) / 0.7, w: 26 },
    ],
  },
  rayo: {
    ...rayo!,
    cargaFx: (p, k) => [{ ...punta(p, k), color: 'naranja' } as Fx],
    accion: (u, d) => ({ ...rayo!.accion(u, d), tiembla: u > 0.05 && u < 0.4 ? 2 : 0 }),
    fx: (p, u) => [especial('rayo', 'naranja', p, u)],
  },
  lluvia: {
    ...lluvia!,
    dura: 1.6,
    cargaFx: (p, k) => [
      { ...punta(p, k), color: 'azul', x: p.heroe.x + 7, y: p.heroe.feet - 24 } as Fx,
    ],
    accion: (u, d) => ({
      ...lluvia!.accion(u, d),
      enemigo: u > 0.55 && u < 1.2 ? { foe: 'hurt', dx: Math.floor(u * 14) % 2 } : {},
      tiembla: u > 0.55 && u < 1.05 ? 1 : 0,
    }),
    fx: (p, u) => [especial('flechas', 'azul', p, u, 6, 22)],
  },
};
