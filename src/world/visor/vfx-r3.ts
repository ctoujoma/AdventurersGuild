/**
 * Los efectos de R3 (catálogo aprobado el 20 dic: `docs/combate-rumbo.md`, R3c; bocetos en
 * `tools/r3c-efectos.html`). Cada especial tiene su color (lo que dice qué reacción lo para), pero
 * **su elemento es el suyo** (el fuego es fuego): el color va en la **firma** (opción B), que es
 * lo mismo para todos en cuatro momentos:
 *
 * - **Aviso:** un aro fino del color en el suelo, bajo quien lo lanza o bajo los que va a alcanzar
 *   (`firma`), y su icono encima (`icono`), que late.
 * - **Golpe:** destello blanco de un instante, aro que se abre y chispas del color (`golpe`).
 * - **Parado** (la reacción buena): el especial se rompe en trozos del color de la reacción, aro
 *   grande y «¡Parado!» (`parado`): lo más vistoso, es el premio.
 * - **Lo que deja:** el estado, en el cuerpo mientras dura (`estado`: veneno, clavado, aturdido,
 *   sangrado).
 *
 * Y los diez que faltaban: salto (`arco`, `estela`), interponerse (`escudo`), desviar
 * (`desviada`), atrapar al vuelo (`bolt` dorado), muro (`muro`), purificar (`columna`), desgarro
 * (`claw` y sangrado), trampa (`cepo`), pisotón (`onda`) e interrumpir (`circulo`, `daga`).
 *
 * **Sin tapar a los héroes** (usuario): lo del suelo va bajo la gente (`drawR3Suelo`, antes de
 * pegar los muñecos); lo que brilla, a su lado y corto; nada tiñe el dibujo entero de nadie (la luz
 * de `luces.ts` solo le enciende el perfil).
 *
 * Como `vfx.ts`: todo sale del tiempo (`a`, 0–1, o `t` en s) y de una semilla, sin estado; al
 * píxel y sin transparencias (tramado Bayer).
 */
import { PixelBuffer, bayer } from '../../art/pixel';
import { luzAt, tintColor, type Luz } from './luz';
import { digits, palabra } from './pintar';
import { hash } from './tonos';
import { blend, clamp01, col, dith, dot, puff, type Spr } from './vfx-util';

/** Los siete colores de R3 (el de lo que hace el especial). */
export type ColorR3 = 'rojo' | 'naranja' | 'azul' | 'verde' | 'morado' | 'amarillo' | 'negro';

/** Los tonos de cada color: el de base, el claro (lo que brilla) y el oscuro (el borde). */
export const TONO_R3: Readonly<Record<ColorR3, { base: string; claro: string; osc: string }>> = {
  rojo: { base: '#e43b44', claro: '#f6757a', osc: '#a22633' },
  naranja: { base: '#f77622', claro: '#feae34', osc: '#be4a2f' },
  azul: { base: '#0099db', claro: '#2ce8f5', osc: '#124e89' },
  verde: { base: '#63c74d', claro: '#b4e86a', osc: '#3e8948' },
  morado: { base: '#9b5fc0', claro: '#c27ce8', osc: '#68386c' },
  amarillo: { base: '#fee761', claro: '#ffffff', osc: '#feae34' },
  negro: { base: '#3a4466', claro: '#8b9bb4', osc: '#181425' },
};

/** Los estados que se ven en el cuerpo mientras duran. */
export type EstadoR3 = 'veneno' | 'clavado' | 'aturdido' | 'sangrado' | 'maldito';

export type FxR3 =
  // ---- La firma y los cuatro momentos.
  /** El aro fino del color en el suelo (`rx` de medio ancho), que late mientras avisa. */
  | { k: 'firma'; x: number; floor: number; rx: number; color: ColorR3; a: number }
  /** El icono del color sobre quien lo lanza (`y`: su cabeza), que late. */
  | { k: 'icono'; x: number; y: number; color: ColorR3; a: number }
  /**
   * El golpe: destello, aro que se abre y chispas del color. `big`: más grande y más chispas.
   * `lado` (±1): solo hacia ese lado (el de fuera del cuerpo del golpeado: no le tapa).
   */
  | {
      k: 'golpe';
      x: number;
      y: number;
      color: ColorR3;
      a: number;
      big?: boolean;
      seed: number;
      lado?: number;
    }
  /** Parado: trozos del color de la reacción, aro grande y el texto (si lo trae). */
  | {
      k: 'parado';
      x: number;
      y: number;
      floor: number;
      color: ColorR3;
      a: number;
      seed: number;
      texto?: string;
      /** Solo la palabra (la reacción trae su propio dibujo). */
      corto?: boolean;
    }
  /** Salta un rasgo: un aro fino de su color y chispas que suben (`moneda`: una que gira). */
  | {
      k: 'rasgo';
      x: number;
      y: number;
      floor: number;
      hex: string;
      a: number;
      seed: number;
      moneda?: boolean;
    }
  /**
   * Un estado en el cuerpo de `spr` (`t`: segundos desde que empezó, en bucle). `cifra`: lo que
   * quita cada gota del sangrado (sale pequeña, encima).
   */
  | { k: 'estado'; estado: EstadoR3; spr: Spr; t: number; seed: number; cifra?: number }
  // ---- Los diez.
  /** El arco del salto marcado antes (puntos del color que se encienden de atrás adelante). */
  | {
      k: 'arco';
      x0: number;
      x1: number;
      floor: number;
      h: number;
      color: ColorR3;
      a: number;
    }
  /** Estela del color detrás de quien salta o corre (`pts`: dónde estuvo, del más viejo al último). */
  | { k: 'estela'; pts: readonly [number, number][]; color: ColorR3 }
  /** El escudo que destella al parar (en `x`, `y`, de cara a `dir`). */
  | { k: 'escudo'; x: number; y: number; dir: number; color: ColorR3; a: number }
  /** La flecha desviada: sale hacia arriba girando desde `x`, `y` hacia `dir`. */
  | { k: 'desviada'; x: number; y: number; dir: number; a: number }
  /** El muro de escudos que sube delante del grupo (en `x`), con su destello al recibir. */
  | { k: 'muro'; x: number; floor: number; h: number; a: number; golpe: number; seed: number }
  /** La columna de luz que cae sobre uno (purificar). */
  | {
      k: 'columna';
      x: number;
      floor: number;
      top: number;
      a: number;
      seed: number;
      /** Luz sagrada: más estrecha, rellena de luz (tramada, deja ver) y cae más despacio. */
      lleno?: boolean;
    }
  /** El cepo en el suelo: `cierra` (0–1) lo que lleva cerrándose (antes de 0, abierto). */
  | { k: 'cepo'; x: number; floor: number; cierra: number; t: number }
  /** La onda del pisotón que corre por el suelo desde `x` hacia `dir`. */
  | { k: 'onda'; x: number; floor: number; dir: number; len: number; a: number; seed: number }
  /** El círculo de quien conjura, cura o invoca: runas del color que giran a sus pies. */
  | { k: 'circulo'; x: number; floor: number; r: number; color: ColorR3; a: number; t: number }
  /** La maldición que vuela: la calavera, con su cola, de quien la lanza a su blanco. */
  | {
      k: 'maldicion';
      x0: number;
      y0: number;
      x1: number;
      y1: number;
      a: number;
      seed: number;
    }
  /** El cuchillo que vuela (interrumpir), de `x0` a `x1`. */
  | { k: 'daga'; x0: number; x1: number; y: number; a: number }
  /**
   * Una bola de fuego en (`x`, `y`) de radio `r`: núcleo macizo (blanco y amarillo), naranja y el
   * borde rojo, que tiembla como una llama (`t` en s; `dir`, hacia dónde va: la cola, detrás).
   */
  | { k: 'bola'; x: number; y: number; r: number; t: number; dir: number }
  /**
   * Una nube tóxica sobre la zona (`x` en medio, `w` de ancho, `h` de alto desde el suelo): bocanadas
   * verdes tramadas que se arremolinan despacio, más densas abajo y en el medio; entra (`a` 0–0.2),
   * se queda y se deshace (desde 0.8). `t`, en s, para el remolino.
   */
  | {
      k: 'nube';
      x: number;
      floor: number;
      w: number;
      h: number;
      a: number;
      t: number;
      seed: number;
    };

