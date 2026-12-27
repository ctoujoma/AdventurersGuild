/**
 * El Palomar como **torre que asoma por detrás de la taberna** (boceto, no es código del juego): su
 * cara, en corte (se ven las estancias de `torre.ts` por los huecos) o cerrada (lo que se ve al
 * alejar del todo). Cada nivel la levanta una altura; los nidos suben siempre arriba.
 */
import { P } from '../../src/art/palette';
import { PixelBuffer } from '../../src/art/pixel';
import type { RoofId } from '../../src/data/custom';
import { stoneWall } from '../../src/world/paint';
import { roofAt, wallFill } from '../../src/world/rooms/fachada';
import { veleta } from './dibujo';
import { ABAJO, ARRIBA, muestra } from './torre';

export const FORJADO = 16;
export const PISO = ABAJO.h + FORJADO;
/** El búfer: ancho, su eje, y lo que cabe por encima del alero (tejado y veleta). */
const W = 320;
const CX = W / 2;
const CIELO = 176;
const TEJADO = 132;
/** Lo que baja el fuste por detrás del tejado de la taberna. */
export const FUSTE = 120;
/** Lo que asoma la ruina de muro: un trozo de la pared de los nidos. */
export const RUINA = 62;
const GROSOR = 13;

/** Alturas que tiene: en ruinas, una (rota). */
export const alturas = (nivel: number) => Math.max(1, nivel);
/** Del alero al pie de la última planta (donde empieza el fuste). */
export const alto = (nivel: number, muro = false) =>
  nivel < 1 && muro ? RUINA : 8 + ARRIBA.h + FORJADO + (alturas(nivel) - 1) * PISO;

/** Dónde cae cada estancia respecto al pie (`y` hacia arriba, negativa) y al eje. */
export function estancias(nivel: number) {
  const n = alturas(nivel);
  return (['palNidos', 'palPosta', 'palRetos'] as const).slice(0, n).map((type, i) => {
    const { w, h } = i ? ABAJO : ARRIBA;
    const suelo = -FORJADO - (n - 1 - i) * PISO;
    return { type, x: -w / 2, y: suelo - h, w, h };
  });
}

export interface Cara {
  nivel: number;
  tejado?: RoofId;
  /** Los colores del gremio: el banderín y los pendones. */
  color: string;
  oscuro: string;
  escudo: PixelBuffer;
  /** Cerrada: como se ve de lejos. */
  cerrada?: boolean;
  /** La ruina, solo un trozo de muro (si no, la sala rota con medio tejado). */
  muro?: boolean;
  /** Lo que baja el fuste (si la torre se levanta por encima de toda la taberna, mucho más). */
  fuste?: number;
}

const PIEDRA = [P.navy, P.slate, P.steel, P.fog, P.mist];

/** Una viga de forjado, con sus cabezas. */
function viga(b: PixelBuffer, x: number, y: number, w: number, oro: boolean) {
  b.rect(x, y, w, FORJADO, P.bark);
  b.hline(x, y, w, oro ? P.gold : P.clay);
  b.hline(x, y + 1, w, P.oak);
  b.hline(x, y + 6, w, P.plum);
  b.hline(x, y + FORJADO - 2, w, P.plum);
  b.hline(x, y + FORJADO - 1, w, P.black);
  for (let k = x + 5; k < x + w - 6; k += 17) {
    b.rect(k, y + 8, 6, 5, P.rust);
    b.hline(k, y + 8, 6, P.oak);
    b.vline(k + 5, y + 8, 5, P.plum);
  }
}

/** El fuste de piedra, y las paredes de las plantas de abajo. */
function piedra(b: Lienzo, x: number, y: number, w: number, h: number, seed: string) {
  stoneWall(b, x, y, w, h, seed, { ramp: PIEDRA, bw: 13, bh: 7 });
  // Redonda: la sombra a la derecha y el filo claro a la izquierda.
  for (let yy = y; yy < y + h; yy++) {
    for (let k = 0; k < Math.min(w, 34); k++) {
      const xx = x + w - 1 - k;
      if (k < 9 || (xx + yy) % 2 === 0) b.map1(xx, yy, OSCURA);
    }
    b.set(x, yy, P.mist);
  }
}
const OSCURA = new Map<string, string>([
  [P.mist, P.fog],
  [P.fog, P.steel],
  [P.steel, P.slate],
  [P.slate, P.navy],
  [P.navy, P.black],
]);

