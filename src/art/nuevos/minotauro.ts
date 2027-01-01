/**
 * El Minotauro, guardián de las ruinas: un toro erguido, con la melena por los hombros, grilletes
 * rotos y un hacha de dos hojas que arrastra por el suelo. Tres ataques: el hachazo (la alza con las
 * dos zarpas y la clava, con onda), la embestida (escarba, baja los cuernos y carga) y el bramido
 * (alza la pezuña y pisa: salta el suelo). Al morir hinca la rodilla sobre el hacha y cae de bruces.
 */
import type { PixelBuffer } from '../pixel';
import { arte, azar, bulto, codo, girado, porColor, tramo, type Pt } from '../pinceles';
import { Talla, banda, entre, hacia, junta, pelo } from '../talla';
import { ecos, onda, polvo, rayas, salta, tajo } from '../efectos';
import { curva, vuelta } from './comun';

const W = 168;
const H = 112;
const X0 = 62;
const suelo = H - 2;
const C = {
  pelo: ['#1c0f12', '#341c1b', '#522e24', '#74452e', '#96613c', '#b58252', '#d2a674'],
  melena: ['#0e090e', '#1b1217', '#2c1e21', '#43302d', '#61493e'],
  cuerno: ['#3a2c26', '#6e5843', '#a58c66', '#d5c193', '#f6ecca'],
  bronce: ['#2a1a0e', '#5a3a18', '#946424', '#c99636', '#efcf6c', '#fff3b8'],
  acero: ['#151821', '#2b323f', '#4b5666', '#78879a', '#aab9c8', '#e6eff4'],
  tela: ['#1f0a12', '#3f121c', '#691f27', '#933238'],
  casco: ['#0e0b0e', '#1f1a1c', '#352e2d', '#544a44', '#776b60'],
  morro: ['#3a211d', '#64403a', '#916358', '#b98877'],
} as const;
const POLVO = ['#5a4c40', '#8a7862', '#b7a58a', '#dccfb4'];
const LUZ = ['#7a8aa0', '#b8c8d8', '#ecf4f8', '#ffffff'];

interface Pose {
  t: number;
  dx: number;
  baja: number;
  /** Lo que se echa adelante (radianes). */
  torso: number;
  /** La cabeza: cuánto se adelanta, cuánto baja y cuánto gira. */
  cab: readonly [number, number, number];
  /** Las pezuñas, de cerca y de lejos: dónde y cuánto levantadas. */
  pc: Pt;
  pl: Pt;
  /** Dónde agarra el hacha (respecto al pecho) y hacia dónde apunta. */
  mano: Pt;
  hacha: number;
  /** La otra zarpa: por el mango (0–1 suelta). */
  otra: Pt;
  suelta: number;
  boca: number;
  ojo: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  baja: 0,
  torso: 0.16,
  cab: [0, 0, 0.1],
  pc: [-7, 0],
  pl: [11, 0],
  mano: [3, 23],
  hacha: 0.42,
  otra: [22, 16],
  suelta: 0,
  boca: 0,
  ojo: 1,
};