const KINDS = new Set([
  'firma',
  'icono',
  'golpe',
  'parado',
  'rasgo',
  'estado',
  'arco',
  'estela',
  'escudo',
  'desviada',
  'muro',
  'columna',
  'cepo',
  'onda',
  'circulo',
  'maldicion',
  'daga',
  'bola',
  'nube',
]);
export const isR3 = (f: { k: string }): f is FxR3 => KINDS.has(f.k);

const WHITE = col('#ffffff');
const STEEL = col('#c0cbdc');
const SHADE = col('#8b9bb4');
const IRON = col('#5a6988');
const GOLD = col('#feae34');
const LEMON = col('#fee761');
const tono = (c: ColorR3) => ({
  base: col(TONO_R3[c].base),
  claro: col(TONO_R3[c].claro),
  osc: col(TONO_R3[c].osc),
});

/** Un aro de puntos (elipse) con `paso` grados entre punto y punto. */
function aro(
  b: PixelBuffer,
  x: number,
  y: number,
  rx: number,
  ry: number,
  c: (i: number) => number | null,
  n = 32,
): void {
  for (let i = 0; i < n; i++) {
    const an = (i / n) * Math.PI * 2;
    const k = c(i);
    if (k !== null) dot(b, x + Math.cos(an) * rx, y + Math.sin(an) * ry, k);
  }
}

// ---------- Lo que va en el suelo, bajo la gente ----------

/** Lo de R3 que va en el suelo (antes de pegar a la gente: no les tapa los pies). */
export function drawR3Suelo(b: PixelBuffer, fx: readonly FxR3[], l: Luz): void {
  for (const f of fx) {
    if (f.k === 'firma') firma(b, f);
    else if (f.k === 'arco') arco(b, f);
    else if (f.k === 'onda') onda(b, f, l);
    else if (f.k === 'cepo' && f.cierra < 0) cepo(b, f, l);
    else if (f.k === 'circulo') circulo(b, f);
    else if (f.k === 'estado' && f.estado === 'clavado') clavado(b, f);
  }
}

/** Lo de R3 que brilla, por encima (a su lado, corto). */
export function drawR3Glow(b: PixelBuffer, fx: readonly FxR3[], l: Luz): void {
  for (const f of fx) {
    if (f.k === 'icono') icono(b, f);
    else if (f.k === 'golpe') golpe(b, f);
    else if (f.k === 'parado') parado(b, f);
    else if (f.k === 'rasgo') rasgo(b, f);
    else if (f.k === 'estado' && f.estado !== 'clavado') estado(b, f, l);
    else if (f.k === 'estela') estela(b, f);
    // El cepo cerrado, por encima: muerde la pata.
    else if (f.k === 'cepo' && f.cierra >= 0) cepo(b, f, l);
    else if (f.k === 'escudo') escudo(b, f);
    else if (f.k === 'desviada') desviada(b, f, l);
    else if (f.k === 'muro') muro(b, f);
    else if (f.k === 'columna') columna(b, f);
    else if (f.k === 'daga') daga(b, f);
    else if (f.k === 'maldicion') {
      if (f.a < 0 || f.a >= 1) continue;
      const y = f.y0 + (f.y1 - f.y0) * f.a - Math.sin(f.a * Math.PI) * 12;
      maldito(b, Math.round(f.x0 + (f.x1 - f.x0) * f.a), Math.round(y), f.a * 3, f.seed);
    } else if (f.k === 'bola') bola(b, f);
    else if (f.k === 'nube') nube(b, f, l);
  }
}

/**
 * La firma: un aro del color en el suelo (de dos píxeles, con su borde oscuro por fuera para que se
 * lea en la hierba y en la arena), que gira despacio, y un pulso que se abre desde dentro.
 */
