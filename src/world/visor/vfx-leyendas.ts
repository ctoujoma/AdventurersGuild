/**
 * Los efectos de las 14 armas legendarias (`data/hilos.ts`), en lugar del tajo, el proyectil y el
 * destello de siempre: los pone `gente.ts` (`leyendaFx`) en los golpes normales de quien la lleva;
 * sus especiales se ven como siempre.
 *
 * Cada arma tiene su viaje (`filo`, el tajo; o `vuelo`, lo que lanza) y su `golpe`. Para que no se
 * tomen por un especial de R3 (`vfx-r3.ts`), no llevan aro en el suelo, ni icono ni palabra, y duran
 * lo que un golpe normal. Entero, solo en el crítico (`big`); el golpe normal lleva el sencillo.
 */
import type { PixelBuffer } from '../../art/pixel';
import type { LeyendaId } from '../../data/hilos';
import { hash } from './tonos';
import { blend, clamp01, col, dith, dot } from './vfx-util';

export interface FxLeyenda {
  k: 'leyenda';
  id: LeyendaId;
  fase: 'filo' | 'vuelo' | 'golpe';
  /** El tajo: su centro. El vuelo: por dónde va. El golpe: dónde da. */
  x: number;
  y: number;
  /** El vuelo: de dónde sale. */
  x0: number;
  dir: number;
  floor: number;
  /** De 0 a 1 en su fase. */
  a: number;
  big: boolean;
  seed: number;
}

/** De lo más claro a lo más oscuro. */
const TONOS: Record<LeyendaId, readonly string[]> = {
  hoja_de_vadoverde: ['#ffffff', '#d8ffe8', '#7fe8b0', '#2fae80', '#186a5a'],
  mandoble_de_hierronegro: ['#ffffff', '#aab4e8', '#4a4a8a', '#1c1a3a', '#0a0814'],
  la_ultima_palabra: ['#ffffff', '#f4e8d8', '#e43b44', '#a22633', '#181425'],
  colmillo_de_vibora: ['#ffffff', '#f7f0c8', '#c8e85a', '#6fae2a', '#2f5a1c'],
  partecumbres: ['#ffffff', '#f0dcb8', '#c0a078', '#80684c', '#443830'],
  hacha_de_guerra_runica: ['#ffffff', '#fff1a8', '#feae34', '#f2602a', '#a22633'],
  amen: ['#ffffff', '#fff8d0', '#fee761', '#feae34', '#c87820'],
  la_penitente: ['#ffffff', '#c0cbdc', '#8b9bb4', '#5a6988', '#2a2f45'],
  arco_de_la_luna_vieja: ['#ffffff', '#eef2ff', '#b8c4f0', '#7080c8', '#38407c'],
  arco_de_los_dos_vientos: ['#ffffff', '#c8fff4', '#58d8d0', '#ffc070', '#f08040'],
  baculo_del_primer_invierno: ['#ffffff', '#e8fbff', '#a8e8ff', '#5ab4e0', '#3a70b0'],
  baculo_de_ceniza: ['#ffffff', '#fee761', '#f77622', '#b83a2a', '#6a6468'],
  varita_de_la_abuela_tormenta: ['#ffffff', '#fff6b0', '#ffe14a', '#8a8fb0', '#4a4f70'],
  cetro_de_la_reina: ['#ffffff', '#f0dcff', '#c89aff', '#8a4fd0', '#3e1a68'],
};
/** Lo alto de la nube de la Abuela y la ceniza del aire. */
const NUBE = col('#c4cae4');
const CENIZA = col('#b4aeac');
const c = (id: LeyendaId, i: number) => col(TONOS[id][Math.max(0, Math.min(4, Math.round(i)))]!);
const out = (t: number) => 1 - (1 - clamp01(t)) ** 2;
const h = (s: number, i: number) => hash(s * 7919 + i * 131);

function linea(
  b: PixelBuffer,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  k: number,
  g = 1,
): void {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= n; i++)
    for (let e = 0; e < g; e++)
      dot(b, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n + e - (g >> 1), k);
}

/** El tajo en arco: `pinta(px, py, u, k)`, de la cola (`u` 0) al filo (1) y del borde adentro (`k`). */
function tajo(
  f: FxLeyenda,
  r: number,
  grueso: number,
  pinta: (px: number, py: number, u: number, k: number) => void,
  desde = -80,
  hasta = 80,
): void {
  const head = desde + (hasta - desde) * out(f.a * 2);
  const len = 135 * (f.a < 0.5 ? 1 : 1 - (f.a - 0.5) * 2);
  const tail = Math.max(desde, head - len);
  for (let g = tail; g <= head; g += 1.5) {
    const an = (g * Math.PI) / 180;
    const u = (g - tail) / (head - tail || 1);
    const th = Math.max(1, Math.round(grueso * Math.sin(Math.PI * Math.min(1, u * 0.75 + 0.1))));
    for (let k = 0; k < th; k++)
      pinta(f.x + f.dir * Math.cos(an) * (r - k), f.y + Math.sin(an) * (r - k), u, k);
  }
}

/** Motas que saltan y caen; se paran en el suelo. */
function motas(
  f: FxLeyenda,
  n: number,
  v: number,
  g: number,
  pinta: (x: number, y: number, i: number) => void,
): void {
  for (let i = 0; i < n; i++) {
    const an = -Math.PI * (0.08 + 0.84 * h(f.seed, i));
    const s = v * (0.45 + 0.75 * h(f.seed, i + 50));
    const x = f.x + (Math.cos(an) * s + f.dir * v * 0.25) * out(f.a);
    const y = f.y + Math.sin(an) * s * out(f.a) + g * f.a * f.a;
    if (f.a < 0.65 + 0.35 * h(f.seed, i + 90)) pinta(x, Math.min(f.floor, y), i);
  }
}

