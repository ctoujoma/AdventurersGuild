import { bufferCanvas } from '../../art/canvas';
import { PINTADO } from '../../art/pintado';
import { PixelBuffer } from '../../art/pixel';
import SITIOS from '../../assets/fondo.json';
import hoja from '../../assets/fondo.webp';

/**
 * El fondo de la escena (cielo, nubes, montes, bosque, lago y arboledas) y los dos dibujos del mapa
 * de la comarca salen siempre igual, y
 * pintarlo era casi la mitad del arranque en un móvil modesto. Va ya pintado en una hoja
 * (`assets/fondo.webp`, sin pérdida) y de ahí se recorta cada pieza. Si la hoja no llega, se pinta
 * como siempre. **Al cambiar el dibujo del fondo o del mapa: `npm run fondo`** (`fondo.test.ts` avisa).
 */
interface Sitios {
  /** Huella de todo el dibujo (`fondoHash`), para saber si la hoja está al día. */
  hash: string;
  w: number;
  h: number;
  /** De cada pieza: dónde está en la hoja y cuánto mide (x, y, ancho, alto). */
  at: Record<string, number[]>;
}

let sheet: ImageBitmap | null = null;
let taken: Map<string, PixelBuffer> | null = null;

/**
 * Trae la hoja, antes de montar la escena. Desplegada (`ImageBitmap`), para que el navegador no la
 * descomprima en cada recorte. Si falla o tarda más de `ms`, se seguirá sin ella.
 */
export async function loadFondo(ms = 8000): Promise<void> {
  let late = false;
  const load = async () => {
    const img = new Image();
    img.src = hoja;
    await img.decode();
    const bmp = await createImageBitmap(img);
    if (late || bmp.width !== SITIOS.w || bmp.height !== SITIOS.h) return bmp.close();
    sheet = bmp;
    for (const name of MAPAS) {
      const b = leer(name);
      if (b) PINTADO.set(name, b);
    }
  };
  await Promise.race([
    load().catch(() => undefined),
    new Promise<void>((done) => setTimeout(done, ms)),
  ]);
  late = true;
}

/** Los dibujos del mapa, que se usan como búfer (los piden `mapColor.ts` y `mapInk.ts`). */
const MAPAS = ['mapa-color', 'mapa-tinta'];

function leer(name: string): PixelBuffer | null {
  const c = recorte(name);
  const d = c?.getContext('2d')?.getImageData(0, 0, c.width, c.height).data;
  if (!c || !d) return null;
  const b = new PixelBuffer(c.width, c.height);
  b.data.set(new Uint32Array(d.buffer, d.byteOffset, b.data.length));
  return b;
}

/** Suelta la hoja cuando la escena ya tiene sus recortes: desplegada ocupa decenas de megas. */
export function dropFondo(): void {
  sheet?.close();
  sheet = null;
}

/** Una pieza sacada de la hoja (null si no hay hoja o no la lleva). */
function recorte(name: string): HTMLCanvasElement | null {
  const r = (SITIOS as Sitios).at[name];
  if (!sheet || !r) return null;
  const [x, y, w, h] = r as [number, number, number, number];
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(sheet, x, y, w, h, 0, 0, w, h);
  return c;
}

/** Una pieza del fondo: de la hoja o, si no está, pintada con `make`. */
export function pieza(name: string, make: () => PixelBuffer): HTMLCanvasElement {
  if (taken) {
    const b = make();
    if (taken.has(name)) throw new Error(`pieza del fondo repetida: ${name}`);
    taken.set(name, b);
    return { width: b.w, height: b.h } as HTMLCanvasElement;
  }
  return recorte(name) ?? bufferCanvas(make());
}

/** Todas las piezas de la hoja, pintadas y sin lienzos (para hacerla y para el test). */
export function piezasDe(run: () => void): Map<string, PixelBuffer> {
  const out = (taken = new Map<string, PixelBuffer>());
  try {
    run();
  } finally {
    taken = null;
  }
  return out;
}

/** Huella de las piezas: cambia si cambia un solo píxel (FNV-1a). */
export function fondoHash(all: ReadonlyMap<string, PixelBuffer>): string {
  let h = 0x811c9dc5;
  const mix = (v: number) => {
    h = Math.imul(h ^ (v & 0xffff), 0x01000193);
    h = Math.imul(h ^ (v >>> 16), 0x01000193);
  };
  for (const [name, b] of all) {
    for (const c of name) mix(c.charCodeAt(0));
    mix(b.w);
    mix(b.h);
    for (const c of b.data) mix(c);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** Algo que se hace una vez, cuando se pide. */
export function lazy<T>(make: () => T): () => T {
  let v: { x: T } | null = null;
  return () => (v ??= { x: make() }).x;
}