/** El cucurucho: tres caras de teja con su limatesa, alero volado, buhardilla y veleta. */
function cucurucho(b: PixelBuffer, alero: number, c: Cara) {
  const ruina = c.nivel < 1;
  const oro = c.nivel > 2;
  const punta = alero - TEJADO;
  const medio = (y: number) => {
    const t = (y - punta) / TEJADO;
    return 2 + 112 * t ** 1.55 + (t > 0.9 ? (t - 0.9) * 60 : 0);
  };
  for (let y = ruina ? punta + 62 : punta; y < alero; y++) {
    const m = medio(y);
    for (let x = Math.round(CX - m); x <= Math.round(CX + m); x++) {
      const u = (x - CX) / m;
      if (ruina) {
        // Medio caído: el lado derecho, en los cabios.
        const roto = u > -0.15 + Math.sin(y * 0.6) * 0.09;
        if (roto && (x - CX + 200) % 19 > 2 && y % 22 > 2) continue;
        if (roto) {
          b.set(x, y, (x - CX + 200) % 19 === 0 ? P.oak : P.rust);
          continue;
        }
      }
      const fila = 6;
      let k = roofAt(
        ruina ? 'tablilla' : (c.tejado ?? 'teja'),
        x + (u > 0.4 ? 3 : 0),
        y - punta,
        fila,
      );
      if (u > 0.4) k = SOMBRA.get(k) ?? k;
      if (u < -0.4 && k === P.brick) k = (x + y) % 3 ? P.brick : P.amber;
      b.set(x, y, k);
    }
    // Las limatesas y el canto.
    for (const u of [-0.4, 0.4]) {
      const x = Math.round(CX + u * m);
      if (ruina && u > 0) continue;
      b.set(x, y, oro ? P.gold : u < 0 ? P.orange : P.amber);
      b.set(x + 1, y, P.wine);
    }
    if (!ruina) {
      b.set(Math.round(CX - m), y, P.orange);
      b.set(Math.round(CX + m), y, P.plum);
    }
  }
  // El alero, con los canecillos debajo.
  const m = Math.round(medio(alero));
  b.rect(CX - m, alero, m * 2, 3, oro ? P.gold : P.rust);
  b.hline(CX - m, alero, m * 2, oro ? P.lemon : P.clay);
  b.hline(CX - m, alero + 3, m * 2, P.black);
  for (let x = CX - m + 6; x < CX + m - 6; x += 12) {
    b.rect(x, alero + 4, 5, 4, P.oak);
    b.vline(x + 4, alero + 4, 4, P.plum);
  }
  if (ruina) return;
  // La buhardilla: por ella se ve luz, y en su viga se posa el cuervo.
  const by = alero - 22;
  b.rect(CX - 13, by - 22, 26, 25, P.rust);
  for (let x = CX - 12; x < CX + 13; x += 5) b.vline(x, by - 22, 25, P.bark);
  b.vline(CX - 13, by - 22, 25, P.clay);
  b.ellipse(CX, by - 12, 7, 7, P.black);
  b.rect(CX - 7, by - 12, 15, 14, P.black);
  b.ellipse(CX, by - 10, 5, 5, P.orange);
  b.rect(CX - 5, by - 10, 11, 12, P.orange);
  b.rect(CX - 4, by - 5, 9, 7, P.gold);
  b.vline(CX, by - 15, 17, P.bark);
  b.rect(CX - 21, by + 2, 42, 3, P.oak);
  b.hline(CX - 21, by + 2, 42, P.tan);
  b.hline(CX - 21, by + 5, 42, P.black);
  for (let k = 0; k < 13; k++) {
    const w = Math.round(k * 1.5) + 1;
    b.hline(CX - w, by - 35 + k, w * 2 + 1, k % 4 === 3 ? P.plum : k % 4 ? P.brick : P.amber);
    b.set(CX - w, by - 35 + k, oro ? P.gold : P.orange);
    b.set(CX + w, by - 35 + k, P.plum);
  }
  b.hline(CX - 20, by - 22, 41, P.black);
  // El remate.
  b.rect(CX - 3, punta - 2, 7, 5, oro ? P.gold : P.steel);
  b.hline(CX - 3, punta - 2, 7, oro ? P.lemon : P.fog);
  b.blit(veleta(true), CX - 9, punta - 21);
  if (oro)
    for (const s of [-1, 1]) {
      // Gallardetes en las puntas del alero.
      const x = CX + s * (m - 4);
      b.vline(x, alero - 34, 34, P.tan);
      b.set(x, alero - 35, P.lemon);
      for (let k = 0; k < 14; k++) {
        const g = Math.max(1, 9 - Math.round(k * 0.6));
        b.vline(
          x + s * (k + 1),
          alero - 33 + Math.round(Math.sin(k / 3) * 1.5),
          g,
          k < 2 ? c.oscuro : c.color,
        );
      }
    }
}
const SOMBRA = new Map<string, string>([
  [P.brick, P.wine],
  [P.amber, P.brick],
  [P.wine, P.plum],
  [P.slate, P.navy],
  [P.steel, P.slate],
  [P.fog, P.steel],
  [P.leaf, P.forest],
  [P.lime, P.leaf],
  [P.gold, P.amber],
  [P.orange, P.amber],
  [P.lemon, P.gold],
  [P.oak, P.rust],
  [P.rust, P.bark],
]);

