/**
 * Boceto de El Palomar (no es código del juego): el dibujo de la sala en sus tres sitios posibles,
 * con los pinceles y la paleta del juego. Lo usan `juego.ts` (que lo mete en la escena de verdad
 * para las capturas) y `pagina.ts` (que pone encima las palomas vivas).
 */
import { P, darker } from '../../src/art/palette';
import { PixelBuffer, alpha, bayer } from '../../src/art/pixel';
import { cobweb, planksV, stoneWall } from '../../src/world/paint';
import * as Prop from '../../src/world/props';
import { roofAt } from '../../src/world/rooms/fachada';
import type { RoofId } from '../../src/data/custom';

export interface Hueco {
  x: number;
  y: number;
}
/** El hueco de un nido: 7 × 8, con su repisa y su chapa debajo. */
export const HUECO = { w: 7, h: 8, paso: 8, alto: 12 };

// ---------- (a) En el tejado: un hastial lleno de nidos ----------

/** Filas de 4, 6, 8, 10 y 12: cuarenta justos, el máximo de amigos. */
export const FILAS = [4, 6, 8, 10, 12];
export const TEJADO = { w: 130, h: 168, cx: 65, y0: 46, suelo: 108 };
const media = (y: number) => 17 + ((y - TEJADO.y0) * 2) / 3;

/** Los 40 huecos, del centro de abajo hacia fuera: así los primeros amigos quedan juntos. */
export function huecosTejado(): Hueco[] {
  const out: (Hueco & { d: number })[] = [];
  FILAS.forEach((n, k) => {
    for (let i = 0; i < n; i++) {
      const x = TEJADO.cx - (n * HUECO.paso) / 2 + i * HUECO.paso + 1;
      const y = TEJADO.y0 + k * HUECO.alto + 1;
      const dx = (x + 3 - TEJADO.cx) / 9;
      const dy = (y - (TEJADO.y0 + 2 * HUECO.alto)) / 12;
      out.push({ x, y, d: dx * dx + dy * dy * 1.3 });
    }
  });
  return out.sort((a, b) => a.d - b.d).map(({ x, y }) => ({ x, y }));
}

/** Un hueco vacío: arco, fondo oscuro, paja, repisa y chapa sin nombre. */
export function hueco(
  b: PixelBuffer,
  x: number,
  y: number,
  marco: string,
  claro: string,
  roto = 0,
) {
  b.rect(x, y, 7, 8, P.black);
  b.set(x, y, marco);
  b.set(x + 6, y, marco);
  b.hline(x + 1, y, 5, P.plum);
  b.vline(x + 6, y + 1, 7, P.ebony);
  if (roto < 2) {
    // La paja del fondo.
    b.hline(x + 1, y + 7, 5, P.rust);
    b.set(x + 1 + ((x * 7) % 3), y + 7, P.amber);
    b.set(x + 4, y + 7, P.clay);
  }
  // La repisa, con su sombra, y la chapa.
  if (roto) {
    if ((x + y) % 3) b.hline(x + (x % 3), y + 8, 4, marco);
    return;
  }
  b.hline(x - 1, y + 8, 9, claro);
  b.hline(x - 1, y + 9, 9, darker(marco));
  b.rect(x + 2, y + 9, 3, 2, darker(marco));
}

/** El fondo de un nido con su paloma despierta: el candil encendido, de arriba abajo. */
export const CANDIL = [P.orange, P.gold, P.gold, P.lemon, P.gold, P.gold, P.orange, P.rust];

/** Un nido con su paloma: encendido si el amigo está jugando, y la chapa con su color. */
export function anida(
  b: PixelBuffer,
  { x, y }: Hueco,
  ave: PixelBuffer,
  despierta: boolean,
  color: string,
) {
  if (despierta) CANDIL.forEach((c, j) => b.hline(x + (j ? 0 : 1), y + j, j ? 7 : 5, c));
  b.blit(ave, x, y + 1);
  b.rect(x + 2, y + 9, 3, 2, color);
}

