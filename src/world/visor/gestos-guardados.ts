/**
 * Especiales de héroe que ya no se usan porque tienen dibujo nuevo, guardados enteros para las
 * habilidades que vengan (usuario, 24 dic: «no tiremos a la basura nada que se pueda aprovechar»).
 * El juego no los carga. Se ven con `GUARDADOS=1` en `tools/r3c-gestos.ts`; para usar uno, se pasa
 * a `GESTOS` con el id de la habilidad nueva. Qué hay: `docs/especiales.md`.
 */
import {
  at,
  entre,
  tramo,
  suave,
  pecho,
  cabeza,
  ancho,
  tocado,
  vaYVuelve,
  rastro,
  pega,
  cepoDe,
  type Gesto,
} from './gestos';
import type { Fx } from './vfx';

export const GUARDADOS: Readonly<Record<string, Gesto>> = {
  golpe_brutal: {
    pega: 0.15,
    color: 'rojo',
    aviso: 'lento',
    arma: 'hacha',
    carga: (k) => ({ pose: 'up', dx: Math.round(Math.sin(k * 80) * (k > 0.6 ? 1 : 0)) }),
    cargaFx: (p, k) => [
      { k: 'charge', x: p.heroe.x + 1, y: cabeza(p.heroe) - 10, a: k < 0.2 ? -1 : (k - 0.2) / 0.8 },
    ],
    accion: (u, d) => ({
      heroe: {
        dx: vaYVuelve(u, 0, 0.15, 0.75, 1.0, pega(d)),
        pose: entre(u, 0, 0.12) ? 'up' : entre(u, 0.12, 0.5) ? 'strike' : 'ready',
      },
      enemigo: tocado(u, 0.15, 10, 0.6) ?? {},
      tiembla: entre(u, 0.15, 0.4) ? 3 : 0,
    }),
    fx: (p, u) => [
      {
        k: 'slash',
        x: p.enemigo.x - 8,
        y: p.floor - 16,
        dir: 1,
        a: at(u, 0.1, 0.3),
        big: true,
      },
      {
        k: 'golpe',
        x: p.enemigo.x - 8,
        y: pecho(p.enemigo),
        color: 'rojo',
        a: at(u, 0.15, 0.55),
        big: true,
        seed: 5,
      },
      { k: 'dust', x: p.enemigo.x - 6, y: p.floor, a: at(u, 0.15, 0.6), w: 16 },
    ],
  },

  rayo: {
    pega: 0.05,
    color: 'naranja',
    aviso: 'rapido',
    arma: 'baston',
    carga: () => ({ pose: 'up' }),
    cargaFx: (p, k) => [
      { k: 'charge', x: p.heroe.x + 1, y: cabeza(p.heroe) - 12, a: k < 0.3 ? -1 : (k - 0.3) / 0.7 },
    ],
    accion: (u) => ({
      heroe: { pose: entre(u, 0, 0.45) ? 'thrust' : 'ready', dx: entre(u, 0.02, 0.15) ? -2 : 0 },
      enemigo: tocado(u, 0.05, 6) ?? {},
      tiembla: entre(u, 0.05, 0.15) ? 1 : 0,
    }),
    fx: (p, u) => [
      {
        k: 'rayo',
        x0: p.heroe.x + 12,
        y0: pecho(p.heroe) - 2,
        x1: p.enemigo.x - 6,
        y1: pecho(p.enemigo),
        a: at(u, 0, 0.45),
        seed: 3,
      },
      {
        k: 'golpe',
        x: p.enemigo.x - 6,
        y: pecho(p.enemigo),
        color: 'naranja',
        a: at(u, 0.05, 0.4),
        seed: 8,
      },
    ],
  },

  lluvia: {
    pega: 0.6,
    color: 'azul',
    aviso: 'lento',
    arma: 'arco',
    carga: () => ({ pose: 'up', giro: -45 }),
    accion: (u) => ({
      heroe: {
        pose: u < 0.5 ? 'up' : 'ready',
        giro: -45,
        dy: Math.floor(u * 10) % 2 && u < 0.5 ? 1 : 0,
      },
      enemigo: entre(u, 0.6, 1.1) ? { foe: 'hurt' } : {},
    }),
    fx: (p, u) => [
      {
        k: 'granizo',
        x0: p.enemigo.x - 22,
        x1: p.enemigo.x + 26,
        floor: p.floor,
        a: at(u, 0.4, 0.9),
        seed: 3,
      },
      {
        k: 'golpe',
        x: p.enemigo.x,
        y: pecho(p.enemigo),
        color: 'azul',
        a: at(u, 0.6, 0.4),
        seed: 6,
      },
    ],
  },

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