function firma(b: PixelBuffer, f: Extract<FxR3, { k: 'firma' }>): void {
  if (f.a < 0 || f.a >= 1) return;
  const c = tono(f.color);
  const gira = Math.floor(f.a * 30);
  // Entra abriéndose y se va apagando en tramado al final.
  const abre = 1 - (1 - clamp01(f.a / 0.15)) ** 2;
  const rx = f.rx * (0.5 + 0.5 * abre);
  const ry = Math.max(2, rx * 0.22);
  const y = f.floor + 1;
  const n = Math.max(20, Math.round(rx * 3));
  const fuera = (i: number) => f.a > 0.85 && bayer(i, 3) < (f.a - 0.85) / 0.15;
  // El borde oscuro, por fuera.
  aro(b, f.x, y, rx + 1, ry + 1, (i) => (fuera(i) ? null : c.osc), n);
  // El aro: tramos de base con un trozo claro que da la vuelta.
  aro(b, f.x, y, rx, ry, (i) => (fuera(i) ? null : (i + gira) % 6 < 2 ? c.claro : c.base), n);
  // El pulso: cada medio segundo (más o menos), un aro claro que sale de dentro y se deshace.
  const u = (f.a * 4) % 1;
  if (f.a < 0.85)
    aro(
      b,
      f.x,
      y,
      rx * (0.3 + u * 0.7),
      ry * (0.3 + u * 0.7),
      (i) => (bayer(i, 1) < u * 1.1 ? null : c.claro),
      n,
    );
}

/** El icono: un rombo del color con su borde oscuro y un punto blanco que late. */
function icono(b: PixelBuffer, f: Extract<FxR3, { k: 'icono' }>): void {
  if (f.a < 0 || f.a >= 1) return;
  const c = tono(f.color);
  // Sube un poco al aparecer y late.
  const y = Math.round(f.y - 4 - clamp01(f.a / 0.12) * 2);
  const late = Math.sin(f.a * Math.PI * 10) > 0;
  for (let dy = -3; dy <= 3; dy++)
    for (let dx = -3; dx <= 3; dx++) {
      const d = Math.abs(dx) + Math.abs(dy);
      if (d > 3) continue;
      dot(b, f.x + dx, y + dy, d === 3 ? c.osc : d === 0 ? (late ? WHITE : c.claro) : c.base);
    }
}

/** Golpe: un instante blanco, el aro del color que se abre y chispas que caen. */
function golpe(b: PixelBuffer, f: Extract<FxR3, { k: 'golpe' }>): void {
  const { x, y, a } = f;
  if (a < 0 || a >= 1) return;
  const c = tono(f.color);
  const R = f.big ? 1.5 : 1;
  if (a < 0.12) {
    // El destello: núcleo blanco y cruz.
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++)
        if (dx * dx + dy * dy <= 5 * R) dot(b, x + dx, y + dy, WHITE);
    for (let d = 3; d <= 6 * R; d++) {
      const k = d > 5 * R ? c.claro : WHITE;
      dot(b, x + d, y, k);
      dot(b, x - d, y, k);
      dot(b, x, y + d, k);
      dot(b, x, y - d, k);
    }
    return;
  }
  const u = (a - 0.12) / 0.88;
  const e = 1 - (1 - u) ** 2;
  // Dos aros que se abren (el de fuera, claro y deprisa; el de dentro, del color), y se rompen
  // en tramado.
  const r = (4 + e * 11) * R;
  // Con `lado`, solo la media vuelta de fuera.
  const fuera = (i: number, n: number) =>
    !f.lado || Math.cos((i / n) * Math.PI * 2) * f.lado > -0.2;
  aro(
    b,
    x,
    y,
    r,
    r * 0.8,
    (i) => (!fuera(i, 32) || bayer(i, Math.floor(u * 8)) < u ? null : c.claro),
    32,
  );
  if (u < 0.6)
    aro(
      b,
      x,
      y,
      r * 0.6,
      r * 0.48,
      (i) => (!fuera(i, 24) || i % 2 || bayer(i, 2) < u / 0.6 ? null : c.base),
      24,
    );
  // Las chispas: rayitas que salen, caen un poco y se apagan (de cabeza blanca).
  const n = f.big ? 16 : 10;
  for (let i = 0; i < n; i++) {
    const h = hash(f.seed * 19 + i * 7);
    let an = (i / n) * Math.PI * 2 + h;
    // Con `lado`, las chispas saltan hacia fuera.
    if (f.lado && Math.cos(an) * f.lado < 0) an = Math.PI - an;
    const v = (7 + h * 10) * R;
    const pos = (q: number) =>
      [x + Math.cos(an) * v * q, y + Math.sin(an) * v * q + 12 * q * q] as const;
    if (u > 0.6 && bayer(i, 1) < (u - 0.6) / 0.4) continue;
    const [px, py] = pos(e);
    const [qx, qy] = pos(Math.max(0, e - 0.12));
    dot(b, qx, qy, u < 0.5 ? c.base : c.osc);
    dot(b, px, py, i % 3 === 0 || u < 0.25 ? WHITE : c.claro);
  }
}

/** Parado: los trozos del especial salen del color de la reacción; aro grande; el texto. */
function parado(b: PixelBuffer, f: Extract<FxR3, { k: 'parado' }>): void {
  const { x, y, a } = f;
  if (a < 0 || a >= 1) return;
  const c = tono(f.color);
  if (!f.corto) {
    if (a < 0.08) {
      // Un instante: un estallido blanco grande.
      for (let dy = -4; dy <= 4; dy++)
        for (let dx = -4; dx <= 4; dx++) if (dx * dx + dy * dy <= 14) dot(b, x + dx, y + dy, WHITE);
    }
    // El aro grande, doble, que se abre deprisa.
    const u = clamp01(a / 0.5);
    if (u < 1) {
      const r = 6 + u * 22;
      aro(b, x, y, r, r * 0.6, (i) => (bayer(i, 2) < u ? null : i % 2 ? c.claro : WHITE), 40);
      if (u < 0.7) aro(b, x, y, r * 0.65, r * 0.4, (i) => (i % 2 ? null : c.base), 28);
    }
    // Los trozos: rectangulitos que saltan, giran (cambian de forma) y caen al suelo.
    for (let i = 0; i < 14; i++) {
      const h1 = hash(f.seed * 31 + i * 5);
      const h2 = hash(f.seed * 7 + i * 11);
      const an = -Math.PI / 2 + (h1 - 0.5) * Math.PI * 1.6;
      const v = 18 + h2 * 22;
      const t = a * 1.3;
      const px = x + Math.cos(an) * v * t;
      let py = y + Math.sin(an) * v * t + 46 * t * t;
      if (py > f.floor) py = f.floor;
      if (a > 0.7 && bayer(i, 5) < (a - 0.7) / 0.3) continue;
      const k = i % 4 === 0 ? WHITE : i % 2 ? c.claro : c.base;
      dot(b, px, py, k);
      // De dos píxeles: horizontal o vertical según gira.
      if (Math.floor(a * 12 + i) % 2) dot(b, px + 1, py, k);
      else dot(b, px, py + 1, k);
    }
  }
  // El texto, encima, que sube un poco y se va.
  if (f.texto && a > 0.05 && a < 0.75) {
    // (Sin salirse por los lados: en el móvil, los de atrás van pegados al borde.)
    const X = Math.max(20, Math.min(b.w - 20, x));
    palabra(b, f.texto, X, y - 22 - Math.round(a * 6), TONO_R3[f.color].claro, '#181425');
  }
}

