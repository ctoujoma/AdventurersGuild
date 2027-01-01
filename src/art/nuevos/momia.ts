/**
 * La Momia (ruinas): un faraón menor con media máscara de oro. Las vendas se le mueven solas: echa el
 * brazo atrás mientras se le desenrollan (el aviso) y las lanza como un látigo. Al morir se deshace en
 * un montón de tela, y la máscara cae encima.
 */
import type { PixelBuffer } from '../pixel';
import { arte, azar, bulto, codo, girado, porColor, tramo, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, posa, type Tex } from '../talla';
import { polvo, salta, tajo } from '../efectos';
import { PI, curva, ese, vuelta } from './comun';

const W = 116;
const H = 64;
const X0 = 38;
const suelo = H - 2;
const VENDA = [
  ['#3a2c26', '#6a5440', '#9c8462', '#c8b288', '#eadbb2', '#fff8de'],
  ['#26302c', '#465a4a', '#6c866a', '#98ae88', '#c6d4ac', '#eef4d4'],
] as const;
const C = {
  hueco: ['#0c080c', '#1a1216', '#2c2022', '#42322e'],
  oro: ['#2a180e', '#744a1a', '#b9852c', '#e8be50', '#fbe894', '#fffbd8'],
  azul: ['#0e1838', '#1e3a72', '#3668ac', '#74a8d8'],
} as const;
const OJO = [
  ['#ffe08a', '#ff8a2a'],
  ['#e8ffb0', '#5ad84a'],
] as const;
const POLVO = ['#5a4c3a', '#8a775a', '#b9a57e', '#dccba4'];
const LUZ = ['#9c8462', '#d8c8a0', '#fff8e0', '#ffffff'];

interface Pose {
  t: number;
  dx: number;
  baja: number;
  torso: number;
  cab: readonly [number, number, number];
  mc: Pt;
  ml: Pt;
  pc: number;
  pl: number;
  ojo: number;
  /** Lo que se le sueltan las vendas del brazo (0–1). */
  suelta: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  baja: 0,
  torso: 0.1,
  cab: [0, 0, 0.06],
  mc: [14, -2],
  ml: [17, -6],
  pc: -7,
  pl: 7,
  ojo: 1,
  suelta: 0.2,
};

/** Las vueltas de la venda a lo largo de un eje (`a`, su dirección): líneas oscuras y alguna suelta. */
const vueltas =
  (o: Pt, a: number, n = 3.7): Tex =>
  (x, y) => {
    const [dx, dy] = [x - o[0], y - o[1]];
    const u = dx * Math.cos(a) + dy * Math.sin(a);
    const v = -dx * Math.sin(a) + dy * Math.cos(a);
    const q = (u + v * 0.32 + 300) / n;
    const f = q - Math.floor(q);
    return f < 0.3 ? -0.36 - azar(Math.floor(q)) * 0.12 : f > 0.7 ? 0.1 : 0.02;
  };

/** Una tira de venda al aire, de `a` hacia `q`, que ondula. */
function tira(
  s: Talla,
  r: readonly string[],
  a: Pt,
  q: number,
  l: number,
  t: number,
  luz = 0,
  w = 2.6,
): void {
  const n = 9;
  const pts = Array.from({ length: n + 1 }, (_, i): Pt => {
    const u = i / n;
    const o = Math.sin(t + u * 5) * 2.4 * u;
    return [
      a[0] + Math.cos(q) * l * u - Math.sin(q) * o,
      Math.min(suelo - 0.6, a[1] + Math.sin(q) * l * u + Math.cos(q) * o),
    ];
  });
  s.trazo(pts, (u) => w * (0.8 + 0.3 * Math.sin(u * 7 + t)), r, { luz, sombra: 0.6 });
}

