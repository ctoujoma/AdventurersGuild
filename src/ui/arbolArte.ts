/**
 * El arte del árbol de habilidades (`ArbolRama.tsx`) y de sus fichas (`nodos.tsx`), en píxeles y sin
 * DOM. Hay dos acabados, uno por estilo de la interfaz (decidido por el usuario, 24 dic):
 *
 * - `vivo` (cristal): el roble de la escena, de noche dentro de su sala.
 * - `codice` (madera): el códice de fray Ovidio, a tinta sobre pergamino, con pan de oro en las ramas
 *   de lo investigado.
 *
 * La madera y las hojas las pinta el mismo código que el roble de la sala
 * (`world/rooms/roble/arbol.ts`): aquí solo se dice por dónde va cada rama. Un píxel del dibujo son
 * dos de la pantalla (`ESCALA`).
 */
import { ICONS, INK, iconCells, iconInk, type IconId } from '../art/intenciones';
import { PixelBuffer, bayer, rgba } from '../art/pixel';
import type { Nodo } from '../core/arboles';
import { ROBLE_TOPE } from '../core/balance';
import { leafMass, woodArt } from '../world/rooms/roble/arbol';

export type Piel = 'vivo' | 'codice';
/** Cómo se pinta la rama de un nodo: con hojas, con un brote o pelada. */
export type Vida = 'hecho' | 'brote' | 'nada';

export const ESCALA = 2;
/** Del suelo a la primera fila, de fila a fila, el hueco del letrero y de la última a lo alto. */
const PIE = 62;
const PASO = 63;
const LETRERO = 14;
const COPA = 62;

export interface Sitio {
  n: Nodo;
  /** Desde el eje y el suelo, en píxeles del dibujo. */
  x: number;
  up: number;
  lado: -1 | 0 | 1;
}
export interface Plano {
  w: number;
  alto: number;
  sitios: Sitio[];
  /** La primera fila de cada nivel, y si tiene un nodo en el tronco. */
  niveles: { nv: number; up: number; centro: boolean }[];
  /** Dónde va el letrero de «hasta aquí». */
  aqui: number;
  /** Las vigas: dónde empieza cada planta de El Roble (la segunda y la tercera). */
  vigas: { planta: number; tope: number; up: number }[];
}

/** El eje del tronco, que se tuerce al subir. */
export const eje = (up: number) => 7 * Math.sin(up / 58) + 3 * Math.sin(up / 23 + 1);

/**
 * Dónde va cada nodo en un dibujo de `w` de ancho: los especiales a la izquierda, las reacciones y las
 * maestrías a la derecha y lo demás en el tronco. Dos por lado y fila; si hay más en un nivel, otra fila.
 */
export function plano(nodos: readonly Nodo[], w: number, visto: number): Plano {
  const nvs = [...new Set(nodos.map((n) => n.nivel))].sort((a, b) => a - b);
  const sitios: Sitio[] = [];
  const niveles: Plano['niveles'] = [];
  const vigas: Plano['vigas'] = [];
  let up = PIE;
  let aqui = PIE;
  let fila = 0;
  for (const nv of nvs) {
    const xs = nodos.filter((n) => n.nivel === nv);
    // (Lo que viene, a la izquierda si hay maestrías: en el tronco se pisarían los nombres.)
    const conMae = xs.some((n) => n.k === 'maestria');
    const es = xs.filter((n) => n.k === 'especial' || (conMae && n.k === 'pronto'));
    // Las maestrías, a la derecha: a sus niveles no hay reacciones.
    const rs = xs.filter((n) => n.k === 'reaccion' || n.k === 'maestria');
    const cs = xs.filter(
      (n) => !['especial', 'reaccion', 'maestria'].includes(n.k) && !(conMae && n.k === 'pronto'),
    );
    // Entre lo visto y lo que falta, sitio para el letrero.
    const bajo = up;
    if (fila && nv > visto && nvs[nvs.indexOf(nv) - 1]! <= visto) up += LETRERO;
    niveles.push({ nv, up, centro: cs.length > 0 });
    // La viga, justo encima de la fila de abajo: el letrero le queda por arriba.
    const planta = ROBLE_TOPE.findIndex(
      (tope, i) => i > 1 && nv > ROBLE_TOPE[i - 1]! && nv <= tope,
    );
    if (planta > 1 && !vigas.some((v) => v.planta === planta))
      vigas.push({ planta, tope: ROBLE_TOPE[planta]!, up: bajo - 41 });
    const nf = Math.max(Math.ceil(es.length / 2), Math.ceil(rs.length / 2), cs.length, 1);
    for (let j = 0; j < nf; j++, fila++, up += PASO) {
      for (const [ys, lado] of [
        [es.slice(j * 2, j * 2 + 2), -1],
        [rs.slice(j * 2, j * 2 + 2), 1],
      ] as const)
        ys.forEach((n, i) => {
          const x = ys.length === 1 ? 0.31 : i ? 0.385 : 0.17;
          // Ni en línea ni a la misma altura: cada uno cuelga de su rama.
          const baile = Math.round(5 * Math.sin(nv * 2.3 + lado * 1.7 + j));
          sitios.push({ n, lado, x: Math.round(lado * x * w), up: up + baile + (i ? 11 : 0) });
        });
      if (cs[j]) sitios.push({ n: cs[j]!, lado: 0, x: Math.round(eje(up)), up });
      if (nv <= visto) aqui = up + 32;
    }
  }
  return { w, alto: up - PASO + COPA, sitios, niveles, aqui, vigas };
}

