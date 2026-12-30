/**
 * Enemigos dibujados por código, sin hoja (a prueba, a la espera del visto bueno del usuario): el
 * murciélago gigante, la avispa gigante, el espectro y dos orcos (el trol calcado en pequeño y el
 * trasgo de la sierra crecido). El mismo contrato que los calcados (`aranaArt`, `limoArt`):
 * `FoeArt` con `seq` de quieto, carga, golpe, herido y caída, mirando a la derecha y con los pies
 * (o el suelo, los que vuelan) en la última fila.
 *
 * Para que no desentonen con los calcados: rampas largas de tonos apagados, volumen con la luz de
 * arriba a la izquierda, contorno casi negro por fuera y entre las piezas, y el ojo encendido.
 *
 * Los que vuelan llevan la altura en el dibujo (aire por debajo): la sombra que pinta el visor en
 * el suelo queda ya separada de ellos, y al morir caen hasta la última fila.
 */
import { expFoeArt, trolArt } from './expFoes';
import type { FoeArt, FoePose, FoeSeq } from './foes';
import { PixelBuffer, alpha, bayer, toHex } from './pixel';

type Pt = readonly [number, number];
type Rampa = readonly string[];

/** Los pasos de una acción, de la que salen `poses` y `seq`. */
type Pasos = Record<FoeSeq, PixelBuffer[]>;

const BORDE = '#0b0814';

const mezcla = (a: number, b: number, u: number) => a + (b - a) * u;

/** Azar fijo de 0 a 1. */
function azar(n: number): number {
  const v = Math.sin(n * 12.9898 + 4.1) * 43758.5453;
  return v - Math.floor(v);
}

// ---------- Pinceles ----------

/** El color de la rampa (de oscuro a claro) para una luz de 0 a 1, con un poco de trama. */
function tono(r: Rampa, luz: number, x: number, y: number, trama = 0.5): string {
  const v = luz * (r.length - 1) + (bayer(x, y) - 0.5) * trama;
  return r[Math.max(0, Math.min(r.length - 1, Math.round(v)))]!;
}

/** Una bola (elipse girada `ang` radianes) con volumen: la luz, de arriba a la izquierda. */
function bola(
  b: PixelBuffer,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  ang: number,
  r: Rampa,
  luz = 0,
): void {
  const m = Math.ceil(Math.max(rx, ry)) + 1;
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  for (let y = Math.floor(cy - m); y <= cy + m; y++)
    for (let x = Math.floor(cx - m); x <= cx + m; x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const u = (dx * c + dy * s) / rx;
      const v = (-dx * s + dy * c) / ry;
      const d = u * u + v * v;
      if (d > 1) continue;
      const nx = dx / m;
      const ny = dy / m;
      b.set(x, y, tono(r, 0.62 - 0.55 * ny - 0.22 * nx - 0.28 * d + luz, x, y));
    }
}

/** Pinta una pieza encima de `b` con su contorno oscuro (el que separa unas piezas de otras). */
function pieza(b: PixelBuffer, pinta: (p: PixelBuffer) => void, borde = BORDE): void {
  const p = new PixelBuffer(b.w, b.h);
  pinta(p);
  const o = p.outlined(() => borde);
  b.blit(o.crop(1, 1, b.w, b.h), 0, 0);
}

/** Una plantilla de letras con su paleta; `vuelta`: del revés (patas arriba). */
function plantilla(
  b: PixelBuffer,
  filas: readonly string[],
  pal: Readonly<Record<string, string>>,
  x: number,
  y: number,
  vuelta = false,
): void {
  filas.forEach((f, j) => {
    const yy = y + (vuelta ? filas.length - 1 - j : j);
    for (let i = 0; i < f.length; i++) {
      const c = pal[f[i]!];
      if (c) b.set(x + i, yy, c);
    }
  });
}

/** Borra en tramado la parte `u` (0–1) de sus píxeles (como los calcados al deshacerse). */
function deshecho(img: PixelBuffer, u: number): PixelBuffer {
  const o = img.clone();
  for (let y = 0; y < o.h; y++)
    for (let x = 0; x < o.w; x++) if (bayer(x, y) < u) o.data[y * o.w + x] = 0;
  return o;
}

/** El `FoeArt` a partir de los pasos: las poses sueltas salen de ellos. */
function arte(
  kind: FoeArt['kind'],
  what: string,
  p: Pasos,
  o: { foot: number; chest: number; span: number; vuela?: number },
): FoeArt {
  const q = p.idle;
  const de = (l: PixelBuffer[], u: number) => l[Math.floor((l.length - 1) * u)]!;
  const poses: Record<FoePose, PixelBuffer> = {
    idle: q[0]!,
    idle2: de(q, 0.5),
    walk1: de(q, 0.25),
    walk2: de(q, 0.75),
    windup: de(p.windup, 1),
    strike: de(p.strike, 0.34),
    hurt: p.hurt[0]!,
    down: de(p.down, 1),
  };
  return { kind, what, poses, big: false, seq: p, ...o };
}

/** Uno de cada color, hecho la primera vez que se pide. */
function porColor(n: number, hace: (k: number) => FoeArt): (k?: number) => FoeArt {
  const hechos: (FoeArt | undefined)[] = [];
  return (k = 0) => {
    const i = ((Math.floor(k) % n) + n) % n;
    return (hechos[i] ??= hace(i));
  };
}

// ---------- El murciélago ----------

interface PielMurcielago {
  pelo: Rampa;
  ala: Rampa;
  hueso: string;
  oreja: string;
}

