/**
 * Efectos de los ataques de los enemigos dibujados por código: el arco de un tajo, el polvo, la onda
 * de un pisotón, las estacas que salen del suelo, rayos, llamaradas… Se pintan sobre el fotograma ya
 * revelado, sin contorno. `u` es por dónde va el efecto (0, empieza; 1, se ha ido).
 */
import { azar, mezcla, tono, type Pt, type Rampa } from './pinceles';
import { PixelBuffer, bayer } from './pixel';
import { Talla } from './talla';

/** Un color de la lista según `v` (0, el primero; 1, el último). */
const de = (c: Rampa, v: number) =>
  c[Math.max(0, Math.min(c.length - 1, Math.floor(v * c.length)))]!;

/**
 * El arco de un tajo: una media luna alrededor de `o`, de radio `r`, que va del ángulo `a0` (la cola,
 * fina y deshecha) al `a1` (la punta, gruesa). `c`: de fuera de la luz al filo.
 */
export function tajo(
  b: PixelBuffer,
  o: Pt,
  r: number,
  g: number,
  a0: number,
  a1: number,
  c: Rampa,
  u = 0,
): void {
  const R = Math.ceil(r + 2);
  const signo = Math.sign(a1 - a0) || 1;
  const abre = Math.abs(a1 - a0);
  for (let y = Math.floor(o[1] - R); y <= o[1] + R; y++)
    for (let x = Math.floor(o[0] - R); x <= o[0] + R; x++) {
      const [dx, dy] = [x + 0.5 - o[0], y + 0.5 - o[1]];
      const d = Math.hypot(dx, dy);
      let a = (Math.atan2(dy, dx) - a0) * signo;
      a = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      if (a > abre) continue;
      const t = a / abre;
      const ancho = g * Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.9)) ** 0.8 * (1 - u * 0.6);
      const v = (d - (r - ancho)) / Math.max(1, ancho);
      if (v < 0 || v > 1) continue;
      if (bayer(x, y) > t * 1.9 - u * 1.2 + v * 0.25) continue;
      b.set(x, y, de(c, v * 0.72 + t * 0.34));
    }
}

/** Nubecillas de polvo que salen de `x` hacia los lados (o hacia `dir`) y se deshacen. */
export function polvo(
  b: PixelBuffer,
  x: number,
  suelo: number,
  u: number,
  ancho: number,
  c: Rampa,
  o: { n?: number; r?: number; dir?: number; semilla?: number } = {},
): void {
  const { n = 8, r = 4, dir = 0, semilla = 0 } = o;
  const s = 1 - (1 - u) ** 2;
  for (let i = 0; i < n; i++) {
    const lado = dir || (i % 2 ? 1 : -1);
    const q = azar(i * 7 + semilla);
    const cx = x + lado * ancho * s * (0.35 + q * 0.75);
    const cy = suelo - azar(i * 3 + semilla) * 3 - s * (2 + azar(i * 5 + semilla) * 7);
    const R = r * (0.7 + azar(i * 11 + semilla) * 0.7) * (1 - Math.max(0, u - 0.4) * 0.5);
    b.ellipse(cx, cy, R, R * 0.8, (px, py, d) =>
      bayer(px, py) < u * 1.3 - 0.35 + d * 0.25
        ? 0
        : tono(c, 0.75 - d * 0.3 - ((py - cy) / R) * 0.3, px, py, 0.3),
    );
  }
}

/** Píxeles sueltos que saltan desde un punto (chispas, esquirlas, gotas), con su caída. */
export function salta(
  b: PixelBuffer,
  o: Pt,
  u: number,
  c: Rampa,
  m: {
    n?: number;
    lejos?: number;
    alto?: number;
    cae?: number;
    tam?: number;
    semilla?: number;
  } = {},
): void {
  const { n = 10, lejos = 16, alto = 14, cae = 18, tam = 1, semilla = 0 } = m;
  for (let i = 0; i < n; i++) {
    if (azar(i * 13 + semilla) < u * 0.9 - 0.25) continue;
    const a = azar(i * 5 + semilla) * 2 - 1;
    const x = o[0] + a * lejos * u;
    const y =
      o[1] -
      (0.35 + azar(i * 3 + semilla) * 0.65) * alto * Math.sin(Math.PI * Math.min(1, u * 0.9)) +
      cae * u * u * 0.3;
    const t = i % 3 ? tam : tam + 1;
    b.rect(Math.round(x), Math.round(y), t, t, de(c, azar(i * 9 + semilla)));
  }
}