type Pt = [x: number, up: number, r: number];

/** La rama de la que cuelga un nodo: sale del tronco más abajo, se arquea y pasa por encima de él. */
export function rama(s: Sitio, alto: number): Pt[] {
  const y0 = s.up - 25;
  const x0 = eje(y0);
  const g = s.up > alto * 0.68 ? 3.6 : 5.4;
  return [
    [x0, y0 - 4, g + 1],
    [x0 + s.lado * 12, y0 + 6, g],
    [x0 + (s.x - x0) * 0.55, s.up + 9, g * 0.68],
    [s.x - s.lado * 6, s.up + 19, g * 0.5],
    [s.x + s.lado * 13, s.up + 17, 1],
  ];
}

/** `k` de `d` sobre `c`. */
const mezcla = (c: number, d: number, k: number): number => {
  let v = 0xff000000;
  for (const s of [0, 8, 16])
    v |= Math.round(((c >>> s) & 255) * (1 - k) + ((d >>> s) & 255) * k) << s;
  return v >>> 0;
};
const luz = (c: number) => ((c & 255) * 3 + ((c >> 8) & 255) * 6 + ((c >> 16) & 255)) / 2550;
const de = (r: readonly number[], v: number) =>
  r[Math.max(0, Math.min(r.length - 1, Math.floor(v * r.length)))]!;
const azar = (x: number, y: number) => {
  const h = Math.imul(x * 374761 + y * 668265 + 7, 1274126177);
  return ((h ^ (h >>> 13)) & 1023) / 1023;
};
const gama = (...cs: string[]) => cs.map(rgba);

const MURO = gama('#171320', '#1c1725', '#221c2a', '#29212e');
const VIGA = gama('#5a3b2c', '#48302a', '#3d2825', '#35221f', '#2a1a1b', '#120d16');
const TIERRA = gama('#241820', '#3a2824');
const HIERBA = gama('#2f4a27', '#48682e');
const PERGAMINO = gama('#f0dcb6', '#ead4aa', '#e0c797');
const TINTA = gama('#4a2c22', '#5f3a29', '#7d5136', '#a47a50', '#cfa877');
const ORO = gama('#6d3f16', '#a2641c', '#d08d27', '#f0b53c', '#ffe08a');
const HOJA_TINTA = gama('#3f5a34', '#5d7a42', '#86994f', '#c9a648');
const RAYA = rgba('#b08a5c');
const SOMBRA = rgba('#0b0810');
const SECA = rgba('#231d2c');
const LEJOS = rgba('#1d1828');

