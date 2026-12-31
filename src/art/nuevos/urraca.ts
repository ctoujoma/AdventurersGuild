/**
 * La Urraca Remedona (encargos: «algo que imita voces», «un ladrón muy celoso de lo suyo»; bosque):
 * enorme, gorda y cargada de lo que ha robado. Hincha el pecho (el aviso) y grita con la voz de otro,
 * en ondas. Al morir se le cae el botín.
 */
import type { PixelBuffer } from '../pixel';
import {
  Encogido,
  arte,
  azar,
  bulto,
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

const W = 96;
const H = 61;
const X0 = 38;
/** Lo que encoge el dibujo entero, para que ande cerca de los demás corrientes. */
const K = 0.8;
const PLUMA = [
  ['#0c0e1a', '#1c2038', '#2c3c64', '#446ca0', '#84b4d8'],
  ['#1c0c10', '#401820', '#702c30', '#a85440', '#e09868'],
] as const;
const BLANCO = ['#6c7488', '#a8b0c0', '#dce0e4', '#ffffff'] as const;
const PICO = ['#2c1c10', '#6c4418', '#c08828', '#f4cc5c'] as const;
const ORO = ['#6c4410', '#c89020', '#f8d048', '#fffbc0'] as const;
const ONDA = [
  ['#e8b0ff', '#b060e8'],
  ['#ffe890', '#e8a020'],
] as const;

interface Pose {
  t?: number;
  dx?: number;
  y?: number;
  a?: number;
  pecho?: number;
  boca?: number;
  cab?: Pt;
  mira?: number;
  /** El ala: 0, plegada; 1, en alto; -1, abajo. */
  ala?: number;
  ojo?: number;
  grito?: number;
  plumas?: number;
}

function urraca(p: Pose, k: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const R = PLUMA[k]!;
  const suelo = H - 2;
  const t = p.t ?? 0;
  const X = X0 + (p.dx ?? 0);
  const cy = suelo - 18 - (p.y ?? 0);
  const a = p.a ?? 0;
  const g = girado([X, cy], a);
  const pe = p.pecho ?? 0;
  const vuelo = (p.y ?? 0) > 3;
  // La cola, larga y tiesa.
  pieza(b, (q) => {
    const m = Math.sin(t * 2) * 1.2;
    q.poly([g(-8, -2), g(-29, 3 + m), g(-31, 7 + m), g(-26, 8 + m), g(-7, 6)], (x, y) =>
      tono(R, 0.42 - (y - cy) * 0.03 + ((x + y * 2) % 7 < 1 ? 0.24 : 0), x, y, 0.4),
    );
  });
  const ala = (lejos: boolean) => {
    const u = p.ala ?? 0;
    const o = g(lejos ? 1 : -2, -5);
    const luz = lejos ? -0.2 : 0;
    if (!u) {
      if (lejos) return;
      pieza(b, (q) => {
        q.poly(
          [g(3, -7), g(5, 0), g(-3, 7), g(-19, 6 + Math.sin(t) * 0.6), g(-13, 0), g(-6, -7)],
          (x, y) => tono(R, 0.56 - (y - cy) * 0.02 - ((x - y) % 6 === 0 ? 0.24 : 0), x, y, 0.35),
        );
        q.poly([g(4, -5), g(4, 0), g(-4, 1), g(-7, -4)], (x, y) =>
          tono(BLANCO, 0.74 - (y - cy) * 0.03, x, y),
        );
      });
      return;
    }
    for (let i = 6; i >= 0; i--) {
      const w = a + PI + u * (1.35 - i * 0.2) + (lejos ? 0.1 : 0);
      const l = 23 - Math.abs(i - 1.6) * 2;
      const m: Pt = [o[0] - i * 1.1, o[1] + i * 0.7];
      const z: Pt = [m[0] + Math.cos(w) * l, m[1] + Math.sin(w) * l];
      const n: Pt = [-Math.sin(w) * 2.8, Math.cos(w) * 2.8];
      pieza(b, (q) =>
        q.poly(
          [
            m,
            [(m[0] + z[0]) / 2 + n[0], (m[1] + z[1]) / 2 + n[1]],
            z,
            [(m[0] + z[0]) / 2 - n[0], (m[1] + z[1]) / 2 - n[1]],
          ],
          (x, y) => tono(i % 7 === 6 ? BLANCO : R, 0.56 + luz + (i % 2 ? 0.08 : 0), x, y, 0.35),
        ),
      );
    }
    pieza(b, (q) => modela(q, [bulto(o[0] - 3, o[1] + 1, 6.4, 4.4)], BLANCO, { luz }));
  };
  ala(true);
  // Las patas, de alambre con garras.
  const pata = (x: number, lejos: boolean) =>
    pieza(b, (q) => {
      const o = g(x, 9);
      const z: Pt = vuelo ? [o[0] - 3, o[1] + 7] : [X + x + 1, suelo - 1];
      rama(q, [o, [o[0] - 1.4, (o[1] + z[1]) / 2], z], 2.4, 2, PICO, lejos ? -0.2 : 0.1);
      for (const d of [-3, 2, 5])
        q.line(
          Math.round(z[0]),
          Math.round(z[1]),
          Math.round(z[0] + d),
          Math.round(z[1] + (vuelo ? 2 : 1)),
          PICO[lejos ? 1 : 2],
        );
    });
  pata(4, true);
  // El cuerpo: lomo oscuro y barriga blanca.
  pieza(b, (q) => {
    modela(
      q,
      [
        bulto(...g(0, 0), 12 + pe * 1.4, 10 + pe * 1.6, a + 0.2),
        bulto(...g(7, -4), 8 + pe * 2.6, 8.4 + pe * 2),
      ],
      R,
      { luz: 0 },
    );
    modela(q, [bulto(...g(4 + pe, 4), 9 + pe * 2, 6.6 + pe * 1.4, a + 0.3)], BLANCO, {
      luz: 0.34,
      tex: (x, y) => ((x * 2 + y * 3) % 9 === 0 ? -0.2 : 0),
    });
  });
  pata(-2, false);
  ala(false);
  // El cuello y la cabeza.
  const c = p.cab ?? [13, -14 + Math.sin(t) * 0.6];
  const h: Pt = [X + c[0], cy + c[1]];
  const mi = p.mira ?? 0;
  const m = girado(h, mi);
  const bo = p.boca ?? 0;
  // Dentro del pico hay otra boca, con dientes de persona.
  const j = girado(m(4, 1.6), mi + bo * 0.55);
  const s = girado(m(4, 0), mi - bo * 0.4);
  if (bo > 0.3) {
    b.poly([m(2, -1), s(11, 1), m(9, 1), j(10, -1), m(2, 3)], '#5c1024');
    b.ellipse(...m(8, 1), 2.4, 1 + bo * 1.6, ONDA[k]![1]);
    b.ellipse(...m(8, 1), 1.2, bo * 1.2, ONDA[k]![0]);
  }
  pieza(b, (q) =>
    q.poly([j(-2, -1), j(12, -0.4), j(9, 2), j(-1, 3)], (x, y) =>
      tono(PICO, 0.4 - (y - h[1]) * 0.03, x, y),
    ),
  );
  pieza(b, (q) =>
    q.poly([s(-2, -4), s(6, -4), s(14, 0.6), s(13, 1.8), s(-1, 1)], (x, y) =>
      tono(PICO, 0.84 - (y - h[1] + 3) * 0.08, x, y),
    ),
  );
  pieza(b, (q) =>
    modela(q, [bulto(h[0], h[1], 7, 6.4), ...tramo(h, g(7, -5), 6, 7 + pe * 2)], R, { luz: 0.08 }),
  );
  // La cresta despeinada.
  for (const [x, l] of [
    [-4, 7],
    [-1, 8],
    [2, 6],
  ] as const)
    pieza(b, (q) => q.poly([m(x - 1.6, -4), m(x + 1.8, -5), m(x - 5, -5 - l * 0.6)], R[3]));
  const ojo = p.ojo ?? 1;
  const e = m(2.6, -1.4);
  if (ojo > 0.2) {
    b.ellipse(e[0], e[1], 2.6, 2.6 * ojo, '#fff4a0');
    b.rect(Math.round(e[0]), Math.round(e[1]) - 1, 2, 2, '#100814');
  } else
    b.line(Math.round(e[0]) - 2, Math.round(e[1]), Math.round(e[0]) + 2, Math.round(e[1]), R[4]);
  // El botín: un collar con su medallón, una anilla en la cola y una cuchara.
  const cu = curva([h[0] - 6, h[1] + 6], g(9 + pe * 2, 2 + pe), [h[0] + 6, h[1] + 6], 9);
  for (const [i, [x, y]] of cu.entries())
    b.rect(Math.round(x), Math.round(y), 2, 1, ORO[i % 2 ? 1 : 2]!);
  const me = cu[5]!;
  pieza(b, (q) =>
    q.ellipse(me[0], me[1] + 3, 3, 3, (_x, y, d) =>
      d < 0.2 ? '#d02c48' : ORO[y < me[1] + 3 ? 3 : 2]!,
    ),
  );
  pieza(b, (q) =>
    q.poly([g(-21, -0.6), g(-18, -1), g(-17, 7.6), g(-20, 8.4)], (x) => ORO[x % 2 ? 2 : 1]!),
  );
  if (p.grito !== undefined)
    // La voz, en arcos que se abren.
    for (let i = 0; i < 3; i++) {
      const r = 6 + i * 7 + p.grito * 5;
      if (r > 27) continue;
      const o = m(9, 1);
      for (let w = -0.7; w <= 0.7; w += 0.04) {
        const [x, y] = [o[0] + Math.cos(w + mi) * r, o[1] + Math.sin(w + mi) * r];
        if (x < W - 3 && y > 2) {
          b.set(x, y, ONDA[k]![0]);
          b.set(x - 1, y, ONDA[k]![1]);
        }
      }
    }
  if (p.plumas)
    for (let i = 0; i < 8; i++)
      b.rect(
        Math.round(X + (azar(i * 3) - 0.5) * 50),
        Math.round(cy - 14 + azar(i * 5) * 28 * p.plumas),
        3,
        1,
        i % 3 ? R[3] : BLANCO[2],
      );
  return b;
}

/** De espaldas, con el botín desparramado. */
function caida(k: number, u: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const R = PLUMA[k]!;
  const suelo = H - 2;
  const X = X0 - 2;
  const cy = suelo - 6 - (1 - u) * 7;
  pieza(b, (q) =>
    q.poly(
      [
        [X - 8, cy + 3],
        [X - 28, cy + 1],
        [X - 30, Math.min(suelo, cy + 5)],
        [X - 8, Math.min(suelo, cy + 6)],
      ],
      (x, y) => tono(R, 0.4 + ((x + y * 2) % 7 < 1 ? 0.24 : 0), x, y, 0.4),
    ),
  );
  for (let i = 0; i < 5; i++) {
    const w = PI * (1.06 + i * 0.055) + (1 - u) * 0.4;
    pieza(b, (q) =>
      q.poly(
        [
          [X, cy + 3],
          [X + Math.cos(w) * 12, cy + Math.sin(w) * 9 - 1],
          [X + Math.cos(w) * 21, Math.min(suelo, cy + 4 + Math.sin(w) * 16)],
          [X + Math.cos(w) * 12, cy + Math.sin(w) * 9 + 4],
        ],
        R[i % 2 ? 2 : 3]!,
      ),
    );
  }
  for (const x of [-2, 4])
    pieza(b, (q) => {
      rama(
        q,
        [
          [X + x, cy - 5],
          [X + x + 1, cy - 14],
        ],
        2.4,
        2,
        PICO,
        0,
      );
      for (const d of [-3, 0, 3])
        q.line(X + x + 1, Math.round(cy - 14), X + x + 1 + d, Math.round(cy - 17), PICO[2]);
    });
  pieza(b, (q) => {
    modela(q, [bulto(X, cy, 12, 6.4)], R, { luz: 0 });
    modela(q, [bulto(X + 1, cy - 2.4, 10, 4.4)], BLANCO, { luz: 0.12 });
  });
  const h: Pt = [X + 15, suelo - 6 - (1 - u) * 4];
  pieza(b, (q) =>
    q.poly(
      [
        [h[0] + 3, h[1] - 3],
        [h[0] + 15, h[1] - 6],
        [h[0] + 6, h[1] + 0.4],
      ],
      PICO[3],
    ),
  );
  pieza(b, (q) =>
    q.poly(
      [
        [h[0] + 3, h[1] + 1],
        [h[0] + 15, h[1] + 3],
        [h[0] + 4, h[1] + 4],
      ],
      PICO[2],
    ),
  );
  pieza(b, (q) => modela(q, [bulto(h[0], h[1], 7, 5.8)], R, { luz: 0.1 }));
  for (const d of [-1, 0, 1]) {
    b.set(h[0] + 3 + d, h[1] - 1 + d, '#fff4a0');
    b.set(h[0] + 3 - d, h[1] - 1 + d, '#fff4a0');
  }
  // Monedas, el medallón y una llave.
  for (let i = 0; i < 9; i++) {
    const x = X + 4 + (azar(i * 3) - 0.35) * 52 * (0.4 + u * 0.6);
    const y = suelo - 1.4 - (1 - u) * azar(i * 7) * 28;
    pieza(b, (q) => q.ellipse(x, y, 2.4, 1.6, ORO[2]));
    b.set(x - 1, y - 1, ORO[3]);
  }
  pieza(b, (q) =>
    q.ellipse(X + 36, suelo - 3 - (1 - u) * 12, 3, 3, (_x, _y, d) =>
      d < 0.25 ? '#d02c48' : ORO[2],
    ),
  );
  return b;
}

export const urracaArt = porColor(2, (k) => {
  const a = (p: Pose) => urraca(p, k);
  return arte(
    'bestia',
    'urraca',
    {
      idle: vuelta(12, (t, i) =>
        a({
          t,
          cab: [13 + (i > 6 && i < 10 ? 1 : 0), -14 + Math.sin(t) * 0.8],
          mira: i > 6 && i < 10 ? -0.24 : 0,
          pecho: 0.06 * Math.sin(t),
          ojo: i === 3 ? 0 : 1,
          boca: i === 8 ? 0.4 : 0,
        }),
      ),
      windup: [
        a({ t: 1, dx: -1, pecho: 0.4, cab: [12, -16], mira: -0.2 }),
        a({ t: 1.6, dx: -2, pecho: 0.9, cab: [10, -18], mira: -0.5, ala: 0.4 }),
        a({ t: 2.2, dx: -4, pecho: 1.3, cab: [7, -20], mira: -0.8, ala: 0.85 }),
        a({ t: 2.6, dx: -4, pecho: 1.45, cab: [6, -20], mira: -0.85, ala: 0.9 }),
      ],
      strike: [
        a({ t: 3, dx: 1, pecho: 0.7, cab: [16, -14], mira: 0, boca: 1, ala: 0.6, grito: 0 }),
        a({
          t: 3.4,
          dx: 3,
          pecho: 0.3,
          cab: [18, -12],
          mira: 0.08,
          boca: 1.2,
          ala: 0.3,
          grito: 0.6,
        }),
        a({
          t: 3.8,
          dx: 3,
          pecho: 0.1,
          cab: [18, -12],
          mira: 0.08,
          boca: 1.1,
          ala: 0.3,
          grito: 1.2,
        }),
        a({ t: 4.2, dx: 1, cab: [15, -13], boca: 0.4 }),
      ],
      hurt: [
        a({
          t: 1,
          dx: -4,
          y: 5,
          a: -0.2,
          cab: [9, -16],
          mira: -0.5,
          boca: 0.8,
          ojo: 0,
          ala: 0.7,
          plumas: 0.7,
        }),
        a({
          t: 1.6,
          dx: -5,
          y: 1,
          a: -0.08,
          cab: [11, -13],
          mira: -0.2,
          boca: 0.4,
          ojo: 0,
          ala: 0.3,
          plumas: 1.1,
        }),
        a({ t: 2.2, dx: -2, cab: [12, -13] }),
      ],
      down: [
        a({
          t: 1,
          dx: -4,
          y: 5,
          a: -0.2,
          cab: [9, -16],
          mira: -0.5,
          boca: 0.8,
          ojo: 0,
          ala: 0.7,
          plumas: 0.7,
        }),
        a({
          t: 1.6,
          dx: -4,
          y: 4,
          a: -0.5,
          cab: [5, -17],
          mira: -1,
          boca: 1,
          ojo: 0,
          ala: 0.5,
          plumas: 1.1,
        }),
        caida(k, 0),
        caida(k, 0.6),
        caida(k, 1),
      ],
    },
    aEscala(K, { foot: X0, chest: 20, span: 34 }),
  );
});
