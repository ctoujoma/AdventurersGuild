/** Muestras del clérigo: Sanador, Inquisidor y la rama nueva, Bodeguero. */
import {
  alas,
  aroDePie,
  aureola,
  destellos,
  estallidoDeFuego,
  estrella,
  fogonazo,
  h,
  haz,
  hoguera,
  out,
  tono,
} from '../piezas-fx';
import { clamp01, col, dith, dot } from '../vfx-util';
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
  entre,
  estado,
  golpe,
  linea,
  luzEn,
  motas,
  onda,
  pecho,
  polvo,
  pon,
  saq,
  suave,
  tocado,
  tramo,
  trol,
  vaYVuelve,
  ventana,
} from './comun';
import { CORCHO, JARRA, astillas, barril, barrilDePie, cerveza, corazon } from './cosas';
import type { Cuadro, Muestra } from './escena';

const ESPUMA = ['#ffffff', '#f4ecd8', '#d8c8a8'] as const;
const FUEGO_HUMO = ['#8a808c', '#5c5264', '#3a3244'] as const;
/** Una cruz pequeña que sube (lo curado). */
function cruz(c: Cuadro, x: number, y: number, k: number): void {
  for (let d = -2; d <= 2; d++) {
    dith(c.b, x + d, y, col(Math.abs(d) < 2 ? P.white : P.lemon), k);
    dith(c.b, x, y + d, col(Math.abs(d) < 2 ? P.white : P.lemon), k);
  }
}
/** Empapado de cerveza: gotas que le caen. */
function empapado(c: Cuadro, x: number, t: number, k: number): void {
  for (let i = 0; i < 7; i++) {
    const z = (t * 1.3 + h(31, i)) % 1;
    const X = x + (h(31, i + 9) - 0.5) * 16;
    dith(c.b, X, c.floor - 20 * (1 - z * z), col(i % 2 ? P.gold : P.lemon), k);
    dith(c.b, X, c.floor - 20 * (1 - z * z) - 1, col(P.gold), k * 0.8);
  }
}

