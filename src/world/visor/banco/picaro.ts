/** Muestras del pícaro: Sombra, Ponzoña y la rama nueva, Tahúr. */
import {
  aroDePie,
  calavera,
  corte,
  dagaDeLuz,
  destellos,
  estelaDeSalto,
  estrella,
  fogonazo,
  gotas,
  h,
  out,
  quebrado,
  tono,
} from '../piezas-fx';
import { clamp01, col, dith, dot } from '../vfx-util';
import {
  CONTACTO,
  HUMO,
  P,
  PEGA,
  SOMBRA3,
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
  luzEn,
  onda,
  pecho,
  polvo,
  pon,
  saq,
  silueta,
  suave,
  tocado,
  tramo,
  trol,
  vaYVuelve,
  ventana,
} from './comun';
import { CARTA, DADO, FRASCO, MONEDA, SOMBRERO } from './cosas';
import type { Muestra } from './escena';

const VERDE_HUMO = ['#d8f58a', '#7cc04a', '#3f7a34'] as const;

export const PICARO: Record<string, Muestra> = {
  // ---------------- Sombra ----------------
  esfumarse: {
    cls: 'picaro',
    mano: 'daga',
    color: 'amarillo',
    aviso: 'rapido',
    dura: 2.6,
    malos: [saq()],
    accion: (u, s) => {
      const d = s.e[0]! - s.h;
      return {
        h:
          u < 0.1
            ? { pose: 'strike' }
            : u < 1.5
              ? { oculto: true }
              : u < 1.95
                ? { dx: d - 30, pose: u < 1.58 ? 'up' : 'strike' }
                : { dx: Math.round((d - 30) * (1 - suave(tramo(u, 1.95, 2.3)))) },
        e: [
          entre(u, 0.5, 1.5) ? { vuelto: Math.floor(u * 3) % 2 === 0 } : tocado(u, 1.58, 14, 0.8),
        ],
        tiembla: entre(u, 1.58, 1.8) ? 3 : 0,
      };
    },
    fx: (c) => [golpe('rojo', c.s.e[0]! - 6, c.floor - 15, c.u, 1.58, true)],
    encima: (c) => {
      const x = c.s.h;
      bocanadas(c.b, x, c.floor - 12, (c.u - 0.06) / 0.9, 20, SOMBRA3, 20, 3, 12);
      bocanadas(c.b, x, c.floor - 8, (c.u - 0.1) / 0.7, 16, HUMO, 8, 5, 14);
      // Solo se le ven los ojos y las huellas.
      if (entre(c.u, 0.45, 1.5)) {
        const p = tramo(c.u, 0.5, 1.45);
        const X = x + (c.s.e[0]! - 30 - x) * p;
        const f = c.de('amarillo');
        const ojos = Math.floor(c.u * 12) % 9 ? 1.4 : 0;
        // Un contorno que apenas se ve, en puntos.
        contorno(c.b, { ...c.h, x: Math.round(X) }, c.de('plomo'), 0.5);
        for (const q of [0, 4]) {
          dith(c.b, X + 1 + q, c.floor - 17, tono(f, 1), ojos);
          dith(c.b, X + 2 + q, c.floor - 17, tono(f, 2), ojos);
        }
        for (let i = 0; i < 7; i++) {
          const z = p - i * 0.07;
          if (z > 0)
            for (let w = 0; w < 3; w++)
              dith(
                c.b,
                x + (X - x) * (z / (p || 1)) + w,
                c.floor + 1 + (i % 2) * 3,
                tono(f, 2),
                1.1 - i * 0.14,
              );
        }
      }
      const t = c.u - 1.5;
      bocanadas(c.b, c.s.e[0]! - 30, c.floor - 10, t / 0.5, 12, SOMBRA3, 9, 6, 6);
      if (t > 0.05 && t < 0.4)
        corte(
          c.b,
          c.de('rojo'),
          c.s.e[0]! - 4,
          c.floor - 15,
          0.9,
          22,
          3 * (1 - t / 0.4),
          clamp01(t * 12),
          0,
        );
      if (t > 0.08)
        estrella(c.b, c.de('amarillo'), c.s.e[0]! - 4, c.floor - 16, Math.max(0, 20 - t * 60), 2);
    },
    luz: (c) =>
      luzEn(c.s.e[0]!, c.floor - 14, '#ff8a6a', 60, c.u < 1.56 ? 0 : 1.1 - (c.u - 1.56) * 2),
  },

  cuatro_esquinas: {
    cls: 'picaro',
    mano: 'daga',
    color: 'rojo',
    aviso: 'lento',
    dura: 2.2,
    malos: [trol(0.64)],
    accion: (u, s) => ({
      h: entre(u, 0.05, 1.62)
        ? { oculto: true }
        : {
            pose: u < 0.05 ? 'windup' : u < 1.9 ? 'strike' : 'ready',
            dx: u > 1.6 ? Math.round((s.e[0]! - s.h + 30) * (1 - suave(tramo(u, 1.9, 2.15)))) : 0,
          },
      e: [entre(u, 0.35, 1.9) ? { foe: 'hurt', dx: (Math.floor(u * 14) % 2) * 3 - 1 } : {}],
      tiembla: [0.38, 0.62, 0.86, 1.1].some((t) => entre(u, t, t + 0.1))
        ? 2
        : entre(u, 1.45, 1.75)
          ? 5
          : 0,
    }),
    suelo: (c) =>
      charco(
        c.b,
        c.de('sombra'),
        c.s.e[0]!,
        44 * out(c.u * 3),
        ventana(c.u, 0, 1.9, 0.2) * 0.75,
        2,
      ),
    fx: (c) =>
      [0.38, 0.62, 0.86, 1.1].map((t, i) =>
        golpe(
          'rojo',
          c.s.e[0]! + [-10, 8, 8, -10][i]!,
          c.floor - [26, 24, 8, 9][i]!,
          c.u,
          t,
          false,
          i,
        ),
      ),
    encima: (c) => {
      const X = c.s.e[0]!;
      bocanadas(c.b, c.s.h, c.floor - 10, c.u / 0.5, 12, SOMBRA3, 9, 2, 6);
      // Cuatro sombras suyas, una por esquina: se ven venir y cruzan de lado a lado.
      const Q: [number, number][] = [
        [-38, -20],
        [36, -16],
        [38, 0],
        [-38, 0],
      ];
      Q.forEach(([dx, dy], i) => {
        const t0 = 0.3 + i * 0.24;
        const t = (c.u - t0) / 0.16;
        const antes = ventana(c.u, 0.12 + i * 0.05, t0 + 0.02, 0.1);
        const spr = { ...c.h, left: dx > 0 };
        if (antes > 0)
          silueta(c.b, { ...spr, x: X + dx, feet: c.floor + dy }, c.de('sombra'), antes, 1.5, 4);
        if (t > 0 && t < 1.8) {
          const p = clamp01(t);
          const y = c.floor + dy + (-dy + (dy ? 4 : -18)) * p;
          silueta(
            c.b,
            { ...spr, x: X + dx - 2 * dx * p, feet: Math.min(c.floor + 2, y) },
            c.de('sombra'),
            1.5 - t * 0.8,
            1.5,
            4,
          );
          corte(
            c.b,
            c.de('rojo'),
            X,
            c.floor - 18,
            dy ? (dx < 0 ? 0.55 : Math.PI - 0.55) : dx < 0 ? -0.5 : Math.PI + 0.5,
            30,
            2.6 * (1 - t / 1.8),
            clamp01(t * 1.6),
            0,
          );
        }
      });
      const t = c.u - 1.45;
      if (t > 0 && t < 0.4) {
        for (const a of [0.6, -0.6])
          corte(c.b, c.de('rojo'), X, c.floor - 18, a, 40, 4.5 * (1 - t / 0.4), 1, 0);
        fogonazo(c.b, c.de('rojo'), X, c.floor - 18, 12, 26 * (1 - t * 2), 0.3);
      }
      if (t > 0)
        gotas(c.b, c.de('rojo', t), X, c.floor - 18, t, 26, { an: 1.5, abre: 1.5, v: 26, mas: 30 });
    },
    luz: (c) =>
      luzEn(
        c.s.e[0]!,
        c.floor - 16,
        '#ff8a6a',
        84,
        c.u < 1.4 ? ((c.u * 4.1) % 1) * 0.5 : 1.4 - (c.u - 1.4) * 2,
      ),
  },

  mano_larga: {
    cls: 'picaro',
    mano: 'daga',
    color: 'morado',
    para: { color: 'morado' },
    dura: 1.9,
    malos: [{ ...bicho('esqueleto', 0.66) }],
    accion: (u, s) => {
      const d = s.e[0]! - s.h - CONTACTO + 8;
      return {
        h: {
          dx:
            u < 0.55
              ? Math.round(d * suave(tramo(u, 0.02, 0.2)))
              : Math.round(d * (1 - suave(tramo(u, 0.55, 0.78)))),
          dy: -Math.round(15 * Math.sin(Math.PI * tramo(u, 0.55, 0.78))),
          pose: u < 0.5 ? 'thrust' : u < 1.3 ? 'up' : 'ready',
        },
        e: [
          u < 0.22 ? { foe: 'windup', u: 1 } : u < 1.3 ? { foe: 'hurt', dx: u < 0.5 ? 2 : 0 } : {},
        ],
      };
    },
    fx: (c) => [polvo(c, c.s.h + 6, 0.02, 16), polvo(c, c.s.h, 0.78, 14)],
    encima: (c) => {
      const f = c.de('morado');
      // El conjuro que tenía en las manos el otro…
      const robado = c.u >= 0.24;
      const ex = c.s.e[0]! - 10;
      const ey = c.floor - 20;
      const t = tramo(c.u, 0.24, 0.9);
      const X = robado ? (c.u < 0.9 ? c.h.x + 9 : c.h.x + 6) : ex;
      const Y = robado ? c.h.feet - 27 : ey;
      const r = robado ? 6.5 - 5 * tramo(c.u, 0.95, 1.3) : 6.5;
      if (c.u < 1.3)
        for (let i = 0; i < 80; i++) {
          const an = i * 2.4 + c.u * 7;
          const d = Math.sqrt(i / 80) * r;
          dith(
            c.b,
            X + Math.cos(an) * d,
            Y + Math.sin(an) * d,
            tono(f, (d / r) * 3.2),
            1.3 - (d / r) * 0.5,
          );
        }
      if (robado && t < 1) estelaDeSalto(c.b, f, ex, c.s.h + 9, ey, 20, t * 1.4, 2.4);
      // …ahora le carga el suyo.
      const k = ventana(c.u, 1.0, 1.85, 0.15);
      contorno(c.b, c.h, f, k);
      destellos(c.b, f, c.h.x, c.floor - 2, 22, 34, 8, c.u, k);
      for (let w = 0; w < 16; w++) {
        const lleno = 0.5 * clamp01((c.u - 1) * 2.5) + 0.2;
        dith(
          c.b,
          c.h.x - 8 + w,
          c.floor + 5,
          w / 16 < lleno ? tono(f, 1.4) : col(P.black),
          ventana(c.u, 0.9, 1.88, 0.1),
        );
        dith(
          c.b,
          c.h.x - 8 + w,
          c.floor + 6,
          w / 16 < lleno ? tono(f, 3) : col(P.black),
          ventana(c.u, 0.9, 1.88, 0.1),
        );
      }
      // Y el otro se mira las manos: un «?».
      if (entre(c.u, 0.45, 1.3))
        ['.##.', '#..#', '..#.', '..#.', '....', '..#.'].forEach((q, j) =>
          [...q].forEach(
            (z, i) =>
              z === '#' && dot(c.b, c.s.e[0]! - 2 + i, cabeza(c.e[0]!) - 10 + j, col(P.white)),
          ),
        );
    },
    luz: (c) =>
      luzEn(
        c.u < 0.24 ? c.s.e[0]! - 10 : c.h.x + 8,
        c.floor - 20,
        '#d08cf0',
        50,
        c.u < 1.3 ? 0.8 : 1.6 - c.u * 0.6,
      ),
  },

  // ---------------- Ponzoña ----------------
  mal_trago: {
    cls: 'picaro',
    mano: 'daga',
    color: 'azul',
    aviso: 'medio',
    dura: 1.9,
    malos: [saq(0.62), bicho('trasgo', 0.73)],
    accion: (u) => ({
      h: {
        pose: entre(u, 0.02, 0.3) ? 'thrust' : u < 0.02 ? 'windup' : 'ready',
        sinArma: entre(u, 0.04, 0.9),
      },
      e: [
        u < 0.28
          ? {}
          : u < 0.7
            ? { foe: 'hurt', dx: Math.floor(u * 24) % 2 }
            : tocado(u, 0.7, 10, 0.8),
        tocado(u, 0.82, 9, 0.7),
      ],
      tiembla: entre(u, 0.7, 0.95) ? 3 : 0,
    }),
    suelo: (c) => {
      const k = ventana(c.u, 0.72, 1.85, 0.2);
      charco(c.b, c.de('verde'), c.s.e[0]! + 14, 40 * out((c.u - 0.7) * 3), k * 0.75, 2);
    },
    fx: (c) => [
      ...(c.u < 0.7
        ? [{ k: 'estado' as const, estado: 'veneno' as const, spr: c.e[0]!, t: c.u + 2, seed: 2 }]
        : []),
      golpe('verde', c.s.e[0]!, pecho(c.e[0]!), c.u, 0.7, true),
      golpe('verde', c.s.e[1]!, pecho(c.e[1]!), c.u, 0.84),
      ...estado(c, 'veneno', c.e[1]!, 1),
    ],
    encima: (c) => {
      const f = c.de('verde');
      const t = (c.u - 0.05) / 0.22;
      if (t > 0 && t < 1)
        dagaDeLuz(
          c.b,
          c.de('azul'),
          c.s.h + 12 + (c.s.e[0]! - c.s.h - 16) * t,
          c.floor - 15,
          c.u * 40,
          1,
        );
      const X = c.s.e[0]!;
      const Y = c.floor - 14;
      // Se hincha: el veneno burbujea por dentro…
      if (entre(c.u, 0.28, 0.72)) {
        const a = tramo(c.u, 0.28, 0.72);
        contorno(c.b, c.e[0]!, f, 0.6 + a);
        for (let i = 0; i < 10 + a * 16; i++) {
          const z = (c.u * 3 + h(3, i)) % 1;
          const r = 1 + 2.4 * h(3, i + 9) * a;
          const x = X + (h(3, i + 20) - 0.5) * 22 * (0.6 + a * 0.5);
          const y = Y + 10 - z * 26;
          for (let g = 0; g < 360; g += 40)
            dith(c.b, x + Math.cos(g) * r, y + Math.sin(g) * r, tono(f, 1 + z * 2), 1.2 - z * 0.6);
        }
      }
      // …y revienta: salpica a los de al lado.
      const q = c.u - 0.7;
      if (q > 0) {
        if (q < 0.45)
          for (let i = 0; i < 2; i++) {
            const r = 8 + 78 * out(q * 2) - i * 7;
            for (let g = 180; g < 360; g += 1.6) {
              const an = (g * Math.PI) / 180;
              const b = 1 + 0.03 * Math.sin(g * 0.12 + i);
              dith(
                c.b,
                X + Math.cos(an) * r * b,
                Y + 10 + Math.sin(an) * r * b * 0.62,
                tono(f, i * 2 + q * 4),
                1.3 - q * 2.2,
              );
            }
          }
        for (let i = 0; i < 3; i++)
          gotas(c.b, c.de('verde', q, 3 + i), X, Y, q, 20, {
            an: 0.7 + i * 0.7,
            abre: 0.8,
            v: 30,
            mas: 60,
          });
        bocanadas(c.b, X, Y, q / 0.9, 24, VERDE_HUMO, 16, 3, 10);
      }
    },
    luz: (c) =>
      luzEn(
        c.s.e[0]!,
        c.floor - 14,
        '#a8ec5a',
        84,
        c.u < 0.3 ? 0 : c.u < 0.7 ? 0.5 : 1.3 - (c.u - 0.7) * 1.4,
      ),
  },

  malos_humos: {
    cls: 'picaro',
    mano: 'frasco',
    color: 'verde',
    aviso: 'lento',
    dura: 2.9,
    malos: [saq(0.62), bicho('esqueleto', 0.73)],
    carga: (k) => ({ pose: 'windup', dy: 1, dx: k > 0.6 ? Math.round(Math.sin(k * 60)) : 0 }),
    accion: (u) => ({
      h: { pose: entre(u, 0, 0.3) ? 'strike' : 'ready', sinArma: true },
      e: [0, 1].map((i) =>
        u > 0.5 + i * 0.1 && u < 2.7
          ? { foe: (u * 2.2 + i * 0.5) % 1 < 0.35 ? ('hurt' as const) : ('idle' as const) }
          : {},
      ),
      tiembla: entre(u, 0.42, 0.55) ? 1 : 0,
    }),
    fx: (c) => [
      {
        k: 'nube',
        x: c.s.e[0]! + 16,
        floor: c.floor,
        w: 86,
        h: 32,
        a: (c.u - 0.42) / 2.4,
        t: c.u,
        seed: 5,
      },
      ...estado(c, 'veneno', c.e[0]!, 0.8),
      ...estado(c, 'veneno', c.e[1]!, 0.9),
    ],
    encima: (c) => {
      const X = c.s.e[0]! + 14;
      const t = c.u / 0.42;
      if (t < 1) {
        const x = c.s.h + 10 + (X - c.s.h - 10) * t;
        pon(c.b, FRASCO, x, c.floor - 20 - Math.sin(t * Math.PI) * 30 + t * 16, c.u * 900);
        for (let i = 1; i < 6; i++)
          dith(
            c.b,
            x - i * 4,
            c.floor - 20 - Math.sin((t - i * 0.03) * Math.PI) * 30 + t * 16,
            tono(c.de('verde'), i * 0.6),
            1.1 - i * 0.15,
          );
      }
      const q = c.u - 0.42;
      if (q > 0) {
        chispas(c.b, c.de('verde'), X, c.floor - 4, q, 22, 50);
        onda(c.b, c.de('verde'), X, 52, q / 0.5);
      }
      const k = ventana(c.u, 0.8, 2.6, 0.3);
      for (let i = 0; i < 3; i++) {
        const z = (c.u * 0.55 + i / 3) % 1;
        calavera(
          c.b,
          { ...c.de('verde'), seed: i },
          X - 28 + i * 27 + Math.sin(c.u * 2 + i) * 4,
          c.floor - 16 - z * 26,
          k * Math.sin(z * Math.PI),
        );
      }
      // La cura que se pudre: la cruz sale a medias, se agrieta y cae.
      const w = c.u - 1.3;
      if (w > 0 && w < 1.1) {
        const x = c.s.e[1]!;
        const y = cabeza(c.e[1]!) - 8 + Math.max(0, w - 0.45) ** 2 * 40;
        ['..#..', '..#..', '#####', '..#..', '..#..'].forEach((r, j) =>
          [...r].forEach((s, i) => {
            if (s !== '#' || (w > 0.45 && (i + j) % 3 === 0)) return;
            dith(
              c.b,
              x - 2 + i,
              y - 2 + j,
              col(w < 0.3 ? P.white : w < 0.45 ? P.lime : P.grape),
              1.6 - w,
            );
          }),
        );
      }
    },
    luz: (c) =>
      luzEn(c.s.e[0]! + 14, c.floor - 10, '#a8ec5a', 84, c.u < 0.42 ? 0 : 1 - (c.u - 0.42) * 0.3),
  },

  sangre_amarga: {
    cls: 'picaro',
    mano: 'daga',
    color: 'rojo',
    para: { color: 'rojo' },
    dura: 1.7,
    malos: [bicho('lobo', 0.66)],
    accion: (u, s) => {
      const d = s.e[0]! - s.h - CONTACTO + 6;
      return {
        h: {
          dx: entre(u, PEGA, 0.5) ? -4 : 0,
          pose: u < 0.5 ? 'up' : u < 0.8 ? 'thrust' : 'ready',
          giro: u < 0.5 ? 70 : 90,
        },
        e: [
          u < PEGA
            ? { foe: 'strike', u: 0.4, dx: -d * tramo(u, 0, PEGA) ** 1.5 }
            : u < 0.5
              ? { foe: 'strike', u: 0.9, dx: -d }
              : {
                  foe: 'hurt',
                  dx:
                    -Math.round(d * (1 - suave(tramo(u, 0.5, 0.85)))) +
                    (u > 0.9 ? Math.floor(u * 16) % 2 : 0),
                },
        ],
        tiembla: entre(u, PEGA, 0.36) ? 1 : 0,
      };
    },
    fx: (c) => [
      golpe('rojo', c.h.x + 9, c.floor - 14, c.u, PEGA),
      ...estado(c, 'veneno', c.e[0]!, 0.7),
    ],
    encima: (c) => {
      const f = c.de('verde');
      const t = c.u - 0.32;
      contorno(c.b, c.h, f, ventana(c.u, 0, 0.9, 0.1) * 0.8);
      // Muerde, y lo que sale es verde.
      if (t > 0) {
        gotas(c.b, c.de('verde', t), c.h.x + 9, c.floor - 15, t, 34, {
          an: 0.5,
          abre: 0.9,
          v: 50,
          mas: 50,
        });
        gotas(c.b, c.de('verde', t, 8), c.h.x + 9, c.floor - 15, t - 0.06, 22, {
          an: 0.9,
          abre: 0.7,
          v: 30,
          mas: 60,
        });
      }
      const e = c.e[0]!;
      if (c.u > 0.55) {
        contorno(c.b, e, f, ventana(c.u, 0.55, 1.65) * 0.9);
        const y = cabeza(e) + 8;
        calavera(c.b, f, e.x, y - 12 - (c.u - 0.55) * 10, ventana(c.u, 0.6, 1.5, 0.2));
      }
    },
    luz: (c) =>
      luzEn(c.h.x + 16, c.floor - 14, '#a8ec5a', 50, c.u < 0.3 ? 0.2 : 1.1 - (c.u - 0.3) * 1.1),
  },

  // ---------------- Tahúr ----------------
  tirar_los_dados: {
    cls: 'picaro',
    mano: 'daga',
    color: 'naranja',
    aviso: 'rapido',
    dura: 2.3,
    malos: [saq()],
    carga: (k) => ({ pose: 'windup', dx: Math.round(Math.sin(k * 50)), sinArma: true }),
    accion: (u) => ({
      h: { pose: u < 0.3 ? 'thrust' : u > 1.25 && u < 1.9 ? 'up' : 'ready', sinArma: u < 1.9 },
      e: [
        [1.0, 1.14, 1.28].some((t) => entre(u, t, t + 0.12))
          ? { foe: 'hurt', dx: 4 }
          : tocado(u, 1.42, 12, 0.6),
      ],
      tiembla: entre(u, 1.42, 1.65)
        ? 3
        : [1.0, 1.14, 1.28].some((t) => entre(u, t, t + 0.06))
          ? 1
          : 0,
    }),
    fx: (c) =>
      [1.0, 1.14, 1.28].map((t, i) =>
        golpe('naranja', c.s.e[0]! - 4 + i * 3, c.floor - 9 - i * 6, c.u, t, i === 2, i),
      ),
    encima: (c) => {
      const f = c.de('naranja');
      const caras = [6, 6, 6];
      [0, 1, 2].forEach((i) => {
        const t = c.u - i * 0.05;
        if (t < 0) return;
        const X1 = c.s.h + 42 + i * 13;
        const p = clamp01(t / 0.62);
        const x = c.s.h + 10 + (X1 - c.s.h - 10) * out(p);
        const bote =
          p < 0.5 ? Math.sin(p * 2 * Math.PI) * 20 : Math.sin((p - 0.5) * 2 * Math.PI) * 8;
        const y = c.floor - 4 - Math.abs(bote);
        const g = c.u - 0.98 - i * 0.14;
        if (g < 0) {
          const n = p < 1 ? Math.floor(c.u * 26 + i * 2) % 6 : caras[i]! - 1;
          if (p >= 1) aroDePie(c.b, f, x, y, 9 - 2 * Math.sin(c.u * 20), 0.5);
          pon(c.b, DADO[n]!, x, y, p < 1 ? Math.round((t * 900) / 45) * 45 : 0);
        } else if (g < 0.12) {
          // Cada dado se lanza contra el enemigo.
          const q = g / 0.1;
          const X = x + (c.s.e[0]! - 4 - x) * Math.min(1, q);
          const Y = y + (c.floor - 9 - i * 6 - y) * Math.min(1, q);
          for (let d = 0; d < 16; d++) dith(c.b, X - d, Y, tono(f, d / 5), 1.2 - d / 14);
          pon(c.b, DADO[5]!, X, Y, q * 180);
        }
      });
      const t = c.u - 1.42;
      if (t > 0 && t < 0.5) {
        estrella(c.b, c.de('amarillo'), c.s.e[0]! - 2, c.floor - 16, 30 * (1 - t * 1.6), 2.6);
        fogonazo(c.b, f, c.s.e[0]! - 2, c.floor - 16, 12, 24 * (1 - t * 2), 0.4);
      }
      chispas(c.b, c.de('amarillo'), c.s.e[0]! - 2, c.floor - 14, t, 26, 54);
      const k = ventana(c.u, 1.5, 2.25, 0.12);
      destellos(c.b, c.de('amarillo'), c.h.x, c.floor - 2, 22, 34, 9, c.u, k);
    },
    luz: (c) =>
      luzEn(
        c.s.e[0]!,
        c.floor - 14,
        '#ffc24a',
        76,
        c.u < 0.98 ? 0 : 1.3 - Math.abs(c.u - 1.42) * 1.8,
      ),
  },

  farol: {
    cls: 'picaro',
    mano: 'daga',
    color: 'rojo',
    para: { color: 'rojo' },
    dura: 1.9,
    malos: [saq()],
    accion: (u, s) => {
      const d = s.e[0]! - s.h - CONTACTO + 6;
      return {
        h:
          u < 0.12
            ? {}
            : u < 0.55
              ? { oculto: true }
              : {
                  dx: -22 + (u > 1.5 ? Math.round(22 * tramo(u, 1.5, 1.8)) : 0),
                  pose: u < 1.1 ? 'up' : 'ready',
                  giro: 30,
                },
        e: [
          u < 0.75
            ? {
                foe: 'strike',
                u: u < PEGA ? 0.4 : 0.9,
                dx: -Math.round(d * tramo(u, 0, PEGA) ** 1.5) - (entre(u, PEGA, 0.5) ? 6 : 0),
              }
            : {
                foe: u < 1.5 ? 'hurt' : 'idle',
                dx: -Math.round(d * (1 - suave(tramo(u, 1.3, 1.7)))),
              },
        ],
        tiembla: entre(u, PEGA, 0.34) ? 1 : 0,
      };
    },
    fx: (c) => [
      polvo(c, c.s.h, 0.28, 18),
      { k: 'firma', x: c.e[0]!.x, floor: c.floor, rx: 13, color: 'rojo', a: (c.u - 0.7) / 0.95 },
    ],
    encima: (c) => {
      const x = c.s.h;
      // Pega al aire: solo quedan la capa y el sombrero.
      const t = c.u - 0.12;
      if (t > 0 && t < 1.2) {
        const golpeado = Math.max(0, c.u - PEGA);
        const k = 1.5 - t;
        for (let v = 0; v < 15; v++) {
          const w = 2.5 + v * 0.36;
          for (let e = -w; e <= w; e++) {
            const aire = Math.sin(c.u * 14 + v * 0.5) * v * 0.16;
            const caida = Math.min(13 - v * 0.8, golpeado * golpeado * 60);
            dith(
              c.b,
              x + e + aire + golpeado * 9 * (1 - v / 20),
              c.floor - 15 + v + Math.max(0, caida),
              col(e < -w * 0.4 ? P.rose : e > w * 0.5 ? P.plum : P.grape),
              k,
            );
          }
        }
        const sube = golpeado * 46 - golpeado * golpeado * 75;
        pon(
          c.b,
          SOMBRERO,
          x + golpeado * 16,
          Math.min(c.floor - 2, c.floor - 19 - sube),
          golpeado * 300,
        );
      }
      bocanadas(c.b, x - 22, c.floor - 10, (c.u - 0.48) / 0.5, 11, SOMBRA3, 9, 2, 6);
      // La guardia rota del que ha picado: se le caen los trozos del escudo.
      const g = c.u - 0.72;
      if (g > 0 && g < 0.9) {
        const X = c.e[0]!.x - 8;
        const Y = c.floor - 17;
        for (let i = 0; i < 22; i++) {
          const an = i * 2.4;
          const r = 4 + 3 * h(2, i);
          const px = X + Math.cos(an) * (r + out(g * 2) * 11);
          const py = Math.min(c.floor + 1, Y + Math.sin(an) * (r + out(g * 2) * 7) + g * g * 46);
          dith(c.b, px, py, tono(c.de('plomo'), i % 4), 1.4 - g * 1.4);
          dith(c.b, px + 1, py, tono(c.de('plomo'), 2 + (i % 2)), 1.4 - g * 1.4);
        }
      }
    },
  },

  finta: {
    cls: 'picaro',
    mano: 'daga',
    color: 'naranja',
    aviso: 'medio',
    dura: 1.9,
    malos: [trol(0.67)],
    carga: () => ({ pose: 'windup', dy: 1 }),
    accion: (u, s) => ({
      h:
        u < 0.3
          ? { pose: 'windup', dy: 2 }
          : {
              pose: entre(u, 0.38, 0.85) ? 'strike' : 'ready',
              dx: vaYVuelve(u, 0.3, 0.44, 0.95, 1.2, s.e[0]! - s.h - CONTACTO + 4),
            },
      e: [u < 0.42 ? { foe: 'windup', u: 1 } : tocado(u, 0.46, 14, 0.8)],
      tiembla: entre(u, 0.46, 0.7) ? 4 : 0,
    }),
    fx: (c) => [
      // El color se le cae: avisaba de naranja y sale de rojo.
      { k: 'icono', x: c.h.x, y: cabeza(c.h) - 8, color: 'rojo', a: (c.u - 0.16) / 0.9 },
      golpe('rojo', c.s.e[0]! - 8, c.floor - 14, c.u, 0.46, true),
      polvo(c, c.s.h + 8, 0.32, 16),
    ],
    encima: (c) => {
      const X = c.s.e[0]! - 20;
      // El tiro de mentira: una copia suya lanza, y el jefe gasta la réplica (el escudo naranja).
      const a = c.u < 0 ? 0 : ventana(c.u, 0, 0.42, 0.06);
      if (a > 0) {
        copia(c.b, { ...c.h, x: c.s.h - 2, feet: c.floor }, a * 0.5, c.de('naranja'));
        const t = c.u / 0.24;
        if (t < 1)
          dagaDeLuz(c.b, c.de('naranja'), c.s.h + 12 + (X - c.s.h - 12) * t, c.floor - 16, 0, 0.55);
      }
      const e = ventana(c.u, 0.08, 0.36, 0.05);
      const f = c.de('naranja');
      for (let v = -17; v <= 17 && e > 0; v++)
        for (let w = -6; w <= 6; w++) {
          const d = Math.hypot(w / 6, v / 17);
          if (d <= 1)
            dith(
              c.b,
              X + w,
              c.floor - 18 + v,
              tono(f, d > 0.8 ? 1 : 2.6),
              e * (d > 0.8 ? 1.2 : 0.45),
            );
        }
      const r = c.u - 0.3;
      if (r > 0 && r < 0.55)
        for (let i = 0; i < 34; i++) {
          const v = (h(7, i) - 0.5) * 34;
          dith(
            c.b,
            X + (h(7, i + 50) - 0.3) * 30 * out(r * 2),
            c.floor - 18 + v + r * r * 60,
            tono(f, 1 + (i % 3)),
            1.3 - r * 2.2,
          );
        }
      const t = c.u - 0.42;
      if (t > 0 && t < 0.35) {
        corte(
          c.b,
          c.de('rojo'),
          c.s.e[0]! - 4,
          c.floor - 14,
          -0.35,
          26,
          4 * (1 - t / 0.35),
          clamp01(t * 12),
          0,
        );
        fogonazo(c.b, c.de('rojo'), c.s.e[0]! - 6, c.floor - 14, 10, 20 * (1 - t * 2.4), 0.5);
      }
      if (t > 0)
        gotas(c.b, c.de('rojo', t), c.s.e[0]! - 4, c.floor - 14, t, 22, {
          an: 0.8,
          abre: 0.9,
          v: 30,
          mas: 40,
        });
    },
    luz: (c) =>
      luzEn(
        c.s.e[0]! - 10,
        c.floor - 15,
        c.u < 0.42 ? '#ffc24a' : '#ff8a6a',
        60,
        c.u < 0.42 ? 0.5 : 1.3 - (c.u - 0.42) * 2,
      ),
  },

  as_en_la_manga: {
    cls: 'picaro',
    mano: 'daga',
    color: 'naranja',
    para: { color: 'azul' },
    dura: 1.8,
    malos: [trol(0.7)],
    accion: (u) => ({
      h: { pose: u < 0.9 ? 'up' : 'ready', sinArma: u < 1, dx: entre(u, PEGA, 0.4) ? -2 : 0 },
      e: [u < 0.5 ? { foe: 'strike', u: 0.5 + u } : {}],
      tiembla: entre(u, PEGA, 0.5) ? 2 : 0,
    }),
    fx: (c) => [
      { k: 'onda', x: c.e[0]!.x - 22, floor: c.floor, dir: -1, len: 58, a: c.u / 0.36, seed: 4 },
    ],
    encima: (c) => {
      const X = c.s.h + 19;
      const Y = c.floor - 19;
      // La carta sale de la manga girando y crece hasta taparle.
      const t = out(c.u / 0.2);
      const k = ventana(c.u, -0.1, 1.05, 0.1);
      const W = 9 * t;
      const H = 15 * t;
      const ancho = W * Math.abs(Math.cos(Math.min(1, c.u / 0.22) * Math.PI * 2));
      const colores = ['rojo', 'naranja', 'amarillo', 'verde', 'azul', 'morado'] as const;
      if (k > 0)
        for (let v = -H; v <= H; v++)
          for (let w = -ancho; w <= ancho; w++) {
            const bx = Math.abs(w) > ancho - 1.3;
            const by = Math.abs(v) > H - 1.3;
            const g = ((Math.atan2(v, w) / Math.PI + 1) * 3 + c.u * 5) % 6;
            const as =
              Math.abs(w) < 4.6 && Math.abs(v) < 6 && Math.abs(w) + Math.abs(v) * 0.75 < 4.8;
            const esq = (w < -ancho + 4 && v < -H + 5) || (w > ancho - 4 && v > H - 5);
            const c0 =
              bx || by
                ? tono(c.de(colores[Math.floor(g)]!), 1.6)
                : as
                  ? col(P.red)
                  : esq
                    ? col(P.wine)
                    : col((w + v) % 7 === 0 ? P.mist : P.white);
            dith(c.b, X + w, Y + v, c0, k * 1.1);
          }
      const q = c.u - PEGA;
      if (q > 0 && q < 0.6) {
        colores.forEach((z, i) =>
          aroDePie(c.b, c.de(z), X + 3, Y + 3, 10 + q * 90 - i * 4, 1.2 - q * 2),
        );
        chispas(c.b, c.de('amarillo'), X + 8, Y + 6, q, 24, 52);
      }
      // Y se deshace en naipes.
      const s = c.u - 0.95;
      if (s > 0)
        for (let i = 0; i < 6; i++) {
          const an = -Math.PI * (0.1 + 0.16 * i);
          pon(
            c.b,
            i % 2 ? CARTA.as : CARTA.dorso,
            X + Math.cos(an) * 34 * out(s * 2),
            Math.min(c.floor + 1, Y + Math.sin(an) * 20 * out(s * 2) + s * s * 50),
            s * (200 + i * 60),
          );
        }
    },
    luz: (c) =>
      luzEn(
        c.s.h + 20,
        c.floor - 18,
        '#fff3c0',
        74,
        c.u < 0.1 ? 0 : 1.2 - Math.abs(c.u - 0.35) * 1.3,
      ),
  },

  carta_marcada: {
    cls: 'picaro',
    mano: 'daga',
    color: 'naranja',
    aviso: 'medio',
    dura: 2.7,
    aliados: [{ cls: 'guerrero', x: 0.46, mano: 'espada' }],
    malos: [saq(0.68)],
    accion: (u, s) => {
      const golpes = [0.55, 0.95, 1.35];
      const i = golpes.findIndex((t) => entre(u, t - 0.12, t + 0.2));
      const d = s.e[0]! - s.a[0]! - CONTACTO;
      return {
        h: { pose: u < 0.3 ? 'thrust' : u > 1.6 && u < 2.3 ? 'up' : 'ready', sinArma: u < 0.5 },
        a: [
          {
            dx:
              u > 0.35 && u < 1.6
                ? d * tramo(u, 0.35, 0.5)
                : u >= 1.6
                  ? Math.round(d * (1 - tramo(u, 1.6, 1.85)))
                  : 0,
            pose: i >= 0 && u > golpes[i]! - 0.02 ? 'strike' : i >= 0 ? 'windup' : 'ready',
          },
        ],
        e: [
          golpes.some((t) => entre(u, t, t + 0.15))
            ? { foe: 'hurt', dx: 3 }
            : tocado(u, 1.95, 16, 0.7),
        ],
        tiembla: entre(u, 1.95, 2.3) ? 4 : 0,
      };
    },
    fx: (c) => [
      ...[0.55, 0.95, 1.35].map((t): ReturnType<typeof golpe> => ({
        k: 'impact',
        x: c.s.e[0]! - 6,
        y: c.floor - 12,
        a: (c.u - t) / 0.35,
        big: false,
      })),
      golpe('naranja', c.s.e[0]!, c.floor - 16, c.u, 1.95, true),
      polvo(c, c.s.e[0]!, 1.97, 28),
    ],
    encima: (c) => {
      const f = c.de('naranja');
      const e = c.e[0]!;
      const t = (c.u - 0.02) / 0.22;
      if (t > 0 && t < 1) {
        const x = c.s.h + 12 + (e.x - 8 - c.s.h - 12) * t;
        for (let d = 0; d < 20; d++) dith(c.b, x - d, c.floor - 17, tono(f, d / 5), 1 - d / 18);
        pon(c.b, CARTA.dorso, x, c.floor - 17, c.u * 1500);
      }
      if (entre(c.u, 0.24, 1.95)) {
        // Clavada en el pecho: cada golpe la enciende un poco más.
        const n = [0.55, 0.95, 1.35].filter((q) => c.u > q).length;
        const X = e.x - 2;
        const Y = e.feet - 15;
        const late = 0.5 + 0.5 * Math.sin(c.u * (8 + n * 9));
        for (let g = 0; g < 360; g += 12) {
          const an = (g * Math.PI) / 180;
          const r = 6 + n * 2.2 + late * 2;
          for (let q = 0; q < 2 + n; q++)
            dith(
              c.b,
              X + Math.cos(an) * (r + q),
              Y + Math.sin(an) * (r + q) * 1.1,
              tono(f, q + 0.5),
              0.25 + n * 0.22,
            );
        }
        pon(c.b, CARTA.as, X, Y, 12);
        for (let i = 0; i < n; i++)
          for (let q = 0; q < 9; q++)
            dot(
              c.b,
              X - 5 + i * 5 + (q % 3),
              cabeza(e) - 9 + Math.floor(q / 3),
              tono(f, q === 4 ? 0 : 2),
            );
      }
      const q = c.u - 1.95;
      if (q > 0) {
        const X = c.s.e[0]!;
        const Y = c.floor - 16;
        if (q < 0.3) {
          fogonazo(c.b, f, X, Y, 16, 40 * (1 - q * 2.4), 0.2);
          for (let i = 0; i < 3; i++) aroDePie(c.b, f, X, Y, 10 + q * 130 - i * 7, 1.3 - q * 3.5);
        }
        for (let i = 0; i < 9; i++) {
          const an = -Math.PI * (0.02 + 0.12 * i);
          const k = q < 0.65;
          if (k)
            pon(
              c.b,
              i % 2 ? CARTA.as : CARTA.dorso,
              X + Math.cos(an) * 56 * out(q * 2),
              Math.min(c.floor, Y + Math.sin(an) * 40 * out(q * 2) + q * q * 60),
              q * (500 + i * 90),
            );
        }
        chispas(c.b, f, X, Y, q, 34, 66);
      }
    },
    luz: (c) =>
      luzEn(
        c.s.e[0]!,
        c.floor - 16,
        '#ffc24a',
        90,
        c.u < 0.24 ? 0 : c.u < 1.95 ? 0.25 + c.u * 0.2 : 1.4 - (c.u - 1.95) * 2,
      ),
  },

  doble_o_nada: {
    cls: 'picaro',
    mano: 'daga',
    color: 'rojo',
    aviso: 'lento',
    dura: 2.3,
    malos: [trol(0.67)],
    carga: () => ({ pose: 'up', sinArma: true }),
    accion: (u, s) => ({
      h:
        u < 0.75
          ? { pose: 'up', sinArma: true }
          : {
              pose: u < 1.0 ? 'up' : u < 1.5 ? 'strike' : 'ready',
              dx: vaYVuelve(u, 0.85, 1.0, 1.6, 1.9, s.e[0]! - s.h - CONTACTO + 4),
              dy: -Math.round(26 * Math.sin(Math.PI * tramo(u, 0.85, 1.02))),
            },
      e: [tocado(u, 1.02, 18, 1)],
      tiembla: entre(u, 1.02, 1.4) ? 6 : 0,
    }),
    fx: (c) => [
      golpe('rojo', c.s.e[0]! - 4, c.floor - 18, c.u, 1.02, true),
      polvo(c, c.s.e[0]!, 1.02, 40, 0.8),
    ],
    encima: (c) => {
      const f = c.de('amarillo');
      const X = c.s.h + 2;
      const Y = c.floor - 42;
      // La moneda gira cada vez más despacio y se planta.
      if (c.u < 0.95) {
        const sube = c.u < 0.16 ? 1 - c.u / 0.16 : 0;
        const q = 14 * c.u - 9 * c.u * c.u;
        const w = c.u > 0.66 ? 1 : Math.abs(Math.cos(q * 2.2));
        const R = 9;
        for (let v = -R; v <= R; v++)
          for (let e = -R * w - 1; e <= R * w + 1; e++) {
            const d = Math.hypot(e / (R * w + 1), v / R);
            if (d > 1) continue;
            const cara =
              Math.abs(e) < 5 * w &&
              Math.abs(v) < 5 &&
              (Math.abs(e / w) + Math.abs(v) < 5.5 || Math.abs(v) < 1.5);
            dith(
              c.b,
              X + e,
              Y + v + sube * 16,
              d > 0.8 ? tono(f, 3.2) : cara ? tono(f, 0.8) : tono(f, 2 + (e + v) / 16),
              1.4 - tramo(c.u, 0.82, 0.95),
            );
          }
        if (c.u > 0.66) {
          const t = c.u - 0.66;
          estrella(c.b, f, X, Y, 26 * Math.sin(Math.PI * clamp01(t / 0.28)), 2);
          for (let i = 0; i < 2; i++) aroDePie(c.b, f, X, Y, 10 + t * 70 - i * 6, 1.1 - t * 4);
        }
      }
      if (entre(c.u, 0.83, 1.15))
        estelaDeSalto(
          c.b,
          c.de('rojo'),
          c.s.h,
          c.s.e[0]! - 20,
          c.floor - 14,
          30,
          (c.u - 0.83) / 0.2,
          5,
        );
      const t = c.u - 1.02;
      if (t > 0) {
        const X1 = c.s.e[0]! - 4;
        const Y1 = c.floor - 18;
        if (t < 0.4) {
          corte(c.b, c.de('rojo'), X1, Y1, 1.15, 46, 7 * (1 - t / 0.4), clamp01(t * 16), 0);
          fogonazo(c.b, c.de('rojo'), X1, Y1, 16, 44 * (1 - t * 2), 0.1);
          for (let i = 0; i < 3; i++)
            aroDePie(c.b, c.de('rojo'), X1, Y1, 10 + t * 130 - i * 8, 1.3 - t * 3);
        }
        // Llueven monedas.
        for (let i = 0; i < 14; i++) {
          const an = -Math.PI * (0.12 + 0.76 * h(13, i));
          const v = 44 + 40 * h(13, i + 20);
          const y = Y1 + Math.sin(an) * v * t * 1.5 + 95 * t * t;
          if (y < c.floor && t < 1.1)
            pon(c.b, MONEDA[Math.floor(c.u * 14 + i) % 2]!, X1 + Math.cos(an) * v * t * 1.2, y);
        }
        quebrado(
          c.b,
          c.de('rojo'),
          X1 - 30 * t,
          c.floor + 1,
          X1 + 50 * Math.min(1, t * 5),
          c.floor + 2,
          3,
          t < 0.5 ? 0 : -1,
        );
      }
    },
    luz: (c) =>
      luzEn(
        c.u < 0.95 ? c.s.h : c.s.e[0]!,
        c.floor - 24,
        c.u < 0.95 ? '#fee761' : '#ff8a6a',
        92,
        c.u < 0.95 ? 0.6 : 1.4 - (c.u - 1) * 1.7,
      ),
  },
};
