/**
 * El Hada espina (bosque): una flor con mal genio. Cabeza de capullo con los pétalos de punta, alas de
 * libélula y espinas por dedos. Se cierra sobre sí misma y se le arremolinan las espinas (el aviso); se
 * abre de golpe y las dispara. Al morir se marchita y cae dando vueltas.
 */
import { PixelBuffer } from '../pixel';
import {
  arte,
  azar,
  bulto,
  girado,
  mezcla,
  porColor,
  type Pt,
  type Rampa,
  otro,
} from '../pinceles';
import { Talla, entre, hacia, junta, posa } from '../talla';
import { polvo, rayas, salta } from '../efectos';
import { aEscala, PI, curva, ese, vuelta } from './comun';

const W = 112;
const H = 66;
const K = 0.88;
const X0 = 40;
const suelo = H - 2;
const PETALO = [
  ['#54102c', '#9c2048', '#dc4470', '#ff88a0', '#ffd0d4'],
  ['#20206c', '#3c44b4', '#6c80ec', '#a8bcff', '#e8f0ff'],
  ['#6a2408', '#b4500c', '#f08c20', '#ffc858', '#fff4b8'],
] as const;
const ALA = [
  ['#6c5c94', '#a89ccc', '#d8d0f0', '#ffffff'],
  ['#3c7c84', '#7cc0c0', '#bcece4', '#ffffff'],
  ['#8c7440', '#ccb478', '#f0e0b0', '#ffffff'],
] as const;
const C = {
  tallo: ['#14240e', '#2c481a', '#4c7428', '#7ca43c', '#b8d468', '#ecf8b0'],
  espina: ['#2c1c14', '#6a4028', '#b07c4c', '#ecd0a0'],
  seco: ['#1e1610', '#40301e', '#6a5232', '#987c50', '#c8b080'],
} as const;
const POLEN = ['#8c7c20', '#dcc83c', '#fff48c', '#ffffff'];

interface Pose {
  t: number;
  dx: number;
  alto: number;
  torso: number;
  cab: readonly [number, number, number];
  /** Las alas: 1, arriba; -1, abajo. */
  ala: number;
  /** La corola: 0, cerrada; 1, abierta de par en par. */
  abre: number;
  mc: Pt;
  ml: Pt;
  ojo: number;
  boca: number;
  seca: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  alto: 20,
  torso: 0.14,
  cab: [0, 0, 0],
  ala: 0.5,
  abre: 0.55,
  mc: [7, 5],
  ml: [9, 1],
  ojo: 1,
  boca: 0,
  seca: 0,
};

/** Un pétalo: nace en `o`, mira hacia `a`, mide `l` y tiene `w` de ancho; `pico`, lo afilado que acaba. */
function petalo(
  s: Talla,
  o: Pt,
  a: number,
  l: number,
  w: number,
  r: Rampa,
  luz: number,
  comba = 0.3,
) {
  const g = girado(o, a);
  const lado = (v: number) =>
    Array.from({ length: 8 }, (_, i): Pt => {
      const u = i / 7;
      return g(
        u * l,
        v * Math.sin(u ** 0.8 * PI) ** 0.9 * w + Math.sin(u * PI * 0.5) * comba * l * 0.4,
      );
    });
  s.tela(
    [...lado(-1), ...lado(1).reverse()],
    r,
    (x, y) => {
      const u = ((x - o[0]) * Math.cos(a) + (y - o[1]) * Math.sin(a)) / l;
      const v = (-(x - o[0]) * Math.sin(a) + (y - o[1]) * Math.cos(a)) / w;
      return 0.34 + u * 0.44 - Math.abs(v) * 0.08;
    },
    { luz, sombra: 0.8 },
  );
}