/** El tocado del faraón: la tela a rayas de azul y oro, ceñida a la frente y abierta hacia abajo. */
function nemes(s: Talla, g: (x: number, y: number) => Pt, a: number): void {
  const o = g(0, 0);
  const [ca, sa] = [Math.cos(a), Math.sin(a)];
  for (const [r, par] of [
    [C.azul, 0],
    [C.oro, 1],
  ] as const)
    s.forma(
      [o[0] - 15, o[1] - 12, o[0] + 12, o[1] + 16],
      r,
      (x, y) => {
        const [dx, dy] = [x - o[0], y - o[1]];
        const [u, v] = [dx * ca + dy * sa, -dx * sa + dy * ca];
        const ancho =
          v < -2 ? Math.sqrt(Math.max(0, 1 - ((v + 2) / 7.4) ** 2)) * 7.6 : 7.6 + (v + 2) * 0.46;
        if (v < -9.4 || v > 11 || u < -ancho - 1 || u > ancho - 0.6) return undefined;
        // Las rayas salen de la frente hacia los lados.
        const q = Math.floor((Math.hypot(u * 0.5 - 1, v + 6) + 40) / 2.3);
        if (q % 2 !== par) return undefined;
        return 0.66 - u * 0.03 - Math.max(0, v) * 0.012 + (par ? 0.06 : 0.02);
      },
      { sombra: par ? 0 : 1 },
    );
  s.trazo(curva(g(-6.6, -4), g(1, -5.6), g(7, -3.4), 7), [2.6, 2.4], C.oro, {
    luz: 0.1,
    sombra: 0.6,
  });
}

/** La cara de oro: las cejas y los ojos pintados, la perilla y una raja por la que asoma la luz. */
function mascara(
  s: Talla,
  g: (x: number, y: number) => Pt,
  a: number,
  ojo: readonly [string, string] | null,
): void {
  const o = g(0, 0);
  const [ca, sa] = [Math.cos(a), Math.sin(a)];
  s.trazo([g(4.4, 7), g(4.8, 12)], [2.6, 2], C.azul, { luz: 0.1 });
  s.forma(
    [o[0] - 8, o[1] - 8, o[0] + 10, o[1] + 11],
    C.oro,
    (x, y) => {
      const [dx, dy] = [x - o[0], y - o[1]];
      const [u, v] = [dx * ca + dy * sa, -dx * sa + dy * ca];
      const ancho = v < 2 ? 5.4 : 5.4 * Math.sqrt(Math.max(0, 1 - ((v - 2) / 7) ** 2));
      if (v < -3.4 || Math.abs(u - 2) > ancho) return undefined;
      const nariz = u > 4 && u < 5.4 && v > 0 && v < 3.6 ? 0.2 : 0;
      const boca = Math.abs(v - 5.4) < 0.6 && u > 1.6 && u < 6 ? -0.34 : 0;
      return 0.74 - (u - 1) * 0.03 - Math.max(0, v) * 0.03 + nariz + boca;
    },
    { sombra: 0.7 },
  );
  for (const [x, w] of [
    [0.8, 3.4],
    [5.6, 2.4],
  ] as const) {
    s.trazo([g(x - w / 2, 0.4), g(x + w / 2, 0.2)], [2.6, 2.2], C.azul, { luz: -0.3, sombra: 0 });
    if (ojo) s.punto(...g(x, 0), ojo[0]).punto(...g(x + 0.8, 0), ojo[1]);
  }
  for (const [x, y] of [
    [-2, 2.4],
    [-1.4, 3.4],
    [-1.8, 4.4],
    [-0.8, 5.4],
  ] as const)
    s.punto(...g(x, y), C.hueco[1]);
  // La cobra de la frente.
  s.trazo(curva(g(3.4, -4), g(5.6, -6.6), g(5, -9), 4), [2, 1.4], C.oro, { luz: 0.14 });
  s.punto(...g(5.6, -9.4), C.azul[2]);
}