/** El fogonazo del primer instante: un núcleo redondo y cuatro rayos. */
function fogonazo(b: PixelBuffer, f: FxLeyenda, r: number): void {
  if (f.a > 0.14) return;
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y);
      if (d <= r * 0.75) dot(b, f.x + x, f.y + y, c(f.id, d < r * 0.5 ? 0 : 1));
    }
  for (let d = r; d < r * 2; d++)
    for (const [u, v] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const)
      dot(b, f.x + u * d, f.y + v * d, c(f.id, d > r * 1.5 ? 2 : 1));
}

function rayo(b: PixelBuffer, f: FxLeyenda, x0: number, y0: number, x1: number, y1: number): void {
  const n = 6;
  const fase = Math.floor(f.a * 9);
  let px = x0;
  let py = y0;
  const vert = Math.abs(y1 - y0) > Math.abs(x1 - x0);
  for (let i = 1; i <= n; i++) {
    const j = i === n ? 0 : (h(f.seed + fase, i) - 0.5) * 9;
    const x = x0 + ((x1 - x0) * i) / n + (vert ? j : 0);
    const y = y0 + ((y1 - y0) * i) / n + (vert ? 0 : j);
    linea(b, px, py + (vert ? 0 : 1), x, y + (vert ? 0 : 1), c(f.id, 2), 1);
    if (vert) linea(b, px + 1, py, x + 1, y, c(f.id, 2));
    linea(b, px, py, x, y, c(f.id, 0));
    if (i === 3) linea(b, x, y, x + (vert ? 5 : 3), y + (vert ? 3 : 5), c(f.id, 2));
    px = x;
    py = y;
  }
}

/** Un copo de seis puntas. */
function copo(b: PixelBuffer, id: LeyendaId, x: number, y: number, r: number, giro: number): void {
  for (let k = 0; k < 6; k++) {
    const an = giro + (k * Math.PI) / 3;
    for (let d = 0; d <= r; d++)
      dot(b, x + Math.cos(an) * d, y + Math.sin(an) * d, c(id, d < r * 0.6 ? 0 : 1));
    if (r > 4)
      for (const s of [-1, 1])
        for (let d = 1; d <= r * 0.35; d++)
          dot(
            b,
            x + Math.cos(an) * r * 0.6 + Math.cos(an + s) * d,
            y + Math.sin(an) * r * 0.6 + Math.sin(an + s) * d,
            c(id, 2),
          );
  }
}

/** Una luna menguante de radio `r`, con la panza hacia `dir`. */
function luna(
  b: PixelBuffer,
  id: LeyendaId,
  x: number,
  y: number,
  r: number,
  dir: number,
  k = 1,
): void {
  for (let v = -r; v <= r; v++)
    for (let u = -r; u <= r; u++) {
      const d = Math.hypot(u, v);
      if (d > r + 0.2 || Math.hypot(u + dir * r * 0.55, v) < r * 0.85) continue;
      dith(b, x + u, y + v, c(id, d > r - 1.2 ? 0 : 1), k);
    }
}

type Pinta = (b: PixelBuffer, f: FxLeyenda) => void;
const S = (f: FxLeyenda, n: number) => Math.round(n * (f.big ? 1.45 : 1));

