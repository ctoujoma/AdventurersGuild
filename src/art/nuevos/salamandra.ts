/**
 * La Salamandra (sierra): un lagarto de lava, largo y pegado al suelo, con el lomo en llamas. Hincha
 * el buche hasta que se le enciende (el aviso) y escupe un chorro de fuego. Al morir se enfría: se
 * queda negra, como piedra, y el lomo humea.
 */

import { arte, bulto, girado, porColor, tramo, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, posa, roca, serpentina } from '../talla';
import { chorro, polvo, salta } from '../efectos';
import { PI, aparta, ese, vuelta } from './comun';
import { garras } from './partes';

const W = 146;
const H = 56;
const X0 = 63;
const suelo = H - 2;
const PIEL = [
  ['#180a0e', '#36141a', '#5e221e', '#8e3a22', '#c05e2a', '#ec9440'],
  ['#0c1022', '#18203e', '#283868', '#3e5c98', '#5c8cc4', '#90c4e8'],
] as const;
const LAVA = [
  ['#8a1c08', '#e0500c', '#ffa424', '#ffe878', '#fffbe0'],
  ['#1c34a0', '#3878e8', '#70c0ff', '#c4f0ff', '#ffffff'],
] as const;
const FRIA = ['#121016', '#201c26', '#34303a', '#4c4850', '#6c686c', '#8c8884'] as const;
const HUMO = ['#2c2830', '#4a444c', '#706a70', '#9a9494'];

interface Pose {
  t: number;
  dx: number;
  baja: number;
  /** La cabeza: cuánto se aparta de su sitio y cuánto gira. */
  cab: readonly [number, number, number];
  buche: number;
  boca: number;
  fuego: number;
  /** El paso (0–2π) y cuánto levanta las patas. */
  paso: number;
  anda: number;
  fria: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  baja: 0,
  cab: [0, 0, 0],
  buche: 0,
  boca: 0.1,
  fuego: 1,
  paso: 0,
  anda: 0,
  fria: 0,
};

function bicho(p: Pose, k: number): Talla {
  const s = new Talla(W, H);
  const r = p.fria > 0.5 ? FRIA : PIEL[k]!;
  const f = p.fria > 0.5 ? FRIA : LAVA[k]!;
  const X = X0 + p.dx;
  const y0 = suelo - 10 + p.baja;
  const piel = roca(4.4, 0.13, [X, y0]);
  const ola = Math.sin(p.t);

  const pata = (x: number, y: number, i: number, luz: number) => {
    const u = Math.max(0, Math.sin(p.paso + i * PI)) * p.anda;
    const del = x > 0;
    const a: Pt = [X + x, y];
    const c: Pt = [a[0] + (del ? 3 : -4), a[1] - 2.5 - u * 2];
    const z: Pt = [
      a[0] + (del ? 8 : 4) + Math.cos(p.paso + i * PI) * 2.4 * p.anda,
      suelo - 1.6 - u * 2.6,
    ];
    s.masa([...tramo(a, c, 4.6, 3.6), ...tramo(c, z, 3.4, 2.3)], r, {
      luz,
      tex: piel,
      une: junta(a, 4.4),
    });
    garras(s, z, 0.1, 4.4, FRIA, { n: 3, abre: 0.42, g: 2, luz: luz + 0.2, gancho: 0.1 });
  };
  pata(-13, y0 + 1, 1, -0.16);
  pata(13, y0 + 1, 0, -0.16);

  // La cola y el cuerpo, de una pieza, con el lomo en brasas.
  const cola = ese(
    [X - 50, y0 - 7 + ola * 2.4],
    [X - 42, y0 + 9 - ola],
    [X - 32, y0 - 3 + ola],
    [X - 16, y0],
    14,
  );
  const lomo = ese([X - 16, y0], [X - 5, y0 - 4], [X + 6, y0 - 3.4], [X + 17, y0 - 2], 10);
  const eje = [...cola, ...lomo.slice(1)];
  const ancho = (u: number) =>
    u < 0.58 ? 1.4 + (u / 0.58) ** 1.2 * 5.8 : 7.2 + Math.sin(((u - 0.58) / 0.42) * PI) * 1.6;
  s.masa(serpentina(eje, ancho), r, { tex: piel });
  // Las placas encendidas de los costados.
  const costado = aparta(eje, 2.4);
  for (let i = 8; i < costado.length - 1; i += 2) {
    const [x, y] = costado[i]!;
    s.masa([bulto(x, y, 1.6, 1.2)], f, { luz: 0.1 + Math.sin(p.t * 2 + i) * 0.14, sombra: 0.2 });
  }
  if (p.fuego > 0.1) {
    const cresta = aparta(eje, (u) => -ancho(u) * 0.8);
    for (let i = 3; i < cresta.length; i += 2) {
      const [x, y] = cresta[i]!;
      s.llama(
        x,
        y + 2,
        (4 + Math.sin((i / cresta.length) * PI) * 6) *
          p.fuego *
          (0.8 + 0.3 * Math.sin(p.t * 2 + i * 1.7)),
        p.t + i,
        f.slice(1),
      );
    }
  }

  // La cabeza, chata y ancha.
  const gh = girado([X + 23 + p.cab[0], y0 - 4 + p.cab[1]], p.cab[2]);
  s.masa([...tramo([X + 15, y0 - 2], gh(-2, 1), 7.2, 6)], r, {
    tex: piel,
    une: junta([X + 14, y0 - 2], 7),
  });
  if (p.buche > 0.05)
    s.masa([bulto(...gh(1, 5 + p.buche * 2), 4 + p.buche * 4, 2.4 + p.buche * 4)], f, {
      luz: p.buche * 0.3 - 0.1,
      sombra: 0.4,
    });
  const ab = p.boca;
  const gj = girado(gh(-1, 3), p.cab[2] + ab * 0.5);
  if (ab > 0.2)
    s.tela(
      [gh(-2, 2), gh(13, 2.4), gj(12, 1.6), gj(0, 1.6)],
      f,
      (x) => 0.86 - Math.abs(x - gh(3, 0)[0]) * 0.03,
      { sombra: 0 },
    );
  s.masa([...tramo(gj(0, 1.4), gj(11.4, 1.2), 2.6, 1.8)], r, { luz: -0.08 });
  s.masa(
    [bulto(...gh(-1, -0.4), 7, 5), bulto(...gh(6, 0.6), 6.4, 3.8), bulto(...gh(11, 1), 3.4, 2.6)],
    r,
    {
      luz: 0.06,
      tex: piel,
      une: junta(gh(-6, 1), 5),
    },
  );
  for (const [x, l] of [
    [5.6, -0.1],
    [1.6, 0.1],
  ] as const) {
    s.masa([bulto(...gh(x, -4), 2.8, 2.6)], r, { luz: l });
    if (p.fria > 0.5) s.punto(...gh(x + 0.6, -4), FRIA[0]);
    else
      s.punto(...gh(x + 0.2, -4.2), f[3]!)
        .punto(...gh(x + 1.2, -4.2), '#1a0608')
        .punto(...gh(x + 0.2, -3.4), f[2]!);
  }
  s.punto(...gh(13, 0), r[0]);
  pata(-15, y0 + 2, 0, 0.03);
  pata(10, y0 + 2, 1, 0.03);
  return s;
}