/** La onda de un pisotón: dos crestas que se alejan de `x` a ras de suelo. */
export function onda(
  b: PixelBuffer,
  x: number,
  suelo: number,
  u: number,
  largo: number,
  c: Rampa,
  lados: readonly number[] = [-1, 1],
  alto = 8,
): void {
  const d = largo * (1 - (1 - u) ** 1.6);
  const h = alto * (1 - u * 0.75);
  for (const s of lados)
    for (let i = 0; i < 14; i++) {
      const q = i / 13;
      const X = x + s * (d - i);
      const Y = h * Math.sin(Math.PI * Math.min(1, 0.18 + (1 - q) * 0.9)) ** 1.5 * (1 - q * 0.5);
      for (let j = 0; j < Math.max(1, Y); j++)
        if (bayer(Math.round(X), Math.round(suelo - j)) > u * 0.9 - 0.2 + q * 0.35)
          b.set(X, suelo - j, de(c, j / Math.max(1, Y)));
    }
}

/**
 * Estacas que salen del suelo (hielo, hueso, raíz): cada una `[x, alto, inclinación]`; `u`: 0, aún
 * bajo tierra; 1, del todo fuera.
 */
export function estacas(
  b: PixelBuffer,
  l: readonly (readonly [number, number, number])[],
  suelo: number,
  u: number,
  r: Rampa,
  ancho = 0.2,
  borde = '#0b0814',
): void {
  l.forEach(([x, alto, lado], i) => {
    const h = alto * Math.max(0, Math.min(1, u * 1.5 - i * (0.5 / l.length)));
    if (h < 1.5) return;
    const g = Math.max(1.4, alto * ancho);
    const q = new PixelBuffer(b.w, b.h);
    const punta: Pt = [x + lado * h, suelo + 1 - h];
    const m: Pt = [mezcla(x, punta[0], 0.45), mezcla(suelo + 1, punta[1], 0.45)];
    q.poly([[x - g, suelo + 1], [m[0] - g * 0.8, m[1]], punta, [x, suelo + 1]], (px, py) =>
      tono(r, 0.84, px, py, 0.3),
    );
    q.poly([[x, suelo + 1], punta, [m[0] + g * 0.8, m[1]], [x + g, suelo + 1]], (px, py) =>
      tono(r, 0.4, px, py, 0.3),
    );
    b.blit(q.outlined(() => borde).crop(1, 1, b.w, b.h), 0, 0);
  });
}

/** Un rayo quebrado de `a` a `z`, con `c` de dentro a fuera (corazón y halo). */
export function rayo(
  b: PixelBuffer,
  a: Pt,
  z: Pt,
  c: readonly string[],
  semilla = 0,
  quiebra = 5,
): Pt[] {
  const n = Math.max(3, Math.round(Math.hypot(z[0] - a[0], z[1] - a[1]) / 7));
  const l = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1;
  const [nx, ny] = [-(z[1] - a[1]) / l, (z[0] - a[0]) / l];
  const pts = Array.from({ length: n + 1 }, (_, i): Pt => {
    const u = i / n;
    const d = i && i < n ? (azar(i * 7 + semilla) - 0.5) * 2 * quiebra : 0;
    return [mezcla(a[0], z[0], u) + nx * d, mezcla(a[1], z[1], u) + ny * d];
  });
  const linea = (o: number, col: string) =>
    pts
      .slice(1)
      .forEach((p, i) =>
        b.line(pts[i]![0] + nx * o, pts[i]![1] + ny * o, p[0] + nx * o, p[1] + ny * o, col),
      );
  for (let i = c.length - 1; i > 0; i--) for (const s of [-i, i]) linea(s, c[i]!);
  linea(0, c[0]!);
  return pts;
}