/** Salta un rasgo: el aro se abre a sus pies y sube, con chispas; al codicioso, además, la moneda. */
function rasgo(b: PixelBuffer, f: Extract<FxR3, { k: 'rasgo' }>): void {
  const { x, a } = f;
  if (a < 0 || a >= 1) return;
  const c = col(f.hex);
  const u = clamp01(a / 0.45);
  if (u < 1) {
    const y = f.floor - 2 - u * 18;
    const r = 7 + u * 3;
    aro(b, x, y, r, r * 0.35, (i) => (bayer(i, 1) < u * u ? null : i % 3 ? c : WHITE), 26);
  }
  for (let i = 0; i < 8; i++) {
    const h1 = hash(f.seed * 13 + i * 7);
    const h2 = hash(f.seed * 5 + i * 3);
    const t = a * 1.5 - h2 * 0.4;
    if (t < 0 || t > 1 || bayer(i, 3) < t - 0.5) continue;
    const px = x + (h1 - 0.5) * 20;
    const py = f.floor - 4 - t * (16 + h2 * 10);
    dot(b, px, py, i % 3 ? c : WHITE);
    if (i % 2) dot(b, px, py + 1, c);
  }
  if (f.moneda && a < 0.8) {
    // La moneda: salta, gira (ancha, estrecha, canto) y cae en su mano.
    const t = a / 0.8;
    const cy = f.y - 14 - Math.round(56 * t * (1 - t));
    const w = [2, 1, 0, 1][Math.floor(a * 26) % 4]!;
    const osc = col('#c28a1e');
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -w; dx <= w; dx++) {
        if (Math.abs(dy) === 2 && Math.abs(dx) === 2) continue;
        dot(b, x + dx, cy + dy, dx === -w && dy < 1 ? WHITE : dx === w || dy === 2 ? osc : c);
      }
  }
}

/** Una burbuja hueca (`r` 1 o 2) con su brillo. */
function burbuja(
  b: PixelBuffer,
  x: number,
  y: number,
  r: number,
  borde: number,
  luz: number,
): void {
  if (r <= 1) {
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ] as const)
      dot(b, x + dx, y + dy, borde);
    dot(b, x, y, luz);
    return;
  }
  aro(b, x, y, 2, 2, () => borde, 12);
  dot(b, x - 1, y - 1, luz);
}

/** Una estrella de cinco píxeles (`k` en el centro). */
function estrella(b: PixelBuffer, x: number, y: number, k: number, brazo: number): void {
  dot(b, x, y, k);
  dot(b, x - 1, y, brazo);
  dot(b, x + 1, y, brazo);
  dot(b, x, y - 1, brazo);
  dot(b, x, y + 1, brazo);
}

/** Lo que se ve en el cuerpo mientras dura el estado (veneno, aturdido, sangrado). */
function estado(b: PixelBuffer, f: Extract<FxR3, { k: 'estado' }>, l: Luz): void {
  const { spr: s, t } = f;
  const top = s.feet - s.fy;
  if (f.estado === 'veneno') {
    // Burbujas verdes que suben de la cabeza, se mecen y revientan en un chispazo claro.
    const verde = col('#63c74d');
    const claro = col('#b4e86a');
    const osc = col('#3e8948');
    for (let i = 0; i < 5; i++) {
      const u = (t * 0.7 + i / 5) % 1;
      const bx = s.x - 4 + Math.round(hash(f.seed + i) * 8) + Math.round(Math.sin(u * 7 + i) * 1.5);
      const by = top + 4 - u * 14;
      if (u > 0.86) {
        // Revienta: cuatro puntos que se abren.
        const k = 1 + Math.round((u - 0.86) * 14);
        dot(b, bx - k, by, claro);
        dot(b, bx + k, by, claro);
        dot(b, bx, by - k, claro);
        dot(b, bx, by + k, claro);
        continue;
      }
      burbuja(b, bx, by, i % 2 ? 1 : 2, i % 3 ? verde : osc, claro);
    }
    // Una gota que cae de vez en cuando (el veneno chorrea).
    const g = (t * 0.9) % 1;
    if (g < 0.5) dot(b, s.x + 3, top + 8 + g * 16, verde);
  } else if (f.estado === 'aturdido') {
    // Tres estrellas que giran sobre la cabeza: las de delante, claras; las de detrás, oro.
    for (let i = 0; i < 3; i++) {
      const an = t * 4.5 + (i * Math.PI * 2) / 3;
      const sx = s.x + Math.cos(an) * 7;
      const sy = top - 3 + Math.sin(an) * 2;
      const front = Math.sin(an) > 0;
      estrella(b, sx, sy, front ? WHITE : LEMON, front ? LEMON : GOLD);
    }
  } else if (f.estado === 'maldito') {
    maldito(b, s.x, top - 7 + Math.round(Math.sin(t * 3)), t, f.seed);
  } else if (f.estado === 'sangrado') {
    // Gotas rojas que caen del cuerpo cada tanto y salpican al suelo, donde va quedando un charco.
    const rojo = col('#e43b44');
    const osc = col('#a22633');
    const ciclo = Math.floor(t * 1.4);
    const u = (t * 1.4) % 1;
    // Caen por un costado (de uno y otro, por turnos): no sobre el dibujo.
    const lado = ciclo % 2 ? 1 : -1;
    const gx = s.x + lado * (Math.round(s.img.w / 2) - 3 + Math.round(hash(f.seed + ciclo) * 2));
    const gy = top + 8 + u * (s.fy - 8);
    if (u < 0.9) {
      dot(b, gx, gy, rojo);
      dot(b, gx, gy + 1, rojo);
      dot(b, gx, gy - 1, osc);
    } else {
      dot(b, gx - 1, s.feet - 1, rojo);
      dot(b, gx + 1, s.feet - 1, rojo);
      dot(b, gx - 2, s.feet, osc);
      dot(b, gx + 2, s.feet, osc);
    }
    // El charco, a los dos lados de los pies: crece con las gotas.
    const w = Math.min(4, 1 + Math.floor(ciclo / 2));
    for (const ld of [-1, 1])
      for (let d = 0; d < w; d++) {
        const x = s.x + ld * (Math.round(s.img.w / 2) - 4 + d);
        dot(b, x, s.feet + 1, tintColor(d === w - 1 ? osc : rojo, l));
      }
    // La cifra de cada gota: sale al caer y sube un poco.
    if (f.cifra && t >= 0.6 && u < 0.45)
      digits(b, String(f.cifra), s.x + 8, top - 2 - Math.round(u * 8), '#f6757a', '#181425');
  }
}

