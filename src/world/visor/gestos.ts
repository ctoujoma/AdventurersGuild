/**
 * R3 (parte 4): el gesto y el efecto de cada especial de héroe, los aprobados en la página «R3c
 * gestos de los héroes» (`tools/r3c-gestos.ts` saca de aquí sus animaciones). Cada uno: su color,
 * su aviso, el arma con que se dibujó, cuándo pega (`pega`, s desde que empieza la acción: ahí cae
 * el golpe del motor), cómo se mueven el héroe y su blanco (`accion`) y sus efectos (`fx`).
 *
 * Se escriben con el enemigo a la derecha (`dir` 1) y en distancias de la escena (`Sitio`); con el
 * enemigo a la izquierda, `espejo` les da la vuelta.
 */
import { ATAQUES, type Aviso } from '../../core/clases';
import type { LeyendaId } from '../../data/hilos';
import type { FxEspecial } from './vfx-especiales';
import type { ColorR3 } from './vfx-r3';
import type { Actor, Actores, Puesto } from './galeria';
import type { Fx } from './vfx';
import type { Spr } from './vfx-util';
import type { WeaponId } from '../weapons';

/** Lo que dura el aviso (s de verdad): el de `core/clases.ts`, el mismo que usa el motor. */
export { AVISO, type Aviso } from '../../core/clases';

/**
 * Dónde está todo antes de moverse: el héroe (`x0`) y lo que hay hasta su blanco (`dist`, px), con
 * el enemigo a la derecha.
 */
export interface Sitio {
  x0: number;
  dist: number;
}

export interface Gesto {
  color: ColorR3;
  aviso: Aviso;
  /** El arma con que se ve en la página (en la pelea, la que lleve). */
  arma: WeaponId;
  /** Cuándo pega (s desde que empieza la acción). */
  pega: number;
  /** Lo que dura la acción (s; sin esto, 1,2). */
  dura?: number;
  /** La postura y el arma mientras avisa (sin esto, agachado con el arma atrás). */
  carga?: (k: number) => Actor;
  /** Lo que se ve mientras avisa, además de la firma y el icono. */
  cargaFx?: (p: Puesto, k: number, s: number) => Fx[];
  /** Lo que se mueven en la acción (`u`: s desde que empieza). */
  accion: (u: number, d: Sitio) => Actores;
  /** Los efectos de la acción (`p`: dónde están ya movidos). */
  fx: (p: Puesto, u: number, d: Sitio) => Fx[];
}

/** Lo que dura la acción de un gesto. */
export const duraDe = (g: Gesto): number => g.dura ?? 1.2;

/** Su postura mientras avisa (`k`, de 0 a 1; sin la suya, agachado con el arma atrás). */
export const posturaCarga = (g: Gesto, k: number): Actor =>
  g.carga?.(k) ?? { pose: 'windup', dy: 1 };

/** Lo que se ve mientras avisa: la firma a sus pies, el icono sobre la cabeza y lo suyo. */
export function fxCarga(g: Gesto, p: Puesto, k: number, s: number): Fx[] {
  return [
    { k: 'firma', x: p.heroe.x, floor: p.floor, rx: 9, color: g.color, a: k * 0.98 },
    { k: 'icono', x: p.heroe.x, y: cabeza(p.heroe) - 4, color: g.color, a: k * 0.98 },
    ...(g.cargaFx?.(p, k, s) ?? []),
  ];
}

/** Lo que separa a un héroe pegado de su enemigo (px). */
const CONTACTO = 34;
/** Lo que avanza un héroe hasta pegar a su blanco. */
const pega = (d: Sitio) => Math.max(0, d.dist - CONTACTO);
/** Dónde deja el cepo la Trampa: entre las dos líneas. */
const cepoDe = (d: Sitio) => Math.min(36, Math.round(d.dist / 2));

const at = (s: number, t0: number, d: number) => (s - t0) / d;
const entre = (s: number, a: number, b: number) => s >= a && s < b;
const tramo = (s: number, a: number, b: number) => Math.max(0, Math.min(1, (s - a) / (b - a)));
const suave = (k: number) => 1 - (1 - k) ** 2;
const pecho = (x: Spr) => x.feet - 14;
const cabeza = (x: Spr) => x.feet - x.fy + 2;
const ancho = (x: Spr) => Math.max(8, Math.round(x.img.w / 2) + 2);
/** El enemigo, tocado: retrocede `d` px y vuelve. */
const tocado = (u: number, t0: number, d = 8, dura = 0.5): Actor | undefined =>
  entre(u, t0, t0 + dura)
    ? { foe: 'hurt', dx: Math.round(d * (1 - tramo(u, t0, t0 + dura)) ** 0.5) }
    : undefined;
/** Ir y volver: de 0 a `d` entre `a` y `b`, quieto, y de vuelta entre `c` y `e`. */
const vaYVuelve = (u: number, a: number, b: number, c: number, e: number, d: number) =>
  u < b ? d * suave(tramo(u, a, b)) : d * (1 - suave(tramo(u, c, e)));
/** Una estela detrás de quien corre: `x(t)` y `y(t)` en los instantes de antes. */
const rastro = (u: number, x: (t: number) => number, y: (t: number) => number) => {
  const pts: [number, number][] = [];
  for (let i = 6; i >= 1; i--) pts.push([x(u - i * 0.025), y(u - i * 0.025)]);
  return pts;
};

