/**
 * La Tejedora, guardiana del bosque: una araña enorme con una calavera dibujada en el vientre, y un
 * aventurero envuelto en seda que le cuelga detrás (solo asoman las botas). Tres ataques: la lanzada
 * (se alza y clava las dos patas de delante), la red (echa el vientre por encima y la dispara) y la
 * prole (se sacude y salen las crías corriendo). Muere panza arriba, con las patas encogidas.
 */
import { PixelBuffer, bayer } from '../pixel';
import { arte, bulto, girado, mezcla, plantilla, porColor, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, pelo, posa } from '../talla';
import { onda, polvo, rayas, salta, tajo } from '../efectos';
import { PI, curva, vuelta } from './comun';
import { pataBicho } from './partes';

const W = 196;
const H = 110;
const X0 = 76;
const suelo = H - 2;
const C = {
  quitina: ['#120c18', '#231730', '#3a2850', '#583c70', '#7d5a94', '#a883b6', '#d4b8d6'],
  vientre: ['#150a1a', '#2c1232', '#4e1f4c', '#762f60', '#a14a72', '#ca7890'],
  hueso: ['#4a3a44', '#8a7674', '#c4b39c', '#ece0c0', '#fffae4'],
  colmillo: ['#2a0c10', '#7a1e1c', '#cf6a3a', '#f4d4a0', '#fff8e0'],
  brasa: ['#2c0d10', '#6c2415', '#ad4a1c', '#e2842c', '#ffc468'],
  seda: ['#55636e', '#8a9ba4', '#bccaca', '#e6efe8', '#ffffff'],
  bota: ['#1e120e', '#452a1a', '#70482a', '#986a40'],
} as const;
const BRASA = ['#5a1408', '#d04a10', '#ffa428', '#fff0a0'] as const;
const POLVO = ['#4c4438', '#7a6c54', '#a89878', '#d2c4a0'];
const LUZ = ['#6a5a80', '#b8a4cc', '#ece0f4', '#ffffff'];
const SEDA = ['#8a9ba4', '#bccaca', '#e6efe8', '#ffffff'];

interface Pose {
  t: number;
  dx: number;
  baja: number;
  /** Lo que se levanta de delante (radianes). */
  alza: number;
  /** El vientre: lo que se aparta de su sitio y lo que gira. */
  vi: readonly [number, number, number];
  /** Las dos patas de delante (0, en el suelo; 1, donde digan `pc` y `pl`, desde el cuerpo). */
  sube: number;
  pc: Pt;
  pl: Pt;
  abre: number;
  boca: number;
  ojo: number;
  hilo: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  baja: 0,
  alza: 0,
  vi: [0, 0, 0],
  sube: 0,
  pc: [40, -40],
  pl: [44, -34],
  abre: 1,
  boca: 0,
  ojo: 1,
  hilo: 1,
};

/** La calavera del vientre, en su sitio (`g`): cráneo, pómulos y dientes, con sus huecos. */
function marca(s: Talla, o: Pt, a: number): void {
  const [c, n] = [Math.cos(a), Math.sin(a)];
  s.forma(
    [o[0] - 15, o[1] - 16, o[0] + 15, o[1] + 16],
    C.hueso,
    (x, y) => {
      const [dx, dy] = [x - o[0], y - o[1]];
      const [u, v] = [dx * c + dy * n, -dx * n + dy * c];
      const en = (cx: number, cy: number, rx: number, ry: number) =>
        ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2 < 1;
      if (!en(0, -3, 11, 9) && !en(0, 5, 7.4, 7.4)) return undefined;
      if (en(-4.6, -1.4, 3.4, 4) || en(4.6, -1.4, 3.4, 4) || en(0, 4.6, 1.3, 2)) return undefined;
      if (v > 7.6 && Math.abs(((u + 40) % 3) - 1.5) < 0.6) return undefined;
      return 0.74 - (u + v) * 0.022 - (v > 7 ? 0.1 : 0);
    },
    { sombra: 0.3 },
  );
}