function bicho(p: Pose, k: number): Talla {
  const s = new Talla(W, H);
  const r = VENDA[k]!;
  const X = X0 + p.dx;
  const P: Pt = [X, suelo - 17 + p.baja];
  const g = girado(P, p.torso);

  const pierna = (a: Pt, x: number, luz: number) => {
    const z: Pt = [X + x, suelo - 2];
    const c = codo(a, z, 9, 8.4, -1);
    const q = Math.atan2(z[1] - a[1], z[0] - a[0]);
    s.masa(
      [...tramo(a, c, 4.4, 3.3), ...tramo(c, z, 3.3, 2.5), bulto(z[0] + 2, z[1] + 0.2, 4, 2.1)],
      r,
      {
        luz,
        tex: vueltas(a, q),
        une: junta(a, 3.4),
      },
    );
  };
  const brazo = (h: Pt, q: Pt, luz: number, lado: number) => {
    const z: Pt = [h[0] + q[0], h[1] + q[1]];
    const c = codo(h, z, 8.4, 8.4, lado);
    const a = Math.atan2(z[1] - c[1], z[0] - c[0]);
    s.masa([...tramo(h, c, 4, 3.3), ...tramo(c, z, 3.3, 2.8)], r, {
      luz,
      tex: vueltas(h, a),
      une: junta(h, 3.4),
    });
    // Sin dedos: la venda acaba en tres puntas.
    for (const o of [-0.5, 0, 0.5])
      s.trazo(
        [z, [z[0] + Math.cos(a + o) * 5.6, z[1] + Math.sin(a + o) * 5.6 + 0.6]],
        [2.6, 0.7],
        r,
        { luz: luz + 0.04, sombra: 0.5 },
      );
    return { z, a };
  };

  // Lo de lejos.
  tira(s, r, g(-4, -14), 2.6, 15, p.t, -0.12);
  const l = brazo(g(4, -15), p.ml, -0.18, 1);
  tira(s, r, [l.z[0] - 3, l.z[1] + 1], PI / 2 + 0.2, 9, p.t + 1, -0.14, 2);
  pierna(g(2, 0), p.pl, -0.18);

  // El cuerpo, flaco, con un hueco entre las costillas.
  s.masa(
    [
      bulto(...g(0, 0), 5.8, 4.6),
      bulto(...g(0, -6), 5, 5.6),
      bulto(...g(0.4, -12), 7.4, 6),
      bulto(...g(0, -15), 8.4, 4.4),
    ],
    r,
    {
      tex: vueltas(P, p.torso + PI / 2, 3.9),
    },
  );
  s.masa([bulto(...g(3, -7), 1.9, 2.4)], C.hueco, { luz: -0.1, sombra: 0.5 });
  s.trazo([g(1.6, -7.6), g(4.6, -6.8)], [1, 1], r, { luz: 0.1, sombra: 0 });
  // El collar y el escarabajo.
  s.trazo(curva(g(-5, -17.4), g(2, -11.6), g(7, -17), 8), [3, 3], C.oro, {
    tex: (x) => (Math.floor(x) % 2 ? -0.16 : 0.06),
  });
  s.masa([bulto(...g(2.4, -12.4), 2.2, 1.8)], C.azul, { luz: 0.2 });
  pierna(g(-2, 0), p.pc, 0);

  // La cabeza: el nemes a rayas, que le cae por los hombros, y la cara de oro, rajada.
  const gh = girado(g(2.6 + p.cab[0], -23 + p.cab[1]), p.cab[2]);
  s.masa(tramo(g(0.6, -17), gh(-0.6, 4), 3, 3), r, { luz: -0.16, tex: vueltas(P, PI / 2) });
  nemes(s, gh, p.cab[2]);
  mascara(s, gh, p.cab[2], p.ojo > 0.5 ? OJO[k]! : null);

  const c = brazo(g(-4, -15), p.mc, 0.04, p.mc[0] < 0 ? -1 : 1);
  if (p.suelta < 0.9)
    tira(
      s,
      r,
      [c.z[0] - 4, c.z[1] + 1.4],
      PI / 2 + 0.3 - p.suelta * 0.8,
      9 + p.suelta * 15,
      p.t,
      0,
      2.4,
    );
  return s;
}

/** El látigo de vendas: de la punta del brazo `a` a `z`. */
function latigo(b: PixelBuffer, k: number, a: Pt, z: Pt, comba: number): void {
  const s = new Talla(W, H);
  const r = VENDA[k]!;
  for (const [o, w] of [
    [5, 2.2],
    [-4, 2.4],
    [0, 3.2],
  ] as const) {
    const pts = ese(
      a,
      [a[0] + (z[0] - a[0]) * 0.35, a[1] - comba + o],
      [a[0] + (z[0] - a[0]) * 0.7, z[1] + comba * 0.8 + o],
      [z[0] - Math.abs(o), z[1] + o],
      22,
    );
    s.trazo(pts, (u) => w * (1 - u * 0.35) + 0.4, r, {
      luz: o ? -0.1 : 0.06,
      tex: (x) => (Math.floor(x) % 4 === 0 ? -0.2 : 0),
    });
  }
  b.blit(s.revela(), 0, 0);
}

