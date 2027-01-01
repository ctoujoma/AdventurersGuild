/**
 * La Mandrágora (bosque y encargos de hierbas): una raíz con cara que no soporta que la arranquen. Se
 * encoge tomando aire (el aviso) y chilla hasta tirar de espaldas. Al morir cae panza arriba y se le
 * mustian las hojas.
 */
import type { PixelBuffer } from '../pixel';
import { arte, bulto, girado, porColor, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, posa, type Tex } from '../talla';
import { ecos, polvo, salta } from '../efectos';
import { curva, vuelta } from './comun';

const W = 96;
const H = 60;
const X0 = 32;
const suelo = H - 2;
const RAIZ = [
  ['#24140e', '#4a2c1a', '#7a5028', '#a87a3e', '#d0a862', '#f0d49a'],
  ['#2a1030', '#541c50', '#8a3a78', '#c070a0', '#ecb4cc', '#fff0f0'],
] as const;
const HOJA = [
  ['#0e2410', '#1e4618', '#356e24', '#589a34', '#90c850'],
  ['#0c2420', '#164a38', '#287450', '#48a068', '#88cc88'],
] as const;
const C = {
  hueco: ['#0a0508', '#1c0c10', '#3a1618'],
  flor: ['#3c1450', '#7a34a0', '#b870d8', '#ecc0ff'],
} as const;
const TIERRA = ['#3a2a1e', '#5e4630', '#866848', '#ae8e66'];
const LUZ = ['#a89060', '#e0d090', '#fffbe0', '#ffffff'];

interface Pose {
  t: number;
  dx: number;
  baja: number;
  gira: number;
  /** Lo que se aplasta (negativo) o se estira. */
  estira: number;
  boca: number;
  ojo: number;
  brazos: number;
  /** Hacia dónde le van las hojas. */
  pelo: number;
  mustia: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  baja: 0,
  gira: 0.04,
  estira: 0,
  boca: 0.15,
  ojo: 1,
  brazos: 0,
  pelo: 0,
  mustia: 0,
};