/** Las espinas que vuelan: cada una, su sitio, hacia dónde apunta y lo que mide. */
function espinas(b: PixelBuffer, l: readonly (readonly [number, number, number, number])[]): void {
  const q = otro(b);
  for (const [x, y, a, n] of l) {
    const g = girado([x, y], a);
    q.poly([g(-n * 0.6, -1.5), g(n * 0.7, 0), g(-n * 0.6, 1.5), g(-n * 0.3, 0)], (X, Y) =>
      -(X - x) * Math.sin(a) + (Y - y) * Math.cos(a) < 0 ? C.espina[3] : C.espina[1],
    );
  }
  b.blit(q.outlined(() => '#160c08').crop(1, 1, b.w, b.h), 0, 0);
}

function bicho(p: Pose, k: number): Talla {
  const s = new Talla(W, H, K);
  const seco = p.seca > 0.5;
  const tallo = seco ? C.seco : C.tallo;
  const flor = seco ? C.seco : PETALO[k]!;
  const X = X0 + p.dx;
  const P: Pt = [X, suelo - 9 - p.alto];
  const g = girado(P, p.torso);

  const ala = (lejos: boolean) => {
    const f = p.ala;
    const o = g(lejos ? 0 : -2, -5);
    const luz = lejos ? -0.2 : 0.04;
    const r = ALA[k]!;
    for (const [a, l, w] of [
      [-PI + 0.62 + f * 0.62, 23, 4.4],
      [-PI - 0.22 + f * 0.4, 18, 3.8],
    ] as const) {
      const q = a + (lejos ? 0.24 : 0);
      petalo(s, o, q, l, w, r, luz, 0.1);
      const v = girado(o, q);
      s.trazo([o, v(l * 0.8, l * 0.03)], [1.2, 0.7], r, { luz: luz - 0.3, sombra: 0 });
    }
  };
  const brazo = (h: Pt, q: Pt, luz: number) => {
    const z: Pt = [h[0] + q[0], h[1] + q[1]];
    const c: Pt = [mezcla(h[0], z[0], 0.5) - 1, mezcla(h[1], z[1], 0.5) + 2.6];
    s.trazo(curva(h, c, z, 6), [2.6, 1.9], tallo, { luz, une: junta(h, 2.4) });
    const a = Math.atan2(z[1] - c[1], z[0] - c[0]);
    for (const d of [-0.5, 0, 0.5])
      s.trazo(
        [z, [z[0] + Math.cos(a + d) * 5.6, z[1] + Math.sin(a + d) * 5.6]],
        [2, 0.6],
        C.espina,
        { luz: luz + 0.16, sombra: 0.5 },
      );
  };
  const pierna = (x: number, luz: number) => {
    const o = g(x, 4);
    const v = Math.sin(p.t + x) * 1.2;
    s.trazo(
      ese(o, [o[0] - 1, o[1] + 5], [o[0] - 5 + v, o[1] + 6], [o[0] - 6 + v, o[1] + 12], 8),
      (u) => 3 * (1 - u) ** 0.8 + 0.7,
      tallo,
      { luz },
    );
    s.trazo(
      [
        [o[0] - 2, o[1] + 5],
        [o[0] + 1.4, o[1] + 4],
      ],
      [1.6, 0.6],
      C.espina,
      { luz: luz + 0.1 },
    );
  };

  if (!seco) ala(true);
  brazo(g(1.6, -4), p.ml, -0.16);
  pierna(1.6, -0.16);
  pierna(-1, 0);
  s.masa([bulto(...g(0, -3), 3.2, 4.4), bulto(...g(0, 2), 3.4, 3.2)], tallo, {});
  // La falda de pétalos.
  for (const [a, l, z] of [
    [2.5, 8, -0.14],
    [0.7, 8, -0.16],
    [2, 9, 0.02],
    [1.15, 9, -0.04],
    [1.56, 9.6, 0.08],
  ] as const)
    petalo(s, g(0, 0.6), a + p.torso - (p.abre - 0.5) * (1.56 - a) * 0.5, l, 2.9, flor, z, 0);

  // La cabeza: la corola por detrás y el capullo por delante.
  const gh = girado(g(0.8 + p.cab[0], -12.6 + p.cab[1]), p.cab[2] + p.torso * 0.5);
  const a0 = p.cab[2] + p.torso * 0.5;
  for (const [i, l, z] of [
    [-2, 11, -0.12],
    [2, 9.6, -0.16],
    [-1, 13, 0.0],
    [1, 11.6, -0.06],
    [0, 13.6, 0.08],
  ] as const)
    petalo(s, gh(-0.6, -1.4), a0 - 1.95 + i * (0.16 + p.abre * 0.56), l, 3.6, flor, z, i * 0.12);
  s.masa([bulto(...gh(0, 0), 5.8, 5.4), bulto(...gh(2.2, 1.6), 4, 3.4)], tallo, { luz: 0.14 });
  s.trazo([gh(-5, 0), gh(-10, -2.6)], [3, 0.7], tallo, { luz: 0.06 });
  // Los ojos, rasgados y enormes; la boca, una costura de dientes.
  for (const [x, w] of [
    [0.4, 2.9],
    [5, 1.9],
  ] as const)
    if (p.ojo > 0.5) {
      s.tela(
        [gh(x - w, -2.8), gh(x + w * 0.9, -0.2), gh(x + w * 0.5, 2.2), gh(x - w * 0.8, 1.6)],
        ['#12060e'],
        0.5,
        {
          sombra: 0,
        },
      );
      s.punto(...gh(x - 0.6, -0.6), PETALO[k]![3])
        .punto(...gh(x + 0.4, 0), PETALO[k]![4])
        .punto(...gh(x - 0.4, 0.6), PETALO[k]![3]);
    } else s.trazo([gh(x - w, 0.2), gh(x + w * 0.8, 0.6)], [1.1, 1], ['#12060e'], { sombra: 0 });
  if (p.boca > 0.4)
    s.masa([bulto(...gh(3.2, 3.8), 2.1, 1.5)], ['#12060e', '#3c0c1c'], { sombra: 0 });
  else s.trazo([gh(1, 3.4), gh(2.4, 4), gh(5, 3.2)], [1.1, 1], ['#12060e'], { sombra: 0 });
  if (!seco) ala(false);
  brazo(g(-1.6, -4), p.mc, 0.06);
  return s;
}