/** Pardo, ceniciento y rojizo. */
const MURCIELAGOS: readonly PielMurcielago[] = [
  {
    pelo: ['#1c1218', '#33212a', '#4d3036', '#6d4644', '#8f6354', '#b58a6c'],
    ala: ['#1d1220', '#33203a', '#4b2f4c', '#66425c', '#85586c'],
    hueso: '#a87a78',
    oreja: '#b8606a',
  },
  {
    pelo: ['#14141f', '#262838', '#3c4054', '#585e74', '#7c8498', '#a8b0be'],
    ala: ['#14131f', '#232338', '#34354f', '#494c69', '#636a88'],
    hueso: '#8c93ab',
    oreja: '#a0687c',
  },
  {
    pelo: ['#210f12', '#3f1a1a', '#642a22', '#8b412c', '#b0623c', '#d28f58'],
    ala: ['#1b1016', '#301a22', '#4a2830', '#683a3e', '#87514e'],
    hueso: '#b07e68',
    oreja: '#d0706a',
  },
];

const M_W = 76;
const M_H = 48;
const M_X = 34;
/** A qué altura del suelo aletea (el centro del cuerpo). */
const M_ALTO = 20;

/** El ala en cuatro momentos, de arriba abajo: muñeca y tres puntas (hacia fuera y hacia arriba). */
const ALAS: readonly (readonly Pt[])[] = [
  [
    [6, 9],
    [13, 15],
    [15, 6],
    [10, 0],
  ],
  [
    [8, 6],
    [18, 7],
    [16, -1],
    [9, -4],
  ],
  [
    [8, 3],
    [18, -3],
    [13, -7],
    [7, -7],
  ],
  [
    [7, 0],
    [13, -10],
    [8, -11],
    [4, -8],
  ],
];
/** Recogidas hacia atrás, para el picado; y desparramadas por el suelo. */
const ALA_PICADO: readonly Pt[] = [
  [7, 7],
  [17, 10],
  [14, 4],
  [8, 0],
];
const ALA_TENDIDA: readonly Pt[] = [
  [7, 3],
  [17, -1],
  [12, -3],
  [7, -3],
];

/** El ala en `f` (0, arriba; 1, abajo), entre los cuatro momentos. */
function alaEn(f: number): Pt[] {
  const v = Math.max(0, Math.min(1, f)) * (ALAS.length - 1);
  const i = Math.min(ALAS.length - 2, Math.floor(v));
  return ALAS[i]!.map((p, k) => {
    const q = ALAS[i + 1]![k]!;
    return [mezcla(p[0], q[0], v - i), mezcla(p[1], q[1], v - i)];
  });
}

const CARA_M = [
  '.oh.....ho..',
  '.oOh...hOo..',
  '.hOOh.hOOh..',
  '..hOhhhOh...',
  '..fhhhhhhf..',
  '.ffeEffeEff.',
  '.FffffffNNf.',
  '..FFKKKKKF..',
  '...FwKKwF...',
];
/** Mordiendo: la boca abierta, con los colmillos arriba y abajo. */
const MUERDE_M = [
  '.oh.....ho..',
  '.oOh...hOo..',
  '..hOh.hOOh..',
  '..hhhhhhh...',
  '.ffhEfhEhNN.',
  '.FffffffffN.',
  '.FFKwKKKwK..',
  '.FFKRRRRKK..',
  '..FKwRRwK...',
  '...FFFFF....',
];
const DUELE_M = [
  '............',
  'oh.......ho.',
  '.oOh...hOo..',
  '..hOhhhOh...',
  '..fhhhhhhf..',
  '.fKKffKKfff.',
  '.FffffffNNf.',
  '..FFKKKKF...',
  '...FwFFwF...',
];

interface PoseMurcielago {
  /** Las alas: la de cerca y la de lejos. */
  ala: readonly Pt[];
  lejos?: readonly Pt[];
  dx?: number;
  /** Cuánto sube sobre su altura de siempre. */
  dy?: number;
  cara?: readonly string[];
  /** La cabeza, adelantada y bajada respecto al cuerpo (el picado). */
  cab?: Pt;
  /** Patas arriba (caído). */
  vuelta?: boolean;
}

function murcielago(c: PielMurcielago, p: PoseMurcielago): PixelBuffer {
  const b = new PixelBuffer(M_W, M_H);
  const suelo = M_H - 2;
  const cx = M_X + (p.dx ?? 0);
  const cy = M_H - M_ALTO - (p.dy ?? 0);
  const enSuelo = (x: number, y: number): Pt => [x, Math.min(suelo + 0.4, y)];
  /** `lado`: -1, la de cerca (a la izquierda); 1, la de lejos, más corta y más oscura. */
  const ala = (lado: number, pts: readonly Pt[]) => {
    const k = lado > 0 ? 0.86 : 1;
    const hombro = enSuelo(cx + lado * 2.5, cy - 2);
    const cadera = enSuelo(cx + lado * 2, cy + 4);
    const [mu, t1, t2, t3] = pts.map(([x, y]) =>
      enSuelo(cx + lado * (2.5 + x * k), cy - 2 - y * k),
    ) as [Pt, Pt, Pt, Pt];
    // Entre punta y punta, la membrana se mete hacia la muñeca.
    const hueco = (a: Pt, z: Pt): Pt => [
      mezcla((a[0] + z[0]) / 2, mu[0], 0.28),
      mezcla((a[1] + z[1]) / 2, mu[1], 0.28),
    ];
    pieza(b, (q) => {
      q.poly(
        [hombro, mu, t1, hueco(t1, t2), t2, hueco(t2, t3), t3, hueco(t3, cadera), cadera],
        (x, y) => {
          const d = Math.hypot(x - mu[0], y - mu[1]) / 15;
          return tono(c.ala, (lado > 0 ? 0.42 : 0.68) - d * 0.38, x, y, 0.8);
        },
      );
      const dedo = (a: Pt, z: Pt, col: string) =>
        q.line(Math.round(a[0]), Math.round(a[1]), Math.round(z[0]), Math.round(z[1]), col);
      const h = lado > 0 ? c.ala[4]! : c.hueso;
      dedo(mu, t2, c.ala[3]!);
      dedo(mu, t3, c.ala[3]!);
      dedo(hombro, mu, h);
      dedo(mu, t1, h);
    });
    // La uña de la muñeca.
    b.set(Math.round(mu[0]), Math.round(mu[1]) - 1, '#d8ccb4');
  };
  ala(1, p.lejos ?? p.ala);
  ala(-1, p.ala);
  // Las patas, colgando (o al aire, patas arriba).
  const pie = p.vuelta ? -1 : 1;
  for (const x of [-2, 1]) {
    const y0 = cy + pie * 5;
    b.vline(Math.round(cx + x), Math.min(y0, y0 + pie * 2), 3, c.pelo[1]!);
    b.set(Math.round(cx + x) + 1, y0 + pie * 2, '#d8ccb4');
  }
  pieza(b, (q) => bola(q, cx, cy + 1, 4.6, 5.6, 0, c.pelo));
  const [hx, hy] = p.cab ?? [0, 0];
  pieza(b, (q) =>
    plantilla(
      q,
      p.cara ?? CARA_M,
      {
        o: c.pelo[2]!,
        O: c.oreja,
        h: c.pelo[4]!,
        f: c.pelo[3]!,
        F: c.pelo[2]!,
        N: c.pelo[5]!,
        E: '#ff3a3a',
        e: '#7a1420',
        K: '#1a0a12',
        R: '#8e2434',
        w: '#f4ecd8',
      },
      Math.round(cx - 5 + hx),
      Math.round(cy - 9 + hy) + (p.vuelta ? 7 : 0),
      p.vuelta,
    ),
  );
  return b;
}

