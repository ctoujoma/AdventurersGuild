/**
 * El Cerrojo Andante (encargos: «un cerrojo enano»; ruinas): un candado enorme con patas de hierro,
 * un ojo de cerradura encendido y el arco por mandíbula. Abre el arco (el aviso) y lo cierra de golpe
 * delante. Al morir salta el arco, se apaga el ojo y se sienta.
 */
import type { PixelBuffer } from '../pixel';
import {
  Encogido,
  arte,
  codo,
  girado,
  modela,
  pieza,
  porColor,
  rama,
  tono,
  tramo,
  type Pt,
} from '../pinceles';
import { aEscala, PI, curva, vuelta } from './comun';

const W = 87;
const H = 57;
const X0 = 30;
/** Lo que encoge el dibujo entero, para que ande cerca de los demás corrientes. */
const K = 0.84;
const METAL = [
  ['#14161e', '#2c303c', '#50566a', '#828a9c', '#c0c8d4', '#f0f4f8'],
  ['#20120a', '#4c2c10', '#84541c', '#c0882c', '#ecc058', '#fff0a8'],
] as const;
const LUZ = [
  ['#6a1c08', '#e06018', '#ffb840', '#fff4c0'],
  ['#0c3a5c', '#1c8cd0', '#70e0ff', '#f0ffff'],
] as const;
const ACERO = ['#181a22', '#3a3e4a', '#6c7280', '#a8aeb8', '#e8ecf0'] as const;

interface Pose {
  t?: number;
  dx?: number;
  baja?: number;
  gira?: number;
  /** El arco: lo que gira alrededor de su pata (0, cerrado; negativo, hacia atrás). */
  arco?: number;
  sube?: number;
  ojo?: number;
  mira?: number;
  sin?: boolean;
  salta?: Pt;
  chispa?: number;
}

function cerrojo(p: Pose, k: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const M = METAL[k]!;
  const L = LUZ[k]!;
  const suelo = H - 2;
  const t = p.t ?? 0;
  const X = X0 + (p.dx ?? 0);
  const cy = suelo - 17 + (p.baja ?? 0);
  const g = girado([X, cy], p.gira ?? 0);
  // Las patas: cuatro, de hierro forjado, dobladas como las de una araña.
  const pata = (x: number, px: number, lejos: boolean, i: number) =>
    pieza(b, (q) => {
      const h = g(x, 8);
      const z: Pt = [X + px, suelo - 1 - (p.sin ? 0 : Math.max(0, Math.sin(t + i * 1.7)) * 1.4)];
      const c = codo(h, z, 8, 11, px > 0 ? -1 : 1);
      const luz = lejos ? -0.36 : -0.16;
      modela(q, tramo(h, c, 1.9, 1.7), ACERO, { luz });
      rama(q, [c, z], 3.2, 1.2, ACERO, luz);
      q.ellipse(c[0], c[1], 2.2, 2.2, ACERO[lejos ? 2 : 3]);
    });
  pata(5, 18, true, 0);
  pata(-5, -14, true, 1);
  // La cadena de atrás, con la llave que perdió.
  const cad = curva(g(-11, 2), [X - 20, cy + 6], [X - 21 + Math.sin(t) * 1.4, suelo - 9], 7);
  pieza(b, (q) =>
    cad.forEach(([x, y], i) =>
      i % 2
        ? q.rect(Math.round(x), Math.round(y) - 1, 2, 3, ACERO[3])
        : q.ellipse(x, y, 1.8, 1.4, ACERO[2]),
    ),
  );
  const ll = cad.at(-1)!;
  pieza(b, (q) => {
    q.ellipse(ll[0], ll[1] + 1, 2.8, 2.6, (_x, _y, d) => (d < 0.25 ? '#1a120c' : METAL[1][4]));
    q.rect(Math.round(ll[0]), Math.round(ll[1]) + 3, 1, 5, METAL[1][4]);
    q.rect(Math.round(ll[0]) + 1, Math.round(ll[1]) + 5, 2, 1, METAL[1][3]);
    q.rect(Math.round(ll[0]) + 1, Math.round(ll[1]) + 7, 2, 1, METAL[1][3]);
  });
  // El arco: gira sobre la pata de delante, así que se abre hacia atrás y muerde hacia delante.
  const arco = (o: (x: number, y: number) => Pt) =>
    pieza(b, (q) => {
      const pts = Array.from({ length: 15 }, (_, i): Pt => {
        const w = PI - (i / 14) * PI;
        return o(-7.5 + Math.cos(w) * 7.5, -9 - Math.sin(w) * 9);
      });
      rama(q, [o(-15, i0), ...pts, o(0, 1)], 5, 5, ACERO, -0.06);
      // La punta, con dientes.
      for (const [y, s] of [
        [-3, 1],
        [-7, 1],
      ] as const)
        q.poly([o(-13, y), o(-13, y - 3), o(-13 + 3.6 * s, y - 1.4)], ACERO[4]);
    });
  const i0 = -1;
  if (!p.sin) {
    const pie = g(8, -9 - (p.sube ?? 0));
    arco(girado(pie, (p.gira ?? 0) + (p.arco ?? 0)));
  }
  // El cuerpo: un bloque de cantos matados, con remaches y una banda.
  const v: Pt[] = [
    g(-12, -8),
    g(-9, -11),
    g(9, -11),
    g(12, -8),
    g(12, 4),
    g(8, 11),
    g(-8, 11),
    g(-12, 4),
  ];
  pieza(b, (q) => {
    q.poly(v, (x, y) => {
      const [c, s] = [Math.cos(-(p.gira ?? 0)), Math.sin(-(p.gira ?? 0))];
      const [dx, dy] = [x + 0.5 - X, y + 0.5 - cy];
      const [u, w] = [dx * c - dy * s, dx * s + dy * c];
      const canto = Math.max(Math.abs(u) / 12, Math.abs(w) / 11);
      const placa = Math.hypot(u - 1, w) < 8.4;
      const borde = Math.abs(Math.hypot(u - 1, w) - 8.4) < 0.7;
      return tono(
        M,
        0.62 -
          u * 0.018 -
          w * 0.022 +
          (canto > 0.86 ? (w < 0 || u < -9 ? 0.2 : -0.18) : 0) +
          (borde ? -0.3 : placa ? 0.08 : 0),
        x,
        y,
        0.35,
      );
    });
  });
  for (const [x, y] of [
    [-9.6, -8],
    [9, -8],
    [-9.6, 4],
    [9, 4],
  ] as const) {
    const [rx, ry] = g(x, y);
    b.rect(Math.round(rx) - 1, Math.round(ry) - 1, 2, 2, M[5]);
    b.set(rx + 1, ry + 1, M[0]);
  }
  // El ojo de la cerradura.
  const ojo = p.ojo ?? 1;
  const m = p.mira ?? 0;
  pieza(
    b,
    (q) => {
      q.ellipse(...g(1, -2.4), 4.6, 4.6, '#0a080e');
      q.poly([g(-0.8, 0), g(2.8, 0), g(4.4, 7.4), g(-2.4, 7.4)], '#0a080e');
    },
    M[0],
  );
  if (ojo > 0) {
    const e = g(1.6 + m, -2.4);
    b.ellipse(e[0], e[1], 3.2, 3.2 * ojo, L[1]);
    b.ellipse(e[0] + 0.4, e[1], 2, 2.2 * ojo, L[2]);
    b.set(e[0], e[1] - 1, L[3]);
    b.set(e[0] + 1, e[1] - 1, L[3]);
    b.line(
      ...(g(1, 2).map(Math.round) as [number, number]),
      ...(g(1, 6).map(Math.round) as [number, number]),
      L[0],
    );
  }
  pata(-9, -20, false, 2);
  pata(9, 13, false, 3);
  if (p.salta) {
    const o = girado(p.salta, p.arco ?? 0);
    arco((x, y) => {
      const [X2, Y2] = o(x + 7.5, y + 9);
      return [X2, Y2];
    });
  }
  if (p.chispa !== undefined)
    for (let i = 0; i < 9; i++) {
      const w = -PI * 0.75 + (i / 8) * PI * 1.1;
      const r = 4 + p.chispa * 9;
      const [x, y] = [X + 32 + Math.cos(w) * r, cy + 4 + Math.sin(w) * r];
      b.line(
        Math.round(x),
        Math.round(y),
        Math.round(x + Math.cos(w) * 3),
        Math.round(y + Math.sin(w) * 3),
        i % 2 ? L[3] : L[2],
      );
    }
  return b;
}