/** La fuerza que se junta en el arma mientras avisa (`dx`, `alto`: dónde, desde los pies). */
const junta = (p: Puesto, k: number, color: FxEspecial['color'], dx = 1, alto?: number): Fx => ({
  ...especial('junta', color, p, k),
  x: p.heroe.x + dx,
  y: p.heroe.feet - (alto ?? p.heroe.fy + 9),
});
/** Un especial con dibujo propio (`vfx-especiales.ts`); `dx`, `alto`: de dónde sale. */
const especial = (
  que: FxEspecial['que'],
  color: FxEspecial['color'],
  p: Puesto,
  u: number,
  dx = 12,
  alto = 16,
): FxEspecial => ({
  k: 'especial',
  que,
  color,
  x: p.enemigo.x - 4,
  y: pecho(p.enemigo),
  x0: p.heroe.x + dx,
  y0: p.heroe.feet - alto,
  dir: 1,
  floor: p.floor,
  u,
  seed: 3,
});

export const GESTOS: Readonly<Record<string, Gesto>> = {
  // ---------------- Guerrero ----------------
  escudazo: {
    pega: 0.18,
    color: 'rojo',
    aviso: 'rapido',
    arma: 'escudo',
    carga: () => ({ pose: 'windup', dy: 1, giro: 0 }),
    accion: (u, d) => ({
      heroe: {
        dx: vaYVuelve(u, 0, 0.18, 0.7, 0.95, pega(d)),
        pose: entre(u, 0, 0.35) ? 'thrust' : 'ready',
        giro: 0,
      },
      enemigo: entre(u, 0.18, 1.2)
        ? { foe: 'hurt', dx: Math.round(10 * suave(tramo(u, 0.18, 0.35))) }
        : {},
      tiembla: entre(u, 0.18, 0.32) ? 2 : 0,
    }),
    fx: (p, u, d) => [
      ...(entre(u, 0, 0.22)
        ? [
            {
              k: 'estela' as const,
              pts: rastro(
                u,
                (t) => d.x0 + pega(d) * suave(tramo(t, 0, 0.18)),
                () => p.floor - 8,
              ),
              color: 'rojo' as const,
            },
          ]
        : []),
      {
        k: 'escudo',
        x: p.heroe.x + 8,
        y: pecho(p.heroe),
        dir: 1,
        color: 'rojo',
        a: at(u, 0.18, 0.3),
      },
      {
        k: 'golpe',
        x: p.heroe.x + 10,
        y: pecho(p.heroe),
        color: 'rojo',
        a: at(u, 0.18, 0.45),
        big: true,
        seed: 3,
      },
      { k: 'dust', x: p.heroe.x, y: p.floor, a: at(u, 0.16, 0.4), w: 8 },
      ...(u > 0.35
        ? [{ k: 'estado' as const, estado: 'aturdido' as const, spr: p.enemigo, t: u, seed: 1 }]
        : []),
    ],
  },
  golpe_brutal: {
    pega: 0.15,
    color: 'rojo',
    aviso: 'lento',
    arma: 'hacha',
    carga: (k) => ({ pose: 'up', dx: Math.round(Math.sin(k * 80) * (k > 0.6 ? 1 : 0)) }),
    cargaFx: (p, k) => [junta(p, k, 'rojo')],
    accion: (u, d) => ({
      heroe: {
        dx: vaYVuelve(u, 0, 0.15, 0.75, 1.0, pega(d)),
        pose: entre(u, 0, 0.12) ? 'up' : entre(u, 0.12, 0.5) ? 'strike' : 'ready',
      },
      enemigo: tocado(u, 0.15, 10, 0.6) ?? {},
      tiembla: entre(u, 0.15, 0.5) ? 4 : 0,
    }),
    fx: (p, u) => [
      especial('brutal', 'rojo', p, u),
      { k: 'dust', x: p.enemigo.x - 6, y: p.floor, a: at(u, 0.15, 0.7), w: 26 },
    ],
  },

  tajo: {
    pega: 0.2,
    color: 'azul',
    aviso: 'medio',
    arma: 'espada',
    accion: (u, d) => ({
      heroe: {
        dx: vaYVuelve(u, 0, 0.15, 0.7, 0.95, Math.max(0, pega(d) - 6)),
        pose: entre(u, 0.1, 0.4) ? 'strike' : entre(u, 0, 0.1) ? 'windup' : 'ready',
      },
      enemigo: tocado(u, 0.2) ?? {},
    }),
    fx: (p, u) => [
      {
        k: 'estela',
        pts:
          u > 0.12 && u < 0.4
            ? Array.from({ length: 9 }, (_, i) => {
                const an = -1.2 + (i / 8) * 2.4 * tramo(u, 0.12, 0.25);
                return [p.heroe.x + 8 + Math.cos(an) * 18, pecho(p.heroe) + Math.sin(an) * 10] as [
                  number,
                  number,
                ];
              })
            : [],
        color: 'azul',
      },
      { k: 'slash', x: p.heroe.x + 12, y: pecho(p.heroe), dir: 1, a: at(u, 0.12, 0.3), big: true },
      {
        k: 'golpe',
        x: p.enemigo.x - 8,
        y: pecho(p.enemigo),
        color: 'azul',
        a: at(u, 0.2, 0.45),
        seed: 2,
      },
    ],
  },
  desgarro: {
    pega: 0.2,
    color: 'verde',
    aviso: 'medio',
    arma: 'hacha',
    dura: 2,
    accion: (u, d) => {
      const k = Math.floor(tramo(u, 0.15, 0.75) * 6);
      return {
        heroe: {
          dx: vaYVuelve(u, 0, 0.15, 1.4, 1.7, pega(d)),
          pose: u < 0.15 || u > 0.75 ? 'ready' : k % 2 ? 'windup' : 'strike',
        },
        enemigo: entre(u, 0.2, 0.85) ? { foe: 'hurt', dx: (k % 2) * 2 } : {},
        tiembla: entre(u, 0.2, 0.75) && k % 2 === 0 ? 1 : 0,
      };
    },
    fx: (p, u) => [
      ...[0.2, 0.4, 0.6].map((t, i): Fx => ({
        k: 'slash',
        x: p.enemigo.x - 8,
        y: pecho(p.enemigo) - 2 + i * 2,
        dir: i % 2 ? -1 : 1,
        a: at(u, t, 0.2),
        big: false,
      })),
      { k: 'claw', x: p.enemigo.x - 4, y: pecho(p.enemigo), dir: -1, a: at(u, 0.6, 0.4) },
      ...(u > 0.8
        ? [
            {
              k: 'estado' as const,
              estado: 'sangrado' as const,
              spr: p.enemigo,
              t: u - 0.8,
              seed: 3,
              cifra: 2,
            },
          ]
        : []),
    ],
  },
  provocar: {
    pega: 0.12,
    color: 'amarillo',
    aviso: 'rapido',
    arma: 'escudo',
    accion: (u) => ({
      heroe: {
        pose: entre(u, 0, 0.12) || entre(u, 0.3, 0.42) ? 'up' : 'ready',
        giro: 0,
      },
      tiembla: entre(u, 0.12, 0.2) || entre(u, 0.42, 0.5) ? 1 : 0,
    }),
    fx: (p, u) => [
      {
        k: 'golpe',
        x: p.heroe.x + 7,
        y: pecho(p.heroe) - 2,
        color: 'amarillo',
        a: at(u, 0.12, 0.35),
        seed: 1,
        lado: 1,
      },
      {
        k: 'golpe',
        x: p.heroe.x + 7,
        y: pecho(p.heroe) - 2,
        color: 'amarillo',
        a: at(u, 0.42, 0.35),
        seed: 2,
        lado: 1,
      },
      {
        k: 'onda',
        x: p.heroe.x + 8,
        floor: p.floor,
        dir: 1,
        len: p.enemigo.x - p.heroe.x,
        a: at(u, 0.15, 0.6),
        seed: 2,
      },
      {
        k: 'icono',
        x: p.enemigo.x,
        y: cabeza(p.enemigo) - 2,
        color: 'amarillo',
        a: at(u, 0.5, 0.7),
      },
      {
        k: 'circulo',
        x: p.heroe.x,
        floor: p.floor,
        r: 9,
        color: 'amarillo',
        a: at(u, 0.4, 0.9),
        t: u,
      },
    ],
  },
  // ---------------- Pícaro ----------------
  punalada: {
    pega: 0.32,
    color: 'rojo',
    aviso: 'rapido',
    arma: 'daga',
    accion: (u, d) => {
      const ida = tramo(u, 0, 0.3);
      const vuelta = tramo(u, 0.7, 1);
      const x = u < 0.7 ? (pega(d) + 46) * suave(ida) : (pega(d) + 46) * (1 - suave(vuelta));
      const y = u < 0.7 ? -Math.sin(ida * Math.PI) * 26 : -Math.sin(vuelta * Math.PI) * 20;
      return {
        heroe: {
          dx: x,
          dy: y,
          pose: entre(u, 0.3, 0.5) ? 'thrust' : u < 0.3 || u > 0.7 ? 'up' : 'ready',
        },
        enemigo: tocado(u, 0.32, -6) ?? {},
        tiembla: entre(u, 0.32, 0.42) ? 2 : 0,
      };
    },
    fx: (p, u, d) => [
      ...(entre(u, 0.02, 0.34)
        ? [
            {
              k: 'estela' as const,
              pts: rastro(
                u,
                (t) => d.x0 + (pega(d) + 46) * suave(tramo(t, 0, 0.3)),
                (t) => p.floor - 10 - Math.sin(tramo(t, 0, 0.3) * Math.PI) * 26,
              ),
              color: 'rojo' as const,
            },
          ]
        : []),
      {
        k: 'golpe',
        x: p.enemigo.x + 6,
        y: pecho(p.enemigo),
        color: 'rojo',
        a: at(u, 0.32, 0.45),
        big: true,
        seed: 4,
      },
      {
        k: 'bits',
        x: p.enemigo.x + 4,
        y: pecho(p.enemigo),
        floor: p.floor,
        dir: -1,
        a: at(u, 0.32, 0.6),
        seed: 3,
        cols: [0xff3326a2, 0xff261a6b],
        n: 8,
      },
      { k: 'dust', x: p.enemigo.x + 46, y: p.floor, a: at(u, 0.3, 0.4), w: 6 },
      { k: 'dust', x: p.heroe.x, y: p.floor, a: at(u, 1, 0.4), w: 6 },
    ],
  },
  // La Danza de hojas (4d, rama Sombra): salta por encima de la primera línea, da vueltas
  // entre los de la segunda y vuelve.
  danza: {
    pega: 0.38,
    color: 'azul',
    aviso: 'medio',
    arma: 'daga',
    dura: 1.3,
    accion: (u, d) => {
      const lejos = pega(d) + 60;
      const ida = tramo(u, 0, 0.34);
      const vuelta = tramo(u, 0.8, 1.1);
      const x = u < 0.8 ? lejos * suave(ida) : lejos * (1 - suave(vuelta));
      const y = u < 0.8 ? -Math.sin(ida * Math.PI) * 34 : -Math.sin(vuelta * Math.PI) * 24;
      return {
        heroe: {
          dx: x,
          dy: y,
          pose: entre(u, 0.34, 0.8) ? (Math.floor(u * 12) % 2 ? 'thrust' : 'ready') : 'up',
        },
        enemigo: tocado(u, 0.38, -6) ?? {},
        tiembla: entre(u, 0.38, 0.48) ? 2 : 0,
      };
    },
    fx: (p, u, d) => [
      ...(entre(u, 0.02, 0.38)
        ? [
            {
              k: 'estela' as const,
              pts: rastro(
                u,
                (t) => d.x0 + (pega(d) + 60) * suave(tramo(t, 0, 0.34)),
                (t) => p.floor - 10 - Math.sin(tramo(t, 0, 0.34) * Math.PI) * 34,
              ),
              color: 'azul' as const,
            },
          ]
        : []),
      ...[0.38, 0.52, 0.66].map((t0, i) => ({
        k: 'golpe' as const,
        x: p.heroe.x + (i % 2 ? -8 : 10),
        y: pecho(p.heroe) - i * 3,
        color: 'azul' as const,
        a: at(u, t0, 0.3),
        seed: 5 + i,
      })),
      { k: 'dust', x: p.heroe.x, y: p.floor, a: at(u, 0.34, 0.4), w: 8 },
      { k: 'dust', x: p.heroe.x, y: p.floor, a: at(u, 1.1, 0.4), w: 6 },
    ],
  },
  cuchillo: {
    pega: 0.4,
    color: 'naranja',
    aviso: 'rapido',
    arma: 'daga',
    accion: (u) => ({
      heroe: {
        pose: entre(u, 0, 0.1) ? 'windup' : entre(u, 0.1, 0.3) ? 'strike' : 'ready',
        sinArma: entre(u, 0.12, 0.6),
      },
      enemigo: tocado(u, 0.4) ?? {},
    }),
    fx: (p, u) => [
      {
        k: 'daga',
        x0: p.heroe.x + 8,
        x1: p.enemigo.x - 8,
        y: pecho(p.heroe) - 2,
        a: at(u, 0.12, 0.28),
      },
      {
        k: 'golpe',
        x: p.enemigo.x - 8,
        y: pecho(p.heroe) - 2,
        color: 'naranja',
        a: at(u, 0.4, 0.45),
        seed: 6,
      },
    ],
  },
  hoja_veneno: {
    pega: 0.18,
    color: 'verde',
    aviso: 'rapido',
    arma: 'daga',
    cargaFx: (p, k, s) =>
      (s * 3) % 1 < 0.5 ? [{ k: 'dust', x: p.heroe.x + 6, y: p.floor - 1, a: k % 1, w: 2 }] : [],
    accion: (u, d) => ({
      heroe: {
        dx: vaYVuelve(u, 0, 0.15, 0.55, 0.8, pega(d)),
        pose: entre(u, 0.1, 0.35) ? 'thrust' : 'ready',
      },
      enemigo: tocado(u, 0.18) ?? {},
    }),
    fx: (p, u) => [
      {
        k: 'golpe',
        x: p.enemigo.x - 8,
        y: pecho(p.enemigo),
        color: 'verde',
        a: at(u, 0.18, 0.4),
        seed: 7,
      },
      {
        k: 'veneno',
        x: p.enemigo.x,
        top: cabeza(p.enemigo),
        feet: p.floor,
        a: at(u, 0.2, 1),
        seed: 2,
      },
      ...(u > 0.4
        ? [{ k: 'estado' as const, estado: 'veneno' as const, spr: p.enemigo, t: u, seed: 2 }]
        : []),
    ],
  },
  golpe_bajo: {
    pega: 0.22,
    color: 'morado',
    aviso: 'rapido',
    arma: 'daga',
    carga: () => ({ pose: 'windup', dy: 2 }),
    accion: (u, d) => ({
      heroe: {
        dx: vaYVuelve(u, 0, 0.2, 0.7, 0.95, pega(d)),
        dy: entre(u, 0, 0.45) ? 3 : 0,
        pose: entre(u, 0.15, 0.4) ? 'strike' : 'ready',
      },
      enemigo: entre(u, 0.22, 1.2) ? { foe: 'hurt', dy: 1 } : {},
    }),
    fx: (p, u) => [
      { k: 'dust', x: p.heroe.x - 4, y: p.floor, a: at(u, 0.02, 0.3), w: 10 },
      { k: 'slash', x: p.enemigo.x - 10, y: p.floor - 6, dir: 1, a: at(u, 0.18, 0.25), big: false },
      {
        k: 'golpe',
        x: p.enemigo.x - 8,
        y: p.floor - 5,
        color: 'morado',
        a: at(u, 0.22, 0.4),
        seed: 3,
      },
      ...(u > 0.3
        ? [{ k: 'estado' as const, estado: 'clavado' as const, spr: p.enemigo, t: u, seed: 1 }]
        : []),
    ],
  },
  // ---------------- Mago ----------------
  rayo: {
    pega: 0.05,
    color: 'naranja',
    aviso: 'rapido',
    arma: 'baston',
    carga: () => ({ pose: 'up' }),
    cargaFx: (p, k) => [junta(p, k, 'naranja')],
    accion: (u) => ({
      heroe: { pose: entre(u, 0, 0.45) ? 'thrust' : 'ready', dx: entre(u, 0.02, 0.15) ? -2 : 0 },
      enemigo: tocado(u, 0.05, 6) ?? {},
      tiembla: entre(u, 0.05, 0.4) ? 2 : 0,
    }),
    fx: (p, u) => [especial('rayo', 'naranja', p, u)],
  },

  bola: {
    pega: 0.4,
    color: 'azul',
    aviso: 'lento',
    arma: 'baston',
    carga: () => ({ pose: 'up' }),
    cargaFx: (p, k, s) => [
      { k: 'circulo', x: p.heroe.x, floor: p.floor, r: 10, color: 'azul', a: k * 0.9, t: s },
      // La bola crece en la punta del bastón, con ascuas alrededor.
      { k: 'bola', x: p.heroe.x + 1, y: cabeza(p.heroe) - 12, r: 0.5 + k * 3, t: s, dir: 0 },
      {
        k: 'ascuas',
        x: p.heroe.x + 1,
        y: cabeza(p.heroe) - 12,
        w: 2 + Math.round(k * 4),
        t: s,
        f: Math.min(1, k * 1.5),
        seed: 3,
      },
    ],
    accion: (u) => ({
      heroe: { pose: entre(u, 0, 0.3) ? 'strike' : 'ready' },
      enemigo: tocado(u, 0.4, 10, 0.6) ?? {},
      tiembla: entre(u, 0.4, 0.6) ? 3 : 0,
    }),
    fx: (p, u) => {
      // La bola: maciza, con las ascuas de contorno y su estela de fuego.
      const x = (t: number) =>
        p.heroe.x + 10 + (p.enemigo.x - 16 - p.heroe.x) * tramo(t, 0.05, 0.4);
      const y = (t: number) => pecho(p.heroe) - 4 - Math.sin(tramo(t, 0.05, 0.4) * Math.PI) * 6;
      const vuela = entre(u, 0.05, 0.4);
      return [
        ...(vuela
          ? [
              { k: 'estela' as const, pts: rastro(u, x, y), color: 'naranja' as const },
              { k: 'ascuas' as const, x: x(u), y: y(u), w: 5, t: u * 3, f: 1, seed: 7 },
              { k: 'bola' as const, x: x(u), y: y(u), r: 3.5, t: u * 2, dir: 1 },
            ]
          : []),
        {
          k: 'golpe',
          x: p.enemigo.x - 4,
          y: pecho(p.enemigo),
          color: 'naranja',
          a: at(u, 0.4, 0.5),
          big: true,
          seed: 2,
        },
        { k: 'ceniza', x: p.enemigo.x, floor: p.floor, w: 30, a: at(u, 0.4, 0.9), seed: 4 },
        {
          k: 'brasas',
          x: p.enemigo.x - 16,
          y: p.floor - 3,
          w: 32,
          h: 3,
          a: at(u, 0.45, 0.8),
          seed: 5,
          n: 14,
        },
      ];
    },
  },
  plaga: {
    pega: 0.4,
    color: 'verde',
    aviso: 'lento',
    arma: 'baston',
    carga: (k) => ({ pose: 'up', giro: Math.round(k * 720) % 360 }),
    accion: (u) => ({
      heroe: { pose: entre(u, 0, 0.4) ? 'strike' : 'ready' },
      enemigo: entre(u, 0.4, 1) ? { foe: 'hurt' } : {},
    }),
    dura: 1.8,
    fx: (p, u) => [
      {
        k: 'nube',
        x: p.enemigo.x + 6,
        floor: p.floor,
        w: 56,
        h: 20,
        a: at(u, 0.3, 1.5),
        t: u,
        seed: 6,
      },
      {
        k: 'veneno',
        x: p.enemigo.x,
        top: cabeza(p.enemigo),
        feet: p.floor,
        a: at(u, 0.1, 1.1),
        seed: 3,
      },
      {
        k: 'veneno',
        x: p.enemigo.x + 14,
        top: cabeza(p.enemigo),
        feet: p.floor,
        a: at(u, 0.25, 1.1),
        seed: 5,
      },
      ...(u > 0.5
        ? [{ k: 'estado' as const, estado: 'veneno' as const, spr: p.enemigo, t: u, seed: 4 }]
        : []),
    ],
  },
  escarcha: {
    pega: 0.4,
    color: 'morado',
    aviso: 'medio',
    arma: 'baston',
    accion: (u) => ({
      heroe: { pose: entre(u, 0, 0.35) ? 'strike' : 'ready' },
      enemigo: entre(u, 0.4, 1.4) ? { foe: 'hurt', dx: Math.round(Math.sin(u * 60)) } : {},
    }),
    fx: (p, u) => [
      {
        k: 'onda',
        x: p.heroe.x + 10,
        floor: p.floor,
        dir: 1,
        len: p.enemigo.x - p.heroe.x - 10,
        a: at(u, 0.05, 0.4),
        seed: 3,
      },
      {
        k: 'escarcha',
        x: p.enemigo.x,
        feet: p.floor,
        a: at(u, 0.35, 1.2),
        seed: 9,
        spr: p.enemigo,
      },
      ...(u > 0.4
        ? [{ k: 'estado' as const, estado: 'clavado' as const, spr: p.enemigo, t: u, seed: 1 }]
        : []),
    ],
  },
  barrera: {
    pega: 0.3,
    color: 'amarillo',
    aviso: 'medio',
    arma: 'baston',
    accion: (u) => ({ heroe: { pose: entre(u, 0, 0.5) ? 'thrust' : 'ready' } }),
    fx: (p, u) => {
      const sg = p.segundo!;
      return [
        {
          k: 'bolt',
          what: 'luz',
          x0: p.heroe.x + 10,
          x1: sg.x - 4,
          y: pecho(sg),
          a: at(u, 0, 0.3),
        },
        { k: 'golpe', x: sg.x, y: pecho(sg), color: 'amarillo', a: at(u, 0.3, 0.4), seed: 2 },
        ...(u > 0.3
          ? [{ k: 'barrera' as const, t: u, f: Math.min(1, (u - 0.3) / 0.3), spr: sg }]
          : []),
      ];
    },
  },
  // ---------------- Clérigo ----------------
  castigo: {
    pega: 0.2,
    color: 'rojo',
    aviso: 'medio',
    arma: 'maza',
    carga: () => ({ pose: 'up' }),
    cargaFx: (p, k) => [
      { k: 'charge', x: p.heroe.x + 1, y: cabeza(p.heroe) - 10, a: k < 0.3 ? -1 : (k - 0.3) / 0.7 },
    ],
    accion: (u, d) => ({
      heroe: {
        dx: vaYVuelve(u, 0, 0.2, 0.8, 1.05, pega(d)),
        dy: -Math.sin(tramo(u, 0, 0.2) * Math.PI) * 10,
        pose: entre(u, 0, 0.2) ? 'up' : entre(u, 0.2, 0.45) ? 'strike' : 'ready',
      },
      enemigo: entre(u, 0.2, 1.2) ? { foe: 'hurt' } : {},
      tiembla: entre(u, 0.2, 0.35) ? 2 : 0,
    }),
    fx: (p, u) => [
      {
        k: 'columna',
        x: p.enemigo.x,
        floor: p.floor,
        top: cabeza(p.enemigo) - 34,
        a: at(u, 0.18, 0.7),
        seed: 2,
      },
      {
        k: 'golpe',
        x: p.enemigo.x - 8,
        y: pecho(p.enemigo),
        color: 'rojo',
        a: at(u, 0.2, 0.45),
        big: true,
        seed: 3,
      },
      { k: 'dust', x: p.enemigo.x - 10, y: p.floor, a: at(u, 0.2, 0.5), w: 10 },
      ...(u > 0.45
        ? [{ k: 'estado' as const, estado: 'aturdido' as const, spr: p.enemigo, t: u, seed: 2 }]
        : []),
    ],
  },
  lanza_luz: {
    pega: 0.35,
    color: 'naranja',
    aviso: 'medio',
    arma: 'baston',
    accion: (u) => ({
      heroe: { pose: entre(u, 0, 0.1) ? 'windup' : entre(u, 0.1, 0.4) ? 'thrust' : 'ready' },
      enemigo: tocado(u, 0.35) ?? {},
    }),
    fx: (p, u) => [
      {
        k: 'bolt',
        what: 'lanza',
        x0: p.heroe.x + 10,
        x1: p.enemigo.x - 6,
        y: pecho(p.heroe),
        a: at(u, 0.1, 0.25),
      },
      {
        k: 'golpe',
        x: p.enemigo.x - 6,
        y: pecho(p.heroe),
        color: 'naranja',
        a: at(u, 0.35, 0.45),
        seed: 9,
      },
    ],
  },
  luz_sagrada: {
    pega: 0.5,
    dura: 1.5,
    color: 'azul',
    aviso: 'medio',
    arma: 'baston',
    accion: (u) => ({
      heroe: { pose: u < 0.9 ? 'up' : 'ready' },
      enemigo: tocado(u, 0.5) ?? {},
    }),
    fx: (p, u) => [
      { k: 'charge', x: p.heroe.x + 1, y: cabeza(p.heroe) - 12, a: at(u, 0, 0.4) },
      {
        k: 'columna',
        x: p.enemigo.x,
        floor: p.floor,
        top: cabeza(p.enemigo) - 40,
        a: at(u, 0.15, 1.1),
        seed: 1,
        lleno: true,
      },
      {
        k: 'columna',
        x: p.enemigo.x + 26,
        floor: p.floor,
        top: cabeza(p.enemigo) - 40,
        a: at(u, 0.35, 1.1),
        seed: 3,
        lleno: true,
      },
      {
        k: 'golpe',
        x: p.enemigo.x,
        y: pecho(p.enemigo),
        color: 'azul',
        a: at(u, 0.5, 0.4),
        seed: 4,
      },
    ],
  },
  atadura: {
    pega: 0.5,
    color: 'morado',
    aviso: 'lento',
    arma: 'baston',
    accion: (u) => ({
      heroe: { pose: u < 1 ? 'thrust' : 'ready' },
      enemigo: entre(u, 0.5, 1.4) ? { foe: 'hurt', dx: Math.round(Math.sin(u * 70)) } : {},
    }),
    fx: (p, u) => [
      {
        k: 'circulo',
        x: p.enemigo.x,
        floor: p.floor,
        r: ancho(p.enemigo) + 4,
        color: 'amarillo',
        a: at(u, 0, 0.6),
        t: u,
      },
      {
        k: 'golpe',
        x: p.enemigo.x,
        y: p.floor - 3,
        color: 'morado',
        a: at(u, 0.5, 0.4),
        big: true,
        seed: 2,
      },
      ...(u > 0.5
        ? [{ k: 'estado' as const, estado: 'clavado' as const, spr: p.enemigo, t: u, seed: 3 }]
        : []),
    ],
  },
  curar: {
    pega: 0.3,
    color: 'amarillo',
    aviso: 'medio',
    arma: 'baston',
    accion: (u) => ({ heroe: { pose: u < 0.6 ? 'up' : 'ready' } }),
    fx: (p, u) => {
      const sg = p.segundo!;
      return [
        {
          k: 'bolt',
          what: 'luz',
          x0: p.heroe.x + 6,
          x1: sg.x - 4,
          y: pecho(sg) - 4,
          a: at(u, 0, 0.3),
        },
        {
          k: 'columna',
          x: sg.x,
          floor: p.floor,
          top: cabeza(sg) - 16,
          a: at(u, 0.25, 0.9),
          seed: 4,
        },
        { k: 'golpe', x: sg.x, y: cabeza(sg) - 4, color: 'amarillo', a: at(u, 0.3, 0.4), seed: 1 },
      ];
    },
  },
  // Levantar (4d, Sanador al 15): una columna de luz sobre el caído, que se pone en pie.
  levantar: {
    pega: 0.5,
    color: 'amarillo',
    aviso: 'lento',
    arma: 'baston',
    dura: 1.4,
    accion: (u) => ({ heroe: { pose: u < 0.9 ? 'up' : 'ready' } }),
    fx: (p, u) => {
      const sg = p.segundo!;
      return [
        {
          k: 'bolt',
          what: 'luz',
          x0: p.heroe.x + 6,
          x1: sg.x - 4,
          y: pecho(sg) - 4,
          a: at(u, 0.1, 0.4),
        },
        {
          k: 'columna',
          x: sg.x,
          floor: p.floor,
          top: cabeza(sg) - 30,
          a: at(u, 0.4, 1),
          seed: 7,
        },
        {
          k: 'golpe',
          x: sg.x,
          y: cabeza(sg) - 4,
          color: 'amarillo',
          a: at(u, 0.5, 0.5),
          big: true,
          seed: 2,
        },
        { k: 'dust', x: sg.x, y: p.floor, a: at(u, 0.5, 0.5), w: 10 },
      ];
    },
  },
  bendicion: {
    pega: 0.4,
    color: 'amarillo',
    aviso: 'lento',
    arma: 'baston',
    accion: (u) => ({ heroe: { pose: u < 0.8 ? 'up' : 'ready' } }),
    fx: (p, u) => {
      const sg = p.segundo!;
      return [
        {
          k: 'circulo',
          x: p.heroe.x,
          floor: p.floor,
          r: 11,
          color: 'amarillo',
          a: at(u, 0, 1.1),
          t: u,
        },
        {
          k: 'circulo',
          x: sg.x,
          floor: p.floor,
          r: 11,
          color: 'amarillo',
          a: at(u, 0.1, 1.1),
          t: u,
        },
        { k: 'golpe', x: sg.x, y: cabeza(sg) - 4, color: 'amarillo', a: at(u, 0.4, 0.4), seed: 3 },
        {
          k: 'golpe',
          x: p.heroe.x,
          y: cabeza(p.heroe) - 4,
          color: 'amarillo',
          a: at(u, 0.5, 0.4),
          seed: 5,
        },
      ];
    },
  },
  // ---------------- Explorador ----------------
  disparo_apuntado: {
    pega: 0.12,
    color: 'naranja',
    aviso: 'medio',
    arma: 'arco',
    carga: (k) => ({ pose: 'thrust', tensa: Math.min(1, k * 1.3) }),
    cargaFx: (p, k) => [
      {
        k: 'firma',
        x: p.enemigo.x,
        floor: p.floor,
        rx: ancho(p.enemigo),
        color: 'naranja',
        a: k * 0.95,
      },
    ],
    accion: (u) => ({
      heroe: { pose: entre(u, 0, 0.3) ? 'thrust' : 'ready', dx: entre(u, 0, 0.1) ? -2 : 0 },
      enemigo: tocado(u, 0.12, 12, 0.6) ?? {},
      tiembla: entre(u, 0.12, 0.22) ? 1 : 0,
    }),
    fx: (p, u) => [
      {
        k: 'bolt',
        what: 'flecha',
        x0: p.heroe.x + 12,
        x1: p.enemigo.x - 6,
        y: p.heroe.feet - 9,
        a: at(u, 0, 0.12),
      },
      {
        k: 'golpe',
        x: p.enemigo.x - 6,
        y: pecho(p.enemigo),
        color: 'naranja',
        a: at(u, 0.12, 0.5),
        big: true,
        seed: 5,
      },
    ],
  },
  lluvia: {
    pega: 0.6,
    color: 'azul',
    dura: 1.6,
    aviso: 'lento',
    arma: 'arco',
    carga: (k) => ({ pose: 'thrust', giro: -50, tensa: Math.min(1, k * 1.3) }),
    cargaFx: (p, k) => [junta(p, k, 'azul', 11, 16)],
    accion: (u) => ({
      heroe: {
        pose: u < 0.6 ? 'thrust' : 'ready',
        ...(u < 0.6 ? { giro: -50 } : {}),
        // Tres tiros seguidos.
        ...(u < 0.36 ? { tensa: 1 - ((u / 0.13) % 1) } : {}),
        dy: Math.floor(u * 10) % 2 && u < 0.5 ? 1 : 0,
      },
      enemigo: entre(u, 0.55, 1.2) ? { foe: 'hurt', dx: Math.floor(u * 14) % 2 } : {},
      tiembla: entre(u, 0.55, 1.05) ? 1 : 0,
    }),
    fx: (p, u) => [especial('flechas', 'azul', p, u, 11, 16)],
  },

  flecha_fuego: {
    pega: 0.25,
    color: 'verde',
    aviso: 'medio',
    arma: 'arco',
    carga: (k) => ({ pose: 'thrust', tensa: Math.min(1, k * 1.3) }),
    cargaFx: (p, k, s) => [
      {
        k: 'ascuas',
        x: p.heroe.x + 8,
        y: pecho(p.heroe) - 2,
        w: 4,
        t: s,
        f: Math.min(1, k * 2),
        seed: 1,
      },
    ],
    accion: (u) => ({
      heroe: { pose: entre(u, 0, 0.3) ? 'thrust' : 'ready' },
      enemigo: entre(u, 0.25, 1.4) ? { foe: 'hurt' } : {},
    }),
    fx: (p, u) => [
      {
        k: 'bolt',
        what: 'flecha',
        x0: p.heroe.x + 12,
        x1: p.enemigo.x - 6,
        y: p.heroe.feet - 9,
        a: at(u, 0, 0.25),
      },
      ...(u < 0.25
        ? [
            {
              k: 'ascuas' as const,
              x: p.heroe.x + 8 + (p.enemigo.x - p.heroe.x - 14) * (u / 0.25),
              y: pecho(p.heroe) - 4,
              w: 3,
              t: u,
              f: 1,
              seed: 2,
            },
          ]
        : []),
      {
        k: 'golpe',
        x: p.enemigo.x - 6,
        y: pecho(p.enemigo),
        color: 'naranja',
        a: at(u, 0.25, 0.4),
        seed: 6,
      },
      {
        k: 'brasas',
        x: p.enemigo.x - 14,
        y: p.floor - 3,
        w: 28,
        h: 3,
        a: at(u, 0.3, 1.1),
        seed: 4,
        n: 16,
      },
    ],
  },
  trampa: {
    pega: 1.5,
    color: 'morado',
    aviso: 'medio',
    arma: 'arco',
    dura: 2.4,
    accion: (u, d) => {
      const anda = tramo(u, 0.9, 1.5);
      // El enemigo pisa el cepo (entre las dos líneas): lo que anda hasta él.
      const pisa = d.dist - cepoDe(d) - 6;
      return {
        heroe: {
          dx: vaYVuelve(u, 0, 0.2, 0.5, 0.7, 28),
          dy: entre(u, 0.2, 0.5) ? 3 : 0,
          pose: entre(u, 0.2, 0.5) ? 'strike' : 'ready',
          sinArma: entre(u, 0.2, 0.5),
        },
        enemigo: {
          dx: -anda * pisa,
          ...(entre(u, 0.9, 1.5)
            ? { foe: Math.floor(u * 8) % 2 ? ('walk1' as const) : ('walk2' as const) }
            : {}),
          ...(u > 1.5 ? { foe: 'hurt' as const, dx: -pisa + (Math.floor(u * 20) % 2) } : {}),
        },
      };
    },
    fx: (p, u, d) => {
      const x = d.x0 + cepoDe(d);
      return [
        ...(u > 0.35
          ? [{ k: 'cepo' as const, x, floor: p.floor, cierra: u > 1.5 ? u - 1.5 : -1, t: u }]
          : []),
        { k: 'golpe', x, y: p.floor - 4, color: 'morado', a: at(u, 1.5, 0.5), big: true, seed: 2 },
        ...(u > 1.55
          ? [{ k: 'estado' as const, estado: 'clavado' as const, spr: p.enemigo, t: u, seed: 1 }]
          : []),
      ];
    },
  },
  grito: {
    pega: 0.4,
    color: 'amarillo',
    aviso: 'rapido',
    arma: 'arco',
    dura: 1.6,
    accion: (u) => ({ heroe: { pose: u < 0.6 ? 'up' : 'ready', giro: 0 } }),
    // Silba (ondas de su cabeza) y marca a su blanco: la onda corre hasta él y se le queda el
    // icono amarillo encima y su aro a los pies (todo el grupo le pega más).
    fx: (p, u) => [
      {
        k: 'golpe',
        x: p.heroe.x + 4,
        y: cabeza(p.heroe) + 2,
        color: 'amarillo',
        a: at(u, 0, 0.4),
        seed: 1,
        lado: 1,
      },
      {
        k: 'golpe',
        x: p.heroe.x + 4,
        y: cabeza(p.heroe) + 2,
        color: 'amarillo',
        a: at(u, 0.2, 0.4),
        seed: 2,
        lado: 1,
      },
      {
        k: 'onda',
        x: p.heroe.x + 8,
        floor: p.floor,
        dir: 1,
        len: p.enemigo.x - p.heroe.x - 8,
        a: at(u, 0.1, 0.4),
        seed: 4,
      },
      {
        k: 'golpe',
        x: p.enemigo.x,
        y: cabeza(p.enemigo) - 2,
        color: 'amarillo',
        a: at(u, 0.4, 0.4),
        seed: 3,
      },
      {
        k: 'icono',
        x: p.enemigo.x,
        y: cabeza(p.enemigo) - 4,
        color: 'amarillo',
        a: at(u, 0.4, 1.2),
      },
      {
        k: 'firma',
        x: p.enemigo.x,
        floor: p.floor,
        rx: ancho(p.enemigo),
        color: 'amarillo',
        a: at(u, 0.45, 1.15),
      },
    ],
  },
};

