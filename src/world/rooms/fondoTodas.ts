import { colorMap } from '../../art/mapColor';
import { inkMap } from '../../art/mapInk';
import type { PixelBuffer } from '../../art/pixel';
import { pieza, piezasDe } from './fondo';
import { Sky } from './sky';

/** Todo lo que va en la hoja del fondo, recién pintado (para `tools/fondo.ts` y el test). */
export const todas = (): Map<string, PixelBuffer> =>
  piezasDe(() => {
    new Sky().prepare();
    pieza('mapa-color', colorMap);
    pieza('mapa-tinta', inkMap);
  });