export const cerrojoArt = porColor(2, (k) => {
  const a = (p: Pose) => cerrojo(p, k);
  return arte(
    'grande',
    'cerrojo',
    {
      idle: vuelta(12, (t, i) =>
        a({
          t,
          baja: Math.sin(t) > 0.2 ? 1 : 0,
          sube: 0.5 + Math.sin(t) * 0.5,
          mira: Math.round(Math.sin(t)),
          ojo: i === 8 ? 0.2 : 1,
        }),
      ),
      windup: [
        a({ t: 1, dx: -1, baja: 2, sube: 0 }),
        a({ t: 1.5, dx: -2, sube: 3, arco: 0.3, gira: -0.06 }),
        a({ t: 2, dx: -4, baja: -1, sube: 3, arco: -0.45, gira: -0.14 }),
        a({ t: 2.4, dx: -4, baja: -1, sube: 3, arco: -0.55, gira: -0.15 }),
      ],
      strike: [
        a({ t: 3, dx: 3, sube: 2, arco: 1.4, gira: 0.05 }),
        a({ t: 3.4, dx: 7, baja: 2, sube: 0, arco: 2.75, gira: 0.12, chispa: 0.3 }),
        a({ t: 3.8, dx: 7, baja: 2, sube: 0, arco: 2.65, gira: 0.1, chispa: 0.9 }),
        a({ t: 4.2, dx: 3, sube: 1, arco: 1.1 }),
      ],
      hurt: [
        a({ t: 1, dx: -4, baja: 2, gira: -0.18, ojo: 0.3, sube: 2, arco: 0.2 }),
        a({ t: 1.6, dx: -4, baja: 3, gira: 0.08, ojo: 0.3 }),
        a({ t: 2.2, dx: -2, baja: 1, ojo: 0.7 }),
      ],
      down: [
        a({ t: 1, dx: -4, baja: 2, gira: -0.18, ojo: 0.3, sube: 2, arco: 0.2 }),
        a({ t: 1.6, dx: -3, gira: 0.06, ojo: 0.6, sin: true, salta: [X0 + 10, H - 43], arco: 0.7 }),
        a({
          t: 2,
          dx: -4,
          baja: 3,
          gira: -0.1,
          ojo: 0.3,
          sin: true,
          salta: [X0 + 24, H - 32],
          arco: 1.7,
        }),
        a({
          t: 2.4,
          dx: -4,
          baja: 6,
          gira: -0.16,
          ojo: 0,
          sin: true,
          salta: [X0 + 32, H - 11],
          arco: 2.8,
        }),
        a({
          t: 2.4,
          dx: -4,
          baja: 6,
          gira: -0.14,
          ojo: 0,
          sin: true,
          salta: [X0 + 34, H - 10],
          arco: 3,
        }),
      ],
    },
    aEscala(K, { foot: X0, chest: 18, span: 30 }),
  );
});