/** Las tornapuntas que aguantan el piso volado. */
function tornapuntas(b: PixelBuffer, y: number, dentro: number, fuera: number, mensulas: boolean) {
  for (const s of [-1, 1])
    for (let k = 0; k < 26; k++) {
      const x = CX + s * Math.round(fuera - 3 - ((fuera - dentro - 1) * k) / 26);
      b.rect(x - 2, y + k, 5, 2, P.oak);
      b.set(x - 2, y + k, P.clay);
      b.set(x + 2, y + k, P.plum);
    }
  if (!mensulas) return;
  for (let x = CX - dentro + 8; x < CX + dentro - 8; x += 16) {
    b.rect(x, y, 8, 4, P.steel);
    b.hline(x, y, 8, P.fog);
    b.rect(x + 1, y + 4, 6, 3, P.slate);
    b.rect(x + 2, y + 7, 4, 2, P.navy);
  }
}

/** Una ventana de arco con parteluz; en `luz`, encendida. */
function ventana(b: PixelBuffer, luz: PixelBuffer, cx: number, y: number, w: number, h: number) {
  const r = w / 2;
  const en = (x: number, yy: number, m: number) =>
    yy >= y + r ? Math.abs(x) <= r + m && yy < y + h + m : Math.hypot(x, yy - y - r) <= r + m;
  for (let yy = y - 4; yy < y + h + 4; yy++)
    for (let x = -Math.ceil(r) - 4; x <= r + 4; x++)
      if (en(x, yy, 0)) {
        const barra = x === 0 || (yy - y) % 9 === 8;
        b.set(cx + x, yy, barra ? P.rust : (x + yy) % 7 === 0 ? P.slate : P.navy);
        luz.set(cx + x, yy, barra ? P.rust : yy > y + h * 0.55 ? P.gold : P.orange);
      } else if (en(x, yy, 3))
        b.set(cx + x, yy, en(x, yy, 1) ? P.slate : (yy + x) % 6 ? P.fog : P.steel);
  b.rect(cx - Math.ceil(r) - 4, y + h + 1, w + 9, 3, P.steel);
  b.hline(cx - Math.ceil(r) - 4, y + h + 1, w + 9, P.mist);
}