/** El fondo: el muro de la sala con el suelo, o la página del códice. Con `vigas`, sus plantas. */
function fondo(b: PixelBuffer, piel: Piel, vigas: Plano['vigas']): void {
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++) {
      if (piel === 'codice') {
        const m = azar(x >> 3, y >> 2) * 0.35 + azar(x, y) * 0.3 + azar(x >> 5, y >> 4) * 0.35;
        b.set(x, y, PERGAMINO[m > 0.76 ? 2 : m > 0.3 ? 1 : 0]!);
        continue;
      }
      const hilada = Math.floor(y / 7);
      const lx = x + (hilada % 2) * 8;
      const junta = y % 7 === 0 || lx % 16 === 0;
      const foco = Math.max(0, 1 - Math.hypot(x / b.w - 0.5, (y - b.h + 130) / 330) * 1.5);
      const ladrillo = azar(lx >> 4, hilada) * 0.25;
      b.set(
        x,
        y,
        de(MURO, foco * 0.8 + ladrillo + (bayer(x, y) / 16 - 0.5) * 0.16 - (junta ? 0.2 : 0)),
      );
    }
  for (const v of vigas)
    for (let x = 0; x < b.w; x++)
      if (piel === 'vivo') VIGA.forEach((c, j) => b.set(x, b.h - v.up + j, c));
      else if (x % 6 < 4 && x > 7 && x < b.w - 8) b.set(x, b.h - v.up + 2, RAYA);
  if (piel === 'codice') return;
  for (let x = 0; x < b.w; x++) {
    const h = 13 + Math.round(3 * Math.sin(x / 17) + 2 * azar(x, 3));
    for (let j = 0; j < h; j++)
      b.set(
        x,
        b.h - 1 - j,
        j > h - 3 ? HIERBA[azar(x, j) > 0.5 ? 1 : 0]! : TIERRA[azar(x, j) > 0.8 ? 1 : 0]!,
      );
  }
}

/**
 * El árbol de una rama. `vida` dice cómo está la rama de cada nodo; por encima de `visto` (el nivel al
 * que se ha llegado), la madera queda a contraluz. `plantas`: con las vigas de El Roble.
 */
export function pintaArbol(
  p: Plano,
  piel: Piel,
  vida: (n: Nodo) => Vida,
  visto: number,
  plantas: boolean,
): PixelBuffer {
  const { w, alto, sitios } = p;
  const cx = Math.round(w / 2);
  const b = new PixelBuffer(w, alto);
  fondo(b, piel, plantas ? p.vigas : []);
  const entero = p.niveles.every((x) => x.nv <= visto);
  const seca = entero ? -1 : alto - p.aqui - 12;

  const tope = alto - 28;
  const tronco: Pt[] = [];
  for (let up = -4; up <= tope; up += 22)
    tronco.push([
      eje(up),
      up,
      Math.max(3, 13.5 * (1 - up / (tope + 190)) + (up < 24 ? 8 - up / 3 : 0)),
    ]);
  const raices = [-1, 1].flatMap((s): Pt[][] => [
    [
      [s * 5, 24, 8],
      [s * 18, 11, 6],
      [s * 38, 5, 4],
      [s * 62, 1, 1.5],
    ],
    [
      [s * 3, 14, 8],
      [s * 14, 3, 5],
      [s * 27, -2, 3],
    ],
  ]);
  const brazos = [-1, 1].map((s): Pt[] => [
    [eje(tope - 40), tope - 44, 6],
    [s * 16, tope - 14, 4.5],
    [s * 34, tope + 4, 3],
    [s * 56, tope + 12, 1.4],
  ]);
  const ramas = sitios.filter((s) => s.lado && s.n.k !== 'pronto');
  const hilos = [...raices, tronco, ...brazos, ...ramas.map((s) => rama(s, alto))];
  const madera = woodArt(hilos, w, alto, cx, 0, 5, 0.45);
  const dorada =
    piel === 'codice'
      ? woodArt(
          ramas
            .filter((s) => vida(s.n) === 'hecho')
            .map((s) => rama(s, alto).map(([x, u, r]): Pt => [x, u, r * 0.62])),
          w,
          alto,
          cx,
          0,
          5,
          0,
        )
      : null;
  for (let y = 0; y < alto; y++)
    for (let x = 0; x < w; x++) {
      const c = madera.get(x, y);
      if (!c) {
        // Su sombra en el muro.
        if (piel === 'vivo' && madera.get(x - 3, y - 4))
          b.set(x, y, mezcla(b.get(x, y), SOMBRA, 0.5));
        continue;
      }
      if (piel === 'vivo') {
        b.set(x, y, y < seca ? mezcla(c, SECA, 0.62) : c);
        continue;
      }
      const o = dorada!.get(x, y);
      const col = o
        ? de(ORO, luz(o) * 2.1)
        : de(TINTA, luz(c) * 1.7 + (bayer(x, y) / 16 - 0.5) * 0.16);
      b.set(x, y, y < seca && !o ? mezcla(b.get(x, y), col, 0.3) : col);
    }

  // Las hojas de cada rama, y la copa, a contraluz hasta que se llega arriba.
  const hojas = new PixelBuffer(w, alto);
  const copa = new PixelBuffer(w, alto);
  for (const s of sitios) {
    const v = vida(s.n);
    if (!s.lado || v === 'nada') continue;
    const x = cx + s.x;
    const y = alto - s.up;
    if (v === 'hecho') {
      leafMass(hojas, x + s.lado * 5, y - 22, 25, 11, s.up + s.x);
      leafMass(hojas, x - s.lado * 15, y - 14, 11, 7, s.up * 3 + s.x);
    } else leafMass(hojas, x + s.lado * 13, y - 18, 8, 5, s.up + s.x);
  }
  for (const [x, u, rx] of [
    [-62, 14, 30],
    [62, 16, 30],
    [-24, 24, 34],
    [28, 25, 34],
  ] as const)
    leafMass(copa, cx + x, alto - tope - u, rx, 13, 60 + u);
  for (let y = 0; y < alto; y++)
    for (let x = 0; x < w; x++) {
      const h = hojas.get(x, y);
      const c = h || copa.get(x, y);
      if (!c) continue;
      const lejos = !h && !entero;
      if (piel === 'vivo') b.set(x, y, lejos ? mezcla(c, LEJOS, 0.74) : c);
      else b.set(x, y, mezcla(b.get(x, y), de(HOJA_TINTA, luz(c) * 1.5), lejos ? 0.16 : 0.9));
    }
  return b;
}

