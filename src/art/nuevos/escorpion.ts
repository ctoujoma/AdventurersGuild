/**
 * El Escorpión sepulcral (ruinas): una coraza baja, dos pinzas y una cola que le pasa por encima. Abre
 * las pinzas y echa atrás el aguijón, que se hincha de veneno (el aviso); luego lo clava delante. Al
 * morir se le doblan las patas y la cola se le cae encima.
 */
import type { PixelBuffer } from '../pixel';
import { arte, bulto, girado, mezcla, porColor, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, posa, type Tex } from '../talla';
import { polvo, salta, tajo } from '../efectos';
import { aEscala, PI, curva, ese, vuelta } from './comun';
import { pataBicho } from './partes';

const W = 154;
const H = 78;
const K = 0.88;
const X0 = 66;
const suelo = H - 2;
const CAPARA = [
  ['#0c0a14', '#201e30', '#3a3a56', '#5e6288', '#929cbc', '#d4def0'],
  ['#341e0c', '#683f18', '#a06a28', '#d09a44', '#f0cc7c', '#fff2c4'],
  ['#26080e', '#56101a', '#901e24', '#c84234', '#f08058', '#ffc49c'],
] as const;
const VENENO = [
  ['#14481c', '#34a02c', '#94f04c', '#f0ffb0'],
  ['#481450', '#9430a4', '#e07cec', '#ffe0ff'],
  ['#6a3c08', '#d08414', '#ffd040', '#fffbc8'],
] as const;
const PUA = ['#0a080c', '#241c26', '#54465a', '#b8a8b4'] as const;
const POLVO = ['#4c4438', '#7a6c54', '#a89878', '#d2c4a0'];

interface Pose {
  t: number;
  dx: number;
  baja: number;
  torso: number;
  /** La cola: los dos tirones y la punta, desde su raíz; `pica`, hacia dónde mira el aguijón. */
  cola: readonly [Pt, Pt, Pt];
  pica: number;
  gota: number;
  /** Las pinzas: dónde van (desde su arranque), a dónde apuntan y cuánto se abren. */
  pc: readonly [number, number, number, number];
  pl: readonly [number, number, number, number];
  paso: number;
  anda: number;
  ojo: number;
  encoge: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  baja: 0,
  torso: 0,
  cola: [
    [-20, -4],
    [-22, -36],
    [2, -33],
  ],
  pica: 0.9,
  gota: 0.3,
  pc: [14, 3, 0, 0.35],
  pl: [17, -5, -0.25, 0.3],
  paso: 0,
  anda: 0,
  ojo: 1,
  encoge: 0,
};

