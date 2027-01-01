/**
 * El Topo zapador (sierra): una bola de pelo con palas por zarpas, la nariz en estrella y un casco con
 * su vela. Se yergue con las dos zarpas en alto (el aviso) y las clava: la piedra revienta delante. Al
 * morir se cae de morros y se le apaga la vela.
 */
import type { PixelBuffer } from '../pixel';
import { arte, bulto, girado, porColor, tramo, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, pelo, posa } from '../talla';
import { estacas, onda, polvo, salta } from '../efectos';
import { aEscala, PI, curva, vuelta } from './comun';
import { garras } from './partes';

const W = 134;
const H = 64;
const K = 0.88;
const X0 = 46;
const suelo = H - 2;
const PELO = [
  ['#121018', '#242230', '#3c3a4c', '#5c5a6c', '#86848e', '#b8b6b4'],
  ['#24140e', '#462a1a', '#70482c', '#9c6e44', '#c89c68', '#ecd0a0'],
] as const;
const PANUELO = [
  ['#4c1014', '#942420', '#d84c34', '#ff9468'],
  ['#14344c', '#20648c', '#40a0c0', '#98e0e4'],
] as const;
const C = {
  rosa: ['#5c2830', '#a4545c', '#e08c88', '#ffc8b8'],
  una: ['#3c3028', '#847058', '#d0bc94', '#fff6d8'],
  laton: ['#3c2a10', '#84601c', '#cc9c3c', '#f8dc88', '#fffbd8'],
  cera: ['#a89878', '#e0d4b0', '#fffbe8'],
  hierro: ['#1a1d24', '#3a414c', '#626e7a', '#94a2a8', '#ccd8d8', '#f8fffc'],
} as const;
const LLAMA = ['#d8480c', '#ffa024', '#ffe878', '#fffbe0'];
const ROCA = ['#201e24', '#3a383e', '#5e5c60', '#8a8886', '#b8b4a8'];
const POLVO = ['#4c4438', '#7a6c54', '#a89878', '#d2c4a0'];

interface Pose {
  t: number;
  dx: number;
  baja: number;
  torso: number;
  cab: readonly [number, number, number];
  mc: Pt;
  ml: Pt;
  /** Hacia dónde miran las palas. */
  ac: number;
  al: number;
  vela: number;
  ojo: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  baja: 0,
  torso: 0.24,
  cab: [0, 0, 0],
  mc: [5, 10],
  ml: [11, 9],
  ac: 0.9,
  al: 0.6,
  vela: 1,
  ojo: 1,
};

function cabeza(
  s: Talla,
  gh: (x: number, y: number) => Pt,
  a: number,
  k: number,
  p: Pick<Pose, 't' | 'vela' | 'ojo'>,
): void {
  const r = PELO[k]!;
  const lana = pelo(0.35, 0.08, gh(0, 0), 4, 1.5);
  s.masa(
    [
      bulto(...gh(-1, 0), 7.6, 6.8),
      bulto(...gh(4.4, 1.6), 5.6, 4.6),
      ...tramo(gh(7, 2.2), gh(12.6, 2.8), 3.6, 2.2),
    ],
    r,
    { luz: 0.06, tex: lana, une: junta(gh(-5, 3), 6) },
  );
  // La nariz en estrella: se mueve sin parar.
  const n = gh(14, 2.8);
  for (let i = 0; i < 8; i++) {
    const q = a + (i / 8) * PI * 2 + 0.3;
    const l = 4 + Math.sin(p.t * 3 + i * 1.9) * 0.8;
    s.trazo([n, [n[0] + Math.cos(q) * l * 0.72, n[1] + Math.sin(q) * l]], [2, 1], C.rosa, {
      luz: 0.04 + (i % 2) * 0.12,
      sombra: 0.5,
    });
  }
  s.masa([bulto(n[0], n[1], 1.6, 1.8)], C.rosa, { luz: -0.16, sombra: 0.3 });
  s.trazo([gh(9.6, 5), gh(9.8, 7.4)], [2, 1.5], C.cera, { luz: 0.2, sombra: 0.3 });
  for (const [x, y] of [
    [6, 7.6],
    [4.4, 6],
  ] as const)
    s.trazo([gh(9, 4), gh(x, y)], [0.9, 0.7], [r[5]], { sombra: 0 });
  if (p.ojo > 0.5)
    s.punto(...gh(4.4, -0.6), '#08060a')
      .punto(...gh(5.4, -0.6), '#ffffff')
      .punto(...gh(4.4, 0.4), '#08060a');
  else s.trazo([gh(3.4, -0.2), gh(6, 0)], [1.1, 1], ['#08060a'], { sombra: 0 });
  // El casco y la vela.
  s.masa(
    [bulto(...gh(-2, -4.6), 7.6, 4.8, a - 0.06), bulto(...gh(-2, -2.6), 8, 2.4, a - 0.06)],
    C.hierro,
    {
      luz: 0.02,
    },
  );
  s.trazo([gh(-10.4, -1.2), gh(7.4, -2.4)], [2.6, 2.4], C.laton, { luz: 0.16, sombra: 0.9 });
  s.trazo([gh(-9, 0), gh(-4, 6)], [1.5, 1.4], ['#3a2416', '#6a4228'], { sombra: 0.5 });
  const v0 = gh(3, -7.4);
  const v1 = gh(3.4, -11.4);
  s.trazo([v0, v1], [3.4, 3], C.cera, { luz: 0.06 });
  s.masa([bulto(...gh(3, -6.8), 3.4, 1.7)], C.laton, { luz: 0.1 });
  if (p.vela > 0.1) s.llama(v1[0], v1[1] + 1.4, 7.4 * p.vela, p.t * 2, LLAMA);
}

