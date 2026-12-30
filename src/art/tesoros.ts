/**
 * Los dibujos de los tesoros (lo que solo se vende), a mano en rejillas de 14 × 14 como el equipo
 * (`itemGrids.ts`); con el contorno, 16 × 16. Se buscan por la clave de su nombre; lo que no tenga
 * dibujo (partidas viejas), un saquito.
 */
import type { Item } from '../core/model';
import { P, darker } from './palette';
import { PixelBuffer, toHex } from './pixel';

const TONO: Record<string, string> = {
  w: P.white,
  m: P.mist,
  f: P.fog,
  s: P.steel,
  d: P.slate,
  g: P.gold,
  G: P.lemon,
  o: P.amber,
  r: P.red,
  R: P.wine,
  v: P.leaf,
  V: P.lime,
  b: P.sky,
  B: P.ocean,
  p: P.sand,
  t: P.tan,
  c: P.clay,
  C: P.rust,
  x: P.plum,
};

const GRIDS = {
  // Los anillos y la cadena del tío, con la petaca detrás.
  abalorios_de_fausto: [
    '......ss......',
    '......mm......',
    '....mmmmmm....',
    '...mwmmmmff...',
    '...mwmmmmff...',
    '...mwmmmmff...',
    '...mmmmmmff...',
    'gg.mmmmmfff...',
    'g.gmmmmffff...',
    '.g.gffffffgGg.',
    '..g.ggGgg.g.g.',
    '...gg...ggg.g.',
    '..grg.....ggg.',
    '..ggg.........',
  ],
  colmillos_de_huargo: [
    '.cc........cc.',
    'cCCc......cCCc',
    '.cCc.cccc.cCc.',
    '..ccc....ccc..',
    '..wpp....ppw..',
    '..wppt..tppw..',
    '..wppt..tppw..',
    '..wppt..tppw..',
    '...wpt..tpw...',
    '...wpt..tpw...',
    '....wt..tw....',
    '....wt..tw....',
    '.....w..w.....',
    '..............',
  ],
  llave_de_hierro_negro: [
    '..........dss.',
    '.........ds.fs',
    '........ds...s',
    '........dd...s',
    '.........dd.ss',
    '........sddss.',
    '.......sd.....',
    '......sd......',
    '.....sd.......',
    '.s..sd........',
    '.dssd.........',
    '..dd..........',
    '.sddd.........',
    '..d.d.........',
  ],
  mapa_a_medio_quemar: [
    'tpppppppppppt.',
    'pppppppppppppt',
    'ppBBpppppvppp.',
    'pppBBpppvvvpp.',
    'ppppBpppppppx.',
    'ppppBBppppcx..',
    'pprppBBpppcx..',
    'pppppppBpcx...',
    'ppppprpppcx...',
    'pppppppppcx...',
    'ppppRpRpccx...',
    'pppppRppcx....',
    'tpppRpRccx....',
    '.tccccxxx.....',
  ],
  reliquia_sin_nombre: [
    '......gg......',
    '.....gGGg.....',
    '....gg..gg....',
    '....gVVvvg....',
    '...gVwVvvvg...',
    '...gVVVvvvg...',
    '...gVVvvvvg...',
    '....gvvvvg....',
    '.....gggg.....',
    '......oo......',
    '.....gGgo.....',
    '....gGgggo....',
    '...ggggggoo...',
    '...oooooooo...',
  ],
  bolsa_de_gemas_turbias: [
    '....cc..cc....',
    '.....cccc.....',
    '....gggggg....',
    '....tccccC....',
    '...tcccccCC...',
    '..tccccccCCC..',
    '..tccccccCCC..',
    '.tcccccccCCCC.',
    '.tcccccccCCCC.',
    '.tccccccCCCCC.',
    '..ccccccCCCC..',
    '..bbccCCCVV...',
    '.bwbBr..VwVv..',
    '..bBrrR..vv...',
  ],
  caliz_de_plata: [
    '..mmmmmmmmmm..',
    '..RRRRRRRRRR..',
    '..mwmmmmmmff..',
    '..mwmmbbmmff..',
    '..mwmmbbmmff..',
    '...mwmmmmff...',
    '....mmmmff....',
    '.....mmff.....',
    '......mf......',
    '......gg......',
    '......mf......',
    '......mf......',
    '....mwmmff....',
    '...mmmmmfff...',
  ],
  saco: [
    '....cc..cc....',
    '.....cccc.....',
    '....gggggg....',
    '....tccccC....',
    '...tcccccCC...',
    '..tccccccCCC..',
    '..tcccggcCCC..',
    '.tcccgGGgCCCC.',
    '.tcccgGGgCCCC.',
    '.tccccggCCCCC.',
    '.tccccccCCCCC.',
    '..ccccccCCCC..',
    '...cccCCCCC...',
    '..............',
  ],
} satisfies Record<string, readonly string[]>;

export type TesoroId = keyof typeof GRIDS;

/** Cuál es, por la clave de su nombre (`objetos.tesoros.<id>.nombre`). */
export function tesoroId(it: Pick<Item, 'name'>): TesoroId {
  const k = typeof it.name === 'object' && it.name && 'k' in it.name ? String(it.name.k) : '';
  const id = k.split('.')[2] ?? '';
  return id in GRIDS ? (id as TesoroId) : 'saco';
}

const cache = new Map<TesoroId, PixelBuffer>();

export function tesoroIcon(id: TesoroId): PixelBuffer {
  const hit = cache.get(id);
  if (hit) return hit;
  const b = new PixelBuffer(14, 14);
  GRIDS[id].forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (TONO[c]) b.set(x, y, TONO[c]);
    }),
  );
  const out = b.outlined((n) => darker(toHex(n), 2));
  cache.set(id, out);
  return out;
}
