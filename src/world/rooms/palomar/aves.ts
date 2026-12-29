/**
 * Las palomas de El Palomar, con el pincel de `src/art/pets.ts`.
 * Las del nido miran de frente (7 × 7); las que vuelan o se posan, a la derecha, como los demás
 * animales.
 */
import { P } from '../../../art/palette';
import type { PixelBuffer } from '../../../art/pixel';
import type { Tinte } from '../../../core/palomar';
import { sprite, strip, type Strip } from '../../../art/pets';

/** Plumajes: cuerpo, sombra, cuello (el brillo de las palomas) y ala. */
export const RAZAS = {
  blanca: { w: P.white, g: P.mist, n: P.mist, a: P.fog },
  torcaz: { w: P.fog, g: P.steel, n: P.rose, a: P.slate },
  canela: { w: P.tan, g: P.clay, n: P.sand, a: P.rust },
  pia: { w: P.white, g: P.fog, n: P.clay, a: P.rust },
  azulona: { w: P.steel, g: P.slate, n: P.leaf, a: P.navy },
  /** Migas, la paloma vieja del tío (no la puede elegir nadie). */
  migas: { w: P.fog, g: P.steel, n: P.clay, a: P.plum },
  /** Las bravías, sin dueño: gris sobre gris, para que no parezcan la de nadie. */
  bravia: { w: P.mist, g: P.fog, n: P.steel, a: P.steel },
} as const;
export type Raza = keyof typeof RAZAS;
export const RAZA_IDS = (Object.keys(RAZAS) as Raza[]).filter(
  (r) => r !== 'migas' && r !== 'bravia',
);

/** Una paloma pintada por su dueño: cuerpo, cuello, alas y lazo (cada uno, color y sombra). */
export interface Pintada {
  /** Su clave en la caché de dibujos: las letras de sus zonas. */
  id: string;
  w: string;
  g: string;
  n: string;
  a: string;
  /** La sombra de las alas. */
  e: string;
  l: string;
}
export type Pluma = Raza | Pintada;

/** Los colores para pintarla (`TINTES`): el que se ve y su sombra. */
export const TONOS: Record<Tinte, readonly [string, string]> = {
  b: [P.white, P.mist],
  g: [P.fog, P.steel],
  p: [P.steel, P.slate],
  n: [P.slate, P.navy],
  c: [P.tan, P.clay],
  m: [P.rust, P.oak],
  r: [P.red, P.wine],
  s: [P.rose, P.coral],
  o: [P.gold, P.amber],
  v: [P.leaf, P.forest],
  a: [P.sky, P.ocean],
  u: [P.grape, P.plum],
};
/** Lo más parecido a cada plumaje, para empezar a pintar por él. */
export const LETRAS: Record<Raza, string> = {
  blanca: 'bbgb',
  torcaz: 'gsns',
  canela: 'cbmb',
  pia: 'bcmc',
  azulona: 'pvnv',
  migas: 'gcuc',
  bravia: 'bgpg',
};
/** La paloma de esas cuatro letras. (Un color que esta versión no conozca, blanco.) */
export function pintada(letras: string): Pintada {
  const [w, n, a, l] = [...letras].map((x) => TONOS[x as Tinte] ?? TONOS.b);
  return { id: `=${letras}`, w: w![0], g: w![1], n: n![0], a: a![0], e: a![1], l: l![0] };
}
/** Su nombre en la caché de dibujos. */
export const claveDe = (r: Pluma): string => (typeof r === 'string' ? r : r.id);
const suyos = (r: Pluma) => (typeof r === 'string' ? { ...RAZAS[r], l: RAZAS[r].n } : r);
const colores = (r: Pluma) => ({
  ...suyos(r),
  k: P.black,
  o: P.orange,
  r: P.coral,
  s: P.sand,
  R: P.red,
});

/** De perfil. */
export const VUELO = { posa: 0, mira: 1, pica: 2, hincha: 3, sube: 4, plana: 5, baja: 6 } as const;

const perfil = (r: Pluma): PixelBuffer[] => {
  // El ala que bate (`d` y su sombra, `e`): del color de las alas si la han pintado; si no, del cuerpo.
  const { w, g } = suyos(r);
  const c = {
    ...colores(r),
    d: typeof r === 'string' ? w : r.a,
    e: typeof r === 'string' ? g : r.e,
  };
  const p = (rows: string[]) => sprite(rows, c);
  return [
    p([
      '......www.',
      '......wkwo',
      '......nnw.',
      '...wwwlll.',
      '.aawwwwww.',
      'aaaagwwww.',
      'aa.ggggg..',
      '....r.r...',
    ]),
    p([
      '.....www..',
      '....owkw..',
      '.....wnn..',
      '...wwlll..',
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
      '..agwwwln.',
      '...ggwwlnw',
      '....gg.wkw',
      '....r.r.o.',
    ]),
    p([
      '......www.',
      '.....wwkwo',
      '.....nnnn.',
      '...wwnnnnn',
      '.aawwwlllw',
      'aaaagwwwww',
      'aa.ggggww.',
      '....r.r...',
    ]),
    p([
      '....dd........',
      '....ddd.......',
      '....eddd......',
      '.....eddd..ww.',
      'aa....ddwnwwkw',
      '.aagwwwwwlnw.o',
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
      'aa.eeewwwnwwkw',
      '.aaddddwwlnw.o',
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
      '.aagwwwwwlnw.o',
      '..aggggwwww...',
      '.....aede.....',
      '......aed.....',
      '.......ae.....',
      '........a.....',
    ]),
  ];
};
export const palomaTira = (r: Pluma): Strip => strip(perfil(r));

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

