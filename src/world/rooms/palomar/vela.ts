/**
 * La luz de un nido con su paloma despierta: un farolillo colgado en la esquina y la madera, más clara cerca
 * de él. En los nidos pequeños (con más de 16 amigos) no cabe: queda la llama. Tiembla un poco, como una
 * vela: `PASOS` dibujos con algo más o menos de luz.
 */
import { P } from '../../../art/palette';
import { PixelBuffer } from '../../../art/pixel';
import { memo } from '../memo';

/** De la sombra a la luz. */
const MADERA = [P.plum, P.rust, P.oak, P.clay, P.amber, P.gold];
const TRAMA = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
/** Cuánta luz de más o de menos en cada paso. */
const TIEMBLA = [0, 0.03, -0.02, 0.01, -0.05, 0.02, 0.04, -0.03];
export const PASOS = TIEMBLA.length;

/** El hueco iluminado, de `w` × `h` y con los picos de arriba redondos. */
export const vela = (w: number, h: number, paso = 0): PixelBuffer =>
  memo(`palomar:vela:${w}:${h}:${paso}`, () => {
    const b = new PixelBuffer(w, h);
    const farol = w > 12;
    // El centro de la llama.
    const [fx, fy] = farol ? [w - (w > 18 ? 5 : 3), 3] : [w - 2, 1];
    const largo = Math.hypot(w, h);
    const pico = farol ? 2 : 1;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const borde = Math.min(x, w - 1 - x);
        if (borde + y < pico) continue;
        const d = Math.hypot(x - fx, y - fy) / largo;
        const v = Math.max(0, Math.min(0.999, 1 + TIEMBLA[paso]! - d)) * (MADERA.length - 1);
        const i = Math.floor(v);
        const sube = v - i > 0.5 + ((TRAMA[y & 3]![x & 3]! + 0.5) / 16 - 0.5) * 0.5;
        b.set(x, y, MADERA[Math.min(MADERA.length - 1, i + Number(sube))]!);
      }
    const viva = TIEMBLA[paso]! > -0.03;
    if (!farol) {
      b.set(fx, fy, viva ? P.white : P.lemon);
      b.set(fx, fy + 1, P.lemon);
      b.set(fx - 1, fy, P.gold);
      return b;
    }
    b.set(fx, 0, P.plum);
    b.hline(fx - 1, 1, 3, P.plum);
    b.rect(fx - 1, 2, 3, 3, viva ? P.lemon : P.gold);
    b.vline(fx, viva ? 2 : 3, viva ? 2 : 1, P.white);
    b.set(fx, 4, P.lemon);
    b.hline(fx - 1, 5, 3, P.plum);
    return b;
  });