// ---------------- El espejo ----------------

/** Los que pegan al soltarse (la Trampa pega después, cuando la pisan). */
const REMATAN = new Set(
  Object.entries(GESTOS)
    .filter(([id]) => {
      const a = (ATAQUES as Record<string, { golpe?: number; cargado?: boolean }>)[id];
      return !!a?.golpe && !a.cargado;
    })
    .map(([, g]) => g),
);
/** El remate empieza un poco después del golpe (deja ver el especial) y dura esto (s). */
const REMATE = { tras: 0.1, dura: 0.7 };
const LUNA_ANTES = { tras: -0.35, dura: 1.3 };

/**
 * El remate de quien lanza su especial con una legendaria: al dar, el efecto entero de su arma
 * (el de sus críticos) sobre el golpeado. El especial no cambia: su color dice cómo pararlo.
 */
export function remateFx(id: LeyendaId, g: Gesto, p: Puesto, u: number): Fx[] {
  if (!REMATAN.has(g)) return [];
  // Con la lluvia, la luna sale antes: las flechas vienen de ella.
  const { tras, dura } =
    id === 'arco_de_la_luna_vieja' && g === GESTOS.lluvia ? LUNA_ANTES : REMATE;
  const a = (u - g.pega - tras) / dura;
  if (a < 0 || a >= 1) return [];
  return [
    {
      k: 'leyenda',
      id,
      fase: 'golpe',
      x0: p.heroe.x,
      x: p.enemigo.x - 2,
      y: pecho(p.enemigo),
      dir: 1,
      floor: p.floor,
      a,
      big: true,
      seed: 5,
    },
  ];
}

