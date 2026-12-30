/**
 * El muñeco de paja del entrenamiento (`core/entreno.ts`): un estafermo con ruedas, de los que giran y
 * devuelven el golpe con un palo largo de punta acolchada. Los brazos van por detrás del cuerpo. Mira a la derecha, con las ruedas en la última fila.
 */
import type { FoeArt } from './foes';
import { PixelBuffer } from './pixel';

const W = 84;
const H = 50;
const CX = 34;
const PAJA = ['#7a4a1e', '#a86a2c', '#d49a44', '#f0c668', '#fbe39a'];
const TELA = ['#5a4030', '#856048', '#b08a64', '#d2b088', '#ead2ac'];
const MADERA = ['#2e1c16', '#4a2e20', '#70462c', '#94623c'];
const ROJO = ['#6e1e28', '#a83038', '#d84a48'];
const TINTA = '#1c1218';
const HIERRO = ['#3a4466', '#5a6988', '#8b9bb4', '#c0cbdc'];

interface Pose {
  /** Lo que se inclina el cuerpo (px en la cabeza; más, hacia delante). */
  lean: number;
  /** El palo de los brazos: ángulo (0, tumbado; más, baja por delante). */
  giro: number;
  /** El palo largo: hacia dónde apunta (ángulo; −π/2, de pie). */
  palo: number;
  /** El palo va delante (ha girado) y el escudo, detrás. */
  pega?: boolean;
  bob?: number;
  rueda?: number;
  dolor?: boolean;
}

/** Una bola con su luz (arriba a la izquierda) y algo de trama. */
function bola(b: PixelBuffer, x: number, y: number, rx: number, ry: number, c: readonly string[]) {
  for (let j = -ry; j <= ry; j++)
    for (let i = -rx; i <= rx; i++) {
      const d = (i / (rx + 0.4)) ** 2 + (j / (ry + 0.4)) ** 2;
      if (d > 1) continue;
      const luz = -i / rx - (j / ry) * 1.1 - d * 0.6 + (((i + j) & 1) - 0.5) * 0.35;
      const n = Math.max(
        0,
        Math.min(c.length - 1, Math.round((luz + 1.5) * ((c.length - 1) / 2.6))),
      );
      b.set(Math.round(x + i), Math.round(y + j), c[n]!);
    }
}