/** La paloma de la veleta. */
export function veleta(oro: boolean): PixelBuffer {
  const [a, c, d] = oro ? [P.lemon, P.gold, P.orange] : [P.steel, P.slate, P.navy];
  return Prop.piece(
    19,
    20,
    (p) => {
      p.vline(9, 6, 14, d!);
      p.hline(3, 11, 13, c!);
      p.set(3, 10, c!);
      p.set(3, 12, c!);
      p.poly(
        [
          [16, 9],
          [18, 11],
          [16, 13],
        ],
        c!,
      );
      // La paloma, con las alas en alto.
      p.hline(4, 6, 9, c!);
      p.hline(6, 7, 6, d!);
      p.rect(11, 3, 3, 3, c!);
      p.set(14, 4, P.orange);
      p.hline(2, 5, 3, c!);
      p.line(8, 5, 6, 1, a!);
      p.line(9, 5, 7, 0, a!);
      p.line(10, 5, 8, 1, c!);
      p.hline(6, 5, 6, a!);
    },
    'black',
  );
}

export interface Aspecto {
  nivel: number;
  escudo: PixelBuffer;
  color: string;
  oscuro: string;
  tejado?: RoofId;
}

export function palomarTejado({ nivel, escudo, color, oscuro, tejado }: Aspecto): PixelBuffer {
  const { w, h, cx, suelo } = TEJADO;
  const b = new PixelBuffer(w, h);
  const ruina = nivel <= 0;
  const cal = nivel >= 2;
  const marco = cal ? P.tan : P.oak;
  const claro = cal ? P.white : P.tan;
  const roof: RoofId = nivel >= 2 ? (tejado ?? 'teja') : 'tablilla';

  // Las patas: apoyan en la cumbrera; lo de abajo lo tapa el hastial de la casa.
  for (const x of [cx - 50, cx - 18, cx + 14, cx + 46]) {
    b.rect(x, suelo + 6, 5, h - suelo - 6, P.bark);
    b.vline(x, suelo + 6, h - suelo - 6, P.rust);
    b.vline(x + 4, suelo + 6, h - suelo - 6, P.plum);
  }
  for (const [x, s] of [
    [cx - 45, 1],
    [cx + 19, 1],
    [cx - 13, 1],
  ] as const) {
    b.line(x, suelo + 7, x + 26 * s, suelo + 34, P.bark);
    b.line(x + 1, suelo + 7, x + 27 * s, suelo + 34, P.plum);
  }

  // La pared, de tablas o encalada.
  const pared = new PixelBuffer(w, h);
  if (cal) {
    planksV(pared, 0, 0, w, h, 'palomar-cal', [P.clay, P.skin, P.sand, P.sand], 8);
    pared.map((c, x, y) => {
      if (!alpha(c)) return c;
      const n = (Math.imul(x * 73 + y * 151, 2654435761) >>> 0) % 100;
      return n < 3 ? 0xffffffff : c;
    });
  } else
    planksV(
      pared,
      0,
      0,
      w,
      h,
      'palomar',
      ruina ? [P.plum, P.bark, P.bark, P.rust] : [P.bark, P.rust, P.oak, P.clay],
      8,
    );
  for (let y = 24; y < suelo; y++) {
    const m = media(y);
    if (m <= 0) continue;
    for (let x = Math.ceil(cx - m); x < Math.floor(cx + m); x++)
      b.data[y * w + x] = pared.data[y * w + x]!;
  }

  // Los nidos.
  const hs = huecosTejado();
  hs.forEach(({ x, y }, i) => {
    const roto = ruina ? [0, 1, 1, 2, 1, 2, 2][(i * 5 + 1) % 7]! : 0;
    hueco(b, x, y, ruina ? P.rust : marco, ruina ? P.oak : claro, i === 0 ? 0 : roto);
  });

  // La sombra del alero sobre la pared.
  for (let y = 24; y < suelo; y++) {
    const m = media(y);
    for (let d = 0; d < 4; d++) {
      for (const x of [Math.ceil(cx - m) + d, Math.floor(cx + m) - 1 - d]) {
        if (d < 2 || bayer(x, y) > 0.5) {
          const c = b.get(x, y);
          if (alpha(c)) b.set(x, y, d < 1 ? P.plum : cal ? P.skinS : P.bark);
        }
      }
    }
  }

  // El escudo del gremio, en lo alto, con su marco redondo.
  if (!ruina) {
    b.ellipse(cx, 37, 8.5, 8.5, P.black);
    b.ellipse(cx, 37, 7.5, 7.5, cal ? P.gold : P.clay);
    b.ellipse(cx, 37, 6, 6, P.plum);
    b.blit(escudo, cx - Math.floor(escudo.w / 2), 37 - Math.floor(escudo.h / 2));
  } else {
    b.ellipse(cx, 37, 6, 6, P.black);
    b.line(cx - 7, 33, cx + 6, 42, P.oak);
    b.line(cx - 7, 34, cx + 6, 43, P.bark);
  }

  // El tejado: dos faldones de canto, con sus hiladas escalonadas.
  for (let y = 18; y <= suelo + 3; y++) {
    const m = media(y);
    const f = y % 5;
    const vuelo = f === 4 ? 1 : 0;
    for (const s of [-1, 1] as const) {
      const x0 = s < 0 ? Math.ceil(cx - m) - 6 - vuelo : Math.floor(cx + m);
      const ancho = 6 + vuelo;
      if (ruina && s > 0 && y > 58 && y < 76) continue;
      if (ruina && s < 0 && y > 34 && y < 42) continue;
      for (let i = 0; i < ancho; i++) {
        const x = x0 + i;
        const borde = s < 0 ? i === 0 : i === ancho - 1;
        let c = roofAt(ruina ? 'tablilla' : roof, x + y, y, 5);
        if (s > 0 && !borde) c = darker(c);
        if (ruina) c = darker(c);
        if (m < 0 && Math.abs(x - cx) > m + 7) continue;
        b.set(x, y, borde ? P.black : c);
      }
      if (f === 4) b.hline(x0, y, ancho, P.plum);
    }
  }
  // La cumbrera y la veleta.
  b.poly(
    [
      [cx, 14],
      [cx + 9, 27],
      [cx - 9, 27],
    ],
    ruina ? P.bark : cal ? P.brick : P.rust,
  );
  b.line(cx - 1, 16, cx - 8, 26, ruina ? P.rust : cal ? P.amber : P.oak);
  b.rect(cx - 5, 17, 10, 4, ruina ? P.bark : cal ? P.amber : P.oak);
  b.hline(cx - 5, 17, 10, ruina ? P.rust : cal ? P.gold : P.clay);
  b.hline(cx - 6, 21, 12, P.black);
  if (nivel >= 1) b.blit(veleta(nivel >= 2), cx - 10, -2);
  else b.vline(cx, 9, 8, P.slate);

  // La tabla de vuelo, donde se posan.
  b.rect(0, suelo, w, 6, ruina ? P.rust : P.oak);
  b.hline(0, suelo, w, ruina ? P.oak : P.tan);
  b.hline(0, suelo + 1, w, ruina ? P.rust : P.clay);
  b.hline(0, suelo + 5, w, P.plum);
  for (let x = 13; x < w; x += 17) b.vline(x, suelo + 1, 4, P.bark);
  if (cal) {
    // Un galón del color del gremio, con sus picos.
    for (let x = 2; x < w - 2; x++) {
      const k = x % 8;
      const d = k < 4 ? k : 7 - k;
      b.vline(x, suelo + 5, 1 + d, x % 16 < 8 ? color : oscuro);
    }
    b.hline(0, suelo + 5, w, P.plum);
  }
  if (!ruina) {
    // Los faroles, colgados de las puntas del alero.
    const f = Prop.lanternBody();
    b.blit(f, 3, suelo - 13);
    if (nivel >= 2) b.blit(f, w - 3 - f.w, suelo - 13);
  }
  if (nivel >= 3) {
    // Lujo: filo de oro en los aleros, jardineras colgadas de la tabla y dos gallardetes.
    for (let y = 22; y < suelo - 14; y++) {
      const m = media(y);
      if (y % 5 !== 4) {
        b.set(Math.ceil(cx - m) - 1, y, P.gold);
        b.set(Math.floor(cx + m), y, P.gold);
      }
    }
    for (const x0 of [9, 51, 93]) {
      b.rect(x0, suelo + 4, 28, 5, P.rust);
      b.hline(x0, suelo + 4, 28, P.clay);
      b.hline(x0, suelo + 8, 28, P.plum);
      for (let i = 0; i < 28; i++) {
        const alto = 1 + ((i * 7) % 3);
        b.vline(x0 + i, suelo + 4 - alto, alto, i % 2 ? P.leaf : P.forest);
        if (i % 3 === 1)
          b.set(x0 + i, suelo + 3 - alto, [P.red, P.lemon, P.coral, P.white][i % 4]!);
        if (i % 5 === 2) b.vline(x0 + i, suelo + 5, 3 + (i % 3), P.leaf);
      }
    }
  }
  if (ruina) {
    cobweb(b, cx - 34, 74, 9, 1);
    cobweb(b, cx + 30, 92, 8, -1);
    // Tablas clavadas de cualquier manera.
    for (const [x, y, x1, y1] of [
      [cx - 30, 84, cx + 4, 94],
      [cx + 6, 66, cx + 32, 60],
    ] as const) {
      for (let d = 0; d < 4; d++)
        b.line(x, y + d, x1, y1 + d, d === 0 ? P.clay : d === 3 ? P.plum : P.oak);
    }
  }
  return b;
}