/** La cara de la torre: el búfer, sus ventanas encendidas y dónde cae su esquina (desde el pie). */
export function cara(c: Cara) {
  if (c.nivel < 1 && c.muro) return ruinas(c.fuste ?? FUSTE);
  const n = alturas(c.nivel);
  const fuste = c.fuste ?? FUSTE;
  const H = CIELO + alto(c.nivel) + fuste;
  const b = new Lienzo(W, H);
  const luz = new PixelBuffer(W, H);
  const ruina = c.nivel < 1;
  const oro = c.nivel > 2;
  const pie = CIELO + alto(c.nivel);
  const ma = ARRIBA.w / 2;
  const mb = ABAJO.w / 2;
  // El fuste, que se pierde por detrás de la taberna.
  const mf = mb - 2;
  piedra(b, CX - mf, pie, mf * 2, fuste, 'fuste');
  // Una saetera por planta, alternando el lado como la escalera de dentro, y una imposta entre ellas.
  for (let y = 34, i = 0; y + 24 < fuste; y += PISO, i++) {
    const x = CX + (fuste > FUSTE ? (i % 2 ? 34 : -34) : 0);
    b.rect(x - 5, pie + y - 2, 11, 26, P.fog);
    b.rect(x - 3, pie + y, 7, 22, P.black);
    b.rect(x - 6, pie + y + 22, 13, 2, P.mist);
    luz.rect(x - 3, pie + y, 7, 22, P.orange);
    if (i) {
      b.rect(CX - mf - 2, pie + y - 32, mf * 2 + 4, 4, P.steel);
      b.hline(CX - mf - 2, pie + y - 32, mf * 2 + 4, P.mist);
      b.hline(CX - mf - 2, pie + y - 28, mf * 2 + 4, P.navy);
    }
  }
  const es = estancias(c.nivel);
  // De abajo arriba: paredes y forjado de cada planta.
  [...es].reverse().forEach((e, k) => {
    const arriba = e.type === 'palNidos';
    const m = arriba ? ma : mb;
    const top = pie + e.y;
    const suelo = top + e.h;
    const vuela = arriba ? 6 : 3;
    if (arriba) {
      for (const x of [CX - m - GROSOR, CX + m])
        wallFill(b, x, top - 8, GROSOR, e.h + 8, 'nidos', 'tablas');
      for (const x of [CX - m - GROSOR, CX + m]) {
        b.vline(x, top - 8, e.h + 8, P.clay);
        b.vline(x + GROSOR - 1, top - 8, e.h + 8, P.plum);
        for (let y = top; y < suelo - 10; y += 24) {
          b.rect(x + 2, y, 9, 11, P.fog);
          b.rect(x + 2, y + 9, 9, 2, P.steel);
          b.hline(x + 2, y, 9, P.mist);
        }
      }
      b.rect(CX - m, top - 8, m * 2, 8, P.bark);
      b.hline(CX - m, top - 1, m * 2, P.black);
    } else
      for (const x of [CX - m - GROSOR, CX + m]) piedra(b, x, top, GROSOR, e.h, `${e.type}${x}`);
    if (c.cerrada && !ruina) cierra(b, luz, e, pie, c);
    viga(b, CX - m - GROSOR - vuela, suelo, (m + GROSOR + vuela) * 2, oro);
    if (arriba)
      tornapuntas(b, suelo + FORJADO, k ? mb + GROSOR : mf, ma + GROSOR, !k || !!c.cerrada);
    else if (!k)
      for (let x = CX - mb - 8; x < CX + mb + 6; x += 14) {
        b.rect(x, suelo + FORJADO, 9, 4, P.steel);
        b.hline(x, suelo + FORJADO, 9, P.fog);
        b.rect(x + 1, suelo + FORJADO + 4, 7, 3, P.slate);
      }
  });
  cucurucho(b, CIELO, c);
  // En la segunda altura, la muestra; y la polea de los envíos, colgada del piso de los nidos.
  if (n > 1) {
    const y = pie + es[1]!.y;
    b.blit(muestra(), CX + mb + GROSOR - 1, y + 22);
    const x = CX - mb - GROSOR - 26;
    b.rect(x, y - 14, 34, 4, P.oak);
    b.hline(x, y - 14, 34, P.tan);
    b.ellipse(x + 5, y - 7, 4, 4, P.slate);
    b.ellipse(x + 5, y - 7, 2, 2, P.gold);
    b.vline(x + 2, y - 6, 58, P.tan);
    b.rect(x - 7, y + 54, 19, 11, P.clay);
    for (let k = 0; k < 19; k += 3) b.vline(x - 7 + k, y + 55, 10, P.oak);
    b.hline(x - 7, y + 54, 19, P.sand);
    b.line(x + 2, y + 47, x - 6, y + 54, P.tan);
    b.line(x + 2, y + 47, x + 11, y + 54, P.tan);
    b.rect(x - 4, y + 48, 6, 6, P.red);
    b.vline(x - 1, y + 48, 6, P.gold);
    b.rect(x + 4, y + 50, 6, 4, P.leaf);
    b.vline(x + 7, y + 50, 4, P.white);
  }
  if (ruina) hiedra(b, pie, mf);
  return { buf: b as PixelBuffer, luz, x: -CX, y: -pie };
}

