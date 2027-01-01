/**
 * Muestras del equipo propuesto: cómo pega cada arma nueva, el crítico de cada legendaria y lo que
 * hace cada reliquia. Los dibujos, en `equipo-dibujos.ts`.
 */
import type { Agarre } from '../../enMano';
import {
  aroDePie,
  barrido,
  destellos,
  estallidoDeFuego,
  estrella,
  flechaDeLuz,
  fogonazo,
  gotas,
  h,
  hoguera,
  out,
  tono,
  velo,
} from '../piezas-fx';
import { clamp01, col, dith, dot, type Spr } from '../vfx-util';
import {
  CONTACTO,
  HUMO,
  P,
  SOMBRA3,
  TIERRA3,
  bicho,
  bocanadas,
  cabeza,
  chispas,
  contorno,
  entre,
  estado,
  golpe,
  luzEn,
  motas,
  onda,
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
import { DADO, MONEDA, corazon } from './cosas';
import { iconoNuevo } from './equipo-dibujos';
import type { ArmaNueva, Cuadro, Mov, Muestra } from './escena';

const A = (x: number, y: number, giro: number, k: number): Agarre => ({ x, y, giro, k });
const nueva = (
  key: string,
  agarre: Agarre,
  como: ArmaNueva['como'],
  giros?: ArmaNueva['giros'],
): ArmaNueva => ({
  key,
  icono: () => iconoNuevo(key),
  agarre,
  como,
  ...(giros ? { giros } : {}),
});
const LANZA = { ready: 25, windup: 80, strike: 90, thrust: 90, up: 12 };
const TIRO = { ready: 70, windup: 84, strike: 90, thrust: 90, up: 30 };
const LIBRO = { ready: 0, windup: -8, strike: 10, thrust: 10, up: -6 };

const ESPADA = A(3.5, 11.5, -45, 0.9);
const CONTUNDENTE = A(4, 11, -45, 0.85);
const lanza = (k: string) => nueva(k, A(6, 9, -45, 1.1), 'espada', LANZA);
const ballesta = (k: string) => nueva(k, A(6, 9, -45, 0.85), 'espada', TIRO);
const libro = (k: string) => nueva(k, A(4, 9, 0, 0.62), 'varita', LIBRO);

/** Va, pega en `t0` y vuelve: el golpe de cerca de siempre. */
const vaYPega = (u: number, d: number, t0 = 0.3, vuelve = 1.1): Mov => ({
  dx: vaYVuelve(u, 0, t0 - 0.05, vuelve, vuelve + 0.3, d - CONTACTO),
  pose: u < t0 - 0.04 ? 'windup' : u < t0 + 0.35 ? 'strike' : 'ready',
});
const T0 = 0.3;

/** Una moneda que salta (`t`, en s). */
function monedas(c: Cuadro, x: number, y: number, t: number, n: number): void {
  if (t < 0) return;
  for (let i = 0; i < n; i++) {
    const vx = (h(51, i) - 0.5) * 62;
    const vy = 40 + 46 * h(51, i + 40);
    const q = Math.min(t, 1.15);
    const Y = y - vy * q + 105 * q * q;
    const X = x + vx * Math.min(q, 0.85);
    const suelo = Y > c.floor - 1;
    if (t > 1.1 + h(51, i + 9) * 0.3) continue;
    pon(c.b, MONEDA[suelo ? 0 : Math.floor(c.u * 14 + i) % 2]!, X, suelo ? c.floor - 1 : Y, 0);
  }
}
/** Una nota de música. */
function nota(c: Cuadro, x: number, y: number, k: number, i: number): void {
  const f = c.de((['azul', 'morado', 'amarillo', 'rojo'] as const)[i % 4]!);
  for (let v = 0; v < 8; v++) dith(c.b, x + 2, y - v, tono(f, 0.5), k);
  for (let v = -1; v <= 1; v++)
    for (let w = -2; w <= 2; w++)
      if (Math.abs(w) + Math.abs(v) < 3) dith(c.b, x + w, y + v, tono(f, 1 + Math.abs(v)), k);
  if (i % 2) for (let d = 0; d < 4; d++) dith(c.b, x + 3 + d * 0.6, y - 8 + d, tono(f, 1), k);
  else {
    for (let d = 0; d < 7; d++)
      for (let v = 0; v < 2; v++) dith(c.b, x + 2 + d, y - 8 + v, tono(f, v), k);
    for (let v = 0; v < 8; v++) dith(c.b, x + 8, y - v, tono(f, 0.5), k);
    for (let v = -1; v <= 1; v++)
      for (let w = -2; w <= 2; w++)
        if (Math.abs(w) + Math.abs(v) < 3) dith(c.b, x + 6 + w, y + v, tono(f, 1 + Math.abs(v)), k);
  }
}
/** Una avispa. */
function avispa(c: Cuadro, x: number, y: number, left: boolean, i: number): void {
  const s = left ? -1 : 1;
  for (let d = -3; d <= 3; d++) {
    dot(c.b, x + d * s, y, col(d === 3 ? '#241a2c' : (d + 9) % 2 ? P.gold : '#241a2c'));
    if (Math.abs(d) < 2) dot(c.b, x + d * s, y + 1, col(d % 2 ? '#241a2c' : P.amber));
  }
  dot(c.b, x - 4 * s, y + 1, col('#241a2c'));
  const a = Math.floor(c.u * 30 + i) % 2;
  for (let d = 0; d < 3; d++)
    dith(c.b, x - d * 0.5 * s, y - 1 - d * (a ? 1 : 0.4), col('#e8f8ff'), 1);
}
/** Un espectro: el arma, en grande y de luz. */
function campana(c: Cuadro, x: number, y: number, r: number, balanceo: number, k: number): void {
  const f = c.de('azul');
  const cos = Math.cos(balanceo);
  const sin = Math.sin(balanceo);
  for (let v = 0; v <= r * 1.5; v++) {
    const q = v / (r * 1.5);
    const w = r * (0.42 + 0.3 * Math.sin(q * 1.6) + 0.38 * q ** 5);
    for (let e = -w; e <= w; e++) {
      const X = x + e * cos - v * sin;
      const Y = y + e * sin + v * cos;
      const d = Math.abs(e) / w;
      const raya = (q > 0.12 && q < 0.2) || (q > 0.74 && q < 0.82);
      dith(
        c.b,
        X,
        Y,
        tono(f, d > 0.86 || q > 0.95 ? 0.4 : raya ? 1 : 2.2 + d + (e > 0 ? 0.8 : 0)),
        k * (d > 0.86 || raya || q > 0.95 ? 1.2 : 0.7),
      );
    }
  }
  const bx = x + Math.sin(balanceo * -1.7) * r * 1.5;
  for (let v = -3; v <= 3; v++)
    for (let w = -3; w <= 3; w++)
      if (Math.hypot(v, w) < 3.5) dith(c.b, bx + w, y + r * 1.62 + v, tono(f, 1), k);
}
const calla = (c: Cuadro, s: Spr, t0: number) => (c.u > t0 ? estado(c, 'aturdido', s, t0) : []);

/** Cómo pega cada arma nueva: su golpe de siempre. */
export const ARMAS: Record<string, Muestra> = {
  arma_ballesta: {
    cls: 'explorador',
    mano: ballesta('ballesta_leva'),
    color: 'naranja',
    dura: 2,
    malos: [trol(0.69)],
    accion: (u) => ({
      h: {
        pose: u < 0.55 ? 'strike' : u < 1.5 ? 'windup' : 'ready',
        dx: entre(u, 0.05, 0.25) ? -4 : 0,
        giro: entre(u, 0.05, 0.2) ? 78 : u > 0.6 && u < 1.5 ? 130 : 90,
      },
      e: [tocado(u, 0.14, 13, 0.7)],
      tiembla: entre(u, 0.05, 0.25) ? 3 : 0,
    }),
    fx: (c) => [golpe('naranja', c.s.e[0]! - 4, c.floor - 15, c.u, 0.14, true)],
    encima: (c) => {
      const x0 = c.s.h + 16;
      const Y = c.floor - 15;
      const X = c.s.e[0]! - 4;
      const f = c.de('plomo');
      // Un virote corto y gordo: no se ve venir, se ve la raya.
      const p = (c.u - 0.05) / 0.09;
      if (p > 0 && c.u < 0.5) {
        const fin = x0 + (X - x0) * clamp01(p);
        for (let x = x0; x < fin; x++)
          for (let e = -1; e <= 1; e++)
            dith(
              c.b,
              x,
              Y + e,
              tono(f, Math.abs(e) * 1.6 + 1),
              (e ? 0.7 : 1.3) - (c.u - 0.05) * 3 - (fin - x) / 190,
            );
        if (p < 1)
          for (let d = 0; d < 9; d++)
            for (let e = -1; e <= 1; e++)
              dot(c.b, fin - d, Y + e, col(d < 3 ? (e ? P.mist : P.white) : e < 0 ? P.tan : P.oak));
        bocanadas(c.b, x0 + 2, Y, (c.u - 0.05) / 0.45, 7, HUMO, 5, 2, 3);
      }
      if (c.u > 0.14 && c.u < 0.4) fogonazo(c.b, f, X, Y, 9, 22 * (1 - (c.u - 0.14) * 3.8), 0.3);
      // Clavado. Y a darle a la manivela.
      if (c.u > 0.14)
        for (let d = 0; d < 7; d++)
          for (let e = 0; e < 2; e++)
            dot(c.b, c.e[0]!.x - 9 - d, Y + e, col(e ? P.oak : d > 4 ? P.red : P.tan));
      if (entre(c.u, 0.65, 1.45)) {
        const an = c.u * 18;
        for (let d = 0; d < 6; d++)
          dot(
            c.b,
            c.h.x + 8 + Math.cos(an) * d,
            c.h.feet - 13 + Math.sin(an) * d * 0.7,
            col(d > 4 ? P.white : P.fog),
          );
      }
    },
  },
  arma_cachiporra: {
    cls: 'picaro',
    mano: nueva('cachiporra_porton', CONTUNDENTE, 'maza'),
    color: 'rojo',
    dura: 1.7,
    malos: [saq(0.64)],
    accion: (u, s) => ({
      h: vaYPega(u, s.e[0]! - s.h),
      e: [tocado(u, T0, 10, 0.8)],
      tiembla: entre(u, T0, 0.46) ? 3 : 0,
    }),
    fx: (c) => [
      golpe('rojo', c.s.e[0]! - 2, cabeza(c.e[0]!) + 4, c.u, T0, true),
      ...calla(c, c.e[0]!, 0.42),
    ],
    encima: (c) => {
      const f = c.de('plomo');
      const X = c.s.e[0]! - 1;
      const Y = c.floor - 22;
      if (entre(c.u, 0.22, 0.42))
        barrido(c.b, { ...f, u: c.u }, X - 15, c.floor - 12, 19, -2.2, 0.5, (c.u - 0.22) / 0.14, 4);
      const t = c.u - T0;
      if (t > 0 && t < 0.35) aroDePie(c.b, f, X, Y, 5 + t * 62, 1.2 - t * 3.3);
      // Un chichón que late.
      if (t > 0.1) {
        const r = 2 + 1.2 * Math.abs(Math.sin(c.u * 9));
        for (let v = -r; v <= 0; v++)
          for (let w = -r; w <= r; w++)
            if (Math.hypot(v, w) <= r)
              dith(
                c.b,
                c.e[0]!.x - 2 + w,
                cabeza(c.e[0]!) + 1 + v,
                col(v < -1 ? P.coral : P.red),
                ventana(c.u, 0.4, 1.6),
              );
      }
    },
  },
  arma_grimorio: {
    cls: 'mago',
    mano: libro('grimorio_recetas'),
    color: 'azul',
    dura: 1.9,
    malos: [saq(0.67)],
    accion: (u) => ({
      h: { pose: u < 0.25 ? 'up' : u < 0.8 ? 'thrust' : 'ready' },
      e: [tocado(u, 0.6, 12, 0.8)],
      tiembla: entre(u, 0.6, 0.75) ? 3 : 0,
    }),
    fx: (c) => [golpe('azul', c.s.e[0]! - 4, c.floor - 14, c.u, 0.6, true)],
    encima: (c) => {
      const f = c.de('azul');
      const X = c.s.e[0]! - 4;
      const Y = c.floor - 14;
      const x0 = c.h.x + 14;
      const y0 = c.h.feet - 17;
      // Las letras se salen del libro y se ordenan en una runa gorda.
      for (let i = 0; i < 22; i++) {
        const t = clamp01((c.u - i * 0.007) / 0.3);
        const q = (c.u - 0.32) / 0.28;
        const an = (i / 22) * Math.PI * 2 + c.u * 6;
        const R = 9;
        let x = x0 + (Math.cos(an) * R + 10) * out(t);
        let y = y0 - 6 * out(t) + Math.sin(an) * R * out(t);
        if (q > 0) {
          x += (X - x0 - 10) * clamp01(q) ** 1.6;
          y += (Y - y0 + 6) * clamp01(q) ** 1.6;
        }
        if (q >= 1) continue;
        const g = Math.floor(h(3, i) * 4);
        ['##.', '#.#', '.##', '#.#'].forEach((_, v) => {
          if (v < 3)
            for (let w = 0; w < 3; w++)
              if (h(g + 3, v * 3 + w) > 0.42) dith(c.b, x + w, y + v, tono(f, h(i, w) * 1.6), 1.3);
        });
      }
      if (c.u > 0.1 && c.u < 0.6) {
        const q = clamp01((c.u - 0.32) / 0.28) ** 1.6;
        const cx = x0 + 10 + (X - x0 - 10) * q;
        const cy = y0 - 6 + (Y - y0 + 6) * q;
        estrella(c.b, f, cx, cy, 7 * clamp01((c.u - 0.1) * 6), 2.4);
      }
      const t = c.u - 0.6;
      if (t > 0 && t < 0.45) {
        fogonazo(c.b, f, X, Y, 14, 27 * (1 - t * 2.6), 0.2);
        for (let i = 0; i < 2; i++) aroDePie(c.b, f, X, Y, 7 + t * 76 - i * 6, 1.3 - t * 3);
      }
      chispas(c.b, f, X, Y, t, 22, 48);
    },
    luz: (c) =>
      luzEn(
        c.u < 0.4 ? c.h.x + 16 : c.s.e[0]!,
        c.floor - 16,
        '#7cc8ff',
        62,
        c.u < 0.6 ? 0.7 : 1.2 - (c.u - 0.6) * 1.8,
      ),
  },
  arma_lanza: {
    cls: 'guerrero',
    mano: lanza('lanza_leva'),
    color: 'rojo',
    dura: 1.6,
    malos: [saq(0.6), bicho('trasgo', 0.7)],
    accion: (u, s) => ({
      h: {
        dx:
          vaYVuelve(u, 0, 0.26, 0.9, 1.2, s.e[0]! - s.h - CONTACTO - 10) +
          Math.round(8 * Math.sin(Math.PI * tramo(u, 0.24, 0.5))),
        pose: u < 0.22 ? 'windup' : u < 0.7 ? 'strike' : 'ready',
      },
      e: [tocado(u, T0, 7, 0.6), tocado(u, 0.36, 9, 0.6)],
      tiembla: entre(u, T0, 0.42) ? 2 : 0,
    }),
    fx: (c) => [
      golpe('rojo', c.s.e[0]! - 3, c.floor - 13, c.u, T0),
      golpe('rojo', c.s.e[1]! - 3, c.floor - 13, c.u, 0.36),
    ],
    encima: (c) => {
      const f = c.de('plomo');
      const t = c.u - 0.26;
      if (t < 0 || t > 0.32) return;
      // La punta sale larga: pasa por el de delante y llega al de detrás.
      const x0 = c.h.x + 14;
      const x1 = x0 + (c.s.e[1]! + 12 - x0) * out(t * 9);
      for (let x = x0; x < x1; x++) {
        const q = (x - x0) / (x1 - x0);
        const g = 3 * Math.sin(Math.PI * q ** 2) + 0.4;
        for (let e = -g; e <= g; e++)
          dith(c.b, x, c.floor - 13 + e, tono(f, Math.abs(e) * 0.9 + (1 - q) * 1.5), 1.4 - t * 4);
      }
      estrella(c.b, f, x1, c.floor - 13, 11 * (1 - t * 3), 1.8);
    },
  },
};

/** El crítico de cada legendaria. */
export const LEGENDARIAS: Record<string, Muestra> = {
  cobradora: {
    cls: 'guerrero',
    mano: nueva('cobradora', ESPADA, 'espada'),
    color: 'rojo',
    dura: 1.9,
    malos: [trol(0.66)],
    accion: (u, s) => ({
      h: vaYPega(u, s.e[0]! - s.h - 8),
      e: [tocado(u, T0, 11, 0.9)],
      tiembla: entre(u, T0, 0.5) ? 5 : 0,
    }),
    fx: (c) => [golpe('amarillo', c.s.e[0]! - 5, c.floor - 16, c.u, T0, true)],
    encima: (c) => {
      const f = c.de('amarillo');
      const X = c.s.e[0]! - 5;
      const Y = c.floor - 16;
      if (entre(c.u, 0.2, 0.46))
        for (let i = 0; i < 2; i++)
          barrido(
            c.b,
            { ...f, u: c.u },
            X - 11,
            Y + 3,
            26 - i * 5,
            -2.3,
            0.9,
            (c.u - 0.2) / 0.16,
            6 - i * 2,
          );
      const t = c.u - T0;
      if (t > 0 && t < 0.3) {
        // El sello de la cuenta: cobrado.
        fogonazo(c.b, f, X, Y, 16, 34 * (1 - t * 3), 0.2);
        for (let i = 0; i < 2; i++) aroDePie(c.b, f, X, Y, 8 + t * 110 - i * 6, 1.3 - t * 3.6);
      }
      monedas(c, X, Y, t, 17);
      chispas(c.b, f, X, Y, t, 20, 52);
      // Unas cuantas se le van solas a la bolsa.
      for (let i = 0; i < 4; i++) {
        const q = (c.u - 1.05 - i * 0.08) / 0.4;
        if (q > 0 && q < 1)
          pon(
            c.b,
            MONEDA[Math.floor(c.u * 14 + i) % 2]!,
            X - 8 + (c.h.x - X + 8) * q,
            c.floor - 3 - Math.sin(q * Math.PI) * 24 - q * 8,
          );
      }
    },
    luz: (c) => luzEn(c.s.e[0]! - 4, c.floor - 14, '#fee761', 70, c.u < T0 ? 0 : 1.3 - (c.u - T0)),
  },
  raiz_del_roble: {
    cls: 'guerrero',
    mano: nueva('raiz_del_roble', A(4, 11, -45, 0.9), 'hacha'),
    color: 'verde',
    dura: 2.1,
    malos: [saq(0.65)],
    accion: (u, s) => ({
      h: vaYPega(u, s.e[0]! - s.h),
      e: [
        u < T0
          ? {}
          : u < 1.8
            ? {
                foe: 'hurt',
                dy: -Math.round(9 * suave(tramo(u, 0.36, 0.6)) * (1 - suave(tramo(u, 1.5, 1.8)))),
                dx: u < 1.4 ? Math.floor(u * 18) % 2 : 0,
              }
            : {},
      ],
      tiembla: entre(u, T0, 0.6) ? 4 : 0,
    }),
    fx: (c) => [
      golpe('verde', c.s.e[0]! - 2, c.floor - 13, c.u, T0, true),
      polvo(c, c.s.e[0]!, 0.34, 36),
    ],
    suelo: (c) => {
      // Grietas por las que asoman.
      const k = ventana(c.u, T0, 1.9, 0.15);
      for (let i = 0; i < 7; i++) {
        const an = (i / 7) * Math.PI * 2;
        for (let d = 0; d < 26 * out((c.u - T0) * 5); d++)
          dith(
            c.b,
            c.s.e[0]! + Math.cos(an) * d,
            c.floor + 1 + Math.sin(an) * d * 0.22,
            col(h(i, d) > 0.5 ? P.umber : P.black),
            k,
          );
      }
    },
    encima: (c) => {
      const f = c.de('verde');
      const X = c.s.e[0]!;
      if (entre(c.u, 0.2, 0.44))
        barrido(c.b, { ...f, u: c.u }, X - 12, c.floor - 13, 24, -2.3, 0.8, (c.u - 0.2) / 0.15, 6);
      const k = suave(tramo(c.u, 0.34, 0.62)) * (1 - suave(tramo(c.u, 1.5, 1.85)));
      // Raíces que salen del suelo y se le enroscan.
      for (let r = 0; r < 6; r++) {
        const s = r % 2 ? 1 : -1;
        const x0 = X + s * (6 + r * 3.2);
        const H = (30 - r * 2.6) * k;
        for (let v = 0; v < H; v += 0.5) {
          const q = v / 30;
          const x = x0 - s * Math.sin(q * 2.9 + r) * (8 + r) * q * 1.3 - s * q * 6;
          const g = 2 * (1 - v / (H + 1)) + 0.5;
          for (let e = -g; e <= g; e++)
            dot(
              c.b,
              x + e,
              c.floor + 1 - v,
              col(e < -g * 0.3 ? P.clay : e > g * 0.5 ? P.umber : P.oak),
            );
          // Hojas.
          if (Math.floor(v) % 7 === 3 && k > 0.7)
            for (let d = 0; d < 3; d++)
              dot(c.b, x + s * (g + d), c.floor + 1 - v - d, col(d % 2 ? P.lime : P.leaf));
        }
      }
      chispas(c.b, f, X, c.floor - 10, c.u - T0, 16, 46);
      for (let i = 0; i < 10; i++) {
        const t = c.u - 0.5 - i * 0.05;
        if (t > 0 && t < 1.2)
          for (let d = 0; d < 2; d++)
            dith(
              c.b,
              X + (h(8, i) - 0.5) * 60 + Math.sin(t * 5 + i) * 5 + d,
              c.floor - 46 + t * 36 + i,
              col(i % 2 ? P.lime : P.leaf),
              1.3 - t,
            );
      }
    },
    luz: (c) => luzEn(c.s.e[0]!, c.floor - 12, '#9be86a', 56, c.u < T0 ? 0 : 1 - (c.u - T0) * 0.7),
  },
  badajo: {
    cls: 'clerigo',
    mano: nueva('badajo', CONTUNDENTE, 'maza'),
    color: 'azul',
    dura: 2.2,
    malos: [saq(0.62), bicho('ahogado', 0.74)],
    accion: (u, s) => ({
      h: vaYPega(u, s.e[0]! - s.h),
      e: [tocado(u, T0, 10, 1.1), tocado(u, 0.46, 6, 0.9)],
      tiembla: entre(u, T0, 0.62) ? 5 : entre(u, 0.95, 1.1) ? 2 : 0,
    }),
    fx: (c) => [
      golpe('azul', c.s.e[0]! - 3, c.floor - 13, c.u, T0, true),
      ...calla(c, c.e[0]!, 0.5),
    ],
    suelo: (c) => {
      for (let i = 0; i < 3; i++)
        onda(c.b, c.de('azul'), c.s.e[0]!, 84, (c.u - T0 - i * 0.28) / 0.8);
    },
    encima: (c) => {
      const X = c.s.e[0]!;
      const t = c.u - 0.16;
      const k = ventana(c.u, 0.16, 1.95, 0.2) * 0.9;
      // La campana hundida asoma encima y da la hora.
      if (k > 0)
        campana(
          c,
          X,
          c.floor - 66 + 12 * out(t * 4),
          19,
          0.5 * Math.cos(t * 7.4) * Math.exp(-t * 0.9),
          k,
        );
      for (let i = 0; i < 4; i++) {
        const q = c.u - T0 - i * 0.24;
        if (q > 0 && q < 0.6)
          aroDePie(c.b, c.de('azul'), X, c.floor - 34, 14 + q * 130, 1 - q * 1.7);
      }
      // Agua que chorrea del bronce.
      for (let i = 0; i < 16; i++) {
        const z = (c.u * 1.4 + h(4, i)) % 1;
        dith(
          c.b,
          X + (h(4, i + 20) - 0.5) * 34,
          c.floor - 26 + z * z * 26,
          tono(c.de('azul'), i % 3),
          k * 1.2,
        );
      }
    },
    luz: (c) => luzEn(c.s.e[0]!, c.floor - 30, '#7cc8ff', 80, ventana(c.u, 0.2, 1.9) * 0.9),
  },
  aguijon: {
    cls: 'picaro',
    mano: nueva('aguijon', A(4, 11, -45, 0.68), 'daga'),
    color: 'verde',
    dura: 2.2,
    malos: [saq(0.64)],
    accion: (u, s) => ({
      h: vaYPega(u, s.e[0]! - s.h, T0, 0.75),
      e: [entre(u, T0, 1.9) ? { foe: 'hurt', dx: Math.round(Math.sin(u * 30) * 2) + 2 } : {}],
      tiembla: entre(u, T0, 0.42) ? 2 : 0,
    }),
    fx: (c) => [
      golpe('verde', c.s.e[0]! - 3, c.floor - 13, c.u, T0, true),
      ...[0.7, 0.95, 1.2, 1.45].map((t, i) =>
        golpe('verde', c.s.e[0]! + (i % 2 ? 6 : -6), c.floor - 8 - i * 4, c.u, t, false, i),
      ),
      ...estado(c, 'veneno', c.e[0]!, 0.5),
    ],
    encima: (c) => {
      const X = c.s.e[0]!;
      const f = c.de('verde');
      if (entre(c.u, 0.24, 0.4))
        for (let d = 0; d < 26; d++)
          for (let e = -1; e <= 1; e++)
            dith(
              c.b,
              X - 22 + d,
              c.floor - 13 + e,
              tono(f, Math.abs(e) * 2),
              1.2 - Math.abs(d - 13) / 15,
            );
      // Sale el enjambre de la herida y le ronda.
      const t = c.u - T0;
      if (t < 0) return;
      for (let i = 0; i < 11; i++) {
        const an = i * 2.1 + c.u * (5 + h(2, i) * 3) * (i % 2 ? 1 : -1);
        const fin = tramo(c.u, 1.7, 2.15);
        const r = (9 + 13 * h(2, i + 20)) * out(t * 3) + fin * 60;
        const x = X + Math.cos(an) * r * 1.15;
        const y = c.floor - 17 + Math.sin(an * 1.3) * r * 0.72 - fin * 24;
        if (y < c.floor && fin < 1) avispa(c, x, y, Math.sin(an) * (i % 2 ? 1 : -1) > 0, i);
      }
    },
    luz: (c) =>
      luzEn(c.s.e[0]!, c.floor - 14, '#fee761', 40, c.u < T0 ? 0 : 0.8 - (c.u - T0) * 0.6),
  },
  mandragora: {
    cls: 'mago',
    mano: nueva('mandragora', A(6, 9, -45, 1), 'baston'),
    color: 'verde',
    dura: 2,
    malos: [saq(0.62), bicho('esqueleto', 0.73)],
    accion: (u) => ({
      h: {
        pose: u < 0.2 ? 'up' : u < 1.2 ? 'thrust' : 'ready',
        dx: entre(u, 0.2, 1.1) ? -2 - (Math.floor(u * 24) % 2) : 0,
      },
      e: [0.34, 0.44].map((t) =>
        entre(u, t, 1.6)
          ? {
              foe: 'hurt' as const,
              dx:
                Math.round(13 * out((u - t) * 1.5) * (1 - tramo(u, 1.25, 1.6))) +
                (u < 1.2 ? Math.floor(u * 24) % 2 : 0),
            }
          : {},
      ),
      tiembla: entre(u, 0.2, 1.15) ? 3 : 0,
    }),
    fx: (c) => [
      golpe('verde', c.s.e[0]! - 2, c.floor - 14, c.u, 0.34, true),
      golpe('verde', c.s.e[1]! - 4, c.floor - 18, c.u, 0.44, false, 4),
    ],
    encima: (c) => {
      const f = c.de('verde');
      const m = c.de('morado');
      const x0 = c.h.x + 18;
      const y0 = c.h.feet - 21;
      const k = ventana(c.u, 0.18, 1.25, 0.12);
      // La cara de la mandrágora, enorme y de luz, con la boca abierta…
      if (k > 0) {
        const S = 11 + Math.sin(c.u * 50) * 0.8;
        for (let v = -S; v <= S; v++)
          for (let w = -S * 0.8; w <= S * 0.8; w++) {
            const d = Math.hypot(w / (S * 0.8), v / S);
            if (d > 1) continue;
            const ojo = Math.hypot(Math.abs(w) - 3.6, v + 4) < 2;
            const boca = Math.hypot(w / 3.6, (v - 4) / 5) < 1;
            dith(
              c.b,
              x0 + 4 + w,
              y0 - 15 + v,
              ojo || boca ? col('#14281a') : tono(f, d > 0.82 ? 0.5 : 1.8 + d),
              k * (ojo || boca ? 1.2 : 0.85),
            );
          }
        for (let i = -2; i <= 2; i++)
          for (let d = 0; d < 9; d++)
            dith(
              c.b,
              x0 + 4 + i * 2.4 + i * d * 0.45 + Math.sin(c.u * 30 + i) * 1,
              y0 - 15 - S - d,
              tono(f, 1 + d / 5),
              k * 1.2,
            );
      }
      // …y el grito, en arcos que lo empujan todo.
      for (let i = 0; i < 9; i++) {
        const q = (c.u - 0.2 - i * 0.11) / 0.5;
        if (q < 0 || q > 1) continue;
        const r = 8 + q * 122;
        const z = i % 2 ? m : f;
        for (let g = -24; g <= 24; g += 1.1) {
          const an = (g * Math.PI) / 180;
          const R = r + Math.sin(g * 0.9 + c.u * 60) * 1.8;
          for (let e = 0; e < 3; e++)
            dith(
              c.b,
              x0 + 2 + Math.cos(an) * (R - e),
              y0 - 2 + Math.sin(an) * (R - e),
              tono(z, e * 1.3),
              1.5 - q * 1.5,
            );
        }
      }
    },
    luz: (c) => luzEn(c.h.x + 30, c.floor - 22, '#9be86a', 88, ventana(c.u, 0.15, 1.3)),
  },
  batuta: {
    cls: 'mago',
    mano: nueva('batuta', A(4, 11, -45, 0.68), 'varita'),
    color: 'morado',
    dura: 2.3,
    aliados: [{ cls: 'guerrero', x: 0.46, mano: 'espada' }],
    malos: [trol(0.69)],
    accion: (u) => ({
      h: { pose: u < 1.2 ? (Math.floor(u * 6) % 2 ? 'up' : 'thrust') : 'ready' },
      a: [u > 1.2 && u < 1.9 ? { pose: 'up' } : {}],
      e: [
        u > 0.5 && u < 1.5
          ? { foe: 'hurt', dx: Math.round(8 * tramo(u, 0.5, 1)) + (Math.floor(u * 12) % 2) }
          : {},
      ],
      tiembla: entre(u, 1.05, 1.25) ? 4 : 0,
    }),
    fx: (c) =>
      [0.5, 0.66, 0.82, 1.05].map((t, i) =>
        golpe(
          i % 2 ? 'azul' : 'morado',
          c.s.e[0]! - 4 + i,
          c.floor - 12 - (i % 3) * 6,
          c.u,
          t,
          i === 3,
          i,
        ),
      ),
    encima: (c) => {
      const f = c.de('morado');
      const x0 = c.h.x + 14;
      const X = c.s.e[0]! - 4;
      // Un pentagrama de luz que va de la batuta al enemigo, con las notas encima.
      const L = clamp01(c.u / 0.35);
      const k = ventana(c.u, 0, 1.4, 0.15);
      const Yde = (q: number) => c.floor - 21 - Math.sin(q * Math.PI * 1.4 + c.u * 3) * 8;
      for (let x = x0; x < x0 + (X - x0) * L; x++) {
        const q = (x - x0) / (X - x0);
        for (let j = -2; j <= 2; j++)
          dith(
            c.b,
            x,
            Yde(q) + j * 3,
            tono(f, 1 + Math.abs(j) * 0.6),
            k * (0.45 + 0.35 * Math.sin(x * 0.3 - c.u * 22)),
          );
      }
      for (let i = 0; i < 9; i++) {
        const q = (c.u - 0.05 - i * 0.1) / 0.5;
        if (q > 0 && q < 1) nota(c, x0 + (X - x0) * q - 4, Yde(q) + 5 - (i % 4) * 3, 1.3, i);
      }
      const t = c.u - 1.05;
      if (t > 0 && t < 0.5) {
        for (const [i, z] of (['morado', 'azul', 'amarillo'] as const).entries())
          aroDePie(c.b, c.de(z), X, c.floor - 18, 8 + t * 110 - i * 7, 1.3 - t * 2.6);
        fogonazo(c.b, f, X, c.floor - 18, 14, 30 * (1 - t * 2.4), 0.2);
      }
      // Lo que queda en el aire anima al suyo.
      const a = c.a[0]!;
      const z = ventana(c.u, 1.2, 2.2, 0.15);
      contorno(c.b, a, c.de('amarillo'), z);
      for (let i = 0; i < 4; i++) {
        const q = ((c.u - 1.2) * 1.3 + i * 0.25) % 1;
        if (z > 0) nota(c, a.x - 14 + i * 8, c.floor - 22 - q * 20, z * (1.4 - q), i);
      }
    },
    luz: (c) =>
      luzEn(
        c.u < 0.5 ? c.h.x + 20 : c.s.e[0]!,
        c.floor - 18,
        '#d08cf0',
        66,
        0.9 - Math.max(0, c.u - 1.1) * 0.9,
      ),
  },
  arpa_de_hueso: {
    cls: 'explorador',
    mano: nueva('arpa_de_hueso', A(4, 4, 135, 0.8), 'arco'),
    color: 'azul',
    dura: 1.9,
    malos: [saq(0.6), bicho('esqueleto', 0.73)],
    accion: (u) => ({
      h: { pose: u < 0.6 ? 'strike' : 'ready', dx: u < 0.5 ? -2 : 0 },
      e: [tocado(u, 0.2, 8, 0.8), tocado(u, 0.5, 10, 0.8)],
      tiembla: entre(u, 0.2, 0.32) || entre(u, 0.5, 0.64) ? 3 : 0,
    }),
    fx: (c) => [
      golpe('azul', c.s.e[0]! - 3, c.floor - 14, c.u, 0.2, true),
      golpe('azul', c.s.e[1]! - 5, c.floor - 20, c.u, 0.5, true, 5),
    ],
    encima: (c) => {
      const f = c.de('azul');
      const x0 = c.h.x + 10;
      const Y = c.floor - 15;
      const X = c.s.e[0]! - 3;
      const X2 = c.s.e[1]! - 5;
      const t = c.u;
      // Siete cuerdas de luz: la flecha las hace sonar todas.
      for (let j = 0; j < 7; j++) {
        const y0 = Y + (j - 3) * 4;
        const k = 1.2 - t * 1.1;
        for (let x = x0; x < X; x++) {
          const q = (x - x0) / (X - x0);
          if (q > t / 0.12) break;
          const vib =
            Math.sin(q * Math.PI * (2 + j)) * Math.sin(t * 60 + j) * 3 * Math.exp(-t * 2.6);
          dith(c.b, x, Y + (y0 - Y) * Math.sin(q * Math.PI) + vib, tono(f, 0.6 + (j % 3)), k * 0.8);
        }
      }
      if (t < 0.2) flechaDeLuz(c.b, f, x0 + (X - x0) * (t / 0.2), Y, 1, 0, 34);
      // Y el eco salta al de detrás.
      const q = (t - 0.26) / 0.24;
      if (q > 0 && q < 1) {
        const y = Y - Math.sin(q * Math.PI) * 24 - 6 * q;
        for (let i = 0; i < 18; i++) {
          const z = q - i * 0.02;
          if (z > 0)
            for (let e = -1; e <= 1; e++)
              dith(
                c.b,
                X + (X2 - X) * z,
                Y - Math.sin(z * Math.PI) * 24 - 6 * z + e,
                tono(f, i / 6),
                1.3 - i / 18,
              );
        }
        estrella(c.b, f, X + (X2 - X) * q, y, 9, 2);
      }
      for (const [x, y, t0] of [
        [X, Y, 0.2],
        [X2, c.floor - 21, 0.5],
      ] as const) {
        const z = t - t0;
        if (z > 0 && z < 0.5)
          for (let i = 0; i < 4; i++) aroDePie(c.b, f, x, y, 5 + z * 86 - i * 5, 1.2 - z * 2.4);
        chispas(c.b, f, x, y, z, 14, 44);
      }
    },
    luz: (c) =>
      luzEn(c.u < 0.4 ? c.s.e[0]! : c.s.e[1]!, c.floor - 16, '#7cc8ff', 62, 1.1 - c.u * 0.8),
  },
  la_portera: {
    cls: 'explorador',
    mano: ballesta('la_portera'),
    color: 'naranja',
    dura: 2.1,
    malos: [trol(0.58)],
    accion: (u) => ({
      h: {
        pose: u < 0.6 ? 'strike' : 'ready',
        dx: entre(u, 0.05, 0.4) ? -7 : 0,
        giro: entre(u, 0.05, 0.25) ? 66 : 90,
      },
      e: [
        u < 0.17
          ? {}
          : u < 1.5
            ? { foe: 'hurt', dx: Math.round(44 * out((u - 0.17) * 2.4)) }
            : { dx: Math.round(44 * (1 - suave(tramo(u, 1.55, 2)))) },
      ],
      tiembla: entre(u, 0.17, 0.5) ? 7 : 0,
    }),
    fx: (c) => [
      golpe('naranja', c.s.e[0]! - 8, c.floor - 15, c.u, 0.17, true),
      polvo(c, c.s.e[0]! + 20, 0.2, 60, 0.9),
    ],
    suelo: (c) => {
      // El surco de los talones.
      const k = ventana(c.u, 0.2, 2, 0.1);
      const L = 44 * out((c.u - 0.17) * 2.4);
      if (c.u > 0.17)
        for (let x = 0; x < L; x++)
          for (const v of [0, 3])
            dith(c.b, c.s.e[0]! - 4 + x, c.floor + 1 + v, col(x % 3 ? P.umber : P.black), k);
    },
    encima: (c) => {
      const f = c.de('naranja');
      const x0 = c.s.h + 16;
      const Y = c.floor - 15;
      const dx = c.e[0]!.x - c.s.e[0]!;
      const p = tramo(c.u, 0.04, 0.17);
      // Un portazo: el virote va delante de una puerta entera de luz.
      const k = ventana(c.u, 0.03, 0.95, 0.06);
      const X = c.u < 0.17 ? x0 + (c.s.e[0]! - 19 - x0) * p : c.s.e[0]! - 19 + dx;
      if (k > 0) {
        for (let v = -19; v <= 15; v++)
          for (let w = -7; w <= 7; w++) {
            const arco = v < -12 ? Math.hypot(w / 7, (v + 12) / 7) > 1 : false;
            if (arco) continue;
            const borde =
              Math.abs(w) > 5.4 || v > 13 || (v < -12 && Math.hypot(w / 7, (v + 12) / 7) > 0.78);
            const herraje = v === -6 || v === -5 || v === 7 || v === 8;
            dith(
              c.b,
              X + w,
              Y + v,
              borde
                ? tono(f, 0.4)
                : herraje
                  ? tono(f, 1.2)
                  : tono(f, 2.6 + (Math.abs(w) % 3 === 1 ? 0.9 : 0)),
              k * (borde || herraje ? 1.3 : 0.85),
            );
          }
        for (let v = -2; v <= 2; v++)
          for (let w = -2; w <= 2; w++)
            if (Math.abs(Math.hypot(v, w) - 2) < 0.7) dot(c.b, X - 3 + w, Y + 2 + v, tono(f, 0));
        if (c.u < 0.5)
          for (let i = 0; i < 24; i++)
            dith(
              c.b,
              X - 10 - i * 2.4,
              Y - 16 + h(3, i) * 30,
              tono(f, 1 + i / 10),
              (1.2 - i / 24) * (1 - tramo(c.u, 0.3, 0.5)),
            );
      }
      const t = c.u - 0.17;
      if (t > 0 && t < 0.35) fogonazo(c.b, f, c.s.e[0]! - 10, Y, 18, 40 * (1 - t * 2.9), 0.2);
      bocanadas(c.b, c.e[0]!.x - 4, c.floor - 2, t / 0.9, 16, TIERRA3, 12, 3, 4);
    },
    luz: (c) => luzEn(c.e[0]!.x - 14, c.floor - 15, '#ffc24a', 66, c.u < 0.1 ? 0.4 : 1.2 - c.u),
  },
  buenas_noches: {
    cls: 'picaro',
    mano: nueva('buenas_noches', CONTUNDENTE, 'maza'),
    color: 'morado',
    dura: 2.6,
    malos: [trol(0.65)],
    accion: (u, s) => ({
      h: vaYPega(u, s.e[0]! - s.h - 8),
      e: [
        u < T0
          ? {}
          : u < 0.55
            ? { foe: 'hurt', dx: 4 }
            : u < 2.3
              ? { foe: 'hurt', dx: 4, dy: 2 + Math.round(Math.sin(u * 4)) }
              : {},
      ],
      tiembla: entre(u, T0, 0.5) ? 5 : 0,
    }),
    fx: (c) => [golpe('morado', c.s.e[0]! - 6, cabeza(c.e[0]!) + 7, c.u, T0, true)],
    encima: (c) => {
      const f = c.de('azul');
      const y = c.de('amarillo');
      const X = c.s.e[0]! + 4;
      const k = ventana(c.u, 0.34, 2.45, 0.25);
      // Cae la noche, pero solo encima de él.
      if (k > 0) {
        for (let v = -52; v <= 4; v++)
          for (let w = -32; w <= 32; w++) {
            const d = Math.hypot(w / 32, (v + 22) / 30);
            if (d < 1)
              velo(
                c.b,
                X + w,
                c.floor + v,
                col('#18204c'),
                k * 0.55 * (d > 0.85 ? (1 - d) * 6 : 1),
              );
          }
        for (let i = 0; i < 12; i++) {
          const x = X + (h(6, i) - 0.5) * 52;
          const Y = c.floor - 48 + h(6, i + 20) * 24;
          if (Math.sin(c.u * 5 + i * 2) > -0.3) {
            dith(c.b, x, Y, tono(y, 0), k * 1.3);
            if (i % 3 === 0)
              for (const [a, b2] of [
                [1, 0],
                [-1, 0],
                [0, 1],
                [0, -1],
              ] as const)
                dith(c.b, x + a, Y + b2, tono(y, 1.6), k);
          }
        }
        // La luna, con gorro de dormir.
        const MY = c.floor - 50 + 4 * (1 - out((c.u - 0.34) * 2));
        for (let v = -8; v <= 8; v++)
          for (let w = -8; w <= 8; w++)
            if (Math.hypot(v, w) < 8.4 && Math.hypot(v + 2, w - 4) > 7)
              dith(c.b, X - 14 + w, MY + 8 + v, tono(y, w < -4 ? 0 : 1), k * 1.4);
        // Zzz.
        for (let i = 0; i < 3; i++) {
          const q = ((c.u - 0.5) * 0.7 + i / 3) % 1;
          if (c.u < 0.6) continue;
          const S = 3 + Math.round(q * 3);
          const zx = c.e[0]!.x - 6 + q * 16 + Math.sin(q * 6) * 3;
          const zy = cabeza(c.e[0]!) - 2 - q * 20;
          for (let d = 0; d <= S; d++) {
            dith(c.b, zx + d, zy, tono(f, 0), k * (1.5 - q));
            dith(c.b, zx + d, zy + S, tono(f, 0), k * (1.5 - q));
            dith(c.b, zx + S - d, zy + d, tono(f, 0), k * (1.5 - q));
          }
        }
      }
      const t = c.u - T0;
      if (t > 0 && t < 0.35) {
        estrella(c.b, y, c.s.e[0]! - 6, c.floor - 26, 30 * (1 - t * 2.8), 3);
        for (let i = 0; i < 7; i++) {
          const an = i * 0.9;
          estrella(
            c.b,
            y,
            c.s.e[0]! - 6 + Math.cos(an) * t * 96,
            c.floor - 26 + Math.sin(an) * t * 74,
            6 * (1 - t * 2),
            1.4,
          );
        }
      }
    },
  },
  libro_de_la_deuda: {
    cls: 'mago',
    mano: libro('libro_de_la_deuda'),
    color: 'rojo',
    dura: 2.5,
    malos: [trol(0.66)],
    accion: (u) => ({
      h: { pose: u < 0.3 ? 'up' : u < 1 ? 'thrust' : u < 1.6 ? 'up' : 'ready' },
      e: [u > 0.35 && u < 1.3 ? { foe: 'hurt', dx: u < 0.6 ? 3 : 0 } : tocado(u, 1.3, 14, 0.9)],
      tiembla: entre(u, 1.3, 1.6) ? 6 : 0,
    }),
    fx: (c) => [
      golpe('rojo', c.s.e[0]! - 4, c.floor - 16, c.u, 0.35),
      golpe('rojo', c.s.e[0]!, c.floor - 18, c.u, 1.3, true, 5),
    ],
    encima: (c) => {
      const f = c.de('rojo');
      const X = c.e[0]!.x;
      const x0 = c.h.x + 14;
      // Un pergamino larguísimo sale del libro y lo envuelve.
      const p = tramo(c.u, 0.05, 0.4);
      const k = ventana(c.u, 0.05, 1.45, 0.1);
      const y0 = c.h.feet - 18;
      const Yde = (q: number) => y0 - Math.sin(q * Math.PI) * 16 + Math.sin(q * 9 - c.u * 9) * 2.4;
      if (k > 0) {
        for (let x = x0; x < x0 + (X - 16 - x0) * p; x++) {
          const q = (x - x0) / (X - 16 - x0);
          for (let v = -3; v <= 3; v++)
            dith(
              c.b,
              x,
              Yde(q) + v,
              col(
                Math.abs(v) === 3
                  ? '#c8a878'
                  : Math.abs(v) < 2 && h(Math.floor(x / 2), v) > 0.55
                    ? P.brick
                    : '#f4e4c0',
              ),
              k * 1.3,
            );
        }
        for (let j = 0; j < 3; j++) {
          const q = clamp01((c.u - 0.38 - j * 0.1) * 5);
          const Y = c.floor - 10 - j * 9;
          const rx = (17 - j * 1.5) * (1 - 0.15 * tramo(c.u, 1, 1.3));
          for (let g = 0; g < 360 * q; g += 2) {
            const an = ((g + 180) * Math.PI) / 180;
            if (Math.sin(an) < -0.1) continue;
            for (let v = -2; v <= 2; v++)
              dith(
                c.b,
                X + Math.cos(an) * rx,
                Y + Math.sin(an) * 4 + v,
                col(Math.abs(v) === 2 ? '#c8a878' : h(g, v) > 0.6 ? P.brick : '#f4e4c0'),
                k * 1.3,
              );
          }
        }
        // La cuenta sube.
        const n = Math.min(9, Math.floor((c.u - 0.45) * 11));
        for (let i = 0; i < n; i++)
          for (let v = 0; v < 7; v++)
            dith(
              c.b,
              X - 13 + i * 3 - (i % 5 === 4 ? v * 1.9 - 1 : 0),
              cabeza(c.e[0]!) - 13 + v,
              tono(f, v < 2 ? 0 : 1),
              k * 1.4,
            );
      }
      // Y el sello: cobrado.
      const t = c.u - 1.3;
      if (c.u > 1.12 && t < 0.6) {
        const S = t < 0 ? 1 + -t * 7 : 1;
        const q = t < 0 ? clamp01((0.18 + t) * 7) : 1.4 - t * 2;
        for (let g = 0; g < 360; g += 3) {
          const an = (g * Math.PI) / 180;
          for (const r of [17, 14])
            for (let e = 0; e < 2; e++)
              dith(
                c.b,
                X + Math.cos(an) * (r + e) * S,
                c.floor - 18 + Math.sin(an) * (r + e) * S,
                tono(f, 1 + e),
                q,
              );
        }
        for (let d = -8; d <= 8; d++)
          for (let e = -1; e <= 1; e++) {
            dith(c.b, X + d * S, c.floor - 18 + (d * 0.7 + e) * S, tono(f, 1), q);
            dith(c.b, X + d * S, c.floor - 18 - (d * 0.7 + e) * S, tono(f, 1), q);
          }
      }
      if (t > 0 && t < 0.4) {
        fogonazo(c.b, f, X, c.floor - 18, 16, 40 * (1 - t * 2.5), 0.2);
        aroDePie(c.b, f, X, c.floor - 18, 16 + t * 100, 1.3 - t * 3);
      }
      for (let i = 0; i < 20; i++)
        if (t > 0 && t < 1)
          for (let d = 0; d < 3; d++)
            dith(
              c.b,
              X + (h(9, i) - 0.5) * 30 + (h(9, i + 30) - 0.5) * 80 * t + d,
              c.floor - 18 + (h(9, i + 60) - 0.7) * 44 * t + 40 * t * t,
              col(i % 3 ? '#f4e4c0' : P.brick),
              1.4 - t * 1.4,
            );
    },
    luz: (c) =>
      luzEn(c.s.e[0]!, c.floor - 18, '#ff8a6a', 62, c.u < 1.3 ? 0.3 : 1.3 - (c.u - 1.3) * 1.6),
  },
  el_espeton: {
    cls: 'guerrero',
    mano: lanza('el_espeton'),
    color: 'naranja',
    dura: 2,
    malos: [saq(0.58), bicho('trasgo', 0.66), bicho('esqueleto', 0.74)],
    accion: (u, s) => ({
      h: {
        dx:
          vaYVuelve(u, 0, 0.26, 1.1, 1.4, s.e[0]! - s.h - CONTACTO - 10) +
          Math.round(8 * Math.sin(Math.PI * tramo(u, 0.24, 0.5))),
        pose: u < 0.22 ? 'windup' : u < 0.8 ? 'strike' : 'ready',
      },
      e: [0.3, 0.35, 0.4].map((t, i) => tocado(u, t, 8 + i * 2, 1)),
      tiembla: entre(u, 0.3, 0.56) ? 5 : 0,
    }),
    fx: (c) =>
      [0.3, 0.35, 0.4].map((t, i) => golpe('naranja', c.s.e[i]!, c.floor - 14, c.u, t, i === 2, i)),
    encima: (c) => {
      const f = c.de('naranja');
      const x0 = c.h.x + 14;
      const Y = c.floor - 14;
      const t = c.u - 0.26;
      if (t > 0) {
        // Un chorro de brasa a lo largo de toda la fila.
        const X = x0 + (262 - x0) * out(t * 6);
        const k = 1.5 - t * 2;
        for (let x = x0; x < X && k > 0; x++) {
          const q = (x - x0) / 120;
          const g = (4 + 2 * Math.sin(x * 0.4 - c.u * 40)) * (1 - t * 1.2) * (0.5 + q * 0.6);
          for (let e = -g; e <= g; e++) dith(c.b, x, Y + e, tono(f, Math.abs(e) * 0.7 + t * 3), k);
        }
        c.s.e.forEach((x, i) => {
          const q = c.u - 0.3 - i * 0.05;
          if (q > 0 && q < 0.5)
            for (let j = 0; j < 2; j++)
              aroDePie(c.b, f, x + 4, Y, 6 + i * 2 + q * 50 - j * 5, 1.3 - q * 2.4);
          estallidoDeFuego(c.b, { ...f, seed: i + 2 }, x + 2, Y, 11 + i * 2, q);
          hoguera(c.b, { ...f, seed: i + 5 }, x + 5, 8, 11 * ventana(c.u, 0.6, 1.85, 0.25));
        });
        chispas(c.b, f, c.s.e[2]!, Y, t - 0.14, 26, 60);
      }
    },
    luz: (c) =>
      luzEn(c.s.e[1]!, c.floor - 12, '#ffc24a', 96, c.u < 0.26 ? 0.1 : 1.4 - (c.u - 0.26) * 0.9),
  },
};

/** Lo que hace cada reliquia. */
export const RELIQUIAS_NUEVAS: Record<string, Muestra> = {
  delantal: {
    cls: 'guerrero',
    mano: 'espada',
    color: 'amarillo',
    dura: 2.2,
    malos: [saq(0.6)],
    accion: (u, s) => {
      const d = s.e[0]! - s.h - CONTACTO + 6;
      return {
        h:
          u < 0.3
            ? {}
            : u < 0.6
              ? { dx: -5 }
              : { pose: u < 1.4 ? 'up' : 'ready', dx: -Math.round(5 * (1 - tramo(u, 0.6, 0.8))) },
        e: [
          u < 0.3
            ? { foe: 'strike', u: 0.3, dx: -Math.round(d * tramo(u, 0, 0.3)) }
            : u < 0.6
              ? { foe: 'strike', u: 0.9, dx: -d }
              : u < 1.2
                ? { foe: 'hurt', dx: -Math.round(d * (1 - suave(tramo(u, 0.6, 0.85)))) }
                : {},
        ],
        tiembla: entre(u, 0.3, 0.44) ? 3 : entre(u, 0.6, 0.75) ? 2 : 0,
      };
    },
    fx: (c) => [golpe('rojo', c.s.h + 8, c.floor - 14, c.u, 0.3, true)],
    encima: (c) => {
      const f = c.de('amarillo');
      const X = c.h.x;
      const k = ventana(c.u, 0.5, 2.1, 0.15);
      if (k <= 0) return;
      // El delantal, de luz, se le ata delante; y se seca las manos.
      const a = out((c.u - 0.5) * 3);
      for (let v = 0; v < 20 * a; v++) {
        const w = v < 6 ? 4 : 7 + (v - 6) * 0.22;
        const on = Math.sin(v * 0.4 + c.u * 8) * (v / 20) * 1.6;
        for (let e = -w; e <= w; e++)
          dith(
            c.b,
            X + 1 + e + on,
            c.h.feet - 19 + v,
            tono(
              f,
              Math.abs(e) > w - 1.2 || v > 18
                ? 0.2
                : v === 11
                  ? 1.4
                  : 1 + (Math.abs(e) % 3 === 0 ? 0.8 : 0),
            ),
            k * (Math.abs(e) > w - 1.2 ? 1.2 : 0.55),
          );
      }
      if (c.u < 0.95) {
        estrella(c.b, f, X, c.floor - 14, 30 * (1 - (c.u - 0.5) * 2.2), 3);
        aroDePie(c.b, f, X, c.floor - 14, 10 + (c.u - 0.5) * 70, 1.3 - (c.u - 0.5) * 3);
      }
      for (let i = 0; i < 5; i++) {
        const q = (c.u * 0.9 + i / 5) % 1;
        corazon(c.b, X - 12 + i * 6, c.floor - 12 - q * 26, k * (1.4 - q * 1.3));
      }
      destellos(c.b, f, X, c.floor - 2, 30, 34, 8, c.u, k);
    },
    luz: (c) => luzEn(c.h.x, c.floor - 14, '#fee761', 60, ventana(c.u, 0.5, 2)),
  },
  farol_del_sereno: {
    cls: 'explorador',
    mano: 'arco',
    color: 'amarillo',
    dura: 2.4,
    malos: [saq(0.67)],
    accion: (u) => ({
      h: { pose: u < 1.6 ? 'thrust' : 'ready', sinArma: u < 1.6 },
      e: [
        u < 0.55
          ? { oculto: true }
          : u < 1.9
            ? { foe: 'hurt', dx: Math.round(6 * tramo(u, 0.55, 0.75)) }
            : {},
      ],
      tiembla: entre(u, 0.55, 0.66) ? 2 : 0,
    }),
    fx: (c) => (c.u > 0.7 ? estado(c, 'aturdido', c.e[0]!, 0.7) : []),
    encima: (c) => {
      const f = c.de('amarillo');
      const x0 = c.h.x + 14;
      const y0 = c.h.feet - 15;
      const k = ventana(c.u, 0, 1.75, 0.12);
      // Escondido: solo los ojos.
      const e = c.e[0]!;
      if (c.u < 0.55)
        for (const d of [-5, -2])
          for (let w = 0; w < 2; w++) dith(c.b, e.x + d + w, cabeza(e) + 8, col(P.red), 1);
      if (c.u < 0.6) bocanadas(c.b, e.x, c.floor - 10, 0.3 + c.u * 0.8, 16, SOMBRA3, 9, 3, 3);
      if (k <= 0) return;
      // El haz barre de arriba abajo y se para en él.
      const an = -0.75 + 0.75 * suave(tramo(c.u, 0.05, 0.5));
      const L = 118;
      for (let d = 4; d < L; d++) {
        const w = d * 0.2;
        for (let j = -w; j <= w; j += 1) {
          const x = x0 + Math.cos(an) * d - Math.sin(an) * j;
          const y = y0 + Math.sin(an) * d + Math.cos(an) * j;
          if (y > c.floor + 6) continue;
          velo(
            c.b,
            x,
            y,
            col(Math.abs(j) > w - 1.4 ? '#ffe9a0' : '#fff6d0'),
            k * (0.42 - (d / L) * 0.24) * (Math.abs(j) > w - 1.4 ? 1.5 : 1),
          );
        }
      }
      pon(c.b, iconoNuevo('farol_del_sereno'), x0 - 1, y0 + 2);
      estrella(c.b, f, x0 - 1, y0 + 3, 7 + Math.sin(c.u * 22), 1.6);
      if (c.u > 0.55) {
        contorno(c.b, e, f, ventana(c.u, 0.55, 1.8));
        if (c.u < 0.8) estrella(c.b, f, e.x - 4, cabeza(e) + 7, 20 * (1 - (c.u - 0.55) * 3.6), 2.4);
      }
    },
    luz: (c) => luzEn(c.h.x + 40, c.floor - 16, '#fee761', 100, ventana(c.u, 0, 1.8) * 0.9),
  },
  cuerno_ultima_llamada: {
    cls: 'guerrero',
    mano: 'hacha',
    color: 'rojo',
    dura: 2.6,
    x: 0.42,
    aliados: [
      { cls: 'picaro', x: 0.52, mano: 'daga' },
      { cls: 'mago', x: 0.31, mano: 'baston' },
    ],
    malos: [trol(0.72)],
    accion: (u) => ({
      h: { pose: u > 0.5 && u < 1.6 ? 'up' : 'ready', sinArma: entre(u, 0.5, 1.6) },
      a: [
        u < 0.15
          ? {}
          : {
              pose: 'windup',
              dy: Math.round(3 * tramo(u, 0.15, 0.45)),
              vuelta: -Math.round(82 * suave(tramo(u, 0.15, 0.45))),
            },
        u > 1.1 && u < 2.3 ? { pose: 'up' } : {},
      ],
      tiembla: entre(u, 0.65, 1.5) ? 3 : 0,
    }),
    fx: (c) => [golpe('rojo', c.s.a[0]! + 5, c.floor - 13, c.u, 0.08, true)],
    encima: (c) => {
      const f = c.de('rojo');
      const x0 = c.h.x + 8;
      const y0 = c.h.feet - 22;
      if (entre(c.u, 0.5, 1.6)) pon(c.b, iconoNuevo('cuerno_ultima_llamada'), x0 + 4, y0, -8);
      // El cuernazo.
      for (let i = 0; i < 7; i++) {
        const q = (c.u - 0.65 - i * 0.13) / 0.6;
        if (q < 0 || q > 1) continue;
        const r = 7 + q * 100;
        for (let g = -62; g <= 28; g += 1.5) {
          const an = (g * Math.PI) / 180;
          for (let e = 0; e < 2; e++)
            dith(
              c.b,
              x0 + 10 + Math.cos(an) * (r - e),
              y0 - 3 + Math.sin(an) * (r - e) * 0.8,
              tono(i % 2 ? f : c.de('amarillo'), e * 1.5),
              1.3 - q * 1.35,
            );
        }
      }
      // Los que quedan en pie, encendidos.
      for (const a of [c.h, c.a[1]!]) {
        const k = ventana(c.u, 1, 2.5, 0.2);
        contorno(c.b, a, f, k * 1.2);
        for (let i = 0; i < 9; i++) {
          const q = (c.u * 1.5 + h(a.x, i)) % 1;
          const x = a.x + (h(a.x, i + 20) - 0.5) * 20;
          for (let v = 0; v < 6; v++)
            dith(
              c.b,
              x + Math.sin(q * 6 + v) * 0.8,
              c.floor - 4 - q * 30 - v,
              tono(f, v / 2),
              k * (1.3 - q),
            );
        }
      }
    },
    luz: (c) => luzEn(c.h.x, c.floor - 18, '#ff8a6a', 74, ventana(c.u, 0.6, 2.4) * 0.8),
  },
  dados_de_hueso: {
    cls: 'picaro',
    mano: 'daga',
    color: 'morado',
    dura: 2.3,
    malos: [saq(0.64)],
    accion: (u, s) => {
      const d = s.e[0]! - s.h - CONTACTO;
      return {
        h: {
          dx: vaYVuelve(u, 0, 0.22, 1.6, 1.9, d),
          pose:
            u < 0.2 ? 'windup' : u < 0.45 ? 'strike' : u < 1 ? 'up' : u < 1.4 ? 'strike' : 'ready',
          sinArma: entre(u, 0.5, 0.95),
        },
        e: [entre(u, 0.22, 0.5) ? { dx: 9, dy: -2 } : tocado(u, 1.05, 12, 0.9)],
        tiembla: entre(u, 1.05, 1.3) ? 5 : 0,
      };
    },
    fx: (c) => [golpe('morado', c.s.e[0]! - 3, c.floor - 14, c.u, 1.05, true)],
    encima: (c) => {
      const f = c.de('morado');
      const X = c.h.x + 2;
      // Falla… y los dados dicen que no: otra vez.
      if (entre(c.u, 0.22, 0.45))
        for (let d = 0; d < 20; d++)
          dith(c.b, c.s.e[0]! - 12 + d, c.floor - 20 + d * 0.7, col(P.fog), 1 - (c.u - 0.22) * 4);
      const k = ventana(c.u, 0.4, 1.3, 0.08);
      if (k > 0)
        for (const i of [0, 1]) {
          const t = clamp01((c.u - 0.42) / 0.4);
          const x = X - 7 + i * 15;
          const y = c.h.feet - 34 - Math.sin(t * Math.PI) * 16;
          const cara = t < 1 ? Math.floor(c.u * 24 + i * 3) % 6 : 5;
          pon(c.b, DADO[cara]!, x, y, t < 1 ? t * 720 * (i ? 1 : -1) : 0);
          if (t >= 1) {
            aroDePie(c.b, f, x, y, 8 + Math.sin(c.u * 20), k);
            estrella(c.b, f, x, y, 15 * clamp01(1 - (c.u - 0.82) * 4), 2);
          }
        }
      const t = c.u - 1.05;
      if (t > 0 && t < 0.4) {
        fogonazo(c.b, f, c.s.e[0]! - 3, c.floor - 14, 16, 34 * (1 - t * 2.6), 0.2);
        for (let i = 0; i < 2; i++)
          aroDePie(c.b, f, c.s.e[0]! - 3, c.floor - 14, 8 + t * 84 - i * 6, 1.3 - t * 3);
      }
      gotas(c.b, c.de('rojo'), c.s.e[0]! - 3, c.floor - 14, t, 18, {
        an: 0.8,
        abre: 0.8,
        v: 34,
        mas: 40,
      });
      chispas(c.b, f, c.s.e[0]! - 3, c.floor - 14, t, 20, 50);
    },
    luz: (c) =>
      luzEn(
        c.u < 1 ? c.h.x : c.s.e[0]!,
        c.floor - 22,
        '#d08cf0',
        56,
        c.u < 0.4 ? 0 : c.u < 1 ? 0.6 : 1.3 - (c.u - 1.05) * 1.5,
      ),
  },
  jarra_sin_fondo: {
    cls: 'guerrero',
    mano: 'maza',
    color: 'amarillo',
    dura: 2.5,
    malos: [trol(0.69)],
    accion: (u) => ({
      h: { pose: u < 1.1 ? 'up' : u < 1.5 ? 'up' : 'ready', sinArma: u < 1.3 },
      tiembla: entre(u, 1.1, 1.25) ? 1 : 0,
    }),
    encima: (c) => {
      const f = c.de('amarillo');
      const X = c.h.x + 5;
      const Y = cabeza(c.h) + 2;
      if (c.u < 1.25)
        pon(
          c.b,
          iconoNuevo('jarra_sin_fondo'),
          X + 6,
          Y - 1 - Math.round(4 * Math.sin(Math.PI * tramo(c.u, 0, 0.3))),
          -50 * suave(tramo(c.u, 0.1, 0.35)),
        );
      // Del fondo, que no lo tiene, sale un remolino.
      const k = ventana(c.u, 0.2, 1.3, 0.12);
      if (k > 0)
        for (let i = 0; i < 90; i++) {
          const q = ((i / 90) * 1.4 + c.u * 0.9) % 1;
          const an = q * 15 - c.u * 8;
          const r = 1 + q * 20;
          dith(
            c.b,
            X + 13 + Math.cos(an) * r + q * 4,
            Y - 8 - q * 18 + Math.sin(an) * r * 0.35,
            tono(i % 3 ? f : c.de('morado'), q * 3),
            k * (1.3 - q),
          );
        }
      for (let i = 0; i < 5; i++) {
        const t = c.u - 0.35 - i * 0.16;
        if (t > 0 && t < 0.4)
          for (let v = 0; v < 2; v++) dith(c.b, X + 2 - t * 8, Y + 4 + t * 34 + v, tono(f, 1), 1);
      }
      const z = ventana(c.u, 1.1, 2.4, 0.15);
      contorno(c.b, c.h, f, z);
      motas(c.b, f, c.h.x, c.u, z, 12);
      for (let i = 0; i < 4; i++) {
        const q = (c.u * 0.9 + i / 4) % 1;
        corazon(c.b, c.h.x - 10 + i * 7, c.floor - 14 - q * 26, z * (1.4 - q * 1.3));
      }
      // Eructo.
      if (entre(c.u, 1.1, 1.7))
        bocanadas(c.b, c.h.x + 9, Y + 4, (c.u - 1.1) / 0.6, 6, HUMO, 7, 2, 4);
    },
    luz: (c) => luzEn(c.h.x + 6, c.floor - 22, '#fee761', 52, ventana(c.u, 0.2, 2.3) * 0.7),
  },
  botas_vuelven_solas: {
    cls: 'picaro',
    mano: 'daga',
    color: 'azul',
    dura: 2.3,
    malos: [trol(0.66)],
    accion: (u, s) => {
      const d = s.e[0]! - s.h - 42;
      // Un tambaleo que esquiva de milagro.
      const pasos = [
        [0, 0],
        [0.18, -9],
        [0.34, 7],
        [0.5, -14],
        [0.7, -4],
        [0.95, -10],
        [1.2, 0],
      ] as const;
      let dx = 0;
      for (let i = 0; i < pasos.length - 1; i++) {
        const [t0, x0] = pasos[i]!;
        const [t1, x1] = pasos[i + 1]!;
        if (entre(u, t0, t1)) dx = x0 + (x1 - x0) * suave(tramo(u, t0, t1));
      }
      return {
        h: {
          dx: Math.round(dx),
          dy: u < 1.2 ? -Math.round(Math.abs(Math.sin(u * 17)) * 4) : 0,
          vuelta: u < 1.2 ? Math.round(Math.sin(u * 13) * 22) : 0,
        },
        e: [
          u < 0.25
            ? { foe: 'windup', u: u * 4 }
            : u < 0.95
              ? { foe: 'strike', u: 0.3 + u * 0.6, dx: -Math.round(d * tramo(u, 0.25, 0.42)) }
              : { dx: -Math.round(d * (1 - suave(tramo(u, 1, 1.4)))) },
        ],
        tiembla: entre(u, 0.45, 0.6) ? 4 : 0,
      };
    },
    fx: (c) => [polvo(c, c.s.h + 16, 0.46, 34, 0.7)],
    encima: (c) => {
      const f = c.de('azul');
      // Las huellas, en zigzag.
      const k = ventana(c.u, 0.1, 2.1, 0.2);
      [-2, -11, 5, -16, -6, -12, -1].forEach((d, i) => {
        if (c.u < i * 0.17) return;
        for (let w = 0; w < 4; w++)
          for (let v = 0; v < 2; v++)
            dith(
              c.b,
              c.s.h + d + w,
              c.floor + 2 + (i % 2) * 3 + v,
              tono(f, 1 + v),
              k * (1.3 - Math.max(0, c.u - i * 0.17) * 0.6),
            );
      });
      if (c.u < 1.2)
        for (const s of [-1, 1])
          for (let d = 0; d < 7; d++)
            dith(
              c.b,
              c.h.x + s * 3 - d,
              c.h.feet - 3 - Math.sin((d / 7) * 2.6) * (3 + 2 * Math.sin(c.u * 40)),
              tono(f, d / 3),
              1.2,
            );
      // Burbujas de la última ronda.
      for (let i = 0; i < 7; i++) {
        const q = (c.u * 0.9 + i / 7) % 1;
        const x = c.h.x + (h(5, i) - 0.5) * 16 + Math.sin(q * 8 + i) * 3;
        const y = cabeza(c.h) + 4 - q * 22;
        const r = 1 + h(5, i + 9) * 1.8;
        for (let g = 0; g < 360; g += 40)
          dith(
            c.b,
            x + Math.cos(g) * r,
            y + Math.sin(g) * r,
            tono(c.de('amarillo'), 1),
            ventana(c.u, 0, 1.9) * (1.3 - q),
          );
      }
    },
  },
};
/** Las armas nuevas y las legendarias, como se llevan en la mano. */
export const EN_MANO = { lanza, ballesta, libro };
export const EQUIPO: Record<string, Muestra> = { ...ARMAS, ...LEGENDARIAS, ...RELIQUIAS_NUEVAS };