function bicho(p: Pose, k: number): Talla {
  const s = new Talla(W, H, K);
  const r = CAPARA[k]!;
  const X = X0 + p.dx;
  const P: Pt = [X, suelo - 13 + p.baja];
  const g = girado(P, p.torso);
  /** Las junturas de la coraza, de lado a lado. */
  const placas: Tex = (x, y) => {
    const u = (x - P[0]) * Math.cos(p.torso) + (y - P[1]) * Math.sin(p.torso);
    if (u > 2.5) return 0;
    const q = (((u + Math.abs(y - P[1]) * 0.12) % 5) + 5) % 5;
    return q < 1 ? -0.22 : q > 4 ? 0.07 : 0;
  };

  const pata = (i: number, cerca: boolean) => {
    const a = g([9, 4, -2, -8][i]! + (cerca ? 0 : 3), 3);
    const w = p.paso + i * 1.9 + (cerca ? 0 : PI);
    const abre = [29, 15, -14, -28][i]!;
    const z: Pt = [
      X + abre * (1 - p.encoge * 0.5) + (cerca ? 0 : 4) + Math.sin(w) * 3 * p.anda,
      suelo - Math.max(0, Math.cos(w)) * 3 * p.anda,
    ];
    const q: Pt = [mezcla(a[0], z[0], 0.56), a[1] - 9 - Math.abs(i - 1.5) + (cerca ? 0 : -1.4)];
    pataBicho(s, a, q, z, cerca ? 3.5 : 3, r, { luz: cerca ? 0.04 : -0.2 }, 2.6);
  };
  const pinza = ([x, y, a, ab]: Pose['pc'], cerca: boolean) => {
    const o = g(cerca ? 11 : 13, cerca ? 1 : -2);
    const z: Pt = [o[0] + x, o[1] + y];
    const luz = cerca ? 0.05 : -0.17;
    const codoP: Pt = [o[0] + x * 0.45, o[1] + y * 0.5 + (cerca ? 2.4 : -3)];
    s.trazo(curva(o, codoP, z, 8), [6, 5], r, { luz, une: junta(o, 6) });
    const q = girado(z, a);
    // El dedo de abajo, que se abre, y la palma con el de arriba.
    const qb = girado(q(4, 2.4), a + ab * 0.9);
    s.trazo(curva(qb(0, 0), qb(8, 3.4), qb(14, -1.6), 7), (u) => 4.4 * (1 - u) ** 0.6 + 0.9, r, {
      luz: luz - 0.1,
    });
    const qa = girado(q(5, -1.6), a - ab * 0.5);
    s.masa([bulto(...q(3, 0), 6.4, 5.4, a), bulto(...q(-1, 0.4), 4, 3.8)], r, {
      luz,
      une: junta(z, 4),
    });
    s.trazo(curva(qa(-1, 0), qa(8, -5.4), qa(16, 1.4), 9), (u) => 5.8 * (1 - u) ** 0.6 + 0.9, r, {
      luz: luz + 0.05,
      une: junta(qa(0, 0), 5),
    });
    for (const v of [6, 9]) s.punto(...qa(v, 1.2), r[5]).punto(...qb(v - 1, 0.4), r[4]);
  };
  const cola = () => {
    const o = g(-14, -3);
    const [c1, c2, z] = p.cola.map(([x, y]): Pt => [o[0] + x, o[1] + y]) as [Pt, Pt, Pt];
    const v = Math.sin(p.t) * 1.2;
    const eje = ese(o, c1, [c2[0] + v, c2[1]], [z[0] + v, z[1]], 36);
    // Seis nudos, como cuentas: cada uno asoma por debajo del siguiente.
    for (let i = 0; i < 6; i++) {
      const [a, m, b] = [eje[i * 6]!, eje[i * 6 + 3]!, eje[i * 6 + 6]!];
      const an = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const R = 6 - i * 0.42;
      const largo = Math.max(R * 0.86, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.52);
      s.masa([bulto(...a, R * 0.5)], r, { luz: -0.3, sombra: 0.5 });
      s.masa([bulto(...m, largo, R, an), bulto(...eje[i * 6 + 4]!, largo * 0.8, R * 1.06, an)], r, {
        luz: -0.04 + i * 0.022,
        sombra: 1.1,
      });
    }
    const q = girado(eje[36]!, p.pica);
    const hinche = 1 + p.gota * 0.24;
    s.masa(
      [bulto(...q(2.6, 0), 5.4 * hinche, 4.4 * hinche, p.pica), bulto(...q(7, 0), 3, 2.6)],
      r,
      {
        luz: 0.04,
      },
    );
    // El veneno se le ve por dentro, a lo largo, cuando carga.
    if (p.gota > 0.5)
      s.trazo([q(-0.6, 0.6), q(3, 1), q(8, 0)], [2.2 + p.gota * 1.6, 1.4], VENENO[k]!, {
        luz: p.gota * 0.3,
        sombra: 0.2,
      });
    s.trazo(curva(q(7, 0), q(13, -1), q(18, 5), 8), (u) => 3.4 * (1 - u) ** 0.8 + 0.7, PUA, {
      luz: 0.02,
    });
    if (p.gota > 0.6)
      s.punto(...q(18.4, 6.4), VENENO[k]![2])
        .punto(...q(18.4, 7.4), VENENO[k]![2])
        .punto(...q(18.4, 8.6), VENENO[k]![1]);
  };

  for (const i of [3, 2, 1, 0]) pata(i, false);
  pinza(p.pl, false);
  cola();
  s.masa(
    [
      bulto(...g(-12, -1.4), 7, 5.6),
      bulto(...g(-5, -1.6), 9, 7.4),
      bulto(...g(4, -1.6), 10, 8),
      bulto(...g(11, -0.4), 7.4, 6),
    ],
    r,
    { tex: placas, une: junta(g(-14, -3), 5) },
  );
  // El borde del peto y los ojos, en racimo.
  s.trazo(curva(g(4, -9), g(13, -8), g(17, 0), 7), [1.8, 1.6], r, { luz: 0.26, sombra: 0.3 });
  for (const [x, y] of [
    [10.6, -4.4],
    [13.4, -3.2],
    [15.4, -1.2],
  ] as const)
    s.punto(...g(x, y), p.ojo > 0.5 ? VENENO[k]![2] : r[0]).punto(
      ...g(x + 0.9, y),
      p.ojo > 0.5 ? VENENO[k]![3] : r[0],
    );
  for (const y of [2, 4])
    s.trazo(curva(g(16, y), g(20, y + 2), g(21, y - 1), 4), [2.4, 0.9], r, { luz: -0.06 });
  for (const i of [3, 2, 1, 0]) pata(i, true);
  pinza(p.pc, true);
  return s.borra((_, yy) => yy >= suelo + 1);
}