/** Tajo o vuelo de cada una. */
const VIAJE: Record<LeyendaId, Pinta> = {
  // Dos medias lunas finas, de agua: el silbido.
  hoja_de_vadoverde: (b, f) => {
    tajo(f, S(f, 13), 3, (x, y, u, k) => dot(b, x, y, c(f.id, k + (1 - u) * 3)));
    tajo({ ...f, a: clamp01(f.a - 0.12) }, S(f, 17), 1, (x, y, u) => {
      if (u > 0.25) dot(b, x, y, c(f.id, 2 + (1 - u) * 2));
    });
  },
  // Un tajo negro con el borde encendido: se come la luz.
  mandoble_de_hierronegro: (b, f) =>
    tajo(f, S(f, 16), 7, (x, y, u, k) => {
      if (k === 0) dot(b, x, y, c(f.id, u > 0.5 ? 0 : 1));
      else if (k === 1) dot(b, x, y, c(f.id, 2));
      else dith(b, x, y, c(f.id, k > 4 ? 3 : 4), 0.3 + u);
    }),
  // Una raya finísima, recta, de lado a lado.
  la_ultima_palabra: (b, f) => {
    const L = S(f, 15);
    const p = out(f.a * 2.2);
    const q = clamp01(f.a * 1.6 - 0.6);
    const x0 = f.x - f.dir * 6;
    linea(
      b,
      x0 + f.dir * L * 1.6 * q,
      f.y - 4 + 8 * q,
      x0 + f.dir * L * 1.6 * p,
      f.y - 4 + 8 * p,
      c(f.id, 0),
    );
  },
  // Dos marcas curvas, una de arriba y otra de abajo: los colmillos que se cierran.
  colmillo_de_vibora: (b, f) => {
    const t = out(f.a * 1.7);
    const H = S(f, 11);
    // La punta, sobre el golpeado; la raíz, arriba (y abajo).
    for (const s of [-1, 1])
      for (let k = 0; k < H; k++) {
        const u = k / H;
        const x = f.x + f.dir * (13 - (1 - u) * (1 - u) * 5);
        const y = f.y - 1 + s * (1 + (1 - t) * 11 + k);
        const g = 1 + Math.round(u * 3);
        for (let e = 0; e < g; e++)
          dith(b, x + f.dir * e, y, c(f.id, e === g - 1 && g > 1 ? 1 : 0), 1.8 - f.a);
        dith(b, x + f.dir * g, y, c(f.id, 4), 1.8 - f.a);
      }
  },
  // De arriba abajo, ancho y de piedra.
  partecumbres: (b, f) =>
    tajo(
      f,
      S(f, 17),
      6,
      (x, y, u, k) => {
        if (u < 0.35 && (Math.round(x) + Math.round(y)) % 2) return;
        dot(b, x, y, c(f.id, k === 0 ? 0 : k + (1 - u) * 2));
      },
      -100,
      60,
    ),
  // El tajo lleva las runas, que se van encendiendo.
  hacha_de_guerra_runica: (b, f) => {
    const r = S(f, 15);
    tajo(f, r, 3, (x, y, u, k) => dot(b, x, y, c(f.id, k + 1 + (1 - u) * 2)));
    for (let i = 0; i < 5; i++) {
      const t = f.a * 2 - i * 0.18;
      if (t < 0 || t > 1.4) continue;
      const an = ((-60 + i * 30) * Math.PI) / 180;
      runa(
        b,
        f,
        f.x + f.dir * Math.cos(an) * (r + 6),
        f.y + Math.sin(an) * (r + 6),
        i,
        t < 0.4 ? 0 : 2,
      );
    }
  },
  // Maza de luz: una estela corta y gorda.
  amen: (b, f) =>
    tajo(f, S(f, 13), 5, (x, y, u, k) => dith(b, x, y, c(f.id, k * 0.7 + (1 - u) * 2), 0.25 + u)),
  // La cadena que arrastra: eslabones por el arco.
  la_penitente: (b, f) => {
    const r = S(f, 15);
    const head = -95 + 170 * out(f.a * 1.8);
    for (let i = 0; i < 7; i++) {
      const g = head - i * 23;
      if (g < -110 || (f.a > 0.6 && i > (1 - f.a) * 17)) continue;
      const an = (g * Math.PI) / 180;
      eslabon(b, f, f.x + f.dir * Math.cos(an) * r, f.y + Math.sin(an) * r, an + Math.PI / 2, i);
    }
  },
  // Flecha de plata que deja lunas.
  arco_de_la_luna_vieja: (b, f) => {
    const x = f.x0 + (f.x - f.x0) * f.a;
    for (let d = 0; d < 34; d++) {
      const px = x - f.dir * d;
      if ((px - f.x0) * f.dir < 0) break;
      if (d < 11) dot(b, px, f.y, c(f.id, d < 4 ? 0 : 1));
      else dith(b, px, f.y, c(f.id, 2 + d / 17), 1 - d / 36);
      if (d < 3) for (const s of [-1, 1]) if (d > 0) dot(b, px, f.y + s, c(f.id, 1));
    }
    for (let i = 1; i <= 3; i++) {
      const u = f.a - i * 0.2;
      if (u > 0)
        luna(b, f.id, f.x0 + (f.x - f.x0) * u, f.y - 1, S(f, 4) - i + 1, f.dir, 1 - i * 0.25);
    }
  },
  // Dos vientos trenzados alrededor de la flecha.
  arco_de_los_dos_vientos: (b, f) => {
    const x = f.x0 + (f.x - f.x0) * f.a;
    const A = S(f, 5);
    for (let d = 0; d < 36; d++) {
      const px = x - f.dir * d;
      if ((px - f.x0) * f.dir < 0) break;
      const w = Math.sin(d * 0.38 - f.a * 14) * Math.min(A, d * 0.4);
      const g = d < 22 ? 1 : 0.5;
      dith(b, px, f.y + w, c(f.id, d < 10 ? 1 : 2), g);
      dith(b, px, f.y + w + 1, c(f.id, 2), g * 0.8);
      dith(b, px, f.y - w, c(f.id, d < 10 ? 3 : 4), g);
      dith(b, px, f.y - w + 1, c(f.id, 4), g * 0.8);
      if (d < 9) dot(b, px, f.y, c(f.id, 0));
    }
  },
  // Un copo que gira y va dejando nieve.
  baculo_del_primer_invierno: (b, f) => {
    const x = f.x0 + (f.x - f.x0) * f.a;
    for (let i = 0; i < 14; i++) {
      const u = f.a - i * 0.045;
      if (u < 0) break;
      dot(b, f.x0 + (f.x - f.x0) * u, f.y + (h(f.seed, i) - 0.5) * 9 + i * 0.5, c(f.id, 1 + i / 5));
    }
    copo(b, f.id, x, f.y, S(f, 5), f.a * 5);
  },
  // Un ascua que se deshace en ceniza.
  baculo_de_ceniza: (b, f) => {
    const x = f.x0 + (f.x - f.x0) * f.a;
    for (let i = 0; i < 26; i++) {
      const u = f.a - i * 0.03;
      if (u < 0) break;
      const y = f.y + (h(f.seed, i) - 0.5) * (4 + i * 0.35) - i * 0.12;
      dot(b, f.x0 + (f.x - f.x0) * u, y, c(f.id, i < 5 ? 2 : i < 10 ? 3 : 4));
    }
    const r = S(f, 3);
    for (let v = -r; v <= r; v++)
      for (let u = -r; u <= r; u++) {
        const d = Math.hypot(u, v);
        if (d <= r) dot(b, x + u, f.y + v, c(f.id, d < r * 0.45 ? 0 : d < r * 0.8 ? 1 : 2));
      }
  },
  // No vuela: el rayo llega de golpe.
  varita_de_la_abuela_tormenta: (b, f) => {
    if (f.a > 0.9) return;
    rayo(b, f, f.x0, f.y - 2, f.x, f.y);
  },
  // Un orbe helado con una cola de almas.
  cetro_de_la_reina: (b, f) => {
    const x = f.x0 + (f.x - f.x0) * f.a;
    for (const s of [-1, 0, 1])
      for (let d = 3; d < 24; d++) {
        const px = x - f.dir * d;
        if ((px - f.x0) * f.dir < 0) break;
        dith(
          b,
          px,
          f.y + s * d * 0.22 + Math.sin(d * 0.5 + s * 2 - f.a * 12) * 1.5,
          c(f.id, 1 + d / 7),
          1.1 - d / 24,
        );
      }
    const r = S(f, 4);
    for (let v = -r; v <= r; v++)
      for (let u = -r; u <= r; u++) {
        const d = Math.hypot(u, v);
        if (d <= r) dot(b, x + u, f.y + v, c(f.id, d < r * 0.4 ? 0 : d < r * 0.75 ? 2 : 3));
      }
    // La cara: dos ojos.
    dot(b, x + f.dir, f.y - 1, c(f.id, 4));
    dot(b, x + f.dir * 3, f.y - 1, c(f.id, 4));
  },
};

