/**
 * El Palomar como **torre que asoma por detrás de la taberna** (boceto, no es código del juego), en
 * 3D de verdad: cada pieza es un dibujo plano (`tex`) y la forma en la que se dobla (`en`), un
 * cilindro, un cono o un disco. La perspectiva la pone la cámara: desde abajo se ve la panza de los
 * pisos y del alero; desde arriba, los suelos. En corte, por los huecos se ven las estancias de
 * `torre.ts`; cerrada es como se ve al alejar del todo. Cada nivel la levanta una altura.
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
/** Lo que se levanta el pie por encima del tejado de su escalera: media sala y un poco. */
export const LEVANTA = 8 + PISO / 2;
const TEJADO = 132;
/** Lo que baja el fuste por detrás del tejado de la taberna. */
export const FUSTE = 120;
/** Lo que se abomba la pared por dentro, y lo que hay de ahí al muro de fuera. */
export const BARRIGA = 12;
const GROSOR = BARRIGA + 7;
/**
 * La planta de la torre, una sola para todo (muros, pisos, alero, tejado y fuste): por delante del
 * corte sale poco, en redondo (`HONDA`); por detrás llega más allá del fondo de las estancias
 * (`ATRAS`) y las esquinas de estas caben dentro. Respecto al ancho.
 */
export const HONDA = 0.2;
/**
 * La cámara del juego está muy cerca y a algo tan alto lo deforma mucho. El punto de fuga es el de todo
 * el edificio; lo que se hace es aplastar la torre entera hacia el corte: menos hondo, menos forzado.
 */
export const APLASTA = 0.65;
const ATRAS = 0.75;
/** El costado, de la jamba hacia atrás hasta pasada la esquina, a pasos iguales (para un radio de 1). */
const COSTADO = (() => {
  const p = Array.from({ length: 400 }, (_, i) => {
    const k = (i / 399) * 1.2;
    return [Math.sqrt(Math.cos(k)), ATRAS * Math.sqrt(Math.sin(k)), 0] as [number, number, number];
  });
  p.forEach((q, i) => {
    if (i) q[2] = p[i - 1]![2] + Math.hypot(q[0] - p[i - 1]![0], q[1] - p[i - 1]![1]);
  });
  return p;
})();
const LARGO = COSTADO.at(-1)![2];
/** Lo que vuela el alero desde el eje, y el piso de cada estancia. */
export const ALERO = 130;
export const vuelo = (i: number) => (i ? ABAJO.w / 2 + GROSOR + 3 : ARRIBA.w / 2 + GROSOR + 6);
/** Hasta dónde da la vuelta: media por delante y los dos costados. */
const VUELTA = Math.PI / 2 + LARGO;
/** El punto de la planta a `r` del eje: de 0 (delante) a `VUELTA`, a cada lado. */
function planta(r: number, a: number): [number, number] {
  const lado = Math.abs(a) - Math.PI / 2;
  if (lado <= 0) return [r * Math.sin(a), -r * HONDA * Math.cos(a)];
  const q = COSTADO.find((o) => o[2] >= lado - 1e-6) ?? COSTADO.at(-1)!;
  return [Math.sign(a) * r * q[0], r * q[1]];
}

/** Alturas que tiene: en ruinas, una (rota). */
export const alturas = (nivel: number) => Math.max(1, nivel);
/** Del alero al pie de la última planta (donde empieza el fuste). */
export const alto = (nivel: number) => 8 + ARRIBA.h + FORJADO + (alturas(nivel) - 1) * PISO;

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

/** Un punto de la torre: respecto a su eje y su pie (`y` hacia abajo, `z` hacia el fondo). */
export type Punto3 = [number, number, number];
/** Una pieza: su dibujo y dónde cae cada punto suyo (`s` de izquierda a derecha, `t` de arriba abajo). */
export interface Pieza {
  tex: PixelBuffer;
  /** Lo que se enciende de noche. */
  luz?: PixelBuffer;
  en: (s: number, t: number) => Punto3;
  /** En cuántos trozos se dobla. */
  cols: number;
  filas: number;
}