export const escorpionArt = porColor(3, (k) => {
  const { m, d, con } = posa<Pose>((p) => bicho(p, k), QUIETO);
  const TENSA = m({
    dx: -6,
    baja: -1,
    torso: -0.08,
    cola: [
      [-22, -2],
      [-34, -38],
      [-12, -42],
    ],
    pica: 0.1,
    gota: 1,
    pc: [14, -5, -0.5, 1],
    pl: [16, -11, -0.6, 1],
  });
  const CLAVA = m({
    dx: 7,
    baja: 2,
    torso: 0.14,
    cola: [
      [-12, -32],
      [26, -52],
      [45, -13],
    ],
    pica: 1.15,
    gota: 0.7,
    pc: [14, 5, 0.1, 0.9],
    pl: [16, 0, 0, 0.9],
  });
  const DUELE = m({
    dx: -6,
    baja: 2,
    torso: -0.14,
    cola: [
      [-16, 0],
      [-34, -24],
      [-18, -36],
    ],
    pica: -0.2,
    pc: [11, 4, 0.3, 0.2],
    pl: [13, 0, 0.2, 0.2],
    ojo: 0,
  });
  const MUERTO = m({
    dx: -2,
    baja: 7.4,
    torso: 0.04,
    cola: [
      [-14, -12],
      [-26, -4],
      [-27, 4],
    ],
    pica: 2.8,
    gota: 0,
    pc: [14, 2, 0.16, 0.5],
    pl: [18, -1, 0.1, 0.4],
    ojo: 0,
    encoge: -0.2,
  });
  const charco = (b: PixelBuffer, u: number) =>
    salta(b, [X0 + 58, suelo - 3], u, VENENO[k]!, { lejos: 16, alto: 20, n: 14, tam: 2 });
  return arte(
    'alimana',
    `escorpion${k}`,
    {
      idle: vuelta(10, (t) =>
        d(
          m({
            t,
            baja: 0.3 + Math.sin(t) * 0.5,
            gota: 0.3 + Math.sin(t) * 0.2,
            pc: [14, 3 + Math.sin(t) * 0.8, 0, 0.35 + Math.sin(t * 2) * 0.2],
            pl: [17, -5 - Math.sin(t) * 0.8, -0.25, 0.3 - Math.sin(t * 2) * 0.2],
          }),
        ),
      ),
      windup: hacia(QUIETO, TENSA, 4).map((p, i) => d({ ...p, t: i, paso: i, anda: 0.6 })),
      strike: [
        con(entre(TENSA, CLAVA, 0.55), (b) =>
          tajo(b, [X0 + 4, suelo - 24], 40, 7, -1.9, -0.5, VENENO[k]!),
        ),
        con(CLAVA, (b) => {
          tajo(b, [X0 + 10, suelo - 24], 44, 6, -1.1, 0.35, VENENO[k]!, 0.4);
          charco(b, 0.2);
          polvo(b, X0 + 58, suelo, 0.3, 18, POLVO, { n: 6, r: 3 });
        }),
        con(m({ t: 1 }, CLAVA), (b) => charco(b, 0.55)),
        d(entre(CLAVA, QUIETO, 0.6)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(m({ baja: -2, torso: -0.24, gota: 0.8 }, DUELE)),
        d(entre(DUELE, MUERTO, 0.6)),
        con(MUERTO, (b) => polvo(b, X0 - 6, suelo, 0.35, 52, POLVO, { n: 9 })),
        con(MUERTO, (b) => polvo(b, X0 - 6, suelo, 0.75, 58, POLVO, { n: 9 })),
        d(MUERTO),
      ],
    },
    aEscala(K, { foot: X0, chest: 18, span: 42 }),
  );
});