/** Un eslabón de cadena: de cara (aro) los pares, de canto (barra) los impares. */
function eslabon(b: PixelBuffer, f: FxLeyenda, x: number, y: number, an: number, i: number): void {
  if (i % 2) {
    for (let d = -2; d <= 2; d++) {
      dot(b, x + Math.cos(an) * d, y + Math.sin(an) * d + 1, c(f.id, 4));
      dot(b, x + Math.cos(an) * d, y + Math.sin(an) * d, c(f.id, 1));
      dot(b, x + Math.cos(an) * d, y + Math.sin(an) * d - 1, c(f.id, 0));
    }
    return;
  }
  for (let v = -3; v <= 3; v++)
    for (let u = -3; u <= 3; u++) {
      const p = u * Math.cos(an) + v * Math.sin(an);
      const q = -u * Math.sin(an) + v * Math.cos(an);
      const d = Math.hypot(p / 3.2, q / 2.3);
      if (d <= 1.05 && d > 0.55) dot(b, x + u, y + v, c(f.id, v < 0 ? 0 : v > 1 ? 2 : 1));
    }
}

/** Cinco runas de 5 × 5. */
const RUNAS = [
  '1000111010101001010000100',
  '0010001110101010010000100',
  '1000110101100111010110001',
  '1111000100011110001000010',
  '0010101010100010101000100',
];
function runa(b: PixelBuffer, f: FxLeyenda, x: number, y: number, i: number, k: number): void {
  const r = RUNAS[i % RUNAS.length]!;
  for (let n = 0; n < 25; n++)
    if (r[n] === '1') {
      const X = x + (n % 5) - 2;
      const Y = y + Math.floor(n / 5) - 2;
      dot(b, X, Y + 1, c(f.id, 4));
      dot(b, X, Y, c(f.id, k));
    }
}

