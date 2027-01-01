/** Muestras del mago: Elementos, Arcano y la rama nueva, Ilusionista. */
import {
  arcoDeOnda,
  aroDePie,
  destellos,
  estallidoDeFuego,
  estrella,
  fogonazo,
  h,
  haz,
  hoguera,
  out,
  quebrado,
  tono,
  velo,
} from '../piezas-fx';
import { clamp01, col, dith, dot, eachSolid } from '../vfx-util';
import {
  CONTACTO,
  P,
  PEGA,
  aro,
  bicho,
  bocanadas,
  cabeza,
  charco,
  chispas,
  contorno,
  copia,
  entre,
  estado,
  golpe,
  linea,
  luzEn,
  onda,
  pecho,
  polvo,
  saq,
  suave,
  suelta,
  tiroMalo,
  tocado,
  tramo,
  trol,
  vaYVuelve,
  ventana,
} from './comun';
import { GALLINA, mariposa, plumas, reloj } from './cosas';
import type { Cuadro, Muestra } from './escena';

const CENIZA = ['#8a808c', '#5c5264', '#3a3244'] as const;
const LILA = ['#f4dcff', '#c58ae8', '#8a4ab8'] as const;
/** La punta del bastón alzado. */
const punta = (c: Cuadro): [number, number] => [c.h.x + 4, c.h.feet - 34];
const conAliado = (x = 0.47) => [{ cls: 'guerrero' as const, x, mano: 'espada' as const }];