/**
 * Un chorro (fuego, veneno, bruma) que sale de `o` hacia `a`: bolas que crecen al alejarse y se
 * deshacen al final. `t`, para que ondee; `u`, cuánto ha salido (0–1).
 */
export function chorro(
  b: PixelBuffer,
  o: Pt,
  a: number,
  largo: number,
  u: number,
  t: number,
  c: Rampa,
  abre = 0.24,
): void {
  const n = Math.round(largo / 1.6);
  for (let i = n; i >= 0; i--) {
    const q = i / n;
    if (q > u) continue;
    const d = q * largo;
    const ola =
      Math.sin(t * 2 + q * 9) * d * 0.07 + (azar(i * 7 + Math.round(t * 5)) - 0.5) * d * 0.14;
    const [cx, cy] = [
      o[0] + Math.cos(a) * d - Math.sin(a) * ola,
      o[1] + Math.sin(a) * d + Math.cos(a) * ola,
    ];
    const r = 1.2 + d * abre * (0.75 + azar(i * 3 + Math.round(t * 3)) * 0.5);
    b.ellipse(cx, cy, r, r, (x, y, e) => {
      if (bayer(x, y) < (q - 0.55) * 1.5 + e * 0.35) return b.get(x, y);
      return de(c, 1 - e * 0.55 - q * 0.45);
    });
  }
}

/** Una bola de energía con su halo y unas motas alrededor. `c`, de fuera al corazón. */
export function orbe(b: PixelBuffer, o: Pt, r: number, t: number, c: Rampa): void {
  b.ellipse(o[0], o[1], r * 1.6, r * 1.6, (x, y, d) =>
    bayer(x, y) < 0.3 + d * 0.5 ? b.get(x, y) : c[0]!,
  );
  b.ellipse(o[0], o[1], r, r, (x, y, d) => {
    const q = Math.hypot(x - o[0] + r * 0.3, y - o[1] + r * 0.3) / (r * 1.3);
    return de(c, 1 - d * 0.35 - q * 0.45);
  });
  for (let i = 0; i < 5; i++) {
    const a = t * 2 + (i * Math.PI * 2) / 5;
    const R = r * (1.5 + 0.3 * Math.sin(t * 3 + i));
    b.set(o[0] + Math.cos(a) * R, o[1] + Math.sin(a) * R * 0.9, c[c.length - 1 - (i % 2)]!);
  }
}

/** Un círculo mágico en el suelo: un anillo aplastado con marcas que giran. */
export function circulo(
  b: PixelBuffer,
  x: number,
  suelo: number,
  rx: number,
  t: number,
  c: Rampa,
  u = 0,
): void {
  const n = Math.round(rx * 5);
  const ry = rx * 0.22;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    if (azar(i) < u) continue;
    b.set(
      x + Math.cos(a) * rx,
      suelo + Math.sin(a) * ry,
      de(c, 0.5 + 0.5 * Math.sin(a * 3 + t * 2)),
    );
    b.set(x + Math.cos(a) * rx * 0.72, suelo + Math.sin(a) * ry * 0.72, c[0]!);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.5;
    b.rect(
      Math.round(x + Math.cos(a) * rx * 0.86),
      Math.round(suelo + Math.sin(a) * ry * 0.86),
      2,
      1,
      c[c.length - 1]!,
    );
  }
}

/** Arcos de sonido o de mirada que salen de `o` hacia `a`: `n`, cuántos; `u`, lo lejos que van. */
export function ecos(
  b: PixelBuffer,
  o: Pt,
  a: number,
  u: number,
  largo: number,
  c: Rampa,
  n = 3,
  abre = 0.6,
): void {
  for (let i = 0; i < n; i++) {
    const d = largo * (u - i * 0.2);
    if (d < 3) continue;
    const m = Math.max(4, Math.round(d * abre * 2));
    for (let j = -m; j <= m; j++) {
      const q = (j / m) * abre;
      const [x, y] = [o[0] + Math.cos(a + q) * d, o[1] + Math.sin(a + q) * d];
      if (bayer(Math.round(x), Math.round(y)) < u * 0.7 - 0.25 + Math.abs(j / m) * 0.3) continue;
      const col = de(c, 1 - i / n - Math.abs(j / m) * 0.3);
      b.set(x, y, col);
      b.set(x - Math.cos(a), y - Math.sin(a), col);
    }
  }
}