// ---------- (b) Una sala más: la pared del fondo, a escala BACK ----------

/** Los huecos en la pared del fondo de una sala de un hueco (sin tapar la ventana). */
export function huecosSala(bw: number, bh: number): Hueco[] {
  const out: Hueco[] = [];
  const win = Math.round(bw * 0.7);
  for (let k = 0; k < 4; k++)
    for (let i = 0; i < Math.floor((bw - 6) / HUECO.paso); i++) {
      const x = 4 + i * HUECO.paso;
      const y = 6 + k * HUECO.alto;
      if (x + 8 > win - 13 && x < win + 13 && y < 42) continue;
      out.push({ x, y });
    }
  return out.filter((h) => h.y + 12 < bh - 8);
}

export function paredSala(b: PixelBuffer): void {
  for (const { x, y } of huecosSala(b.w, b.h)) {
    b.rect(x - 1, y - 1, 9, 12, P.oak);
    b.hline(x - 1, y - 1, 9, P.clay);
    hueco(b, x, y, P.oak, P.tan);
  }
}

/** El saco de grano y el atril de las cartas. */
export function saco(): PixelBuffer {
  return Prop.piece(18, 17, (p) => {
    p.ellipse(9, 11, 8, 6, P.tan);
    p.ellipse(8, 10, 6, 4.5, P.sand);
    p.rect(3, 3, 11, 5, P.tan);
    p.hline(3, 3, 11, P.sand);
    p.ellipse(8.5, 3.5, 5, 2, P.gold);
    p.set(6, 3, P.lemon);
    p.set(10, 3, P.lemon);
    p.hline(5, 12, 7, P.clay);
    p.set(15, 16, P.gold);
    p.set(17, 16, P.gold);
  });
}
export function casillero(color: string): PixelBuffer {
  return Prop.piece(30, 34, (p) => {
    // La mesa de la posta: casillas con cartas, tablero inclinado y tintero.
    p.rect(2, 0, 26, 15, P.rust);
    p.hline(2, 0, 26, P.clay);
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 4; i++) {
        const [x, y] = [4 + i * 6, 2 + j * 6];
        p.rect(x, y, 5, 5, P.black);
        if ((i * 3 + j * 5) % 4) {
          p.rect(x + 1, y + 2, 3, 3, P.sand);
          p.set(x + 2, y + 3, (i + j) % 2 ? P.red : color);
        }
      }
    p.poly(
      [
        [0, 20],
        [3, 15],
        [27, 15],
        [30, 20],
      ],
      P.oak,
    );
    p.hline(0, 20, 30, P.tan);
    p.rect(8, 16, 7, 3, P.sand);
    p.hline(9, 17, 5, P.steel);
    p.rect(20, 14, 3, 3, P.navy);
    p.line(22, 13, 25, 8, P.white);
    p.rect(1, 21, 28, 3, P.rust);
    p.rect(3, 24, 3, 10, P.bark);
    p.rect(24, 24, 3, 10, P.bark);
  });
}