function pinta(p: Pose): PixelBuffer {
  const b = new PixelBuffer(W, H);
  const linea = (x0: number, y0: number, x1: number, y1: number, c: readonly string[], g = 1) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let k = 0; k <= n; k++) {
      const x = Math.round(x0 + ((x1 - x0) * k) / n);
      const y = Math.round(y0 + ((y1 - y0) * k) / n);
      for (let w = 0; w <= g; w++) b.set(x, y + w, c[Math.min(c.length - 1, w === 0 ? 2 : 1)]!);
    }
  };
  const bob = p.bob ?? 0;
  const en = (alto: number) => CX + Math.round((p.lean * alto) / 26);
  const hombro: [number, number] = [en(17), H - 7 - 17 + bob];
  const punta = (l: number): [number, number] => [
    Math.round(hombro[0] + Math.cos(p.giro) * l),
    Math.round(hombro[1] + Math.sin(p.giro) * l),
  ];
  // Los brazos, de paja y por detrás del cuerpo: solo asoman a los lados.
  const brazo = (lado: 1 | -1) => {
    for (let l = 4; l <= 12; l++) {
      const [x, y] = punta(lado * l);
      const g = l < 10 ? 1 : 2;
      for (let k = -1; k <= g; k++)
        b.set(x, y + k, l === 10 ? MADERA[1]! : PAJA[Math.max(0, 3 - k - (l & 1))]!);
    }
  };
  // El palo largo, cogido por la mano, con la punta acolchada y atada en rojo.
  const palo = () => {
    const [hx, hy] = punta(p.pega ? 12 : -12);
    const [dx, dy] = [Math.cos(p.palo), Math.sin(p.palo)];
    const de = p.pega ? -4 : -14;
    const a = p.pega ? 20 : 19;
    const en = (l: number, w = 0): [number, number] => [
      Math.round(hx + dx * l - dy * w),
      Math.round(hy + dy * l + dx * w),
    ];
    linea(...en(de), ...en(a), [MADERA[1]!, MADERA[1]!, MADERA[3]!], 0);
    linea(...en(de, 1), ...en(a, 1), [MADERA[1]!, MADERA[1]!, MADERA[1]!], 0);
    const [x, y] = en(a + 1);
    bola(b, x, y, 3, 3, TELA);
    for (const w of [-1, 0, 1, 2]) b.set(...en(a - 3, w), ROJO[w < 1 ? 2 : 1]!);
    for (const k of [-1, 0, 1, 2])
      for (const i of [-1, 0, 1]) b.set(hx + i, hy + k, PAJA[(k + i + 4) % 4]!);
  };
  const escudo = () => {
    const [x, y] = punta(p.pega ? -12 : 12);
    bola(b, x, y + 1, 3, 5, MADERA.slice(1));
    b.set(x, y + 1, HIERRO[3]!);
    b.set(x + 1, y + 1, HIERRO[1]!);
  };
  brazo(1);
  brazo(-1);
  if (p.pega) escudo();
  else palo();
  // La tarima, las ruedas y el poste.
  linea(CX - 9, H - 7, CX + 9, H - 7, MADERA, 2);
  for (const x of [CX - 7, CX + 7]) {
    bola(b, x, H - 4, 3, 3, MADERA);
    b.set(x, H - 4, HIERRO[2]!);
    const [i, j] = p.rueda ? [1, 1] : [0, 2];
    b.set(x + i, H - 4 + j, MADERA[0]!);
    b.set(x - i, H - 4 - j, MADERA[0]!);
  }
  linea(CX, H - 8, en(8), H - 15 + bob, MADERA, 0);
  linea(CX + 1, H - 8, en(8) + 1, H - 15 + bob, [MADERA[0]!, MADERA[0]!, MADERA[1]!], 0);
  // Las pajas que asoman por debajo.
  for (let i = -5; i <= 5; i++) {
    const largo = 1 + ((i * 7 + 21) % 3);
    for (let k = 0; k < largo; k++) b.set(en(9) + i, H - 14 + k + bob, PAJA[(i + 9) % 4]!);
  }
  // El cuerpo: un saco lleno de paja, con su cuerda y una diana.
  bola(b, en(13), H - 20 + bob, 7, 7, PAJA);
  bola(b, en(13) + 1, H - 20 + bob, 4, 4, [TELA[3]!, TELA[4]!]);
  bola(b, en(13) + 1, H - 20 + bob, 2, 2, [ROJO[1]!, ROJO[2]!]);
  b.set(en(13) + 1, H - 20 + bob, TELA[4]!);
  for (let i = -5; i <= 5; i++) b.set(en(9) + i, H - 14 + bob, MADERA[i & 1 ? 2 : 1]!);
  // La cabeza: un saco con la cara cosida y un cubo por casco.
  const cx = en(26);
  const cy = H - 31 + bob;
  bola(b, cx, cy, 5, 5, TELA);
  for (let i = -4; i <= 4; i++) b.set(cx + i, cy + 5, PAJA[(i + 4) % 4]!);
  if (p.dolor) {
    for (const x of [cx, cx + 3]) for (const y of [0, 1]) b.set(x + y, cy + y, TINTA);
    b.set(cx + 1, cy, TINTA);
    b.set(cx + 4, cy, TINTA);
  } else {
    b.set(cx + 1, cy, TINTA);
    b.set(cx + 1, cy + 1, TINTA);
    b.set(cx + 4, cy, TINTA);
    b.set(cx + 4, cy + 1, TINTA);
  }
  // La boca, cosida: una raya con sus puntadas.
  for (let i = 0; i < 5; i++) b.set(cx + i, cy + 3, MADERA[0]!);
  for (const i of [0, 2, 4]) b.set(cx + i, cy + 4, TELA[0]!);
  for (let j = 0; j < 5; j++)
    for (let i = -5 + (j < 2 ? 1 : 0); i <= 5 - (j < 2 ? 1 : 0); i++)
      b.set(cx + i, cy - 7 + j, HIERRO[j === 4 ? 0 : i < -2 ? 3 : i < 2 ? 2 : 1]!);
  if (p.pega) palo();
  else escudo();
  const out = b.outlined(() => TINTA);
  // La paja que le salta al recibir.
  if (p.dolor)
    for (const [i, j, n] of [
      [-13, 20, 3],
      [-11, 27, 2],
      [-15, 25, 4],
      [9, 24, 3],
      [11, 30, 4],
      [12, 19, 2],
    ] as const) {
      out.set(CX + i, H - j, PAJA[n]!);
      out.set(CX + i + 1, H - j - 1, PAJA[n - 1]!);
    }
  return out;
}

