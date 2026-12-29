/**
 * Qué focos alumbran cada trozo del mundo. El shader de las superficies recorría todos los focos a
 * la vista en cada píxel: en una taberna grande son unos cien (y cada sala nueva, más), y la
 * tarjeta gráfica del móvil no daba abasto. Con esta rejilla solo mira los de su casilla (los de su
 * sala y poco más), en el mismo orden, así que la imagen es la misma.
 *
 * Va en dos texturas: por casilla, dónde empieza su lista y cuántos son (`cells`); y las listas,
 * una detrás de otra (`list`). TS puro, sin three.js, para poder probarlo.
 */

/** Casillas por lado. */
export const GRID = 64;
/** Sitio para las listas: filas de `LIST_W` (si no caben, se usan casillas más grandes). */
export const LIST_W = 256;
export const LIST_H = 64;
/** La casilla más pequeña, en píxeles del mundo. */
const MIN_CELL = 16;
/** Holgura: el shader compara en 32 bits y no debe quedarse fuera por un redondeo. */
const SLACK = 0.5;

/** Zona de un foco (x0, y0, x1, y1), ya ensanchada con lo que la ensancha el shader. */
export type LightZone = readonly [number, number, number, number];

export class LightGrid {
  /** Por casilla, cuatro bytes: el principio de su lista (bajo, alto) y cuántos son (bajo, alto). */
  readonly cells: Uint8Array<ArrayBuffer> = new Uint8Array(GRID * GRID * 4);
  /** El número de cada foco, lista tras lista. */
  readonly list: Uint8Array<ArrayBuffer> = new Uint8Array(LIST_W * LIST_H);
  /** Esquina de la rejilla en el mundo y lo que mide cada casilla. */
  at: [number, number, number, number] = [0, 0, 1, 1];
  private last: number[] = [];

  /** Reparte los focos (como mucho 256, en su orden). Devuelve si ha cambiado algo. */
  build(zones: readonly LightZone[]): boolean {
    let same = this.last.length === zones.length * 4;
    for (let i = 0; same && i < zones.length; i++)
      for (let k = 0; k < 4; k++) if (this.last[i * 4 + k] !== zones[i]![k]) same = false;
    if (same) return false;
    this.last = zones.flatMap((z) => [...z]);
    this.cells.fill(0);
    if (!zones.length) return true;
    const x0 = Math.min(...zones.map((z) => z[0])) - SLACK;
    const y0 = Math.min(...zones.map((z) => z[1])) - SLACK;
    const w = Math.max(...zones.map((z) => z[2])) + SLACK - x0;
    const h = Math.max(...zones.map((z) => z[3])) + SLACK - y0;
    // Casillas del tamaño justo para que quepa todo (una de más: el borde de arriba cae dentro).
    let cw = Math.max(MIN_CELL, w / (GRID - 1));
    let ch = Math.max(MIN_CELL, h / (GRID - 1));
    const count = new Uint16Array(GRID * GRID);
    const spans = new Int16Array(zones.length * 4);
    for (;;) {
      count.fill(0);
      let total = 0;
      zones.forEach((z, i) => {
        const a = Math.floor((z[0] - SLACK - x0) / cw);
        const b = Math.floor((z[1] - SLACK - y0) / ch);
        const c = Math.floor((z[2] + SLACK - x0) / cw);
        const d = Math.floor((z[3] + SLACK - y0) / ch);
        spans.set([a, b, c, d], i * 4);
        for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) count[y * GRID + x]!++;
        total += Math.max(0, c - a + 1) * Math.max(0, d - b + 1);
      });
      if (total <= this.list.length) break;
      cw *= 1.5;
      ch *= 1.5;
    }
    this.at = [x0, y0, cw, ch];
    let from = 0;
    const put = new Uint16Array(GRID * GRID);
    for (let i = 0; i < count.length; i++) {
      const n = count[i]!;
      put[i] = from;
      this.cells.set([from & 255, from >> 8, n & 255, n >> 8], i * 4);
      from += n;
    }
    // Foco a foco: en cada lista quedan en su orden (el de la cámara, los más cercanos primero).
    for (let i = 0; i < zones.length; i++)
      for (let y = spans[i * 4 + 1]!; y <= spans[i * 4 + 3]!; y++)
        for (let x = spans[i * 4]!; x <= spans[i * 4 + 2]!; x++)
          this.list[put[y * GRID + x]!++] = i;
    return true;
  }

  /** Los focos de un punto del mundo, como los lee el shader (para las pruebas). */
  lightsAt(x: number, y: number): number[] {
    const [x0, y0, cw, ch] = this.at;
    const cx = Math.floor((x - x0) / cw);
    const cy = Math.floor((y - y0) / ch);
    if (cx < 0 || cy < 0 || cx >= GRID || cy >= GRID) return [];
    const c = this.cells.subarray((cy * GRID + cx) * 4);
    const from = c[0]! + c[1]! * 256;
    return [...this.list.subarray(from, from + c[2]! + c[3]! * 256)];
  }
}