function bicho(p: Pose, k: number): Talla {
  const s = new Talla(W, H, K);
  const r = PELO[k]!;
  const X = X0 + p.dx;
  const P: Pt = [X, suelo - 14 + p.baja];
  const g = girado(P, p.torso);
  const lana = pelo(0.9, 0.08, P, 4.4, 1.6);

  const pie = (x: number, luz: number) => {
    s.masa([bulto(X + x, suelo - 2.4, 5, 2.6)], C.rosa, { luz });
    garras(s, [X + x + 3, suelo - 2], 0.1, 4.6, C.una, {
      n: 3,
      abre: 0.4,
      g: 1.9,
      luz,
      gancho: 0.1,
    });
  };
  const pala = (h: Pt, q: Pt, a: number, luz: number) => {
    const z: Pt = [h[0] + q[0], h[1] + q[1]];
    s.masa([...tramo(h, z, 5.2, 4)], r, { luz, tex: lana, une: junta(h, 5.4) });
    const o: Pt = [z[0] + Math.cos(a) * 3, z[1] + Math.sin(a) * 3];
    s.masa([bulto(o[0], o[1], 5.2, 4.8, a)], C.rosa, { luz });
    for (let i = 0; i < 4; i++) {
      const q = a + (i - 1.5) * 0.5;
      const u: Pt = [o[0] + Math.cos(q) * 4, o[1] + Math.sin(q) * 4];
      const w = a + (i - 1.5) * 0.3;
      s.trazo([u, [u[0] + Math.cos(w) * 8.4, u[1] + Math.sin(w) * 8.4]], [2.9, 1.1], C.una, {
        luz: luz + 0.1 - (i % 2) * 0.08,
        sombra: 1,
      });
    }
  };

  s.trazo(curva(g(-10, 6), g(-16, 7), g(-19, 2 + Math.sin(p.t) * 1.2), 5), [3.4, 1.6], C.rosa, {
    luz: -0.1,
  });
  pie(8, -0.16);
  pala(g(5, -8), p.ml, p.al, -0.17);
  s.masa(
    [bulto(...g(-1, 2), 12.6, 11.4), bulto(...g(1, -5), 10.6, 9.4), bulto(...g(-6, 5), 9, 8)],
    r,
    { tex: lana },
  );
  s.masa([bulto(...g(6.4, 3), 6, 7.4)], r, { luz: 0.16, sombra: 0.2, tex: lana });
  pie(-3, 0.02);
  const gh = girado(g(5 + p.cab[0], -16.4 + p.cab[1]), p.cab[2]);
  // El pañuelo al cuello.
  s.tela(
    [g(-7, -9), g(-13, -5 + Math.sin(p.t) * 0.8), g(-12, 0 + Math.sin(p.t) * 0.8), g(-6, -5)],
    PANUELO[k]!,
    0.44,
  );
  cabeza(s, gh, p.cab[2], k, p);
  s.trazo(curva(g(-7, -9), g(2, -3), g(11, -9), 8), [4.4, 3.8], PANUELO[k]!, { luz: 0.02 });
  pala(g(-3.4, -6), p.mc, p.ac, 0.05);
  return s;
}