function mino(p: Pose, sinHacha = false): Talla {
  const s = new Talla(W, H);
  const X = X0 + p.dx;
  const P: Pt = [X, suelo - 35 + p.baja];
  const g = girado(P, p.torso);
  const pecho = g(3, -21);
  const ola = Math.sin(p.t);
  const piel = pelo(1.2, 0.07, P, 5, 1.7);

  // ---- Una pata de toro: muslo, caña, y la pezuña hendida.
  const pata = (cadera: Pt, [fx, alza]: Pt, luz: number) => {
    const F: Pt = [X + fx, suelo - alza];
    const corva: Pt = [F[0] - 5.4 - alza * 0.3, F[1] - 13 - alza * 0.1];
    const r = codo(cadera, corva, 14, 13, -1);
    s.masa(
      [
        bulto(cadera[0], cadera[1], 8.2, 8),
        ...tramo(cadera, r, 8, 5),
        ...tramo(r, corva, 4.8, 2.9),
        ...tramo(corva, [F[0] - 0.6, F[1] - 4], 2.7, 2.7),
      ],
      C.pelo,
      { luz, tex: piel, une: junta([cadera[0], cadera[1] - 3], 9) },
    );
    // El mechón sobre la pezuña, y la pezuña.
    s.tela(
      [
        [F[0] - 4, F[1] - 4.4],
        [F[0] + 2.6, F[1] - 4.6],
        [F[0] + 5, F[1]],
        [F[0] - 4.4, F[1]],
      ],
      C.casco,
      (x) => 0.62 - (x - F[0]) * 0.05 + luz,
    );
    s.trazo(
      [
        [F[0] + 1, F[1] - 3],
        [F[0] + 1.4, F[1] - 1],
      ],
      [1, 1],
      C.casco,
      { luz: -0.4, sombra: 0 },
    );
    s.masa([bulto(F[0] - 1.4, F[1] - 5.6, 3.7, 2.4)], C.melena, { luz: luz + 0.2, sombra: 0.5 });
  };

  // ---- El hacha: el mango por la mano y dos hojas en media luna.
  const M: Pt = [pecho[0] + p.mano[0], pecho[1] + p.mano[1]];
  // Que la hoja no se hunda en el suelo: se levanta lo que haga falta.
  let giro = p.hacha;
  for (
    let i = 0;
    i < 40 && M[1] + Math.sin(giro) * 27 + 15 * Math.abs(Math.cos(giro)) > suelo + 1;
    i++
  )
    giro += Math.cos(giro) < 0 ? 0.04 : -0.04;
  const [ca, sa] = [Math.cos(giro), Math.sin(giro)];
  const en = (u: number, v: number): Pt => [M[0] + u * ca - v * sa, M[1] + u * sa + v * ca];
  const hacha = () => {
    s.trazo([en(-15, 0), en(33, 0)], [3, 3], C.casco, {
      luz: 0.18,
      tex: (x) => (Math.floor(x) % 3 ? 0 : -0.1),
    });
    s.masa([bulto(...en(-16, 0), 2.6)], C.bronce);
    const c = en(26, 0);
    s.forma([c[0] - 20, c[1] - 20, c[0] + 20, c[1] + 20], C.acero, (x, y) => {
      const [dx, dy] = [x - c[0], y - c[1]];
      const u = dx * ca + dy * sa;
      const v = -dx * sa + dy * ca;
      const a = Math.abs(v);
      const w = 3.4 + 8.6 * Math.max(0, (a - 2) / 13) ** 1.5;
      const fin = 15.5 - (u / 11) ** 2 * 3.2;
      if (a < 1.6 || a > fin || Math.abs(u) > w) return undefined;
      const mella = azar(Math.round(u * 0.9) + (v > 0 ? 9 : 0)) > 0.84 && a > fin - 1.2;
      if (mella) return undefined;
      const arriba = -(u * sa + v * ca) / 12; // lo que mira hacia arriba
      return a > fin - 2 ? 0.94 : 0.42 + arriba * 0.24 + (a > 9 ? 0.08 : 0) - (a < 4 ? 0.16 : 0);
    });
    s.masa([bulto(c[0], c[1], 3.8, 3.4, giro)], C.bronce, { luz: 0.05 });
    s.trazo([en(31, 0), en(37, 0)], [3.4, 0.6], C.acero, { luz: 0.2 });
    // Vendas del mango.
    for (const u of [-9, -7, 12, 14])
      s.trazo([en(u, -1.6), en(u + 1, 1.6)], [1, 1], C.tela, { luz: 0.25, sombra: 0 });
  };
  /** Un brazo peludo con muñequera; acaba en una zarpa de pezuña que se cierra en el mango. */
  const brazo = (h: Pt, z: Pt, lado: number, luz: number) => {
    const c = codo(h, z, 15, 14, lado);
    const mu: Pt = [z[0] + (c[0] - z[0]) * 0.3, z[1] + (c[1] - z[1]) * 0.3];
    s.masa([bulto(h[0], h[1], 8.4, 8), ...tramo(h, c, 7.4, 5.4), ...tramo(c, z, 5.8, 4)], C.pelo, {
      luz,
      tex: piel,
      une: junta([h[0] - 1, h[1] - 2], 9),
    });
    banda(s, [mu[0] + (c[0] - mu[0]) * 0.55, mu[1] + (c[1] - mu[1]) * 0.55], mu, 5.4, C.bronce, {
      luz: luz - 0.06,
    });
    s.masa([bulto(z[0], z[1], 4.8, 4.5)], C.casco, { luz: luz + 0.16 });
    for (const d of [-1.6, 1])
      s.trazo(
        [
          [z[0] + d - 0.6, z[1] - 1],
          [z[0] + d + 1.4, z[1] + 4],
        ],
        [1, 1],
        C.casco,
        { luz: -0.35, sombra: 0 },
      );
    // El trozo de cadena del grillete.
    for (let i = 0; i < 4; i++) {
      const y = mu[1] + 5 + i * 2;
      const x = mu[0] - 1 + Math.sin(p.t + i * 0.7) * 0.5 * i;
      s.punto(x, y, i % 2 ? C.acero[2] : C.acero[4]);
      s.punto(x + (i % 2), y + 1, C.acero[1]);
    }
  };

  // ---- De atrás adelante.
  const rabo = g(-9, -2);
  s.trazo(
    curva(rabo, [rabo[0] - 13, rabo[1] + 2], [rabo[0] - 12 - ola * 2, rabo[1] + 17], 8),
    [3.2, 1.6],
    C.pelo,
    { luz: -0.1 },
  );
  s.masa([bulto(rabo[0] - 12.5 - ola * 2, rabo[1] + 19, 2.6, 4)], C.melena, { luz: 0.1 });

  const otra: Pt = p.suelta > 0.5 ? [pecho[0] + p.otra[0], pecho[1] + p.otra[1]] : en(15, 0);
  const hombroL = g(13, -24);
  pata(g(5, 1), p.pl, -0.17);
  if (!sinHacha && p.suelta > 0.5) brazo(hombroL, otra, 1, -0.16);

  // El tronco: panza, pecho y la joroba de los hombros.
  s.masa(
    [
      bulto(...g(0, 0), 10.5, 8.5),
      bulto(...g(1, -8), 10.5, 9),
      bulto(...g(3, -18), 14.5, 12, p.torso),
      bulto(...g(-5, -24), 12, 10.5),
      bulto(...g(10, -23), 8.6, 8.6),
    ],
    C.pelo,
    {
      tex: (x, y) => {
        const [dx, dy] = [x - P[0], y - P[1]];
        const u = dx * Math.cos(p.torso) + dy * Math.sin(p.torso);
        const v = -dx * Math.sin(p.torso) + dy * Math.cos(p.torso);
        // El pecho y la tripa, marcados.
        const raya = Math.abs(u - 8 - v * 0.1) < 0.8 && v > -22 && v < -2 ? -0.14 : 0;
        const tripa =
          u > 1 && v < -3 && v > -14 && Math.abs(((v + 40) % 5) - 2.5) < 0.6 ? -0.12 : 0;
        const pectoral = u > -2 && Math.abs(v + 14.5 - Math.abs(u - 8) * 0.18) < 0.8 ? -0.18 : 0;
        return piel(x, y) + Math.min(raya, tripa, pectoral);
      },
    },
  );
  if (!sinHacha && p.suelta <= 0.5) {
    hacha();
    brazo(hombroL, otra, 1, -0.14);
  }
  pata(g(-5, 1), p.pc, 0);
  // El taparrabos y el cinto.
  const c0 = g(-9, -2);
  const c1 = g(11, -3);
  const vu = ola * 1.2 - p.dx * 0.1;
  s.tela(
    [
      g(-3, -2),
      g(9, -2),
      [P[0] + 9 + vu, P[1] + 17],
      [P[0] + 5 + vu, P[1] + 13.5],
      [P[0] + 3 + vu, P[1] + 19],
      [P[0] - 1 + vu, P[1] + 14],
      [P[0] - 4 + vu, P[1] + 16],
    ],
    C.tela,
    (x, y) =>
      0.66 -
      ((x - P[0]) * 0.03 + (y - P[1]) * 0.02) +
      (Math.floor(x - vu * ((y - P[1]) / 16) + 40) % 4 === 0 ? -0.25 : 0),
  );
  s.trazo([c0, g(1, 0.5), c1], [4.4, 4.4], C.casco, { luz: 0.1 });
  s.masa([bulto(...g(4, 0), 3.6, 3.4)], C.bronce, { luz: 0.1 });
  s.punto(...g(3, -0.5), C.casco[0]);
  s.punto(...g(5, -0.5), C.casco[0]);

  // ---- La cabeza, metida en la melena.
  const gh = girado([...g(16 + p.cab[0], -28 + p.cab[1])] as Pt, p.cab[2] + p.torso * 0.35);
  const mechon = (x: number, y: number, a: number, l: number, luz: number) => {
    const o = gh(x, y);
    s.trazo(
      [
        o,
        [o[0] + Math.cos(a) * l * 0.6, o[1] + Math.sin(a) * l * 0.6 + 1],
        [o[0] + Math.cos(a + 0.3) * l, o[1] + Math.sin(a + 0.3) * l],
      ],
      [4.4, 0.7],
      C.melena,
      { luz, sombra: 0.5 },
    );
  };
  s.trazo(curva(gh(1, -5), gh(8, -12), gh(14, -20), 8), [4.6, 0.8], C.cuerno, { luz: -0.16 });
  s.masa(
    [
      bulto(...gh(-9, 3), 10, 10),
      bulto(...gh(-13, 8), 9, 9),
      bulto(...gh(-4, 8), 8, 8),
      bulto(...gh(-5, -4), 7, 6),
    ],
    C.melena,
    { luz: 0.08, tex: pelo(1.3, 0.15, P, 5, 1.6) },
  );
  for (const [x, y, a, l] of [
    [-16, 2, 2.9, 7],
    [-19, 9, 2.6, 8],
    [-14, 15, 2, 8],
    [-7, 15, 1.7, 8],
    [-1, 13, 1.4, 7],
    [-12, -4, 3.3, 6],
  ] as const)
    mechon(x, y, a + Math.sin(p.t + x) * 0.08, l, 0.02);
  // La quijada, el hocico y la frente.
  const ab = p.boca;
  const gj = girado(gh(1, 4), p.cab[2] + p.torso * 0.35 + ab * 0.5);
  if (ab > 0.15) {
    s.masa([bulto(...gj(4, 2.5), 5, 2.6), bulto(...gj(8.5, 2), 3.4, 2.2)], C.pelo, { luz: -0.16 });
    s.forma(
      [gh(0, 0)[0] - 4, gh(0, 0)[1] - 4, gh(14, 12)[0] + 4, gh(14, 12)[1] + 4],
      C.tela,
      (x, y) => {
        const o = gh(2, 4);
        const a = Math.atan2(y - o[1], x - o[0]) - (p.cab[2] + p.torso * 0.35);
        const d = Math.hypot(x - o[0], y - o[1]);
        return d < 10.5 && a > -0.12 && a < 0.1 + ab * 0.55 ? 0.1 + d * 0.03 : undefined;
      },
      { sombra: 0 },
    );
    for (const x of [5, 8]) s.punto(...gj(x, -0.6), C.cuerno[4]);
  }
  s.masa(
    [bulto(...gh(-1, 0), 7.2, 6.6), bulto(...gh(4, 1.5), 6, 5.4), bulto(...gh(8.6, 3), 4.8, 4.4)],
    C.pelo,
    { luz: 0.05, tex: pelo(0.5, 0.05, P, 4, 1.6), une: junta(gh(-6, 2), 4) },
  );
  s.masa([bulto(...gh(10, 3.4), 4, 3.7)], C.morro, {
    luz: 0.06,
    une: junta(gh(6.6, 2), 3),
    sombra: 0.4,
  });
  s.punto(...gh(11.4, 2.2), '#1a0c0c');
  s.punto(...gh(12.2, 2.6), '#1a0c0c');
  // El aro de la nariz.
  for (const [x, y, i] of [
    [12.4, 5, 3],
    [12.8, 6.4, 4],
    [11.6, 7.4, 5],
    [10.2, 7, 4],
  ] as const)
    s.punto(...gh(x, y), C.bronce[i]);
  // La oreja y el cuerno de cerca.
  s.trazo(
    [gh(-4, -2), gh(-9, -3.4), gh(-12.4, -1.4)],
    (u) => 4.4 * Math.sin(0.5 + u * 2.4),
    C.pelo,
    { luz: -0.06 },
  );
  s.trazo(
    curva(gh(-3, -4.6), gh(-3, -15), gh(9, -18.5), 10),
    (u) => 6 * (1 - u) ** 0.75 + 0.7,
    C.cuerno,
    {
      tex: (x, y) => (Math.floor((x + y) / 2) % 3 === 0 && x < gh(0, 0)[0] + 1 ? -0.14 : 0),
    },
  );
  // El ceño y el ojo.
  s.trazo([gh(0, -3.4), gh(5.6, -1)], [2.4, 1.6], C.melena, { luz: 0 });
  if (p.ojo > 0.5) {
    s.punto(...gh(3, 0.4), '#ffd050');
    s.punto(...gh(4, 0.6), '#ff5a2a');
    s.punto(...gh(2, 0.2), '#7a1a10');
  } else {
    s.punto(...gh(2.6, 0.6), C.pelo[0]);
    s.punto(...gh(3.6, 0.8), C.pelo[0]);
  }
  if (!sinHacha && p.suelta > 0.5) hacha();
  if (!sinHacha) brazo(g(-4, -21), M, p.mano[1] < -4 ? -1 : 1, 0.05);
  return s;
}

