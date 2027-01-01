/** Lo que se repite en varios enemigos hechos con `Talla`: patas de bicho, alas, garras y calaveras. */
import { bulto, mezcla, tramo, type Pt, type Rampa } from '../pinceles';
import { junta, type Talla, type Trato } from '../talla';
import { curva } from './comun';

/** Una pata de bicho: del cuerpo (`a`) a la rodilla (`k`) y de ahí a la punta (`z`), de grueso `g`. */
export function pataBicho(
  s: Talla,
  a: Pt,
  k: Pt,
  z: Pt,
  g: number,
  r: Rampa,
  o: Trato = {},
  dobla = 4,
): void {
  const d = Math.sign(z[0] - k[0]) || 1;
  const t: Pt = [mezcla(k[0], z[0], 0.6) + d * dobla, mezcla(k[1], z[1], 0.45)];
  const m: Pt = [mezcla(a[0], k[0], 0.5), mezcla(a[1], k[1], 0.5) - dobla * 0.6];
  s.trazo(curva(k, t, z, 10), (u) => g * 0.8 * (1 - u) ** 0.6 + 0.9, r, o);
  s.trazo(curva(a, m, k, 6), [g * 1.15, g * 0.92], r, {
    ...o,
    une: [junta(a, g * 1.4), junta(k, g * 0.8)],
  });
}

/**
 * Un ala de piel: el brazo va del hombro `h` a la muñeca `m` por el codo `c`; de la muñeca salen los
 * dedos hasta `dedos`, y la membrana cuelga entre ellos hasta `raiz`, donde se pega al cuerpo.
 */
export function alaPiel(
  s: Talla,
  h: Pt,
  c: Pt,
  m: Pt,
  dedos: readonly Pt[],
  raiz: Pt,
  hueso: Rampa,
  piel: Rampa,
  luz = 0,
  g = 4,
): void {
  const puntas = [...dedos, raiz];
  const borde: Pt[] = [];
  puntas.forEach((p, i) => {
    borde.push(p);
    const n = puntas[i + 1];
    if (!n) return;
    const q: Pt = [mezcla((p[0] + n[0]) / 2, m[0], 0.34), mezcla((p[1] + n[1]) / 2, m[1], 0.34)];
    borde.push(...curva(p, q, n, 7).slice(1, -1));
  });
  const cruz = (p: Pt, x: number, y: number) =>
    (p[0] - m[0]) * (y - m[1]) - (p[1] - m[1]) * (x - m[0]);
  s.tela(
    [h, c, m, ...borde],
    piel,
    (x, y) => {
      // Cada paño, más claro junto a un dedo y más oscuro al llegar al siguiente.
      for (let i = 0; i + 1 < puntas.length; i++) {
        const [a, b] = [cruz(puntas[i]!, x, y), cruz(puntas[i + 1]!, x, y)];
        if (a * b <= 0) {
          const u = Math.abs(a) / (Math.abs(a) + Math.abs(b) || 1);
          return 0.68 - u * 0.4;
        }
      }
      return 0.4;
    },
    { luz },
  );
  for (const p of dedos)
    s.trazo(
      curva(m, [mezcla(m[0], p[0], 0.5), mezcla(m[1], p[1], 0.5) - 1.5], p, 6),
      [g * 0.6, 0.9],
      hueso,
      { luz, sombra: 0.6 },
    );
  s.trazo([h, c, m], [g * 1.15, g * 0.75], hueso, { luz: luz + 0.04, une: junta(h, g * 1.6) });
  const d = Math.sign(m[0] - c[0]) || 1;
  s.trazo([m, [m[0] + d * g * 0.3, m[1] - g * 1.1]], [g * 0.6, 0.7], hueso, { luz: luz + 0.16 });
}

/**
 * Un ala de plumas: el brazo del hombro `h` a la punta `m` por el codo `c`. Las remeras se abren del
 * ángulo `a0` (las de la punta) al `a1` (junto al cuerpo), de largo `l0` a `l1`; encima, las cobertoras.
 */
export function alaPluma(
  s: Talla,
  h: Pt,
  c: Pt,
  m: Pt,
  o: { n?: number; a0: number; a1: number; l0: number; l1: number; g?: number; luz?: number },
  plumas: Rampa,
  cobertoras: Rampa = plumas,
): void {
  const n = o.n ?? 9;
  const g = o.g ?? 5;
  const luz = o.luz ?? 0;
  const sitio = (u: number): Pt =>
    u < 0.5
      ? [mezcla(m[0], c[0], u * 2), mezcla(m[1], c[1], u * 2)]
      : [mezcla(c[0], h[0], u * 2 - 1), mezcla(c[1], h[1], u * 2 - 1)];
  const pluma = (u: number, l: number, ancho: number, r: Rampa, k: number) => {
    const a = mezcla(o.a0, o.a1, u);
    const q = sitio(u);
    const z: Pt = [q[0] + Math.cos(a) * l, q[1] + Math.sin(a) * l];
    const md: Pt = [q[0] + Math.cos(a - 0.1) * l * 0.5, q[1] + Math.sin(a - 0.1) * l * 0.5];
    s.trazo(
      curva(q, md, z, 6),
      (v) => ancho * (v > 0.82 ? 1 - (v - 0.82) * 4.2 : 0.8 + v * 0.25),
      r,
      {
        luz: luz + k,
        sombra: 0.8,
        trama: 0.15,
      },
    );
  };
  for (let i = n - 1; i >= 0; i--) {
    const u = i / (n - 1);
    pluma(u, mezcla(o.l0, o.l1, u ** 0.8), g, plumas, i % 2 ? -0.05 : 0.04);
  }
  for (let i = n - 2; i >= 0; i--) {
    const u = (i + 0.5) / (n - 1);
    pluma(u, mezcla(o.l0, o.l1, u ** 0.8) * 0.4, g * 0.85, cobertoras, i % 2 ? 0.02 : 0.1);
  }
  s.trazo([h, c, m], [g * 1.15, g * 0.6], cobertoras, { luz: luz + 0.1, une: junta(h, g * 1.5) });
}