/** Los aleteos: la bajada, más deprisa que la subida; el cuerpo sube cuando bajan las alas. */
const ALETEO: readonly Pt[] = [
  [0, 0],
  [0.25, 0],
  [0.65, 1],
  [1, 2],
  [0.85, 2],
  [0.55, 2],
  [0.3, 1],
  [0.1, 0],
];

/**
 * El murciélago gigante (alimaña). Aletea en el sitio; alza las alas, cae en picado y muerde, y
 * remonta; herido, se encoge sacudiéndose; al morir cae dando vueltas y queda panza arriba con las
 * alas abiertas. `piel`: pardo, ceniciento o rojizo.
 */
export const murcielagoArt = porColor(MURCIELAGOS.length, (k) => {
  const m = (p: PoseMurcielago) => murcielago(MURCIELAGOS[k]!, p);
  return arte(
    'alimana',
    'murcielago',
    {
      idle: ALETEO.map(([f, dy]) => m({ ala: alaEn(f), dy })),
      windup: [
        m({ ala: alaEn(0.6), dx: -2, dy: 3 }),
        m({ ala: alaEn(0.15), dx: -4, dy: 6, cara: MUERDE_M }),
        m({ ala: alaEn(0), dx: -4, dy: 7, cara: MUERDE_M }),
      ],
      strike: [
        m({ ala: ALA_PICADO, dx: 8, dy: -3, cara: MUERDE_M, cab: [4, 3] }),
        m({ ala: ALA_PICADO, dx: 14, dy: -6, cara: MUERDE_M, cab: [4, 3] }),
        m({ ala: alaEn(0.35), dx: 14, dy: -5, cab: [4, 3] }),
        m({ ala: alaEn(1), dx: 8, dy: 0, cab: [1, 0] }),
        m({ ala: alaEn(0.4), dx: 3, dy: 1 }),
      ],
      hurt: [
        m({ ala: alaEn(0.05), lejos: alaEn(0.7), dx: -4, dy: 1, cara: DUELE_M }),
        m({ ala: alaEn(0.8), lejos: alaEn(0.1), dx: -5, dy: -1, cara: DUELE_M }),
        m({ ala: alaEn(0.2), lejos: alaEn(0.6), dx: -3, dy: -1, cara: DUELE_M }),
        m({ ala: alaEn(0.8), dx: -1, dy: 1 }),
      ],
      down: [
        m({ ala: alaEn(0.05), lejos: alaEn(0.7), dx: -4, dy: 1, cara: DUELE_M }),
        m({ ala: alaEn(0), dx: -5, dy: -4, cara: DUELE_M }),
        m({ ala: alaEn(0.1), lejos: alaEn(0), dx: -6, dy: -9, cara: DUELE_M, vuelta: true }),
        m({ ala: ALA_TENDIDA, dx: -6, dy: -13, cara: DUELE_M, vuelta: true }),
        m({ ala: ALA_PICADO, lejos: ALA_TENDIDA, dx: -6, dy: -12, cara: DUELE_M, vuelta: true }),
        m({ ala: ALA_TENDIDA, dx: -6, dy: -13, cara: DUELE_M, vuelta: true }),
      ],
    },
    { foot: M_X, chest: M_ALTO - 1, span: 28, vuela: 12 },
  );
});

// ---------- La avispa ----------

interface PielAvispa {
  negro: Rampa;
  franja: Rampa;
  pata: string;
}

/** Amarilla, naranja (avispón) y verdosa (del pantano). */
const AVISPAS: readonly PielAvispa[] = [
  {
    negro: ['#0e0a12', '#1c141c', '#2e2228', '#473638', '#6a5248'],
    franja: ['#6a3a10', '#a4661a', '#d6962a', '#f0c044', '#fbe382'],
    pata: '#b8742a',
  },
  {
    negro: ['#120a10', '#241218', '#3c1e22', '#5a302c', '#7c4a3a'],
    franja: ['#6a2410', '#a43e18', '#d66424', '#ee9040', '#f8c078'],
    pata: '#a44a24',
  },
  {
    negro: ['#0a1014', '#14201f', '#22322c', '#384c3e', '#566c54'],
    franja: ['#43521a', '#6c7e24', '#9aac38', '#c4d05a', '#e6ec98'],
    pata: '#7c7c34',
  },
];

const A_W = 72;
const A_H = 47;
const A_X = 32;
const A_ALTO = 22;