const CALAVERA = ['.#####.', '#######', '#oo#oo#', '#oo#oo#', '###.###', '.#####.', '.#.#.#.'];

/** Maldito: una calavera morada que flota sobre su cabeza y deja hilos de humo. */
export function maldito(b: PixelBuffer, x: number, y: number, t: number, seed: number): void {
  const c = tono('morado');
  const borde = col('#181425');
  const on = (i: number, j: number) => (CALAVERA[j]?.[i] ?? '.') !== '.';
  for (let i = 0; i < 7; i++) {
    const u = (t * 0.8 + hash(seed + i * 5)) % 1;
    const hx = x + Math.round((hash(seed + i) - 0.5) * 12 + Math.sin(u * 6 + i) * 2);
    dot(b, hx, y + 5 - u * 13, u > 0.6 ? c.osc : c.base);
  }
  for (let j = -1; j <= 7; j++)
    for (let i = -1; i <= 7; i++) {
      const X = x - 3 + i;
      const Y = y - 3 + j;
      if (on(i, j)) dot(b, X, Y, CALAVERA[j]![i] === 'o' ? borde : j < 2 ? c.claro : c.base);
      else if (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1)) dot(b, X, Y, borde);
    }
}

/** Clavado (o agarrado): un aro morado a los pies, con su borde, y púas que asoman y tiemblan. */
function clavado(b: PixelBuffer, f: Extract<FxR3, { k: 'estado' }>): void {
  const { spr: s, t } = f;
  const c = tono('morado');
  const rx = Math.max(7, Math.round(s.img.w / 2) - 2);
  const y = s.feet + 1;
  aro(b, s.x, y, rx + 1, 3, () => c.osc, 28);
  aro(b, s.x, y, rx, 2, (i) => ((i + Math.floor(t * 8)) % 5 === 0 ? c.claro : c.base), 28);
  // Las púas, delante y a los lados (no tapan el cuerpo: van por debajo de la cintura).
  for (const dx of [-rx + 1, -3, 3, rx - 1]) {
    const up = (Math.floor(t * 10) + dx) % 3 === 0 ? 1 : 0;
    dot(b, s.x + dx, y - 2 - up, c.claro);
    dot(b, s.x + dx, y - 1, c.base);
  }
}

/** El arco del salto: puntos del color que se van encendiendo de donde sale a donde cae. */
function arco(b: PixelBuffer, f: Extract<FxR3, { k: 'arco' }>): void {
  if (f.a < 0 || f.a >= 1) return;
  const c = tono(f.color);
  const n = Math.max(8, Math.round(Math.abs(f.x1 - f.x0) / 3));
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const x = f.x0 + (f.x1 - f.x0) * u;
    const y = f.floor - 6 - Math.sin(u * Math.PI) * f.h;
    const on = u <= f.a * 1.4;
    if (!on) continue;
    dot(b, x, y, (i + Math.floor(f.a * 20)) % 3 === 0 ? c.claro : c.base);
  }
  // La diana donde va a caer.
  aro(b, f.x1, f.floor + 1, 5, 2, (i) => (i % 2 ? c.base : null), 16);
}

/** La estela: puntos del color donde estuvo, del más viejo (apagado) al último (claro). */
function estela(b: PixelBuffer, f: Extract<FxR3, { k: 'estela' }>): void {
  const c = tono(f.color);
  f.pts.forEach(([x, y], i) => {
    const u = (i + 1) / f.pts.length;
    if (bayer(Math.round(x), i) > u) return;
    dot(b, x, y, u > 0.7 ? c.claro : c.base);
    if (u > 0.5) dot(b, x, y - 3, c.base);
  });
}

/** El escudo que para: una media luna blanca y del color delante, que se abre y se apaga. */
function escudo(b: PixelBuffer, f: Extract<FxR3, { k: 'escudo' }>): void {
  if (f.a < 0 || f.a >= 1) return;
  const c = tono(f.color);
  const r = 5 + f.a * 5;
  for (let deg = -70; deg <= 70; deg += 8) {
    const an = (deg * Math.PI) / 180;
    if (f.a > 0.5 && bayer(deg, 1) < (f.a - 0.5) / 0.5) continue;
    dot(
      b,
      f.x + f.dir * Math.cos(an) * r,
      f.y + Math.sin(an) * r * 1.3,
      f.a < 0.25 ? WHITE : Math.abs(deg) < 30 ? c.claro : c.base,
    );
  }
}