/** El lienzo de lo que da la vuelta a la torre a `r` del eje. */
const plano = (r: number, h: number) => new PixelBuffer(Math.ceil(2 * VUELTA * r), h);
const sillares = (r: number, h: number, seed: string) => {
  const b = plano(r, h);
  stoneWall(b, 0, 0, b.w, h, seed, { ramp: PIEDRA, bw: 13, bh: 7 });
  return b;
};
/** Cuánta sombra le toca: la luz viene de la izquierda y la vuelta de la derecha queda oscura. */
const penumbra = (a: number, x: number, y: number) => {
  const lado = Math.max(0, Math.abs(a) - Math.PI / 2) / LARGO;
  const u = lado ? Math.sign(a) : Math.sin(a);
  const k = (u > 0 ? (u - 0.3) * 2.9 : (-u - 0.8) * 5) + lado * 1.2;
  const trama = [0.2, 0.7, 0.95, 0.45][(x & 1) + (y & 1) * 2]!;
  return Math.max(0, Math.min(3, Math.floor(k + 1 - trama)));
};
const sombrea = (b: PixelBuffer, [a0, a1]: readonly [number, number]) => {
  for (let x = 0; x < b.w; x++) {
    const a = a0 + ((x + 0.5) / b.w) * (a1 - a0);
    for (let y = 0; y < b.h; y++) {
      let c = b.data[y * b.w + x]!;
      for (let k = penumbra(a, x, y); k > 0; k--) c = OSCURO.get(c) ?? c;
      b.data[y * b.w + x] = c;
    }
  }
  return b;
};
/**
 * Lo que rodea la torre (o, con otro radio abajo, un cono) de `y` hacia abajo. `tramo`: qué parte de la vuelta.
 */
const cilindro = (
  tex: PixelBuffer,
  y: number,
  radio: (t: number) => number,
  {
    luz,
    filas = 1,
    tramo = [-VUELTA, VUELTA],
  }: {
    luz?: PixelBuffer;
    filas?: number;
    tramo?: readonly [number, number];
  } = {},
): Pieza => ({
  tex: sombrea(tex, tramo),
  luz,
  cols: Math.ceil((tramo[1] - tramo[0]) * 16),
  filas,
  en: (s, t) => {
    const r = radio(t);
    const [x, z] = planta(r, tramo[0] + s * (tramo[1] - tramo[0]));
    return [x, y + t * tex.h, z];
  },
});
/** Un piso con la planta de la torre, visto por debajo (o por encima): tablas de delante atrás. */
const plancha = (y: number, r: number, dibuja: (b: PixelBuffer) => void): Pieza => {
  const tex = new PixelBuffer(2 * r, Math.round(r * (HONDA + ATRAS)));
  dibuja(tex);
  return {
    tex,
    cols: 48,
    filas: 1,
    en: (s, t) => {
      const x = (s - 0.5) * 2;
      const delante = -HONDA * Math.sqrt(Math.max(0, 1 - x * x));
      const detras = ATRAS * Math.max(0, 1 - x ** 4) ** 0.25;
      return [r * x, y, r * (delante + (detras - delante) * t)];
    },
  };
};
const tablas = (a: string, b: string, viga?: string) => (p: PixelBuffer) => {
  for (let x = 0; x < p.w; x++) {
    const k = (x + 5) % 17;
    p.vline(x, 0, p.h, viga && k < 6 ? (k === 5 ? P.black : viga) : k % 9 === 8 ? b : a);
  }
};
/** Un dibujo plano, de pie, con el eje de su base en (`x`, `y`). */
const lamina = (tex: PixelBuffer, x: number, y: number, z: number): Pieza => ({
  tex,
  cols: 1,
  filas: 1,
  en: (s, t) => [x + (s - 0.5) * tex.w, y - (1 - t) * tex.h, z],
});