interface PoseAvispa {
  /** Por dónde va el batir de las alas (se turnan dos posturas). */
  bate: number;
  dx?: number;
  dy?: number;
  /** Hacia dónde sale el abdomen (radianes; 0, adelante; π, atrás) y cuánto se curva. */
  sale?: number;
  curva?: number;
  /** Cuánto se inclina la cabeza. */
  cab?: number;
  aguijon?: number;
  duele?: boolean;
  /** Patas encogidas (muerta) o hacia delante (agarrando). */
  patas?: 'cuelgan' | 'agarran' | 'encogidas';
  /** Las alas, caídas sobre el suelo. */
  caidas?: boolean;
  vuelta?: boolean;
}

function avispa(c: PielAvispa, p: PoseAvispa): PixelBuffer {
  const b = new PixelBuffer(A_W, A_H);
  const cx = A_X + (p.dx ?? 0);
  const cy = A_H - A_ALTO - (p.dy ?? 0);
  // Las alas: velo claro con nervios; donde ya han pasado, un rastro en tramado (el zumbido).
  const ala = (ang: number, largo: number, ancho: number, rastro: boolean, lejos: boolean) => {
    const ax = cx - 1 + (lejos ? 2 : 0);
    const ay = cy - 3;
    const ux = Math.cos(ang);
    const uy = Math.sin(ang);
    for (let y = 0; y < A_H - 1; y++)
      for (let x = 0; x < A_W; x++) {
        const dx = x + 0.5 - ax;
        const dy = y + 0.5 - ay;
        const l = (dx * ux + dy * uy) / largo;
        if (l < 0 || l > 1) continue;
        const v = (-dx * uy + dy * ux) / ancho;
        const borde = Math.sqrt(Math.max(0, l * 1.25 * (1.04 - l) * 3.4));
        if (Math.abs(v) > borde) continue;
        if (rastro) {
          if ((x + y) % 2 === 0) b.set(x, y, lejos ? '#8f9db0' : '#b4c2d0');
          continue;
        }
        const filo = Math.abs(v) > borde - 1.1 / ancho || l > 0.93;
        const nervio = Math.abs(v - 0.1) < 0.5 / ancho;
        const claro = lejos ? 1 : 0;
        b.set(
          x,
          y,
          filo
            ? ['#5e6c84', '#4a566c'][claro]!
            : nervio
              ? ['#8d9cb2', '#66758c'][claro]!
              : l > 0.35 && v < 0
                ? ['#eef6fa', '#a8b8c8'][claro]!
                : ['#c8d8e4', '#8c9cb0'][claro]!,
        );
      }
  };
  if (p.caidas) {
    ala(Math.PI * 0.97, 15, 3, false, true);
    ala(Math.PI * 1.06, 13, 2.6, false, false);
  } else {
    // Dos posturas que se turnan, cada una con el rastro de la otra.
    const alta = p.bate % 2 === 0;
    const [a0, a1] = [Math.PI * 1.42, Math.PI * 1.16];
    const mio = alta ? a0 : a1;
    const otro = alta ? a1 : a0;
    ala(otro + 0.22, 14, 3.4, true, true);
    ala(otro, 15, 3.6, true, false);
    ala(mio + 0.25, 14, 3.2, false, true);
    ala(mio, 16, 3.6, false, false);
  }
  // El abdomen: anillos en cadena, de la cintura al aguijón.
  const sale = p.sale ?? Math.PI * 0.84;
  const curva = p.curva ?? -0.12;
  const R = [2, 3.4, 4, 3.8, 3, 1.9];
  const anillos: { x: number; y: number; r: number; a: number }[] = [];
  let ang = sale;
  let x = cx + Math.cos(ang) * 4;
  let y = cy + 1 + Math.sin(ang) * 3;
  R.forEach((r, i) => {
    anillos.push({ x, y, r, a: ang });
    ang += curva;
    const paso = i < 1 ? 2.2 : 2.6;
    x += Math.cos(ang) * paso;
    y += Math.sin(ang) * paso;
  });
  const fin = anillos[anillos.length - 1]!;
  const patas = (lejos: boolean) => {
    const col = lejos ? c.negro[2]! : c.pata;
    const pie = p.vuelta ? -1 : 1;
    [-2, 1, 3].forEach((px, i) => {
      const x0 = Math.round(cx + px + (lejos ? 1 : 0));
      const y0 = Math.round(cy + pie * 3);
      const modo = p.patas ?? 'cuelgan';
      const [kx, ky, fx, fy] =
        modo === 'agarran'
          ? [3, 1, 6 - i, 4 + (i % 2)]
          : modo === 'encogidas'
            ? [2 - i, 3, i - 1, 5]
            : [-2 + i, 3, -3 + i * 2 + ((p.bate + i) % 3 === 0 ? 1 : 0), 7 - i];
      b.line(x0, y0, x0 + kx, y0 + pie * ky, col);
      b.line(x0 + kx, y0 + pie * ky, x0 + fx, y0 + pie * fy, lejos ? c.negro[1]! : c.negro[3]!);
    });
  };
  patas(true);
  pieza(b, (q) => {
    const largo = p.aguijon ?? 3;
    q.line(
      Math.round(fin.x),
      Math.round(fin.y),
      Math.round(fin.x + Math.cos(fin.a) * (fin.r + largo)),
      Math.round(fin.y + Math.sin(fin.a) * (fin.r + largo)),
      '#e8dcc8',
    );
    [...anillos]
      .reverse()
      .forEach((a, j) =>
        bola(q, a.x, a.y, a.r, a.r, 0, (R.length - 1 - j) % 2 ? c.franja : c.negro, 0.06),
      );
  });
  // El tórax, peludo, con su mancha; y la cabeza con los ojos grandes.
  pieza(b, (q) => {
    bola(q, cx, cy, 4.6, 4.1, 0.2, c.negro, 0.05);
    for (const [px, py] of [
      [-2, -3],
      [0, -3],
      [1, -2],
      [3, -1],
    ] as const)
      q.setIfFilled(Math.round(cx + px), Math.round(cy + py), c.franja[3]!);
  });
  const hx = Math.round(cx + 6);
  const hy = Math.round(cy + (p.vuelta ? 0 : 1) + (p.cab ?? 0));
  pieza(b, (q) => {
    bola(q, hx + 0.5, hy + 0.5, 3.5, 3.6, 0, c.franja, -0.05);
    // El ojo, enorme y rojo.
    const ojo = p.duele ? ['#3a1018', '#3a1018', '#5a1c22'] : ['#7a1420', '#e0303c', '#ff8a7a'];
    q.rect(hx, hy - 2, 3, 3, ojo[1]!);
    q.set(hx, hy, ojo[0]!);
    q.set(hx + 1, hy + 1, ojo[0]!);
    q.set(hx, hy - 2, ojo[2]!);
    // Las mandíbulas.
    q.set(hx + 3, hy + 2, c.negro[1]!);
    q.set(hx + 2, hy + 3, c.negro[1]!);
  });
  // Las antenas.
  const an = p.vuelta ? 1 : -1;
  const ay = hy + an * 4;
  b.line(hx + 1, ay, hx + 3, ay + an * 3, BORDE);
  b.line(hx + 3, ay + an * 3, hx + 5, ay + an * 3, BORDE);
  b.line(hx + 3, ay, hx + 5, ay + an, BORDE);
  patas(false);
  return b;
}