/** Rayas de velocidad hacia atrás desde la altura `y0` a la `y1`. */
export function rayas(
  b: PixelBuffer,
  x: number,
  y0: number,
  y1: number,
  largo: number,
  c: Rampa,
  semilla = 0,
  n = 6,
): void {
  for (let i = 0; i < n; i++) {
    const y = Math.round(mezcla(y0, y1, (i + azar(i + semilla) * 0.8) / n));
    const l = largo * (0.4 + azar(i * 5 + semilla) * 0.6);
    const x1 = x - azar(i * 3 + semilla) * 8;
    for (let j = 0; j < l; j++)
      if (bayer(Math.round(x1 - j), y) > (j / l) * 0.9) b.set(x1 - j, y, de(c, 1 - j / l));
  }
}

/** Un haz de luz de `a` a `z`, de medio ancho `g`, que tiembla con `t`: `c`, del borde al corazón. */
export function haz(b: PixelBuffer, a: Pt, z: Pt, g: number, t: number, c: Rampa): void {
  const l = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1;
  const [ux, uy] = [(z[0] - a[0]) / l, (z[1] - a[1]) / l];
  const R = g + 3;
  for (let y = Math.floor(Math.min(a[1], z[1]) - R); y <= Math.max(a[1], z[1]) + R; y++)
    for (let x = Math.floor(Math.min(a[0], z[0]) - R); x <= Math.max(a[0], z[0]) + R; x++) {
      const [dx, dy] = [x + 0.5 - a[0], y + 0.5 - a[1]];
      const u = dx * ux + dy * uy;
      if (u < 0 || u > l) continue;
      const v = Math.abs(-dx * uy + dy * ux);
      // El borde tiembla; en los anchos, menos y sin compás.
      const tiembla =
        Math.min(0.16, 1.2 / g) * Math.sin(u * 0.5 - t * 6 + (g > 8 ? 2 * Math.sin(u * 0.19) : 0));
      const ancho = g * Math.min(1, 0.45 + u / 14) * (1 + tiembla);
      if (v > ancho + 2) continue;
      if (v > ancho) {
        if (bayer(x, y) > 0.45) b.set(x, y, c[0]!);
        continue;
      }
      b.set(x, y, de(c, 1 - (v / Math.max(1, ancho)) * 0.85));
    }
}

/** Una ola que rompe hacia la derecha, con la cresta en `x`: `c`, del fondo a la espuma. */
export function ola(
  b: PixelBuffer,
  x: number,
  suelo: number,
  alto: number,
  cola: number,
  t: number,
  c: Rampa,
  u = 0,
): void {
  const r = alto * 0.36;
  const h = (d: number) =>
    d > 0
      ? 0
      : alto * Math.max(0, 1 + d / cola) ** 1.5 * (1 + 0.05 * Math.sin(d * 0.5 + t * 2)) +
        Math.max(0, 1 + d / cola) * 1.2 * Math.sin(d * 0.9 + t * 3);
  for (let y = Math.floor(suelo - alto - 4); y <= suelo; y++)
    for (let X = Math.floor(x - cola); X <= x + r * 2.4; X++) {
      const [d, v] = [X + 0.5 - x, suelo - y];
      const arriba = h(d);
      let fondo = -1;
      if (d <= 0 && v < arriba) fondo = arriba - v;
      else if (d > 0) {
        // El rizo: un gancho que se echa hacia delante; y el pie de la ola, hueco por delante.
        const [ex, ey] = [d / 1.15, v - (alto - r)];
        const e = Math.hypot(ex, ey);
        const hueco = Math.hypot(ex - r * 0.3, ey + r * 0.34);
        const pie = alto * 0.66 * Math.max(0, 1 - d / (r * 1.7)) ** 2.2;
        if (e < r && hueco > r * 0.74 && ey > -r * 0.62) fondo = r - e;
        else if (v < pie) fondo = pie - v < 1.2 ? alto * 0.3 : alto * (0.5 + 0.3 * (1 - v / pie));
      }
      if (fondo < 0 || bayer(X, y) < u * 1.15) continue;
      const veta = Math.sin((d * 0.5 + v * 0.9) * 0.55 - t * 2) > 0.72 ? 0.2 : 0;
      b.set(X, y, fondo < 1.6 ? c[c.length - 1]! : de(c, 0.8 - (fondo / alto) * 0.8 + veta));
    }
  // La espuma que salta.
  for (let i = 0; i < 12; i++) {
    const a = azar(i * 7 + Math.floor(t * 3));
    b.set(
      x + r * (0.2 + a * 1.9),
      suelo - alto - 2 + azar(i * 3 + Math.floor(t * 3)) * alto * 0.5,
      c[c.length - 1 - (i % 2)]!,
    );
  }
}