/** El cucurucho: un cono de teja, con el alero volado, buhardilla y veleta. */
function cucurucho(y: number, c: Cara): Pieza[] {
  const ruina = c.nivel < 1;
  const oro = c.nivel > 2;
  const medio = (t: number) => 2 + 120 * t ** 1.55 + (t > 0.9 ? (t - 0.9) * 80 : 0);
  const M = medio(1);
  const v0 = ruina ? 62 : 0;
  const alto = TEJADO - v0;
  const radio = (t: number) => medio((v0 + t * alto) / TEJADO);
  const b = plano(M, alto);
  for (let j = 0; j < alto; j++) {
    const m = radio((j + 0.5) / alto);
    for (let x = 0; x < b.w; x++) {
      const a = ((x + 0.5) / b.w - 0.5) * 2 * VUELTA;
      if (ruina && a > -0.15 + Math.sin((v0 + j) * 0.6) * 0.09) {
        // Medio caído: el lado derecho, en los cabios.
        const cabio = Math.abs((((a + 9) * 6) % 1) - 0.5) * m < 9;
        if (cabio || (v0 + j) % 22 < 3) b.set(x, j, cabio ? P.oak : P.rust);
        continue;
      }
      const nervio = [-2.1, -1.55, -0.95, -0.32, 0.32, 0.95, 1.55, 2.1].some(
        (g) => Math.abs(a - g) * m < 0.7,
      );
      b.set(
        x,
        j,
        oro && nervio
          ? P.gold
          : roofAt(ruina ? 'tablilla' : (c.tejado ?? 'teja'), Math.round(a * m) + 400, v0 + j, 6),
      );
    }
  }
  const out = [cilindro(b, y - alto, radio, { filas: 24 })];
  // El alero, con los canecillos, y su panza: los cabios, que solo se ven desde abajo.
  const canto = plano(M, 8);
  canto.rect(0, 0, canto.w, 8, P.bark);
  for (let x = 4; x < canto.w; x += 12) canto.rect(x, 4, 6, 4, P.oak);
  canto.rect(0, 0, canto.w, 3, oro ? P.gold : P.rust);
  canto.hline(0, 0, canto.w, oro ? P.lemon : P.clay);
  canto.hline(0, 3, canto.w, P.black);
  out.push(cilindro(canto, y, () => M));
  // (Un pelo por encima del techo de la estancia, que es el que se ve en corte.)
  out.push(
    plancha(y + 7.6, Math.round(M), (p) => {
      tablas(P.bark, P.plum, P.rust)(p);
      // (Abierto por el centro de detrás: si no, asoma por el arco.)
      for (let x = 0; x < p.w; x++) {
        const centro = Math.abs(x - p.w / 2) < M * 0.6;
        for (let j = 0; j < p.h; j++)
          if ((!c.cerrada && centro && j > p.h * 0.7) || (ruina && x > M - 8)) p.clear(x, j);
      }
    }),
  );
  if (ruina) return out;
  // La buhardilla: por ella se ve luz, y en su viga se posa el cuervo.
  const d = new PixelBuffer(44, 42);
  const [X, by] = [22, 36];
  d.rect(X - 13, by - 22, 26, 25, P.rust);
  for (let x = X - 12; x < X + 13; x += 5) d.vline(x, by - 22, 25, P.bark);
  d.vline(X - 13, by - 22, 25, P.clay);
  d.ellipse(X, by - 12, 7, 7, P.black);
  d.rect(X - 7, by - 12, 15, 14, P.black);
  d.ellipse(X, by - 10, 5, 5, P.orange);
  d.rect(X - 5, by - 10, 11, 12, P.orange);
  d.rect(X - 4, by - 5, 9, 7, P.gold);
  d.vline(X, by - 15, 17, P.bark);
  d.rect(X - 21, by + 2, 42, 3, P.oak);
  d.hline(X - 21, by + 2, 42, P.tan);
  d.hline(X - 21, by + 5, 42, P.black);
  for (let k = 0; k < 13; k++) {
    const w = Math.round(k * 1.5) + 1;
    d.hline(X - w, by - 35 + k, w * 2 + 1, k % 4 === 3 ? P.plum : k % 4 ? P.brick : P.amber);
    d.set(X - w, by - 35 + k, oro ? P.gold : P.orange);
    d.set(X + w, by - 35 + k, P.plum);
  }
  d.hline(X - 20, by - 22, 41, P.black);
  const hondo = (sube: number) => {
    const r = medio(1 - sube / TEJADO);
    return -r * HONDA - 1;
  };
  out.push(lamina(d, 0, y - 24, hondo(24)));
  // El remate.
  const punta = y - TEJADO;
  const v = new PixelBuffer(24, 32);
  v.rect(9, 19, 7, 5, oro ? P.gold : P.steel);
  v.hline(9, 19, 7, oro ? P.lemon : P.fog);
  v.blit(veleta(true), 3, 0);
  out.push(lamina(v.crop(0, 0, 24, 24), 0, punta + 3, 0));
  if (oro)
    for (const s of [-1, 1]) {
      // Gallardetes en las puntas del alero.
      const g = new PixelBuffer(17, 36);
      g.vline(1, 1, 35, P.tan);
      g.set(1, 0, P.lemon);
      for (let k = 0; k < 14; k++)
        g.vline(
          2 + k,
          2 + Math.round(Math.sin(k / 3) * 1.5),
          Math.max(1, 9 - Math.round(k * 0.6)),
          k < 2 ? c.oscuro : c.color,
        );
      const p = new PixelBuffer(17, 36);
      p.blit(g, 0, 0, s < 0);
      out.push(lamina(p, s * (M - 4 + 7), y, 0));
    }
  return out;
}
const SOMBRA = new Map<string, string>([
  [P.white, P.mist],
  [P.mist, P.fog],
  [P.fog, P.steel],
  [P.steel, P.slate],
  [P.slate, P.navy],
  [P.navy, P.black],
  [P.sand, P.tan],
  [P.tan, P.clay],
  [P.skin, P.skinS],
  [P.skinS, P.clay],
  [P.clay, P.oak],
  [P.oak, P.rust],
  [P.rust, P.bark],
  [P.bark, P.plum],
  [P.plum, P.black],
  [P.lemon, P.gold],
  [P.gold, P.amber],
  [P.orange, P.amber],
  [P.amber, P.brick],
  [P.brick, P.wine],
  [P.red, P.wine],
  [P.wine, P.plum],
  [P.lime, P.leaf],
  [P.leaf, P.forest],
  [P.forest, P.deep],
]);