/** Lo que pasa al dar. */
const GOLPE: Record<LeyendaId, Pinta> = {
  // Una cuchillada limpia y larga; salta agua.
  hoja_de_vadoverde: (b, f) => {
    const L = S(f, 15);
    const p = out(f.a * 4);
    const q = out(f.a * 2 - 0.5);
    if (f.a < 0.6)
      linea(
        b,
        f.x - L * p * (1 - q),
        f.y + L * 0.45 * p * (1 - q),
        f.x + L * p * (1 - q),
        f.y - L * 0.45 * p * (1 - q),
        c(f.id, f.a < 0.2 ? 0 : 1),
        f.a < 0.25 ? 2 : 1,
      );
    motas(f, S(f, 14), S(f, 17), 26, (x, y, i) => {
      dot(b, x, y, c(f.id, 1 + (i % 3)));
      if (i % 3 === 0) dot(b, x, y - 1, c(f.id, 1));
    });
  },
  // El tajo se queda abierto un momento, negro, y se cierra con chispas de fragua.
  mandoble_de_hierronegro: (b, f) => {
    const L = S(f, 14);
    const w = 5 * (f.a < 0.15 ? f.a / 0.15 : 1 - clamp01((f.a - 0.3) / 0.35));
    if (f.a < 0.65)
      for (let i = -L; i <= L; i++) {
        const g = Math.round(w * (1 - Math.abs(i) / L) * (f.big ? 1.3 : 1));
        const x = f.x + i * 0.55 * f.dir;
        for (let e = -g - 1; e <= g + 1; e++)
          dot(b, x + e, f.y + i, c(f.id, Math.abs(e) > g ? (Math.abs(i) < L * 0.6 ? 0 : 1) : 4));
      }
    motas({ ...f, a: clamp01(f.a * 1.1 - 0.05) }, S(f, 10), S(f, 18), 20, (x, y, i) =>
      dot(b, x, y, i % 3 ? c(f.id, 1) : c(f.id, 0)),
    );
  },
  // Silencio, y el punto final: un punto que cae y salpica rojo.
  la_ultima_palabra: (b, f) => {
    if (f.a < 0.3) {
      linea(b, f.x - 5, f.y - 3, f.x + 5, f.y + 3, c(f.id, 0));
      return;
    }
    const u = (f.a - 0.3) / 0.7;
    const r = S(f, 3);
    for (let y = -r - 1; y <= r + 1; y++)
      for (let x = -r - 1; x <= r + 1; x++) {
        const d = Math.hypot(x, y);
        if (d <= r + 1.2 && u < 0.7) dot(b, f.x + x, f.y + y, c(f.id, d > r ? 0 : 4));
      }
    motas({ ...f, a: u }, S(f, 12), S(f, 15), 22, (x, y, i) => dot(b, x, y, c(f.id, 2 + (i % 2))));
  },
  // Dos agujeros y lo que gotea.
  colmillo_de_vibora: (b, f) => {
    fogonazo(b, f, S(f, 3));
    for (const s of [-1, 1]) {
      const y = f.y + s * 4;
      if (f.a < 0.85) {
        dot(b, f.x, y, c(f.id, 4));
        dot(b, f.x + 1, y, c(f.id, 4));
      }
      for (let i = 0; i < S(f, 4); i++) {
        const t = f.a * 1.5 - i * 0.16;
        if (t < 0 || t > 1) continue;
        const yy = y + t * t * 20;
        if (yy > f.floor) continue;
        const x = f.x + s * 2 - f.dir * i * 1.5;
        dot(b, x, yy, c(f.id, 2));
        dot(b, x, yy - 1, c(f.id, 2));
        dot(b, x, yy - 2, c(f.id, 3));
        dot(b, x + 1, yy, c(f.id, 3));
      }
    }
    motas(f, S(f, 7), S(f, 11), 14, (x, y) => dot(b, x, y, c(f.id, 2)));
  },
  // El suelo se raja y saltan piedras.
  partecumbres: (b, f) => {
    fogonazo(b, f, S(f, 5));
    const k = f.a < 0.6 ? 1 : 1 - (f.a - 0.6) / 0.4;
    // Las lascas que levanta: un monte en pequeño, partido por la mitad.
    for (const s of [-1, 1])
      for (let i = 0; i < (f.big ? 4 : 3); i++) {
        const t = clamp01(f.a * 6 - i * 0.5) * (f.a > 0.7 ? 1 - (f.a - 0.7) / 0.3 : 1);
        const H = S(f, 17 - i * 5) * t;
        const cx = Math.round(f.x + s * (8 + i * 7));
        for (let v = 0; v < H; v++) {
          const w = Math.round((1 - v / Math.max(1, H)) * 4);
          for (let u = -w; u <= w; u++)
            dot(
              b,
              cx + u + s * Math.floor(v * 0.25),
              f.floor + 1 - v,
              c(f.id, u === -w ? 1 : u < 0 ? 2 : u === w ? 4 : 3),
            );
        }
      }
    for (let i = -S(f, 24); i <= S(f, 24); i++)
      if (Math.abs(i) < S(f, 24) * out(f.a * 3))
        dith(b, f.x + i, f.floor + 2 + Math.round((h(f.seed, i >> 2) - 0.5) * 2), c(f.id, 4), k);
    motas({ ...f, y: f.floor - 4 }, S(f, 8), S(f, 27), 26, (x, y, i) => {
      const g = i % 2 ? 2 : 3;
      for (let v = 0; v < g; v++)
        for (let u = 0; u < g; u++) dot(b, x + u, y - v, c(f.id, v === g - 1 ? 1 : u ? 3 : 2));
    });
  },
  // Tres runas que se abren y estallan una tras otra.
  hacha_de_guerra_runica: (b, f) => {
    fogonazo(b, f, S(f, 4));
    const n = f.big ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const an = -Math.PI / 2 + ((i - (n - 1) / 2) * Math.PI) / (n - 0.5);
      const t = f.a * 1.7 - i * 0.14;
      const x = f.x + Math.cos(an) * 15 * out(t * 2);
      const y = f.y + Math.sin(an) * 15 * out(t * 2);
      if (t > 0 && t < 0.6) runa(b, f, x, y, i, t < 0.2 ? 0 : 1);
      else if (t >= 0.6 && t < 1)
        for (let e = 0; e < 6; e++) {
          const q = (e * Math.PI) / 3 + i;
          const r = 1 + (t - 0.6) * 18;
          dot(b, x + Math.cos(q) * r, y + Math.sin(q) * r, c(f.id, 2 + (t - 0.6) * 5));
        }
    }
  },
  // Un haz de arriba y una campanada que se abre.
  amen: (b, f) => {
    const w = S(f, 5) * (f.a < 0.12 ? f.a / 0.12 : 1 - clamp01((f.a - 0.25) / 0.5));
    if (f.a < 0.75)
      for (let y = f.floor; y > f.floor - 62; y--)
        for (let x = -Math.ceil(w); x <= w; x++)
          blend(
            b,
            f.x + x,
            y,
            c(f.id, Math.abs(x) < w * 0.4 ? 0 : 2),
            (Math.abs(x) < w * 0.4 ? 0.85 : 0.5) * clamp01((y - f.floor + 62) / 26),
          );
    for (let i = 0; i < (f.big ? 3 : 2); i++) {
      const t = f.a * 1.5 - i * 0.25;
      if (t < 0 || t > 1) continue;
      const r = 4 + t * S(f, 15);
      for (let g = 0; g < 360; g += 5) {
        const an = (g * Math.PI) / 180;
        if (Math.abs(Math.sin(an)) < 0.75)
          dith(b, f.x + Math.cos(an) * r, f.y + Math.sin(an) * r, c(f.id, 1 + t * 2), 1.15 - t);
      }
    }
  },
  // El peso: el golpe baja, y la cadena se parte.
  la_penitente: (b, f) => {
    // Dos vueltas de cadena que se cierran sobre él; a la mitad, se parten.
    const L = S(f, 11);
    if (f.a < 0.45) {
      const p = out(f.a * 4);
      for (const s of [-1, 1])
        for (let i = -2; i <= 2; i++) {
          const x = f.x + i * (4.5 + (L - 11) * 0.4) * (1.6 - 0.6 * p);
          eslabon(b, f, x, f.y + s * 5 + (i * i * 0.35 - 2) * s * p + i * s * 0.6, 0, i + 4);
        }
    } else
      motas({ ...f, a: (f.a - 0.45) / 0.55 }, S(f, 8), S(f, 19), 26, (x, y, i) =>
        eslabon(b, f, x, y, i + f.a * 5, i),
      );
    // El peso, en el suelo.
    if (f.a < 0.6)
      for (let i = -L * 1.4; i <= L * 1.4; i++)
        dith(b, f.x + i * out(f.a * 4), f.floor + 1, c(f.id, 1), 1 - f.a * 1.4);
  },
  // La luna llena que mengua, en lo alto, y las flechas de plata que caen de ella.
  arco_de_la_luna_vieja: (b, f) => {
    const r = S(f, 8);
    const lx = f.x - f.dir * 28;
    const ly = Math.max(r + 2, f.floor - 56);
    const k = f.a > 0.75 ? 1 - (f.a - 0.75) / 0.25 : Math.min(1, f.a * 12);
    const corte = out(f.a * 1.1) * r * 1.5;
    for (let v = -r; v <= r; v++)
      for (let u = -r; u <= r; u++) {
        const d = Math.hypot(u, v);
        if (d > r + 0.2 || Math.hypot(u + f.dir * (r * 2 - corte), v) < r) continue;
        const mar = Math.hypot(u - 3, v + 2) < r * 0.28 || Math.hypot(u + 2, v - 4) < r * 0.2;
        if (d > r - 1.3) dith(b, lx + u, ly + v, c(f.id, 0), k);
        else blend(b, lx + u, ly + v, c(f.id, mar ? 2 : 1), 0.78 * k);
      }
    // Las estrellas que parpadean a su alrededor.
    for (let i = 0; i < S(f, 7); i++) {
      const an = h(f.seed, i) * 6.28;
      const d = r + 3 + h(f.seed, i + 9) * 9;
      const x = lx + Math.cos(an) * d;
      const y = ly + Math.sin(an) * d;
      if (Math.floor(f.a * 8 + i) % 3 === 0 || f.a > 0.9) continue;
      dot(b, x, y, c(f.id, 0));
      if (i % 2)
        for (const e of [-1, 1]) {
          dot(b, x + e, y, c(f.id, 2));
          dot(b, x, y + e, c(f.id, 2));
        }
    }
    for (let i = 0; i < (f.big ? 6 : 3); i++) {
      const t = (f.a - 0.12 - i * 0.08) / 0.2;
      if (t < 0) continue;
      const tx = f.x + (h(f.seed, i) - 0.5) * 20;
      const ty = f.floor - 3 - h(f.seed, i + 5) * 18;
      if (t < 1) {
        // Cae en línea recta desde la luna, con su estela.
        for (let d = 0; d < 26; d++) {
          const q = t - d / 70;
          if (q < 0) break;
          const x = lx + (tx - lx) * q;
          const y = ly + (ty - ly) * q;
          dith(b, x, y, c(f.id, d < 5 ? 0 : 1 + d / 9), 1.25 - d / 26);
          if (d < 14) dith(b, x + 1, y, c(f.id, d < 5 ? 1 : 3), 1.1 - d / 14);
        }
      } else if (t < 2.2)
        for (let e = 0; e < 8; e++) {
          // Donde clava, un destello que se abre.
          const an = (e * Math.PI) / 4;
          const d = 1 + (t - 1) * 7;
          dith(b, tx + Math.cos(an) * d, ty + Math.sin(an) * d, c(f.id, t - 1), 1.9 - (t - 1));
        }
    }
  },
  // Dos remolinos que giran al revés.
  arco_de_los_dos_vientos: (b, f) => {
    // Cada viento, dos brazos en espiral; uno gira a cada lado.
    for (const s of [-1, 1])
      for (const brazo of [0, Math.PI])
        for (let i = 6; i < 60; i++) {
          const u = i / 60;
          const an = s * (u * 4.2 - f.a * 10) + brazo + (s > 0 ? 0 : Math.PI / 2);
          const r = u * S(f, 17) * out(f.a * 2.5);
          const x = f.x + Math.cos(an) * r;
          const y = f.y + Math.sin(an) * r * 0.85;
          const g = 1.3 - f.a - (1 - u) * 0.2;
          dith(b, x, y, c(f.id, s > 0 ? (u > 0.7 ? 1 : 2) : u > 0.7 ? 3 : 4), g);
          dith(b, x + 1, y, c(f.id, s > 0 ? 2 : 4), g);
        }
  },
  // Crecen cristales del golpe y se quiebran.
  baculo_del_primer_invierno: (b, f) => {
    if (f.a < 0.62) {
      const p = out(f.a * 3.5);
      for (let i = 0; i < 7; i++) {
        const an = (-160 + i * 24 + h(f.seed, i) * 14) * (Math.PI / 180);
        const L = S(f, 9 + (i % 3) * 4) * p;
        for (let d = 0; d < L; d++) {
          const g = d < L * 0.6 ? 1 : 0;
          for (let e = -g; e <= g; e++)
            dot(
              b,
              f.x + Math.cos(an) * d - Math.sin(an) * e,
              f.y + 5 + Math.sin(an) * d + Math.cos(an) * e,
              c(f.id, e < 0 ? 0 : e ? 3 : 1),
            );
        }
      }
    } else
      motas({ ...f, a: (f.a - 0.62) / 0.38 }, S(f, 16), S(f, 16), 12, (x, y, i) =>
        dot(b, x, y, c(f.id, i % 4)),
      );
    if (f.big) copo(b, f.id, f.x, f.y - 20, 6 * out(f.a * 3), f.a * 2);
  },
  // Llamarada corta y ceniza que cae despacio.
  baculo_de_ceniza: (b, f) => {
    if (f.a < 0.5) {
      const r = S(f, 11) * out(f.a * 3);
      for (let y = -r; y <= r; y++)
        for (let x = -r; x <= r; x++) {
          const d =
            Math.hypot(x, y) / r +
            (h(f.seed + Math.floor(f.a * 12), Math.round(x) * 31 + Math.round(y)) - 0.5) * 0.28;
          if (d < 1 && d > f.a * 1.7 - 0.1) dot(b, f.x + x, f.y + y, c(f.id, d * 3.2 + f.a * 2));
        }
    }
    for (let i = 0; i < S(f, 24); i++) {
      const x = f.x + (h(f.seed, i) - 0.5) * 34 + Math.sin(f.a * 7 + i) * 2;
      const y = f.y - 16 + h(f.seed, i + 40) * 16 + f.a * 14;
      if (f.a > 0.15 && f.a < 0.8 + h(f.seed, i + 70) * 0.25)
        dot(b, x, y, i % 5 ? (i % 2 ? CENIZA : c(f.id, 4)) : c(f.id, 2));
    }
  },
  // Su nube, encima, y otro rayo.
  varita_de_la_abuela_tormenta: (b, f) => {
    const top = f.y - 27;
    const k = f.a > 0.7 ? 1 - (f.a - 0.7) / 0.3 : 1;
    if (f.a > 0.12 && f.a < 0.42) rayo(b, f, f.x, top + 3, f.x, f.floor);
    if (f.big && f.a > 0.45 && f.a < 0.75)
      rayo(b, { ...f, seed: f.seed + 5 }, f.x + 5, top + 3, f.x + 8, f.floor);
    for (const [u, v, r] of [
      [-9, 2, 4],
      [-4, -2, 5],
      [4, -4, 6],
      [10, 1, 4],
      [1, 2, 6],
    ] as const)
      for (let y = -r; y <= r; y++)
        for (let x = -r; x <= r; x++)
          if (x * x + y * y <= r * r && v + y < 5)
            dith(
              b,
              f.x + u + x,
              top + v + y,
              y + x * 0.3 < -r * 0.45 ? NUBE : c(f.id, y < r * 0.3 ? 3 : 4),
              k * Math.min(1, f.a * 8),
            );
  },
  // La corona baja, y todo se tiende.
  cetro_de_la_reina: (b, f) => {
    fogonazo(b, f, S(f, 4));
    const y0 = f.y - 22 + 9 * out(f.a * 2);
    const w = S(f, 7);
    const k = f.a > 0.6 ? 1 - (f.a - 0.6) / 0.4 : 1;
    for (let x = -w; x <= w; x++) {
      const pico = Math.abs(((x + w) % w) - w / 2) / (w / 2);
      const alto = 3 + Math.round(5 * (Math.abs(x) === w || x === 0 ? 1 : pico * 0.8));
      for (let y = 0; y < alto; y++)
        dith(b, f.x + x, y0 - y, c(f.id, y === alto - 1 ? 0 : y < 2 ? 3 : 2), k);
    }
    // Bajo la corona, un velo frío que cae.
    for (let i = 0; i < S(f, 26); i++) {
      const x = f.x + (h(f.seed, i) - 0.5) * w * 2.4;
      const y = y0 + 2 + ((h(f.seed, i + 30) + f.a * 1.3) % 1) * (f.floor - y0);
      if (f.a > 0.1) for (let e = 0; e < 3; e++) dith(b, x, y - e, c(f.id, 1 + e), k);
    }
  },
};