/** La flecha desviada: sube hacia atrás girando (madera y acero) con una chispa. */
function desviada(b: PixelBuffer, f: Extract<FxR3, { k: 'desviada' }>, l: Luz): void {
  if (f.a < 0 || f.a >= 1) return;
  const t = f.a;
  const x = f.x + f.dir * t * 22;
  const y = f.y - t * 30 + t * t * 18;
  const an = t * 14;
  for (let d = -3; d <= 3; d++)
    dot(
      b,
      x + Math.cos(an) * d,
      y + Math.sin(an) * d,
      d === 3 ? WHITE : tintColor(col('#8a4836'), l),
    );
  if (t < 0.2) {
    dot(b, f.x, f.y, WHITE);
    for (const [dx, dy] of [
      [2, -1],
      [-1, -2],
      [1, 2],
    ] as const)
      dot(b, f.x + dx * (1 + t * 10), f.y + dy * (1 + t * 10), GOLD);
  }
}

/**
 * El muro: losas de escudo azules (anchas, de punta redonda) que suben del suelo una tras otra,
 * con su borde oscuro y su brillo; al recibir, destellan en blanco y salpican celeste.
 */
function muro(b: PixelBuffer, f: Extract<FxR3, { k: 'muro' }>): void {
  if (f.a < 0 || f.a >= 1) return;
  const c = tono('azul');
  const LOSA = 7;
  const n = Math.max(2, Math.round(f.h / LOSA));
  const baja = f.a > 0.85 ? (f.a - 0.85) / 0.15 : 0;
  const destello = f.golpe >= 0 && f.golpe < 0.15;
  for (let i = 0; i < n; i++) {
    // Cada losa sube con un poco de retraso (y la de arriba, la última).
    const sube = 1 - (1 - clamp01((f.a - i * 0.025) / 0.12)) ** 3;
    if (sube <= 0) continue;
    const y0 = Math.round(f.floor - i * LOSA * sube - (LOSA - 1));
    const dx = i % 2 ? 1 : 0;
    for (let y = 0; y < LOSA - 1; y++)
      for (let x = -2; x <= 2; x++) {
        const X = f.x + x + dx;
        const Y = y0 + y;
        if (bayer(X, Y) < baja) continue;
        // La punta redonda: las esquinas de arriba, fuera.
        if (y === 0 && Math.abs(x) === 2) continue;
        const borde = Math.abs(x) === 2 || y === 0 || y === LOSA - 2;
        let k = borde ? c.osc : x === -1 ? c.claro : c.base;
        if (!borde && x > 0 && bayer(X, Y) < 0.4) k = c.osc;
        if (destello) k = borde ? c.claro : WHITE;
        dot(b, X, Y, k);
      }
  }
  // Al recibir: salpica celeste hacia el que golpea (del lado de fuera).
  if (f.golpe >= 0 && f.golpe < 1)
    for (let i = 0; i < 12; i++) {
      const hh = hash(f.seed + i * 13);
      const u = f.golpe;
      const px = f.x + 3 + u * (6 + hh * 14);
      const py = f.floor - 3 - hh * f.h * 0.9 - u * 6 + u * u * 14;
      if (u > 0.6 && bayer(i, 2) < (u - 0.6) / 0.4) continue;
      dot(b, px, py, i % 3 ? c.claro : WHITE);
      if (u < 0.4) dot(b, px - 1, py, c.base);
    }
}

/**
 * La columna de purificar: luz dorada que cae del cielo en dos raíles, a los lados del cuerpo (no
 * le tapa), con motas que bajan por dentro y un charco de luz a los pies.
 */
function columna(b: PixelBuffer, f: Extract<FxR3, { k: 'columna' }>): void {
  if (f.a < 0 || f.a >= 1) return;
  const cae = 1 - (1 - clamp01(f.a / (f.lleno ? 0.35 : 0.15))) ** 2;
  const apaga = f.a > 0.75 ? (f.a - 0.75) / 0.25 : 0;
  const y1 = f.top + (f.floor - f.top) * cae;
  const W = f.lleno ? 4 : 7;
  for (let y = f.top; y <= y1; y++) {
    const Y = Math.round(y);
    const ola = Math.floor(f.a * 40);
    // Rellena: el alma blanca en medio y la luz tramada hasta los bordes (más densa al centro).
    if (f.lleno)
      for (let dx = 1 - W; dx < W; dx++) {
        const X = f.x + dx;
        if (bayer(X, Y) < apaga) continue;
        if (Math.abs(dx) < 1) dot(b, X, Y, (Y + ola) % 5 < 2 ? LEMON : WHITE);
        else
          dith(b, X, Y, Math.abs(dx) < 2 ? WHITE : LEMON, 0.75 - Math.abs(dx) * 0.12 - apaga * 0.5);
      }
    // Sin rellenar del todo: luz transparente por dentro, que deja ver el cuerpo.
    else
      for (let dx = 1 - W; dx < W; dx++)
        blend(b, f.x + dx, Y, Math.abs(dx) < 3 ? WHITE : LEMON, 0.38 * (1 - apaga));
    for (const s of [-1, 1]) {
      const X = f.x + s * W;
      if (bayer(X, Y) < apaga) continue;
      dot(b, X, Y, (Y + ola) % 6 < 2 ? WHITE : LEMON);
      // El halo de fuera del raíl, tramado.
      dith(b, X + s, Y, GOLD, 0.45 - apaga * 0.4);
    }
  }
  // La punta que cae: un destello blanco.
  if (cae < 1)
    for (let dx = -W; dx <= W; dx++) dot(b, f.x + dx, y1, Math.abs(dx) < 3 ? WHITE : LEMON);
  // Las motas que bajan por dentro (pocas, que dejen ver).
  for (let i = 0; i < 7; i++) {
    const u = (f.a * 2.5 + hash(f.seed + i)) % 1;
    const y = f.top + u * (f.floor - f.top);
    if (y > y1 || bayer(i, 3) < apaga) continue;
    dot(b, f.x + Math.round((hash(f.seed + i * 3) - 0.5) * (W * 2 - 4)), y, i % 2 ? WHITE : LEMON);
  }
  // El charco de luz a los pies.
  if (cae >= 1)
    aro(
      b,
      f.x,
      f.floor + 1,
      W + 1,
      2,
      (i) => (bayer(i, 1) < apaga ? null : i % 2 ? LEMON : GOLD),
      24,
    );
}

