/** Muestras del explorador: Arquero, Trampero y la rama nueva, Montero. */
import {
  aroDePie,
  destellos,
  estrella,
  flechaDeLuz,
  fogonazo,
  gotas,
  h,
  mira,
  out,
  tono,
  velo,
} from '../piezas-fx';
import { clamp01, col, dith, dot, type Spr } from '../vfx-util';
import {
  CONTACTO,
  P,
  PEGA,
  TIERRA3,
  aro,
  bicho,
  bocanadas,
  cabeza,
  charco,
  chispas,
  contorno,
  embiste,
  entre,
  estado,
  golpe,
  linea,
  luzEn,
  onda,
  pecho,
  polvo,
  pon,
  saq,
  suave,
  suelta,
  tocado,
  tramo,
  trol,
  ventana,
} from './comun';
import { HALCON, JAMON, plumas, red } from './cosas';
import type { Cuadro, Muestra } from './escena';

/** El pañuelo rojo del lobo de la casa: que no se confunda con los del bosque. */
function panuelo(c: Cuadro, s: Spr): void {
  const m = s.left ? -1 : 1;
  for (let v = 0; v < 5; v++)
    for (let w = -2 + v * 0.5; w <= 2 - v * 0.3; w++)
      dot(c.b, s.x + m * (9 + w), s.feet - 15 + v, col(w < 0 ? P.wine : P.red));
}
/** El halcón en `x, y`, volando a `deg` (0, recto a la derecha); en picado, alas plegadas. */
function halcon(c: Cuadro, x: number, y: number, deg = 0, picado = false, left = false): void {
  pon(c.b, picado ? HALCON[2]! : HALCON[Math.floor(c.u * 11) % 2]!, x, y, deg, left);
}
/** Tres arañazos de luz (`t`, en s). */
function zarpa(c: Cuadro, x: number, y: number, t: number, s: number): void {
  if (t < 0 || t > 0.3) return;
  const f = c.de('naranja');
  const L = clamp01(t / 0.07);
  for (let q = -1; q <= 1; q++)
    for (let z = 0; z < L; z += 0.03) {
      const w = 1.8 * Math.sin(Math.PI * z) * (1 - t * 2.4);
      for (let e = -w; e <= w; e++)
        dith(
          c.b,
          x + s * (q * 6 - 7 + z * 14) + e,
          y - 10 + z * 21,
          tono(f, Math.abs(e) * 1.3),
          1.5 - t * 4,
        );
    }
}
/** Un cepo en el suelo: abierto (`a` = 1) o cerrado (0). */
function cepo(c: Cuadro, x: number, a: number, k: number): void {
  for (const s of [-1, 1])
    for (let d = 0; d <= 8; d++) {
      const an = (1 - a) * 1.35;
      const X = x + s * (1 + Math.cos(an) * (8 - d * 0.1)) * (d / 8);
      const Y = c.floor + 1 - Math.sin(an) * d;
      dith(c.b, X, Y, col(P.mist), k);
      dith(c.b, X, Y + 1, col(P.slate), k);
      if (d % 2) dith(c.b, X - s * (1 - a), Y - 1 - a, col(P.white), k);
    }
}