/** Caído de bruces, con el hacha delante. */
function caido(t = 0): PixelBuffer {
  const s = new Talla(W, H);
  const y = suelo;
  s.trazo(
    [
      [X0 - 4, y - 4],
      [X0 + 50, y - 2],
    ],
    [3, 3],
    C.casco,
    { luz: 0.18 },
  );
  s.forma([X0 + 26, y - 13, X0 + 56, y], C.acero, (x, yy) => {
    const [u, v] = [x - (X0 + 42), yy - (y - 1)];
    const a = -v;
    const fin = 11 - (u / 10) ** 2 * 3;
    return a > 0 && a < fin && Math.abs(u) < 3.4 + 6 * Math.max(0, a / 11) ** 1.5
      ? a > fin - 2
        ? 0.9
        : 0.46 - u * 0.02
      : undefined;
  });
  const P: Pt = [X0, y];
  const piel = pelo(0.2, 0.08, P, 5, 1.7);
  // Las patas, estiradas hacia atrás.
  for (const [o, l] of [
    [-3, -0.16],
    [0, 0],
  ] as const) {
    s.masa(
      [
        ...tramo([X0 - 18, y - 7 + o], [X0 - 32, y - 5 + o], 6.5, 4.6),
        ...tramo([X0 - 32, y - 5 + o], [X0 - 42, y - 4 + o], 4, 3),
      ],
      C.pelo,
      { luz: l, tex: piel },
    );
    s.masa([bulto(X0 - 45, y - 4 + o, 3.6, 3.4)], C.casco, { luz: l + 0.1 });
  }
  s.masa(
    [bulto(X0 - 14, y - 7, 11, 7), bulto(X0 - 2, y - 9, 13, 9), bulto(X0 + 8, y - 9, 11, 9)],
    C.pelo,
    { tex: piel },
  );
  s.tela(
    [
      [X0 - 20, y - 11],
      [X0 - 10, y - 14],
      [X0 - 7, y - 1],
      [X0 - 18, y - 1],
    ],
    C.tela,
    (x) => 0.6 - (x - X0 + 20) * 0.03,
  );
  s.masa([bulto(X0 + 12, y - 9, 9, 8.6), bulto(X0 + 19, y - 7, 7, 7)], C.melena, {
    luz: 0.08,
    tex: pelo(0.4, 0.15, P, 5, 1.6),
  });
  s.trazo(
    curva([X0 + 22, y - 9], [X0 + 20, y - 19], [X0 + 30, y - 21], 8),
    (u) => 5 * (1 - u) ** 0.75 + 0.7,
    C.cuerno,
    { luz: -0.08 },
  );
  s.masa([bulto(X0 + 24, y - 6, 6.4, 6), bulto(X0 + 30, y - 4.4, 5.4, 4.4)], C.pelo, { luz: 0.02 });
  s.masa([bulto(X0 + 33, y - 3.8, 3.8, 3.6)], C.morro, { sombra: 0.4 });
  s.punto(X0 + 26, y - 6, C.pelo[0]);
  s.punto(X0 + 27, y - 6, C.pelo[0]);
  s.masa([...tramo([X0 + 6, y - 6], [X0 + 20, y - 2.6], 5.4, 3.6)], C.pelo, {
    luz: 0.05,
    tex: piel,
  });
  s.masa([bulto(X0 + 22, y - 2.6, 3.6, 2.8)], C.casco, { luz: 0.14 });
  void t;
  return s.revela();
}