function caido(k: number): PixelBuffer {
  const s = new Talla(W, H, K);
  const r = PELO[k]!;
  const y = suelo;
  const X = X0;
  const lana = pelo(0.2, 0.08, [X, y], 4.4, 1.6);
  for (const [x, l] of [
    [-13, -0.1],
    [-9, 0.05],
  ] as const) {
    s.masa([bulto(X + x, y - 2.4, 3, 2.6)], C.rosa, { luz: l });
    garras(s, [X + x - 2, y - 2], PI, 4, C.una, { n: 3, abre: 0.4, g: 1.8, luz: l, gancho: -0.1 });
  }
  s.masa([bulto(X - 4, y - 8, 12, 8.4), bulto(X + 6, y - 7, 9.4, 7.2)], r, { tex: lana });
  s.trazo(curva([X + 9, y - 13], [X + 14, y - 8], [X + 13, y - 1], 6), [4.4, 3.4], PANUELO[k]!, {});
  cabeza(s, girado([X + 20, y - 6], 0.24), 0.24, k, { t: 1, vela: 0, ojo: 0 });
  s.masa([...tramo([X + 2, y - 5], [X + 11, y - 3], 4.4, 3.8), bulto(X + 14, y - 3, 4.6, 3.4)], r, {
    luz: 0.05,
    tex: lana,
  });
  s.masa([bulto(X + 16, y - 2.6, 4.4, 3)], C.rosa, { luz: 0.05 });
  garras(s, [X + 18, y - 2.4], 0, 9, C.una, { n: 4, abre: 0.24, g: 3, luz: 0.1, gancho: 0.1 });
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

export const topoArt = porColor(2, (k) => {
  const { m, d, con } = posa<Pose>((p) => bicho(p, k), QUIETO);
  const YERGUE = m({
    dx: -5,
    baja: -2,
    torso: -0.14,
    cab: [-1, 0, -0.24],
    mc: [3, -13],
    ml: [10, -14],
    ac: -1.2,
    al: -1,
    vela: 1.3,
  });
  const CLAVA = m({
    dx: 7,
    baja: 2,
    torso: 0.66,
    cab: [2, 2, 0.16],
    mc: [13, 13],
    ml: [15, 7],
    ac: 1,
    al: 0.9,
    vela: 0.7,
  });
  const DUELE = m({
    dx: -6,
    torso: -0.14,
    cab: [-2, 1, -0.34],
    mc: [7, 2],
    ml: [12, -2],
    ac: -0.2,
    al: -0.3,
    vela: 0.5,
    ojo: 0,
  });
  const piedra = (b: PixelBuffer, u: number) => {
    estacas(
      b,
      [
        [X0 + 38, 14, 0.1],
        [X0 + 48, 24, 0.2],
        [X0 + 59, 18, 0.3],
        [X0 + 68, 10, 0.36],
      ],
      suelo,
      u,
      ROCA,
      0.3,
    );
    onda(b, X0 + 40, suelo, u * 0.9, 34, POLVO, [1], 7);
  };
  return arte(
    'bestia',
    `topo${k}`,
    {
      idle: vuelta(8, (t) =>
        d(
          m({
            t,
            baja: 0.3 + Math.sin(t) * 0.6,
            cab: [Math.sin(t * 2) * 0.5, 0, Math.sin(t) * 0.05],
            mc: [5, 10 + Math.sin(t) * 0.6],
          }),
        ),
      ),
      windup: hacia(QUIETO, YERGUE, 4).map((p, i) => d({ ...p, t: i })),
      strike: [
        con(CLAVA, (b) => {
          piedra(b, 0.35);
          polvo(b, X0 + 34, suelo, 0.25, 20, POLVO, { n: 7 });
        }),
        con(m({ t: 1 }, CLAVA), (b) => {
          piedra(b, 1);
          salta(b, [X0 + 50, suelo - 16], 0.35, ROCA, { lejos: 20, alto: 20, n: 12, tam: 2 });
        }),
        con(m({ t: 2, dx: 5 }, CLAVA), (b) => {
          piedra(b, 0.9);
          salta(b, [X0 + 50, suelo - 16], 0.7, ROCA, { lejos: 24, alto: 22, n: 12, tam: 2 });
        }),
        con(entre(CLAVA, QUIETO, 0.6), (b) => piedra(b, 0.4)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(
          m({
            dx: -1,
            baja: 3,
            torso: 0.7,
            cab: [2, 3, 0.4],
            mc: [12, 8],
            ml: [14, 6],
            vela: 0.3,
            ojo: 0,
          }),
        ),
        ...[0.3, 0.7].map((u) => {
          const b = caido(k);
          polvo(b, X0 + 4, suelo, u, 46, POLVO, { n: 9 });
          return b;
        }),
        caido(k),
      ],
    },
    aEscala(K, { foot: X0, chest: 20, span: 32 }),
  );
});