// ---------- (c) Aparte: un torreón de piedra en el terreno ----------

export const TORREON = { w: 78, h: 132, cx: 39 };
export function huecosTorreon(): Hueco[] {
  const out: Hueco[] = [];
  for (let k = 0; k < 5; k++)
    for (let i = 0; i < 5; i++) out.push({ x: TORREON.cx - 20 + i * 8 + 1, y: 42 + k * 13 });
  return out.filter((_, i) => i !== 22).sort((a, b) => a.y - b.y);
}
export function torreon(tejado: RoofId = 'teja'): PixelBuffer {
  const { w, h, cx } = TORREON;
  return Prop.piece(w, h, (b) => {
    const cuerpo = new PixelBuffer(w, h);
    stoneWall(cuerpo, 0, 34, w, h - 34, 'torreon', {
      ramp: [P.slate, P.steel, P.fog, P.mist, P.white],
      bw: 9,
      bh: 6,
      moss: 18,
    });
    for (let y = 36; y < h; y++) {
      const m = 25 + (y > h - 14 ? (y - h + 14) * 0.3 : 0);
      for (let x = Math.round(cx - m); x < cx + m; x++) {
        const c = cuerpo.get(x, y);
        b.set(x, y, c);
        // Redondo: la sombra, a la derecha.
        const u = (x - cx) / m;
        if (u > 0.55 && (u > 0.8 || bayer(x, y) < (u - 0.55) * 4)) b.set(x, y, P.steel);
        if (u > 0.9) b.set(x, y, P.slate);
      }
    }
    for (const q of huecosTorreon()) hueco(b, q.x, q.y, P.steel, P.white);
    // La cornisa y el tejado de cono.
    b.rect(cx - 28, 34, 56, 3, P.oak);
    b.hline(cx - 28, 34, 56, P.tan);
    for (let y = 4; y < 34; y++) {
      const m = (y - 3) * 1.05;
      for (let x = Math.round(cx - m); x < cx + m; x++) {
        let c = roofAt(tejado, x, y, 5);
        const u = (x - cx) / m;
        if (u > 0.35) c = darker(c);
        b.set(x, y, c);
      }
    }
    b.vline(cx, 0, 5, P.gold);
    // La puerta.
    b.rect(cx - 6, h - 20, 12, 20, P.black);
    b.rect(cx - 5, h - 18, 10, 18, P.rust);
    b.vline(cx - 2, h - 18, 18, P.bark);
    b.vline(cx + 2, h - 18, 18, P.bark);
    b.hline(cx - 5, h - 12, 10, P.slate);
    b.set(cx + 3, h - 9, P.gold);
  });
}