export const EXPLORADOR: Record<string, Muestra> = {
  // ---------------- Arquero ----------------
  ensartar: {
    cls: 'explorador',
    mano: 'arco',
    color: 'naranja',
    aviso: 'medio',
    dura: 1.5,
    malos: [saq(0.55), bicho('trasgo', 0.64), bicho('esqueleto', 0.73)],
    carga: () => ({ pose: 'windup' }),
    accion: (u) => ({
      h: { pose: u < 0.5 ? 'strike' : 'ready', dx: u < 0.12 ? -3 : 0 },
      e: [0.05, 0.09, 0.13].map((t, i) => tocado(u, t, 6 + i * 4, 0.7)),
      tiembla: u < 0.25 ? 3 : 0,
    }),
    fx: (c) =>
      [0.05, 0.09, 0.13].map((t, i) =>
        golpe('naranja', c.s.e[i]!, c.floor - 14, c.u, t, i === 2, i),
      ),
    encima: (c) => {
      const f = c.de('naranja');
      const x0 = c.h.x + 10;
      const Y = c.floor - 15;
      const x1 = 262;
      const p = clamp01(c.u / 0.14);
      // Una sola flecha que los cose a todos: la línea se queda ardiendo en el aire.
      const X = x0 + (x1 - x0) * p;
      const k = 1.3 - c.u * 1.5;
      if (k > 0) {
        for (let x = x0; x < X; x++) {
          const g = 1.8 * clamp01(k) * (0.6 + 0.4 * ((x - x0) / (x1 - x0)));
          for (let e = -g; e <= g; e++)
            dith(c.b, x, Y + e, tono(f, Math.abs(e) * 1.2 + c.u * 3), k);
          if (h(7, x) > 0.8) dith(c.b, x, Y + (h(8, x) - 0.5) * 22 * out(c.u * 2), tono(f, 2), k);
        }
        if (p < 1) flechaDeLuz(c.b, f, X, Y, 1, 0, 40);
        if (c.u < 0.2) fogonazo(c.b, f, x0 + 2, Y, 9, 16 * (1 - c.u * 4), 0.3);
      }
      c.s.e.forEach((x, i) => {
        const t = c.u - 0.05 - i * 0.04;
        if (t <= 0) return;
        // Cada uno al que atraviesa deja un aro, cada vez mayor.
        if (t < 0.45) aroDePie(c.b, f, x + 8, Y, 7 + i * 4 + t * 26, 1.2 - t * 2.4);
        gotas(c.b, { ...f, seed: i + 2 }, x + 4, Y, t, 9, { an: 0.4, abre: 0.6, v: 30, mas: 40 });
      });
    },
    luz: (c) => luzEn(c.s.e[1]!, c.floor - 14, '#ffc24a', 90, 1.3 - c.u * 1.6),
  },

  vaciar_el_carcaj: {
    cls: 'explorador',
    mano: 'arco',
    color: 'naranja',
    aviso: 'lento',
    dura: 2.9,
    malos: [trol(0.69)],
    accion: (u) => {
      const ts = TIROS;
      const i = ts.filter((t) => u >= t).length - 1;
      const t = i < 0 ? 9 : u - ts[i]!;
      return {
        h: { pose: u > 2.35 ? 'ready' : t < 0.07 ? 'strike' : 'windup', dx: t < 0.05 ? -2 : 0 },
        e: [
          u > 0.1 && u < 2.6
            ? { foe: 'hurt', dx: Math.round(tramo(u, 0, 2.1) * 9) + (t < 0.08 ? 2 : 0) }
            : {},
        ],
        tiembla: u > 2.02 && u < 2.3 ? 5 : t < 0.05 ? 1 : 0,
      };
    },
    fx: (c) =>
      TIROS.map((t, i) =>
        golpe(
          'naranja',
          c.s.e[0]! - 6 + (i % 4) * 4,
          c.floor - 12 - ((i * 7) % 18),
          c.u,
          t + 0.07,
          i === TIROS.length - 1,
          i,
        ),
      ),
    encima: (c) => {
      const f = c.de('naranja');
      const x0 = c.h.x + 9;
      const k = ventana(c.u, 0, 2.3, 0.2);
      // Canaliza: el aro a sus pies se enciende con cada flecha.
      aro(c.b, f, c.h.x, 13, k, 1);
      TIROS.forEach((t, i) => {
        const q = (c.u - t) / 0.1;
        const fin = i === TIROS.length - 1;
        const y1 = c.floor - 12 - ((i * 7) % 18);
        const y0 = c.floor - 15 - (i % 3);
        const X1 = c.s.e[0]! - 2 + (i % 4) * 4;
        if (q >= 0 && q < 1) {
          const n = Math.hypot(X1 - x0, y1 - y0);
          flechaDeLuz(
            c.b,
            { ...f, seed: i },
            x0 + (X1 - x0) * q,
            y0 + (y1 - y0) * q,
            (X1 - x0) / n,
            (y1 - y0) / n,
            14 + i * 4,
          );
          if (q < 0.5) fogonazo(c.b, f, x0 + 3, y0, 7, 5 + i, i);
        } else if (q >= 1 && c.u < 2.75) {
          // Las flechas se quedan clavadas.
          const ex = c.e[0]!.x - 3 + (i % 4) * 4;
          const an = 2.9 + (h(5, i) - 0.5) * 0.5;
          for (let d = 0; d < 8; d++)
            dith(
              c.b,
              ex + Math.cos(an) * d,
              y1 - Math.sin(an) * d * 0.9,
              d > 5 ? tono(f, d - 6) : col(P.sand),
              ventana(c.u, t, 2.75, 0.1) * 1.2,
            );
        }
        if (fin && q > 0.8) {
          const z = c.u - t - 0.08;
          if (z < 0.4) {
            fogonazo(c.b, f, X1, y1, 16, 40 * (1 - z * 2.4), 0.2);
            for (let j = 0; j < 2; j++) aroDePie(c.b, f, X1, y1, 10 + z * 110 - j * 7, 1.3 - z * 3);
          }
          chispas(c.b, f, X1, y1, z, 30, 60);
        }
      });
    },
    luz: (c) =>
      luzEn(
        c.s.e[0]!,
        c.floor - 16,
        '#ffc24a',
        80,
        c.u < 2
          ? 0.25 + 0.3 * tramo(c.u, 0, 2) + 0.2 * (Math.floor(c.u * 14) % 2)
          : 1.4 - (c.u - 2) * 1.8,
      ),
  },

  flecha_contra_flecha: {
    cls: 'explorador',
    mano: 'arco',
    color: 'naranja',
    para: { color: 'naranja' },
    dura: 1.2,
    malos: [bicho('esqueleto', 0.7)],
    accion: (u) => ({
      h: {
        pose: u < 0.1 ? 'windup' : u < 0.55 ? 'strike' : 'ready',
        dx: entre(u, 0.1, 0.16) ? -2 : 0,
      },
      e: [suelta(u)],
      tiembla: entre(u, PEGA, 0.37) ? 2 : 0,
    }),
    encima: (c) => {
      const f = c.de('naranja');
      const r = c.de('rojo');
      const Y = c.floor - 16;
      const x0 = c.h.x + 10;
      const x1 = c.s.e[0]! - 10;
      const X = (x0 + x1) / 2 - 2;
      if (c.u < PEGA) {
        const z = c.u / PEGA;
        flechaDeLuz(c.b, r, x1 + (X - x1) * z, Y, -1, 0, 18);
        if (c.u > 0.1) flechaDeLuz(c.b, f, x0 + (X - x0) * tramo(c.u, 0.1, PEGA), Y, 1, 0, 26);
      }
      const t = c.u - PEGA;
      if (t < 0) return;
      // Punta contra punta: la suya se parte en dos a lo largo y las dos mitades caen girando.
      if (t < 0.3) {
        fogonazo(c.b, f, X, Y, 14, 26 * (1 - t * 3), 0.25);
        estrella(c.b, f, X, Y, 22 * (1 - t * 3), 2);
        aroDePie(c.b, f, X, Y, 4 + t * 110, 1.2 - t * 3.4);
      }
      for (const s of [-1, 1]) {
        const x = X + 6 + t * 16;
        const y = Math.min(c.floor, Y + s * 26 * t - 10 * t + 90 * t * t);
        const an = y >= c.floor ? 0 : s * t * 15;
        for (let d = -6; d <= 6; d++)
          dith(
            c.b,
            x + Math.cos(an) * d,
            y + Math.sin(an) * d,
            col(d > 4 ? P.mist : d < -3 ? P.red : P.sand),
            1.5 - t * 1.4,
          );
      }
      chispas(c.b, f, X, Y, t, 22, 48);
    },
    luz: (c) =>
      luzEn(
        (c.h.x + c.s.e[0]!) / 2,
        c.floor - 16,
        '#ffc24a',
        62,
        c.u < PEGA ? 0.2 : 1.2 - (c.u - PEGA) * 2.6,
      ),
  },

  // ---------------- Trampero ----------------
  red: {
    cls: 'explorador',
    mano: 'arco',
    color: 'morado',
    aviso: 'medio',
    dura: 2.4,
    malos: [saq(0.67)],
    accion: (u) => ({
      h: { pose: u < 0.35 ? 'thrust' : 'ready', sinArma: u < 0.35 },
      e: [
        u < 0.32
          ? u > 0.1
            ? { dx: 5, dy: -2 }
            : {}
          : u < 2.2
            ? { foe: 'hurt', dx: 5 + (entre(u % 0.7, 0, 0.25) ? Math.floor(u * 24) % 3 : 0), dy: 3 }
            : {},
      ],
      tiembla: entre(u, 0.34, 0.5) ? 2 : 0,
    }),
    fx: (c) => [
      golpe('morado', c.s.e[0]! + 4, c.floor - 10, c.u, 0.34),
      polvo(c, c.s.e[0]! + 4, 0.38, 32, 0.8),
    ],
    suelo: (c) => aro(c.b, c.de('morado'), c.s.e[0]! + 4, 22, ventana(c.u, 0.4, 2.3), 1),
    encima: (c) => {
      const X = c.s.e[0]! + 5;
      const t = tramo(c.u, 0, 0.3);
      if (c.u < 0.3) {
        const x = c.h.x + 14 + (X - c.h.x - 14) * t;
        red(c.b, x, c.floor - 20 - Math.sin(t * Math.PI * 0.85) * 24, 20, 13, 0.25 + 0.75 * t);
      } else {
        const k = ventana(c.u, 0.3, 2.35, 0.15);
        const cae = suave(tramo(c.u, 0.3, 0.45));
        const late = entre(c.u % 0.7, 0, 0.25) ? Math.sin(c.u * 60) * 1.2 : 0;
        red(c.b, X + late, c.floor - 22 + cae * 11, 20 - cae * 5, 13, 1, k * 1.4);
        // Clavada con cuatro estacas.
        for (const d of [-17, -9, 9, 17])
          for (let v = 0; v < 5; v++)
            dith(c.b, X + d, c.floor + 1 - v, col(v > 3 ? P.mist : P.oak), k * 1.4);
      }
      // El aro del que no se puede esquivar.
      if (c.u > 0.5)
        mira(
          c.b,
          c.de('morado'),
          X,
          c.floor - 12,
          21 + Math.sin(c.u * 7),
          c.u * 50,
          ventana(c.u, 0.5, 2.2) * 0.8,
        );
    },
    luz: (c) => luzEn(c.s.e[0]!, c.floor - 12, '#d08cf0', 46, ventana(c.u, 0.3, 2.2) * 0.5),
  },

  coto_de_caza: {
    cls: 'explorador',
    mano: 'arco',
    color: 'azul',
    aviso: 'lento',
    dura: 2.9,
    malos: [saq(0.6), bicho('jabato', 0.73)],
    accion: (u) => ({
      h: { pose: u < 0.3 ? 'thrust' : u < 0.6 ? 'up' : 'ready' },
      e: [
        u < 0.75
          ? {}
          : u < 1.15
            ? { foe: 'windup', u: 0.3, dx: -Math.round(16 * tramo(u, 0.75, 1.15)) }
            : u < 2.6
              ? {
                  foe: 'hurt',
                  dx: -16,
                  dy: -Math.round(6 * Math.sin(Math.PI * tramo(u, 1.15, 1.4))),
                }
              : { dx: -16 },
        u < 1.15
          ? {}
          : u < 1.6
            ? { foe: 'strike', u: 0.3, dx: -Math.round(20 * tramo(u, 1.15, 1.6)) }
            : u < 2.7
              ? {
                  foe: 'hurt',
                  dx: -20,
                  dy: -Math.round(6 * Math.sin(Math.PI * tramo(u, 1.6, 1.85))),
                }
              : { dx: -20 },
      ],
      tiembla: entre(u, 1.15, 1.3) || entre(u, 1.6, 1.75) ? 3 : 0,
    }),
    fx: (c) => [
      golpe('azul', c.s.e[0]! - 16, c.floor - 5, c.u, 1.15, true),
      golpe('azul', c.s.e[1]! - 20, c.floor - 5, c.u, 1.6, true, 4),
    ],
    suelo: (c) => {
      const f = c.de('azul');
      const X = (c.s.e[0]! + c.s.e[1]!) / 2 - 10;
      const k = ventana(c.u, 0.2, 2.8, 0.2);
      charco(c.b, f, X, 56 * out(c.u * 2), k * 0.3, 2.4);
      aro(c.b, f, X, 56 * out(c.u * 2), k, 1);
    },
    encima: (c) => {
      const f = c.de('azul');
      const X = (c.s.e[0]! + c.s.e[1]!) / 2 - 10;
      const k = ventana(c.u, 0.3, 2.8, 0.15);
      // Estacas con cuerda alrededor: el coto.
      const estacas = [-54, -28, 0, 28, 54];
      estacas.forEach((d, i) => {
        const s = out((c.u - 0.1 - i * 0.06) * 5);
        if (s <= 0) return;
        const H = 15 * clamp01(s);
        for (let v = 0; v < H; v++)
          for (let w = 0; w < 2; w++)
            dith(
              c.b,
              X + d + w,
              c.floor - 7 + Math.abs(d) * 0.1 - v,
              col(v > H - 3 ? P.sand : w ? P.umber : P.oak),
              k * 1.3,
            );
        if (i && c.u > 0.45) {
          const p = estacas[i - 1]!;
          for (let z = 0; z <= 1; z += 0.03) {
            const x = X + p + (d - p) * z;
            dith(
              c.b,
              x,
              c.floor - 19 + Math.abs(x - X) * 0.1 + Math.sin(z * Math.PI) * 3,
              tono(f, 1 + (Math.floor(z * 12 - c.u * 8) & 1)),
              k,
            );
          }
        }
      });
      // Cuatro cepos; el que pisa, cae.
      const cepos: [number, number][] = [
        [c.s.e[0]! - 16, 1.15],
        [c.s.e[1]! - 20, 1.6],
        [c.s.e[0]! - 34, 9],
        [c.s.e[1]! + 4, 9],
      ];
      cepos.forEach(([x, t], i) => {
        const q = clamp01((c.u - 0.3 - i * 0.08) * 6);
        const cerrado = c.u > t;
        cepo(c, x, cerrado ? 1 - clamp01((c.u - t) / 0.05) : 1, k * q * 1.3);
        if (cerrado && c.u - t < 0.35) {
          const z = c.u - t;
          fogonazo(c.b, f, x, c.floor - 5, 11, 20 * (1 - z * 3), 0.2);
          onda(c.b, f, x, 30, z / 0.35);
        } else if (!cerrado && Math.sin(c.u * 8 + i * 2) > 0.7)
          estrella(c.b, f, x, c.floor - 2, 4, 1.4);
      });
    },
    luz: (c) =>
      luzEn(
        (c.s.e[0]! + c.s.e[1]!) / 2 - 10,
        c.floor - 4,
        '#7cc8ff',
        74,
        ventana(c.u, 0.2, 2.7) * 0.45,
      ),
  },

  cebo_de_jamon: {
    cls: 'explorador',
    mano: 'arco',
    color: 'rojo',
    para: { color: 'rojo' },
    dura: 2.4,
    malos: [bicho('lobo', 0.6)],
    accion: (u) => {
      const s = -26;
      const g = u < PEGA ? s * tramo(u, 0, PEGA) ** 1.3 : s;
      return {
        h: {
          pose:
            u < 0.16
              ? 'thrust'
              : entre(u, 0.9, 1.15)
                ? 'windup'
                : entre(u, 1.15, 1.5)
                  ? 'strike'
                  : 'ready',
          sinArma: u < 0.25,
          dx: entre(u, 0.25, 2) ? -5 : 0,
        },
        e: [
          u < PEGA
            ? { foe: 'strike', u: 0.3, dx: Math.round(g) }
            : u < 0.55
              ? {
                  foe: 'strike',
                  u: 0.6,
                  dx: Math.round(s + 46 * suave(tramo(u, PEGA, 0.55))),
                  vuelto: true,
                  dy: -Math.round(13 * Math.sin(Math.PI * tramo(u, PEGA, 0.55))),
                }
              : u < 1.2
                ? {
                    foe: Math.floor(u * 7) % 2 ? 'strike' : 'idle',
                    u: 0.8,
                    dx: 20,
                    vuelto: true,
                    dy: Math.floor(u * 9) % 2,
                  }
                : u < 1.7
                  ? { foe: 'hurt', dx: 24, vuelto: true }
                  : { dx: Math.round(24 * (1 - suave(tramo(u, 1.8, 2.3)))) },
        ],
        tiembla: entre(u, 1.2, 1.35) ? 2 : 0,
      };
    },
    fx: (c) => [golpe('naranja', c.s.e[0]! + 14, c.floor - 9, c.u, 1.2, true)],
    encima: (c) => {
      const X = c.s.e[0]! + 40;
      const t = c.u / 0.42;
      if (c.u < 1.85) {
        // El jamón, por encima de su cabeza.
        const z = clamp01(t);
        const x = c.h.x + 12 + (X - c.h.x - 12) * z;
        const y = c.floor - 20 + 16 * z - Math.sin(z * Math.PI) * 34;
        pon(c.b, JAMON, x, y + (z === 1 ? (Math.floor(c.u * 9) % 2) - 0 : 0), z < 1 ? z * 520 : 0);
        if (z < 1)
          for (let i = 1; i < 8; i++) {
            const q = z - i * 0.035;
            if (q > 0)
              dith(
                c.b,
                c.h.x + 12 + (X - c.h.x - 12) * q,
                c.floor - 20 + 16 * q - Math.sin(q * Math.PI) * 34,
                col(i % 2 ? P.coral : P.white),
                1.1 - i / 9,
              );
          }
        // Huele de lejos.
        if (z === 1)
          for (let i = 0; i < 3; i++)
            for (let v = 0; v < 12; v++)
              dith(
                c.b,
                X - 5 + i * 5 + Math.sin(v * 0.6 + c.u * 9 + i) * 1.6,
                c.floor - 11 - v,
                col(P.sand),
                0.9 - v / 13,
              );
      }
      if (entre(c.u, 0.6, 1.2))
        for (let i = 0; i < 3; i++)
          corazoncito(c, c.e[0]!.x + 8 + i * 4, cabeza(c.e[0]!) - 3 - ((c.u * 22 + i * 5) % 14));
      const q = (c.u - 1.13) / 0.07;
      const f = c.de('naranja');
      const x1 = c.s.e[0]! + 14;
      if (q > 0 && q < 1)
        flechaDeLuz(c.b, f, c.h.x + 10 + (x1 - c.h.x - 10) * q, c.floor - 15 + 5 * q, 1, 0.04, 34);
      if (c.u > 1.2 && c.u < 1.5)
        fogonazo(c.b, f, x1, c.floor - 9, 12, 24 * (1 - (c.u - 1.2) * 3.3), 0.3);
    },
  },

  // ---------------- Montero ----------------
  suelta_al_lobo: {
    cls: 'explorador',
    mano: 'arco',
    color: 'rojo',
    aviso: 'rapido',
    dura: 2,
    bichos: [bicho('lobo_gris', 0.27)],
    malos: [saq(0.68)],
    accion: (u, s) => {
      const d = s.e[0]! - s.c[0]! - 22;
      const muerde = entre(u, 0.36, 1.35);
      return {
        h: { pose: u < 0.5 ? 'thrust' : 'ready', sinArma: u < 0.5 },
        c: [
          u < 0.36
            ? {
                foe: 'strike',
                u: 0.3,
                dx: Math.round(d * tramo(u, 0, 0.36)),
                dy: -Math.round(14 * Math.sin(Math.PI * tramo(u, 0.16, 0.36))),
              }
            : muerde
              ? { foe: 'strike', u: 0.75, dx: d + Math.round(Math.sin(u * 34) * 2), dy: -3 }
              : { dx: Math.round(d * (1 - suave(tramo(u, 1.4, 1.95)))), vuelto: u < 1.92 },
        ],
        e: [muerde ? { foe: 'hurt', dx: Math.round(Math.sin(u * 34) * 3) + 3 } : {}],
        tiembla: entre(u, 0.36, 0.5) ? 3 : muerde && Math.floor(u * 9) % 2 ? 1 : 0,
      };
    },
    fx: (c) => [
      golpe('rojo', c.s.e[0]! - 6, c.floor - 13, c.u, 0.36, true),
      golpe('rojo', c.s.e[0]! - 4, c.floor - 11, c.u, 0.75, false, 4),
      golpe('rojo', c.s.e[0]! - 6, c.floor - 15, c.u, 1.1, false, 6),
    ],
    encima: (c) => {
      const f = c.de('rojo');
      const l = c.c[0]!;
      if (c.u < 0.36)
        for (let i = 0; i < 20; i++)
          dith(c.b, l.x - 12 - i * 2, l.feet - 3 - h(5, i) * 14, tono(f, 1 + (i % 3)), 1 - i / 22);
      panuelo(c, l);
      // Las fauces de luz que se cierran sobre él.
      for (const [j, t0] of [0.33, 0.72, 1.07].entries()) {
        const t = (c.u - t0) / 0.3;
        if (t < 0 || t > 1) continue;
        const ab = 12 * (1 - out(t * 3));
        const k = 1.5 - t * 1.4;
        for (const s of [-1, 1])
          for (let w = -12; w <= 12; w++) {
            const arco = (1 - (w / 12.5) ** 2) * 5;
            const d = ((w + 12) % 5) - 2.5;
            const L = 2 + (2.5 - Math.abs(d)) * 2.2;
            for (let v = 0; v < L + 2; v++)
              dith(
                c.b,
                c.s.e[0]! - 5 + w,
                c.floor - 14 + s * (ab + arco + 3 - v),
                tono(f, v < 2 ? 2 : j ? 1 : 0),
                k,
              );
          }
      }
      for (const [i, t0] of [0.36, 0.75, 1.1].entries())
        gotas(c.b, { ...f, seed: i }, c.s.e[0]! - 4, c.floor - 13, c.u - t0, 12, {
          an: 0.8,
          abre: 0.8,
          v: 26,
          mas: 36,
        });
    },
    luz: (c) => luzEn(c.s.e[0]!, c.floor - 13, '#ff8a6a', 54, c.u < 0.3 ? 0 : 1 - (c.u - 0.36)),
  },

  el_lobo_se_cruza: {
    cls: 'explorador',
    mano: 'arco',
    color: 'rojo',
    para: { color: 'rojo' },
    dura: 1.7,
    bichos: [bicho('lobo_gris', 0.27)],
    malos: [saq(0.68)],
    accion: (u, s) => {
      const d = s.h + 20 - s.c[0]!;
      return {
        h: { pose: u < 0.6 ? 'windup' : 'ready', dx: entre(u, 0.15, 1.2) ? -4 : 0 },
        c: [
          u < 0.2
            ? {
                foe: 'strike',
                u: 0.2,
                dx: Math.round(d * tramo(u, 0, 0.2)),
                dy: -Math.round(12 * Math.sin(Math.PI * tramo(u, 0, 0.2))),
              }
            : u < 1.05
              ? {
                  foe: entre(u, PEGA, 0.4) ? 'hurt' : 'windup',
                  u: 1,
                  dx: d - (entre(u, PEGA, 0.4) ? 4 : 0),
                }
              : { dx: Math.round(d * (1 - suave(tramo(u, 1.1, 1.55)))), vuelto: u < 1.52 },
        ],
        e: [embiste(u, s.e[0]! - s.h - CONTACTO - 20, 1.6, 0.5)],
        tiembla: entre(u, PEGA, 0.4) ? 3 : 0,
      };
    },
    fx: (c) => [
      golpe('rojo', c.s.h + 32, c.floor - 12, c.u, PEGA, true),
      polvo(c, c.s.h + 20, 0.2, 20),
    ],
    encima: (c) => {
      const f = c.de('rojo');
      const l = c.c[0]!;
      panuelo(c, l);
      const t = c.u - PEGA;
      if (entre(c.u, 0.15, 0.95)) contorno(c.b, l, f, ventana(c.u, 0.15, 0.95));
      // Gruñe: tres rayas y el lomo erizado.
      if (entre(c.u, 0.5, 1.05))
        for (let i = 0; i < 3; i++) {
          const q = ((c.u * 3 + i * 0.33) % 1) * 12;
          for (let g = -30; g <= 30; g += 5) {
            const an = (g * Math.PI) / 180;
            dith(
              c.b,
              l.x + 17 + Math.cos(an) * q,
              l.feet - 13 + Math.sin(an) * q,
              tono(f, i),
              1.2 - q / 13,
            );
          }
        }
      if (t > 0 && t < 0.4) {
        aroDePie(c.b, f, c.s.h + 32, c.floor - 12, 6 + t * 80, 1.2 - t * 3);
        fogonazo(c.b, f, c.s.h + 32, c.floor - 12, 11, 20 * (1 - t * 3), 0.2);
      }
    },
    luz: (c) =>
      luzEn(c.s.h + 30, c.floor - 12, '#ff8a6a', 54, c.u < PEGA ? 0 : 1 - (c.u - PEGA) * 1.6),
  },

  halcon: {
    cls: 'explorador',
    mano: 'arco',
    color: 'naranja',
    aviso: 'medio',
    dura: 2.3,
    malos: [trol(0.58), bicho('esqueleto', 0.73)],
    accion: (u) => ({
      h: { pose: u < 0.7 ? 'up' : 'ready', sinArma: u < 0.4 },
      e: [{}, u < 0.72 ? { foe: 'windup', u: u } : tocado(u, 0.72, 10, 1.2)],
      tiembla: entre(u, 0.72, 0.86) ? 3 : 0,
    }),
    fx: (c) => [
      golpe('naranja', c.s.e[1]! - 2, cabeza(c.e[1]!) + 7, c.u, 0.72, true),
      ...estado(c, 'aturdido', c.e[1]!, 0.95),
    ],
    encima: (c) => {
      const f = c.de('naranja');
      const X = c.s.e[1]! - 2;
      const Y = cabeza(c.e[1]!) + 6;
      const u = c.u;
      if (u < 0.5) {
        // Sube del puño, describe la curva…
        const t = u / 0.5;
        halcon(
          c,
          c.h.x + 6 + (X - 26 - c.h.x - 6) * t,
          c.h.feet - 27 - 30 * Math.sin((t * Math.PI) / 2),
          -25 * (1 - t),
        );
      } else if (u < 0.72) {
        // …y se deja caer por encima del de delante.
        const t = ((u - 0.5) / 0.22) ** 1.7;
        const x0 = X - 26;
        const y0 = c.h.feet - 57;
        const x = x0 + (X - x0) * t;
        const y = y0 + (Y - y0) * t;
        for (let d = 3; d < 42; d++)
          for (let e = -2; e <= 2; e++)
            if (Math.abs(e) < 3 - d / 15)
              dith(
                c.b,
                x - d * 0.55 + e,
                y - d * 0.83,
                tono(f, d / 12 + Math.abs(e) * 0.5),
                1.3 - d / 40,
              );
        halcon(c, x, y, 56, true);
      } else if (u < 1.05) halcon(c, X + Math.sin(u * 40) * 2, Y - 8 + Math.cos(u * 30), 0);
      else {
        const t = suave(tramo(u, 1.05, 1.85));
        const x = X + (c.h.x + 2 - X) * t;
        if (u < 2.25)
          halcon(
            c,
            x,
            Y - 8 + (c.h.feet - 28 - Y + 8) * t - Math.sin(t * Math.PI) * 24,
            0,
            false,
            true,
          );
      }
      for (const [i, t0] of [0.72, 0.84, 0.96].entries())
        zarpa(c, X + i * 2 - 2, Y, u - t0, i % 2 ? -1 : 1);
      plumas(c.b, X, Y - 4, u - 0.72, 7, c.floor, P.sand, P.clay);
      chispas(c.b, f, X, Y, u - 0.72, 16, 50);
    },
    luz: (c) =>
      luzEn(c.s.e[1]!, c.floor - 26, '#ffc24a', 52, c.u < 0.6 ? 0 : 1.1 - (c.u - 0.72) * 1.3),
  },

  aviso_del_halcon: {
    cls: 'explorador',
    mano: 'arco',
    color: 'azul',
    para: { color: 'azul' },
    dura: 1.9,
    x: 0.4,
    aliados: [
      { cls: 'guerrero', x: 0.49, mano: 'espada' },
      { cls: 'clerigo', x: 0.32, mano: 'maza' },
    ],
    malos: [trol(0.72)],
    accion: (u) => {
      const s = (d: number): { dx: number; dy: number } => ({
        dx: -Math.round(d * suave(tramo(u, 0.1, 0.35)) * (1 - suave(tramo(u, 1.2, 1.55)))),
        dy: -Math.round(
          13 * Math.sin(Math.PI * tramo(u, 0.1, 0.35)) +
            5 * Math.sin(Math.PI * tramo(u, 1.2, 1.55)),
        ),
      });
      return {
        h: { ...s(20), pose: u < 0.35 ? 'up' : 'ready' },
        a: [s(24), s(9)],
        e: [
          u < 0.8
            ? { foe: 'strike', u: 0.4 + u * 0.6, dx: -Math.round(16 * tramo(u, 0.1, 0.35)) }
            : { dx: -Math.round(16 * (1 - tramo(u, 0.9, 1.3))) },
        ],
        tiembla: entre(u, 0.35, 0.7) ? 4 : 0,
      };
    },
    fx: (c) => [
      golpe('azul', c.s.a[0]! + 14, c.floor - 3, c.u, 0.35, true),
      polvo(c, c.s.a[0]! + 8, 0.36, 46, 0.8),
    ],
    suelo: (c) => {
      // Donde iba a caer, marcado de antemano.
      aro(
        c.b,
        c.de('rojo'),
        c.s.a[0]! + 10,
        24,
        ventana(c.u, 0, 0.5, 0.06) * (Math.floor(c.u * 16) % 2 ? 1 : 0.5),
        1,
      );
      onda(c.b, c.de('azul'), c.s.a[0]! + 12, 50, (c.u - 0.35) / 0.5);
    },
    encima: (c) => {
      const f = c.de('azul');
      const t = c.u;
      // Chilla en círculos por encima: los avisa a todos a la vez.
      const X = c.s.h + 4 + Math.sin(t * 3.6) * 26;
      const Y = c.floor - 50 + Math.cos(t * 3.6) * 4;
      if (t < 1.85) halcon(c, X, Y, 0, false, Math.cos(t * 3.6) < 0);
      for (let i = 0; i < 3; i++) {
        const q = t * 2.6 - i * 0.28;
        if (q > 0 && q < 1) aroDePie(c.b, f, c.s.h + 4, c.floor - 48, 6 + q * 42, 1.1 - q);
      }
      for (const a of [c.h, ...c.a]) {
        const q = ventana(t, 0.05, 0.4, 0.08);
        for (let v = 0; v < 5; v++) dith(c.b, a.x, cabeza(a) - 10 + v, tono(f, 0), q * 1.4);
        dith(c.b, a.x, cabeza(a) - 3, tono(f, 0), q * 1.4);
        contorno(c.b, a, f, ventana(t, 0.05, 0.7, 0.1) * 0.8);
      }
      bocanadas(c.b, c.s.a[0]! + 12, c.floor - 4, (t - 0.35) / 0.8, 20, TIERRA3, 16, 3, 5);
    },
    luz: (c) => luzEn(c.s.h, c.floor - 30, '#7cc8ff', 70, 0.8 - c.u * 0.7),
  },

  estampida: {
    cls: 'explorador',
    mano: 'arco',
    color: 'azul',
    aviso: 'lento',
    dura: 2.4,
    bichos: [
      bicho('jabato', 0.1),
      bicho('jabato', 0),
      bicho('jabato', -0.09),
      bicho('lobo_gris', -0.2),
      bicho('jabato', -0.3),
    ],
    malos: [saq(0.6), bicho('trasgo', 0.73)],
    accion: (u) => ({
      h: { pose: u < 1.4 ? 'up' : 'ready', dy: entre(u, 0.35, 1.3) ? 0 : 0 },
      c: [0, 1, 2, 3, 4].map((i) => ({
        foe: 'strike' as const,
        u: 0.25 + 0.1 * (Math.floor(u * 10 + i) % 2),
        dx: Math.round(u * 205 - 10),
        dy: -Math.round(Math.abs(Math.sin(u * 13 + i * 1.3)) * 5) + (i % 2 ? 3 : 0),
      })),
      e: [0.62, 0.84].map((t, i) =>
        entre(u, t, 2.2)
          ? {
              foe: 'hurt' as const,
              dx: Math.round(Math.min(18, (u - t) * 26)) + (u < 1.75 ? Math.floor(u * 16) % 3 : 0),
              dy: -Math.round(Math.abs(Math.sin((u - t) * 5 + i)) * (u < 1.8 ? 15 : 0)),
            }
          : {},
      ),
      tiembla: entre(u, 0.15, 1.9) ? 2 + (entre(u, 0.6, 1.5) ? 2 : 0) : 0,
    }),
    fx: (c) =>
      [0.62, 0.86, 1.08, 1.3, 1.52].map((t, i) =>
        golpe('azul', c.e[i % 2]!.x - 4, c.floor - 10 - (i % 3) * 4, c.u, t, i === 3, i),
      ),
    encima: (c) => {
      const f = c.de('azul');
      c.c.forEach((s, i) => {
        // El polvo que levantan.
        for (let j = 0; j < 16; j++) {
          const X = s.x - 10 - j * 2.6;
          if (X < 70 || X > 262) continue;
          const r = 1 + j * 0.24;
          const y = c.floor + 1 - h(i, Math.floor(X / 3)) * (4 + j * 0.6);
          for (let v = -r; v <= r; v++)
            for (let w = -r; w <= r; w++)
              if (Math.hypot(v, w) < r)
                dith(c.b, X + w, y + v, col(TIERRA3[(j + i) % 3]!), 0.75 - j / 20);
        }
        if (i === 3) panuelo(c, s);
        // Estelas de la carga.
        for (const v of [6, 12])
          linea(
            c.b,
            s.x - 14 - 16 * h(i, Math.floor(c.u * 14) + v),
            s.feet - v,
            s.x - 12,
            s.feet - v,
            tono(f, 1),
            0.8,
          );
      });
      if (c.u < 0.5)
        for (let i = 0; i < 2; i++)
          aroDePie(c.b, f, c.h.x + 6, c.h.feet - 26, 5 + c.u * 60 - i * 8, 1 - c.u * 2);
      chispas(c.b, { ...f, seed: 3 }, c.s.e[0]!, c.floor - 10, c.u - 0.62, 16, 50);
      chispas(c.b, { ...f, seed: 8 }, c.s.e[1]!, c.floor - 10, c.u - 0.86, 16, 50);
    },
    luz: (c) => luzEn(c.s.e[0]! + 15, c.floor - 10, '#7cc8ff', 60, ventana(c.u, 0.6, 1.8) * 0.6),
  },

  luna_de_caza: {
    cls: 'explorador',
    mano: 'arco',
    color: 'amarillo',
    aviso: 'lento',
    dura: 3,
    bichos: [bicho('lobo_gris', 0.47)],
    aliados: [{ cls: 'guerrero', x: 0.29, mano: 'espada' }],
    malos: [saq(0.64), bicho('esqueleto', 0.74)],
    accion: (u) => ({
      h: { pose: u < 1.6 ? 'up' : 'ready' },
      a: [u > 0.9 && u < 2.4 ? { pose: 'up' } : {}],
      c: [u < 0.5 ? { foe: 'windup', u: u * 2 } : u < 1.7 ? { foe: 'windup', u: 1, dy: -1 } : {}],
      tiembla: entre(u, 0.6, 1.4) ? 1 : 0,
    }),
    encima: (c) => {
      const f = c.de('amarillo');
      const k = ventana(c.u, 0, 2.9, 0.35);
      const MX = Math.round(c.b.w * 0.52);
      const MY = c.floor - 48 + Math.round(16 * (1 - out(c.u * 1.4)));
      // Se hace de noche: un velo azul y la luna, enorme.
      for (let y = c.floor - 70; y < c.floor + 12; y++)
        for (let x = 76; x < 256; x++)
          if (Math.hypot(x - MX, y - MY) > 15) velo(c.b, x, y, col('#1c2450'), k * 0.5);
      for (let v = -15; v <= 15; v++)
        for (let w = -15; w <= 15; w++) {
          const d = Math.hypot(v, w);
          if (d > 15) continue;
          const cr = [
            [-5, -4, 3.4],
            [5, 3, 4.2],
            [-3, 7, 2.4],
            [6, -7, 2],
          ].some(([a, q, r]) => Math.hypot(w - a!, v - q!) < r!);
          dith(c.b, MX + w, MY + v, col(d > 13.6 ? P.sand : cr ? '#e8d8a0' : '#fff6d0'), k * 1.5);
        }
      for (let g = 0; g < 360; g += 4) {
        const an = (g * Math.PI) / 180;
        for (const r of [18, 23])
          dith(
            c.b,
            MX + Math.cos(an) * r,
            MY + Math.sin(an) * r,
            tono(f, r > 20 ? 2.4 : 1),
            k * (0.5 + 0.3 * Math.sin(g * 0.2 + c.u * 5)),
          );
      }
      const l = c.c[0]!;
      panuelo(c, l);
      // El aullido.
      if (entre(c.u, 0.45, 1.9))
        for (let i = 0; i < 4; i++) {
          const q = (c.u - 0.45) * 1.5 - i * 0.26;
          if (q > 0 && q < 1.1) aroDePie(c.b, f, l.x + 12, l.feet - 24, 4 + q * 70, 1.2 - q * 1.1);
        }
      for (const s of [c.h, ...c.a, l]) {
        contorno(c.b, s, f, ventana(c.u, 0.9, 2.9) * 0.9);
        destellos(
          c.b,
          { ...f, seed: s.x },
          s.x,
          c.floor - 2,
          22,
          30,
          5,
          c.u,
          ventana(c.u, 0.9, 2.9),
        );
      }
      // Y todos los enemigos, marcados.
      c.e.forEach((e, i) => {
        const q = ventana(c.u, 1.05 + i * 0.2, 2.9, 0.1);
        if (q > 0)
          mira(
            c.b,
            c.de('rojo'),
            e.x,
            pecho(e),
            15 - 4 * out((c.u - 1.05 - i * 0.2) * 3) + Math.sin(c.u * 8),
            c.u * 40,
            q * 1.2,
          );
      });
    },
    luz: (c) => luzEn(c.c[0]!.x, c.floor - 30, '#e2e8f4', 96, ventana(c.u, 0.3, 2.8) * 0.6),
  },
};
/** Cuándo sale cada flecha: cada vez más deprisa, y la última, gorda. */
const TIROS = [0.02, 0.28, 0.51, 0.71, 0.89, 1.05, 1.19, 1.32, 1.44, 2.02];
function corazoncito(c: Cuadro, x: number, y: number): void {
  for (const [v, r] of ['#.#', '###', '.#.'].entries())
    [...r].forEach((q, i) => q === '#' && dith(c.b, x + i, y + v, col(P.coral), 1));
}
