/**
 * El Cultista del ojo (ruinas): una túnica que no toca el suelo, una máscara con un solo ojo entre dos
 * cuernos de hueso y unas mangas de las que asoman garras. Alza los brazos sobre un círculo de runas
 * (el aviso) y por delante sale un tentáculo que se desploma. Al morir la túnica se vacía.
 */
import type { PixelBuffer } from '../pixel';
import { arte, bulto, codo, girado, porColor, tramo, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, pliegues, posa, serpentina } from '../talla';
import { circulo, polvo, salta } from '../efectos';
import { aEscala, curva, ese, vuelta } from './comun';
import { garras } from './partes';

const W = 128;
const H = 74;
const K = 0.84;
const X0 = 42;
const suelo = H - 2;
const TELA = [
  ['#160e28', '#2c1c4c', '#4a3078', '#704ca8', '#a07cd4', '#d8c0f4'],
  ['#240a10', '#4c121a', '#801e28', '#b43838', '#e06c54', '#ffb490'],
  ['#0c1c1a', '#18383a', '#285c5c', '#40888a', '#74b8b0', '#c0ecdc'],
] as const;
const RUNA = [
  ['#5c1c90', '#b050f0', '#ecb0ff', '#ffffff'],
  ['#9c2408', '#f07018', '#ffc850', '#fffbd0'],
  ['#146c50', '#30c890', '#a8ffcc', '#ffffff'],
] as const;
const CARNE = [
  ['#1c0c28', '#3c1a4c', '#682c78', '#9c4ca4', '#d484cc', '#ffc8ec'],
  ['#200c0c', '#481818', '#7c2c28', '#b04c3c', '#e08864', '#ffd0a4'],
  ['#0c1c20', '#183c40', '#28686c', '#48988c', '#8cc8a8', '#dcf8d0'],
] as const;
const C = {
  hueso: ['#4c4038', '#8d7c66', '#c6b694', '#ece3c6', '#ffffff'],
  una: ['#1a1620', '#4a4450', '#948c90', '#e4dcd0'],
  oro: ['#5c3c10', '#a87424', '#e4b44c', '#fff0a8'],
} as const;

interface Pose {
  t: number;
  dx: number;
  alto: number;
  torso: number;
  cab: readonly [number, number, number];
  mc: Pt;
  ml: Pt;
  ojo: number;
  brilla: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  alto: 1.2,
  torso: 0.05,
  cab: [0, 0, 0],
  mc: [9, 8],
  ml: [12, 6],
  ojo: 1,
  brilla: 0,
};

/** La máscara: un óvalo de hueso con el ojo en medio, y los cuernos en media luna. */
function mascara(
  s: Talla,
  gh: (x: number, y: number) => Pt,
  k: number,
  ojo: number,
  brilla: number,
): void {
  for (const [d, l] of [
    [1, -0.1],
    [-1, 0.06],
  ] as const)
    s.trazo(
      curva(gh(d * 3, -6.4), gh(d * 11, -7.4), gh(d * 8.6, -15.6), 9),
      (u) => 4.4 * (1 - u) ** 0.7 + 0.8,
      C.hueso,
      { luz: l },
    );
  s.masa([bulto(...gh(1.6, 0.4), 5, 6.8), bulto(...gh(1.8, 5), 3.2, 3.6)], C.hueso, { luz: 0.04 });
  const R = ojo > 0.5 ? 1 : 0.34;
  s.masa([bulto(...gh(2.2, -0.4), 3.8, 3 * R + 0.3)], ['#0c060c', '#1c1018'], { sombra: 0 });
  if (ojo > 0.5) {
    s.masa([bulto(...gh(2.4, -0.4), 2.6, 2.1)], RUNA[k]!, { luz: 0.1 + brilla * 0.4, sombra: 0 });
    s.punto(...gh(2.8, -1), '#0c060c').punto(...gh(2.8, 0), '#0c060c');
  }
  // Las marcas de la máscara.
  for (const x of [0.5, 3.5])
    s.trazo([gh(x, 4), gh(x + 0.1, 6.4)], [1, 0.9], [RUNA[k]![0]], { sombra: 0 });
  s.trazo([gh(2, -6.4), gh(2.2, -4)], [1.1, 1], [RUNA[k]![1]], { sombra: 0 });
}