/**
 * La avispa gigante (alimaña). Zumba en el sitio; se echa atrás, encoge el abdomen y clava el
 * aguijón por delante; herida, se sacude; al morir cae y queda patas arriba, encogida. `color`:
 * amarilla, naranja (avispón) o verdosa.
 */
export const avispaArt = porColor(AVISPAS.length, (k) => {
  const a = (p: PoseAvispa) => avispa(AVISPAS[k]!, p);
  const PI = Math.PI;
  return arte(
    'alimana',
    'avispa',
    {
      // Las alas se turnan en cada fotograma; el cuerpo sube y baja despacio.
      idle: [0, 0, 1, 1, 2, 2, 2, 1, 1, 0].map((dy, bate) =>
        a({ bate, dy, sale: PI * (0.84 - dy * 0.015) }),
      ),
      windup: [
        a({ bate: 0, dx: -2, dy: 2, sale: PI * 0.72, curva: -0.2 }),
        a({ bate: 1, dx: -4, dy: 4, sale: PI * 0.6, curva: -0.26, patas: 'agarran' }),
        a({ bate: 0, dx: -5, dy: 5, sale: PI * 0.55, curva: -0.28, patas: 'agarran', cab: -1 }),
      ],
      strike: [
        a({
          bate: 1,
          dx: 5,
          dy: 3,
          sale: PI * 0.44,
          curva: -0.27,
          patas: 'agarran',
          cab: -1,
          aguijon: 4,
        }),
        a({
          bate: 0,
          dx: 10,
          dy: 1,
          sale: PI * 0.36,
          curva: -0.25,
          patas: 'agarran',
          cab: -1,
          aguijon: 6,
        }),
        a({
          bate: 1,
          dx: 10,
          dy: 1,
          sale: PI * 0.38,
          curva: -0.25,
          patas: 'agarran',
          cab: -1,
          aguijon: 5,
        }),
        a({ bate: 0, dx: 5, dy: 3, sale: PI * 0.62, curva: -0.2 }),
        a({ bate: 1, dx: 2, dy: 1, sale: PI * 0.8 }),
      ],
      hurt: [
        a({ bate: 0, dx: -4, dy: 1, sale: PI * 0.62, curva: -0.3, duele: true, cab: 1 }),
        a({ bate: 1, dx: -5, dy: -1, sale: PI * 0.95, curva: 0.1, duele: true, cab: 1 }),
        a({ bate: 0, dx: -3, dy: 0, sale: PI * 0.7, curva: -0.2, duele: true }),
        a({ bate: 1, dx: -1, dy: 0 }),
      ],
      down: [
        a({ bate: 0, dx: -4, dy: 1, sale: PI * 0.62, curva: -0.3, duele: true, cab: 1 }),
        a({ bate: 1, dx: -5, dy: -4, sale: PI * 1.1, curva: 0.1, duele: true, cab: 2 }),
        a({
          bate: 0,
          dx: -6,
          dy: -10,
          sale: PI * 1.1,
          curva: 0.16,
          duele: true,
          patas: 'encogidas',
          vuelta: true,
        }),
        ...[-16, -14, -16].map((dy) =>
          a({
            bate: 0,
            dx: -7,
            dy,
            sale: PI * 1.03,
            curva: 0.2,
            duele: true,
            patas: 'encogidas',
            vuelta: true,
            caidas: true,
          }),
        ),
      ],
    },
    { foot: A_X, chest: A_ALTO - 1, span: 26, vuela: 15 },
  );
});

// ---------- El espectro ----------

interface PielEspectro {
  tela: Rampa;
  ojo: readonly [string, string];
  hueso: Rampa;
}

/** Verdemar, violeta y gris. */
const ESPECTROS: readonly PielEspectro[] = [
  {
    tela: ['#0a1420', '#122636', '#1c3e4e', '#2c5c68', '#458286', '#6cada6', '#a4d8c8'],
    ojo: ['#d8fff0', '#48e8c8'],
    hueso: ['#4a5c62', '#8ca49e', '#d4e6d8'],
  },
  {
    tela: ['#120c20', '#221838', '#362854', '#503e74', '#725c98', '#9c86bc', '#ccbce0'],
    ojo: ['#fff0ff', '#e878f0'],
    hueso: ['#5a4e68', '#a094ac', '#e2d8e4'],
  },
  {
    tela: ['#0e1018', '#1c2230', '#303a4c', '#4a576a', '#6c7b8c', '#96a4b0', '#c8d2d6'],
    ojo: ['#f4ffff', '#6cc8ff'],
    hueso: ['#565c60', '#a0a4a0', '#e4e2d4'],
  },
];