/** Los golpes normales: el mismo color y la misma idea, pero solo el tajo o lo que vuela. */
function viajeSimple(b: PixelBuffer, f: FxLeyenda): void {
  const x = f.x0 + (f.x - f.x0) * f.a;
  const cola = (n: number, tono: (d: number) => number, y: (d: number) => number = () => 0) => {
    for (let d = 0; d < n; d++) {
      const px = x - f.dir * d;
      if ((px - f.x0) * f.dir < 0) break;
      dith(b, px, f.y + y(d), tono(d), 1.25 - d / n);
    }
  };
  const bola = (r: number) => {
    for (let v = -r; v <= r; v++)
      for (let u = -r; u <= r; u++) {
        const d = Math.hypot(u, v);
        if (d <= r + 0.2) dot(b, x + u, f.y + v, c(f.id, d < r * 0.6 ? 0 : 2));
      }
  };
  switch (f.id) {
    case 'la_ultima_palabra': {
      const p = out(f.a * 2.4);
      const q = clamp01(f.a * 2 - 0.8);
      const x0 = f.x - f.dir * 3;
      linea(
        b,
        x0 + f.dir * 16 * q,
        f.y - 2 + 4 * q,
        x0 + f.dir * 16 * p,
        f.y - 2 + 4 * p,
        c(f.id, 0),
      );
      return;
    }
    case 'arco_de_la_luna_vieja':
      cola(16, (d) => c(f.id, d < 3 ? 0 : d < 8 ? 1 : 3));
      return;
    case 'arco_de_los_dos_vientos':
      cola(
        15,
        (d) => c(f.id, d < 3 ? 0 : 2),
        (d) => (d > 4 ? Math.sin(d * 0.6) * 1.6 : 0),
      );
      cola(
        15,
        (d) => c(f.id, d < 3 ? 0 : 4),
        (d) => (d > 4 ? -Math.sin(d * 0.6) * 1.6 : 0),
      );
      return;
    case 'baculo_del_primer_invierno':
      cola(9, () => c(f.id, 2));
      copo(b, f.id, x, f.y, 3, f.a * 4);
      return;
    case 'baculo_de_ceniza':
      cola(11, (d) => c(f.id, d < 6 ? 2 : 4));
      bola(2);
      return;
    case 'cetro_de_la_reina':
      cola(11, (d) => c(f.id, 2 + d / 6));
      bola(2);
      return;
    case 'varita_de_la_abuela_tormenta':
      if (f.a < 0.7) rayo(b, f, f.x0, f.y - 1, f.x, f.y);
      return;
    case 'mandoble_de_hierronegro':
      tajo(f, 11, 3, (px, py, u, k) => dot(b, px, py, c(f.id, k ? 4 : u > 0.5 ? 1 : 2)));
      return;
    default:
      tajo(f, 11, 2, (px, py, u, k) => dot(b, px, py, c(f.id, k + 1 + (1 - u) * 2)));
  }
}