/* ---------- Las fichas ---------- */

/** Las siluetas: especial, reacción, mejora, pasiva, maestría y sin descubrir. */
export type Forma = 'E' | 'R' | 'M' | 'P' | 'A' | 'S';
/** Cómo está: investigada o puesta, en marcha, se puede, no se puede, sin descubrir, vacía. */
export type Tinte = 'hecho' | 'activo' | 'puede' | 'no' | 'vacio';

const G = 26;
export const FICHA = G * ESCALA;

export function dentro(f: Forma, x: number, y: number): boolean {
  const a = Math.abs(x - 12.5);
  const b = Math.abs(y - 12.5);
  switch (f) {
    case 'R':
      if (y < 1 || a > 11.5) return false;
      return y < 14 ? y > 1 || a < 10.5 : a <= 11.5 - ((y - 13) / 12) ** 1.5 * 10;
    case 'M':
      return a + b <= 13;
    case 'P':
      return a * a + b * b <= 118;
    case 'A':
      return a <= 11.5 && b <= 11.5 && a + b <= 17;
    case 'S':
      return (a * a) / 74 + ((y - 13) * (y - 13)) / 118 <= 1;
    case 'E':
      return a <= 11.5 && b <= 11.5 && a + b <= 20.5;
  }
}

interface Tonos {
  /** Claro, medio y oscuro: la luz viene de arriba a la izquierda. */
  marco: readonly number[];
  /** La mitad de arriba y la de abajo. */
  cara: readonly number[];
}
const LATON = gama('#ffe99a', '#f0a830', '#94551e');
const CARAS: Record<Piel, Record<Tinte, Tonos>> = {
  vivo: {
    hecho: { marco: LATON, cara: gama('#fff4d6', '#e2c591') },
    activo: { marco: LATON, cara: gama('#3a2c33', '#241b26') },
    puede: { marco: gama('#d39a68', '#945a3c', '#52302a'), cara: gama('#40302f', '#291d25') },
    no: { marco: gama('#6b6780', '#454257', '#2b2839'), cara: gama('#262231', '#1c1825') },
    vacio: { marco: gama('#4a4658', '#353142', '#262331'), cara: gama('#1c1825', '#181420') },
  },
  codice: {
    hecho: { marco: LATON, cara: gama('#fff6dd', '#f3dba4') },
    activo: { marco: LATON, cara: gama('#5a3a32', '#43292a') },
    puede: { marco: gama('#a4453f', '#7d2a30', '#4d1b25'), cara: gama('#5a3a32', '#43292a') },
    no: { marco: gama('#c2a474', '#a88660', '#876745'), cara: gama('#dcc293', '#d0b384') },
    vacio: { marco: gama('#cdb486', '#b99b6f', '#a48357'), cara: gama('#e3cb9b', '#dcc293') },
  },
};
const CANTO = rgba('#120d16');
const CANTO_TINTA = rgba('#4a2c22');
const HUECO = rgba('#c9a066');
const SAVIA = gama('#ffe99a', '#c77d28', '#b0671f');