/** Marchita, en el suelo. */
function caida(k: number): PixelBuffer {
  const s = new Talla(W, H, K);
  const y = suelo;
  const X = X0;
  const r = C.seco;
  for (const [a, l] of [
    [PI + 0.3, 17],
    [PI + 0.06, 20],
  ] as const)
    petalo(s, [X + 2, y - 3], a, l, 3, ALA[k]!, -0.2, 0.05);
  s.trazo(ese([X + 4, y - 3], [X + 10, y - 6], [X + 13, y - 1], [X + 19, y - 1], 8), [2.6, 0.7], r);
  s.trazo(ese([X + 4, y - 3], [X + 9, y - 9], [X + 14, y - 6], [X + 17, y - 4], 8), [2.6, 0.7], r, {
    luz: -0.1,
  });
  s.masa([bulto(X + 1, y - 3.4, 5, 2.8)], r, {});
  for (const a of [0.5, -0.2, -0.9]) petalo(s, [X + 2, y - 3], a, 7, 2.6, r, 0.02, 0);
  for (const [a, l] of [
    [PI - 0.5, 11],
    [PI + 0.9, 10],
    [PI + 0.4, 13],
    [PI - 0.05, 13],
  ] as const)
    petalo(s, [X - 7, y - 4], a, l, 3, r, 0.04 - Math.abs(a - PI) * 0.08, 0.1);
  s.masa([bulto(X - 6, y - 4.6, 5.4, 4.6)], r, { luz: 0.14 });
  s.trazo(
    [
      [X - 8, y - 5.6],
      [X - 5, y - 5],
    ],
    [1.1, 1],
    ['#12060e'],
    { sombra: 0 },
  );
  s.trazo(curva([X - 1, y - 4], [X - 4, y - 1], [X - 9, y - 0.6], 5), [2, 0.8], r, { luz: 0.1 });
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

export const hadaArt = porColor(3, (k) => {
  const { m, d, con } = posa<Pose>((p) => bicho(p, k), QUIETO);
  const CIERRA = m({
    dx: -5,
    alto: 23,
    torso: -0.12,
    cab: [0, 1, 0.14],
    abre: 0,
    mc: [4, 3],
    ml: [5, 1],
    ojo: 0,
  });
  const ABRE = m({
    dx: 2,
    alto: 20,
    torso: 0.26,
    cab: [1, 0, 0],
    abre: 1.2,
    mc: [10, -3],
    ml: [10, -6],
    boca: 1,
  });
  const DUELE = m({
    dx: -6,
    alto: 21,
    torso: -0.5,
    cab: [-1, 1, -0.4],
    mc: [6, 7],
    ml: [8, 5],
    ojo: 0,
    boca: 1,
  });
  const bate = (i: number) => (i % 2 ? -0.6 : 0.9);
  const hojas = (b: PixelBuffer, u: number) =>
    salta(b, [X0 - 2, suelo - 24], u, PETALO[k]!, { lejos: 24, alto: 14, n: 12, tam: 2, cae: 26 });
  return arte(
    'bestia',
    `hada${k}`,
    {
      idle: vuelta(8, (t, i) =>
        d(
          m({
            t,
            alto: 20 + Math.sin(t) * 2,
            ala: bate(i),
            abre: 0.55 + Math.sin(t) * 0.12,
            mc: [7, 5 + Math.sin(t) * 0.8],
          }),
        ),
      ),
      windup: hacia(QUIETO, CIERRA, 4).map((p, i) =>
        con({ ...p, t: i, ala: bate(i), ojo: i > 1 ? 0 : 1 }, (b) =>
          espinas(
            b,
            Array.from({ length: 3 + i * 2 }, (_, j) => {
              const a = (j / (3 + i * 2)) * PI * 2 + i * 0.7;
              const R = 21 - i * 1.2;
              return [
                X0 + p.dx + Math.cos(a) * R,
                suelo - 16 - p.alto + Math.sin(a) * R * 0.62,
                a + PI / 2,
                6,
              ] as const;
            }),
          ),
        ),
      ),
      strike: [0.16, 0.5, 0.86]
        .map((u, i) =>
          con(m({ t: i, ala: bate(i) }, ABRE), (b) => {
            if (i < 2) rayas(b, X0 + 20 + i * 18, suelo - 40, suelo - 16, 18, POLEN, i, 5);
            espinas(
              b,
              Array.from({ length: 6 }, (_, j) => {
                const a = (j - 2.5) * 0.11 + 0.12;
                const l = 14 + u * (44 + azar(j) * 8);
                return [X0 + 8 + Math.cos(a) * l, suelo - 32 + Math.sin(a) * l, a, 8] as const;
              }),
            );
          }),
        )
        .concat(
          con(entre(ABRE, QUIETO, 0.5), (b) =>
            salta(b, [X0 + 62, suelo - 22], 0.5, C.espina, { lejos: 12, alto: 10, n: 9 }),
          ),
        ),
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map((p, i) =>
        d({ ...p, ala: bate(i) }),
      ),
      down: [
        d(DUELE),
        con(m({ alto: 14, torso: -1.3, cab: [0, 0, -0.3], abre: 1 }, DUELE), (b) => hojas(b, 0.25)),
        con(m({ alto: 5, torso: -2.3, cab: [0, 1, 0], abre: 1.1, seca: 1 }, DUELE), (b) =>
          hojas(b, 0.5),
        ),
        ...[0.4, 0.8].map((u) => {
          const b = caida(k);
          polvo(b, X0, suelo, u, 24, POLEN, { n: 6, r: 3 });
          hojas(b, 0.4 + u * 0.6);
          return b;
        }),
        caida(k),
      ],
    },
    aEscala(K, { foot: X0, chest: 32, span: 20, vuela: 14 }),
  );
});