const E_W = 80;
const E_H = 48;
const E_X = 34;

interface PoseEspectro {
  t: number;
  dx?: number;
  dy?: number;
  /** Cuánto se echa adelante la capucha respecto al bajo. */
  echa?: number;
  /** Las manos, desde el hombro: la de cerca y la de lejos. */
  mano?: Pt;
  otra?: Pt;
  /** El alto que le queda (1, de pie; al morir se desploma). */
  alto?: number;
  /** Los ojos: 1, encendidos; 0, apagados. */
  ojo?: number;
  /** Con la boca abierta. */
  grita?: boolean;
  /** La estela del zarpazo, de 0 a 1. */
  zarpa?: number;
}

function espectro(c: PielEspectro, p: PoseEspectro): PixelBuffer {
  const b = new PixelBuffer(E_W, E_H);
  const cx = E_X + (p.dx ?? 0);
  const k = p.alto ?? 1;
  const bajo = E_H - 8 - (p.dy ?? 0) + Math.round((1 - k) * 7);
  const alto = 29 * k;
  const cima = bajo - alto;
  const echa = p.echa ?? 2;
  const eje = (y: number) => {
    const u = (bajo - y) / alto;
    return cx + echa * u * u + Math.sin(u * 3 + p.t) * (1 - Math.min(1, u)) * 1.6;
  };
  const hombroY = Math.round(cima + 11 * k);
  const brazo = (m: Pt, lejos: boolean) => {
    const x0 = eje(hombroY) + (lejos ? 4 : 1);
    const y0 = hombroY + 1;
    const [mx, my] = [x0 + m[0], y0 + m[1]];
    const [px, py] = [mx - x0, my - y0];
    const l = Math.max(1, Math.hypot(px, py));
    const [nx, ny] = [-py / l, px / l];
    pieza(b, (q) => {
      // La manga, que se abre hacia la mano y cuelga.
      q.poly(
        [
          [x0 - nx * 2, y0 - ny * 2 - 1],
          [mx - nx * 2, my - ny * 2],
          [mx - 1, my + 6],
          [mezcla(x0, mx, 0.55), mezcla(y0, my, 0.55) + 5],
          [x0 + nx * 2, y0 + ny * 2 + 2],
        ],
        (x, y) => tono(c.tela, (lejos ? 0.3 : 0.62) - (y - Math.min(y0, my)) * 0.04, x, y, 0.8),
      );
    });
    // La mano, de hueso, con las garras.
    const s = m[0] >= 0 ? 1 : -1;
    pieza(b, (q) => {
      const h = lejos ? c.hueso[1]! : c.hueso[2]!;
      const g = lejos ? c.hueso[0]! : c.hueso[1]!;
      const X = Math.round(mx);
      const Y = Math.round(my);
      q.rect(X, Y, 2, 3, g);
      for (const [j, e] of [
        [-1, 1],
        [1, 2],
        [3, 1],
      ] as const) {
        q.line(X + s, Y + j, X + s * (3 + e), Y + j, h);
        q.set(X + s * (4 + e), Y + j + 1, h);
      }
    });
  };
  brazo(p.otra ?? [5, 6], true);
  // La túnica, por filas: estrecha en los hombros, ancha en las caderas y en jirones abajo.
  pieza(
    b,
    (q) => {
      for (let y = Math.round(cima + 8 * k); y < bajo + 7; y++) {
        const u = (y - cima - 8 * k) / Math.max(1, alto - 8 * k);
        const ancho = 5.4 + 3.4 * Math.min(1, u * 1.6) + (1 - k) * 7 * Math.min(1, u + 0.3);
        const e = eje(Math.min(y, bajo));
        const cola = y - bajo;
        const X0 = Math.round(e - ancho - Math.max(0, cola) * 0.5);
        const X1 = Math.round(e + ancho - Math.max(0, cola) * 1.1);
        for (let x = X0; x < X1; x++) {
          const v = (x + 0.5 - e) / ancho;
          // Los jirones: cada mechón, su largo, y ondean.
          const mecha = Math.floor((x - e + 40) / 3);
          const largo = 1 + azar(mecha * 3 + 7) * 5 + Math.sin(p.t + mecha * 1.7) * 1.4;
          if (cola > largo) continue;
          // Los pliegues, a lo largo, y la luz por la izquierda.
          const pliegue = Math.sin((x - e) * 1.05 + u * 1.4 + Math.sin(p.t + u * 4) * 0.5);
          const luz = 0.5 - v * 0.24 - u * 0.2 + pliegue * 0.17 - (v * v > 0.7 ? 0.14 : 0);
          // Hacia abajo se vuelve bruma: clarea y se deshace en trama.
          const bruma = Math.max(0, (u - 0.72) / 0.45);
          if (bruma > 0.25 && bayer(x, y) < (bruma - 0.25) * 0.75) continue;
          q.set(x, y, tono(c.tela, luz + bruma * 0.26, x, y, 0.8));
        }
      }
    },
    c.tela[0],
  );
  // La capucha, con el pico atrás; dentro, negro, media calavera y los ojos.
  const hx = eje(cima + 6) + 0.5;
  const hy = cima + 6;
  pieza(b, (q) => {
    q.poly(
      [
        [hx - 6, hy - 6.5],
        [hx, hy - 7.5],
        [hx + 4.5, hy - 5],
        [hx + 6.5, hy],
        [hx + 5, hy + 6],
        [hx - 6, hy + 7],
        [hx - 7.5, hy + 1],
        [hx - 9, hy - 4],
      ],
      (x, y) =>
        tono(
          c.tela,
          0.72 - ((x - hx) / 9) * 0.22 - ((y - hy) / 8) * 0.3 - (x - hx < -5 ? 0.12 : 0),
          x,
          y,
          0.8,
        ),
    );
    q.ellipse(hx + 2.4, hy + 0.8, 4.2, 5, '#05070e');
  });
  const X = Math.round(hx);
  const Y = Math.round(hy);
  const [luz, halo] = c.ojo;
  const on = p.ojo ?? 1;
  // Los pómulos y la mandíbula asoman de la sombra.
  b.hline(X + 1, Y + 2, 4, c.hueso[0]!);
  b.set(X + 3, Y + 1, c.hueso[0]!);
  const boca = p.grita ? 2 : 0;
  b.set(X + 1, Y + 3, c.hueso[1]!);
  b.set(X + 3, Y + 3, c.hueso[1]!);
  b.set(X + 5, Y + 3, c.hueso[0]!);
  b.hline(X + 2, Y + 4 + boca, 3, c.hueso[0]!);
  if (on > 0) {
    for (const x of [X, X + 4]) {
      b.set(x, Y - 1, halo);
      b.set(x + 1, Y - 1, on > 0.5 ? luz : halo);
      if (on > 0.5) {
        b.set(x + 1, Y, halo);
        // El resplandor.
        b.set(x, Y - 2, c.tela[3]!);
      }
    }
  }
  brazo(p.mano ?? [7, 9], false);
  if (p.zarpa !== undefined) {
    // Tres surcos curvos de luz delante de la mano.
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 60; i++) {
        const u = i / 59;
        if (u > p.zarpa * 1.6 || u < p.zarpa * 1.6 - 1.1) continue;
        const a = -1.2 + u * 2.2;
        const r = 13 + j * 4;
        const x = Math.round(cx + 6 + Math.cos(a) * r);
        const y = Math.round(cima + 17 + Math.sin(a) * r);
        const grueso = u > 0.25 && u < 0.75;
        b.set(x, y, grueso ? luz : halo);
        if (grueso) b.set(x - 1, y, halo);
      }
  }
  return b;
}