/** Lo que queda: un montón de vendas, y la máscara encima. `u`: lo que le falta por caer. */
function monton(k: number, u: number): PixelBuffer {
  const s = new Talla(W, H);
  const r = VENDA[k]!;
  const y = suelo;
  const X = X0 + 2;
  const h = 9 + u * 17;
  s.masa(
    [
      bulto(X - 9, y - h * 0.28, 10, h * 0.34),
      bulto(X + 1, y - h * 0.46, 11, h * 0.5),
      bulto(X + 11, y - h * 0.24, 9, h * 0.28),
    ],
    r,
    {
      tex: vueltas([X, y], 1.2 + Math.sin(u) * 0.4, 3.2),
    },
  );
  for (const [x, a, l] of [
    [-14, 2.9, 11],
    [14, 0.1, 13],
    [4, -0.5, 9],
    [-6, 2.5, 8],
  ] as const)
    tira(s, r, [X + x, y - 2 - (Math.abs(x) < 9 ? h * 0.5 : 0)], a, l, a * 3 + u * 3, 0.02, 2.4);
  const a = 0.5 - u;
  const g = girado([X + 1 - u * 2, y - h * 0.8 - 4 - u * 8], a);
  nemes(s, g, a);
  mascara(s, g, a, null);
  return s.revela();
}

export const momiaArt = porColor(2, (k) => {
  const { m, d, con } = posa<Pose>((p) => bicho(p, k), QUIETO);
  const ECHA = m({
    dx: -4,
    baja: 1,
    torso: -0.22,
    cab: [-1, 0, -0.1],
    mc: [-15, -7],
    ml: [14, -10],
    pc: -8,
    pl: 6,
    suelta: 0.85,
  });
  const LANZA = m({
    dx: 6,
    baja: 2,
    torso: 0.34,
    cab: [1, 0, 0],
    mc: [16, -3],
    ml: [-3, 14],
    pc: -9,
    pl: 9,
    suelta: 1,
  });
  const DUELE = m({
    dx: -5,
    baja: 1,
    torso: -0.3,
    cab: [-2, 0, -0.3],
    mc: [10, 9],
    ml: [13, 2],
    ojo: 1,
    suelta: 0.5,
  });
  const CEDE = m({
    dx: -2,
    baja: 7,
    torso: 0.3,
    cab: [1, 3, 0.5],
    mc: [5, 13],
    ml: [8, 12],
    pc: -7,
    pl: 7,
    ojo: 0,
    suelta: 0.5,
  });
  return arte(
    'muerto',
    `momia${k}`,
    {
      idle: vuelta(10, (t) =>
        d(
          m({
            t,
            baja: 0.4 + Math.sin(t) * 0.5,
            mc: [14, -2 + Math.sin(t - 0.5) * 1.2],
            ml: [17, -6 + Math.sin(t) * 1.2],
            cab: [0, 0, 0.06 + Math.sin(t) * 0.04],
          }),
        ),
      ),
      windup: hacia(QUIETO, ECHA, 4).map((p, i) => d({ ...p, t: i * 0.9 })),
      strike: [
        con(entre(ECHA, LANZA, 0.55), (b) => tajo(b, [X0 + 2, suelo - 24], 24, 6, -2.2, -0.5, LUZ)),
        con(LANZA, (b) => {
          latigo(b, k, [X0 + 20, suelo - 27], [X0 + 69, suelo - 20], 7);
          salta(b, [X0 + 69, suelo - 20], 0.4, [VENDA[k]![4]!, '#ffffff'], {
            lejos: 7,
            alto: 8,
            n: 8,
          });
        }),
        con(m({ t: 1 }, LANZA), (b) =>
          latigo(b, k, [X0 + 20, suelo - 27], [X0 + 60, suelo - 13], -9),
        ),
        d(entre(LANZA, QUIETO, 0.55)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(CEDE),
        monton(k, 1),
        (() => {
          const b = monton(k, 0.4);
          polvo(b, X0, suelo, 0.4, 36, POLVO, { n: 8 });
          return b;
        })(),
        monton(k, 0),
      ],
    },
    { foot: X0, chest: 24, span: 22 },
  );
});