function bicho(p: Pose, k: number): Talla {
  const s = new Talla(W, H);
  const r = RAIZ[k]!;
  const X = X0 + p.dx;
  const P: Pt = [X, suelo - 13 + p.baja];
  const g0 = girado(P, p.gira);
  const g = (x: number, y: number): Pt => g0(x * (1 - p.estira * 0.25), y * (1 + p.estira * 0.3));
  const arrugas: Tex = (x, y) => {
    const v = (y - P[1]) / (1 + p.estira * 0.3) + Math.sin((x - P[0]) * 0.5) * 0.8 + 60;
    return v % 4.4 < 0.9 ? -0.17 : 0;
  };
  /** Una raíz que hace de pierna o brazo, con dos raicillas en la punta. */
  const raiz = (a: Pt, m: Pt, z: Pt, w: number, luz: number) => {
    const q = Math.atan2(z[1] - m[1], z[0] - m[0]);
    for (const o of [-0.6, 0.5])
      s.trazo(
        [z, [z[0] + Math.cos(q + o) * 4.6, Math.min(suelo, z[1] + Math.sin(q + o) * 4.6)]],
        [1.9, 0.6],
        r,
        { luz, sombra: 0.5 },
      );
    s.trazo(curva(a, m, z, 8), [w, 1.9], r, { luz, tex: arrugas, une: junta(a, w * 0.9) });
  };

  const B = p.brazos;
  raiz(g(5, 4), [X + 9, suelo - 6], [X + 8, suelo - 1], 6, -0.16);
  raiz(g(6, -4), g(13, -2 - B * 5), g(15 + B * 2, 3 - B * 13), 4.4, -0.16);
  // Las hojas de detrás y la flor.
  const hoja = (a: number, l: number, luz: number, i: number) => {
    const o = g(-0.4, -14);
    const q = a + p.pelo + Math.sin(p.t + i * 1.4) * 0.07;
    const cae = 3 + p.mustia * 16;
    const pts = curva(
      o,
      [o[0] + Math.cos(q) * l * 0.6, o[1] + Math.sin(q) * l * 0.66 - 2],
      [o[0] + Math.cos(q) * l, Math.min(suelo - 1, o[1] + Math.sin(q) * l + cae)],
      9,
    );
    s.trazo(pts, (u) => 6.4 * Math.sin(0.3 + u * 2.75) ** 0.8 + 0.5, HOJA[k]!, {
      luz: luz - p.mustia * 0.2,
      sombra: 0.8,
      tex: (x, y) => {
        // El nervio del medio.
        let m = 9;
        for (const v of pts) m = Math.min(m, Math.hypot(v[0] - x, v[1] - y));
        return m < 0.9 ? 0.16 : 0;
      },
    });
  };
  for (const [a, l, z, i] of [
    [-2.7, 15, -0.14, 0],
    [-0.5, 15, -0.14, 1],
    [-2.1, 18, 0, 2],
    [-1.05, 18, -0.02, 3],
  ] as const)
    hoja(a, l, z, i);
  // El cuerpo, como un nabo gordo.
  s.masa(
    [
      bulto(...g(0, 2), 8.4, 7.4),
      bulto(...g(0.4, -6), 7.4, 7.4),
      bulto(...g(0, -12), 4, 3.6),
      bulto(...g(-1, 7), 5.6, 4.4),
    ],
    r,
    { tex: arrugas },
  );
  hoja(-1.6, 14, 0.06, 4);
  for (const [x, y] of [
    [-2, -17],
    [2.4, -18],
    [0.4, -20],
  ] as const) {
    const o = g(x, y);
    s.masa([bulto(o[0] + p.pelo * 5, o[1] + p.mustia * 4, 1.9, 1.7)], C.flor, { luz: 0.12 });
  }
  // La cara: dos huecos y una boca que le ocupa media raíz.
  for (const [x, w] of [
    [-0.6, 2.2],
    [5, 1.8],
  ] as const) {
    if (p.ojo > 0.5) {
      s.masa([bulto(...g(x, -7), w, 2 + p.boca * 0.5)], C.hueco, { luz: -0.2, sombra: 0.4 });
      s.punto(...g(x + 0.4, -7), '#ffe070');
    } else s.trazo([g(x - 1.6, -7.6), g(x + 1.4, -6.6)], [1.1, 1.1], C.hueco, { sombra: 0 });
  }
  s.trazo([g(-3.4, -10.4), g(0.6, -9)], [1.4, 1.2], r, { luz: -0.24, sombra: 0 });
  s.trazo([g(7, -10), g(4, -9)], [1.4, 1.2], r, { luz: -0.24, sombra: 0 });
  s.masa([bulto(...g(2.4, -0.6 + p.boca), 2.4 + p.boca * 1.6, 1.3 + p.boca * 4)], C.hueco, {
    luz: -0.16,
    sombra: 0.5,
  });
  if (p.boca > 0.5)
    s.masa([bulto(...g(2.6, 2 + p.boca * 2), 2, 1.3)], ['#7a2430', '#b84a50', '#e88a80'], {
      luz: 0.1,
      sombra: 0,
    });
  raiz(g(-4, 5), [X - 8, suelo - 6], [X - 7, suelo - 1], 6.4, 0.02);
  raiz(g(-6, -4), g(-13, -2 - B * 5), g(-14 - B * 2, 4 - B * 15), 4.8, 0.05);
  return s;
}