/** Se deshace: se va borrando y suelta motas claras que suben. */
function seVa(img: PixelBuffer, n: number, motas: readonly string[]): PixelBuffer[] {
  return Array.from({ length: n }, (_, i) => {
    const u = (i + 1) / n;
    const o = deshecho(img, u);
    if (u < 1)
      for (let j = 0; j < 9; j++) {
        const x = E_X - 14 + azar(j * 5) * 26;
        const y = E_H - 6 - azar(j * 9 + 2) * 6 - u * (8 + azar(j) * 18);
        o.set(x + Math.sin(u * 5 + j) * 2, y, motas[j % motas.length]!);
      }
    return o;
  });
}

/**
 * El espectro (muerto que no descansa): una túnica vacía que flota y se deshace en bruma por
 * abajo, con media calavera y dos luces en la capucha. Ondea; alza las garras, se lanza y da un
 * zarpazo de luz; herido, se dobla y se le apagan los ojos; al morir la túnica se desploma y se
 * deshace en motas. `tela`: verdemar, violeta o gris.
 */
export const espectroArt = porColor(ESPECTROS.length, (k) => {
  const c = ESPECTROS[k]!;
  const e = (p: PoseEspectro) => espectro(c, p);
  const cae = [
    e({ t: 1, dx: -4, echa: -2, mano: [-8, -2], otra: [6, -7], ojo: 0.4, grita: true }),
    e({ t: 2, dx: -5, echa: -3, mano: [-9, -4], otra: [6, -9], ojo: 0.4, grita: true, alto: 0.94 }),
    e({ t: 3, dx: -5, dy: -2, echa: 0, mano: [7, 3], otra: [4, 4], ojo: 0, alto: 0.7 }),
    e({ t: 4, dx: -4, dy: -3, echa: 2, mano: [8, 2], otra: [7, 1], ojo: 0, alto: 0.45 }),
  ];
  return arte(
    'muerto',
    'espectro',
    {
      idle: Array.from({ length: 10 }, (_, i) => {
        const t = (i / 10) * Math.PI * 2;
        const s = Math.sin(t);
        return e({
          t,
          dy: Math.round(1 + s),
          mano: [7, 9 - Math.round(s)],
          otra: [6, 6 + Math.round(Math.cos(t))],
        });
      }),
      windup: [
        e({ t: 0.5, dx: -1, dy: 1, echa: 0, mano: [-7, 0], otra: [7, 0] }),
        e({ t: 1.2, dx: -3, dy: 3, echa: -2, mano: [-10, -6], otra: [7, -8], grita: true }),
        e({ t: 1.8, dx: -3, dy: 3, echa: -2, mano: [-10, -8], otra: [7, -9], grita: true }),
      ],
      strike: [
        e({
          t: 2.4,
          dx: 5,
          dy: 1,
          echa: 6,
          mano: [11, 0],
          otra: [9, -4],
          grita: true,
          zarpa: 0.45,
        }),
        e({ t: 3, dx: 8, dy: 0, echa: 7, mano: [11, 5], otra: [7, 5], grita: true, zarpa: 0.75 }),
        e({ t: 3.6, dx: 8, dy: 0, echa: 6, mano: [9, 9], otra: [6, 6], zarpa: 1.1 }),
        e({ t: 4.4, dx: 4, dy: 1, echa: 4, mano: [8, 9], otra: [6, 6] }),
      ],
      hurt: [
        e({ t: 1, dx: -4, echa: -2, mano: [-8, -2], otra: [6, -7], ojo: 0.4, grita: true }),
        e({ t: 2, dx: -5, dy: 1, echa: -3, mano: [-7, 1], otra: [7, -4], ojo: 0.4, grita: true }),
        e({ t: 3, dx: -3, dy: 1, echa: 0, mano: [7, 5], otra: [5, 4], ojo: 0.4 }),
        e({ t: 4, dx: -1, dy: 1 }),
      ],
      down: [...cae, ...seVa(cae[3]!, 4, [c.ojo[0], c.ojo[1], c.tela[6]!])],
    },
    { foot: E_X, chest: 22, span: 24, vuela: 7 },
  );
});

// ---------- Los orcos (de un calco) ----------