const m = (p: Partial<Pose>, a: Pose = QUIETO): Pose => ({ ...a, ...p });

// ---- Las poses clave.
const ALZA = m({
  baja: -1,
  torso: -0.16,
  cab: [-2, -2, -0.3],
  pc: [-11, 0],
  pl: [9, 0],
  mano: [-1, -21],
  hacha: -2.86,
  otra: [0, 0],
  boca: 0.7,
});
const CLAVA = m({
  dx: 9,
  baja: 9,
  torso: 0.62,
  cab: [2, 2, 0.05],
  pc: [-17, 0],
  pl: [14, 0],
  mano: [20, 16],
  hacha: 0.34,
  boca: 1,
});
const ESCARBA = m({
  dx: -6,
  baja: 9,
  torso: 0.95,
  cab: [1, 7, 0.1],
  pc: [-13, 0],
  pl: [7, 7],
  mano: [-6, 17],
  hacha: 2.75,
  suelta: 1,
  otra: [10, 17],
  boca: 0.2,
});
const CORNADA = m({
  dx: 27,
  baja: 7,
  torso: 0.95,
  cab: [4, 3, -0.15],
  pc: [-21, 2],
  pl: [13, 0],
  mano: [-9, 13],
  hacha: 2.9,
  suelta: 1,
  otra: [13, 15],
  boca: 0.8,
});
const TIRA = m({
  dx: 30,
  baja: 1,
  torso: 0.34,
  cab: [3, -5, -0.6],
  pc: [-14, 0],
  pl: [13, 0],
  mano: [-7, 20],
  hacha: 2.5,
  suelta: 1,
  otra: [18, 6],
  boca: 1,
});
const PISA0 = m({
  dx: -3,
  baja: -2,
  torso: -0.2,
  cab: [-1, -3, -0.5],
  pc: [-9, 0],
  pl: [15, 15],
  mano: [-12, 18],
  hacha: 2.2,
  suelta: 1,
  otra: [22, -12],
  boca: 1,
});
const PISA = m({
  dx: 4,
  baja: 8,
  torso: 0.4,
  cab: [3, 1, -0.2],
  pc: [-13, 0],
  pl: [14, 0],
  mano: [-9, 21],
  hacha: 2.6,
  suelta: 1,
  otra: [21, 12],
  boca: 1,
});
const DUELE = m({
  dx: -6,
  baja: 3,
  torso: -0.28,
  cab: [-4, 0, -0.5],
  pc: [-12, 0],
  pl: [8, 0],
  mano: [5, 22],
  hacha: 0.75,
  otra: [10, 12],
  boca: 0.9,
});
const RODILLA = m({
  dx: 2,
  baja: 17,
  torso: 0.5,
  cab: [0, 6, 0.5],
  pc: [-20, 0],
  pl: [13, 0],
  mano: [19, 9],
  hacha: 1.35,
  boca: 0.3,
  ojo: 1,
});

