import type { ItemIcon } from '../core/model';
import type { PiezaId } from '../data/piezas';

/**
 * El segundo modelo de cada pieza del equipo (`data/piezas.ts`), en rejillas de 14 × 14 con las
 * letras de `itemGrids.ts` y `HILO_PAL`. El primero es el dibujo de siempre de su tipo.
 */
export type PiezaDibujo = Exclude<PiezaId, ItemIcon | 'ganzuas'>;

export const PIEZA_GRIDS: Record<PiezaDibujo, readonly string[]> = {
  // Malla de anillas con mangas, cinto con hebilla y el bajo en picos.
  cota: [
    '...22....11...',
    '.2323.xx.2121.',
    '23232322212121',
    '32323232121210',
    '232.232121.101',
    '323.323212.010',
    '....232121....',
    '....323212....',
    '....ttAAtt....',
    '....323212....',
    '...23232121...',
    '...32321210...',
    '...2.32.21.0..',
    '..............',
  ],
  // Rodela de tablas con canto de metal, bollón en medio y tachuelas.
  escudoTachonado: [
    '....222222....',
    '..22FFFFff21..',
    '.2FFFTFfTfff1.',
    '.2FFFFFfffff1.',
    '2FFFFFFffffff1',
    '2FTFFF33fffTf1',
    '2FFFF3321fFff1',
    '2FFFF3211ffff1',
    '2FTFFF11fffTf1',
    '2FFFFFFffffff1',
    '.2FFFFFfffff1.',
    '.2FFFTFfTfff1.',
    '..22FFFfff11..',
    '....221111....',
  ],
  // Capa con cuello de piel y broche; el borde de abajo, también de piel.
  capaForrada: [
    '....HhHhHH....',
    '..HhHHhHHhHL..',
    '.HhHLxxxLHhHL.',
    '.HHhHL23LHHhL.',
    '..LHHC10CHHL..',
    '..kCLCcCCLCc..',
    '..kCCcCCcCCc..',
    '..kCCcCCcCCc..',
    '.kkCCcCCcCCcc.',
    '.kCCCcCCcCCCc.',
    '.kCCCcCCcCCCc.',
    'HhHHhHHhHHhHHL',
    'LHLHHLHHLHHLHL',
    '..............',
  ],
  // Bota baja de cuero claro con la vuelta de tela doblada, cordones y suela gruesa.
  botasCuero: [
    '..............',
    '..............',
    '..............',
    '..kkkkkkk.....',
    '.kCCCCCCCk....',
    '.cCCCCCCCc....',
    '..rLL2LLl.....',
    '..rLL.LLl.....',
    '..rLLaLLLl....',
    '..rLLL2LLLLl..',
    '..rLLLLLLLttl.',
    '..rrLLLLLLttt.',
    '..nnnnnnnnnnn.',
    '..xxxx.xxxxxx.',
  ],
  // Estuche de cuero desenrollado con cinco ganzúas de acero.
  ganzuasTempladas: [
    '.33..2..33..2.',
    '.2...2...2.22.',
    '.2..22...2.2..',
    '.2...2..22.2..',
    '.2...2...2.2..',
    '.2...2...2.2..',
    'LLLLLLLLLLLLLr',
    'LrLrLrLrLrLrLr',
    'ttttttttttttTt',
    'LrLrLrLrLrLaLr',
    'LLLLLLLLLLLLrr',
    'rrrrrrrrrrrrrl',
    '..............',
    '..............',
  ],
  // Saquito de tela atado con cordel, con las hierbas asomando.
  amuletoHierbas: [
    '..v...v...V...',
    '..Vv.vV..vV...',
    '...Vv.V.vV....',
    '...VVvVvV.....',
    '....CCCc......',
    '....HhHh.h....',
    '...CCCccc.h...',
    '..CkkCCccch...',
    '.CkCCCCcCcc...',
    '.CkCCaACCcc...',
    '.CCCCaaCCcc...',
    '.CCCCCCCCcc...',
    '..cCCCCccc....',
    '..............',
  ],
};
