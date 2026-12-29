/**
 * El muñeco de paja del entrenamiento (boceto para el visto bueno): un estafermo con ruedas, de los que
 * giran y devuelven el golpe con el saco. Mira a la derecha, con las ruedas en la última fila.
 */
import type { FoeArt } from '../../src/art/foes';
import { PixelBuffer } from '../../src/art/pixel';

const W = 60;
const H = 42;
const CX = 26;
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
  /** El saco: desde la punta de atrás (o de delante), hacia dónde cuelga (px). */
  saco: [number, number];
  /** El saco va delante. */
  pega?: boolean;
  bob?: number;
  rueda?: number;
  dolor?: boolean;
}

function pinta(p: Pose): PixelBuffer {
  const b = new PixelBuffer(W, H);
  const bola = (x: number, y: number, rx: number, ry: number, c: readonly string[]) => {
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
  };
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
  const sacoEn = p.pega ? punta(14) : punta(-13);
  const colgado: [number, number] = [sacoEn[0] + p.saco[0], sacoEn[1] + p.saco[1]];
  const saco = () => {
    linea(...sacoEn, ...colgado, [TINTA, MADERA[1]!, TELA[1]!], 0);
    bola(colgado[0], colgado[1] + 3, 4, 4, TELA);
    b.set(colgado[0], colgado[1] - 1, ROJO[1]!);
    b.set(colgado[0] + 1, colgado[1] - 1, ROJO[0]!);
  };
  if (!p.pega) saco();
  // La tarima, las ruedas y el poste.
  linea(CX - 9, H - 7, CX + 9, H - 7, MADERA, 2);
  for (const x of [CX - 7, CX + 7]) {
    bola(x, H - 4, 3, 3, MADERA);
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
  bola(en(13), H - 20 + bob, 7, 7, PAJA);
  bola(en(13) + 1, H - 20 + bob, 4, 4, [TELA[3]!, TELA[4]!]);
  bola(en(13) + 1, H - 20 + bob, 2, 2, [ROJO[1]!, ROJO[2]!]);
  b.set(en(13) + 1, H - 20 + bob, TELA[4]!);
  for (let i = -5; i <= 5; i++) b.set(en(9) + i, H - 14 + bob, MADERA[i & 1 ? 2 : 1]!);
  // El palo de los brazos, con pajas en las puntas, y el escudo (si no pega).
  linea(...punta(-13), ...punta(14), MADERA, 1);
  for (const l of [-11, -10, 11, 12]) {
    const [x, y] = punta(l);
    for (const k of [-1, 0, 1, 2]) b.set(x, y + k, PAJA[(k + l + 14) % 4]!);
  }
  if (!p.pega) {
    const [x, y] = punta(12);
    bola(x, y + 1, 3, 5, MADERA.slice(1));
    b.set(x, y + 1, HIERRO[3]!);
    b.set(x + 1, y + 1, HIERRO[1]!);
  }
  // La cabeza: un saco con la cara cosida y un cubo por casco.
  const cx = en(26);
  const cy = H - 31 + bob;
  bola(cx, cy, 5, 5, TELA);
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
  for (let i = 0; i < 5; i++) b.set(cx + i, cy + 3 + (i & 1), ROJO[0]!);
  for (let j = 0; j < 5; j++)
    for (let i = -5 + (j < 2 ? 1 : 0); i <= 5 - (j < 2 ? 1 : 0); i++)
      b.set(cx + i, cy - 7 + j, HIERRO[j === 4 ? 0 : i < -2 ? 3 : i < 2 ? 2 : 1]!);
  if (p.pega) saco();
  return b.outlined(() => TINTA);
}

/** Desmontado: el cuerpo tumbado, la cabeza y el cubo por su lado, y paja suelta. */
function caido(k: number): PixelBuffer {
  const de = pinta({ lean: 0, giro: 0.1, saco: [0, 2] });
  if (k === 0) return pinta({ lean: -7, giro: -0.5, saco: [-3, 1], dolor: true });
  const b = new PixelBuffer(W, H);
  // Tumbado hacia atrás: se gira un cuarto de vuelta.
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const c = de.get(x, y);
      if (c && y < H - 8) b.set(8 + y, H - 1 - Math.max(0, Math.min(16, x - CX + 8)), c);
    }
  for (let i = 0; i < 22; i++)
    b.set(4 + ((i * 17) % 44), H - 1 - ((i * 5) % 3), PAJA[1 + (i % 4)]!);
  return b.outlined(() => TINTA);
}

const quieto = pinta({ lean: 0, giro: 0.05, saco: [0, 2] });
const quieto2 = pinta({ lean: 0, giro: 0.12, saco: [-1, 2], bob: 1 });
const carga = [
  pinta({ lean: -3, giro: -0.25, saco: [-2, 1] }),
  pinta({ lean: -5, giro: -0.6, saco: [-4, -2] }),
];
const golpe = [
  pinta({ lean: 5, giro: -0.35, saco: [5, -2], pega: true }),
  pinta({ lean: 7, giro: 0.25, saco: [6, 2], pega: true }),
  pinta({ lean: 3, giro: 0.35, saco: [1, 4], pega: true }),
];
const dolor = pinta({ lean: -4, giro: -0.2, saco: [-3, 2], dolor: true });

export const estafermo: FoeArt = {
  kind: 'bestia',
  what: 'estafermo',
  poses: {
    idle: quieto,
    idle2: quieto2,
    walk1: pinta({ lean: 2, giro: 0.05, saco: [-2, 2], rueda: 1 }),
    walk2: pinta({ lean: 2, giro: 0.12, saco: [-3, 1] }),
    windup: carga[1]!,
    strike: golpe[1]!,
    hurt: dolor,
    down: caido(1),
  },
  seq: {
    idle: [quieto, quieto, quieto2, quieto2],
    windup: carga,
    strike: golpe,
    hurt: [dolor],
    down: [caido(0), caido(1)],
  },
  foot: CX,
  chest: 20,
  span: 26,
  big: false,
};