/** Y al dar, una chispa de su color. */
function golpeSimple(b: PixelBuffer, f: FxLeyenda): void {
  const a = f.a / 0.45;
  if (a >= 1) return;
  if (a < 0.3)
    for (let d = -2; d <= 2; d++) {
      dot(b, f.x + d, f.y, c(f.id, Math.abs(d) < 2 ? 0 : 1));
      dot(b, f.x, f.y + d, c(f.id, Math.abs(d) < 2 ? 0 : 1));
    }
  for (let i = 0; i < 6; i++) {
    const an = (i * Math.PI) / 3 + h(f.seed, i);
    const r = 3 + out(a) * 6;
    dot(b, f.x + Math.cos(an) * r, f.y + Math.sin(an) * r, c(f.id, 1 + a * 2));
  }
}

/** `big` (el crítico): el efecto entero. El golpe normal: el sencillo. */
export function drawLeyenda(b: PixelBuffer, f: FxLeyenda): void {
  if (f.a < 0 || f.a >= 1) return;
  if (f.big) (f.fase === 'golpe' ? GOLPE : VIAJE)[f.id](b, f);
  else (f.fase === 'golpe' ? golpeSimple : viajeSimple)(b, f);
}

/** La luz que da sobre la gente y el suelo (`luces.ts`); el Hierronegro casi no da. */
export function luzLeyenda(
  f: FxLeyenda,
): { x: number; y: number; color: string; r: number; k: number } | null {
  if (f.a < 0 || f.a >= 1) return null;
  const clara = f.id !== 'mandoble_de_hierronegro';
  const x = f.fase === 'vuelo' ? f.x0 + (f.x - f.x0) * f.a : f.x;
  const k = f.fase === 'golpe' ? (1 - f.a) ** 1.3 : 0.5 * Math.sin(Math.PI * f.a);
  return {
    x,
    y: f.y,
    color: TONOS[f.id][2]!,
    r: f.big ? 54 : 26,
    k: (f.big ? k : k * 0.5) * (clara ? 0.8 : 0.35),
  };
}

