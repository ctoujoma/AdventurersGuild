/**
 * El dibujo del árbol de la maqueta: un roble por rama, con la madera y las hojas de la escena
 * (`src/world/rooms/roble/arbol.ts`), en tres acabados: `vivo` (el roble de la sala), `codice`
 * (tinta y pan de oro sobre pergamino) y `talla` (tablón tallado con metal en los surcos).
 */
import { PixelBuffer, bayer, toHex } from '../../src/art/pixel';
import { leafMass, woodArt } from '../../src/world/rooms/roble/arbol';

export type Piel = 'vivo' | 'codice' | 'talla';
export type Estado =
  'hecho' | 'curso' | 'cola' | 'puede' | 'planta' | 'oculto' | 'secreto' | 'pronto';
export interface N {
  id: string;
  rama: string | null;
  nivel: number;
  k: string;
  nombre: string;
  texto: string;
  tipo: string;
  color: string;
  icono: string | null;
  recarga: number | null;
  planta: number;
  oro: number;
  dias: number;
  mats: Record<string, number>;
}
export interface Sitio {
  n: N;
  /** En píxeles del dibujo, desde el pie y el eje. */
  x: number;
  up: number;
  lado: -1 | 0 | 1;
}
type Pt = [number, number, number];

const NIVELES = [1, 5, 8, 10, 12, 15];
const PASO = 63;
const PIE = 62;
export const ALTO = PIE + 5 * PASO + 62;
export const upNivel = (nv: number) => PIE + NIVELES.indexOf(nv) * PASO;
export const eje = (up: number) => 7 * Math.sin(up / 58) + 3 * Math.sin(up / 23 + 1);

export function sitios(nodos: N[], w: number): Sitio[] {
  const out: Sitio[] = [];
  for (const nv of NIVELES) {
    const xs = nodos.filter((n) => n.nivel === nv);
    const up = upNivel(nv);
    for (const [k, lado] of [
      ['especial', -1],
      ['reaccion', 1],
    ] as const) {
      const ys = xs.filter((n) => n.k === k);
      ys.forEach((n, i) => {
        const x = ys.length === 1 ? 0.31 : i ? 0.375 : 0.19;
        // Ni en línea ni a la misma altura: cada uno cuelga de su rama.
        const baile = Math.round(5 * Math.sin(nv * 2.3 + lado * 1.7));
        out.push({ n, lado, x: Math.round(lado * x * w), up: up + baile + (i ? 11 : 0) });
      });
    }
    for (const n of xs.filter((n) => n.k !== 'especial' && n.k !== 'reaccion'))
      out.push({ n, lado: 0, x: Math.round(eje(up)), up });
  }
  return out;
}

/** El hilo de la rama de la que cuelga un nodo (sale del tronco más abajo y se arquea). */
export function rama(s: Sitio): Pt[] {
  const y0 = s.up - 25;
  const x0 = eje(y0);
  const g = s.up > 300 ? 3.6 : 5.4;
  return [
    [x0, y0 - 4, g + 1],
    [x0 + s.lado * 12, y0 + 6, g],
    [x0 + (s.x - x0) * 0.55, s.up + 9, g * 0.68],
    [s.x - s.lado * 6, s.up + 19, g * 0.5],
    [s.x + s.lado * 13, s.up + 17, 1],
  ];
}

const mezcla = (c: number, d: string, k: number) => {
  const a = parseInt(toHex(c).slice(1), 16);
  const b = parseInt(d.slice(1), 16);
  let v = 0;
  for (const s of [16, 8, 0])
    v |= Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s;
  return '#' + v.toString(16).padStart(6, '0');
};
const luz = (c: number) => ((c & 255) * 3 + ((c >> 8) & 255) * 6 + ((c >> 16) & 255)) / 2550;
const de = (r: readonly string[], v: number) =>
  r[Math.max(0, Math.min(r.length - 1, Math.floor(v * r.length)))]!;