/** Desmontado: la tarima con el poste partido, el saco del cuerpo reventado, y la cabeza con su cubo aparte. */
function caido(): PixelBuffer {
  const b = new PixelBuffer(W, H);
  const y = H - 1;
  // La paja, en un montón.
  for (let i = 0; i < 34; i++) {
    const alto = Math.max(0, Math.round(5 - Math.abs(i - 17) / 3.4));
    for (let k = 0; k <= alto; k++) b.set(14 + i, y - k, PAJA[(i * 5 + k * 3) % 4]!);
  }
  // El palo, tirado por delante.
  for (let i = 0; i < 30; i++) b.set(20 + i, y - 1 - (i >> 4), MADERA[i % 9 ? 2 : 1]!);
  bola(b, 51, y - 3, 2, 2, TELA);
  // La tarima, volcada, con sus ruedas al aire.
  for (let i = 0; i < 17; i++)
    for (let k = 0; k < 3; k++)
      b.set(6 + i, y - 3 - k - (i >> 2), MADERA[k === 2 ? 3 : 1 + (i % 7 ? 1 : 0)]!);
  bola(b, 8, y - 9, 3, 3, MADERA);
  bola(b, 20, y - 12, 3, 3, MADERA);
  b.set(8, y - 9, HIERRO[2]!);
  b.set(20, y - 12, HIERRO[2]!);
  // El cuerpo, medio vacío, con la diana de lado.
  bola(b, 32, y - 5, 8, 5, PAJA);
  bola(b, 34, y - 6, 4, 3, [TELA[3]!, TELA[4]!]);
  bola(b, 34, y - 6, 2, 1, [ROJO[1]!, ROJO[2]!]);
  // La cabeza, con el cubo tirado al lado.
  bola(b, 46, y - 4, 4, 4, TELA);
  for (const x of [45, 48]) {
    b.set(x, y - 5, TINTA);
    b.set(x + 1, y - 4, TINTA);
    b.set(x + 1, y - 5, TINTA);
    b.set(x, y - 4, TINTA);
  }
  for (let j = 0; j < 7; j++)
    for (let i = 0; i < 5; i++)
      b.set(53 + i, y - j, HIERRO[i === 0 ? 0 : j > 4 ? 3 : j > 2 ? 2 : 1]!);
  return b.outlined(() => TINTA);
}

const DE_PIE = -Math.PI / 2;
const quieto = pinta({ lean: 0, giro: 0.05, palo: DE_PIE });
const quieto2 = pinta({ lean: 0, giro: 0.12, palo: DE_PIE - 0.04, bob: 1 });
const carga = [
  pinta({ lean: -3, giro: -0.25, palo: DE_PIE - 0.35 }),
  pinta({ lean: -5, giro: -0.5, palo: DE_PIE - 0.8 }),
];
const golpe = [
  pinta({ lean: 5, giro: -0.35, palo: -0.6, pega: true }),
  pinta({ lean: 7, giro: 0.1, palo: 0.08, pega: true }),
  pinta({ lean: 3, giro: 0.3, palo: 0.4, pega: true }),
];
const dolor = pinta({ lean: -4, giro: -0.2, palo: DE_PIE - 0.25, dolor: true });

export const estafermo: FoeArt = {
  kind: 'bestia',
  what: 'estafermo',
  poses: {
    idle: quieto,
    idle2: quieto2,
    walk1: pinta({ lean: 2, giro: 0.05, palo: DE_PIE - 0.08, rueda: 1 }),
    walk2: pinta({ lean: 2, giro: 0.12, palo: DE_PIE - 0.12 }),
    windup: carga[1]!,
    strike: golpe[1]!,
    hurt: dolor,
    down: caido(),
  },
  seq: {
    idle: [quieto, quieto, quieto2, quieto2],
    windup: carga,
    strike: golpe,
    hurt: [dolor],
    down: [pinta({ lean: -7, giro: -0.5, palo: DE_PIE - 0.9, dolor: true }), caido()],
  },
  foot: CX,
  chest: 20,
  span: 26,
  big: false,
  cara: { x: CX - 14, y: H - 40, w: 28, h: 26 },
};