/** Los del golpe de una legendaria: `p`, lo que lleva el golpe (0–1; da en 0,32). */
export function leyendaFx(
  id: LeyendaId,
  p: number,
  g: {
    /** Lo que lanza (arco o magia) o un tajo. */
    vuela: boolean;
    /** Cuándo sale lo que vuela (el arco, al soltar la cuerda). */
    sale?: number;
    /** De dónde sale y por dónde pasa el filo (o, si vuela, la mano). */
    x0: number;
    /** El centro del golpeado y la altura a la que le da. */
    x: number;
    y: number;
    dir: number;
    floor: number;
    crit: boolean;
    seed: number;
  },
): FxLeyenda[] {
  const base = { k: 'leyenda' as const, id, dir: g.dir, floor: g.floor, big: g.crit, seed: g.seed };
  const x = g.x - g.dir * 2;
  return [
    g.vuela
      ? {
          ...base,
          fase: 'vuelo',
          x0: g.x0,
          x,
          y: g.y,
          a: (p - (g.sale ?? 0.1)) / (0.34 - (g.sale ?? 0.1)),
        }
      : { ...base, fase: 'filo', x0: g.x0, x: g.x0, y: g.y, a: (p - 0.24) / 0.24 },
    { ...base, fase: 'golpe', x0: g.x0, x, y: g.y, a: (p - 0.32) / 0.66 },
  ];
}