export const CLERIGO: Record<string, Muestra> = {
  // ---------------- Sanador ----------------
  angel_de_la_guarda: {
    cls: 'clerigo',
    mano: 'baston',
    color: 'amarillo',
    aviso: 'medio',
    dura: 3,
    aliados: [{ cls: 'guerrero', x: 0.49, mano: 'espada' }],
    malos: [trol(0.69)],
    accion: (u, s) => {
      const d = s.e[0]! - s.a[0]! - 36;
      return {
        h: { pose: u < 0.6 ? 'up' : 'ready' },
        a: [
          u < 1.15
            ? {}
            : u < 1.75
              ? {
                  dy: Math.round(3 * (1 - tramo(u, 1.5, 1.75))),
                  pose: 'windup',
                  vuelta: -Math.round(70 * Math.sin(Math.PI * tramo(u, 1.15, 1.75))),
                }
              : { pose: u < 2.3 ? 'up' : 'ready' },
        ],
        e: [
          u < 0.75
            ? {}
            : u < 1.0
              ? { foe: 'windup', u: 1 }
              : u < 1.4
                ? { foe: 'strike', u: 0.7, dx: -Math.round(d * tramo(u, 1, 1.13)) }
                : { dx: -Math.round(d * (1 - tramo(u, 1.5, 1.9))) },
        ],
        tiembla: entre(u, 1.13, 1.35) ? 4 : 0,
      };
    },
    fx: (c) => [
      golpe('rojo', c.s.a[0]! + 6, c.floor - 14, c.u, 1.13, true),
      polvo(c, c.s.a[0]!, 1.15, 22),
    ],
    encima: (c) => {
      const f = c.de('amarillo');
      const a = c.a[0]!;
      const X = c.s.a[0]!;
      // El ángel: una luz con alas que le ronda la cabeza.
      const t = c.u;
      const llega = suave(tramo(t, 0.05, 0.45));
      const ax = t < 1.15 ? c.h.x + 6 + (X - 3 - c.h.x - 6) * llega : X;
      const ay =
        t < 1.15
          ? c.floor - 40 - Math.sin(t * 5) * 2
          : c.floor - 40 + 24 * suave(tramo(t, 1.15, 1.4));
      const k = ventana(t, 0.02, 1.75, 0.15);
      if (k > 0) {
        if (t < 1.35) {
          const ala = 0.5 + 0.5 * Math.sin(t * 18);
          for (const s of [-1, 1])
            for (let d = 2; d < 10; d++)
              dith(
                c.b,
                ax + s * d,
                ay - 1 - Math.sin((d / 10) * 2.4) * (2 + 4 * ala) + d * 0.2,
                tono(f, d / 5),
                k,
              );
          for (const s of [-1, 1])
            for (let d = 2; d < 7; d++)
              dith(
                c.b,
                ax + s * d,
                ay + 1 - Math.sin((d / 8) * 2.4) * (1 + 2 * ala),
                tono(f, 1 + d / 5),
                k,
              );
          for (let v = -2; v <= 3; v++)
            for (let w = -1; w <= 1; w++) dith(c.b, ax + w, ay + v, tono(f, Math.abs(w)), k);
          aureola(c.b, f, ax, ay - 5, 3.4, k);
        }
        if (t < 0.5)
          for (let i = 1; i < 12; i++)
            dith(c.b, ax - i * 2.6, ay + Math.sin(i + t * 20) * 2, tono(f, i / 4), 1.1 - i / 12);
      }
      // Cae… y no cae: las alas se abren enormes detrás.
      const q = t - 1.3;
      if (q > 0) {
        const z = ventana(t, 1.3, 2.5, 0.25);
        alas(c.b, f, X, c.floor - 18, out(q * 2.5), z);
        for (let i = -1; i <= 1; i += 2)
          alas(c.b, c.de('amarillo', c.u, 5), X, c.floor - 13, out(q * 2) * 0.6, z * 0.5);
        if (q < 0.9) haz(c.b, f, X, 62, 0, 13, z * 0.9);
        contorno(c.b, a, f, z);
        if (q < 0.3) estrella(c.b, f, X, c.floor - 16, 34 * (1 - q * 3), 3);
        for (let i = 0; i < 4; i++)
          cruz(c, X + (i % 2 ? 9 : -9) + i, c.floor - 10 - ((q * 26 + i * 9) % 34), z);
      }
    },
    luz: (c) =>
      luzEn(c.s.a[0]!, c.floor - 22, '#fee761', 90, c.u < 1.3 ? 0.4 : 1.3 - (c.u - 1.3) * 0.8),
  },

  mesa_compartida: {
    cls: 'clerigo',
    mano: 'baston',
    color: 'amarillo',
    aviso: 'medio',
    dura: 2.8,
    x: 0.43,
    aliados: [
      { cls: 'guerrero', x: 0.55, mano: 'espada' },
      { cls: 'mago', x: 0.3, mano: 'baston' },
    ],
    malos: [saq(0.71)],
    accion: (u, s) => {
      const d = s.e[0]! - s.a[0]! - CONTACTO + 4;
      return {
        h: { pose: u < 0.6 || entre(u, 1.5, 2.1) ? 'up' : 'ready' },
        a: [entre(u, 1, 1.2) ? { dx: -2 } : {}, entre(u, 1.05, 1.2) ? { dx: -1 } : {}],
        e: [
          u < 0.75
            ? {}
            : u < 1.3
              ? {
                  foe: u < 0.9 ? 'windup' : 'strike',
                  u: 0.7,
                  dx: -Math.round(d * tramo(u, 0.9, 1)),
                }
              : { dx: -Math.round(d * (1 - tramo(u, 1.3, 1.6))) },
        ],
      };
    },
    fx: (c) => [golpe('rojo', c.s.a[0]! + 7, c.floor - 14, c.u, 1)],
    suelo: (c) =>
      c.a.forEach((a) => aro(c.b, c.de('amarillo'), a.x, 12, ventana(c.u, 0.2, 2.7), 1.4)),
    encima: (c) => {
      const f = c.de('amarillo');
      const k = ventana(c.u, 0.1, 2.75, 0.2);
      const [a, m] = [c.a[0]!, c.a[1]!];
      // Un mantel de luz tendido de uno a otro, con su puntilla.
      const p = suave(tramo(c.u, 0.1, 0.45));
      const x0 = m.x + 6;
      const x1 = m.x + 6 + (a.x - 12 - m.x) * p;
      for (let x = x0; x <= x1; x++) {
        const z = (x - x0) / (a.x - 12 - m.x || 1);
        const y = c.floor - 30 + Math.sin(z * Math.PI) * 5 + Math.sin(c.u * 6 + x * 0.16) * 1.4;
        for (let v = 0; v < 6; v++)
          dith(
            c.b,
            x,
            y + v,
            tono(f, v < 1 ? 0 : v > 4 ? 1.4 : 2 + (Math.floor(x / 3) % 2)),
            k * (v < 1 || v > 4 ? 1.1 : 0.55),
          );
        if (x % 4 === 0) dith(c.b, x, y + 6, tono(f, 1), k);
      }
      // El golpe a uno se reparte: mitad para cada uno…
      const viaja = (t0: number, de: number, a1: number, color: 'rojo' | 'verde') => {
        const t = (c.u - t0) / 0.32;
        if (t < 0 || t > 1) return;
        const X = de + (a1 - de) * t;
        fogonazo(c.b, c.de(color), X, c.floor - 27 + Math.sin(t * Math.PI) * 5, 7, 7, c.u * 10);
      };
      viaja(1.02, a.x - 6, m.x + 6, 'rojo');
      // …y la cura a uno cura a los dos.
      const t = c.u - 1.6;
      if (t > 0) {
        haz(c.b, f, a.x, 46, 0, 9, ventana(c.u, 1.6, 2.3) * 0.9);
        viaja(1.72, a.x - 6, m.x + 6, 'verde');
        for (const [x, d] of [
          [a.x, 0],
          [m.x, 0.3],
        ] as const)
          for (let i = 0; i < 3; i++) {
            const z = (t - d) * 0.9 - i * 0.16;
            if (z > 0 && z < 1)
              corazon(c.b, x - 6 + i * 6, c.floor - 16 - z * 24, 1.4 - z * 1.3, P.lime, P.white);
          }
      }
    },
    luz: (c) => luzEn(c.h.x, c.floor - 26, '#fee761', 90, ventana(c.u, 0.1, 2.7) * 0.55),
  },

  agua_bendita: {
    cls: 'clerigo',
    mano: 'baston',
    color: 'verde',
    para: { color: 'verde' },
    dura: 2,
    aliados: [{ cls: 'guerrero', x: 0.46, mano: 'espada' }],
    malos: [bicho('sanguijuela', 0.69)],
    accion: (u) => ({
      h: { pose: u < 0.9 ? 'up' : 'ready' },
      a: [entre(u, 0.6, 1.3) ? { pose: 'up' } : {}],
      e: [u < 0.3 ? { foe: 'strike', u: 0.5 } : {}],
    }),
    encima: (c) => {
      const v = c.de('verde');
      const f = c.de('amarillo');
      const X = c.s.a[0]! + 15;
      const Y = c.floor - 17;
      // El chorro de veneno llega…
      const t = c.u / 0.25;
      if (c.u < 0.6)
        for (let i = 0; i < 40; i++) {
          const z = t - i * 0.03;
          if (z < 0 || z > 1) continue;
          const x = c.s.e[0]! - 10 + (X - c.s.e[0]! + 10) * z;
          const y = Y - Math.sin(z * Math.PI) * 15 + (h(3, i) - 0.5) * 5;
          for (let q = 0; q < 2; q++)
            for (let w = 0; w < 2; w++) dith(c.b, x + w, y + q, tono(v, 1 + (i % 3)), 1.1);
        }
      // …cruza un velo de agua y sale dorado.
      const k = ventana(c.u, 0.05, 1.1, 0.12);
      for (let y = c.floor - 42; y <= c.floor; y++) {
        const on = Math.sin(y * 0.35 + c.u * 16) * 1.3;
        for (let w = -2; w <= 2; w++)
          dith(
            c.b,
            X + w + on,
            y,
            tono(c.de('azul'), Math.abs(w) < 1 ? 0 : 1 + Math.abs(w) * 0.6),
            k * (Math.abs(w) < 2 ? 0.8 : 0.45),
          );
      }
      if (entre(c.u, 0.25, 1.5))
        for (let i = 0; i < 34; i++) {
          const z = (c.u - 0.25 - i * 0.014) * 2;
          if (z < 0 || z > 1) continue;
          const q = i % 2 ? c.s.a[0]! : c.h.x;
          const x = X + (q - X) * z;
          const y = Y + (h(7, i) - 0.5) * 12 - Math.sin(z * Math.PI) * 16 + z * 8;
          dot(c.b, x, y, tono(f, 0.5 + (i % 3)));
          dot(c.b, x, y - 1, tono(f, 1));
          dot(c.b, x + 1, y, tono(f, 2));
        }
      if (c.u > 0.25 && c.u < 0.6)
        aroDePie(c.b, f, X, Y, 4 + (c.u - 0.25) * 70, 1.2 - (c.u - 0.25) * 3);
      for (const a of [c.a[0]!, c.h]) {
        const z = ventana(c.u, 0.65, 1.9, 0.2);
        contorno(c.b, a, f, z * 0.8);
        motas(c.b, { ...f, seed: a.x }, a.x, c.u, z, 9);
        for (let i = 0; i < 2; i++)
          cruz(c, a.x - 6 + i * 11, c.floor - 14 - ((c.u * 22 + i * 12) % 26), z);
      }
    },
    luz: (c) =>
      luzEn(
        c.s.a[0]! + 6,
        c.floor - 16,
        '#fee761',
        66,
        c.u < 0.2 ? 0.2 : 1 - Math.abs(c.u - 0.7) * 0.7,
      ),
  },

  // ---------------- Inquisidor ----------------
  suelo_sagrado: {
    cls: 'clerigo',
    mano: 'maza',
    color: 'azul',
    aviso: 'medio',
    dura: 2.8,
    malos: [bicho('ahogado', 0.61), bicho('esqueleto', 0.73)],
    accion: (u) => ({
      h: { pose: u < 0.1 ? 'up' : u < 0.7 ? 'strike' : 'ready', dy: entre(u, 0.1, 0.5) ? 2 : 0 },
      e: [0, 1].map((i) =>
        u > 0.5 && u < 2.5
          ? {
              foe: (u * 1.8 + i * 0.5) % 1 < 0.4 ? ('hurt' as const) : ('idle' as const),
              dy: (u * 1.8 + i * 0.5) % 1 < 0.15 ? -2 : 0,
            }
          : {},
      ),
      tiembla: entre(u, 0.1, 0.3) ? 2 : 0,
    }),
    suelo: (c) => {
      const f = c.de('amarillo');
      const X = (c.s.e[0]! + c.s.e[1]!) / 2;
      const k = ventana(c.u, 0.3, 2.7, 0.25);
      // La raya de luz corre hasta allí y se abre en rosetón.
      const L = clamp01((c.u - 0.1) / 0.25);
      for (let x = c.h.x + 12; x < c.h.x + 12 + (X - c.h.x - 12) * L && c.u < 0.8; x++)
        for (let v = 0; v < 2; v++) dith(c.b, x, c.floor + 1 + v, tono(f, v), 1.4 - c.u);
      const r = 46 * out((c.u - 0.32) * 4);
      if (r > 0) {
        charco(c.b, f, X, r, k * 0.6, 1.6);
        for (const q of [1, 0.72, 0.4]) aro(c.b, f, X, r * q, k, q < 1 ? 1.6 : 0.6);
        for (let i = 0; i < 12; i++) {
          const an = (i / 12) * Math.PI * 2 + c.u * 0.5;
          for (let d = r * 0.4; d < r * 0.97; d++)
            dith(
              c.b,
              X + Math.cos(an) * d,
              c.floor + 1 + Math.sin(an) * d * 0.2,
              tono(f, 1.2),
              k * 0.8,
            );
        }
      }
    },
    fx: (c) => [golpe('azul', c.h.x + 14, c.floor - 2, c.u, 0.1)],
    encima: (c) => {
      const f = c.de('amarillo');
      const X = (c.s.e[0]! + c.s.e[1]!) / 2;
      const k = ventana(c.u, 0.4, 2.65, 0.25);
      // Llamas blancas de cirio que brotan por turnos.
      for (let i = 0; i < 13; i++) {
        const z = (c.u * 1.1 + h(17, i)) % 1;
        const an = h(17, i + 20) * Math.PI * 2;
        const r = 42 * Math.sqrt(h(17, i + 40));
        const x = X + Math.cos(an) * r;
        const y = c.floor + 1 + Math.sin(an) * r * 0.2;
        const H = 15 * Math.sin(Math.PI * z) * k;
        for (let v = 0; v < H; v++) {
          const n = 1.6 * (1 - v / H) + 0.3;
          for (let e = -n; e <= n; e++)
            dith(
              c.b,
              x + e + Math.sin(c.u * 16 + i + v * 0.5) * (v / H) * 1.4,
              y - v,
              tono(f, Math.abs(e) + v / H),
              1.1,
            );
        }
      }
      // A los muertos que quieren invocar, se les apaga.
      const w = c.u - 1.1;
      if (w > 0 && w < 1) {
        const e = c.e[1]!;
        const q = clamp01(w / 0.35);
        for (let i = 0; i < 26; i++) {
          const an = i * 2.4 + w * 6;
          const r = (w < 0.45 ? 7 * q : 7 + (w - 0.45) * 46) * (0.5 + 0.5 * h(2, i));
          dith(
            c.b,
            e.x - 12 + Math.cos(an) * r,
            c.floor - 22 + Math.sin(an) * r,
            tono(c.de('morado'), 1 + (i % 3)),
            w < 0.45 ? 1 : 1.5 - w * 1.6,
          );
        }
        if (w > 0.4 && w < 0.95)
          for (const s of [-1, 1])
            linea(
              c.b,
              e.x - 12 - 5,
              c.floor - 22 - 5 * s,
              e.x - 12 + 5,
              c.floor - 22 + 5 * s,
              tono(f, 0),
              1.4 - w,
            );
      }
    },
    luz: (c) =>
      luzEn((c.s.e[0]! + c.s.e[1]!) / 2, c.floor - 4, '#fee761', 96, ventana(c.u, 0.3, 2.7, 0.2)),
  },

  hora_del_juicio: {
    cls: 'clerigo',
    mano: 'maza',
    color: 'rojo',
    aviso: 'lento',
    dura: 2.5,
    malos: [trol(0.67)],
    carga: () => ({ pose: 'up' }),
    accion: (u) => ({
      h: { pose: u < 0.95 ? 'up' : u < 1.6 ? 'strike' : 'ready' },
      e: [
        u < 0.3
          ? {}
          : u < 1.0
            ? { foe: 'hurt', dx: Math.floor(u * 16) % 2 }
            : tocado(u, 1.0, 16, 1.1),
      ],
      tiembla: entre(u, 1.0, 1.5) ? 7 : 0,
    }),
    suelo: (c) => {
      if (c.u < 1) aro(c.b, c.de('amarillo'), c.s.e[0]!, 30, ventana(c.u, 0.1, 1.05), 1);
      else charco(c.b, c.de('amarillo'), c.s.e[0]!, 44, ventana(c.u, 1, 2.4, 0.3) * 0.9, 1);
    },
    fx: (c) => [
      golpe('rojo', c.s.e[0]!, c.floor - 14, c.u, 1.0, true),
      polvo(c, c.s.e[0]!, 1.02, 60, 0.9),
    ],
    encima: (c) => {
      const f = c.de('amarillo');
      const X = c.s.e[0]!;
      // Todo lo que lleva encima (veneno, fuego, sangre, hielo) sale y se junta en la hoja.
      const colores = ['verde', 'naranja', 'rojo', 'azul'] as const;
      const sube = tramo(c.u, 0.45, 0.85);
      if (c.u < 0.88)
        colores.forEach((z, i) => {
          const an = (i / 4) * Math.PI * 2 + c.u * 4;
          const r = 27 * (1 - sube);
          const x = X + Math.cos(an) * r;
          const y = c.floor - 18 + Math.sin(an) * r * 0.45 - sube * 32;
          const k = clamp01((c.u - 0.05 - i * 0.05) * 8);
          for (let v = -3; v <= 3; v++)
            for (let w = -3; w <= 3; w++)
              if (Math.hypot(v, w) < 3.5)
                dith(c.b, x + w, y + v, tono(c.de(z), Math.hypot(v, w)), k);
          for (let d = 1; d < 9; d++)
            dith(
              c.b,
              X + Math.cos(an - d * 0.09) * r,
              c.floor - 18 + Math.sin(an - d * 0.09) * r * 0.45 - sube * 32,
              tono(c.de(z), 1 + d / 3),
              k * (1 - d / 10),
            );
        });
      // La espada: baja de punta y se clava.
      const k = ventana(c.u, 0.3, 2.3, 0.2);
      const cae = c.u < 0.92 ? 0 : ((c.u - 0.92) / 0.08) ** 2;
      const py = c.u < 1 ? c.floor - 46 + cae * 46 : c.floor;
      const grande = 0.75 + 0.25 * sube;
      if (k > 0 && c.u > 0.3) {
        const L = 46 * grande;
        for (let v = 0; v < L; v++) {
          const n = Math.min(5 * grande, v * 0.9);
          for (let e = -n; e <= n; e++) {
            const d = Math.abs(e) / (n || 1);
            dith(
              c.b,
              X + e,
              py - v,
              tono(f, d > 0.75 ? 2 : e < -0.6 ? 0.4 : e < 0.7 ? 0 : 1.3),
              k * 1.1,
            );
          }
        }
        for (let e = -12; e <= 12; e++)
          for (let v = 0; v < 4; v++)
            dith(
              c.b,
              X + e,
              py - L - v + (Math.abs(e) > 9 ? 1 : 0),
              tono(f, v === 0 ? 3 : v < 3 ? 2 : 1),
              k,
            );
        for (let v = 4; v < 13; v++)
          for (let e = -1; e <= 1; e++) dith(c.b, X + e, py - L - v, tono(f, e < 0 ? 1 : 3), k);
      }
      if (c.u < 1) haz(c.b, f, X, 66, 0, 9 + 5 * sube, 0.5 * ventana(c.u, 0.2, 1.1));
      const t = c.u - 1;
      if (t > 0) {
        if (t < 0.35) fogonazo(c.b, f, X, c.floor - 6, 20, 52 * (1 - t * 2.6), 0.15);
        if (t < 0.5)
          for (let i = 0; i < 3; i++)
            aroDePie(c.b, f, X, c.floor - 8, 12 + t * 150 - i * 8, 1.3 - t * 2.5);
        for (let i = 0; i < 2; i++) onda(c.b, f, X, 78, (t - i * 0.1) / 0.55);
        colores.forEach((z, i) => chispas(c.b, c.de(z, c.u, i + 2), X, c.floor - 8, t, 12, 70));
      }
    },
    luz: (c) =>
      luzEn(
        c.s.e[0]!,
        c.floor - (c.u < 1 ? 40 : 10),
        '#fee761',
        120,
        c.u < 0.3 ? 0.1 : c.u < 1 ? 0.6 : 1.5 - (c.u - 1),
      ),
  },

  penitencia: {
    cls: 'clerigo',
    mano: 'maza',
    color: 'rojo',
    para: { color: 'rojo' },
    dura: 1.7,
    malos: [saq(0.66)],
    accion: (u, s) => ({
      h:
        u < 0.2
          ? { pose: 'up' }
          : u < 0.55
            ? { pose: 'windup', dy: 2, dx: -3 }
            : { pose: u < 1.1 ? 'up' : 'ready' },
      e: [
        u < 0.5
          ? {
              foe: 'strike',
              u: u < PEGA ? 0.3 : 0.9,
              dx: -Math.round((s.e[0]! - s.h - CONTACTO + 6) * tramo(u, 0, PEGA) ** 1.5),
            }
          : {
              foe: u < 1.2 ? 'hurt' : 'idle',
              dx:
                -Math.round((s.e[0]! - s.h - CONTACTO + 6) * (1 - suave(tramo(u, 0.5, 0.75)))) +
                Math.round(10 * Math.sin(Math.PI * tramo(u, 0.6, 1.2))),
            },
      ],
      tiembla: entre(u, PEGA, 0.38) ? 2 : entre(u, 0.5, 0.7) ? 3 : 0,
    }),
    fx: (c) => [
      golpe('rojo', c.h.x + 9, c.floor - 14, c.u, PEGA),
      golpe('amarillo', c.e[0]!.x - 4, pecho(c.e[0]!), c.u, 0.55, true),
    ],
    encima: (c) => {
      const f = c.de('amarillo');
      const X = c.s.h;
      // Un aro de púas de luz a su alrededor: entra el golpe y salen las púas.
      const k = ventana(c.u, 0.02, 1.3, 0.12);
      aureola(c.b, f, c.h.x + 1, cabeza(c.h) - 3, 7, k);
      const t = c.u - 0.45;
      const r = t < 0 ? 14 - 5 * tramo(c.u, PEGA, 0.45) : 9 + 60 * out(t * 2.6);
      for (let i = 0; i < 16; i++) {
        const an = (i / 16) * Math.PI * 2 + (t < 0 ? c.u * 2 : 1);
        if (t > 0.5) break;
        const L = t < 0 ? 5 : 11;
        for (let d = 0; d < L; d++) {
          const y = c.floor - 14 + Math.sin(an) * (r + d) * 0.95;
          if (y > c.floor + 1) continue;
          dith(c.b, X + Math.cos(an) * (r + d), y, tono(f, d / 3), t < 0 ? k : 1.3 - t * 2);
          if (d < L * 0.5)
            dith(c.b, X + Math.cos(an) * (r + d) + 1, y, tono(f, 2), t < 0 ? k : 1.2 - t * 2);
        }
      }
      if (t > 0 && t < 0.3) {
        fogonazo(c.b, f, X + 2, c.floor - 14, 12, 22 * (1 - t * 3), 0.3);
        aroDePie(c.b, f, X + 10, c.floor - 14, 10 + t * 120, 1.2 - t * 3.6);
      }
      contorno(c.b, c.h, t < 0 ? c.de('rojo') : f, k * 0.9);
    },
    luz: (c) =>
      luzEn(
        c.h.x + 6,
        c.floor - 14,
        c.u < 0.45 ? '#ff8a6a' : '#fee761',
        78,
        c.u < PEGA ? 0.2 : 1.1 - Math.abs(c.u - 0.5) * 1.3,
      ),
  },

  // ---------------- Bodeguero ----------------
  ronda_de_la_casa: {
    cls: 'clerigo',
    mano: 'maza',
    color: 'amarillo',
    aviso: 'medio',
    dura: 2.6,
    aliados: [
      { cls: 'mago', x: 0.285, mano: 'baston' },
      { cls: 'guerrero', x: 0.48, mano: 'espada' },
      { cls: 'picaro', x: 0.58, mano: 'daga' },
    ],
    malos: [saq(0.74)],
    accion: (u) => ({
      h: {
        pose: u < 0.5 && Math.floor(u * 9) % 2 ? 'thrust' : u < 0.55 ? 'up' : 'ready',
        sinArma: u < 0.9,
      },
      a: [0, 1, 2].map((i) =>
        entre(u, 0.5 + i * 0.12, 1.5) ? { pose: 'up' as const, sinArma: true } : {},
      ),
    }),
    encima: (c) => {
      const f = c.de('amarillo');
      c.a.forEach((a, i) => {
        const t0 = 0.05 + i * 0.13;
        const t = (c.u - t0) / 0.42;
        const X = a.x + 4;
        const Y = cabeza(a) - 1;
        if (t > 0 && t < 1) {
          const x = c.h.x + 6 + (X - c.h.x - 6) * t;
          const y = c.floor - 22 + (Y - c.floor + 22) * t - Math.sin(t * Math.PI) * 24;
          for (let d = 1; d < 7; d++) {
            const z = t - d * 0.045;
            if (z > 0)
              dith(
                c.b,
                c.h.x + 6 + (X - c.h.x - 6) * z,
                c.floor - 22 + (Y - c.floor + 22) * z - Math.sin(z * Math.PI) * 24 + 2,
                col(d % 2 ? P.white : P.gold),
                1,
              );
          }
          pon(c.b, JARRA, x, y, t * 360 * (X < c.h.x ? -1 : 1));
        } else if (t >= 1 && c.u < 1.5) pon(c.b, JARRA, X, Y, -40 * clamp01((t - 1) * 4));
        const k = ventana(c.u, 0.95 + i * 0.12, 2.5, 0.2);
        contorno(c.b, a, f, k * 0.7);
        motas(c.b, { ...f, seed: i + 4 }, a.x, c.u, k, 8);
        for (let q = 0; q < 3; q++) {
          const z = (c.u * 0.8 + q / 3 + i * 0.2) % 1;
          corazon(c.b, a.x - 7 + q * 7, c.floor - 14 - z * 26, k * (1.4 - z * 1.3));
        }
      });
    },
    luz: (c) => luzEn(c.s.a[1]!, c.floor - 16, '#fee761', 90, ventana(c.u, 0.9, 2.5, 0.3) * 0.7),
  },

  barril_delante: {
    cls: 'clerigo',
    mano: 'maza',
    color: 'rojo',
    para: { color: 'rojo' },
    dura: 1.9,
    malos: [trol(0.69)],
    accion: (u, s) => {
      const d = s.e[0]! - s.h - 50;
      return {
        h: {
          pose: u < 0.2 ? 'thrust' : u < 0.5 ? 'windup' : 'ready',
          sinArma: u < 0.2,
          dx: entre(u, 0.2, 1.3) ? -6 : 0,
        },
        e: [
          u < PEGA + 0.03
            ? { foe: 'strike', u: 0.4, dx: -Math.round(d * tramo(u, 0, PEGA) ** 1.6) }
            : u < 0.6
              ? { foe: 'strike', u: 0.9, dx: -d }
              : {
                  foe: u < 1.5 ? 'hurt' : 'idle',
                  dx: -Math.round(d * (1 - suave(tramo(u, 0.6, 1)))),
                },
        ],
        tiembla: entre(u, PEGA, 0.5) ? 4 : 0,
      };
    },
    fx: (c) => [golpe('rojo', c.s.h + 20, c.floor - 10, c.u, PEGA, true)],
    suelo: (c) => {
      const k = ventana(c.u, 0.35, 1.85, 0.25);
      charco(c.b, c.de('amarillo'), c.s.h + 24, 30 * out((c.u - 0.3) * 2), k * 0.75, 2.2);
    },
    encima: (c) => {
      const X = c.s.h + 19;
      if (c.u < PEGA)
        barrilDePie(c.b, X, c.floor + 1 - Math.round(26 * (1 - out(c.u / 0.14))), 8, 19);
      const t = c.u - PEGA;
      astillas(c.b, X, c.floor - 10, t, c.floor + 1, 18);
      cerveza(c.b, X, c.floor - 12, t, c.floor, 44, 58);
      cerveza(c.b, X + 8, c.floor - 10, t - 0.05, c.floor, 30, 70);
      bocanadas(c.b, X + 4, c.floor - 10, t / 0.5, 18, ESPUMA, 11, 3, 5);
      if (t > 0.1) empapado(c, c.e[0]!.x, c.u, ventana(c.u, 0.4, 1.85));
    },
    luz: (c) => luzEn(c.s.h + 20, c.floor - 10, '#fee761', 46, c.u < PEGA ? 0 : 0.8 - (c.u - PEGA)),
  },

  barril_rodante: {
    cls: 'clerigo',
    mano: 'maza',
    color: 'azul',
    aviso: 'medio',
    dura: 2.2,
    malos: [saq(0.58), bicho('trasgo', 0.67), bicho('esqueleto', 0.75)],
    accion: (u) => ({
      h: {
        pose: u < 0.12 ? 'windup' : u < 0.35 ? 'thrust' : 'ready',
        sinArma: u < 0.4,
        dx: vaYVuelve(u, 0, 0.12, 0.35, 0.6, 6),
      },
      e: [0.52, 0.72, 0.92].map((t, i) =>
        entre(u, t, t + 0.75)
          ? {
              foe: 'hurt' as const,
              dx: Math.round(9 * Math.sin(Math.PI * tramo(u, t, t + 0.75))),
              dy: -Math.round((i === 2 ? 20 : 15) * Math.sin(Math.PI * tramo(u, t, t + 0.4))),
            }
          : {},
      ),
      tiembla: u < 0.95 && u > 0.12 ? 1 : entre(u, 0.95, 1.3) ? 4 : 0,
    }),
    fx: (c) =>
      [0.52, 0.72, 0.92].map((t, i) => golpe('azul', c.s.e[i]!, c.floor - 9, c.u, t, i === 2, i)),
    suelo: (c) =>
      charco(
        c.b,
        c.de('amarillo'),
        c.s.e[1]! + 6,
        50 * out((c.u - 0.92) * 2.5),
        ventana(c.u, 0.93, 2.15, 0.25) * 0.8,
        2.2,
      ),
    encima: (c) => {
      const x0 = c.s.h + 18;
      const X1 = c.s.e[2]!;
      const t = tramo(c.u, 0.1, 0.94);
      if (c.u < 0.94) {
        const x = x0 + (X1 - x0) * t ** 1.3;
        const bote = [0.52, 0.72].reduce(
          (m, q) =>
            Math.max(
              m,
              entre(c.u, q - 0.02, q + 0.17)
                ? 15 * Math.sin(Math.PI * tramo(c.u, q - 0.02, q + 0.17))
                : 0,
            ),
          0,
        );
        const g = ((x - x0) / 9) * 57;
        // El polvo y la espuma que deja.
        for (let i = 0; i < 26; i++) {
          const X = x - 9 - i * 2.2;
          if (X < x0 - 6) break;
          dith(
            c.b,
            X,
            c.floor + 1 - h(3, Math.floor(X)) * (7 - i * 0.2),
            col(i % 3 ? P.sand : P.white),
            1 - i / 28,
          );
        }
        barril(c.b, x, c.floor - 8 - bote, 9, g);
      }
      const q = c.u - 0.94;
      astillas(c.b, X1, c.floor - 8, q, c.floor + 1, 20);
      for (let i = 0; i < 3; i++)
        cerveza(c.b, X1 - i * 6, c.floor - 8, q - i * 0.04, c.floor, 34, 54 + i * 12);
      bocanadas(c.b, X1 - 4, c.floor - 10, q / 0.6, 26, ESPUMA, 16, 3, 6);
      c.e.forEach((e, i) => empapado(c, e.x, c.u + i * 0.3, ventana(c.u, 1.1, 2.15)));
    },
    luz: (c) =>
      luzEn(c.s.e[2]!, c.floor - 10, '#fee761', 60, c.u < 0.94 ? 0 : 1 - (c.u - 0.94) * 1.2),
  },

  aliento_de_orujo: {
    cls: 'clerigo',
    mano: 'maza',
    color: 'verde',
    aviso: 'rapido',
    dura: 2,
    malos: [saq(0.6), bicho('trasgo', 0.71)],
    carga: () => ({ pose: 'up', sinArma: true }),
    accion: (u) => ({
      h: {
        pose: u < 0.14 ? 'up' : u < 0.95 ? 'thrust' : 'ready',
        sinArma: u < 0.95,
        dx: entre(u, 0.14, 0.9) ? 3 : 0,
      },
      e: [0.28, 0.42].map((t) =>
        entre(u, t, 1.7)
          ? {
              foe: 'hurt' as const,
              dx: Math.round(5 * tramo(u, t, t + 0.3)) + (Math.floor(u * 15) % 2),
            }
          : {},
      ),
      tiembla: entre(u, 0.5, 0.85) ? 2 : 0,
    }),
    fx: (c) => [
      {
        k: 'breath',
        kind: 'fuego',
        x: c.h.x + 9,
        y: c.h.feet - 19,
        tx: c.s.e[1]! + 8,
        ty: c.floor - 10,
        floor: c.floor,
        a: (c.u - 0.14) / 0.85,
        seed: 3,
      },
      ...c.e.flatMap((e, i) =>
        c.u > 0.45 + i * 0.15
          ? [
              {
                k: 'ascuas' as const,
                x: e.x,
                y: pecho(e),
                w: 14,
                t: c.u,
                f: ventana(c.u, 0.45, 1.9),
                seed: i + 1,
              },
            ]
          : [],
      ),
    ],
    encima: (c) => {
      const f = c.de('naranja');
      if (c.u < 0.14) pon(c.b, JARRA, c.h.x + 5, cabeza(c.h) + 3, -45);
      // El que iba empapado, revienta.
      const t = c.u - 0.5;
      if (t > 0) {
        estallidoDeFuego(c.b, f, c.s.e[0]! + 2, c.floor - 12, 21, t);
        estallidoDeFuego(c.b, c.de('naranja', c.u, 8), c.s.e[1]!, c.floor - 10, 15, t - 0.14);
        hoguera(c.b, f, c.s.e[0]! + 4, 12, 13 * ventana(c.u, 0.7, 1.9, 0.3));
        hoguera(c.b, c.de('naranja', c.u, 9), c.s.e[1]!, 10, 10 * ventana(c.u, 0.85, 1.9, 0.3));
      } else if (c.u < 0.5) empapado(c, c.e[0]!.x, c.u, 1);
      bocanadas(c.b, c.h.x + 11, c.h.feet - 22, (c.u - 0.95) / 0.8, 7, FUEGO_HUMO, 6, 2, 18);
    },
    luz: (c) =>
      luzEn(
        c.h.x + 20 + Math.min(1, c.u * 1.6) * 60,
        c.floor - 14,
        '#ffc24a',
        100,
        c.u < 0.14 ? 0 : 1.2 - Math.max(0, c.u - 0.6) * 0.8,
      ),
  },

  taponazo: {
    cls: 'clerigo',
    mano: 'maza',
    color: 'morado',
    para: { color: 'morado' },
    dura: 1.5,
    malos: [bicho('esqueleto', 0.69)],
    accion: (u) => ({
      h: {
        pose: u < 0.7 ? 'thrust' : 'ready',
        sinArma: u < 0.9,
        dx: entre(u, 0.12, 0.25) ? -3 : 0,
      },
      e: [u < 0.24 ? { foe: 'windup', u: 1 } : tocado(u, 0.24, 13, 0.95)],
      tiembla: entre(u, 0.12, 0.2) ? 1 : entre(u, 0.24, 0.36) ? 2 : 0,
    }),
    fx: (c) => [
      golpe('morado', c.s.e[0]! - 4, cabeza(c.e[0]!) + 6, c.u, 0.24),
      ...estado(c, 'aturdido', c.e[0]!, 0.35),
    ],
    encima: (c) => {
      const bx = c.h.x + 13;
      const by = c.floor - 19;
      // La botella, agitada.
      if (c.u < 0.95) {
        for (let d = -7; d <= 6; d++) {
          const n = d > 1 ? 1 : d > -1 ? 2 : 2.6;
          for (let e = -n; e <= n; e++)
            dot(
              c.b,
              bx + d,
              by - d * 0.25 + e,
              col(Math.abs(e) > n - 0.8 ? P.deep : d > 1 ? P.leaf : e < 0 ? P.lime : P.leaf),
            );
        }
      }
      const x0 = bx + 8;
      const y0 = by - 2;
      const X = c.s.e[0]! - 4;
      const Y = cabeza(c.e[0]!) + 6;
      const t = (c.u - 0.12) / 0.12;
      if (t > 0 && t < 1) {
        const x = x0 + (X - x0) * t;
        for (let d = 0; d < 30; d++)
          if (x - d > x0)
            dith(c.b, x - d, y0 + (Y - y0) * t, col(d % 3 ? P.sand : P.white), 1.1 - d / 30);
        pon(c.b, CORCHO, x, y0 + (Y - y0) * t, t * 400);
      }
      if (c.u > 0.24) {
        const q = c.u - 0.24;
        const y = Y - 40 * q + 90 * q * q;
        if (y < c.floor) pon(c.b, CORCHO, X - 46 * q, y, q * 900);
      }
      // Y el chorro de espuma.
      if (entre(c.u, 0.12, 0.8))
        for (let i = 0; i < 46; i++) {
          const z = ((c.u - 0.12) * 3 + h(5, i)) % 1;
          const r = 34 * z;
          const an = -0.35 + (h(5, i + 50) - 0.5) * 0.7;
          dith(
            c.b,
            x0 + Math.cos(an) * r,
            y0 + Math.sin(an) * r + z * z * 20,
            col(i % 4 ? P.white : P.lemon),
            (1.3 - z) * ventana(c.u, 0.1, 0.82, 0.1),
          );
        }
      // El conjuro se le deshace.
      const q = c.u - 0.24;
      for (let i = 0; i < 24; i++) {
        const an = i * 2.4 + c.u * 5;
        const r = q < 0 ? 6 * Math.sqrt(i / 24) : 6 + q * 44;
        dith(
          c.b,
          c.s.e[0]! - 11 + Math.cos(an) * r,
          c.floor - 18 + Math.sin(an) * r + Math.max(0, q) ** 2 * 30,
          tono(c.de('morado'), i % 4),
          q < 0 ? 1 : 1.2 - q * 2.4,
        );
      }
    },
    luz: (c) =>
      luzEn(c.s.e[0]! - 6, c.floor - 20, '#d08cf0', 46, c.u < 0.24 ? 0.5 : 1 - (c.u - 0.24) * 2),
  },

  reserva_del_abad: {
    cls: 'clerigo',
    mano: 'maza',
    color: 'amarillo',
    aviso: 'lento',
    dura: 3,
    x: 0.41,
    aliados: [
      { cls: 'mago', x: 0.3, mano: 'baston' },
      { cls: 'guerrero', x: 0.54, mano: 'espada' },
    ],
    malos: [saq(0.73)],
    accion: (u) => ({
      h: { pose: u < 1.6 ? 'up' : 'ready', sinArma: true },
      a: [0, 1].map(() =>
        entre(u, 0.8, 2.6)
          ? {
              pose:
                u < 1.5
                  ? ('up' as const)
                  : Math.floor(u * 6) % 2
                    ? ('up' as const)
                    : ('strike' as const),
            }
          : {},
      ),
      e: [u > 1.5 && u < 2.8 ? { foe: 'idle', dx: Math.round(7 * tramo(u, 1.5, 1.8)) } : {}],
      tiembla: entre(u, 0.35, 0.55) ? 3 : entre(u, 1.45, 1.65) ? 3 : 0,
    }),
    suelo: (c) => {
      charco(
        c.b,
        c.de('amarillo'),
        c.h.x,
        50 * out((c.u - 0.6) * 1.5),
        ventana(c.u, 0.6, 2.8, 0.3) * 0.7,
        1.8,
      );
      onda(c.b, c.de('amarillo'), c.h.x, 110, (c.u - 1.45) / 0.6);
    },
    encima: (c) => {
      const f = c.de('amarillo');
      const X = c.h.x;
      const Y = c.floor - 52;
      const k = ventana(c.u, 0, 1.7, 0.2);
      // El barril viejo de la bodega, colgado del aire: se abre y llueve dorado.
      if (k > 0) {
        const baja = 1 - out(c.u / 0.35);
        for (let g = 0; g < 360; g += 3) {
          const an = (g * Math.PI) / 180;
          const r = 15 + 3 * Math.sin(g * 0.14 + c.u * 8);
          dith(
            c.b,
            X + Math.cos(an) * r,
            Y - baja * 30 + Math.sin(an) * r,
            tono(f, 1 + (g % 2)),
            k * 0.9,
          );
        }
        if (k > 0.5)
          barril(c.b, X, Y - baja * 30, 10, Math.sin(c.u * 20) * 6 * (c.u < 0.5 ? 1 : 0));
      }
      const t = c.u - 0.5;
      if (t > 0 && c.u < 1.75)
        for (let i = 0; i < 70; i++) {
          const z = (t * 1.7 + h(23, i)) % 1;
          if (t < z * 0.4) continue;
          const x = X + (h(23, i + 80) - 0.5) * 90 * (0.25 + z * 0.75);
          const y = Y + 10 + z * 50;
          if (y > c.floor) continue;
          dith(c.b, x, y, tono(f, i % 3), k * 1.3);
          dith(c.b, x, y - 1, tono(f, 1 + (i % 3)), k);
          if (i % 2) dith(c.b, x, y - 2, tono(f, 2), k);
        }
      const q = ventana(c.u, 1.4, 2.95, 0.2);
      for (const a of [c.h, ...c.a]) {
        contorno(c.b, a, f, ventana(c.u, 0.8, 2.95) * 0.8);
        // Crecidos: un halo el doble de alto detrás de cada uno.
        if (q > 0) {
          for (let g = 180; g <= 360; g += 2.5) {
            const an = (g * Math.PI) / 180;
            const r = 1 + 0.07 * Math.sin(g * 0.5 + c.u * 18);
            dith(
              c.b,
              a.x + Math.cos(an) * 15 * r,
              c.floor - 10 + Math.sin(an) * 30 * r,
              tono(f, 1 + (g % 3)),
              q,
            );
            dith(
              c.b,
              a.x + Math.cos(an) * 13 * r,
              c.floor - 10 + Math.sin(an) * 27 * r,
              tono(f, 3),
              q * 0.5,
            );
          }
          destellos(c.b, { ...f, seed: a.x }, a.x, c.floor - 2, 26, 42, 7, c.u, q);
        }
      }
      const e = c.u - 1.45;
      if (e > 0 && e < 0.35) estrella(c.b, f, X, c.floor - 20, 46 * (1 - e * 2.8), 3);
    },
    luz: (c) => luzEn(c.h.x, c.floor - 30, '#fee761', 120, ventana(c.u, 0.2, 2.9, 0.3) * 0.95),
  },
};