const azar = (x: number, y: number) => {
  const h = Math.imul(x * 374761 + y * 668265 + 7, 1274126177);
  return ((h ^ (h >>> 13)) & 1023) / 1023;
};

const TINTA = ['#4a2c22', '#5f3a29', '#7d5136', '#a47a50', '#cfa877'];
const ORO = ['#6d3f16', '#a2641c', '#d08d27', '#f0b53c', '#ffe08a'];
const TALLA = ['#1d1113', '#2c191a', '#4a2b22', '#6d4330', '#96643f'];
const TABLA = ['#43271f', '#4a2c22', '#523226', '#59372a'];

const FONDO: Record<Piel, (b: PixelBuffer) => void> = {
  // El muro de la sala, de noche, con la viga de cada planta (la tapa el tronco).
  vivo(b) {
    const M = ['#171320', '#1c1725', '#221c2a', '#29212e'];
    for (let y = 0; y < b.h; y++)
      for (let x = 0; x < b.w; x++) {
        const fila = Math.floor(y / 7);
        const lx = (x + (fila % 2) * 8) % 16;
        const junta = y % 7 === 0 || lx === 0;
        const foco = 1 - Math.min(1, Math.hypot((x - b.w / 2) / b.w, (y - b.h + 130) / 330) * 1.5);
        const lad = azar(Math.floor((x + (fila % 2) * 8) / 16), fila);
        const v = foco * 0.8 + lad * 0.25 + (bayer(x, y) / 16 - 0.5) * 0.16 - (junta ? 0.2 : 0);
        b.set(x, y, de(M, v));
      }
    for (const nv of [10, 15]) {
      const y = b.h - upNivel(nv) + 41;
      for (let x = 0; x < b.w; x++)
        for (let j = 0; j < 6; j++)
          b.set(x, y + j, ['#5a3b2c', '#48302a', '#3d2825', '#35221f', '#2a1a1b', '#120d16'][j]!);
    }
    for (let x = 0; x < b.w; x++) {
      const h = 13 + Math.round(3 * Math.sin(x / 17) + 2 * azar(x, 3));
      for (let j = 0; j < h; j++)
        b.set(
          x,
          b.h - 1 - j,
          j > h - 3
            ? azar(x, j) > 0.5
              ? '#48682e'
              : '#2f4a27'
            : azar(x, j) > 0.8
              ? '#3a2824'
              : '#241820',
        );
    }
  },
  codice(b) {
    for (let y = 0; y < b.h; y++)
      for (let x = 0; x < b.w; x++) {
        const m = azar(x >> 3, y >> 2) * 0.35 + azar(x, y) * 0.3 + azar(x >> 5, y >> 4) * 0.35;
        b.set(x, y, m > 0.76 ? '#e0c797' : m > 0.3 ? '#ead4aa' : '#f0dcb6');
      }
    for (const nv of [10, 15]) {
      const y = b.h - upNivel(nv) + 43;
      for (let x = 8; x < b.w - 8; x++) if (x % 6 < 4) b.set(x, y, '#b08a5c');
    }
  },
  talla(b) {
    for (let y = 0; y < b.h; y++)
      for (let x = 0; x < b.w; x++) {
        const t = Math.floor(x / 46);
        const borde = x % 46;
        const veta = Math.sin((borde + 5 * Math.sin(y / 37 + t * 2)) / 2.1 + t * 9 + y / 90);
        b.set(
          x,
          y,
          borde === 0
            ? '#26161a'
            : borde === 1
              ? '#6d4633'
              : de(TABLA, 0.5 + veta * 0.3 + (azar(x, y >> 3) - 0.5) * 0.5),
        );
      }
  },
};