/**
 * El cepo: dos mandíbulas de hierro abiertas con sus dientes, y un brillo morado que parpadea en
 * el centro; al pisarlo, se cierra de golpe (y se queda cerrado, con las mandíbulas en alto).
 */
function cepo(b: PixelBuffer, f: Extract<FxR3, { k: 'cepo' }>, l: Luz): void {
  const iron = tintColor(IRON, l);
  const steel = tintColor(STEEL, l);
  const ink = tintColor(col('#262b44'), l);
  const y = f.floor;
  // La base: la placa y el muelle.
  for (let dx = -3; dx <= 3; dx++) dot(b, f.x + dx, y, ink);
  for (let dx = -2; dx <= 2; dx++) dot(b, f.x + dx, y - 1, iron);
  if (f.cierra < 0) {
    // Abierto: cada mandíbula, tumbada a su lado, con tres dientes que miran arriba.
    for (const s of [-1, 1]) {
      for (let d = 3; d <= 8; d++) dot(b, f.x + s * d, y, d === 8 ? steel : iron);
      for (const d of [4, 6, 8]) dot(b, f.x + s * d, y - 1, steel);
    }
    // El brillo: una estrella morada que parpadea.
    const on = Math.floor(f.t * 3) % 2 === 0;
    const c = tono('morado');
    if (on) {
      dot(b, f.x, y - 3, WHITE);
      dot(b, f.x - 1, y - 3, c.claro);
      dot(b, f.x + 1, y - 3, c.claro);
      dot(b, f.x, y - 4, c.claro);
      dot(b, f.x, y - 2, c.base);
    } else dot(b, f.x, y - 3, c.base);
    return;
  }
  // Cerrándose / cerrado: las mandíbulas suben y se juntan con sus dientes.
  const u = 1 - (1 - clamp01(f.cierra / 0.08)) ** 2;
  for (const s of [-1, 1]) {
    for (let h = 0; h < 6; h++) {
      const ang = u * (Math.PI / 2) * 0.9;
      const r = 3 + h;
      const X = f.x + s * Math.round(Math.cos(ang) * r);
      const Y = y - Math.round(Math.sin(ang) * r);
      dot(b, X, Y, h === 5 ? steel : iron);
      if (h % 2 === 1) dot(b, X - s, Y, steel);
    }
  }
}

const SECO = { cloud: 0, rain: 0 } as Luz['clima'];

/** El cepo suelto, para la escena de la taberna (los asaltos): `cierra`, en s (antes de 0, abierto). */
export function cepoSuelto(cierra: number, t: number): PixelBuffer {
  const b = new PixelBuffer(21, 13);
  // Los asaltos son de noche; al cerrarse, su chispazo, a plena luz.
  const luz = luzAt(cierra >= 0 && cierra < 0.3 ? 12 : 20.4, SECO);
  cepo(b, { k: 'cepo', x: 10, floor: 11, cierra, t }, luz);
  return b;
}

/**
 * La onda del pisotón: un frente morado macizo que corre por el suelo hacia el grupo (con su borde
 * oscuro y la tierra que se levanta), con el aro tramado detrás y piedras que saltan.
 */
function onda(b: PixelBuffer, f: Extract<FxR3, { k: 'onda' }>, l: Luz): void {
  if (f.a < 0 || f.a >= 1) return;
  const c = tono('morado');
  const e = 1 - (1 - f.a) ** 1.5;
  const r = 4 + e * f.len;
  const ry = Math.max(1.5, r * 0.08);
  // Detrás del frente, el aro tramado (solo hacia el grupo una vez lejos).
  aro(
    b,
    f.x,
    f.floor + 1,
    r * 0.8,
    ry * 0.8,
    (i) => {
      const hacia = Math.cos((i / 48) * Math.PI * 2) * f.dir > 0;
      if (!hacia && r > 14) return null;
      return bayer(i, 4) < 0.4 + f.a * 0.5 ? null : c.base;
    },
    48,
  );
  // El frente: tres píxeles de alto que cruzan el suelo.
  if (f.a < 0.92) {
    const fx = f.x + f.dir * r;
    for (let dy = -3; dy <= 3; dy++) {
      const X = fx - f.dir * Math.abs(dy);
      const k = Math.abs(dy) === 3 ? c.osc : dy === 0 ? WHITE : c.claro;
      dot(b, X, f.floor + Math.round(dy * 0.6), k);
      dot(b, X - f.dir, f.floor + Math.round(dy * 0.6), Math.abs(dy) === 3 ? c.osc : c.base);
    }
    // La tierra que se levanta en el frente.
    puff(b, fx - f.dir * 2, f.floor, (f.a * 6) % 1, 4, l);
  }
  // Piedras que saltan al pasar.
  for (let i = 0; i < 6; i++) {
    const hh = hash(f.seed + i * 17);
    const u = (f.a * 4 + hh) % 1;
    const px = f.x + f.dir * (r - 3 - hh * 8);
    const py = f.floor - 1 - Math.sin(u * Math.PI) * (2 + hh * 4);
    dot(b, px, py, tintColor(SHADE, l));
  }
  if (f.a < 0.35) puff(b, f.x, f.floor, f.a / 0.35, 12, l);
}

/**
 * El círculo de quien conjura, cura o invoca: dos aros del color en el suelo (el de fuera con su
 * borde oscuro), seis runas que giran entre los dos y motas que suben; crece al empezar.
 */