/** El aventurero envuelto en seda. */
function capullo(s: Talla, x: number, y: number, t: number): void {
  const g = girado([x, y], Math.sin(t) * 0.1);
  s.masa([bulto(...g(-1.8, 15), 2.4, 1.8), bulto(...g(2.4, 15.4), 2.4, 1.8)], C.bota);
  s.masa([bulto(...g(0, 2), 4, 4), bulto(...g(0, 7), 5.4, 6), bulto(...g(0.2, 11), 4, 4)], C.seda, {
    tex: (px, py) => (Math.floor(py - y + (px - x) * 0.5 + 60) % 3 === 0 ? -0.2 : 0),
  });
}

/** La rodilla, con un mechón encendido y púas hacia la punta. */
function rodilla(s: Talla, k: Pt, z: Pt, luz: number): void {
  const a = Math.atan2(z[1] - k[1], z[0] - k[0]);
  for (const o of [-0.9, 0.9])
    s.trazo(
      [k, [k[0] + Math.cos(a + o) * 5.5, k[1] + Math.sin(a + o) * 5.5]],
      [2.4, 0.6],
      C.brasa,
      { luz, sombra: 0.4 },
    );
  s.masa([bulto(k[0], k[1] - 0.4, 3.6, 3.4)], C.brasa, {
    luz: luz - 0.02,
    tex: pelo(a, 0.14, k, 3, 1.2),
  });
}

function bicho(p: Pose): Talla {
  const s = new Talla(W, H);
  const X = X0 + p.dx;
  const P: Pt = [X + 6, suelo - 30 + p.baja];
  const g = girado(P, -p.alza);
  const pica = pelo(1.2, 0.07, P, 4, 1.6);
  const anillas = (x: number, y: number) =>
    (Math.floor((y - P[1] + 400) / 5) % 3 === 0 ? 0.13 : -0.02) + pica(x, y) * 0.5;

  const pata = (i: number, cerca: boolean) => {
    const a = g([8, 2, -5, -11][i]! + (cerca ? 0 : 3), cerca ? 1 : -3);
    const paso = Math.max(0, Math.sin(p.t * 2 + i * 1.7 + (cerca ? 0 : 2.4))) * 1.4;
    const f: Pt = [
      X + 6 + (cerca ? [49, 7, -19, -45] : [60, 39, -7, -33])[i]! * p.abre,
      suelo - (cerca ? 0 : 3) - paso,
    ];
    const r = i === 0 ? g(...(cerca ? p.pc : p.pl)) : f;
    const z: Pt = [mezcla(f[0], r[0], i ? 0 : p.sube), mezcla(f[1], r[1], i ? 0 : p.sube)];
    const q = i === 0 ? p.sube : 0;
    const posada: Pt = [
      mezcla(a[0], z[0], 0.5) + (z[0] > a[0] ? 4 : -4),
      a[1] - (cerca ? [31, 27, 21, 13] : [35, 38, 33, 30])[i]!,
    ];
    // Alzada, la pata se estira: la rodilla queda a medio camino.
    const k: Pt = [
      mezcla(posada[0], mezcla(a[0], z[0], 0.45) + 4, q),
      mezcla(posada[1], mezcla(a[1], z[1], 0.45) - 9, q),
    ];
    const luz = cerca ? 0 : -0.2;
    pataBicho(s, a, k, z, cerca ? 5.8 : 4.8, C.quitina, { luz, tex: anillas }, 7);
    rodilla(s, k, z, luz);
  };

  for (const i of [3, 2, 1, 0]) pata(i, false);

  // El vientre, con pelusa, y la calavera encima.
  const V = g(-33 + p.vi[0], -23 + p.vi[1] + Math.sin(p.t) * 0.7);
  const a = -0.28 - p.alza + p.vi[2];
  const gv = girado(V, a);
  if (p.hilo) {
    const h = gv(-23, 2);
    const q: Pt = [h[0] - 3 + Math.sin(p.t) * 2, h[1] + 13];
    s.trazo([h, [h[0] - 1, h[1] + 7], q], [1.2, 1.2], C.seda, { luz: 0.1 });
    capullo(s, q[0], Math.min(q[1], suelo - 17), p.t);
  }
  s.masa(
    [bulto(...gv(0, 0), 23, 18.5, a), bulto(...gv(-11, 2), 15, 14, a), bulto(...gv(11, 3), 14, 13)],
    C.vientre,
    { tex: pelo(0.5 + a, 0.07, V, 5, 1.7) },
  );
  s.masa([bulto(...gv(-22, 2), 4, 3.4)], C.quitina, { luz: -0.05 });
  marca(s, gv(-4, -4), a * 0.5);

  // El cuerpo, con las patas de cerca saliendo de él.
  s.masa(
    [bulto(...g(-12, -2), 6, 5), bulto(...g(0, -2), 12.5, 10), bulto(...g(8, -2), 9.5, 8.6)],
    C.quitina,
    { tex: pica },
  );
  // La cabeza: los colmillos, los palpos y el racimo de ojos.
  const gh = girado(g(17, 1), -p.alza * 0.5);
  for (const [o, l] of [
    [3, -0.16],
    [0, 0],
  ] as const) {
    const b = p.boca * 4;
    s.trazo(
      curva(gh(5 + o, 5), gh(10 + o + b, 9 + b * 0.3), gh(6 + o + b * 1.4, 17 + b * 0.2), 8),
      (u) => 4.6 * (1 - u) ** 0.7 + 0.8,
      C.colmillo,
      { luz: l },
    );
  }
  s.masa([bulto(...gh(2, 0), 8.6, 8), bulto(...gh(6, 3), 5.6, 5)], C.quitina, {
    luz: 0.05,
    tex: pica,
    une: junta(gh(-4, 0), 5),
  });
  for (const [x, y, n] of [
    [6, -1, 2],
    [1, -2, 1.6],
    [9.4, -0.4, 1.2],
    [3.4, -5.4, 1],
    [-1, -5.6, 1],
    [7, -4.8, 1],
  ] as const) {
    const o = gh(x, y);
    if (p.ojo > 0.5) {
      s.masa([bulto(o[0], o[1], n + 0.5)], ['#1a0806', '#3a0c06'], { sombra: 0 });
      s.punto(o[0], o[1], BRASA[n > 1.5 ? 3 : 2]);
      if (n > 1.1) s.punto(o[0] + 1, o[1], BRASA[2]);
      if (n > 1.5) {
        s.punto(o[0], o[1] + 1, BRASA[1]);
        s.punto(o[0] + 1, o[1] + 1, BRASA[1]);
      }
    } else s.punto(o[0], o[1], '#0c0810');
  }
  for (const i of [3, 2, 1, 0]) pata(i, true);
  return s;
}