export function pinta(
  w: number,
  piel: Piel,
  ss: Sitio[],
  est: (n: N) => Estado,
  visto: number,
): PixelBuffer {
  const cx = Math.round(w / 2);
  const b = new PixelBuffer(w, ALTO);
  FONDO[piel](b);
  const vivoHasta = ALTO - (upNivel(visto) ?? 0) - 40;
  const tope = upNivel(15) + 34;
  const tronco: Pt[] = [];
  for (let up = -4; up <= tope; up += 22)
    tronco.push([
      eje(up),
      up,
      Math.max(3, 13.5 * (1 - up / (tope + 190)) + (up < 24 ? 8 - up / 3 : 0)),
    ]);
  const raices: Pt[][] = [-1, 1].flatMap((s) => [
    [
      [s * 5, 24, 8],
      [s * 18, 11, 6],
      [s * 38, 5, 4],
      [s * 62, 1, 1.5],
    ] as Pt[],
    [
      [s * 3, 14, 8],
      [s * 14, 3, 5],
      [s * 27, -2, 3],
    ] as Pt[],
  ]);
  const limbs = ss.filter((s) => s.lado && est(s.n) !== 'pronto');
  // Dos brazos que se abren arriba, para la copa.
  const copa: Pt[][] = [-1, 1].map((s) => [
    [eje(tope - 40), tope - 44, 6],
    [s * 16, tope - 14, 4.5],
    [s * 34, tope + 4, 3],
    [s * 56, tope + 12, 1.4],
  ]);
  const madera = woodArt([...raices, tronco, ...copa, ...limbs.map(rama)], w, ALTO, cx, 0, 5, 0.45);
  const metal = limbs.filter((s) => est(s.n) === 'hecho');
  const oro =
    piel === 'vivo'
      ? null
      : woodArt(
          [...metal.map((s) => rama(s).map(([x, u, r]) => [x, u, r * 0.62] as Pt))],
          w,
          ALTO,
          cx,
          0,
          5,
          0,
        );

  for (let y = 0; y < ALTO; y++)
    for (let x = 0; x < w; x++) {
      const c = madera.get(x, y);
      if (!c) {
        // La sombra de la madera sobre el muro o el tablón.
        if (piel !== 'codice' && madera.get(x - 3, y - 4))
          b.set(x, y, mezcla(b.get(x, y), '#0b0810', 0.5));
        continue;
      }
      const seca = y < vivoHasta;
      if (piel === 'vivo') b.set(x, y, seca ? mezcla(c, '#231d2c', 0.62) : c);
      else {
        const v = luz(c);
        const r = piel === 'codice' ? TINTA : TALLA;
        const k = Math.min(0.99, v * 1.7 + (bayer(x, y) / 16 - 0.5) * 0.16);
        const col = de(r, k);
        b.set(x, y, seca ? mezcla(b.get(x, y), col, 0.3) : col);
      }
      const o = oro?.get(x, y);
      if (o) b.set(x, y, de(ORO, Math.min(0.99, luz(o) * 2.1)));
    }

  // Las hojas: una mata donde hay algo investigado; en lo que se investiga, un brote.
  const hojas = new PixelBuffer(w, ALTO);
  for (const s of ss) {
    const e = est(s.n);
    if (!s.lado) continue;
    if (e === 'hecho') {
      leafMass(hojas, cx + s.x + s.lado * 5, ALTO - s.up - 22, 25, 11, s.up + s.x);
      leafMass(hojas, cx + s.x - s.lado * 15, ALTO - s.up - 14, 11, 7, s.up * 3 + s.x);
    } else if (e === 'curso' || e === 'cola' || e === 'puede')
      leafMass(
        hojas,
        cx + s.x + s.lado * 13,
        ALTO - s.up - 18,
        e === 'curso' ? 10 : 7,
        5,
        s.up + s.x,
      );
  }
  // La copa, a contraluz mientras no se llega.
  const arriba = new PixelBuffer(w, ALTO);
  for (const [x, u, rx, i] of [
    [-62, 14, 30, 1],
    [62, 16, 30, 2],
    [-24, 24, 34, 3],
    [28, 25, 34, 4],
  ] as const)
    leafMass(arriba, cx + x, ALTO - tope - u, rx, 13, 60 + i);
  for (let y = 0; y < ALTO; y++)
    for (let x = 0; x < w; x++) {
      const h = hojas.get(x, y);
      const a = arriba.get(x, y);
      const c = h || a;
      if (!c) continue;
      const lejos = !h && visto < 15;
      if (piel === 'vivo') b.set(x, y, lejos ? mezcla(c, '#1d1828', 0.74) : c);
      else if (piel === 'codice') {
        const v = luz(c);
        const col = de(['#3f5a34', '#5d7a42', '#86994f', '#c9a648'], v * 1.5);
        b.set(x, y, mezcla(b.get(x, y), col, lejos ? 0.16 : 0.9));
      } else {
        const col = de(['#221716', '#3a2a1f', '#5b5030', '#7d7440', '#a59a55'], luz(c) * 1.5);
        b.set(x, y, mezcla(b.get(x, y), lejos ? '#2a191a' : col, lejos ? 0.4 : 1));
      }
    }
  return b;
}