/** Las mismas posturas, en grande (11 × 12): para cuando hay sitio, con 16 amigos o menos. */
export const nidoGrande = (r: Pluma): PixelBuffer[] => {
  const c = { ...colores(r), d: suyos(r).a };
  const cuerpo = [
    '..lllllll..',
    '.dnnnnnnnd.',
    'ddwwwwwwwdd',
    'ddwwwwwwwdd',
    'dggwwwwwggd',
    '..ggggggg..',
    '...r...r...',
  ];
  const p = (cabeza: string[], resto = cuerpo) =>
    sprite([...cabeza, ...resto], c).crop(1, 1, 11, 12);
  const bola = (sube: number) =>
    sprite(
      [
        ...Array.from({ length: 4 - sube }, () => '...........'),
        '....www....',
        '..wwwwwww..',
        '.wwgwwwgww.',
        ...(sube ? ['.wwwwowwww.'] : []),
        'ddlllollldd',
        'dddwwwwwddd',
        '.ddgwwwgdd.',
        '..ggggggg..',
        '...........',
      ].slice(0, 12),
      c,
    ).crop(1, 1, 11, 12);
  return [
    p(['...wwwww...', '..wwwwwww..', '..wkwwwkw..', '..wwwoww...', '...nnonn...']),
    p(['..wwwww....', '.wwwwwww...', '.kwwwkww...', 'owwwwwww...', '...nnnnn...']),
    p(['....wwwww..', '...wwwwwww.', '...wwkwwwk.', '...wwwwwwwo', '...nnnnn...']),
    p(['...wwwww...', '..wwwwwww..', '..wgwwwgw..', '..wwwoww...', '...nnonn...']),
    p(
      ['...wwwww...', '..wwwwwww..', '..wkwwwkw..', '..nnnonnn..', '.nnnnonnnn.'],
      [
        '.lllllllll.',
        'dnnnnnnnnnd',
        'dnnwwwwwnnd',
        'ddwwwwwwwdd',
        'dggwwwwwggd',
        '..ggggggg..',
        '...r...r...',
      ],
    ),
    bola(0),
    bola(1),
  ];
};

export const nidoTira = (r: Pluma): PixelBuffer[] => {
  const c = { ...colores(r), d: suyos(r).a };
  const p = (rows: string[]) => {
    const b = sprite(rows, c);
    // (Sin contorno: el hueco ya es negro.)
    return b.crop(1, 1, 7, 7);
  };
  return [
    p(['..www..', '.wkwkw.', '.wwoww.', '.nlnln.', 'dwwwwwd', 'dgwwwgd', '.ggggg.']),
    p(['.www...', '.kwwkw.', 'owwww..', '.nlnln.', 'dwwwwwd', 'dgwwwgd', '.ggggg.']),
    p(['...www.', '.wkwwk.', '..wwwwo', '.nlnln.', 'dwwwwwd', 'dgwwwgd', '.ggggg.']),
    p(['..www..', '.wgwgw.', '.wwoww.', '.nlnln.', 'dwwwwwd', 'dgwwwgd', '.ggggg.']),
    p(['..www..', '.wkwkw.', '.nnonn.', 'nllllln', 'nnwwwnn', 'dgwwwgd', '.ggggg.']),
    p(['.......', '.......', '..ggg..', '.gwwwg.', 'ggdgdgg', 'dgwwwgd', '.ddddd.']),
    p(['.......', '..ggg..', '.gwwwg.', '.gwwwg.', 'ggdgdgg', 'dgwwwgd', '.ddddd.']),
  ];
};

/** Lo que llevan: la carta con su lacre (en la pata), la gaceta (Carbón, en el pico) y una pluma. */
export const cosas = () => {
  const c = { s: P.sand, t: P.tan, R: P.red, w: P.white, k: P.slate, m: P.mist };
  return {
    carta: sprite(
      ['wwwwwwwww', 'wtssssstw', 'wstssstsw', 'wsstRtssw', 'wsssRsssw', 'wwwwwwwww'],
      c,
    ),
    /** En los nidos pequeños. */
    cartita: sprite(['wwwww', 'wsRsw', 'wwwww'], c),
    gaceta: sprite(
      ['wwwwwwww', 'wkkkkkkw', 'wwwwwwww', 'wkkwkkkw', 'wkkwkkmw', 'wkkwkkkw', 'mmmmmmmm'],
      c,
    ),
    /** Los regalos, colgando de la paloma: el barril de una ronda y lo demás, con su lazo. */
    barril: sprite(
      [
        '....t....',
        '...t.t...',
        '.bbbbbbb.',
        '.kkkkkkk.',
        'btotototb',
        'btotototb',
        'kkkkkkkkk',
        'btotototb',
        '.kkkkkkk.',
        '.bbbbbbb.',
      ],
      { ...c, b: P.bark, o: P.clay },
    ),
    paquete: sprite(
      [
        '....t....',
        '...t.t...',
        '..R...R..',
        '...RRR...',
        'kwwwRwwwk',
        'kssRRRssk',
        'ksssRsssk',
        'kRRRRRRRk',
        'ksssRsssk',
        'kkkkkkkkk',
      ],
      c,
    ),
    tumbado: sprite(
      [
        '...kkkkk...',
        '.kkststskk.',
        '.kstststsk.',
        'kststststsk',
        'kstsYYYstsk',
        'kstssYsstsk',
        'kststststsk',
        '.kstststsk.',
        '.kkststskk.',
        '...kkkkk...',
      ],
      { ...c, Y: P.gold },
    ),
    pluma: sprite(['..w', '.wm', 'mw.', 'k..'], c),
  };
};
