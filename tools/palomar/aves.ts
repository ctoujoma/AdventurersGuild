/**
 * Boceto de El Palomar (no es código del juego): las palomas, con el pincel de `src/art/pets.ts`.
 * Las del nido miran de frente (7 × 7); las que vuelan o se posan, a la derecha, como los demás
 * animales.
 */
import { P } from '../../src/art/palette';
import type { PixelBuffer } from '../../src/art/pixel';
import { sprite, strip, type Strip } from '../../src/art/pets';

/** Plumajes: cuerpo, sombra, cuello (el brillo de las palomas) y ala. */
export const RAZAS = {
  blanca: { w: P.white, g: P.mist, n: P.mist, a: P.fog },
  torcaz: { w: P.fog, g: P.steel, n: P.rose, a: P.slate },
  canela: { w: P.tan, g: P.clay, n: P.sand, a: P.rust },
  pia: { w: P.white, g: P.fog, n: P.clay, a: P.rust },
  azulona: { w: P.steel, g: P.slate, n: P.leaf, a: P.navy },
  /** Migas, la paloma vieja del tío (no la puede elegir nadie). */
  migas: { w: P.fog, g: P.steel, n: P.clay, a: P.plum },
} as const;
export type Raza = keyof typeof RAZAS;
export const RAZA_IDS = (Object.keys(RAZAS) as Raza[]).filter((r) => r !== 'migas');

const colores = (r: Raza) => ({
  ...RAZAS[r],
  k: P.black,
  o: P.orange,
  r: P.coral,
  s: P.sand,
  R: P.red,
});

/** De perfil. */
export const VUELO = { posa: 0, mira: 1, pica: 2, hincha: 3, sube: 4, plana: 5, baja: 6 } as const;

const perfil = (r: Raza): PixelBuffer[] => {
  const c = colores(r);
  const p = (rows: string[]) => sprite(rows, c);
  return [
    p([
      '......www.',
      '......wkwo',
      '......nnw.',
      '...wwwnnn.',
      '.aawwwwww.',
      'aaaagwwww.',
      'aa.ggggg..',
      '....r.r...',
    ]),
    p([
      '.....www..',
      '....owkw..',
      '.....wnn..',
      '...wwnnn..',
      '.aawwwwww.',
      'aaaagwwww.',
      'aa.ggggg..',
      '....r.r...',
    ]),
    p([
      'a.........',
      'aa........',
      '.aawww....',
      '.aaawwww..',
      '..agwwwnn.',
      '...ggwwnnw',
      '....gg.wkw',
      '....r.r.o.',
    ]),
    p([
      '......www.',
      '.....wwkwo',
      '.....nnnn.',
      '...wwnnnnn',
      '.aawwwnnnw',
      'aaaagwwwww',
      'aa.ggggww.',
      '....r.r...',
    ]),
    p([
      '....ww........',
      '....www.......',
      '....gwww......',
      '.....gwww..ww.',
      'aa....wwwnwwkw',
      '.aagwwwwwnnw.o',
      '..agggwwwww...',
      '.....ggg......',
      '..............',
      '..............',
      '..............',
    ]),
    p([
      '..............',
      '..............',
      '..............',
      '...........ww.',
      'aa.gggwwwnwwkw',
      '.aawwwwwwnnw.o',
      '..agggwwwww...',
      '.....ggg......',
      '..............',
      '..............',
      '..............',
    ]),
    p([
      '..............',
      '..............',
      '..............',
      '...........ww.',
      'aa....wwwnwwkw',
      '.aagwwwwwnnw.o',
      '..aggggwwww...',
      '.....agwg.....',
      '......agw.....',
      '.......ag.....',
      '........a.....',
    ]),
  ];
};
export const palomaTira = (r: Raza): Strip => strip(perfil(r));

/** En el nido, de frente: despierta, mirando a los lados, parpadeando y arrullando; y dormida. */
export const NIDO = {
  frente: 0,
  izq: 1,
  der: 2,
  parpadea: 3,
  arrulla: 4,
  duerme: 5,
  sopla: 6,
} as const;

export const nidoTira = (r: Raza): PixelBuffer[] => {
  const c = { ...colores(r), d: RAZAS[r].a };
  const p = (rows: string[]) => {
    const b = sprite(rows, c);
    // (Sin contorno: el hueco ya es negro.)
    return b.crop(1, 1, 7, 7);
  };
  return [
    p(['..www..', '.wkwkw.', '.wwoww.', '.nnnnn.', 'dwwwwwd', 'dgwwwgd', '.ggggg.']),
    p(['.www...', '.kwwkw.', 'owwww..', '.nnnnn.', 'dwwwwwd', 'dgwwwgd', '.ggggg.']),
    p(['...www.', '.wkwwk.', '..wwwwo', '.nnnnn.', 'dwwwwwd', 'dgwwwgd', '.ggggg.']),
    p(['..www..', '.wgwgw.', '.wwoww.', '.nnnnn.', 'dwwwwwd', 'dgwwwgd', '.ggggg.']),
    p(['..www..', '.wkwkw.', '.nnonn.', 'nnnnnnn', 'nnwwwnn', 'dgwwwgd', '.ggggg.']),
    p(['.......', '.......', '..ggg..', '.gwwwg.', 'ggdgdgg', 'dgwwwgd', '.ddddd.']),
    p(['.......', '..ggg..', '.gwwwg.', '.gwwwg.', 'ggdgdgg', 'dgwwwgd', '.ddddd.']),
  ];
};

/** Lo que llevan: la carta con su lacre (en la pata), la gaceta (Carbón, en el pico) y una pluma. */
export const cosas = () => {
  const c = { s: P.sand, t: P.tan, R: P.red, w: P.white, k: P.slate, m: P.mist };
  return {
    carta: sprite(['ssssss', 'stssts', 'ssRRss', 'ssssss'], c),
    gaceta: sprite(
      ['wwwwwwww', 'wkkkkkkw', 'wwwwwwww', 'wkkwkkkw', 'wkkwkkmw', 'wkkwkkkw', 'mmmmmmmm'],
      c,
    ),
    pluma: sprite(['..w', '.wm', 'mw.', 'k..'], c),
  };
};