/** Panza arriba, con las hojas mustias. */
function caida(k: number, u: number): PixelBuffer {
  const s = new Talla(W, H);
  const r = RAIZ[k]!;
  const y = suelo;
  const X = X0;
  const arrugas: Tex = (x) => ((x + 60) % 4.4 < 0.9 ? -0.17 : 0);
  for (const [a, l, z] of [
    [2.9, 17, -0.1],
    [3.5, 14 + u * 3, 0],
    [2.6, 13, 0.04],
  ] as const) {
    const o: Pt = [X - 10, y - 6];
    s.trazo(
      curva(
        o,
        [o[0] + Math.cos(a) * l * 0.5, o[1] - 5 - u * 7],
        [o[0] + Math.cos(a) * l, Math.min(y - 1, o[1] + 4 - u * 6)],
        8,
      ),
      (v) => 5.6 * Math.sin(0.3 + v * 2.75) ** 0.8 + 0.5,
      HOJA[k]!,
      { luz: z - 0.14 + u * 0.1 },
    );
  }
  const pata = (x: number, l: number, luz: number) =>
    s.trazo(curva([X + 10, y - 6], [X + 16, y - 11 - u * 3], [X + x, y - l], 7), [5.4, 1.4], r, {
      luz,
      tex: arrugas,
      une: junta([X + 10, y - 6], 4),
    });
  pata(21, 11 + u * 5, -0.14);
  s.masa(
    [
      bulto(X + 4, y - 7, 8.4, 7),
      bulto(X - 4, y - 6.6, 7.4, 6.6),
      bulto(X - 10, y - 5.6, 3.6, 3.6),
    ],
    r,
    { tex: arrugas },
  );
  for (const q of [-6, -1])
    s.trazo(
      [
        [X + q - 1, y - 11],
        [X + q + 1, y - 9.4],
      ],
      [1.1, 1.1],
      C.hueco,
      { sombra: 0 },
    );
  s.masa([bulto(X + 3, y - 10, 2, 1.8)], C.hueco, { luz: -0.16, sombra: 0.5 });
  pata(24, 4 + u * 6, 0.02);
  s.trazo(curva([X - 2, y - 4], [X + 2, y + 1], [X + 9, y - 1], 6), [4, 1.4], r, { luz: 0.05 });
  for (const [x, yy] of [
    [-15, 1.6],
    [-19, 2],
  ] as const)
    s.masa([bulto(X + x, y - yy, 1.9, 1.7)], C.flor, { luz: 0.1 });
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

export const mandragoraArt = porColor(2, (k) => {
  const { m, d, con } = posa<Pose>((p) => bicho(p, k), QUIETO);
  const ENCOGE = m({ dx: -3, baja: 3, gira: -0.16, estira: -0.7, boca: 0, brazos: 0.9, pelo: 0.3 });
  const CHILLA = m({ dx: 3, baja: -2, gira: 0.12, estira: 0.5, boca: 1, brazos: 0.5, pelo: -0.9 });
  const DUELE = m({
    dx: -4,
    baja: 1,
    gira: -0.3,
    estira: -0.2,
    boca: 0.6,
    ojo: 0,
    brazos: 0.8,
    pelo: 0.5,
  });
  const TUMBA = m({
    dx: -3,
    baja: 4,
    gira: -0.7,
    estira: -0.2,
    boca: 0.5,
    ojo: 0,
    brazos: 1,
    pelo: 0.3,
    mustia: 0.5,
  });
  const o: Pt = [X0 + 10, suelo - 14];
  return arte(
    'alimana',
    `mandragora${k}`,
    {
      idle: vuelta(10, (t) =>
        d(
          m({
            t,
            gira: 0.04 + Math.sin(t) * 0.07,
            estira: Math.sin(t * 2) * 0.06,
            brazos: 0.1 + Math.sin(t) * 0.08,
          }),
        ),
      ),
      windup: hacia(QUIETO, ENCOGE, 4).map((p, i) => d({ ...p, t: i * 0.7 })),
      strike: [0.5, 0.78, 1]
        .map((u, i) =>
          con(m({ t: i * 3, dx: 3 - i * 0.7, pelo: -0.9 - (i % 2) * 0.16 }, CHILLA), (b) =>
            ecos(b, o, -0.05, u, 50, LUZ, 4, 0.55),
          ),
        )
        .concat(d(entre(CHILLA, QUIETO, 0.6))),
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map((p, i) =>
        con(
          p,
          (b) =>
            i < 2 &&
            salta(b, [X0 - 2, suelo - 8], 0.3 + i * 0.3, TIERRA, { lejos: 14, alto: 12, n: 8 }),
        ),
      ),
      down: [
        d(DUELE),
        d(TUMBA),
        (() => {
          const b = caida(k, 1);
          polvo(b, X0, suelo, 0.35, 32, TIERRA, { n: 8, r: 3 });
          return b;
        })(),
        caida(k, 0.4),
        caida(k, 0),
      ],
    },
    { foot: X0, chest: 15, span: 18 },
  );
});