/** Panza arriba, con las patas encogidas. `u`, lo que le falta por encoger. */
function muerta(u = 0): PixelBuffer {
  const s = new Talla(W, H);
  const y = suelo;
  const X = X0 + 2;
  const anillas = (_: number, py: number) => (Math.floor((py + 400) / 5) % 3 === 0 ? 0.13 : 0);
  const pata = (i: number, cerca: boolean) => {
    const o = [15, 7, -2, -10][i]! + (cerca ? 0 : 3);
    const l = cerca ? 0 : -0.2;
    const sale = (o - 3) * (1.5 + u * 1.6);
    const k: Pt = [X + 4 + o + sale * 0.7, y - 31 - (cerca ? 0 : 2) + u * 9];
    const z: Pt = [X + 7 + o * 0.5 + sale * u, y - 38 + (i % 2) * 4 - u * 2];
    pataBicho(
      s,
      [X + 2 + o * 0.9, y - 15],
      k,
      z,
      cerca ? 5 : 4.4,
      C.quitina,
      { luz: l, tex: anillas },
      2,
    );
    rodilla(s, k, z, l);
  };
  for (const i of [3, 0, 1, 2]) pata(i, false);
  s.masa(
    [
      bulto(X - 27, y - 15, 22, 15.5),
      bulto(X - 38, y - 13, 13, 12.5),
      bulto(X - 15, y - 13, 12, 12),
    ],
    C.vientre,
    { tex: pelo(0.2, 0.07, [0, 0], 5, 1.7), luz: -0.03 },
  );
  // Por debajo, las marcas rojas del vientre.
  for (const [x, yy, n] of [
    [-30, -17, 4],
    [-23, -14, 3],
  ] as const)
    s.masa([bulto(X + x, y + yy, n, n * 0.8)], C.colmillo, { luz: -0.05, sombra: 0.3 });
  s.masa([bulto(X + 3, y - 10, 12, 9.4), bulto(X + 17, y - 8, 8.4, 7.6)], C.quitina, {
    tex: pelo(0, 0.07, [0, 0], 4, 1.6),
  });
  for (const o of [3, 0])
    s.trazo(
      curva([X + 21 + o, y - 11], [X + 27 + o, y - 15], [X + 25 + o, y - 22], 7),
      (v) => 4.2 * (1 - v) ** 0.7 + 0.8,
      C.colmillo,
      { luz: o ? -0.16 : 0 },
    );
  for (const [x, yy] of [
    [21, -5],
    [17, -4],
    [23, -8],
  ] as const)
    s.punto(X + x, y + yy, '#0c0810');
  for (const i of [3, 0, 1, 2]) pata(i, true);
  return s.revela();
}

