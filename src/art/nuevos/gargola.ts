/**
 * La Gárgola de Canalón (ruinas): piedra con cuernos y alas rotas, en cuclillas sobre su cornisa.
 * Hace gárgaras con la boca llena de luz (el aviso) y suelta el chorro del tejado. Al morir se
 * vuelve estatua otra vez… y se parte.
 */
import type { PixelBuffer } from '../pixel';
import {
  Encogido,
  arte,
  azar,
  bulto,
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
import { aEscala, PI, curva, facetas, vuelta } from './comun';

const W = 105;
const H = 51;
const X0 = 37;
/** Lo que encoge el dibujo entero, para que ande cerca de los demás corrientes. */
const K = 0.9;
const PIEDRA = [
  ['#1a1c26', '#343846', '#565c6c', '#828a98', '#b4bcc4', '#dce0e0'],
  ['#221a16', '#44362c', '#6c5a48', '#98846a', '#c4b090', '#ecdcbc'],
] as const;
const AGUA = [
  ['#0c4c5c', '#1c98a8', '#70e8e0', '#f0ffff'],
  ['#5c2c08', '#d07818', '#ffc848', '#fffbd8'],
] as const;
const MUSGO = ['#24381c', '#446428', '#74943c'] as const;

interface Pose {
  t?: number;
  dx?: number;
  baja?: number;
  cab?: number;
  boca?: number;
  carga?: number;
  /** Las alas: abiertas (1) o plegadas (0). */
  ala?: number;
  chorro?: number;
  ojo?: number;
  salto?: number;
}

function gargola(p: Pose, k: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const [R, A] = [PIEDRA[k]!, AGUA[k]!];
  const suelo = H - 2;
  const t = p.t ?? 0;
  const X = X0 + (p.dx ?? 0);
  const y0 = suelo - 7 - (p.salto ?? 0);
  const cy = y0 - 12 + (p.baja ?? 0);
  const grano = (x: number, y: number) =>
    azar(Math.floor(x / 2) * 7 + Math.floor(y / 2) * 13) > 0.85 ? -0.18 : 0;
  // La cornisa.
  pieza(b, (q) => {
    for (let y = suelo - 6; y <= suelo; y++) {
      const l = y < suelo - 3 ? 17 : 14;
      for (let x = -l; x <= l; x++) {
        const junta = (x + 40) % 12 === 0 && y > suelo - 4;
        q.set(
          X0 - 1 + x,
          y,
          tono(
            R,
            0.5 -
              x * 0.008 +
              (y === suelo - 6 ? 0.24 : y === suelo - 3 ? -0.24 : 0) -
              (junta ? 0.3 : 0) +
              grano(x, y),
            x,
            y,
            0.35,
          ),
        );
      }
    }
  });
  for (let i = 0; i < 14; i++)
    b.rect(X0 - 17 + i * 2 + (i % 3), suelo - 6 + (i % 2), 2, 1, MUSGO[i % 3]!);
  // Las alas de murciélago, de piedra, con una mella.
  const ala = (lejos: boolean) => {
    const u = p.ala ?? 0.35;
    const o: Pt = [X + (lejos ? 3 : -3), cy - 7];
    const luz = lejos ? -0.22 : -0.02;
    const co: Pt = [o[0] - 7 - u * 5, o[1] - 13 - u * 5];
    const dedos: Pt[] = [
      [co[0] - 6 - u * 9, co[1] - 1 + u * 1],
      [co[0] - 7 - u * 5, co[1] + 12 - u * 1],
      [co[0] - 1 - u * 2, co[1] + 21 - u * 2],
    ];
    pieza(b, (q) => {
      const borde: Pt[] = [
        o,
        co,
        dedos[0]!,
        [(dedos[0]![0] + dedos[1]![0]) / 2 + 3, (dedos[0]![1] + dedos[1]![1]) / 2],
        dedos[1]!,
        [(dedos[1]![0] + dedos[2]![0]) / 2 + 2, (dedos[1]![1] + dedos[2]![1]) / 2 - 2],
        dedos[2]!,
      ];
      q.poly(borde, (x, y) => tono(R, 0.42 + luz + grano(x, y) - (y - co[1]) * 0.006, x, y, 0.35));
      rama(q, [o, co], 4, 3.4, R, 0.1 + luz);
      for (const d of dedos) rama(q, [co, d], 2.4, 1, R, 0.16 + luz);
    });
  };
  ala(true);
  // La cola, que cuelga y acaba en punta de lanza.
  pieza(b, (q) => {
    const z: Pt = [X - 18, y0 - 6 + Math.sin(t) * 1.6];
    rama(q, curva([X - 6, y0 - 4], [X - 13, y0 + 2], z, 8), 4, 2, R, -0.08);
    q.poly(
      [
        [z[0] - 3, z[1] + 1],
        [z[0] - 1, z[1] - 6],
        [z[0] + 3, z[1]],
      ],
      R[3],
    );
  });
  const pata = (x: number, lejos: boolean) =>
    pieza(b, (q) => {
      const luz = lejos ? -0.22 : 0.04;
      modela(
        q,
        [
          bulto(X + x, y0 - 5, 6, 5.4, -0.4),
          ...tramo([X + x + 3, y0 - 4], [X + x + 2, y0 - 1.6], 3, 2.4),
        ],
        R,
        { luz, tex: grano },
      );
      for (const i of [0, 3, 6])
        q.poly(
          [
            [X + x + 1 + i, y0 - 2.6],
            [X + x + 4.4 + i, y0 + 0.6],
            [X + x + 0.4 + i, y0 + 0.6],
          ],
          R[lejos ? 3 : 5],
        );
    });
  pata(1, true);
  pieza(b, (q) =>
    modela(q, [bulto(X - 1, cy + 2, 7.4, 8.6, 0.2), bulto(X + 3, cy - 5, 7.4, 6.6)], R, {
      luz: 0,
      tex: grano,
    }),
  );
  for (const y of [-1, 2, 5])
    b.line(Math.round(X + 3), Math.round(cy + y), Math.round(X + 7), Math.round(cy + y - 1), R[1]);
  pata(-6, false);
  // Los brazos: garras apoyadas en el borde.
  const brazo = (x: number, lejos: boolean) =>
    pieza(b, (q) => {
      const o: Pt = [X + x, cy - 5];
      const z: Pt = [X + x + 7, y0 - 1];
      const c = codo(o, z, 8.4, 8.4, 1);
      const luz = lejos ? -0.24 : 0.06;
      modela(q, [...tramo(o, c, 3.4, 2.8), ...tramo(c, z, 2.6, 2.4)], R, { luz, tex: grano });
      for (const i of [-2, 1, 4])
        q.poly(
          [
            [z[0] + i - 1.4, z[1]],
            [z[0] + i + 1.6, z[1]],
            [z[0] + i + 1.4, z[1] + 4],
          ],
          R[lejos ? 3 : 5],
        );
    });
  brazo(6, true);
  ala(false);
  brazo(1, false);
  // La cabeza: cuernos atrás, morro de león y la mandíbula del canalón.
  const h = girado([X + 9, cy - 12], (p.cab ?? 0) + Math.sin(t) * 0.02);
  const bo = p.boca ?? 0.12;
  const car = p.carga ?? 0;
  const cuerno = (dx: number, luz: number) =>
    pieza(b, (q) =>
      rama(q, curva(h(-2 + dx, -4), h(-6 + dx, -12), h(-14 + dx, -11), 7), 5, 1.2, R, luz),
    );
  cuerno(4, -0.2);
  const j = girado(h(1, 4), (p.cab ?? 0) + bo * 0.75);
  pieza(b, (q) => {
    modela(q, tramo(j(0, 0), j(10, 0.4), 3.6, 2.4), R, { luz: -0.1, tex: grano });
    for (const i of [5, 9]) q.poly([j(i - 1.4, -1.6), j(i + 1.4, -1.6), j(i, -5)], R[5]);
  });
  if (bo > 0.35) {
    b.poly([h(2, 2), h(11, 3), j(9, -2), j(1, -1)], car > 0 ? A[1] : '#0c0a10');
    if (car > 0) b.ellipse(...h(7, 4.6), 3 * car, 2.4 * car, A[3]);
  }
  pieza(b, (q) => {
    modela(q, [bulto(...h(0, 0), 7.4, 6.6), bulto(...h(7, 1), 5.4, 4)], R, {
      luz: 0.06,
      tex: grano,
    });
    for (const i of [5, 8, 11]) q.poly([h(i - 1.2, 4), h(i + 1.2, 4), h(i, 7)], R[5]);
    q.poly([h(-4, -1), h(-11, -5), h(-7, 3)], R[3]);
  });
  cuerno(0, 0.08);
  // El ceño y los ojos.
  pieza(b, (q) => rama(q, [h(0, -5), h(7, -2.6)], 3, 2.4, R, -0.1));
  const ojo = p.ojo ?? 1;
  if (ojo > 0.2) {
    b.rect(Math.round(h(3.4, -1.4)[0]), Math.round(h(3.4, -1.4)[1]), 3, 2, A[2]);
    b.set(...h(4.6, -1.4), A[3]);
  }
  b.set(...h(11.4, -0.6), R[0]);
  if (p.chorro !== undefined) {
    // El chorro: sale en arco y salpica.
    const o = h(11, 5);
    const u = p.chorro;
    const lx = 14 + u * 16;
    const z: Pt = [Math.min(W - 10, o[0] + lx), Math.min(suelo - 2, o[1] + lx * 0.75)];
    pieza(
      b,
      (q) => {
        const c = curva(o, [o[0] + lx * 0.62, o[1] + 1], z, 12);
        rama(q, c, 5, 9, A, 0.02);
        rama(
          q,
          c.map(([x, y]): Pt => [x, y - 1.6]),
          1.6,
          3,
          A,
          0.5,
        );
      },
      A[0],
    );
    if (u >= 1)
      for (let i = 0; i < 13; i++) {
        const w = -PI * (0.05 + (i / 12) * 0.9);
        const r = 5 + azar(i * 3) * 8;
        b.rect(
          Math.round(z[0] + Math.cos(w) * r),
          Math.round(z[1] + Math.sin(w) * r),
          2,
          2,
          A[1 + (i % 3)]!,
        );
      }
  }
  return b;
}

/** Los cascotes. */
function partida(k: number, u: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const R = PIEDRA[k]!;
  const suelo = H - 2;
  const e = 1 - u;
  const cascote = (x: number, y: number, r: number, a: number, luz = 0.5) =>
    pieza(b, (q) => {
      const g = girado([X0 + x, Math.min(suelo - r * 0.72, suelo - y)], a);
      const v = Array.from({ length: 6 }, (_, i): Pt => {
        const w = (i / 6) * PI * 2;
        const d = r * (0.8 + azar(i * 7 + x) * 0.4);
        return g(Math.cos(w) * d, Math.sin(w) * d * 0.86);
      }).map(([a2, c2]): Pt => [a2, Math.min(suelo, c2)]);
      facetas(q, g(-1, -1), v, R, luz);
    });
  cascote(-11, 6 + e * 10, 7, 0.3 + e);
  cascote(4, 5 + e * 14, 6.4, 1.1 - e, 0.44);
  cascote(-3, 11 + e * 14, 5.4, 0.6);
  cascote(13, 3 + e * 8, 4.4, 0.2);
  cascote(-20, 3 + e * 6, 4, 0.9);
  // Un ala clavada.
  pieza(b, (q) =>
    q.poly(
      [
        [X0 - 16, suelo - 6],
        [X0 - 21, suelo - 20 - e * 5],
        [X0 - 13, suelo - 15],
        [X0 - 9, suelo - 19 - e * 4],
        [X0 - 8, suelo - 8],
      ],
      (x, y) => tono(R, 0.42 - (x - X0) * 0.004, x, y),
    ),
  );
  // La cabeza, de lado, con la boca abierta.
  const h = girado([X0 + 23 + u * 4, suelo - 6 - e * 16], 0.5 + u * 0.4);
  pieza(b, (q) => rama(q, curva(h(-2, -4), h(-6, -11), h(-12, -10), 6), 5, 1.2, R, 0));
  pieza(b, (q) => {
    modela(q, [bulto(...h(0, 0), 6.4, 5.6), bulto(...h(6, 1), 4.4, 3.4)], R, { luz: 0.06 });
    for (const i of [4, 7]) q.poly([h(i - 1.2, 3.6), h(i + 1.2, 3.6), h(i, 6)], R[5]);
  });
  b.rect(Math.round(h(2.6, -1)[0]), Math.round(h(2.6, -1)[1]), 2, 2, R[0]);
  for (let i = 0; i < 12; i++)
    b.rect(
      Math.round(X0 + (azar(i * 3) - 0.45) * 60),
      Math.round(suelo - 1 - e * azar(i * 5) * 26),
      2,
      2,
      R[2 + (i % 3)]!,
    );
  for (let y = suelo + 1; y < H; y++) for (let x = 0; x < W; x++) b.set(x, y, 0);
  return b;
}

export const gargolaArt = porColor(2, (k) => {
  const a = (p: Pose) => gargola(p, k);
  return arte(
    'grande',
    'gargola',
    {
      idle: vuelta(12, (t, i) =>
        a({
          t,
          baja: Math.sin(t) > 0.3 ? 1 : 0,
          ala: 0.3 + 0.08 * Math.sin(t),
          ojo: i === 9 ? 0 : 1,
        }),
      ),
      windup: [
        a({ t: 1, dx: -1, baja: 1, cab: -0.15, boca: 0.4, carga: 0.4 }),
        a({ t: 1.6, dx: -2, cab: -0.4, boca: 0.7, carga: 0.8, ala: 0.7 }),
        a({ t: 2.2, dx: -3, cab: -0.55, boca: 0.9, carga: 1.1, ala: 1 }),
        a({ t: 2.6, dx: -3, cab: -0.6, boca: 1, carga: 1.35, ala: 1.05 }),
      ],
      strike: [
        a({ t: 3, dx: 1, cab: 0, boca: 1, carga: 1, ala: 0.9, chorro: 0.3 }),
        a({ t: 3.4, dx: 3, baja: 2, cab: 0.15, boca: 1.1, carga: 1, ala: 0.7, chorro: 1 }),
        a({ t: 3.8, dx: 3, baja: 2, cab: 0.15, boca: 1, carga: 0.9, ala: 0.6, chorro: 1.1 }),
        a({ t: 4.2, dx: 1, baja: 1, boca: 0.4, carga: 0.3 }),
      ],
      hurt: [
        a({ t: 1, dx: -4, baja: 2, cab: -0.35, boca: 0.8, ojo: 0, ala: 0.8 }),
        a({ t: 1.6, dx: -4, baja: 3, cab: -0.1, boca: 0.4, ojo: 0, ala: 0.1 }),
        a({ t: 2.2, dx: -2, baja: 1, ala: 0.2 }),
      ],
      down: [
        a({ t: 1, dx: -4, baja: 2, cab: -0.35, boca: 0.8, ojo: 0, ala: 0.8 }),
        a({ t: 1.6, dx: -3, cab: -0.6, boca: 1, ojo: 0, ala: 1 }),
        partida(k, 0),
        partida(k, 0.6),
        partida(k, 1),
      ],
    },
    aEscala(K, { foot: X0, chest: 26, span: 32 }),
  );
});
