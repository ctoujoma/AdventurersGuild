/**
 * El mapa de la comarca, según la sala de mapas: rota o a nivel 1, el pergamino ilustrado
 * (`mapInk.ts`); desde el nivel 2, la comarca a color (`mapColor.ts`). Las dos salen de la misma
 * comarca (`mapTerrain.ts`). Los marcadores (encargos, grupos) se ponen encima desde la interfaz.
 */
import { colorFog, colorMap, colorWork } from './mapColor';
import { inkFog, inkMap, inkWork } from './mapInk';
import { Paced } from './paced';
import type { PixelBuffer } from './pixel';

export { coastAt } from './mapTerrain';

export type MapStyle = 'pergamino' | 'color';

/** La versión del dibujo según el nivel de la sala de mapas (0 = rota o sin levantar). */
export const mapStyleFor = (mapas: number): MapStyle => (mapas >= 2 ? 'color' : 'pergamino');

/** El dibujo de la comarca. */
export function mapBuffer(style: MapStyle): PixelBuffer {
  return style === 'color' ? colorMap() : inkMap();
}

type Known = readonly { x: number; y: number; r: number }[];

let fogKey = '';
let fog: Paced<PixelBuffer> | null = null;

/** La niebla de lo conocido hasta ahora: se guarda la última, que solo cambia al explorar. */
function fogWork(known: Known, style: MapStyle): Paced<PixelBuffer> {
  const key = `${style}|${known.map((k) => `${k.x},${k.y},${k.r}`).join('|')}`;
  if (!fog || key !== fogKey) {
    fogKey = key;
    fog = new Paced(style === 'color' ? colorFog(known) : inkFog(known));
  }
  return fog;
}

/** Lo no explorado, a juego: rayado de «tierra ignota» o un mar de nubes. */
export const fogBuffer = (known: Known, style: MapStyle): PixelBuffer =>
  fogWork(known, style).get();

/** Adelanta el dibujo del mapa durante `ms` milisegundos. ¿Está ya todo? */
export function prepareMap(known: Known, style: MapStyle, ms: number): boolean {
  const end = performance.now() + ms;
  return (
    (style === 'color' ? colorWork : inkWork).step(ms) &&
    fogWork(known, style).step(Math.max(0, end - performance.now()))
  );
}