/** Una red de araña en el aire: radios y tres vueltas. */
function red(b: PixelBuffer, o: Pt, r: number, giro: number, u = 0): void {
  const n = 9;
  const q = new PixelBuffer(b.w, b.h);
  const en = (i: number, k: number): Pt => {
    const a = giro + (i / n) * PI * 2;
    return [Math.round(o[0] + Math.cos(a) * r * 0.62 * k), Math.round(o[1] + Math.sin(a) * r * k)];
  };
  for (let i = 0; i < n; i++) {
    q.line(Math.round(o[0]), Math.round(o[1]), ...en(i, 1.08), SEDA[1]!);
    for (const k of [0.34, 0.68, 1]) q.line(...en(i, k), ...en(i + 1, k), SEDA[k > 0.9 ? 3 : 2]!);
  }
  q.map((c, x, y) => (c && bayer(x, y) >= u ? c : 0));
  b.blit(q, 0, 0);
}

const CRIA = [
  ['.a.aa..a.', 'a.abbba.a', '.abcbbba.', 'a.bbbbeb.', '.a.a.a.a.', 'a..a.a..a'],
  ['..a.a.a..', 'a.abbbaa.', '.abcbbb.a', 'a.bbbbeb.', 'a.a.a.a..', '.a.a...a.'],
];
const P_CRIA = { a: '#1c1226', b: '#5a3c70', c: '#a883b6', e: '#ffa428' };
/** Las crías, corriendo por el suelo: cada una a su paso. */
function prole(b: PixelBuffer, x: number, u: number, i0 = 0): void {
  for (let i = 0; i < 6; i++) {
    const d = u * (58 + ((i * 17) % 26)) - i * 5;
    if (d < 0) continue;
    const y = suelo - 5 - (i % 3 === 1 ? 2 : 0) - Math.round(Math.abs(Math.sin(d * 0.2 + i)) * 3);
    plantilla(b, CRIA[(i + i0) % 2]!, P_CRIA, Math.round(x + d), y);
  }
}

const { m, d, con } = posa(bicho, QUIETO);
const ALZA = m({
  dx: -7,
  baja: -9,
  alza: 0.5,
  sube: 1,
  pc: [34, -36],
  pl: [50, -22],
  boca: 1,
  vi: [3, 9, 0.2],
});
const CLAVA = m({
  dx: 13,
  baja: 5,
  alza: -0.12,
  sube: 0.9,
  pc: [54, 31],
  pl: [44, 29],
  boca: 0.6,
  vi: [-3, -5, 0],
});
const APUNTA = m({ dx: -4, baja: 6, alza: -0.34, vi: [17, -23, 1.05], boca: 0.3, hilo: 0 });
const DISPARA = m({ dx: 2, baja: 8, alza: -0.42, vi: [25, -25, 1.35], boca: 1, hilo: 0 });
const AGITA = m({ baja: 9, alza: 0.1, vi: [1, -7, -0.25], abre: 1.12, boca: 1 });
const SUELTA = m({ dx: 3, baja: 1, alza: 0.24, vi: [-1, 7, 0.3], abre: 1.05, boca: 1 });
const DUELE = m({
  dx: -7,
  baja: 4,
  alza: 0.28,
  sube: 0.7,
  pc: [25, -22],
  pl: [32, -16],
  boca: 1,
  vi: [1, 4, 0.1],
});
const CEDE = m({ dx: -3, baja: 17, alza: -0.1, abre: 1.22, boca: 0.6, vi: [0, 5, 0] });

