/**
 * Lo que cambia al responder (la parada perfecta, la guarda de dos colores) y lo que ponen enfrente
 * los enemigos para que las mecánicas nuevas tengan con qué medirse.
 */
import { aroDePie, escudoDeLuz, estrella, fogonazo, h, out, tono } from '../piezas-fx';
import { clamp01, col, dith } from '../vfx-util';
import {
  CONTACTO,
  P,
  PEGA,
  SOMBRA3,
  aro,
  bicho,
  bocanadas,
  cabeza,
  chispas,
  contorno,
  entre,
  estado,
  golpe,
  luzEn,
  pecho,
  saq,
  suave,
  tiroMalo,
  tramo,
  trol,
  vaYVuelve,
  ventana,
} from './comun';
import type { Muestra } from './escena';

export const ENFRENTE: Record<string, Muestra> = {
  parada_perfecta: {
    cls: 'guerrero',
    mano: 'escudo',
    color: 'rojo',
    para: { color: 'rojo' },
    dura: 2,
    malos: [trol(0.67)],
    accion: (u, s) => {
      const d = s.e[0]! - s.h - 42;
      // El golpe llega, se para el tiempo un instante y sale él despedido.
      const v = u < PEGA ? u : u < 0.6 ? PEGA : u - 0.35;
      return {
        h: { pose: u < 0.6 ? 'up' : u < 1 ? 'strike' : 'ready', dx: entre(u, 0.6, 0.8) ? 4 : 0 },
        e: [
          v <= PEGA
            ? { foe: 'strike', u: 0.4, dx: -Math.round(d * tramo(v, 0, PEGA) ** 1.5) }
            : u < 1.8
              ? {
                  foe: 'hurt',
                  dx: Math.round(
                    -d * (1 - suave(tramo(u, 0.6, 0.85))) +
                      12 * Math.sin(Math.PI * tramo(u, 0.6, 1.8)),
                  ),
                }
              : {},
        ],
        tiembla: entre(u, PEGA, 0.34) ? 2 : entre(u, 0.6, 0.95) ? 7 : 0,
      };
    },
    fx: (c) => [
      golpe('amarillo', c.s.h + 15, c.floor - 14, c.u, 0.6, true),
      ...(c.u > 0.8 ? estado(c, 'aturdido', c.e[0]!, 0.8) : []),
    ],
    encima: (c) => {
      const f = c.de('amarillo');
      const X = c.s.h + 15;
      const Y = c.floor - 14;
      if (entre(c.u, PEGA, 0.6)) {
        // Lo que dura la parada: todo quieto y un destello blanco en el canto.
        const t = (c.u - PEGA) / 0.35;
        escudoDeLuz(c.b, f, X - 1, Y, 10, 13, 1.1);
        estrella(c.b, f, X, Y - 6, 10 + 30 * Math.sin(Math.PI * t), 2.4);
        aro(c.b, f, c.s.h, 26 * (1 - t) + 6, 1.2);
      }
      const t = c.u - 0.6;
      if (t > 0 && t < 0.5) {
        fogonazo(c.b, f, X, Y, 20, 54 * (1 - t * 2.2), 0.2);
        for (let i = 0; i < 3; i++) aroDePie(c.b, f, X, Y, 10 + t * 170 - i * 9, 1.4 - t * 2.8);
      }
      chispas(c.b, f, X, Y, t, 40, 80);
    },
    luz: (c) =>
      luzEn(
        c.s.h + 16,
        c.floor - 14,
        '#fee761',
        96,
        c.u < PEGA ? 0 : c.u < 0.6 ? 0.7 : 1.5 - (c.u - 0.6) * 1.6,
      ),
  },
  guarda_doble: {
    cls: 'guerrero',
    mano: 'escudo',
    color: 'rojo',
    para: { color: 'rojo' },
    dura: 2,
    malos: [bicho('esqueleto', 0.67)],
    accion: (u, s) => {
      const d = s.e[0]! - s.h - 38;
      return {
        h: {
          pose: u < 1.3 ? 'up' : 'ready',
          dx: entre(u, PEGA, 0.4) || entre(u, 0.95, 1.1) ? -3 : 0,
        },
        e: [
          u < 0.45
            ? { foe: 'strike', u: 0.5, dx: -Math.round(d * tramo(u, 0, PEGA) ** 1.5) }
            : u < 0.7
              ? { foe: 'windup', u: 1, dx: -Math.round(d * (1 - tramo(u, 0.45, 0.65))) }
              : u < 1
                ? { foe: 'strike', u: 0.6 }
                : {},
        ],
        tiembla: entre(u, PEGA, 0.38) || entre(u, 0.95, 1.06) ? 3 : 0,
      };
    },
    fx: (c) => [
      golpe('rojo', c.s.h + 16, c.floor - 14, c.u, PEGA),
      golpe('naranja', c.s.h + 16, c.floor - 16, c.u, 0.95),
      ...(entre(c.u, 0.45, 0.72)
        ? [
            {
              k: 'icono' as const,
              x: c.e[0]!.x,
              y: cabeza(c.e[0]!) - 7,
              color: 'naranja' as const,
              a: 0.8,
            },
          ]
        : []),
      ...(entre(c.u, 0.72, 0.95)
        ? [tiroMalo(c.s.e[0]! - 12, c.s.h + 20, c.floor - 16, (c.u - 0.72) / 0.23)]
        : []),
    ],
    encima: (c) => {
      // Dos medias lunas, una de cada color: la guarda vale para las dos.
      const X = c.s.h + 3;
      const Y = c.floor - 14;
      const k = ventana(c.u, 0, 1.45, 0.1);
      const gana = [PEGA, 0.95];
      (['rojo', 'naranja'] as const).forEach((z, j) => {
        const f = c.de(z);
        const q = c.u > gana[j]! ? 1.3 : 0.8;
        for (let g = -80; g <= 80; g += 2) {
          const an = (g * Math.PI) / 180;
          const r = 15 + j * 5;
          const w = 2.6 * Math.cos(an * 1.05);
          for (let e = 0; e < w; e++)
            dith(
              c.b,
              X + Math.cos(an) * (r - e),
              Y + Math.sin(an) * (r - e),
              tono(f, e * 1.3),
              k * q * (j === 0 && c.u > 0.75 ? 0.5 : 1),
            );
        }
        chispas(c.b, f, X + 15, Y, c.u - gana[j]!, 18, 46);
        const t = c.u - gana[j]!;
        if (t > 0 && t < 0.3) fogonazo(c.b, f, X + 16, Y, 10, 20 * (1 - t * 3.3), 0.3);
      });
    },
    luz: (c) => luzEn(c.s.h + 16, c.floor - 14, '#ffb06a', 58, ventana(c.u, 0.15, 1.3) * 0.8),
  },
  malo_puas: {
    cls: 'guerrero',
    mano: 'espada',
    color: 'rojo',
    dura: 1.9,
    malos: [bicho('ahogado', 0.64)],
    accion: (u, s) => ({
      h: {
        dx:
          vaYVuelve(u, 0, 0.26, 0.5, 0.8, s.e[0]! - s.h - CONTACTO) +
          (entre(u, 0.36, 0.6) ? -5 : 0),
        pose: u < 0.25 ? 'windup' : u < 0.36 ? 'strike' : u < 0.8 ? 'windup' : 'ready',
      },
      e: [entre(u, 0.3, 0.5) ? { foe: 'hurt', dx: 2 } : {}],
      tiembla: entre(u, 0.34, 0.48) ? 3 : 0,
    }),
    fx: (c) => [golpe('rojo', c.s.e[0]! - 20, c.floor - 14, c.u, 0.36)],
    encima: (c) => {
      const f = c.de('rojo');
      const e = c.e[0]!;
      const s = 0.6 + 0.4 * ventana(c.u, 0.28, 0.8, 0.06);
      const k = ventana(c.u, 0, 1.85, 0.2);
      for (let i = 0; i < 15; i++) {
        const an = -Math.PI * 1.05 + (i / 14) * Math.PI * 1.1;
        const L = (7 + 11 * (s - 0.6) * 2.5) * (i % 2 ? 1 : 0.75);
        for (let d = 0; d < L; d += 0.7) {
          const g = 1.7 * (1 - d / L);
          for (let w = -g; w <= g; w++)
            dith(
              c.b,
              e.x + Math.cos(an) * (12 + d) - Math.sin(an) * w,
              c.floor - 17 + Math.sin(an) * (16 + d) + Math.cos(an) * w,
              d > L - 2.5 ? col(P.white) : tono(f, 1 + d / 6),
              k * 1.2,
            );
        }
      }
      chispas(c.b, f, c.s.e[0]! - 20, c.floor - 14, c.u - 0.36, 18, 44);
    },
  },
  malo_placas: {
    cls: 'guerrero',
    mano: 'espada',
    color: 'rojo',
    dura: 2.6,
    malos: [trol(0.66)],
    accion: (u, s) => {
      const t = [0.3, 0.85, 1.4];
      const i = t.findIndex((x) => entre(u, x - 0.2, x + 0.3));
      return {
        h: {
          dx: vaYVuelve(u, 0, 0.25, 1.9, 2.2, s.e[0]! - s.h - CONTACTO - 10),
          pose: i < 0 ? 'ready' : u < t[i]! - 0.03 ? 'windup' : 'strike',
        },
        e: [
          u > 1.4 && u < 2.3 ? { foe: 'hurt', dx: Math.round(8 * (1 - tramo(u, 1.4, 2.3))) } : {},
        ],
        tiembla: t.some((x) => entre(u, x, x + 0.1)) ? 3 : 0,
      };
    },
    fx: (c) => [golpe('rojo', c.s.e[0]! - 6, c.floor - 16, c.u, 1.4, true)],
    encima: (c) => {
      const f = c.de('plomo');
      const e = c.e[0]!;
      // Tres placas que cubren el pecho: cada golpe salta una.
      [0.3, 0.85, 1.4].forEach((t0, i) => {
        const t = Math.max(0, c.u - t0);
        const roto = c.u > t0;
        if (t > 0.9) return;
        const x = e.x - 13 + (i - 1) * 2 - (roto ? t * 46 : 0);
        const y = c.floor - 28 + i * 8 + (roto ? -24 * t + 92 * t * t : 0);
        const an = roto ? t * 12 * (i % 2 ? 1 : -1) : 0;
        for (let v = -4; v <= 4; v++)
          for (let w = -7; w <= 7; w++) {
            if (Math.abs(w) + Math.abs(v) * 0.6 > 8) continue;
            const X = x + Math.cos(an) * w - Math.sin(an) * v;
            const Y = y + Math.sin(an) * w + Math.cos(an) * v;
            if (Y > c.floor + 2) continue;
            const borde = Math.abs(v) === 4 || Math.abs(w) + Math.abs(v) * 0.6 > 6.6;
            dith(
              c.b,
              X,
              Y,
              borde
                ? tono(f, 3)
                : Math.abs(w) === 4 && v === 0
                  ? col(P.white)
                  : tono(f, v < 0 ? 1 : 2),
              1.3 - t,
            );
          }
        if (roto && t < 0.25)
          fogonazo(c.b, f, e.x - 15, c.floor - 28 + i * 8, 9, 20 * (1 - t * 4), i);
        chispas(c.b, { ...f, seed: i }, e.x - 15, c.floor - 28 + i * 8, roto ? t : -1, 12, 44);
      });
    },
  },
  malo_oculto: {
    cls: 'explorador',
    mano: 'arco',
    color: 'morado',
    dura: 2.6,
    malos: [saq(0.66)],
    accion: (u, s) => {
      const d = s.e[0]! - s.h - CONTACTO;
      return {
        h: entre(u, 1.45, 1.9) ? { pose: 'windup', dx: -4 } : {},
        e: [
          u < 0.25
            ? {}
            : u < 1.35
              ? { oculto: true, dx: -Math.round(d * tramo(u, 0.35, 1.3)) }
              : u < 1.8
                ? { foe: 'strike', u: 0.8, dx: -d }
                : { dx: -Math.round(d * (1 - suave(tramo(u, 1.85, 2.3)))) },
        ],
        tiembla: entre(u, 1.45, 1.6) ? 4 : 0,
      };
    },
    fx: (c) => [golpe('morado', c.s.h + 6, c.floor - 14, c.u, 1.45, true)],
    encima: (c) => {
      const e = c.e[0]!;
      bocanadas(c.b, c.s.e[0]!, c.floor - 12, (c.u - 0.2) / 0.7, 20, SOMBRA3, 12, 3, 8);
      // Lo delatan los ojos y las pisadas en el polvo.
      if (entre(c.u, 0.35, 1.35)) {
        const k = 0.9 + 0.3 * Math.sin(c.u * 20);
        for (const d of [-5, -4, -1, 0]) dith(c.b, e.x + d, cabeza(e) + 9, col(P.red), k);
        for (let i = 0; i < 9; i++) {
          const t = i * 0.11 + 0.38;
          const x = c.s.e[0]! - (c.s.e[0]! - c.s.h - CONTACTO) * tramo(t, 0.35, 1.3);
          if (c.u > t)
            for (let w = 0; w < 4; w++)
              for (let v = 0; v < 2; v++)
                dith(c.b, x + w, c.floor + 1 + (i % 2) * 3 + v, col(P.sand), 1.2 - (c.u - t) * 1.3);
        }
      }
      bocanadas(c.b, c.s.h + 20, c.floor - 12, (c.u - 1.3) / 0.6, 18, SOMBRA3, 11, 3, 8);
    },
  },
  malo_robavida: {
    cls: 'guerrero',
    mano: 'espada',
    color: 'verde',
    dura: 2.3,
    malos: [bicho('sanguijuela', 0.66)],
    accion: (u, s) => {
      const d = s.e[0]! - s.h - CONTACTO;
      return {
        h: entre(u, 0.3, 1.3) ? { dx: -2 - (Math.floor(u * 14) % 2), pose: 'windup' } : {},
        e: [
          u < 0.3
            ? { foe: 'strike', u: 0.4, dx: -Math.round(d * tramo(u, 0, 0.3)) }
            : u < 1.35
              ? { foe: 'strike', u: 0.8, dx: -d }
              : { dx: -Math.round(d * (1 - suave(tramo(u, 1.4, 1.8)))) },
        ],
        tiembla: entre(u, 0.3, 0.42) ? 2 : 0,
      };
    },
    fx: (c) => [golpe('rojo', c.s.h + 7, c.floor - 12, c.u, 0.3)],
    encima: (c) => {
      const r = c.de('rojo');
      const v = c.de('verde');
      const e = c.e[0]!;
      if (entre(c.u, 0.35, 1.5))
        for (let i = 0; i < 26; i++) {
          const q = ((c.u - 0.35) * 1.5 + h(4, i)) % 1;
          const x = c.h.x + (e.x - c.h.x) * q;
          const y =
            pecho(c.h) +
            (c.floor - 8 - pecho(c.h)) * q -
            Math.sin(q * Math.PI) * (10 + 9 * h(4, i + 30));
          for (let a = 0; a < 2; a++)
            for (let b2 = 0; b2 < 2; b2++)
              dith(
                c.b,
                x + a,
                y + b2,
                tono(q > 0.7 ? v : r, 1 + (i % 2)),
                ventana(c.u, 0.35, 1.5) * 1.3,
              );
        }
      contorno(c.b, e, v, ventana(c.u, 0.7, 2.2, 0.2));
      for (let i = 0; i < 3; i++) {
        const q = ((c.u - 0.8) * 1.1 + i / 3) % 1;
        if (c.u > 0.8)
          for (let d = -2; d <= 2; d++) {
            dith(
              c.b,
              e.x - 7 + i * 7 + d,
              c.floor - 16 - q * 18,
              tono(v, 0),
              ventana(c.u, 0.8, 2.2) * (1.4 - q),
            );
            dith(
              c.b,
              e.x - 7 + i * 7,
              c.floor - 16 - q * 18 + d,
              tono(v, 0),
              ventana(c.u, 0.8, 2.2) * (1.4 - q),
            );
          }
      }
    },
  },
  malo_espejo: {
    cls: 'mago',
    mano: 'varita',
    color: 'naranja',
    dura: 2,
    malos: [bicho('esqueleto', 0.67)],
    accion: (u) => ({
      h: {
        pose: u < 0.3 ? 'thrust' : entre(u, 0.62, 1.2) ? 'windup' : 'ready',
        dx: entre(u, 0.62, 1.1) ? -5 : 0,
      },
      e: [u < 0.8 ? { foe: 'windup', u: 1 } : {}],
      tiembla: entre(u, 0.62, 0.75) ? 3 : 0,
    }),
    fx: (c) => [golpe('azul', c.s.h + 5, c.floor - 14, c.u, 0.62, true)],
    encima: (c) => {
      const f = c.de('plomo');
      const a = c.de('azul');
      const X = c.s.e[0]! - 19;
      const Y = c.floor - 16;
      const k = ventana(c.u, 0, 1.8, 0.15);
      for (let v = -13; v <= 13; v++)
        for (let w = -5; w <= 5; w++) {
          const d = Math.hypot(w / 5, v / 13);
          if (d > 1) continue;
          const br = (((w * 2 + v + c.u * 46) % 22) + 22) % 22 < 3;
          dith(
            c.b,
            X + w,
            Y + v,
            d > 0.78 ? tono(c.de('rojo'), 2) : tono(f, br ? 0 : 1.8),
            k * (d > 0.78 ? 1.3 : 0.8),
          );
        }
      const x0 = c.s.h + 14;
      const ida = clamp01((c.u - 0.05) / 0.25);
      const vuelta = clamp01((c.u - 0.34) / 0.28);
      const x = vuelta > 0 ? X - 5 + (c.s.h + 5 - X + 5) * vuelta : x0 + (X - 5 - x0) * ida;
      if (c.u < 0.62)
        for (let i = 0; i < 18; i++) {
          const r = 3.6 * (1 - i / 18);
          for (let v = -r; v <= r; v++)
            dith(
              c.b,
              x - (vuelta > 0 ? -1 : 1) * i * 1.3,
              Y + 1 + v,
              tono(a, i / 5 + Math.abs(v) / 3),
              1.3 - i / 20,
            );
        }
      const t = c.u - 0.3;
      if (t > 0 && t < 0.3) {
        estrella(c.b, f, X - 4, Y, 20 * (1 - t * 3.2), 2);
        aroDePie(c.b, f, X - 4, Y, 5 + t * 70, 1.2 - t * 3.6);
      }
    },
  },
  malo_doble_aviso: {
    cls: 'clerigo',
    mano: 'maza',
    color: 'rojo',
    dura: 2.3,
    malos: [trol(0.66)],
    accion: (u, s) => {
      const d = s.e[0]! - s.h - 42;
      return {
        h: entre(u, 1.35, 1.9)
          ? { pose: 'windup', dx: -5 }
          : { pose: entre(u, 0.35, 1) ? 'up' : 'ready' },
        e: [
          u < 1.1
            ? { foe: 'windup', u: clamp01(u * 1.6) }
            : u < 1.7
              ? {
                  foe: 'strike',
                  u: 0.3 + (u - 1.1),
                  dx: -Math.round(d * tramo(u, 1.1, 1.35) ** 1.4),
                }
              : { dx: -Math.round(d * (1 - suave(tramo(u, 1.75, 2.1)))) },
        ],
        tiembla: entre(u, 1.35, 1.6) ? 5 : 0,
      };
    },
    fx: (c) => {
      const z = c.u < 0.55 ? ('rojo' as const) : ('morado' as const);
      return [
        ...(c.u > 0 && c.u < 1.1
          ? [
              {
                k: 'icono' as const,
                x: c.e[0]!.x,
                y: cabeza(c.e[0]!) - 7,
                color: z,
                a: c.u < 0.55 ? c.u / 0.6 : 0.5 + c.u * 0.4,
              },
              {
                k: 'firma' as const,
                x: c.e[0]!.x,
                floor: c.floor,
                rx: 24,
                color: z,
                a: 0.3 + c.u * 0.6,
              },
            ]
          : []),
        golpe('morado', c.s.h + 8, c.floor - 14, c.u, 1.35, true),
      ];
    },
    encima: (c) => {
      const t = c.u - 0.52;
      const e = c.e[0]!;
      if (t > 0 && t < 0.35) {
        estrella(c.b, c.de('morado'), e.x, cabeza(e) - 7, 17 * (1 - t * 2.8), 2);
        for (let i = 0; i < 18; i++) {
          const an = (i / 18) * Math.PI * 2;
          dith(
            c.b,
            e.x + Math.cos(an) * 34 * out(t * 2),
            cabeza(e) - 7 + Math.sin(an) * 20 * out(t * 2),
            tono(c.de(i % 2 ? 'rojo' : 'morado'), 1),
            1.3 - t * 3.4,
          );
        }
      }
    },
  },
};