const d = (p: Pose): PixelBuffer => mino(p).revela();
/** Pinta `f` encima del fotograma. */
const con = (p: Pose, f: (b: PixelBuffer) => void): PixelBuffer => {
  const b = d(p);
  f(b);
  return b;
};

export const minotauroArt = porColor(1, () => {
  const golpe = X0 + 58;
  return arte(
    'grande',
    'minotauro',
    {
      idle: vuelta(12, (t) =>
        d(
          m({
            t,
            baja: 0.8 + Math.sin(t) * 0.9,
            cab: [0, Math.sin(t - 0.5) * 0.8, 0.1],
            torso: 0.16 + Math.sin(t) * 0.02,
          }),
        ),
      ),
      windup: hacia(QUIETO, ALZA, 4).map(d),
      strike: [
        con(entre(ALZA, CLAVA, 0.6), (b) =>
          tajo(b, [X0 + 14, suelo - 52], 50, 15, -2.5, -0.1, LUZ),
        ),
        con(CLAVA, (b) => {
          tajo(b, [X0 + 16, suelo - 46], 50, 13, -1.7, 0.85, LUZ, 0.35);
          onda(b, golpe, suelo, 0.3, 26, POLVO);
          polvo(b, golpe, suelo, 0.25, 22, POLVO, { n: 10, r: 6 });
          salta(b, [golpe, suelo - 4], 0.35, [C.acero[3], C.casco[4], POLVO[1]!], {
            lejos: 20,
            alto: 24,
            n: 12,
          });
        }),
        con(m({ t: 1 }, CLAVA), (b) => {
          onda(b, golpe, suelo, 0.65, 34, POLVO);
          polvo(b, golpe, suelo, 0.55, 26, POLVO, { n: 10, r: 6 });
          salta(b, [golpe, suelo - 4], 0.75, [C.acero[3], C.casco[4], POLVO[1]!], {
            lejos: 24,
            alto: 26,
            n: 12,
          });
        }),
        con(entre(CLAVA, QUIETO, 0.5), (b) =>
          polvo(b, golpe, suelo, 0.85, 28, POLVO, { n: 10, r: 6 }),
        ),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.35), entre(DUELE, QUIETO, 0.7)].map(d),
      down: [
        d(DUELE),
        d(entre(DUELE, RODILLA, 0.7)),
        d(RODILLA),
        con(m({ ojo: 0, torso: 0.9, baja: 20, cab: [3, 9, 0.7] }, RODILLA), (b) =>
          polvo(b, X0 + 8, suelo, 0.3, 24, POLVO, { n: 6 }),
        ),
        (() => {
          const b = caido();
          polvo(b, X0 + 8, suelo, 0.45, 50, POLVO, { n: 11, r: 6 });
          return b;
        })(),
        caido(),
      ],
    },
    {
      foot: X0,
      chest: 52,
      span: 62,
      big: true,
      ataques: [
        {
          que: 'embestida',
          windup: [
            ...hacia(QUIETO, ESCARBA, 2).map(d),
            con(m({ pl: [3, 2], dx: -7 }, ESCARBA), (b) =>
              polvo(b, X0 - 2, suelo, 0.3, 20, POLVO, { n: 5, dir: -1, r: 3 }),
            ),
            con(m({ pl: [9, 8], dx: -8, baja: 11 }, ESCARBA), (b) =>
              polvo(b, X0 - 2, suelo, 0.65, 26, POLVO, { n: 5, dir: -1, r: 3 }),
            ),
          ],
          strike: [
            con(entre(ESCARBA, CORNADA, 0.55), (b) => {
              rayas(b, X0 - 6, suelo - 60, suelo - 8, 40, LUZ, 2);
              polvo(b, X0 - 8, suelo, 0.35, 26, POLVO, { dir: -1 });
            }),
            con(CORNADA, (b) => {
              rayas(b, X0 + 14, suelo - 58, suelo - 8, 54, LUZ, 5, 7);
              polvo(b, X0 + 8, suelo, 0.45, 34, POLVO, { dir: -1, n: 9, r: 5 });
            }),
            con(TIRA, (b) => {
              tajo(b, [X0 + 48, suelo - 44], 34, 9, 1.1, -0.9, LUZ, 0.1);
              polvo(b, X0 + 10, suelo, 0.7, 38, POLVO, { dir: -1, n: 9, r: 5 });
            }),
            d(entre(TIRA, QUIETO, 0.6)),
          ],
        },
        {
          que: 'bramido',
          windup: hacia(QUIETO, PISA0, 4).map(d),
          strike: [
            con(PISA, (b) => {
              onda(b, X0 + 18, suelo, 0.25, 50, POLVO, [-1, 1], 10);
              ecos(b, [X0 + 34, suelo - 62], 0.05, 0.4, 44, LUZ);
              salta(b, [X0 + 20, suelo - 2], 0.3, [C.casco[4], POLVO[1]!, POLVO[2]!], {
                lejos: 44,
                alto: 30,
                n: 16,
                tam: 2,
              });
            }),
            con(m({ t: 1.5, baja: 9 }, PISA), (b) => {
              onda(b, X0 + 18, suelo, 0.5, 62, POLVO, [-1, 1], 10);
              ecos(b, [X0 + 34, suelo - 62], 0.05, 0.7, 50, LUZ);
              salta(b, [X0 + 20, suelo - 2], 0.55, [C.casco[4], POLVO[1]!, POLVO[2]!], {
                lejos: 54,
                alto: 34,
                n: 16,
                tam: 2,
              });
              polvo(b, X0 + 18, suelo, 0.4, 46, POLVO, { n: 11, r: 6 });
            }),
            con(PISA, (b) => {
              onda(b, X0 + 18, suelo, 0.85, 72, POLVO, [-1, 1], 10);
              ecos(b, [X0 + 34, suelo - 62], 0.05, 1, 54, LUZ);
              polvo(b, X0 + 18, suelo, 0.7, 54, POLVO, { n: 11, r: 6 });
            }),
            con(entre(PISA, QUIETO, 0.6), (b) =>
              polvo(b, X0 + 18, suelo, 0.9, 58, POLVO, { n: 11, r: 6 }),
            ),
          ],
        },
      ],
    },
  );
});