/** Lo de fuera de cada planta, cuando la vista está lejos y la torre se ve cerrada. */
function cierra(
  b: Lienzo,
  luz: PixelBuffer,
  e: ReturnType<typeof estancias>[number],
  pie: number,
  c: Cara,
) {
  const [x, y] = [CX + e.x, pie + e.y];
  if (e.type === 'palNidos') {
    wallFill(b, x, y - 4, e.w, e.h + 4, 'palomar', 'entramado');
    b.rect(x - GROSOR, y - 6, e.w + GROSOR * 2, 4, P.oak);
    b.hline(x - GROSOR, y - 6, e.w + GROSOR * 2, P.clay);
    // Los nidos de fuera, en cuatro repisas a cada lado del arco.
    for (const x0 of [x + 6, CX + 32])
      for (let j = 0; j < 4; j++) {
        const yy = y + 12 + j * 23;
        b.rect(x0 - 2, yy + 11, 59, 3, P.oak);
        b.hline(x0 - 2, yy + 11, 59, P.tan);
        b.hline(x0 - 2, yy + 14, 59, P.plum);
        for (let i = 0; i < 4; i++) {
          const xx = x0 + 2 + i * 14;
          b.ellipse(xx + 4, yy + 4, 4, 4, P.rust);
          b.rect(xx, yy + 4, 9, 7, P.rust);
          b.ellipse(xx + 4, yy + 5, 3, 3, P.black);
          b.rect(xx + 1, yy + 5, 7, 6, P.black);
          const k = (i * 5 + j * 3 + (x0 > CX ? 1 : 0)) % 7;
          if (k < 2) luz.rect(xx + 1, yy + 4, 7, 7, P.orange);
          if (k % 3 === 0) {
            b.rect(xx + 2, yy + 7, 4, 4, k ? P.fog : P.white);
            b.rect(xx + 4, yy + 5, 3, 3, k ? P.mist : P.white);
            b.set(xx + 7, yy + 6, P.orange);
          }
        }
      }
    // El gran arco, con su balcón.
    const h = 72;
    const y0 = y + e.h - h - 8;
    for (let yy = y0 - 5; yy < y0 + h; yy++)
      for (let k = -25; k <= 25; k++) {
        const d = yy < y0 + 20 ? Math.hypot(k, yy - y0 - 20) : Math.abs(k);
        if (d <= 20) {
          // Dentro: la pared de nidos del fondo y el farol, que alumbra desde arriba.
          const j = yy - y0;
          const f = Math.hypot(k, (j - 16) * 0.8);
          const hueco = j > 22 && Math.abs(((k + 40) % 10) - 5) < 4 && (j - 22) % 12 < 8 && j < 58;
          b.set(CX + k, yy, hueco ? P.black : j > 58 ? P.rust : P.bark);
          luz.set(
            CX + k,
            yy,
            f < 5
              ? P.lemon
              : hueco
                ? P.brick
                : f < 15
                  ? P.gold
                  : f + ((k + yy) % 2) * 4 < 30
                    ? P.orange
                    : P.amber,
          );
        } else if (d <= 25) b.set(CX + k, yy, d > 24 ? P.slate : (yy + k) % 7 ? P.fog : P.steel);
      }
    b.rect(CX - 31, y + e.h - 9, 63, 5, P.oak);
    b.hline(CX - 31, y + e.h - 9, 63, P.tan);
    b.hline(CX - 31, y + e.h - 4, 63, P.black);
    b.hline(CX - 30, y + e.h - 22, 61, P.tan);
    b.hline(CX - 30, y + e.h - 21, 61, P.rust);
    for (let k = -30; k <= 30; k += 6) b.vline(CX + k, y + e.h - 21, 13, P.oak);
    // El banderín: la paloma de la casa.
    b.rect(CX - 8, y0 - 12, 17, 15, c.oscuro);
    b.rect(CX - 7, y0 - 11, 15, 13, c.color);
    b.hline(CX - 8, y0 - 13, 17, P.gold);
    for (let k = 0; k < 6; k++) b.hline(CX - 7 + k, y0 + 2 + k, 15 - 2 * k, c.color);
    b.ellipse(CX - 1, y0 - 3, 4, 2, P.white);
    b.rect(CX + 2, y0 - 8, 3, 4, P.white);
    b.set(CX + 5, y0 - 7, P.orange);
    b.line(CX - 2, y0 - 5, CX - 5, y0 - 9, P.white);
  } else {
    piedra(b, x - 1, y, e.w + 2, e.h, e.type);
    if (e.type === 'palPosta') {
      // El ojo de buey y dos ventanas.
      const r = 17;
      const cy = y + 42;
      for (let j = -r - 4; j <= r + 4; j++)
        for (let k = -r - 4; k <= r + 4; k++) {
          const d = Math.hypot(k, j);
          const radio = !k || !j || Math.abs(k) === Math.abs(j);
          if (d <= r) {
            b.set(CX + k, cy + j, radio ? P.rust : (k + j) % 9 ? P.navy : P.slate);
            luz.set(CX + k, cy + j, radio ? P.rust : d < 9 ? P.lemon : P.gold);
          } else if (d <= r + 4)
            b.set(CX + k, cy + j, d > r + 3 ? P.navy : k + j < 0 ? P.fog : P.steel);
        }
      ventana(b, luz, CX - 55, y + 26, 18, 38);
      ventana(b, luz, CX + 55, y + 26, 18, 38);
    } else {
      ventana(b, luz, CX - 52, y + 20, 24, 48);
      ventana(b, luz, CX + 52, y + 20, 24, 48);
      // El pendón de la casa.
      b.rect(CX - 16, y + 8, 33, 3, P.gold);
      b.rect(CX - 14, y + 11, 29, 50, c.color);
      b.vline(CX - 14, y + 11, 50, c.oscuro);
      b.vline(CX + 14, y + 11, 50, c.oscuro);
      for (let k = 0; k < 14; k++)
        b.rect(CX - 14 + k, y + 61 + Math.floor(k / 2), 29 - 2 * k, 1, c.color);
      b.blit(c.escudo, CX - (c.escudo.w >> 1), y + 22);
    }
  }
}