export const salamandraArt = porColor(2, (k) => {
  const f = LAVA[k]!;
  const { m, d, con } = posa<Pose>((p) => bicho(p, k), QUIETO);
  const HINCHA = m({ dx: -5, baja: -2, cab: [-3, -6, -0.34], buche: 1, boca: 0.1, fuego: 1.5 });
  const ESCUPE = m({ dx: 3, baja: 1, cab: [3, -1, 0.05], buche: 0.3, boca: 1, fuego: 1.2 });
  const DUELE = m({ dx: -5, baja: 1, cab: [-4, -4, -0.5], boca: 0.9, fuego: 0.5 });
  const CEDE = m({ dx: -2, baja: 4, cab: [0, 3, 0.16], boca: 0.3, fuego: 0.35 });
  const PIEDRA = m({ dx: -2, baja: 5, cab: [1, 4.6, 0.12], boca: 0, fuego: 0, fria: 1 });
  return arte(
    'bestia',
    `salamandra${k}`,
    {
      idle: vuelta(10, (t) =>
        d(
          m({
            t,
            paso: t,
            anda: 0.35,
            baja: 0.3 + Math.sin(t * 2) * 0.4,
            cab: [0, Math.sin(t) * 0.8, Math.sin(t) * 0.04],
          }),
        ),
      ),
      windup: hacia(QUIETO, HINCHA, 4).map((p, i) => d({ ...p, t: i })),
      strike: [0.45, 0.8, 1]
        .map((u, i) =>
          con(m({ t: i * 2, dx: 3 - i }, ESCUPE), (b) =>
            chorro(b, [X0 + 41, suelo - 12], 0.02, 34, u, i * 2, f, 0.3),
          ),
        )
        .concat(
          con(entre(ESCUPE, QUIETO, 0.5), (b) =>
            salta(b, [X0 + 60, suelo - 8], 0.6, f, { lejos: 16, alto: 12, n: 10 }),
          ),
        ),
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(CEDE),
        con(m({ fuego: 0.15, baja: 5, cab: [1, 4.6, 0.12] }, CEDE), (b) =>
          polvo(b, X0 - 4, suelo - 12, 0.3, 60, HUMO, { n: 9, r: 4 }),
        ),
        con(PIEDRA, (b) => polvo(b, X0 - 4, suelo - 18, 0.5, 62, HUMO, { n: 9, r: 4, semilla: 4 })),
        d(PIEDRA),
      ],
    },
    { foot: X0, chest: 14, span: 44 },
  );
});