/* ---------- Los frutos ---------- */

/** La silueta de cada tipo, en una rejilla de 26 (cuadro, escudo, rombo y nudo redondo). */
export function dentro(k: string, x: number, y: number): boolean {
  const a = Math.abs(x - 12.5);
  const b = Math.abs(y - 12.5);
  if (k === 'reaccion') {
    if (y < 1 || a > 11.5) return false;
    if (y < 14) return y > 1 || a < 10.5;
    return a <= 11.5 - ((y - 13) / 12) ** 1.5 * 10;
  }
  if (k === 'mejora') return a + b <= 13;
  if (k === 'pasiva') return a * a + b * b <= 118;
  if (k === 'oculto') return (a * a) / 74 + ((y - 13) * (y - 13)) / 118 <= 1;
  return a <= 11.5 && b <= 11.5 && a + b <= 20.5;
}

interface Tonos {
  marco: [string, string, string];
  cara: [string, string];
}
const PLATA: [string, string, string] = ['#c0cbdc', '#7c8aa6', '#434f6d'];
const LATON: [string, string, string] = ['#ffe99a', '#f0a830', '#94551e'];
const MADERA: [string, string, string] = ['#d39a68', '#945a3c', '#52302a'];
const HIERRO: [string, string, string] = ['#59566a', '#3e3b4e', '#292636'];
const PAPEL: [string, string] = ['#fff4d6', '#e2c591'];
const TONOS: Record<Piel, Record<'hecho' | 'activo' | 'puede' | 'no', Tonos>> = {
  vivo: {
    hecho: { marco: LATON, cara: PAPEL },
    activo: { marco: LATON, cara: ['#3a2c33', '#241b26'] },
    puede: { marco: MADERA, cara: ['#40302f', '#291d25'] },
    no: { marco: HIERRO, cara: ['#262231', '#1c1825'] },
  },
  codice: {
    hecho: { marco: LATON, cara: ['#fff6dd', '#f3dba4'] },
    activo: { marco: LATON, cara: ['#5a3a32', '#43292a'] },
    puede: { marco: ['#a4453f', '#7d2a30', '#4d1b25'], cara: ['#5a3a32', '#43292a'] },
    no: { marco: ['#cbb084', '#b6976b', '#94744e'], cara: ['#dcc293', '#d0b384'] },
  },
  talla: {
    hecho: { marco: LATON, cara: PAPEL },
    activo: { marco: LATON, cara: ['#352a3a', '#211a28'] },
    puede: { marco: PLATA, cara: ['#3a3547', '#262230'] },
    no: { marco: ['#7a4d37', '#3a2220', '#1d1113'], cara: ['#38211e', '#2c191a'] },
  },
};

export interface Icono {
  w: number;
  h: number;
  px: [number, number, number][];
  ink: [number, number][];
}