/** Garras en abanico: `n` uñas de largo `l` que salen de `o` hacia `a` y se curvan hacia `gancho`. */
export function garras(
  s: Talla,
  o: Pt,
  a: number,
  l: number,
  r: Rampa,
  { n = 3, abre = 0.36, g = 2.6, luz = 0, gancho = 0.5 } = {},
): void {
  for (let i = 0; i < n; i++) {
    const q = a + (i - (n - 1) / 2) * abre;
    s.trazo(
      curva(
        o,
        [o[0] + Math.cos(q) * l * 0.62, o[1] + Math.sin(q) * l * 0.62],
        [o[0] + Math.cos(q + gancho) * l, o[1] + Math.sin(q + gancho) * l],
        5,
      ),
      (u) => g * (1 - u) ** 0.7 + 0.6,
      r,
      { luz: luz - (i % 2) * 0.06, sombra: 0.6 },
    );
  }
}

/**
 * Una zarpa: la pata en `o`, hacia `a`, de radio `g`, con tres nudillos, y de cada uno una uña suelta de
 * `l` px, en hoz. Así no parece una mano.
 */
export function zarpa(
  s: Talla,
  o: Pt,
  a: number,
  g: number,
  l: number,
  pelo: Rampa,
  una: Rampa,
  { luz = 0, gancho = 0.7 } = {},
): void {
  const q = (x: number, y: number): Pt => [
    o[0] + Math.cos(a) * x - Math.sin(a) * y,
    o[1] + Math.sin(a) * x + Math.cos(a) * y,
  ];
  for (const [x, y] of [
    [0.7, -0.86],
    [1.02, 0.02],
    [0.66, 0.9],
  ] as const) {
    const z = q(x * g, y * g);
    const b = a + y * 0.3;
    s.trazo(
      curva(
        z,
        [z[0] + Math.cos(b) * l * 0.64, z[1] + Math.sin(b) * l * 0.64],
        [z[0] + Math.cos(b + gancho) * l, z[1] + Math.sin(b + gancho) * l],
        6,
      ),
      (u) => g * 0.56 * (1 - u) ** 0.66 + 0.6,
      una,
      { luz: luz + 0.1, sombra: 0.6 },
    );
  }
  s.masa(
    [
      bulto(...o, g, g * 0.92, a),
      bulto(...q(g * 0.7, -g * 0.8), g * 0.46, g * 0.42, a),
      bulto(...q(g * 1.02, 0.02 * g), g * 0.5, g * 0.44, a),
      bulto(...q(g * 0.66, g * 0.86), g * 0.46, g * 0.42, a),
    ],
    pelo,
    { luz, sombra: 0.6 },
  );
}

const HUECO: Rampa = ['#07050b', '#0d0913', '#17101c', '#221826'];

/**
 * Una calavera de medio lado, mirando a la derecha: `g` lleva cada punto a su sitio y `n` es su
 * radio. `boca`, cuánto se le abre la quijada.
 */
export function calavera(
  s: Talla,
  g: (x: number, y: number) => Pt,
  n: number,
  r: Rampa,
  { boca = 0, luz = 0, hueco = HUECO }: { boca?: number; luz?: number; hueco?: Rampa } = {},
): void {
  const q = n * 0.22 * boca;
  s.masa(
    [
      ...tramo(g(-n * 0.12, n * 0.72 + q * 0.4), g(n * 0.3, n * 1.22 + q * 2), n * 0.3, n * 0.3),
      ...tramo(g(n * 0.3, n * 1.22 + q * 2), g(n * 0.84, n * 1.16 + q * 2.6), n * 0.28, n * 0.24),
    ],
    r,
    { luz: luz - 0.06 },
  );
  s.masa(
    [
      bulto(...g(-n * 0.08, -n * 0.05), n, n * 0.93),
      bulto(...g(n * 0.46, n * 0.34), n * 0.66, n * 0.62),
      bulto(...g(n * 0.66, n * 0.68), n * 0.42, n * 0.34),
    ],
    r,
    { luz, tex: (x) => Math.max(0, Math.min(0.2, ((x - g(0, 0)[0]) / n) * 0.22)) },
  );
  s.masa([bulto(...g(n * 0.4, n * 0.2), n * 0.28, n * 0.3)], hueco, { luz: -0.2, sombra: 0.4 });
  s.masa([bulto(...g(n * 0.96, n * 0.2), n * 0.16, n * 0.26)], hueco, { luz: -0.2, sombra: 0 });
  s.masa([bulto(...g(n * 0.84, n * 0.56), n * 0.11, n * 0.15)], hueco, { luz: -0.2, sombra: 0 });
  for (let i = 0; i < 4; i++) s.punto(...g(n * (0.42 + i * 0.17), n * 0.96), hueco[i % 2]!);
}