export interface Dibujo {
  forma: Forma;
  tinte: Tinte;
  /** El color de su familia. */
  color: string;
  icono?: IconId | null;
  /** En vez del icono, un dibujo con sus colores (el arma de una maestría). */
  arte?: PixelBuffer | null;
  /** La banda de color: abajo en los especiales, arriba en las reacciones. */
  banda?: boolean;
  /** Lo que lleva investigado (0–1): se llena de savia. */
  savia?: number;
}

/** Una ficha con relieve: la silueta dice el tipo, la banda el color y el marco el estado. */
export function pintaFicha(d: Dibujo, piel: Piel): PixelBuffer {
  const b = new PixelBuffer(FICHA, FICHA);
  const T = CARAS[piel][d.tinte];
  const off = d.tinte === 'no' || d.tinte === 'vacio';
  const color = rgba(d.color);
  /** A cuánto queda del borde (0: fuera; 5: bien dentro). */
  const hondo = (x: number, y: number) => {
    if (!dentro(d.forma, x, y)) return 0;
    for (let r = 1; r < 5; r++)
      if (
        !dentro(d.forma, x + r, y) ||
        !dentro(d.forma, x - r, y) ||
        !dentro(d.forma, x, y + r) ||
        !dentro(d.forma, x, y - r)
      )
        return r;
    return 5;
  };
  const nivel = d.savia === undefined ? G : 21 - d.savia * 18;
  for (let y = 0; y < G; y++)
    for (let x = 0; x < G; x++) {
      const v = hondo(x, y);
      if (!v) continue;
      const claro = x + y < G - 1;
      let c: number;
      if (v === 1) c = piel === 'codice' && d.tinte !== 'hecho' ? CANTO_TINTA : CANTO;
      else if (v === 2) c = T.marco[claro ? 0 : 1]!;
      else if (v === 3) c = T.marco[claro ? 1 : 2]!;
      else if (v === 4 && claro && !off) c = d.tinte === 'hecho' ? HUECO : CANTO;
      else c = T.cara[y < 12 ? 0 : 1]!;
      if (v > 3 && y > nivel) c = SAVIA[y - 1 <= nivel ? 0 : (x + y) % 5 ? 2 : 1]!;
      if (d.banda && v > 3 && (d.forma === 'R' ? y > 3 && y < 7 : y > 18 && y < 23))
        c = off ? mezcla(color, T.cara[1]!, 0.45) : color;
      b.rect(x * ESCALA, y * ESCALA, ESCALA, ESCALA, c);
    }
  if (d.arte) {
    const z = ESCALA;
    const o = Math.round((FICHA - d.arte.w * z) / 2);
    for (let y = 0; y < d.arte.h; y++)
      for (let x = 0; x < d.arte.w; x++) {
        const c = d.arte.data[y * d.arte.w + x]!;
        if (c >>> 24) b.rect(o + x * z, o + y * z, z, z, off ? mezcla(c, T.cara[0]!, 0.6) : c);
      }
  } else if (d.icono && d.icono in ICONS) {
    const { w, h, at } = iconCells(d.icono);
    const z = 3;
    const ox = Math.round((FICHA - w * z) / 2);
    const sube = !d.banda ? 0 : d.forma === 'R' ? 1 : -4;
    const oy = Math.round((FICHA - h * z) / 2) + sube;
    const tenue = (c: number) => (off ? mezcla(c, T.cara[0]!, 0.4) : c);
    for (const [x, y] of iconInk(d.icono))
      b.rect(ox + x * z, oy + y * z, z, z, off ? T.marco[2]! : rgba(INK));
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const c = at(x, y);
        if (c) b.rect(ox + x * z, oy + y * z, z, z, tenue(c === 'w' ? 0xffffffff : color));
      }
  }
  return b;
}