/** Una ficha con relieve: silueta por tipo, marco por estado y la barra del color. */
export function fruto(
  cv: HTMLCanvasElement,
  n: N,
  e: Estado,
  piel: Piel,
  iconos: Record<string, Icono>,
  frac = 0,
): void {
  cv.width = cv.height = 52;
  const g = cv.getContext('2d')!;
  const tapa = e === 'oculto' || e === 'secreto';
  const k = tapa ? 'oculto' : n.k;
  const T =
    TONOS[piel][
      e === 'hecho'
        ? 'hecho'
        : e === 'curso' || e === 'cola'
          ? 'activo'
          : e === 'puede'
            ? 'puede'
            : 'no'
    ];
  const p = (x: number, y: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(x * 2, y * 2, 2, 2);
  };
  // La distancia al borde (hasta 4): contorno, dos de marco, y la cara hundida.
  const d = (x: number, y: number) => {
    if (!dentro(k, x, y)) return 0;
    for (let r = 1; r < 5; r++)
      for (const [i, j] of [
        [r, 0],
        [-r, 0],
        [0, r],
        [0, -r],
      ] as const)
        if (!dentro(k, x + i, y + j)) return r;
    return 5;
  };
  for (let y = 0; y < 26; y++)
    for (let x = 0; x < 26; x++) {
      const v = d(x, y);
      if (!v) continue;
      const claro = x + y < 25;
      let c: string;
      if (v === 1) c = piel === 'codice' && !(e === 'hecho') ? '#4a2c22' : '#120d16';
      else if (v === 2) c = claro ? T.marco[0] : T.marco[1];
      else if (v === 3) c = claro ? T.marco[1] : T.marco[2];
      else if (v === 4 && claro) c = e === 'hecho' ? '#c9a066' : '#120d16';
      else c = y < 12 ? T.cara[0] : T.cara[1];
      // Lo que se investiga se llena de savia, de abajo arriba.
      if (e === 'curso' && v > 3 && y > 21 - frac * 18)
        c = y - 1 <= 21 - frac * 18 ? '#ffe99a' : (x + y) % 5 ? '#b0671f' : '#c77d28';
      const barra = n.k === 'especial' ? y > 18 && y < 23 : n.k === 'reaccion' && y > 3 && y < 7;
      if (barra && v > 3 && !tapa && e !== 'pronto')
        c = e === 'planta' ? mezcla(rgbaDe(n.color), T.cara[1], 0.55) : n.color;
      p(x, y, c);
    }
  const id = tapa ? 'duda' : n.icono;
  const ic = id && iconos[id];
  if (ic && e !== 'pronto') {
    const z = 3;
    const ox = Math.round(26 - (ic.w * z) / 2);
    const oy =
      Math.round(26 - (ic.h * z) / 2) +
      (n.k === 'especial' && !tapa ? -4 : n.k === 'reaccion' && !tapa ? 1 : 0);
    const off = e === 'planta' || tapa;
    g.fillStyle = off ? T.marco[2] : '#181425';
    for (const [x, y] of ic.ink) g.fillRect(ox + x * z, oy + y * z, z, z);
    for (const [x, y, bl] of ic.px) {
      g.fillStyle = off ? T.marco[0] : bl ? '#fff' : n.color;
      g.fillRect(ox + x * z, oy + y * z, z, z);
    }
  }
}
const rgbaDe = (h: string) => {
  const v = parseInt(h.slice(1), 16);
  return ((255 << 24) | ((v & 255) << 16) | (v & 0xff00) | (v >> 16)) >>> 0;
};
export const lienzo = (cv: HTMLCanvasElement, b: PixelBuffer) => {
  cv.width = b.w;
  cv.height = b.h;
  cv.getContext('2d')!.putImageData(
    new ImageData(new Uint8ClampedArray(b.data.buffer as ArrayBuffer), b.w, b.h),
    0,
    0,
  );
};