export const MAGO: Record<string, Muestra> = {
  // ---------------- Elementos ----------------
  rayo_saltarin: {
    cls: 'mago',
    mano: 'baston',
    color: 'azul',
    aviso: 'medio',
    dura: 1.5,
    malos: [saq(0.56), bicho('trasgo', 0.65), bicho('esqueleto', 0.74)],
    carga: () => ({ pose: 'up' }),
    accion: (u) => ({
      h: { pose: u < 0.75 ? 'thrust' : 'ready', dx: entre(u, 0, 0.1) ? -1 : 0 },
      e: [0.06, 0.24, 0.42].map((t) =>
        entre(u, t, t + 0.55)
          ? {
              foe: 'hurt' as const,
              dx: Math.floor(u * 26) % 2,
              dy: -Math.round(5 * Math.sin(Math.PI * tramo(u, t, t + 0.25))),
            }
          : {},
      ),
      tiembla: [0.06, 0.24, 0.42].some((t) => entre(u, t, t + 0.1)) ? 2 : 0,
    }),
    fx: (c) =>
      [0.06, 0.24, 0.42].map((t, i) =>
        golpe('azul', c.s.e[i]!, pecho(c.e[i]!), c.u, t, i === 2, i),
      ),
    encima: (c) => {
      const f = c.de('azul');
      const fase = Math.floor(c.u * 20);
      const pts: [number, number][] = [
        [c.h.x + 15, c.floor - 18],
        ...c.e.map((e): [number, number] => [e.x, e.feet - 15]),
      ];
      // Cada salto es más gordo que el de antes.
      for (let i = 0; i < 3; i++) {
        const t0 = 0.02 + i * 0.18;
        if (!entre(c.u, t0, t0 + 0.3)) continue;
        const [x0, y0] = pts[i]!;
        const [x1, y1] = pts[i + 1]!;
        const my = Math.min(y0, y1) - 17;
        if (i) {
          quebrado(c.b, c.de('azul', c.u, 3 + i), x0, y0, (x0 + x1) / 2, my, fase, i === 2 ? 2 : 1);
          quebrado(c.b, c.de('azul', c.u, 9 + i), (x0 + x1) / 2, my, x1, y1, fase, i === 2 ? 2 : 1);
        } else quebrado(c.b, f, x0, y0, x1, y1, fase, 1);
        const q = c.u - t0;
        if (q < 0.16) fogonazo(c.b, f, x1, y1, 9 + i * 3, (11 + i * 8) * (1 - q * 4), fase);
      }
      // Los que ya lo llevan, con chispazos por el cuerpo.
      c.e.forEach((e, i) => {
        if (c.u > 0.1 + i * 0.18 && c.u < 1.25 && (fase + i) % 2)
          for (let q = 0; q < 2; q++) {
            const x = e.x + (h(fase, i * 7 + q) - 0.5) * 18;
            const y = e.feet - 4 - h(fase, i * 9 + q + 3) * 20;
            quebrado(c.b, f, x, y, x + (h(fase, q + 5) - 0.5) * 14, y - 7, fase + q, 0);
          }
        onda(c.b, f, c.s.e[i]!, 24 + i * 8, (c.u - 0.08 - i * 0.18) / 0.4);
      });
    },
    luz: (c) =>
      luzEn(
        c.s.e[Math.min(2, Math.max(0, Math.floor((c.u - 0.02) / 0.18)))]!,
        c.floor - 16,
        '#7cc8ff',
        84,
        c.u < 0.75 ? 0.7 + 0.4 * (Math.floor(c.u * 20) % 2) : 1 - c.u * 0.8,
      ),
  },

  lucero_caido: {
    cls: 'mago',
    mano: 'baston',
    color: 'azul',
    aviso: 'lento',
    dura: 2.6,
    malos: [saq(0.62), bicho('esqueleto', 0.74)],
    carga: () => ({ pose: 'up' }),
    accion: (u) => ({
      h: { pose: u < 0.85 ? 'up' : u < 1.3 ? 'strike' : 'ready' },
      e: [0, 1].map((i) =>
        u < 0.85
          ? u > 0.3
            ? { vuelto: Math.floor(u * 6) % 2 === 0 }
            : {}
          : u < 2.1
            ? {
                foe: 'hurt' as const,
                dx: (i ? 8 : -8) * Math.round(1 + tramo(u, 0.85, 1)),
                dy: -Math.round(15 * Math.sin(Math.PI * tramo(u, 0.85, 1.3))),
              }
            : {},
      ),
      tiembla: u < 0.85 ? (u > 0.4 ? 1 : 0) : u < 1.5 ? 7 : u < 1.8 ? 2 : 0,
    }),
    suelo: (c) => {
      const X = c.s.e[0]! + 19;
      // La sombra que crece: avisa a todos de dónde va a caer.
      const k = tramo(c.u, 0, 0.85);
      if (c.u < 0.85) {
        charco(c.b, c.de('sombra'), X, 10 + 34 * k, 0.35 + k * 0.5, 3);
        aro(c.b, c.de('azul'), X, 46, 0.6 + 0.4 * Math.sin(c.u * 24), 1.5);
      } else {
        charco(c.b, c.de('naranja'), X, 46, ventana(c.u, 0.85, 2.55, 0.3) * 0.9, 2.4);
        for (let i = 0; i < 9; i++) {
          const an = (i / 9) * Math.PI * 2;
          const L = (20 + 26 * h(3, i)) * out((c.u - 0.85) * 5);
          for (let d = 6; d < L; d++)
            dith(
              c.b,
              X + Math.cos(an) * d,
              c.floor + 1 + Math.sin(an) * d * 0.22,
              tono(c.de('naranja'), d / 16),
              ventana(c.u, 0.85, 2.4, 0.3),
            );
        }
      }
    },
    fx: (c) => [
      golpe('azul', c.s.e[0]! + 19, c.floor - 10, c.u, 0.86, true),
      polvo(c, c.s.e[0]! + 19, 0.88, 74, 1),
    ],
    encima: (c) => {
      const X = c.s.e[0]! + 19;
      const p = (c.u - 0.35) / 0.5;
      const f = c.de('naranja');
      if (c.u < 0.85) destellos(c.b, c.de('azul'), punta(c)[0], punta(c)[1] + 8, 20, 20, 7, c.u, 1);
      if (p > 0 && p < 1) {
        // El lucero: roca encendida con su cola.
        const q = p ** 1.5;
        const x = X + 60 - 60 * q;
        const y = c.floor - 88 + 80 * q;
        for (let d = 0; d < 70; d++) {
          const w = 8 * (1 - d / 70) + Math.sin(c.u * 40 + d) * 1.2;
          for (let e = -w; e <= w; e++)
            dith(
              c.b,
              x + d * 0.6 + e * 0.8,
              y - d * 0.8 + e * 0.6,
              tono(d % 9 < 5 ? f : c.de('azul'), (Math.abs(e) / w) * 2 + d / 26),
              1.2 - d / 64,
            );
        }
        for (let v = -9; v <= 9; v++)
          for (let w = -9; w <= 9; w++) {
            const d = Math.hypot(v, w) + h(3, Math.floor(Math.atan2(v, w) * 3)) * 1.6;
            if (d > 9) continue;
            dot(
              c.b,
              x + w,
              y + v,
              d > 6.6
                ? tono(f, 0.6 + (v < 0 ? 2 : 0))
                : h(9, w * 5 + v * 31) > 0.72
                  ? tono(f, 2)
                  : col(w - v < 0 ? '#6a5a72' : '#453a52'),
            );
          }
      }
      const t = c.u - 0.85;
      if (t > 0) {
        for (const [dx, R, d] of [
          [-17, 21, 0.04],
          [18, 20, 0.07],
          [0, 27, 0],
        ] as const)
          estallidoDeFuego(c.b, c.de('naranja', c.u, 3 + R), X + dx, c.floor - 8, R, t - d);
        estallidoDeFuego(c.b, c.de('azul', c.u, 7), X, c.floor - 9, 17, t * 1.3);
        if (t < 0.5)
          for (let i = 0; i < 2; i++)
            arcoDeOnda(
              c.b,
              c.de('azul'),
              X,
              c.floor,
              10 + t * 190 - i * 10,
              Math.PI,
              3,
              i + t * 4,
              1.3 - t * 2.4,
            );
        bocanadas(c.b, X, c.floor - 12, (t - 0.1) / 1.4, 34, CENIZA, 20, 5, 30);
        chispas(c.b, f, X, c.floor - 10, t, 44, 84);
        hoguera(c.b, f, X, 24, 15 * ventana(c.u, 1.1, 2.5, 0.35));
      }
    },
    luz: (c) =>
      luzEn(
        c.s.e[0]! + 19,
        c.floor - (c.u < 0.85 ? 50 : 10),
        '#ffc24a',
        120,
        c.u < 0.4 ? 0 : c.u < 0.85 ? c.u : 1.5 - (c.u - 0.85) * 0.8,
      ),
  },

  tragachispas: {
    cls: 'mago',
    mano: 'baston',
    color: 'naranja',
    para: { color: 'naranja' },
    dura: 2,
    malos: [bicho('esqueleto', 0.68)],
    accion: (u) => ({
      h: { pose: u < 1.25 ? 'up' : u < 1.6 ? 'strike' : 'ready', dy: entre(u, PEGA, 0.6) ? -1 : 0 },
      e: [u < 1.35 ? suelta(u) : tocado(u, 1.38, 12, 0.6)],
      tiembla: entre(u, 1.38, 1.55) ? 3 : 0,
    }),
    fx: (c) => [golpe('naranja', c.s.e[0]! - 4, c.floor - 16, c.u, 1.38, true)],
    encima: (c) => {
      const f = c.de('naranja');
      const [X, Y] = punta(c);
      const x0 = c.s.e[0]! - 10;
      // El conjuro viene de frente, se tuerce y se enrosca en el bastón.
      if (c.u < 0.62) {
        for (let i = 0; i < 26; i++) {
          const z = c.u - i * 0.011;
          if (z < 0) continue;
          let x: number;
          let y: number;
          if (z < PEGA) {
            const t = z / PEGA;
            x = x0 + (X + 16 - x0) * t;
            y = c.floor - 17 + (Y - c.floor + 17) * t * t;
          } else {
            const t = (z - PEGA) / 0.36;
            const an = t * 13;
            x = X + Math.cos(an) * 16 * (1 - t);
            y = Y + Math.sin(an) * 11 * (1 - t);
          }
          const r = 3.4 * (1 - i / 26);
          for (let v = -r; v <= r; v++)
            for (let w = -r; w <= r; w++)
              if (Math.hypot(v, w) <= r)
                dith(c.b, x + w, y + v, tono(f, i / 8 + Math.hypot(v, w) / 3), 1.3 - i / 30);
        }
      }
      // Cargado: el bastón chisporrotea hasta su siguiente especial.
      const k = ventana(c.u, 0.5, 1.3, 0.1);
      if (k > 0) {
        estrella(c.b, f, X, Y, 8 + 3 * Math.sin(c.u * 26), 2.2);
        const fase = Math.floor(c.u * 16);
        for (let i = 0; i < 3; i++)
          quebrado(
            c.b,
            f,
            X,
            Y,
            X + (h(fase, i) - 0.5) * 34,
            Y + (h(fase, i + 5) - 0.4) * 26,
            fase + i,
            0,
          );
        contorno(c.b, c.h, f, k * 0.7);
      }
      const t = c.u - 1.28;
      if (t > 0 && t < 0.28) {
        const fase = Math.floor(c.u * 24);
        quebrado(c.b, f, c.h.x + 14, c.floor - 18, c.s.e[0]! - 4, c.floor - 16, fase, 2);
        quebrado(
          c.b,
          c.de('amarillo', c.u, 11),
          c.h.x + 14,
          c.floor - 18,
          c.s.e[0]! - 4,
          c.floor - 14,
          fase + 1,
          1,
        );
        if (t > 0.08) fogonazo(c.b, f, c.s.e[0]! - 4, c.floor - 16, 13, 28 * (1 - t * 2), fase);
      }
      chispas(c.b, f, c.s.e[0]! - 4, c.floor - 16, c.u - 1.38, 22, 50);
    },
    luz: (c) =>
      luzEn(
        c.u < 1.3 ? c.h.x + 4 : c.s.e[0]!,
        c.floor - 24,
        '#ffc24a',
        70,
        c.u < PEGA ? 0.3 : c.u < 1.3 ? 0.8 : 1.4 - (c.u - 1.3) * 2,
      ),
  },

  // ---------------- Arcano ----------------
  tomar_prestado: {
    cls: 'mago',
    mano: 'baston',
    color: 'naranja',
    aviso: 'medio',
    dura: 2,
    aliados: conAliado(),
    malos: [trol(0.69)],
    accion: (u) => ({
      h: { pose: u < 0.3 ? 'thrust' : u < 1.2 ? 'up' : 'ready' },
      e: [entre(u, 0.25, 1.2) ? { foe: 'hurt', dx: u < 0.55 ? -3 : 0 } : {}],
      a: [entre(u, 1, 1.6) ? { pose: 'up' } : {}],
    }),
    encima: (c) => {
      const f = c.de('naranja');
      const d = c.de('amarillo');
      const e = c.e[0]!;
      const a = c.a[0]!;
      const suyo = { ...a, x: a.x };
      // La coraza de luz del jefe…
      const k0 = c.u < 0.45 ? 1 : 1 - (c.u - 0.45) / 0.25;
      if (k0 > 0) {
        contorno(c.b, e, d, k0);
        for (let g = 0; g < 360; g += 5) {
          const an = (g * Math.PI) / 180;
          dith(
            c.b,
            e.x + Math.cos(an) * 27,
            c.floor - 19 + Math.sin(an) * 24,
            tono(d, Math.sin(an + c.u * 5) + 1.4),
            k0 * 0.8,
          );
        }
      }
      // …una mano de luz la agarra…
      const p = c.u < 0.45 ? suave(tramo(c.u, 0.05, 0.3)) : 1 - suave(tramo(c.u, 0.5, 0.95));
      if (c.u < 1) {
        const X = a.x + 10 + (e.x - 22 - a.x - 10) * p;
        const Y = c.floor - 20 - Math.sin(tramo(c.u, 0.5, 0.95) * Math.PI) * 14;
        const [bx, by] = [c.h.x + 14, c.floor - 18];
        for (let z = 0; z < 1; z += 0.01)
          dith(
            c.b,
            bx + (X - bx) * z,
            by + (Y - by) * z + Math.sin(z * 9 + c.u * 14) * 2,
            tono(f, 1 + (Math.floor(z * 40) % 3)),
            0.9,
          );
        const cerrada = c.u > 0.32;
        for (let q = 0; q < 4; q++) {
          const an = cerrada ? -0.9 + q * 0.5 : -0.9 + q * 0.6;
          const L = cerrada ? 6 : 11;
          for (let z = 0; z < L; z++)
            for (let w = -1; w <= 1; w++)
              dith(
                c.b,
                X + Math.cos(an) * z,
                Y + Math.sin(an) * z + w,
                tono(f, Math.abs(w) * 1.6),
                1,
              );
        }
        for (let v = -5; v <= 5; v++)
          for (let w = -5; w <= 3; w++)
            if (Math.hypot(v, w) < 5.4)
              dith(c.b, X + w, Y + v, tono(f, 0.8 + Math.hypot(v, w) / 3), 1);
        // …y se la trae hecha un ovillo.
        if (cerrada)
          for (let i = 0; i < 60; i++) {
            const an = i * 2.4 + c.u * 9;
            const r = Math.sqrt(i / 60) * 9;
            dith(c.b, X + 9 + Math.cos(an) * r, Y + Math.sin(an) * r, tono(d, r / 3), 1);
          }
      }
      // Ahora la lleva el suyo.
      const k = ventana(c.u, 0.95, 1.95, 0.12);
      if (k > 0) {
        contorno(c.b, suyo, d, k);
        for (let g = 0; g < 360; g += 7) {
          const an = (g * Math.PI) / 180;
          dith(
            c.b,
            a.x + Math.cos(an) * 14,
            c.floor - 13 + Math.sin(an) * 17,
            tono(d, Math.sin(an + c.u * 5) + 1.4),
            k,
          );
        }
        if (c.u < 1.2) estrella(c.b, d, a.x, c.floor - 14, 24 * (1.2 - c.u) * 4, 2.4);
        destellos(c.b, d, a.x, c.floor - 2, 22, 34, 7, c.u, k);
      }
    },
    luz: (c) =>
      luzEn(
        c.a[0]!.x + (c.u < 0.95 ? 30 : 0),
        c.floor - 18,
        '#fee761',
        62,
        0.9 - Math.max(0, c.u - 1.1),
      ),
  },

  hora_muerta: {
    cls: 'mago',
    mano: 'baston',
    color: 'morado',
    aviso: 'lento',
    dura: 3,
    aliados: conAliado(0.45),
    malos: [saq(0.62), bicho('esqueleto', 0.74)],
    accion: (u, s) => ({
      h: { pose: u < 2.1 ? 'up' : u < 2.5 ? 'strike' : 'ready' },
      a: [
        {
          dx: vaYVuelve(u, 0.6, 0.75, 1.9, 2.1, s.e[0]! - s.a[0]! - CONTACTO + 6),
          pose: entre(u, 0.75, 1.9) ? (Math.floor(u * 7) % 2 ? 'strike' : 'windup') : 'ready',
        },
      ],
      e: [
        u < 0.25
          ? { foe: 'strike', u: 0.3, dx: -u * 30 }
          : u < 2.05
            ? { foe: 'strike', u: 0.3, dx: -8 }
            : tocado(u, 2.05, 20, 0.9),
        u < 0.25
          ? { foe: 'windup', u: u * 3 }
          : u < 2.05
            ? { foe: 'windup', u: 0.75 }
            : tocado(u, 2.15, 14, 0.8),
      ],
      tiembla: entre(u, 2.05, 2.4) ? 5 : 0,
    }),
    fx: (c) => [
      golpe('morado', c.s.e[0]! - 6, c.floor - 15, c.u, 2.05, true),
      golpe('morado', c.s.e[1]! - 4, c.floor - 18, c.u, 2.15, true, 5),
    ],
    encima: (c) => {
      const f = c.de('morado');
      const X = (c.s.e[0]! + c.s.e[1]!) / 2;
      const Y = c.floor - 27;
      const k = ventana(c.u, 0, 2.1, 0.25);
      const parado = clamp01(c.u / 0.3);
      // El tiempo se destiñe en la mitad de los enemigos.
      if (k > 0) {
        for (let v = -50; v <= 29; v++)
          for (let w = -50; w <= 50; w++) {
            if (Math.hypot(w, v * 1.05) > 50 * out(parado)) continue;
            velo(c.b, X + w, Y + v, col('#8a7ab0'), k * 0.28);
          }
        const min = c.u < 0.3 ? c.u * 1400 : 420 + (Math.floor(c.u * 7) % 2 ? 3 : 0);
        reloj(c.b, f, X, Y - 2, 30, min, 42, k * 0.85);
        // Motas clavadas en el aire.
        for (let i = 0; i < 16; i++)
          dith(c.b, X + (h(4, i) - 0.5) * 92, Y + (h(4, i + 30) - 0.5) * 56, tono(f, i % 3), k);
      }
      // Los golpes se quedan colgados, sin doler…
      for (let i = 0; i < 7; i++) {
        const t0 = 0.8 + i * 0.16;
        if (!entre(c.u, t0, 2.05)) continue;
        const x = c.s.e[0]! - 16 + (i % 4) * 5;
        const y = c.floor - 9 - ((i * 7) % 18);
        const an = -0.9 + (i % 3) * 0.8;
        for (let d = -7; d <= 7; d++) {
          dith(c.b, x + Math.cos(an) * d, y + Math.sin(an) * d, tono(f, Math.abs(d) / 3.5), 1);
          dith(
            c.b,
            x + Math.cos(an) * d,
            y + Math.sin(an) * d + 1,
            tono(f, 2 + Math.abs(d) / 5),
            0.8,
          );
        }
      }
      // …y caen todos a la vez.
      const t = c.u - 2.05;
      if (t > 0 && t < 0.5) {
        fogonazo(c.b, f, c.s.e[0]! - 6, c.floor - 15, 18, 40 * (1 - t * 2), 0.3);
        fogonazo(c.b, f, c.s.e[1]! - 4, c.floor - 18, 12, 28 * (1 - t * 2), 0.8);
        for (let i = 0; i < 3; i++)
          aroDePie(c.b, f, X, Y + 10, 26 + t * 110 - i * 8, 1.3 - t * 2.6);
        for (let i = 0; i < 40; i++) {
          const an = (i / 40) * Math.PI * 2;
          const r = 30 + t * 90 * (0.6 + 0.6 * h(2, i));
          dith(
            c.b,
            X + Math.cos(an) * r,
            Y + Math.sin(an) * r * 0.9 + t * t * 60,
            tono(f, 1 + t * 4),
            1.3 - t * 2,
          );
        }
      }
      chispas(c.b, f, c.s.e[0]! - 4, c.floor - 14, t, 30, 60);
    },
    luz: (c) =>
      luzEn(
        (c.s.e[0]! + c.s.e[1]!) / 2,
        c.floor - 22,
        '#d08cf0',
        96,
        c.u < 2.05 ? 0.6 : 1.4 - (c.u - 2.05) * 1.7,
      ),
  },

  espejo_de_plata: {
    cls: 'mago',
    mano: 'baston',
    color: 'naranja',
    para: { color: 'naranja' },
    dura: 1.6,
    malos: [bicho('esqueleto', 0.69)],
    accion: (u) => ({
      h: { pose: u < 0.9 ? 'thrust' : 'ready', dx: entre(u, PEGA, 0.38) ? -1 : 0 },
      e: [u < 0.55 ? suelta(u) : tocado(u, 0.52, 13, 0.7)],
      tiembla: entre(u, 0.52, 0.68) ? 2 : 0,
    }),
    fx: (c) => [
      ...(c.u < PEGA ? [tiroMalo(c.s.e[0]! - 10, c.s.h + 24, c.floor - 16, c.u / PEGA, true)] : []),
      golpe('naranja', c.s.e[0]! - 6, c.floor - 16, c.u, 0.52, true),
    ],
    encima: (c) => {
      const f = c.de('plomo');
      const o = c.de('naranja');
      const X = c.s.h + 22;
      const Y = c.floor - 17;
      const k = ventana(c.u, 0, 0.95, 0.1);
      // El espejo de pie: marco dorado, luna de plata y el reflejo que la cruza.
      if (k > 0)
        for (let v = -18; v <= 18; v++)
          for (let w = -7; w <= 7; w++) {
            const d = Math.hypot(w / 7, v / 18);
            if (d > 1) continue;
            const brillo = (((w * 2 + v + c.u * 70) % 26) + 26) % 26;
            if (d > 0.8)
              dith(c.b, X + w, Y + v, tono(c.de('amarillo'), 1.6 + (w + v) / 14), k * 1.3);
            else if (brillo < 4) dith(c.b, X + w, Y + v, tono(f, 0), k);
            else dith(c.b, X + w, Y + v, tono(f, 1.6 + d), k * 0.75);
          }
      const t = c.u - PEGA;
      if (t > 0 && t < 0.35) {
        estrella(c.b, f, X + 3, Y + 1, 24 * (1 - t * 2.6), 2.4);
        aroDePie(c.b, o, X + 5, Y + 1, 5 + t * 70, 1.2 - t * 3.2);
      }
      // Y el tiro, de vuelta a su dueño, más gordo.
      const q = (c.u - PEGA - 0.02) / 0.25;
      if (q > 0 && q < 1) {
        const x = X + 6 + (c.s.e[0]! - 6 - X - 6) * q;
        for (let d = 0; d < 34; d++) {
          const r = 4.5 * (1 - d / 34);
          for (let e = -r; e <= r; e++)
            dith(
              c.b,
              x - d,
              Y + 1 + e,
              tono(d < 8 ? f : o, (Math.abs(e) / r) * 1.6 + d / 12),
              1.2 - d / 36,
            );
        }
      }
      if (c.u > 0.52)
        fogonazo(
          c.b,
          o,
          c.s.e[0]! - 6,
          c.floor - 16,
          12,
          Math.max(0, 26 * (1 - (c.u - 0.52) * 4)),
          0.3,
        );
      // Al acabar se quiebra.
      const r = c.u - 0.9;
      if (r > 0 && r < 0.6)
        for (let i = 0; i < 30; i++)
          dith(
            c.b,
            X + (h(6, i) - 0.5) * 14 + (h(6, i + 70) - 0.5) * 30 * r,
            Y + (h(6, i + 40) - 0.5) * 34 + r * r * 70,
            tono(f, i % 3),
            1.3 - r * 2,
          );
    },
    luz: (c) =>
      luzEn(c.s.h + 24, c.floor - 16, '#e2e8f4', 60, c.u < 0.1 ? 0 : 1 - Math.abs(c.u - 0.3) * 1.4),
  },

  // ---------------- Ilusionista ----------------
  espejismo: {
    cls: 'mago',
    mano: 'varita',
    color: 'amarillo',
    aviso: 'rapido',
    dura: 2.4,
    aliados: conAliado(0.48),
    malos: [saq(0.7)],
    accion: (u, s) => {
      const x = s.e[0]! - s.a[0]! - 24 - CONTACTO + 8;
      return {
        h: { pose: u < 0.5 ? 'thrust' : 'ready' },
        e: [
          u < 0.95
            ? {}
            : u < 1.2
              ? { foe: 'windup', u: 1 }
              : u < 1.55
                ? { foe: 'strike', u: 0.7, dx: -Math.round(x * tramo(u, 1.2, 1.32)) }
                : { dx: -Math.round(x * (1 - tramo(u, 1.6, 1.9))) },
        ],
      };
    },
    suelo: (c) =>
      [0, -22, 24].forEach((d, i) =>
        aro(
          c.b,
          c.de('amarillo'),
          c.s.a[0]! + d,
          10,
          ventana(c.u, 0.3 + i * 0.05, i === 2 ? 1.35 : 2.3) * 0.7,
          1.6,
        ),
      ),
    encima: (c) => {
      const f = c.de('amarillo');
      const a = c.a[0]!;
      const p = suave(tramo(c.u, 0.25, 0.55));
      const t = c.u / 0.25;
      if (t < 1)
        for (let i = 0; i < 14; i++)
          dith(
            c.b,
            c.h.x + 14 + (a.x - c.h.x - 14) * clamp01(t - i * 0.03),
            c.floor - 16 + Math.sin(i + t * 12) * 3,
            tono(f, i / 4),
            1.1,
          );
      // Dos copias suyas, a los lados: la de delante se come el golpe.
      if (p > 0) {
        copia(
          c.b,
          { ...a, x: a.x - 22 * p },
          ventana(c.u, 0.25, 2.35, 0.1) * (0.62 + 0.08 * Math.sin(c.u * 9)),
          f,
        );
        if (c.u < 1.32)
          copia(
            c.b,
            { ...a, x: a.x + 24 * p },
            ventana(c.u, 0.25, 1.5, 0.1) * (0.62 + 0.08 * Math.sin(c.u * 9 + 2)),
            f,
          );
      }
      if (c.u < 0.5) destellos(c.b, f, a.x, c.floor - 2, 50, 34, 12, c.u, 1);
      const q = c.u - 1.32;
      if (q > 0 && q < 0.9) {
        const X = a.x + 24;
        eachSolid({ ...a, x: X }, (x, y, u, v) => {
          const r = h(u, v);
          if (r > 0.45) return;
          const an = Math.atan2(y - c.floor + 14, x - X) + (r - 0.2);
          const d = 32 * out(q) * (0.4 + r * 2);
          dith(
            c.b,
            x + Math.cos(an) * d,
            y + Math.sin(an) * d + q * q * 24,
            tono(f, r * 8),
            1.2 - q * 1.4,
          );
        });
        if (q < 0.2) estrella(c.b, f, X, c.floor - 14, 20 * (1 - q * 4), 2);
      }
    },
    luz: (c) => luzEn(c.a[0]!.x, c.floor - 14, '#fee761', 60, 0.8 - Math.abs(c.u - 0.4) * 0.7),
  },

  mariposas: {
    cls: 'mago',
    mano: 'varita',
    color: 'rojo',
    para: { color: 'rojo' },
    dura: 1.9,
    malos: [saq(0.66)],
    accion: (u, s) => {
      const d = s.e[0]! - s.h - CONTACTO + 8;
      return {
        h: entre(u, 0.17, 1.15)
          ? { oculto: true }
          : u < 0.17
            ? {}
            : {
                dx: -20 + Math.round(20 * suave(tramo(u, 1.5, 1.8))),
                pose: u < 1.5 ? 'up' : 'ready',
              },
        e: [
          u < 0.6
            ? {
                foe: 'strike',
                u: u < PEGA ? 0.3 : 0.9,
                dx: -Math.round(d * tramo(u, 0, PEGA) ** 1.5) - (u > PEGA ? 9 : 0),
              }
            : u < 1.35
              ? {
                  foe: 'hurt',
                  dx: -d - 6 + (Math.floor(u * 12) % 2),
                  vuelto: Math.floor(u * 4) % 2 === 1,
                }
              : { dx: -Math.round((d + 6) * (1 - suave(tramo(u, 1.35, 1.7)))) },
        ],
      };
    },
    fx: (c) => (entre(c.u, 0.55, 1.5) ? estado(c, 'aturdido', c.e[0]!, 0.5) : []),
    encima: (c) => {
      const t = c.u - 0.17;
      if (t < 0 || t > 1.15) return;
      const x0 = c.s.h;
      for (let i = 0; i < 26; i++) {
        // Estallan hacia todos lados, rodean al enemigo y se juntan detrás.
        const an = h(5, i) * Math.PI * 2;
        const r = (12 + 24 * h(5, i + 30)) * Math.sin(Math.PI * clamp01(t / 1)) ** 0.7;
        const q = suave(tramo(t, 0.55, 1));
        const x = x0 + 4 + Math.cos(an + t * 2.4) * r * 1.3 - 24 * q;
        const y = c.floor - 15 + Math.sin(an + t * 2.4) * r * 0.75 - 7 * Math.sin(t * 3);
        mariposa(
          c.b,
          c.de(i % 4 === 0 ? 'rojo' : 'morado'),
          x,
          Math.min(c.floor - 1, y),
          c.u + i * 0.13,
          1.2,
        );
      }
      bocanadas(c.b, x0, c.floor - 12, t / 0.5, 12, LILA, 8, 3, 5);
      if (t > 0.95)
        estrella(
          c.b,
          c.de('morado'),
          x0 - 20,
          c.floor - 14,
          18 * Math.sin(Math.PI * tramo(t, 0.95, 1.15)),
          2,
        );
    },
    luz: (c) =>
      luzEn(c.s.h, c.floor - 14, '#d08cf0', 56, c.u < 0.15 ? 0 : 0.9 - Math.abs(c.u - 0.6) * 0.8),
  },

  gallina: {
    cls: 'mago',
    mano: 'varita',
    color: 'morado',
    aviso: 'medio',
    dura: 3.2,
    malos: [trol(0.67)],
    accion: (u) => ({
      h: { pose: u < 0.35 ? 'thrust' : u > 1 && u < 2.2 ? 'up' : 'ready' },
      e: [
        u < 0.3
          ? {}
          : u < 2.75
            ? {
                img: GALLINA[Math.floor(u * 7) % 2]!,
                dx: Math.round(Math.sin(u * 3.4) * 17),
                dy:
                  -Math.round(Math.abs(Math.sin(u * 11)) * 3) -
                  Math.round(14 * Math.sin(Math.PI * tramo(u, 0.3, 0.55))),
                vuelto: Math.cos(u * 3.4) > 0,
              }
            : { foe: 'hurt' },
      ],
      tiembla: entre(u, 0.28, 0.42) ? 2 : entre(u, 2.75, 2.95) ? 2 : 0,
    }),
    suelo: (c) => aro(c.b, c.de('morado'), c.s.e[0]!, 24, ventana(c.u, 0.35, 2.7) * 0.8),
    encima: (c) => {
      const f = c.de('morado');
      const t = c.u / 0.28;
      const X = c.s.e[0]!;
      if (t < 1) {
        // El hechizo va haciendo eses.
        for (let i = 0; i < 22; i++) {
          const z = t - i * 0.022;
          if (z < 0) continue;
          const x = c.h.x + 14 + (X - c.h.x - 14) * z;
          const y = c.floor - 16 + Math.sin(z * 15) * 9 * (1 - z * 0.4);
          const r = 2.6 * (1 - i / 22);
          for (let v = -r; v <= r; v++)
            for (let w = -r; w <= r; w++) dith(c.b, x + w, y + v, tono(f, i / 7), 1.2 - i / 26);
        }
      }
      for (const t0 of [0.28, 2.74]) {
        const q = c.u - t0;
        if (q < 0 || q > 1) continue;
        bocanadas(c.b, X, c.floor - 15, q / 0.7, 24, LILA, 20, 3, 10);
        if (q < 0.25) estrella(c.b, f, X, c.floor - 16, 30 * (1 - q * 4), 3);
        for (let i = 0; i < 2; i++)
          aroDePie(c.b, f, X, c.floor - 16, 10 + q * 100 - i * 6, 1.2 - q * 3);
      }
      plumas(c.b, X, c.floor - 18, c.u - 0.32, 12, c.floor);
      // Cacarea.
      const k = (c.u * 1.5) % 1;
      if (c.u > 0.7 && c.u < 2.6 && k < 0.45) {
        const e = c.e[0]!;
        const s = e.left ? -1 : 1;
        for (let i = 0; i < 3; i++)
          linea(
            c.b,
            e.x + s * 9,
            e.feet - 10 - i * 2,
            e.x + s * (12 + k * 8),
            e.feet - 12 - i * 4,
            col(P.white),
            1,
          );
      }
      destellos(c.b, f, X, c.floor - 2, 46, 30, 8, c.u, ventana(c.u, 0.4, 2.7));
    },
    luz: (c) =>
      luzEn(
        c.s.e[0]!,
        c.floor - 14,
        '#d08cf0',
        70,
        c.u < 0.26
          ? 0.4
          : c.u < 2.7
            ? Math.max(0.25, 1.2 - (c.u - 0.28) * 2)
            : 1.2 - (c.u - 2.74) * 2,
      ),
  },

  enemistar: {
    cls: 'mago',
    mano: 'varita',
    color: 'morado',
    aviso: 'lento',
    dura: 2.6,
    malos: [saq(0.61), bicho('esqueleto', 0.73)],
    accion: (u, s) => {
      const d = (s.e[1]! - s.e[0]! - 20) / 2;
      const c = tramo(u, 0.45, 0.6) * (1 - tramo(u, 2.1, 2.35));
      const g = [0.75, 1.15, 1.55, 1.9];
      const i = g.findIndex((t) => entre(u, t, t + 0.2));
      return {
        h: { pose: u < 2.1 ? 'up' : 'ready', giro: Math.round(Math.sin(u * 9) * 25) },
        e: [
          u < 0.35
            ? {}
            : {
                vuelto: u < 2.2,
                dx: Math.round(d * c),
                foe: i < 0 ? (u < 2.1 ? 'windup' : 'idle') : i % 2 ? 'hurt' : 'strike',
                u: 0.6,
              },
          u < 0.35
            ? {}
            : {
                dx: -Math.round(d * c),
                foe: i < 0 ? (u < 2.1 ? 'windup' : 'idle') : i % 2 ? 'strike' : 'hurt',
                u: 0.6,
              },
        ],
        tiembla: i >= 0 && u - g[i]! < 0.08 ? 2 : 0,
      };
    },
    fx: (c) =>
      [0.75, 1.15, 1.55, 1.9].map((t, i) =>
        golpe(
          'morado',
          (c.s.e[0]! + c.s.e[1]!) / 2 + (i % 2 ? -5 : 5),
          c.floor - 16,
          c.u,
          t,
          false,
          i,
        ),
      ),
    encima: (c) => {
      const f = c.de('morado');
      const k = ventana(c.u, 0.1, 2.15, 0.15);
      // La cruceta de titiritero y sus hilos.
      c.e.forEach((e, i) => {
        const X = e.x + Math.sin(c.u * 7 + i * 2) * 3;
        const Y = c.floor - 50 + Math.cos(c.u * 7 + i * 2) * 2 + (i ? -3 : 3);
        for (let d = -8; d <= 8; d++) {
          dith(c.b, X + d, Y + d * 0.15 * Math.sin(c.u * 7), tono(f, 1 + Math.abs(d) / 5), k);
          dith(c.b, X + d, Y + 1 + d * 0.15 * Math.sin(c.u * 7), tono(f, 3.4), k);
          if (Math.abs(d) < 4) dith(c.b, X + d * 0.3, Y + d, tono(f, 1.6), k);
        }
        for (const [dx, dy] of [
          [-8, 12],
          [8, 12],
          [0, 3],
        ] as const)
          linea(c.b, X + dx, Y + 1, e.x + dx * 0.9, cabeza(e) + dy, tono(f, 1.4), k * 0.75);
        contorno(c.b, e, f, k * 0.5);
      });
      const [vx, vy] = punta(c);
      for (let z = 0; z < 1; z += 0.012)
        dith(
          c.b,
          vx + 6 + (c.s.e[0]! - vx - 14) * z,
          vy + 8 + (c.floor - 50 - vy - 8) * z - Math.sin(z * Math.PI) * 10,
          tono(f, 1 + (Math.floor(z * 30 - c.u * 20) % 3)),
          k * 0.8,
        );
    },
    luz: (c) =>
      luzEn((c.s.e[0]! + c.s.e[1]!) / 2, c.floor - 24, '#d08cf0', 80, ventana(c.u, 0.1, 2.2) * 0.7),
  },

  nada_por_aqui: {
    cls: 'mago',
    mano: 'varita',
    color: 'azul',
    para: { color: 'azul' },
    dura: 2,
    x: 0.35,
    aliados: [
      { cls: 'guerrero', x: 0.44, mano: 'espada' },
      { cls: 'clerigo', x: 0.285, mano: 'maza' },
    ],
    malos: [trol(0.72)],
    accion: (u) => {
      const o = entre(u, 0.2, 1.25);
      return {
        h: o ? { oculto: true } : { pose: u < 0.2 || u < 1.7 ? 'up' : 'ready' },
        a: [o ? { oculto: true } : {}, o ? { oculto: true } : {}],
        e: [u < 0.7 ? { foe: 'strike', u: 0.4 + u * 0.6 } : {}],
        tiembla: entre(u, 0.3, 0.8) ? 2 : 0,
      };
    },
    fx: (c) => [
      {
        k: 'onda',
        x: c.e[0]!.x - 22,
        floor: c.floor,
        dir: -1,
        len: 120,
        a: (c.u - 0.1) / 0.75,
        seed: 4,
      },
      polvo(c, c.s.h + 8, 0.5, 50, 0.7),
    ],
    encima: (c) => {
      // Un pañuelo enorme, de estrellas, pasa por delante: no hay nadie.
      const X0 = c.s.a[1]! - 14;
      const X1 = c.s.a[0]! + 16;
      const abre = c.u < 0.6 ? suave(tramo(c.u, 0, 0.18)) : 1;
      const cierra = suave(tramo(c.u, 1.2, 1.5));
      const fuera = c.u > 0.3 && c.u < 1.15;
      const alto = fuera
        ? 46 * (1 - suave(tramo(c.u, 0.3, 0.5)) * 0.92) + 42 * suave(tramo(c.u, 1, 1.15))
        : 46;
      const izq = X0 + (X1 - X0) * cierra;
      for (let x = izq; cierra < 1 && x <= X0 + (X1 - X0) * abre; x++) {
        const on = Math.sin(x * 0.28 + c.u * 9);
        const top = c.floor - Math.min(46, alto) + on * 1.6 + Math.abs(x - (X0 + X1) / 2) * 0.1;
        for (let y = top; y <= c.floor + 2; y++) {
          const borde = y - top < 2 || x - izq < 1.5;
          const est =
            h(Math.floor(x / 5), Math.floor((y - top) / 5) + 3) > 0.86 &&
            Math.floor(x) % 5 === 2 &&
            Math.floor(y - top) % 5 === 2;
          dot(
            c.b,
            x,
            y,
            borde
              ? col(P.gold)
              : est
                ? col(P.lemon)
                : col(on > 0.35 ? P.sky : on > -0.5 ? P.ocean : P.navy),
          );
        }
      }
      if (c.u > 1.25) {
        destellos(
          c.b,
          c.de('azul'),
          (X0 + X1) / 2,
          c.floor - 2,
          X1 - X0,
          40,
          14,
          c.u,
          ventana(c.u, 1.25, 1.95),
        );
        for (const s of [c.h, ...c.a]) contorno(c.b, s, c.de('azul'), ventana(c.u, 1.25, 1.7));
      }
    },
    luz: (c) => luzEn(c.s.h + 8, c.floor - 16, '#7cc8ff', 60, ventana(c.u, 1.15, 1.9) * 0.8),
  },

  gran_funcion: {
    cls: 'mago',
    mano: 'varita',
    color: 'azul',
    aviso: 'lento',
    dura: 3,
    x: 0.42,
    malos: [saq(0.64), bicho('trasgo', 0.74)],
    accion: (u) => ({
      h: { pose: u < 0.5 ? 'up' : u < 2.4 ? (Math.floor(u * 5) % 2 ? 'thrust' : 'up') : 'ready' },
      e: [0, 1].map((i) =>
        entre(u, 0.8 + i * 0.1, 2.5)
          ? { foe: 'hurt' as const, dx: Math.floor(u * 13 + i) % 2 ? 3 : 0 }
          : {},
      ),
      tiembla: entre(u, 2.25, 2.5) ? 4 : 0,
    }),
    suelo: (c) => charco(c.b, c.de('amarillo'), c.h.x, 20, ventana(c.u, 0.2, 2.7) * 0.5, 1),
    fx: (c) => [
      ...Array.from({ length: 9 }, (_, i) =>
        golpe(
          i % 2 ? 'azul' : 'morado',
          c.s.e[i % 2]! - 4 + (i % 3) * 3,
          c.floor - 10 - ((i * 5) % 14),
          c.u,
          0.85 + i * 0.15,
          false,
          i,
        ),
      ),
      golpe('azul', (c.s.e[0]! + c.s.e[1]!) / 2, c.floor - 16, c.u, 2.25, true, 9),
    ],
    encima: (c) => {
      const f = c.de('azul');
      const k = ventana(c.u, 0, 2.8, 0.2);
      // El telón se abre por los dos lados.
      const L = 82;
      const R = 250;
      const a = c.u < 2.5 ? suave(tramo(c.u, 0.05, 0.45)) : 1 - 0;
      for (const s of [0, 1]) {
        const w = 84 - 64 * a;
        for (let d = 0; d < w; d++) {
          const x = s ? R - d : L + d;
          const on = Math.sin(d * 0.75 + Math.sin(c.u * 3) * 0.6);
          const fin = c.floor - 1 + (d > w - 3 ? -1 : 0);
          for (let y = c.floor - 62; y < fin; y++)
            dith(
              c.b,
              x,
              y,
              col(y > fin - 3 ? P.gold : on > 0.4 ? P.red : on > -0.4 ? P.wine : P.plum),
              k * 1.3,
            );
        }
      }
      for (let x = L; x <= R; x++) {
        const g = 4 + 4 * Math.abs(Math.sin((x - L) * 0.075));
        for (let y = 0; y < g + 3; y++)
          dith(
            c.b,
            x,
            c.floor - 62 + y,
            col(y > g ? P.gold : Math.sin(x * 0.5) > 0 ? P.red : P.wine),
            k * 1.3,
          );
      }
      haz(c.b, c.de('amarillo'), c.h.x, 54, 0, 15, k * 0.5);
      // Seis copias, en abanico, que lanzan todas.
      const copias: [number, number][] = [
        [-30, 0],
        [-18, -11],
        [-34, -18],
        [16, -14],
        [-4, -22],
        [18, 1],
      ];
      copias.forEach(([dx, dy], i) => {
        const q = ventana(c.u, 0.45 + i * 0.05, 2.35, 0.12);
        if (q <= 0) return;
        copia(
          c.b,
          { ...c.h, x: c.s.h + dx, feet: c.floor + dy },
          q * 0.6,
          c.de(i % 2 ? 'azul' : 'morado'),
        );
        for (const n of [0, 1]) {
          const t = (c.u - 0.68 - i * 0.15 - n * 0.75) / 0.2;
          if (t <= 0 || t >= 1) continue;
          const x0 = c.s.h + dx + 8;
          const y0 = c.floor + dy - 16;
          const x1 = c.s.e[(i + n) % 2]! - 4;
          const y1 = c.floor - 10 - ((i * 5) % 14);
          for (let d = 0; d < 16; d++) {
            const z = t - d * 0.014;
            const r = 2.4 * (1 - d / 16);
            if (z > 0)
              for (let v = -r; v <= r; v++)
                for (let w = -r; w <= r; w++)
                  dith(
                    c.b,
                    x0 + (x1 - x0) * z + w,
                    y0 + (y1 - y0) * z - Math.sin(z * Math.PI) * 9 + v,
                    tono(c.de(i % 2 ? 'azul' : 'morado'), d / 5),
                    1.2 - d / 18,
                  );
          }
        }
      });
      const t = c.u - 2.25;
      if (t > 0 && t < 0.5) {
        const X = (c.s.e[0]! + c.s.e[1]!) / 2;
        fogonazo(c.b, f, X, c.floor - 18, 20, 46 * (1 - t * 2), 0.2);
        for (const [i, z] of (['azul', 'morado', 'amarillo'] as const).entries())
          aroDePie(c.b, c.de(z), X, c.floor - 18, 12 + t * 120 - i * 7, 1.3 - t * 2.6);
      }
      for (const [i, z] of (['azul', 'morado', 'amarillo'] as const).entries())
        chispas(c.b, c.de(z, c.u, i), (c.s.e[0]! + c.s.e[1]!) / 2, c.floor - 18, t, 18, 64);
    },
    luz: (c) =>
      luzEn(
        (c.s.e[0]! + c.s.e[1]!) / 2,
        c.floor - 18,
        '#7cc8ff',
        84,
        c.u < 0.8 ? 0.2 : c.u < 2.25 ? 0.5 + 0.3 * Math.sin(c.u * 30) : 1.3 - (c.u - 2.25) * 2,
      ),
  },
};