export const tejedoraArt = porColor(1, () => {
  const golpe = X0 + 70;
  return arte(
    'grande',
    'tejedora',
    {
      idle: vuelta(12, (t) =>
        d(m({ t, baja: Math.sin(t) * 1.3, vi: [0, Math.sin(t - 0.8) * 1.2, 0] })),
      ),
      windup: hacia(QUIETO, ALZA, 4).map(d),
      strike: [
        con(entre(ALZA, CLAVA, 0.6), (b) =>
          tajo(b, [X0 + 28, suelo - 32], 46, 11, -1.9, -0.1, LUZ),
        ),
        con(CLAVA, (b) => {
          tajo(b, [X0 + 30, suelo - 34], 44, 10, -1.3, 0.75, LUZ, 0.35);
          onda(b, golpe, suelo, 0.3, 22, POLVO, [-1, 1], 7);
          salta(b, [golpe, suelo - 3], 0.4, [POLVO[1]!, POLVO[2]!, '#5e7a3a'], {
            lejos: 18,
            alto: 20,
          });
        }),
        con(m({ t: 1 }, CLAVA), (b) => {
          onda(b, golpe, suelo, 0.7, 30, POLVO, [-1, 1], 7);
          polvo(b, golpe, suelo, 0.5, 22, POLVO, { n: 8, r: 5 });
        }),
        d(entre(CLAVA, QUIETO, 0.55)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(entre(DUELE, CEDE, 0.6)),
        con(m({ ojo: 0 }, CEDE), (b) => polvo(b, X0, suelo, 0.35, 60, POLVO, { n: 9 })),
        muerta(1),
        muerta(0.5),
        muerta(0.15),
        muerta(0),
      ],
    },
    {
      foot: X0,
      chest: 36,
      span: 74,
      big: true,
      ataques: [
        {
          que: 'Red',
          windup: hacia(QUIETO, APUNTA, 4).map(d),
          strike: [
            con(DISPARA, (b) => {
              red(b, [X0 + 58, suelo - 46], 11, 0.2);
              rayas(b, X0 + 50, suelo - 56, suelo - 38, 20, SEDA, 3, 5);
            }),
            con(DISPARA, (b) => {
              red(b, [X0 + 82, suelo - 38], 21, 0.5);
              rayas(b, X0 + 72, suelo - 58, suelo - 22, 26, SEDA, 5, 6);
            }),
            con(entre(DISPARA, APUNTA, 0.4), (b) => red(b, [X0 + 92, suelo - 24], 26, 0.6)),
            con(entre(DISPARA, QUIETO, 0.6), (b) => red(b, [X0 + 94, suelo - 20], 27, 0.6, 0.55)),
          ],
        },
        {
          que: 'Prole',
          windup: [
            d(entre(QUIETO, AGITA, 0.6)),
            d(AGITA),
            d(m({ vi: [-3, -9, -0.35], dx: -2 }, AGITA)),
            d(m({ vi: [3, -8, -0.15], dx: 1, baja: 11 }, AGITA)),
          ],
          strike: [
            con(SUELTA, (b) => {
              salta(b, [X0 - 14, suelo - 44], 0.35, [C.seda[2], C.seda[4], C.vientre[4]], {
                lejos: 30,
                alto: 18,
                n: 14,
                tam: 2,
              });
              prole(b, X0 + 2, 0.4);
            }),
            con(m({ t: 1 }, SUELTA), (b) => prole(b, X0 + 8, 0.75, 1)),
            con(entre(SUELTA, QUIETO, 0.5), (b) => prole(b, X0 + 16, 1.05)),
            con(entre(SUELTA, QUIETO, 0.85), (b) => prole(b, X0 + 24, 1.3, 1)),
          ],
        },
      ],
    },
  );
});