/** Un dibujo al otro lado de `c` (y mirando al otro lado). */
export const espejoSpr = (s: Spr, c: number): Spr => ({ ...s, x: 2 * c - s.x, left: !s.left });

/**
 * Un efecto al otro lado de `c`: las x, al revés; lo que tiene sentido (`dir`, `lado`, `back`), al
 * contrario; lo que va de un borde (`brasas`), del otro; las zonas (`granizo`), con sus bordes en
 * orden.
 */
export function espejo(f: Fx, c: number): Fx {
  const m = (x: number) => 2 * c - x;
  const o = { ...f } as Record<string, unknown>;
  for (const k of ['x', 'x0', 'x1', 'tx'] as const) if (typeof o[k] === 'number') o[k] = m(o[k]);
  for (const k of ['dir', 'back', 'lado'] as const) if (typeof o[k] === 'number') o[k] = -o[k];
  if (o.spr) o.spr = espejoSpr(o.spr as Spr, c);
  if (Array.isArray(o.pts))
    o.pts = (o.pts as [number, number][]).map(([x, y]) => [m(x), y] as [number, number]);
  if (f.k === 'brasas') o.x = m(f.x) - f.w;
  if (f.k === 'granizo') [o.x0, o.x1] = [m(f.x1), m(f.x0)];
  return o as Fx;
}