function bicho(p: Pose, k: number): Talla {
  const s = new Talla(W, H, K);
  const r = TELA[k]!;
  const X = X0 + p.dx;
  const P: Pt = [X, suelo - 18 - p.alto];
  const g = girado(P, p.torso);
  const v = Math.sin(p.t);

  const brazo = (h: Pt, q: Pt, luz: number) => {
    const z: Pt = [h[0] + q[0], h[1] + q[1]];
    const c = codo(h, z, 7.4, 7.4, 1);
    const a = Math.atan2(z[1] - c[1], z[0] - c[0]);
    garras(s, [z[0] - Math.cos(a) * 1, z[1] - Math.sin(a) * 1], a, 8, C.una, {
      n: 3,
      abre: 0.46,
      g: 2.4,
      luz: luz + 0.14,
      gancho: 0.5,
    });
    // La manga: ancha y colgante.
    const n: Pt = [-Math.sin(a), Math.cos(a)];
    const baja = (x: number): Pt => [z[0] + n[0] * x, z[1] + n[1] * x + Math.abs(x) * 0.5];
    s.masa([...tramo(h, c, 4, 3.8)], r, { luz, une: junta(h, 5) });
    s.tela(
      [
        [c[0] - n[0] * 3.4, c[1] - n[1] * 3.4],
        baja(-3.6),
        baja(5.4),
        [c[0] + n[0] * 5 - 1, c[1] + n[1] * 5 + 5],
      ],
      r,
      (x, y) => 0.62 - ((y - c[1]) * 0.03 + (x - c[0]) * 0.006),
      { luz, une: junta(c, 4) },
    );
    s.trazo([baja(-3.6), baja(5.4)], [2, 2], C.oro, { luz, sombra: 0.5 });
  };

  brazo(g(4, -15), p.ml, -0.16);
  // La túnica, que acaba en jirones y flota.
  s.huso(g(0.6, -17), [X - 1 - v * 0.6, suelo - 2 - p.alto], (q) => 6.4 + 7.4 * q ** 1.2, r, {
    dibujo: pliegues(5, 0.17, p.t * 0.3),
    fin: (u) => 0.9 + 0.09 * Math.sin(u * 8 + 0.6 + v * 0.6) + 0.06 * Math.sin(u * 19 + p.t),
  });
  // La estola con sus runas.
  const e0 = g(3.4, -16);
  s.tela(
    [
      e0,
      g(7, -14),
      [X + 8 - v * 0.5, suelo - 10 - p.alto],
      [X + 6 - v * 0.5, suelo - 7 - p.alto],
      [X + 3.4 - v * 0.5, suelo - 10 - p.alto],
    ],
    C.oro,
    (x) => 0.66 - (x - X) * 0.02,
    { luz: -0.06 },
  );
  for (const y of [-11, -6, -1])
    s.trazo([g(4.4, y), g(6.4, y + 1.6), g(4.6, y + 2.8)], [1.1, 1], [r[0]], { sombra: 0 });
  s.trazo([g(-7, -5), g(8.4, -4)], [2.2, 2.2], C.oro, { luz: -0.04, sombra: 0.6 });

  // La capucha, la máscara y los cuernos.
  const a = p.cab[2] + p.torso * 0.5;
  const gh = girado(g(2.4 + p.cab[0], -23 + p.cab[1]), a);
  s.masa(
    [bulto(...gh(-1.4, -0.6), 8.2, 8.6), bulto(...gh(-3, 5), 7.4, 5), bulto(...gh(-6, -3), 4.4, 4)],
    r,
    { une: junta(g(0, -14), 7) },
  );
  s.masa([bulto(...gh(1.4, 1), 6.4, 7.6)], ['#08050c', '#120c18', '#1c1422'], { sombra: 0.5 });
  mascara(s, gh, k, p.ojo, p.brilla);
  s.trazo(curva(gh(-5, 7), gh(-7.4, -9), gh(3, -8.6), 8), [3, 2.2], r, { luz: 0.14, sombra: 0.8 });
  brazo(g(-3, -14.6), p.mc, 0.05);
  return s;
}

/** El tentáculo que sale del suelo en `x`: `u`, cuánto asoma; `cae`, cuánto se ha desplomado (0–1). */
function tentaculo(b: PixelBuffer, x: number, u: number, cae: number, k: number, t: number): void {
  const s = new Talla(W, H, K);
  const r = CARNE[k]!;
  const n = 46 * u;
  const o: Pt = [x, suelo + 4];
  const eje = ese(
    o,
    [x - 9 + cae * 4, suelo - n * 0.5],
    [x - 6 + cae * 18, suelo - n * (1.06 - cae * 0.1)],
    [x + 10 + cae * 24, suelo - n * (0.86 - cae * 0.84) - 2 + Math.sin(t) * 1],
    24,
  );
  s.masa(
    serpentina(eje, (v) => 6.6 * (1 - v) ** 0.72 * Math.min(1, 0.4 + u) + 1),
    r,
    {
      tex: (X, Y) => (Math.sin(X * 0.5 + Y * 0.9) > 0.86 ? 0.12 : 0),
    },
  );
  // Las ventosas, por dentro.
  for (let i = 3; i < 21; i += 2) {
    const [p, q] = [eje[i]!, eje[i + 1]!];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const g = 6.6 * (1 - i / 24) ** 0.72 * 0.55;
    const c: Pt = [p[0] - ((q[1] - p[1]) / d) * g, p[1] + ((q[0] - p[0]) / d) * g];
    s.masa([bulto(c[0], c[1], 1.5 + g * 0.18, 1.4 + g * 0.18)], r, { luz: 0.3, sombra: 0.5 });
  }
  b.blit(s.borra((_, y) => y >= suelo + 1).revela(), 0, 0);
}