/** Las tornapuntas que aguantan un piso volado, todo alrededor: de la pared al borde del piso. */
function tornapuntas(y: number, dentro: number, fuera: number, corte: boolean): Pieza[] {
  const tex = new PixelBuffer(5, 28);
  tex.rect(0, 0, 5, 28, P.oak);
  tex.vline(0, 0, 28, P.clay);
  tex.vline(4, 0, 28, P.plum);
  // En corte, solo las de los lados: las de delante taparían la estancia de abajo.
  return (
    corte ? [-1.95, -1.5, 1.5, 1.95] : [-1.95, -1.45, -0.95, -0.45, 0.45, 0.95, 1.45, 1.95]
  ).map((a) => ({
    tex,
    cols: 1,
    filas: 1,
    en: (s, t) => {
      const [x, z] = planta(fuera - 4 - (fuera - dentro - 4) * t, a);
      return [x + (s - 0.5) * 5, y + t * 26, z - 0.5];
    },
  }));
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

/** Las piezas de la torre, desde su pie. */
export function piezas(c: Cara): Pieza[] {
  const out: Pieza[] = [];
  const n = alturas(c.nivel);
  const fuste = c.fuste ?? FUSTE;
  const ruina = c.nivel < 1;
  const oro = c.nivel > 2;
  const mb = ABAJO.w / 2;
  // El fuste, que se pierde por detrás de la taberna: una saetera por planta, alternando el lado como
  // la escalera de dentro, y una imposta entre ellas. Arriba, las ménsulas del primer piso.
  const mf = mb - 2;
  const f = sillares(mf, fuste, 'fuste');
  const fl = plano(mf, fuste);
  for (let y = 34, i = 0; y + 24 < fuste; y += PISO, i++) {
    const x = (f.w >> 1) + (fuste > FUSTE ? (i % 2 ? 34 : -34) : 0);
    f.rect(x - 5, y - 2, 11, 26, P.fog);
    f.rect(x - 3, y, 7, 22, P.black);
    f.rect(x - 6, y + 22, 13, 2, P.mist);
    fl.rect(x - 3, y, 7, 22, P.orange);
    if (i) {
      f.rect(0, y - 32, f.w, 4, P.steel);
      f.hline(0, y - 32, f.w, P.mist);
      f.hline(0, y - 28, f.w, P.navy);
    }
  }
  for (let x = 4; x < f.w; x += 15) {
    f.rect(x, 0, 9, 4, P.steel);
    f.hline(x, 0, 9, P.fog);
    f.rect(x + 1, 4, 7, 3, P.slate);
    f.rect(x + 2, 7, 5, 2, P.navy);
  }
  if (ruina) hiedra(f);
  out.push(cilindro(f, 0, () => mf, { luz: fl }));
  estancias(c.nivel).forEach((e, i) => {
    const arriba = !i;
    const m = e.w / 2;
    const r = m + GROSOR;
    const suelo = e.y + e.h;
    const cerrada = c.cerrada && !ruina;
    if (cerrada) {
      const [tex, luz] = cierra(e, r, c);
      out.push(cilindro(tex, e.y - 8, () => r, { luz }));
    } else {
      // Las jambas del corte, y el muro de fuera, que da la vuelta hacia atrás.
      const h = e.h + 8;
      const w = GROSOR - BARRIGA;
      const largo = Math.ceil(r * LARGO);
      for (const s of [-1, 1]) {
        const muro = arriba
          ? new PixelBuffer(largo, h)
          : sillares(r, h, e.type + s).crop(0, 0, largo, h);
        if (arriba) wallFill(muro, 0, 0, largo, h, 'nidos', 'tablas');
        const jamba = muro.crop(8, 0, w, h);
        jamba.vline(s > 0 ? 0 : w - 1, 0, h, P.black);
        out.push(lamina(jamba, s * (r - w / 2), suelo, 0));
        const tramo = s > 0 ? ([Math.PI / 2, VUELTA] as const) : ([-VUELTA, -Math.PI / 2] as const);
        out.push(cilindro(muro, e.y - 8, () => r, { tramo }));
      }
    }
    const rv = vuelo(i);
    const v = plano(rv, FORJADO);
    viga(v, 0, 0, v.w, oro);
    out.push(cilindro(v, suelo, () => rv));
    // En corte, el suelo y el techo que se ven son los de las estancias (`redondea`); estos, por detrás.
    out.push(plancha(suelo + 0.3, rv, tablas(P.rust, P.bark)));
    out.push(
      plancha(
        suelo + FORJADO - (cerrada || i === n - 1 ? 0 : 0.4),
        rv,
        tablas(P.bark, P.plum, P.rust),
      ),
    );
    if (arriba)
      out.push(...tornapuntas(suelo + FORJADO, n > 1 ? mb + GROSOR : mf, r, n > 1 && !cerrada));
  });
  out.push(...cucurucho(-alto(c.nivel), c));
  // En la segunda altura, la muestra; y la polea de los envíos, colgada del piso de los nidos.
  if (n > 1) {
    const y = estancias(c.nivel)[1]!.y;
    const g = muestra();
    out.push(lamina(g, mb + GROSOR + g.w / 2 - 2, y + 22 + g.h, 0));
    const b = new PixelBuffer(42, 82);
    const x = 8;
    const Y = 15;
    b.rect(x, Y - 14, 34, 4, P.oak);
    b.hline(x, Y - 14, 34, P.tan);
    b.ellipse(x + 5, Y - 7, 4, 4, P.slate);
    b.ellipse(x + 5, Y - 7, 2, 2, P.gold);
    b.vline(x + 2, Y - 6, 58, P.tan);
    b.rect(x - 7, Y + 54, 19, 11, P.clay);
    for (let k = 0; k < 19; k += 3) b.vline(x - 7 + k, Y + 55, 10, P.oak);
    b.hline(x - 7, Y + 54, 19, P.sand);
    b.line(x + 2, Y + 47, x - 6, Y + 54, P.tan);
    b.line(x + 2, Y + 47, x + 11, Y + 54, P.tan);
    b.rect(x - 4, Y + 48, 6, 6, P.red);
    b.vline(x - 1, Y + 48, 6, P.gold);
    b.rect(x + 4, Y + 50, 6, 4, P.leaf);
    b.vline(x + 7, Y + 50, 4, P.white);
    out.push(lamina(b, -mb - GROSOR - 10, y - Y + b.h, 1));
  }
  return out;
}
/** Cuánto se abomba la pared de un piso a cada hondura (`k`, de 0 en el corte a 1 en el fondo). */
export const barriga = (k: number) => BARRIGA * Math.sqrt(1 - k * k);

/** Lo de fuera de cada planta, plano (y lo que se enciende), cuando la vista está lejos. */
function cierra(e: ReturnType<typeof estancias>[number], r: number, c: Cara) {
  const luz = plano(r, e.h + 12);
  const CX = luz.w >> 1;
  const y = 8;
  if (e.type === 'palNidos') {
    const b = plano(r, e.h + 12);
    wallFill(b, 0, 0, b.w, b.h, 'palomar', 'entramado');
    // Los nidos de fuera, en cuatro repisas que dan la vuelta a la torre.
    for (const lado of [0, 1])
      for (let j = 0; j < 4; j++) {
        const yy = y + 12 + j * 23;
        const x0 = lado ? CX + 32 : 0;
        const w = CX - 32;
        b.rect(x0, yy + 11, w, 3, P.oak);
        b.hline(x0, yy + 11, w, P.tan);
        b.hline(x0, yy + 14, w, P.plum);
        for (let i = 0; i < 9; i++) {
          const xx = lado ? CX + 34 + i * 14 : CX - 43 - i * 14;
          b.ellipse(xx + 4, yy + 4, 4, 4, P.rust);
          b.rect(xx, yy + 4, 9, 7, P.rust);
          b.ellipse(xx + 4, yy + 5, 3, 3, P.black);
          b.rect(xx + 1, yy + 5, 7, 6, P.black);
          const k = (i * 5 + j * 3 + lado) % 7;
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
    return [b, luz] as const;
  }
  const b = sillares(r, e.h + 12, e.type);
  {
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
      for (const x of [-112, -56, 56, 112]) ventana(b, luz, CX + x, y + 26, 18, 38);
    } else {
      for (const x of [-116, -56, 56, 116]) ventana(b, luz, CX + x, y + 20, 24, 48);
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
  return [b, luz] as const;
}

/** En ruinas, la hiedra sube por la piedra. */
function hiedra(b: PixelBuffer) {
  for (let i = 0; i < 420; i++) {
    const s = i % 2 ? 1 : -1;
    const y = (i * 37) % 130;
    const x = (b.w >> 1) + s * (118 - ((i * 13) % (34 + (y >> 2))));
    b.rect(x, y, 2, 2, [P.forest, P.leaf, P.deep][i % 3]!);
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
/** La misma escalera de sombra, por el número de cada color (el de los búferes). */
const OSCURO = new Map([...SOMBRA].map(([a, z]) => [rgb(a), rgb(z)]));
