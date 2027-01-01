/** Muestras del guerrero: Muralla, Rompedor y la rama nueva, Capitán. */
import {
  arcoDeOnda,
  aroDePie,
  barrido,
  cadena,
  corte,
  destellos,
  escudoDeLuz,
  estelaDeSalto,
  fogonazo,
  gotas,
  h,
  haz,
  mira,
  out,
  tono,
} from '../piezas-fx';
import { clamp01, col, dith, dot } from '../vfx-util';
import {
  CONTACTO,
  P,
  TIERRA3,
  PEGA,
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
  luzEn,
  onda,
  pecho,
  polvo,
  pon,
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
import { CAMPANA, GANCHO, JARRA, cadenaDeHierro, cerveza, estandarte } from './cosas';
import type { Cuadro, Muestra } from './escena';

/** La tierra que se levanta en un sitio (`t`, en s). */
function roca(c: Cuadro, x: number, t: number, H: number, color: 'azul' | 'rojo'): void {
  if (t < 0 || t > 0.55) return;
  const a = Math.sin(Math.PI * clamp01(t / 0.5)) ** 0.7;
  const f = c.de(color);
  for (let i = -1; i <= 1; i++) {
    const alto = H * a * (i ? 0.62 : 1);
    for (let v = 0; v < alto; v++) {
      const n = (i ? 2.4 : 3.6) * (1 - (v / alto) * 0.75);
      for (let e = -n; e <= n; e++)
        dot(
          c.b,
          x + i * 5 + e + v * 0.12,
          c.floor + 2 - v,
          v > alto - 2
            ? tono(f, 0.5)
            : e < -n * 0.3
              ? tono(f, 2.4)
              : col(TIERRA3[e < n * 0.4 ? 1 : 2]!),
        );
    }
  }
}

export const GUERRERO: Record<string, Muestra> = {
  // ---------------- Muralla ----------------
  retumbo: {
    cls: 'guerrero',
    mano: 'escudo',
    color: 'azul',
    aviso: 'medio',
    dura: 1.5,
    malos: [saq(0.62), bicho('esqueleto', 0.73)],
    carga: (k) => ({ pose: 'up', giro: 0, dy: k > 0.7 ? -1 : 0 }),
    accion: (u) => {
      const salta = (t0: number) =>
        entre(u, t0, t0 + 0.45)
          ? {
              foe: 'hurt' as const,
              dy: -Math.round(13 * Math.sin(tramo(u, t0, t0 + 0.45) * Math.PI)),
              dx: Math.round(8 * tramo(u, t0, t0 + 0.45)),
            }
          : u >= t0 + 0.45
            ? { dx: Math.round(8 * (1 - tramo(u, 1.1, 1.4))) }
            : {};
      return {
        h:
          u < 0.1
            ? { pose: 'up', giro: 0, dy: -4 }
            : { pose: u < 0.9 ? 'strike' : 'ready', giro: 0, dy: u < 0.7 ? 2 : 0 },
        e: [salta(0.36), salta(0.52)],
        tiembla: entre(u, 0.1, 0.7) ? 3 : 0,
      };
    },
    fx: (c) => [
      polvo(c, c.h.x + 10, 0.1, 22),
      golpe('azul', c.e[0]!.x, c.floor - 6, c.u, 0.36),
      golpe('azul', c.e[1]!.x, c.floor - 6, c.u, 0.52),
    ],
    suelo: (c) => {
      onda(c.b, c.de('azul'), c.h.x + 10, 46, (c.u - 0.1) / 0.5);
      // La grieta encendida que va por delante.
      const L = 150 * out((c.u - 0.1) / 0.55);
      const k = ventana(c.u, 0.1, 1.2);
      for (let d = 0; d < L && c.u > 0.1; d++) {
        const Y = c.floor + 1 + Math.sin(d * 0.7) * 1.4;
        dith(c.b, c.h.x + 12 + d, Y, tono(c.de('azul'), 1 + d / 60), k);
        dith(c.b, c.h.x + 12 + d, Y + 1, col(P.plum), k);
      }
    },
    encima: (c) => {
      for (let i = 0; i < 9; i++)
        roca(c, c.h.x + 24 + i * 13, c.u - 0.13 - i * 0.05, 11 + (i % 3) * 5, 'azul');
      chispas(c.b, c.de('azul'), c.h.x + 12, c.floor - 2, c.u - 0.1, 16, 40);
    },
    luz: (c) =>
      luzEn(c.h.x + 20 + c.u * 170, c.floor - 8, '#7cc8ff', 60, 1 - Math.abs(c.u - 0.35) * 1.6),
  },

  a_mi_cuenta: {
    cls: 'guerrero',
    mano: 'escudo',
    color: 'amarillo',
    aviso: 'lento',
    dura: 2.9,
    malos: [saq(0.67)],
    aliados: [
      { cls: 'mago', x: 0.285, mano: 'baston' },
      { cls: 'clerigo', x: 0.47, mano: 'maza' },
    ],
    accion: (u, s) => ({
      h: {
        pose: u < 0.5 || entre(u, 1.95, 2.3) ? 'up' : 'ready',
        giro: 0,
        dx: entre(u, 1.1, 1.2) || entre(u, 1.5, 1.6) ? -1 : 0,
      },
      a: [{}, entre(u, 1, 1.15) || entre(u, 1.4, 1.55) ? { dx: -1 } : {}],
      e: [
        entre(u, 0.8, 1.7)
          ? {
              foe: Math.floor((u - 0.8) / 0.2) % 2 ? 'strike' : 'windup',
              u: 0.5,
              dx: -Math.min(s.e[0]! - s.a[1]! - CONTACTO + 4, (u - 0.8) * 200),
            }
          : u >= 1.7 && u < 2.05
            ? { dx: -(s.e[0]! - s.a[1]! - CONTACTO + 4) }
            : tocado(u, 2.05, 14, 0.7),
      ],
      tiembla: entre(u, 2.03, 2.25) ? 3 : 0,
    }),
    suelo: (c) => {
      for (const x of [c.h, ...c.a]) aro(c.b, c.de('amarillo'), x.x, 11, ventana(c.u, 0.2, 2), 1.5);
    },
    encima: (c) => {
      const f = c.de('amarillo');
      const k = ventana(c.u, 0.05, 2);
      c.a.forEach((a) => cadena(c.b, f, c.h.x, pecho(c.h), a.x, pecho(a), 7, c.u * 3, k));
      // Cada golpe que recibe el suyo corre por la cadena hasta él.
      for (const t0 of [1, 1.4]) {
        const p = (c.u - t0) / 0.28;
        if (p > 0 && p < 1) {
          const q = c.a[1]!;
          const X = q.x + (c.h.x - q.x) * p;
          fogonazo(c.b, c.de('rojo'), X, pecho(c.h) + Math.sin(p * Math.PI) * 7, 8, 7, c.u * 9);
        }
      }
      const lleno = clamp01((c.u - 1.2) / 0.7) * (c.u < 2.02 ? 1 : 0);
      contorno(c.b, c.h, c.de('rojo'), lleno * (0.7 + 0.3 * Math.sin(c.u * 30)));
      // Y lo devuelve: una media luna que barre a los de delante.
      const t = c.u - 2.02;
      if (t > 0 && t < 0.55) {
        const r = 14 + 120 * out(t / 0.5);
        for (let i = 0; i < 2; i++)
          arcoDeOnda(c.b, f, c.h.x, c.floor - 14, r - i * 9, 0.62, 5 - i * 2, t * 4, 1.3 - t * 2);
      }
      if (t > 0) chispas(c.b, f, c.e[0]!.x - 4, pecho(c.e[0]!), t - 0.08, 18, 44);
    },
    fx: (c) => [
      golpe('amarillo', c.e[0]!.x - 6, pecho(c.e[0]!), c.u, 2.1, true),
      golpe('rojo', c.a[1]!.x + 4, pecho(c.a[1]!), c.u, 1),
      golpe('rojo', c.a[1]!.x + 4, pecho(c.a[1]!), c.u, 1.4),
    ],
    luz: (c) =>
      luzEn(c.h.x + 10, c.floor - 14, '#fee761', 80, c.u < 2 ? 0.45 : 1.2 - (c.u - 2) * 2),
  },

  pies_de_plomo: {
    cls: 'guerrero',
    mano: 'escudo',
    color: 'negro',
    para: { color: 'negro' },
    dura: 1.7,
    malos: [trol(0.7)],
    accion: (u, s) => {
      const corre = s.e[0]! - s.h - 40;
      return {
        h: {
          pose: u < 1 ? 'thrust' : 'ready',
          giro: 0,
          dy: u < 1 ? 1 : 0,
          dx: -Math.round(17 * suave(tramo(u, PEGA, 0.95)) * (1 - tramo(u, 1.25, 1.55))),
        },
        e: [
          u < PEGA
            ? { foe: 'strike', u: 0.3, dx: -corre * tramo(u, 0, PEGA) ** 1.5 }
            : u < 0.95
              ? { foe: 'strike', u: 0.6, dx: -corre - 15 * suave(tramo(u, PEGA, 0.95)) }
              : {
                  foe: u < 1.3 ? 'hurt' : 'idle',
                  dx: -(corre + 15) * (1 - suave(tramo(u, 0.95, 1.5))),
                },
        ],
        tiembla: entre(u, PEGA, 0.9) ? 3 : 0,
      };
    },
    suelo: (c) => {
      // Los surcos que deja al arrastrar los pies.
      const k = c.u < 1.2 ? 1 : 1 - (c.u - 1.2) / 0.5;
      for (let d = c.h.x; d <= c.s.h + 2 && c.u > PEGA; d++)
        for (const v of [0, 2]) {
          dith(c.b, d + 2, c.floor + v, col(P.plum), k);
          dith(c.b, d + 2, c.floor + v + 1, col(P.rust), k * 0.8);
        }
    },
    encima: (c) => {
      const f = c.de('plomo');
      const t = c.u - PEGA;
      if (t < 0) return;
      const k = ventana(c.u, PEGA - 0.05, 1.05, 0.08);
      escudoDeLuz(c.b, f, c.h.x + 13, c.floor - 14, 8, 17, k);
      if (t < 0.7 && Math.floor(c.u * 22) % 2)
        chispas(
          c.b,
          { ...c.de('amarillo'), seed: Math.floor(c.u * 11) },
          c.h.x + 16,
          c.floor - 16,
          ((c.u * 11) % 1) * 0.5,
          9,
          40,
        );
      for (let i = 0; i < 4; i++)
        aroDePie(
          c.b,
          f,
          c.h.x + 17 + i * 3,
          c.floor - 14,
          8 + ((t * 60 + i * 9) % 26),
          (1 - t / 0.75) * 0.9,
        );
      bocanadas(c.b, c.h.x - 3, c.floor - 2, (c.u - PEGA) / 0.9, 12, TIERRA3, 8, 4, 8);
      bocanadas(c.b, c.h.x - 1, c.floor - 2, (c.u - 0.6) / 0.8, 10, TIERRA3, 6, 7, 8);
    },
    luz: (c) =>
      luzEn(c.h.x + 14, c.floor - 14, '#e2e8f4', 60, c.u < PEGA ? 0 : 1.1 - (c.u - PEGA) * 1.2),
  },

  // ---------------- Rompedor ----------------
  abrir_la_herida: {
    cls: 'guerrero',
    mano: 'hacha',
    color: 'rojo',
    aviso: 'medio',
    dura: 1.6,
    malos: [saq()],
    accion: (u, s) => ({
      h: {
        dx: vaYVuelve(u, 0, 0.14, 0.95, 1.25, s.e[0]! - s.h - CONTACTO),
        pose: entre(u, 0.1, 0.3)
          ? 'strike'
          : entre(u, 0.3, 0.44)
            ? 'up'
            : entre(u, 0.44, 0.9)
              ? 'strike'
              : 'ready',
      },
      e: [u < 0.16 ? {} : u < 0.48 ? { foe: 'hurt', dx: 2 } : tocado(u, 0.48, 12, 0.7)],
      tiembla: entre(u, 0.48, 0.75) ? 4 : entre(u, 0.16, 0.25) ? 2 : 0,
    }),
    fx: (c) => [
      ...(c.u < 0.5
        ? [{ k: 'estado' as const, estado: 'sangrado' as const, spr: c.e[0]!, t: c.u + 3, seed: 3 }]
        : []),
      golpe('rojo', c.e[0]!.x - 5, pecho(c.e[0]!), c.u, 0.48, true),
    ],
    encima: (c) => {
      const f = c.de('rojo');
      const e = c.e[0]!;
      const x = c.s.e[0]! - 2;
      const y = c.floor - 15;
      for (const [t0, an] of [
        [0.14, 0.85],
        [0.44, -0.85],
      ] as const) {
        const t = c.u - t0;
        if (t > 0 && t < 0.28)
          corte(c.b, f, x, y, an, 20, 2.6 * (1 - t / 0.28), clamp01(t * 14), 0);
      }
      // Lo que le quedaba por sangrar, de golpe: surtidor en abanico.
      const t = c.u - 0.48;
      if (t > 0) {
        for (let q = 0; q < 3; q++)
          gotas(c.b, c.de('rojo', t, 3 + q), e.x, y, t - q * 0.05, 22, {
            an: 0.9 + q * 0.5,
            abre: 0.7,
            v: 34,
            mas: 46,
          });
        if (t < 0.5)
          for (let q = 0; q < 2; q++) aroDePie(c.b, f, x + 4, y, 8 + t * 70 - q * 8, 1.1 - t * 2.2);
        charco(c.b, f, e.x, 15 * out(t * 2), ventana(c.u, 0.5, 1.6, 0.25) * 0.8, 3);
      }
    },
    luz: (c) =>
      luzEn(c.s.e[0]!, c.floor - 14, '#ff8a6a', 74, c.u < 0.44 ? 0 : 1.2 - (c.u - 0.44) * 2),
  },

  molino: {
    cls: 'guerrero',
    mano: 'hacha',
    color: 'azul',
    aviso: 'lento',
    dura: 2.5,
    malos: [saq(0.62), bicho('trasgo', 0.74)],
    accion: (u, s) => {
      const gira = entre(u, 0.05, 1.85);
      const q = Math.floor(u * 16) % 4;
      const d = s.e[0]! - s.h - 20;
      return {
        h: {
          dx:
            u < 1.85
              ? Math.round(d * suave(tramo(u, 0, 0.4)) + 22 * tramo(u, 0.6, 1.7))
              : Math.round((d + 22) * (1 - suave(tramo(u, 1.9, 2.3)))),
          pose: gira ? (['strike', 'up', 'windup', 'thrust'] as const)[q]! : 'ready',
          ...(gira ? { giro: [95, 20, -95, 60][q]! } : {}),
        },
        e: [0.3, 0.75].map((t0, i) =>
          entre(u, t0, 1.9)
            ? { foe: 'hurt' as const, dx: 6 + i * 3 + (Math.floor(u * 15) % 2) * 3 }
            : u >= 1.9
              ? { dx: Math.round((6 + i * 3) * (1 - tramo(u, 1.9, 2.2))) }
              : {},
        ),
        tiembla: gira && u > 0.3 ? 1 + (Math.floor(u * 8) % 2) : 0,
      };
    },
    fx: (c) =>
      [0.3, 0.62, 0.94, 1.26, 1.58].flatMap((t0, i) => [
        golpe('azul', c.e[i % 2]!.x - 5, pecho(c.e[i % 2]!) - 2 + (i % 3) * 3, c.u, t0, false, i),
        polvo(c, c.h.x, t0, 24, 0.45),
      ]),
    suelo: (c) => {
      const k = ventana(c.u, 0.05, 1.9);
      for (let i = 0; i < 3; i++)
        aro(c.b, c.de('azul'), c.h.x, 14 + ((c.u * 40 + i * 11) % 30), k * 0.7, 1.6);
    },
    encima: (c) => {
      const f = c.de('azul');
      const k = ventana(c.u, 0.05, 1.9, 0.12);
      if (k <= 0) return;
      const g = (c.u * 1150) % 360;
      for (const [y, RX, RY, e] of [
        [-13, 31, 8, 0],
        [-19, 24, 6, 130],
        [-6, 25, 6, 240],
      ] as const) {
        barrido(c.b, f, c.h.x, c.floor + y, RX * k, RY * k, -g + e, -g + e + 175, e ? 3 : 5.5);
      }
      // El aire que arrastra.
      for (let i = 0; i < 14; i++) {
        const z = (c.u * 1.8 + h(5, i)) % 1;
        const an = c.u * 15 + i * 1.7;
        dith(
          c.b,
          c.h.x + Math.cos(an) * (34 - z * 8),
          c.floor - 2 - z * 30 + Math.sin(an) * 7,
          tono(f, 1 + z * 2),
          k * (1 - z) * 1.4,
        );
      }
    },
    luz: (c) => luzEn(c.h.x, c.floor - 13, '#7cc8ff', 66, ventana(c.u, 0.05, 1.9) * 0.9),
  },

  me_la_guardo: {
    cls: 'guerrero',
    mano: 'hacha',
    color: 'rojo',
    para: { color: 'rojo' },
    dura: 2.1,
    malos: [saq()],
    accion: (u, s) => ({
      h:
        u < 1.15
          ? {
              pose: u < 0.6 ? 'up' : 'windup',
              ...(u < 0.6 ? { giro: 70 } : {}),
              dx: entre(u, PEGA, 0.4) ? -2 : 0,
            }
          : {
              pose: u < 1.25 ? 'up' : u < 1.6 ? 'strike' : 'ready',
              dx: vaYVuelve(u, 1.15, 1.27, 1.65, 1.9, s.e[0]! - s.h - CONTACTO),
            },
      e: [u < 1.1 ? embiste(u, s.e[0]! - s.h - CONTACTO, 0.6) : tocado(u, 1.28, 15, 0.7)],
      tiembla: entre(u, PEGA, 0.4) ? 2 : entre(u, 1.28, 1.6) ? 4 : 0,
    }),
    fx: (c) => [
      golpe('rojo', c.e[0]!.x - 6, pecho(c.e[0]!), c.u, 1.28, true),
      polvo(c, c.s.e[0]! - 6, 1.28, 22),
    ],
    encima: (c) => {
      const f = c.de('rojo');
      const X = c.h.x + 11;
      const Y = c.floor - 20;
      // La fuerza del golpe entra en el filo en espiral…
      const t = tramo(c.u, PEGA, 0.95);
      if (t > 0 && t < 1)
        for (let i = 0; i < 44; i++) {
          const z = (h(4, i) + t * 1.6) % 1;
          const r = 30 * (1 - z);
          const an = i * 2.4 + z * 5;
          dith(c.b, X + Math.cos(an) * r, Y + Math.sin(an) * r * 0.8, tono(f, 3 - z * 3), 0.5 + z);
          dith(
            c.b,
            X + Math.cos(an + 0.1) * (r + 2),
            Y + Math.sin(an + 0.1) * (r + 2) * 0.8,
            tono(f, 3.4),
            0.5,
          );
        }
      // …y se queda ahí, al rojo.
      const k = ventana(c.u, 0.5, 1.25);
      if (k > 0) {
        const r = 4 + Math.sin(c.u * 24) * 1.2;
        const hx = c.u < 0.6 ? X : c.h.x - 11;
        for (let q = 0; q < 60; q++) {
          const an = q * 2.4;
          const d = Math.sqrt(q / 60) * r * 1.7;
          dith(
            c.b,
            hx + Math.cos(an) * d,
            Y + 2 + Math.sin(an) * d,
            tono(f, (d / r) * 1.9),
            k * (1.5 - d / r / 1.7),
          );
        }
        contorno(c.b, c.h, f, k * 0.6);
      }
      const g = c.u - 1.24;
      if (g > 0 && g < 0.4)
        barrido(
          c.b,
          f,
          c.s.e[0]! - 18,
          c.floor - 17,
          29,
          27,
          -70 + 130 * (1 - out(g * 5)),
          62,
          11 * (1 - g / 0.4),
        );
      if (g > 0) chispas(c.b, f, c.s.e[0]! - 2, c.floor - 12, g - 0.04, 24, 52);
    },
    luz: (c) =>
      luzEn(
        c.h.x + (c.u < 1.2 ? 4 : 60),
        c.floor - 18,
        '#ff8a6a',
        60,
        c.u < PEGA ? 0 : c.u < 1.24 ? 0.7 : 1.3 - (c.u - 1.24) * 2,
      ),
  },

  // ---------------- Capitán ----------------
  estandarte: {
    cls: 'guerrero',
    mano: 'espada',
    color: 'amarillo',
    aviso: 'medio',
    dura: 2.3,
    aliados: [
      { cls: 'explorador', x: 0.28, mano: 'arco' },
      { cls: 'clerigo', x: 0.52, mano: 'maza' },
    ],
    malos: [saq(0.74)],
    accion: (u) => ({
      h: {
        pose: u < 0.14 ? 'up' : u < 0.5 ? 'strike' : 'ready',
        giro: 0,
        sinArma: u < 0.5,
        dy: entre(u, 0.14, 0.4) ? 2 : 0,
      },
      a: [0, 1].map((i) =>
        entre(u, 0.7 + i * 0.1, 1.2)
          ? { pose: 'up' as const, dy: Math.floor(u * 10) % 2 ? -1 : 0 }
          : {},
      ),
      tiembla: entre(u, 0.16, 0.34) ? 2 : 0,
    }),
    suelo: (c) => {
      const f = c.de('amarillo');
      const r = 62 * out((c.u - 0.2) / 0.5);
      if (c.u > 0.2) {
        charco(c.b, f, c.s.h + 14, r, 0.22 + 0.05 * Math.sin(c.u * 6));
        aro(c.b, f, c.s.h + 14, r, 0.9);
        onda(c.b, f, c.s.h + 14, 74, ((c.u - 0.2) % 0.9) / 0.9);
      }
    },
    fx: (c) => [polvo(c, c.s.h + 14, 0.18, 24)],
    encima: (c) => {
      const f = c.de('amarillo');
      const cae = 1 - out(c.u / 0.18);
      estandarte(c.b, c.s.h + 14, c.floor + 2 - Math.round(cae * 30), c.u + 3);
      if (c.u > 0.5)
        for (const x of [c.h, ...c.a]) {
          contorno(c.b, x, f, ventana(c.u, 0.6, 2.25) * 0.75);
          destellos(
            c.b,
            { ...f, seed: x.x },
            x.x,
            c.floor - 2,
            18,
            30,
            5,
            c.u,
            ventana(c.u, 0.6, 2.25),
          );
        }
    },
    luz: (c) =>
      luzEn(c.s.h + 14, c.floor - 30, '#fee761', 80, c.u < 0.2 ? 0 : 0.9 - (c.u - 0.2) * 0.25),
  },

  cerrar_filas: {
    cls: 'guerrero',
    mano: 'escudo',
    color: 'azul',
    para: { color: 'azul' },
    dura: 1.6,
    x: 0.4,
    aliados: [
      { cls: 'mago', x: 0.285, mano: 'baston' },
      { cls: 'explorador', x: 0.33, mano: 'arco' },
    ],
    malos: [trol(0.72)],
    accion: (u) => ({
      h: { pose: u < 1.1 ? 'thrust' : 'ready', giro: 0, dx: entre(u, 0.3, 1.1) ? -2 : 0 },
      a: [
        {
          dx: Math.round(20 * suave(tramo(u, 0, 0.2)) * (1 - tramo(u, 1.2, 1.5))),
          dy: entre(u, 0.2, 1.1) ? 3 : 0,
        },
        {
          dx: Math.round(9 * suave(tramo(u, 0, 0.2)) * (1 - tramo(u, 1.2, 1.5))),
          dy: entre(u, 0.2, 1.1) ? 2 : 0,
        },
      ],
      e: [u < 0.6 ? { foe: 'strike', u: 0.5 + u * 0.5 } : {}],
      tiembla: entre(u, 0.3, 0.8) ? 3 : 0,
    }),
    fx: (c) => [
      { k: 'onda', x: c.e[0]!.x - 22, floor: c.floor, dir: -1, len: 62, a: c.u / 0.4, seed: 4 },
      polvo(c, c.h.x + 20, 0.32, 26, 0.7),
    ],
    encima: (c) => {
      const f = c.de('azul');
      // Tres escudos que se traban, uno tras otro.
      [-9, 5, 19].forEach((v, i) => {
        const k = ventana(c.u, 0.06 + i * 0.05, 1.25, 0.1);
        const e = c.u > 0.3 && c.u < 0.42 ? 1 : 0;
        escudoDeLuz(
          c.b,
          f,
          c.s.h + 15 + (i % 2) * 3 - e * 2,
          c.floor - 10 - v * 0.9,
          7,
          10,
          k * 1.1,
        );
      });
      const t = c.u - 0.32;
      if (t > 0 && t < 0.5) {
        for (let i = 0; i < 3; i++)
          aroDePie(c.b, f, c.s.h + 20, c.floor - 15, 8 + t * 60 - i * 6, 1.2 - t * 2.4);
        // La ola se parte por arriba y por detrás.
        for (let i = 0; i < 40; i++) {
          const an = Math.PI * (0.5 + 0.7 * h(6, i));
          const r = 16 + 50 * t + 8 * h(6, i + 50);
          dith(
            c.b,
            c.s.h + 10 + Math.cos(an) * r,
            c.floor - 12 - Math.sin(an) * r * 0.9,
            tono(f, 1 + t * 5),
            1.3 - t * 2,
          );
        }
      }
      chispas(c.b, f, c.s.h + 20, c.floor - 14, t, 18, 46);
      for (const x of [c.h, ...c.a]) contorno(c.b, x, f, ventana(c.u, 0.1, 1.2) * 0.45);
    },
    luz: (c) =>
      luzEn(c.s.h + 16, c.floor - 14, '#7cc8ff', 70, c.u < 0.28 ? 0.4 : 1.2 - (c.u - 0.28) * 1.4),
  },

  ven_aqui: {
    cls: 'guerrero',
    mano: 'espada',
    color: 'morado',
    aviso: 'medio',
    dura: 2,
    malos: [saq(0.6), bicho('ahogado', 0.75)],
    accion: (u, s) => {
      const d = s.e[1]! - s.e[0]!;
      const t = suave(tramo(u, 0.5, 0.85));
      return {
        h: {
          pose: u < 0.12 ? 'windup' : u < 0.45 ? 'thrust' : u < 0.9 ? 'windup' : 'ready',
          giro: 25,
          dx: entre(u, 0.45, 0.9) ? -Math.round(5 * tramo(u, 0.45, 0.6)) : 0,
        },
        e: [
          entre(u, 0.6, 0.95) ? { foe: 'hurt', dx: 5 } : {},
          u < 0.36
            ? {}
            : u < 1.8
              ? {
                  foe: 'hurt',
                  dx: -Math.round((d + 26) * t),
                  dy: -Math.round(24 * Math.sin(t * Math.PI)) + (u < 0.85 ? 0 : 0),
                }
              : { dx: -(d + 26) },
        ],
        tiembla: entre(u, 0.85, 1.05) ? 3 : 0,
      };
    },
    fx: (c) => [
      golpe('morado', c.e[1]!.x, pecho(c.e[1]!), c.u, 0.36),
      polvo(c, c.s.e[0]! - 26, 0.85, 22),
      ...estado(c, 'clavado', c.e[1]!, 0.95),
      {
        k: 'firma',
        x: c.s.e[0]! - 26,
        floor: c.floor,
        rx: 13,
        color: 'morado',
        a: (c.u - 0.85) / 1.1,
      },
    ],
    encima: (c) => {
      const e = c.e[1]!;
      const x0 = c.h.x + 8;
      const y0 = c.floor - 15;
      if (c.u < 0.14 || c.u > 0.98) return;
      const p = out((c.u - 0.12) / 0.24);
      const x1 = c.u < 0.36 ? x0 + (e.x - 4 - x0) * p : e.x - 2;
      const y1 = c.u < 0.36 ? y0 - Math.sin(p * Math.PI) * 26 - p * 2 : e.feet - 16;
      cadenaDeHierro(c.b, x0, y0, x1, y1, c.u < 0.36 ? -10 : c.u < 0.5 ? 6 : -4);
      pon(c.b, GANCHO, x1 + 1, y1, c.u < 0.36 ? -20 + p * 60 : 10);
      if (c.u > 0.36 && c.u < 0.6) chispas(c.b, c.de('morado'), e.x, pecho(e), c.u - 0.36, 12, 30);
    },
    luz: (c) =>
      luzEn(c.e[1]!.x, c.floor - 14, '#d08cf0', 46, c.u < 0.36 ? 0 : 0.9 - Math.abs(c.u - 0.9)),
  },

  relevo: {
    cls: 'guerrero',
    mano: 'escudo',
    color: 'naranja',
    para: { color: 'naranja' },
    dura: 1.6,
    x: 0.3,
    aliados: [{ cls: 'mago', x: 0.45, mano: 'baston' }],
    malos: [bicho('esqueleto', 0.72)],
    accion: (u, s) => {
      const d = s.a[0]! - s.h;
      const t = suave(tramo(u, 0, 0.2));
      const v = suave(tramo(u, 1.15, 1.4));
      return {
        h: { dx: Math.round(d * (t - v)), pose: u < 0.9 ? 'thrust' : 'ready', giro: 0 },
        a: [
          {
            dx: -Math.round(d * (t - v)),
            dy: -Math.round(12 * Math.sin(Math.PI * tramo(u, 0, 0.22))),
            pose: 'ready',
          },
        ],
        e: [suelta(u)],
        tiembla: entre(u, PEGA, 0.36) ? 1 : 0,
      };
    },
    fx: (c) => [
      tiroMalo(c.s.e[0]! - 8, c.s.a[0]! + 15, c.floor - 15, c.u / PEGA),
      ...(c.u > PEGA
        ? [
            {
              k: 'desviada' as const,
              x: c.s.a[0]! + 14,
              y: c.floor - 15,
              dir: 1,
              a: (c.u - PEGA) / 0.7,
            },
          ]
        : []),
      polvo(c, c.s.a[0]!, 0.18, 14),
    ],
    encima: (c) => {
      const f = c.de('naranja');
      const a = c.s.h;
      const b = c.s.a[0]!;
      // Dos medias vueltas que se cruzan: uno entra y otro sale.
      const t = c.u / 0.24;
      if (t < 1.6) {
        estelaDeSalto(c.b, c.de('amarillo'), b, a, c.floor - 18, 16, t, 2.6);
        estelaDeSalto(c.b, f, a, b, c.floor - 6, -3, t, 3.4);
      }
      const k = ventana(c.u, PEGA - 0.03, 0.75, 0.07);
      escudoDeLuz(c.b, f, b + 14, c.floor - 14, 6, 11, k);
      if (c.u > PEGA && c.u < 0.55)
        aroDePie(c.b, f, b + 16, c.floor - 14, 6 + (c.u - PEGA) * 60, 1.2 - (c.u - PEGA) * 4);
      chispas(c.b, f, b + 16, c.floor - 14, c.u - PEGA, 12, 34);
    },
    luz: (c) =>
      luzEn(c.s.a[0]! + 12, c.floor - 14, '#ffc24a', 50, c.u < PEGA ? 0 : 1 - (c.u - PEGA) * 1.8),
  },

  todos_a_una: {
    cls: 'guerrero',
    mano: 'espada',
    color: 'amarillo',
    aviso: 'rapido',
    dura: 1.9,
    x: 0.42,
    aliados: [
      {
        cls: 'explorador',
        x: 0.28,
        mano: { con: { cls: 'explorador', arma: 'arco' }, como: 'arco' },
      },
      { cls: 'picaro', x: 0.34, mano: 'daga' },
    ],
    malos: [trol(0.7)],
    carga: (k) => ({ pose: 'up', giro: k * 40 - 10 }),
    accion: (u, s) => ({
      h: {
        pose: u < 0.55 ? 'thrust' : u < 0.9 ? 'strike' : 'ready',
        dx: vaYVuelve(u, 0.5, 0.64, 0.95, 1.2, s.e[0]! - s.h - CONTACTO - 4),
      },
      a: [
        { pose: u < 0.75 ? 'thrust' : 'ready', tensa: u < 0.55 ? tramo(u, 0.1, 0.5) : 0 },
        {
          pose: entre(u, 0.5, 0.95) ? 'thrust' : 'ready',
          dx: vaYVuelve(u, 0.45, 0.64, 1.0, 1.3, s.e[0]! - s.a[1]! - CONTACTO + 10),
          dy: -Math.round(20 * Math.sin(Math.PI * tramo(u, 0.45, 0.66))),
        },
      ],
      e: [tocado(u, 0.66, 14, 0.8)],
      tiembla: entre(u, 0.66, 0.95) ? 5 : 0,
    }),
    fx: (c) => [
      tiroMalo(c.a[0]!.x + 10, c.s.e[0]! - 8, c.floor - 18, (c.u - 0.55) / 0.11),
      golpe('amarillo', c.s.e[0]! - 8, c.floor - 18, c.u, 0.66, true),
      golpe('rojo', c.s.e[0]! - 2, c.floor - 10, c.u, 0.69, true, 5),
      golpe('naranja', c.s.e[0]! - 2, c.floor - 26, c.u, 0.72, false, 7),
      polvo(c, c.s.e[0]! - 4, 0.66, 28),
    ],
    encima: (c) => {
      const f = c.de('amarillo');
      const x = c.s.e[0]! - 2;
      const y = c.floor - 19;
      if (c.u < 0.66) mira(c.b, f, x, y, 22 - 11 * out(c.u * 2), c.u * 260, clamp01(c.u * 7));
      // La orden corre por los suyos.
      [c.h, ...c.a].forEach((q, i) =>
        contorno(c.b, q, f, ventana(c.u, 0.08 + i * 0.07, 0.62, 0.1)),
      );
      if (c.u > 0.45 && c.u < 0.95) {
        const t = (c.u - 0.45) / 0.2;
        estelaDeSalto(c.b, c.de('rojo'), c.s.a[1]!, c.s.e[0]! - 20, c.floor - 14, 24, t, 3);
      }
      const t = c.u - 0.66;
      if (t > 0 && t < 0.3) {
        fogonazo(c.b, f, x, y, 14, 34 * (1 - t * 1.6), 0.2);
        for (let i = 0; i < 3; i++)
          corte(
            c.b,
            c.de((['amarillo', 'rojo', 'naranja'] as const)[i]!),
            x,
            y,
            [-0.7, 0.1, 0.9][i]!,
            26,
            2.8 * (1 - t / 0.3),
            clamp01(t * 16 - i * 0.3),
            0,
          );
      }
      chispas(c.b, f, x, y, t, 30, 60);
    },
    luz: (c) =>
      luzEn(c.s.e[0]!, c.floor - 18, '#fee761', 96, c.u < 0.64 ? 0.2 : 1.3 - (c.u - 0.64) * 1.8),
  },

  ultima_ronda: {
    cls: 'guerrero',
    mano: 'jarra',
    color: 'amarillo',
    aviso: 'lento',
    dura: 2.6,
    aliados: [
      { cls: 'mago', x: 0.285, mano: 'baston' },
      { cls: 'picaro', x: 0.47, mano: 'daga' },
      { cls: 'clerigo', x: 0.58, mano: 'maza' },
    ],
    malos: [saq(0.74)],
    carga: () => ({ pose: 'up', giro: 0 }),
    accion: (u) => ({
      h: {
        pose: u < 1.7 ? 'up' : 'ready',
        giro: 0,
        dy: entre(u, 0.9, 1.5) && Math.floor(u * 9) % 2 ? -1 : 0,
      },
      a: [0, 1, 2].map((i) =>
        entre(u, 0.85 + i * 0.12, 1.8)
          ? { pose: 'up' as const, dy: Math.floor(u * 9 + i) % 2 ? -1 : 0 }
          : {},
      ),
      tiembla: [0.15, 0.55, 0.95].some((t) => entre(u, t, t + 0.1)) ? 1 : 0,
    }),
    suelo: (c) =>
      [0.15, 0.55, 0.95].forEach((t) =>
        onda(c.b, c.de('amarillo'), c.s.h + 20, 120, (c.u - t) / 0.7),
      ),
    encima: (c) => {
      const f = c.de('amarillo');
      const X = c.s.h + 20;
      const Y = c.floor - 52;
      const k = ventana(c.u, 0, 1.6, 0.2);
      // La campana de la última ronda, que da tres toques.
      if (k > 0.3) {
        pon(c.b, CAMPANA, X + Math.sin(c.u * 7.8) * 2, Y - (1 - k) * 14, Math.sin(c.u * 7.8) * 24);
        for (const t0 of [0.15, 0.55, 0.95]) {
          const t = (c.u - t0) / 0.55;
          if (t > 0 && t < 1)
            for (const s of [1, -1])
              for (let an = -0.7; an <= 0.7; an += 0.03)
                dith(
                  c.b,
                  X + s * Math.cos(an) * (9 + 46 * out(t)),
                  Y + 3 + Math.sin(an) * (9 + 46 * out(t)),
                  tono(f, 1 + t * 2.4),
                  1.2 - t,
                );
        }
      }
      // Una jarra a cada uno, y el especial que se les llena (la barra).
      [c.h, ...c.a].forEach((q, i) => {
        const t = c.u - 0.7 - i * 0.12;
        if (t < 0) return;
        const a = ventana(c.u, 0.7 + i * 0.12, 2.5, 0.15);
        if (i) {
          const y = cabeza(q) - 9 - 8 * (1 - out(t * 4)) + (t > 0.5 ? 0 : 0);
          if (a > 0.5 && t < 0.9)
            pon(c.b, JARRA, q.x + 1, y, t > 0.3 ? -35 * Math.min(1, (t - 0.3) * 5) : 0);
        }
        contorno(c.b, q, f, a * 0.8);
        const lleno = clamp01(t / 0.8);
        for (let w = 0; w < 16; w++) {
          dith(
            c.b,
            q.x - 8 + w,
            c.floor + 5,
            col(
              w / 16 < lleno
                ? lleno >= 1 && Math.floor(c.u * 10) % 2
                  ? P.white
                  : P.lemon
                : P.black,
            ),
            a * 1.2,
          );
          dith(c.b, q.x - 8 + w, c.floor + 6, col(w / 16 < lleno ? P.gold : P.black), a * 1.2);
        }
        if (t > 0.8) haz(c.b, f, q.x, 40, 0, 6, (1 - (t - 0.8) / 0.6) * 0.9);
      });
      cerveza(c.b, c.h.x + 4, cabeza(c.h) - 6, c.u - 0.85, c.floor, 16, 26);
    },
    luz: (c) => luzEn(c.s.h + 20, c.floor - 34, '#fee761', 110, ventana(c.u, 0.05, 2.4, 0.3) * 0.9),
  },
};