/**
 * Una ráfaga (ventisca, arena, esporas): vetas que salen de `o` hacia `a` y se abren, con un velo
 * detrás. `u`: hasta dónde ha llegado (de 0 a 1); `t` las mueve.
 */
export function rafaga(
  b: PixelBuffer,
  o: Pt,
  a: number,
  largo: number,
  u: number,
  t: number,
  c: Rampa,
  abre = 0.34,
  n = 46,
): void {
  const L = largo * u;
  for (let y = Math.floor(o[1] - L); y <= o[1] + L; y++)
    for (let x = Math.floor(o[0] - L); x <= o[0] + L; x++) {
      const [dx, dy] = [x + 0.5 - o[0], y + 0.5 - o[1]];
      const d = Math.hypot(dx, dy);
      if (d > L || d < 2) continue;
      let q = Math.atan2(dy, dx) - a;
      q = Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) / abre;
      const v = (1 - q) * (1 - (d / L) * 0.75) * 0.5;
      if (q < 1 && bayer(x, y) < v) b.set(x, y, c[0]!);
    }
  for (let i = 0; i < n; i++) {
    const q = a + (azar(i * 3.1) - 0.5) * 2 * abre;
    const d = ((azar(i * 7.7) + t) % 1) * L;
    const l = 2 + azar(i * 5.3) * 5 * (0.4 + d / largo);
    const col = de(c, 0.35 + azar(i * 2.3) * 0.65);
    for (let j = 0; j < l; j += 0.8)
      b.set(o[0] + Math.cos(q) * (d - j), o[1] + Math.sin(q) * (d - j), col);
  }
}

/** La sombra de quien salta: un óvalo en el suelo, más chico cuanto más alto. */
export const sombra = (b: PixelBuffer, x: number, suelo: number, rx: number) => {
  for (let v = -1; v <= 1; v++)
    for (let d = -Math.round(rx); d <= rx; d++)
      if (Math.abs(d) < rx * (v ? 0.72 : 1) - (v < 0 ? 2 : 0)) b.set(x + d, suelo + v, '#2a2734');
};

/**
 * Un bloque arrancado del suelo: la cara de delante, las de los lados y el canto de arriba, cada una
 * con la luz de hacia dónde mira, y alguna grieta.
 */