function circulo(b: PixelBuffer, f: Extract<FxR3, { k: 'circulo' }>): void {
  if (f.a < 0 || f.a >= 1) return;
  const c = tono(f.color);
  const r = f.r * (0.4 + 0.6 * (1 - (1 - clamp01(f.a / 0.25)) ** 2));
  const ry = Math.max(2, r * 0.24);
  const y = f.floor + 1;
  const n = Math.max(24, Math.round(r * 3));
  aro(b, f.x, y, r + 1, ry + 1, () => c.osc, n);
  aro(b, f.x, y, r, ry, () => c.base, n);
  aro(b, f.x, y, r * 0.55, ry * 0.55, (i) => (i % 2 ? c.base : null), Math.round(n * 0.6));
  // Las runas: palitos claros de dos píxeles que dan la vuelta entre los aros.
  for (let i = 0; i < 6; i++) {
    const an = f.t * 1.6 + (i * Math.PI) / 3;
    const X = f.x + Math.cos(an) * r * 0.78;
    const Y = y + Math.sin(an) * ry * 0.78;
    dot(b, X, Y, c.claro);
    dot(b, X, Y - 1, i % 2 ? WHITE : c.claro);
    if (i % 3 === 0) dot(b, X + 1, Y - 1, c.claro);
  }
  // Motas que suben del círculo.
  for (let i = 0; i < 5; i++) {
    const u = (f.t * 0.8 + hash(i * 7 + 1)) % 1;
    const X = f.x + Math.round((hash(i * 13 + 2) - 0.5) * r * 1.6);
    dot(b, X, y - 2 - u * 16, u > 0.7 ? c.base : c.claro);
  }
}

/** El cuchillo que vuela: hoja de acero, girando, con un punto blanco en la punta. */
function daga(b: PixelBuffer, f: Extract<FxR3, { k: 'daga' }>): void {
  if (f.a < 0 || f.a >= 1) return;
  const dir = Math.sign(f.x1 - f.x0) || 1;
  const x = f.x0 + (f.x1 - f.x0) * f.a;
  const an = f.a * 18;
  for (let d = -2; d <= 2; d++)
    dot(b, x + Math.cos(an) * d, f.y + Math.sin(an) * d, d === 2 ? WHITE : d < 0 ? SHADE : STEEL);
  // Rastro.
  for (const d of [5, 8]) if ((d + Math.floor(f.a * 16)) % 2 === 0) dot(b, x - dir * d, f.y, SHADE);
}

/**
 * La bola de fuego: un disco macizo por capas (blanco en el centro, amarillo, naranja y el borde
 * rojo), con el borde que se mueve como una llama y una cola corta detrás.
 */
function bola(b: PixelBuffer, f: Extract<FxR3, { k: 'bola' }>): void {
  const BLANCO = WHITE;
  const capas = [BLANCO, LEMON, GOLD, col('#f77622'), col('#e43b44')];
  const R = f.r + 1.5;
  for (let dy = -Math.ceil(R) - 1; dy <= Math.ceil(R) + 1; dy++)
    for (let dx = -Math.ceil(R) - 4; dx <= Math.ceil(R) + 1; dx++) {
      // Detrás (contra `dir`) el borde se estira: la cola.
      const atras = dx * f.dir < 0 ? -dx * f.dir : 0;
      const ex = dx / (1 + Math.min(1.2, atras / (R * 1.5)));
      // El borde tiembla: un poco de ruido que cambia con el tiempo y el ángulo.
      const an = Math.atan2(dy, dx);
      const ruido = 0.9 * Math.sin(an * 5 + f.t * 23) * Math.sin(an * 3 - f.t * 17);
      const d = Math.sqrt(ex * ex + dy * dy) - ruido;
      if (d > R) continue;
      const k = Math.min(capas.length - 1, Math.max(0, Math.floor((d / R) * capas.length)));
      // La capa de fuera, tramada: no es un círculo de lata.
      if (k === capas.length - 1 && bayer(f.x + dx, f.y + dy) < 0.35) continue;
      dot(b, f.x + dx, f.y + dy, capas[k]!);
    }
}

/**
 * La nube tóxica: bocanadas redondas (de oscuro a claro hacia arriba) que se mueven en círculos
 * pequeños, tramadas para que se vea lo de dentro; más densa en el centro y a ras de suelo.
 */
function nube(b: PixelBuffer, f: Extract<FxR3, { k: 'nube' }>, l: Luz): void {
  if (f.a < 0 || f.a >= 1) return;
  const entra = 1 - (1 - clamp01(f.a / 0.2)) ** 2;
  const sale = f.a > 0.8 ? (f.a - 0.8) / 0.2 : 0;
  const tonos = [col('#265c42'), col('#3e8948'), col('#63c74d'), col('#b4e86a')].map((c) =>
    tintColor(c, l),
  );
  const N = Math.max(8, Math.round(f.w / 3));
  for (let i = 0; i < N; i++) {
    const h1 = hash(f.seed * 13 + i * 7);
    const h2 = hash(f.seed * 5 + i * 11);
    // Dónde va cada bocanada: repartidas a lo ancho, las de los lados más bajas.
    const u = (i + 0.5) / N - 0.5;
    const giro = f.t * (0.8 + h1) + h2 * 6.28;
    const cx = f.x + u * f.w * entra + Math.cos(giro) * 2;
    const alto = (1 - Math.abs(u) * 1.2) * f.h * (0.15 + h1 * 0.6);
    const cy = f.floor - 3 - alto * entra + Math.sin(giro) * 1.5;
    const r = (4.5 + h2 * 3.5) * (0.5 + 0.5 * entra) * (1 - Math.abs(u) * 0.4);
    const R = Math.ceil(r);
    for (let dy = -R; dy <= R; dy++)
      for (let dx = -R; dx <= R; dx++) {
        const d2 = (dx * dx + dy * dy) / (r * r);
        if (d2 > 1) continue;
        const X = Math.round(cx + dx);
        const Y = Math.round(cy + dy);
        if (Y > f.floor) continue;
        // Densidad: más en el centro de la bocanada y de la nube, menos arriba; se va al final.
        const dens = (1 - d2 * 0.6) * (1 - Math.abs(u) * 0.5) * (1 - sale) * 0.8;
        if (bayer(X, Y) >= dens) continue;
        // El tono: oscuro abajo, claro arriba (la luz de arriba en cada bocanada).
        const k = Math.max(0, Math.min(3, Math.round(1.5 - dy / R + (dx < 0 ? -0.3 : 0))));
        dot(b, X, Y, tonos[k]!);
      }
  }
  // Motas claras que suben de dentro.
  for (let i = 0; i < 6; i++) {
    const q = (f.t * 0.6 + hash(f.seed + i * 3)) % 1;
    const X = f.x + (hash(f.seed + i * 9) - 0.5) * f.w * 0.8;
    if (bayer(i, 2) < sale) continue;
    dot(b, X, f.floor - 2 - q * f.h, tonos[3]!);
  }
}