/** Dónde queda el borde de la ruina en una `x` (desde el eje), en píxeles bajo su punto más alto. */
export function borde(x: number) {
  const m = ABAJO.w / 2 - 2;
  const h = RUINA - FORJADO;
  const k = Math.floor((x + CX) / 7);
  const cae =
    Math.abs(x + 2) < 15
      ? h - 5 + ((x + CX) % 3)
      : ((x + m) / (m * 2)) * 26 + ((k * 7919) % 11) + ((x + CX) % 7 > 4 ? 2 : 0);
  return Math.round(Math.min(h, cae));
}

/** En ruinas: lo que queda de la pared de los nidos, sin tejado, con dos cabios y la hiedra. */
function ruinas(fuste: number) {
  const pie = CIELO + RUINA;
  const b = new Lienzo(W, pie + fuste);
  const m = ABAJO.w / 2 - 2;
  piedra(b, CX - m, pie, m * 2, fuste, 'fuste');
  b.rect(CX - 5, pie + 32, 11, 26, P.fog);
  b.rect(CX - 3, pie + 34, 7, 22, P.black);
  b.rect(CX - 6, pie + 56, 13, 2, P.mist);
  viga(b, CX - m - 8, pie - FORJADO, m * 2 + 16, false);
  const y0 = pie - RUINA;
  const h = RUINA - FORJADO;
  wallFill(b, CX - m, y0, m * 2, h, 'palomar', 'entramado');
  for (const [x0, j] of [
    [CX - 74, 0],
    [CX - 74, 1],
    [CX + 20, 1],
  ] as const) {
    const yy = y0 + 6 + j * 21;
    b.rect(x0 - 2, yy + 11, 59, 3, P.oak);
    b.hline(x0 - 2, yy + 11, 59, P.clay);
    b.hline(x0 - 2, yy + 14, 59, P.plum);
    for (let i = 0; i < 4; i++) {
      const xx = x0 + 2 + i * 14;
      b.ellipse(xx + 4, yy + 4, 4, 4, P.rust);
      b.rect(xx, yy + 4, 9, 7, P.rust);
      b.ellipse(xx + 4, yy + 5, 3, 3, P.black);
      b.rect(xx + 1, yy + 5, 7, 6, P.black);
    }
  }
  // Lo caído: el perfil baja a saltos hacia la derecha, con el hueco del arco en medio.
  for (let x = CX - m; x < CX + m; x++) {
    const cae = borde(x - CX);
    for (let y = y0; y < y0 + cae; y++) b.clear(x, y);
    if (cae < h) {
      b.set(x, y0 + cae, P.mist);
      b.set(x, y0 + cae + 1, P.fog);
    }
  }
  // Un poste de esquina entero y dos cabios que aguantan.
  b.rect(CX - m - 6, y0 - 4, 7, h + 4, P.rust);
  b.vline(CX - m - 6, y0 - 4, h + 4, P.clay);
  b.vline(CX - m, y0 - 4, h + 4, P.plum);
  for (const d of [0, 1, 2])
    b.line(CX - m - 3, y0 - 3 + d, CX - m + 34, y0 - 25 + d, [P.clay, P.oak, P.bark][d]!);
  b.vline(CX - m + 26, y0 - 18, 26, P.rust);
  b.vline(CX - m + 27, y0 - 18, 26, P.bark);
  hiedra(b, pie - 30, m);
  return { buf: b as PixelBuffer, luz: new PixelBuffer(W, pie + fuste), x: -CX, y: -pie };
}

/** En ruinas, la hiedra sube por la piedra. */
function hiedra(b: PixelBuffer, pie: number, m: number) {
  for (let i = 0; i < 260; i++) {
    const s = i % 2 ? 1 : -1;
    const y = pie + ((i * 37) % 110);
    const x = CX + s * (m - ((i * 13) % (14 + ((y - pie) >> 2))));
    b.rect(x, y, 2, 2, [P.forest, P.leaf, P.deep][i % 3]!);
  }
}

/** Un búfer que sabe cambiar un color por otro en un punto (la sombra). */
class Lienzo extends PixelBuffer {
  map1(x: number, y: number, m: Map<string, string>) {
    const c = this.get(x, y);
    for (const [a, z] of m)
      if (rgb(a) === c) {
        this.set(x, y, z);
        return;
      }
  }
}
const nums = new Map<string, number>();
const rgb = (c: string) => {
  let n = nums.get(c);
  if (n === undefined) {
    const p = new PixelBuffer(1, 1);
    p.set(0, 0, c);
    nums.set(c, (n = p.get(0, 0)));
  }
  return n;
};