/** El mismo enemigo con todos sus dibujos cambiados por `f`. */
function conDibujos(a: FoeArt, f: (b: PixelBuffer) => PixelBuffer): Pick<FoeArt, 'poses' | 'seq'> {
  const hecho = new Map<PixelBuffer, PixelBuffer>();
  const g = (b: PixelBuffer) => {
    let r = hecho.get(b);
    if (!r) hecho.set(b, (r = f(b)));
    return r;
  };
  return {
    poses: Object.fromEntries(
      Object.entries(a.poses).map(([p, b]) => [p, g(b)]),
    ) as FoeArt['poses'],
    seq: Object.fromEntries(
      Object.entries(a.seq ?? {}).map(([p, l]) => [p, l!.map(g)]),
    ) as FoeArt['seq'],
  };
}

const canales = (c: number): [number, number, number] => [c & 255, (c >> 8) & 255, (c >> 16) & 255];

/**
 * El dibujo a otro tamaño (`kx`, `ky`) sin destrozarlo: cada píxel nuevo promedia la zona que
 * cubre (como `encoge.py`), vuelve al color más parecido de los que había y se rehace el contorno.
 * `cambia`: el color que le toca al final. `guarda`: el color que no puede perderse (el ojo).
 */
function aTamano(
  b: PixelBuffer,
  kx: number,
  ky: number,
  cambia: (hex: string) => string,
  guarda?: (hex: string) => boolean,
): PixelBuffer {
  const w = Math.round(b.w * kx);
  const h = Math.round(b.h * ky);
  const o = new PixelBuffer(w, h);
  const pal = [...new Set(b.data)].filter((c) => alpha(c));
  const ojo = guarda ? pal.filter((c) => guarda(toHex(c))) : [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      // Desde abajo, para que los pies queden en la última fila.
      const [x0, x1] = [x / kx, (x + 1) / kx];
      const [y0, y1] = [b.h - (h - y) / ky, b.h - (h - 1 - y) / ky];
      const s = [0, 0, 0];
      let a = 0;
      for (let j = Math.floor(y0); j < Math.ceil(y1); j++)
        for (let i = Math.floor(x0); i < Math.ceil(x1); i++) {
          const m =
            (Math.min(i + 1, x1) - Math.max(i, x0)) * (Math.min(j + 1, y1) - Math.max(j, y0));
          const c = b.get(i, j);
          if (m <= 0 || !alpha(c)) continue;
          a += m;
          canales(c).forEach((v, n) => (s[n] = s[n]! + v * m));
        }
      const area = (x1 - x0) * (y1 - y0);
      if (a < area * 0.5) continue;
      let mejor = pal[0]!;
      let d = Infinity;
      for (const c of pal) {
        const e = canales(c).reduce((t, v, n) => t + (v - s[n]! / a) ** 2, 0);
        if (e < d) [d, mejor] = [e, c];
      }
      o.set(x, y, cambia(toHex(mejor)));
    }
  // El contorno, de un píxel y casi negro (al promediar se pierde).
  const borde: [number, number][] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!alpha(o.get(x, y))) continue;
      const lados = [o.get(x - 1, y), o.get(x + 1, y), o.get(x, y - 1), o.get(x, y + 1)];
      const vacios = lados.filter((c) => !alpha(c)).length;
      if (vacios && vacios < 3) borde.push([x, y]);
    }
  for (const [x, y] of borde) o.set(x, y, BORDE);
  // El ojo, al final y en su sitio, para que no parpadee de un fotograma a otro.
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++) {
      const c = b.get(x, y);
      if (ojo.includes(c))
        o.set(Math.floor((x + 0.5) * kx), h - 1 - Math.floor((b.h - 1 - y + 0.5) * ky), c);
    }
  return o;
}

/** De verde a la piel del orco, según lo claro que sea; lo demás (cuero, madera, dientes), igual. */
function pielOrco(piel: Rampa): (h: string) => string {
  return (h) => {
    const v = parseInt(h.slice(1), 16);
    const [r, g, b] = [v >> 16, (v >> 8) & 255, v & 255];
    if (!(g > r + 6 && g >= b)) return h;
    const l = (r * 0.3 + g * 0.59 + b * 0.11) / 165;
    return piel[Math.max(0, Math.min(piel.length - 1, Math.round(l * (piel.length - 1))))]!;
  };
}

/** La piel de los orcos: verde oliva apagado, y gris de la sierra. */
const PIEL_OLIVA: Rampa = ['#10140e', '#262c1a', '#414827', '#5f6833', '#828a46', '#a8ac66'];
const PIEL_GRIS: Rampa = ['#101218', '#232a30', '#3a464a', '#56666a', '#78898a', '#a2b0aa'];

const esOjo = (h: string) => h === '#f0d040' || h === '#fee761';

function orcoDe(a: FoeArt, kx: number, ky: number, piel: Rampa): FoeArt {
  const tinta = pielOrco(piel);
  return {
    kind: 'trasgo',
    what: 'orco',
    ...conDibujos(a, (b) => aTamano(b, kx, ky, tinta, esOjo)),
    foot: Math.round(a.foot * kx),
    chest: 15,
    span: Math.round(a.span * kx),
    big: false,
  };
}

/** Opción A: el trol calcado, a tres cuartos (algo más alto que un héroe). `piel`: gris u oliva. */
export const orcoTrolArt = porColor(2, (k) =>
  orcoDe(trolArt(), 0.76, 0.76, k ? PIEL_OLIVA : PIEL_GRIS),
);

/** Opción B: el trasgo de la sierra, más alto y más ancho. `piel`: oliva o gris. */
export const orcoTrasgoArt = porColor(2, (k) =>
  orcoDe(expFoeArt('sierra', 1).art, 1.34, 1.24, k ? PIEL_GRIS : PIEL_OLIVA),
);

/** El orco (la opción recomendada mientras el usuario no elija). */
export const orcoArt = orcoTrolArt;