export function bloque(b: PixelBuffer, o: Pt, r: number, a: number, c: Rampa): void {
  const q = new PixelBuffer(b.w, b.h);
  const esquina = (i: number, k: number, x: number, y: number): Pt => {
    const g = a + ((i + (azar(i * 7 + 2) - 0.5) * 0.5) / 7) * Math.PI * 2;
    const d = r * k * (0.86 + azar(i * 5 + 3) * 0.3);
    return [o[0] + x + Math.cos(g) * d * 1.14, o[1] + y + Math.sin(g) * d * 0.9];
  };
  const fuera = Array.from({ length: 7 }, (_, i) => esquina(i, 1, 0, 0));
  const cara = Array.from({ length: 7 }, (_, i) => esquina(i, 0.58, r * 0.12, r * 0.14));
  fuera.forEach((p, i) => {
    const j = (i + 1) % 7;
    const m = [(p[0] + fuera[j]![0]) / 2 - o[0], (p[1] + fuera[j]![1]) / 2 - o[1]] as const;
    const l = Math.hypot(m[0], m[1]) || 1;
    const k = 0.5 + ((-m[0] * 0.5 - m[1] * 0.86) / l) * 0.46;
    q.poly([p, fuera[j]!, cara[j]!, cara[i]!], (x, y) => tono(c, k, x, y, 0.16));
  });
  q.poly(cara, (x, y) => tono(c, 0.56 - ((y - o[1]) / r) * 0.16, x, y, 0.2));
  q.line(cara[1]![0], cara[1]![1], o[0] + r * 0.1, o[1] + r * 0.2, c[0]!);
  q.line(o[0] + r * 0.1, o[1] + r * 0.2, cara[4]![0], cara[4]![1], c[0]!);
  b.blit(q.outlined(() => '#14121c').crop(1, 1, b.w, b.h), 0, 0);
}

/** Una cadena de eslabones entre dos puntos, que cuelga `cae` píxeles en medio. */
export function cadena(b: PixelBuffer, a: Pt, z: Pt, cae: number, c: Rampa): void {
  const l = Math.hypot(z[0] - a[0], z[1] - a[1]);
  const n = Math.max(2, Math.round(l / 3));
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const [x, y] = [
      Math.round(a[0] + (z[0] - a[0]) * u),
      Math.round(a[1] + (z[1] - a[1]) * u + Math.sin(Math.PI * u) * cae),
    ];
    if (i % 2) b.rect(x - 1, y, 3, 1, c[1]!);
    else {
      b.rect(x - 1, y - 1, 3, 3, c[0]!);
      b.set(x, y, c[2]!);
    }
  }
}

/**
 * Lo que brota del suelo y se enrosca (raíces, costillas): cada una `[x, alto, hacia dónde]`; `u`,
 * cuánto ha salido. `pua`, de qué color son las espinas, si las lleva.
 */
export function brotan(
  b: PixelBuffer,
  l: readonly (readonly [number, number, number])[],
  suelo: number,
  u: number,
  r: Rampa,
  o: { g?: number; riza?: number; pua?: Rampa; punta?: number; largo?: number } = {},
): void {
  const { g = 4.6, riza = 2.9, pua, punta = 0.78, largo = 3 } = o;
  l.forEach(([x, alto, lado], i) => {
    const q = Math.max(0, Math.min(1, u * 1.5 - i * (0.5 / l.length)));
    if (q < 0.1) return;
    const s = new Talla(b.w, b.h);
    const n = Math.max(3, Math.round(16 * q));
    const paso = (alto * 1.35) / 16;
    const pts: Pt[] = [[x, suelo + 2]];
    for (let j = 0; j < n; j++) {
      const a = -Math.PI / 2 + lado * (j / 15) ** 1.7 * riza - lado * 0.12;
      const p = pts[j]!;
      pts.push([p[0] + Math.cos(a) * paso, p[1] + Math.sin(a) * paso]);
    }
    if (pua)
      for (let j = 3; j < n - 1; j += 3) {
        const [p, z] = [pts[j]!, pts[j + 1]!];
        const k = (j % 2 ? 1 : -1) * (g * 0.5 + largo);
        const d = Math.hypot(z[0] - p[0], z[1] - p[1]) || 1;
        const [nx, ny] = [-(z[1] - p[1]) / d, (z[0] - p[0]) / d];
        s.trazo([p, [p[0] + nx * k, p[1] + ny * k - 1]], [1.9, 0.6], pua, { luz: 0.1 });
      }
    s.trazo(pts, (v) => g * (1 - v * punta) + 0.7, r, { luz: i % 2 ? -0.08 : 0.04 });
    b.blit(s.borra((_, y) => y > suelo + 1).revela(), 0, 0);
  });
}