function vacia(k: number, u: number): PixelBuffer {
  const s = new Talla(W, H, K);
  const r = TELA[k]!;
  const y = suelo;
  const X = X0;
  const alto = 13 - u * 7;
  s.masa(
    [
      bulto(X, y - alto * 0.3, 15 + u * 3, alto),
      bulto(X - 11, y - 2, 9, 4),
      bulto(X + 11, y - 2, 9, 3.6),
    ],
    r,
    { tex: (x, yy) => Math.sin(x * 0.7 + yy * 0.3) * 0.14 },
  );
  s.trazo(curva([X + 2, y - alto], [X + 9, y - alto * 0.6], [X + 12, y - 1], 6), [4, 3.4], C.oro, {
    luz: -0.06,
  });
  mascara(s, girado([X + 1, y - alto - 2 + u * 2], -0.3 - u * 0.5), k, 0, 0);
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

export const cultistaArt = porColor(3, (k) => {
  const c = RUNA[k]!;
  const { m, d, con } = posa<Pose>((p) => bicho(p, k), QUIETO);
  const ALZA = m({
    dx: -4,
    alto: 6,
    torso: -0.1,
    cab: [-1, 0, -0.14],
    mc: [-8, -10],
    ml: [11, -11],
    brilla: 1,
  });
  const BAJA = m({
    dx: -1,
    alto: 3,
    torso: 0.2,
    cab: [1, 1, 0.1],
    mc: [13, 4],
    ml: [14, 1],
    brilla: 1,
  });
  const DUELE = m({ dx: -6, torso: -0.3, cab: [-2, 1, -0.34], mc: [8, 2], ml: [11, -3], ojo: 0 });
  const sitio = X0 + 42;
  return arte(
    'muerto',
    `cultista${k}`,
    {
      idle: vuelta(10, (t) =>
        d(
          m({
            t,
            alto: 1.4 + Math.sin(t) * 1,
            cab: [0, Math.sin(t - 0.6) * 0.4, Math.sin(t) * 0.05],
            mc: [9, 8 + Math.sin(t - 0.4) * 0.7],
          }),
        ),
      ),
      windup: hacia(QUIETO, ALZA, 4).map((p, i) =>
        con({ ...p, t: i }, (b) => {
          circulo(b, X0 - 2, suelo - 1, 10 + i * 4, i * 0.6, c);
          if (i > 1) circulo(b, sitio, suelo - 1, 4 + i * 3, i * 0.9, c);
        }),
      ),
      strike: [
        con(BAJA, (b) => {
          circulo(b, sitio, suelo - 1, 15, 3, c);
          tentaculo(b, sitio, 0.62, 0, k, 0);
          salta(b, [sitio, suelo - 4], 0.25, CARNE[k]!, { lejos: 16, alto: 16, n: 10 });
        }),
        con(m({ t: 1 }, BAJA), (b) => {
          circulo(b, sitio, suelo - 1, 15, 3.6, c);
          tentaculo(b, sitio, 1, 0.1, k, 1);
        }),
        con(m({ t: 2 }, BAJA), (b) => {
          tentaculo(b, sitio, 1, 1, k, 2);
          polvo(b, sitio + 26, suelo, 0.3, 20, CARNE[k]!, { n: 7, r: 4 });
          salta(b, [sitio + 26, suelo - 3], 0.3, c, { lejos: 16, alto: 16, n: 12, tam: 2 });
        }),
        con(entre(BAJA, QUIETO, 0.5), (b) => tentaculo(b, sitio, 0.5, 0.5, k, 3)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(
          m({ dx: -3, alto: -4, torso: -0.2, cab: [0, 2, 0.1], mc: [-7, -8], ml: [8, -12] }, DUELE),
        ),
        ...[0, 0.55].map((u) => {
          const b = vacia(k, u);
          polvo(b, X0, suelo - 4, 0.3 + u * 0.7, 34, TELA[k]!, { n: 9, r: 5 });
          for (let i = 0; i < 6; i++)
            b.set(X0 - 10 + i * 4, suelo - 18 - u * 16 - ((i * 7) % 9), c[i % 2 ? 2 : 1]!);
          return b;
        }),
        vacia(k, 1),
      ],
    },
    aEscala(K, { foot: X0, chest: 30, span: 26, vuela: 8 }),
  );
});
