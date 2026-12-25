/**
 * Iconos de la intención y de los botones de la pelea (T3.3, maquetas aprobadas en
 * `docs/maquetas/combate-intenciones/`). **Provisionales**, pintados a mano como mapas de píxeles
 * (`#`, el color de la familia; `w`, blanco; `.`, nada): el agente de arte los repinta
 * (`docs/encargos/arte-combate.md`, puntos 1 y 2). Los usan la interfaz (en SVG, `ui/PixIcon.tsx`)
 * y la escena (en el lienzo, `world/intenciones.ts`), siempre con su contorno oscuro.
 *
 * El color lo pone la familia (`FAMILY_HEX`): el de la intención es el del botón que la para.
 */
import type { MoveFamily, MoveId } from '../core/movimientos';
import type { AtaqueId, RespuestaId } from '../core/clases';

/**
 * El color de cada familia, en hex: desde 4c, los siete de R3 (los mismos tonos que `TONO_R3` de
 * `world/visor/vfx-r3.ts`); el golpe, gris; huir con botín, blanco (sin color).
 */
export const FAMILY_HEX: Readonly<Record<MoveFamily, string>> = {
  golpe: '#8b9bb4',
  rojo: '#e43b44',
  naranja: '#f77622',
  azul: '#0099db',
  verde: '#63c74d',
  morado: '#9b5fc0',
  amarillo: '#fee761',
  negro: '#3a4466',
  botin: '#c0cbdc',
};

/** El rojo del suelo (la telegrafía, siempre roja: duda 1 de las maquetas) y la tinta. */
export const TELE_RED = '#e43b44';
export const INK = '#181425';

// prettier-ignore
export const ICONS = {
  carga: ['....##....', '....###...', '##.#####..', '..#######.', '##.#####..', '....###...', '....##....'],
  salto: ['..####....', '.##..##...', '##....##..', '#......#..', '.....#.#.#', '......###.', '.......#..'],
  agarre: ['.#.#.#....', '.#.#.#.#..', '.#.#.#.#..', '.#######..', '.########.', '..######..', '...####...'],
  debil: ['..####..', '.#....#.', '#..##..#', '#.#ww#.#', '#.#ww#.#', '#..##..#', '.#....#.', '..####..'],
  tiro: ['#.......', '.#......', '..#.....', '...#..#.', '....#.#.', '.....##.', '...####.'],
  barrido: ['#........#', '##......##', '.###..###.', '..######..', '....##....'],
  aliento: ['....#.....', '...##..#..', '...###.#..', '..######..', '.#######..', '.###w####.', '.##www###.', '..##w###..', '...####...'],
  ceniza: ['#..#..#..', '..#..#..#', '.#..#..#.', '#..#..#..', '..#..#..#', '.#..#..#.'],
  conjuro: ['....#....', '....#....', '...#w#...', '####w####', '...#w#...', '....#....', '....#....'],
  cura: ['..###..', '..#w#..', '###w###', '#wwwww#', '###w###', '..#w#..', '..###..'],
  invocar: ['..#####..', '.#######.', '##..#..##', '#########', '.###.###.', '..#.#.#..'],
  barrera: ['#########', '#########', '####w####', '###www###', '.###w###.', '..#####..', '...###...', '....#....'],
  veneno: ['...#...', '...#...', '..###..', '.#####.', '##w####', '#w#####', '.#####.', '..###..'],
  botin: ['...##....', '..#..#...', '.######..', '########.', '###ww###.', '###ww###.', '.######..'],
  furia: ['#...#...#', '.#..#..#.', '..#####..', '###www###', '..#####..', '.#..#..#.', '#...#...#'],
  golpe: ['......##', '.....###', '....###.', '#..###..', '.####...', '..##....', '.#.#....', '#...#...'],
  zarpazo: ['#..#..#.', '#..#..#.', '.#..#..#', '.#..#..#', '..#..#..', '..#..#..'],
  interponerse: ['.#######.', '#########', '##wwwww##', '##w###w##', '##wwwww##', '.#######.', '..#####..', '...###...'],
  esquivar: ['......###', '....##...', '...#.....', '..#...#..', '.#...###.', '#...#####'],
  escudo: ['..#####..', '.#.....#.', '#.w.....#', '#.......#', '#.......#', '.#.....#.', '..#####..'],
  purificar: ['...#...', '..###..', '.#####.', '##.w.##', '#.www.#', '##.w.##', '.#####.'],
  certero: ['....#....', '..#####..', '.#..#..#.', '.#.....#.', '####w####', '.#.....#.', '.#..#..#.', '..#####..', '....#....'],
  provocar: ['.##.', '.##.', '.##.', '.##.', '....', '.##.'],
  fuego: ['...##...', '..####..', '.##ww##.', '##wwww##', '.##ww##.', '..####..'],
  curar: ['.##.##.', '#######', '##w####', '.#####.', '..###..', '...#...'],
  // 4d: a quién protege una reacción (maqueta aprobada en tools/r3-4d.html), en tinta.
  quien_el: ['...###...', '...###...', '...###...', '....#....', '..#####..', '...###...', '...###...', '...#.#...', '...#.#...'],
  quien_grupo: ['.........', '.#.....#.', '###.#.###', '.#.###.#.', '###.#.###', '#########', '.#######.', '.#.#.#.#.', '.#.#.#.#.'],
  quien_contra: ['...###...', '.##...##.', '.#..#..#.', '#..###..#', '#.##.##.#', '#..###..#', '.#..#..#.', '.##...##.', '...###...'],
  punal: ['......#', '.....##', '....##.', '...##..', '#.##...', '.##....', '#.#....'],
  // El panel «Habilidades» (maqueta elegida, docs/maquetas/habilidades): la pasiva del guerrero y
  // las marcas de estado de una ficha (falta nivel, falta investigar, la lleva, secreto, vacía).
  aguanta: ['..####..', '.#....#.', '#..##..#', '#.####.#', '#.####.#', '#..##..#', '.#....#.', '..####..'],
  candado: ['..###..', '.#...#.', '.#...#.', '#######', '###.###', '###.###', '#######'],
  matraz: ['.#####.', '..#.#..', '..#.#..', '.#...#.', '#.###.#', '#######', '.#####.'],
  rollo: ['######..', '#....##.', '#.##..#.', '#.....#.', '#.###.#.', '##....#.', '.######.'],
  hecho: ['......#', '.....##', '#...##.', '##.##..', '.###...', '..#....'],
  mas: ['..#..', '..#..', '#####', '..#..', '..#..'],
  duda: ['.####.', '##..##', '....##', '...##.', '..##..', '......', '..##..'],
  // Las armas («Armas» en docs/combate-rumbo.md): el tipo de cada una y de cada enemigo, y sin arma.
  tipo_pesada: ['.####...', '.#####..', '.####...', '..##....', '..##....', '..##....', '..##....', '..##....'],
  tipo_ligera: ['......##', '.....##.', '....##..', '...##...', '#.##....', '.##.....', '#.#.....'],
  tipo_magica: ['...#...', '...#...', '..###..', '#######', '..###..', '...#...', '...#...'],
  sin_arma: ['##', '##', '##', '##', '##', '..', '##', '##'],
  equis: ['##...##', '.##.##.', '..###..', '..###..', '.##.##.', '##...##'],
} as const satisfies Record<string, readonly string[]>;

export type IconId = keyof typeof ICONS;

/** El icono de cada movimiento (y de los nombres propios que tienen el suyo). */
const MOVE_ICON: Readonly<Record<MoveId, IconId>> = {
  golpe: 'golpe',
  tiro: 'tiro',
  carga: 'carga',
  salto: 'salto',
  barrido: 'barrido',
  conjuro: 'conjuro',
  cura: 'cura',
  invocar: 'invocar',
  barrera: 'barrera',
  veneno: 'veneno',
  agarre: 'agarre',
  huir: 'botin',
  furia: 'furia',
};
const NAME_ICON: Readonly<Record<string, IconId>> = {
  aliento: 'aliento',
  lluvia_ceniza: 'ceniza',
  zarpazo: 'zarpazo',
};

/** El icono de una intención (por su nombre propio si lo tiene, si no por su movimiento). */
export const intentIcon = (i: { move: MoveId; name?: string }): IconId =>
  (i.name && NAME_ICON[i.name]) || MOVE_ICON[i.move];

export const RESP_ICON: Readonly<Record<RespuestaId, IconId>> = {
  interponerse: 'interponerse',
  esquivar: 'esquivar',
  escudo_arcano: 'escudo',
  purificar: 'purificar',
  tiro_certero: 'certero',
  // T4.5: el icono de la de salida que hacen (hasta que el arte haga los suyos).
  muro: 'escudo',
  arremeter: 'certero',
  zancadilla: 'certero',
  antidoto: 'purificar',
  parpadeo: 'esquivar',
  contrahechizo: 'certero',
  egida: 'escudo',
  escudo_fe: 'interponerse',
  rodar: 'esquivar',
  hierbas: 'purificar',
  // 4c: prestados de las de salida (hasta que el arte haga los suyos).
  paso_atras: 'esquivar',
  desviar: 'interponerse',
  al_vuelo: 'esquivar',
  cuerpo_tierra: 'escudo',
  sudor_frio: 'purificar',
  romper: 'certero',
  escapista: 'esquivar',
  liberar: 'purificar',
  disipar: 'certero',
  silencio: 'certero',
  // 4d: el hueco de Elementos (prestado).
  muro_llamas: 'fuego',
};

export const ATK_ICON: Readonly<Record<AtaqueId, IconId>> = {
  provocar: 'provocar',
  punalada: 'punal',
  bola: 'fuego',
  curar: 'curar',
  andanada: 'tiro',
  // T4.5: con iconos que ya hay (hasta que el arte haga los suyos).
  escudazo: 'interponerse',
  tajo: 'zarpazo',
  hoja_veneno: 'veneno',
  golpe_bajo: 'punal',
  rayo: 'conjuro',
  barrera: 'barrera',
  bendicion: 'cura',
  castigo: 'golpe',
  lluvia: 'tiro',
  trampa: 'agarre',
  // 4b (solo en el Campo): también con iconos que ya hay.
  golpe_brutal: 'golpe',
  desgarro: 'zarpazo',
  cuchillo: 'punal',
  plaga: 'veneno',
  escarcha: 'conjuro',
  lanza_luz: 'certero',
  luz_sagrada: 'conjuro',
  atadura: 'agarre',
  disparo_apuntado: 'certero',
  flecha_fuego: 'fuego',
  grito: 'debil',
  // 4d (prestados): la Danza de hojas y Levantar.
  danza: 'punal',
  levantar: 'invocar',
};

/**
 * Los ataques que también paran (T3.2; 4c): la Puñalada, lo amarillo, y la Bola de fuego, la
 * barrera (amarilla). Llevan ese color.
 */
export const ATK_FAMILY: Readonly<Partial<Record<AtaqueId, MoveFamily>>> = {
  punalada: 'amarillo',
  bola: 'amarillo',
};

/** Las celdas de un icono: ancho, alto y qué hay en cada una ('#', 'w' o nada). */
export function iconCells(id: IconId): {
  w: number;
  h: number;
  at: (x: number, y: number) => string;
} {
  const rows = ICONS[id];
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  return {
    w,
    h,
    at: (x, y) => {
      const c = rows[y]?.[x];
      return c && c !== '.' ? c : '';
    },
  };
}

/** El contorno: las celdas vacías junto a una llena (también en diagonal), un píxel por fuera. */
export function iconInk(id: IconId): [number, number][] {
  const { w, h, at } = iconCells(id);
  const out: [number, number][] = [];
  for (let y = -1; y <= h; y++)
    for (let x = -1; x <= w; x++) {
      if (at(x, y)) continue;
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++)
        for (let dx = -1; dx <= 1 && !near; dx++) if (at(x + dx, y + dy)) near = true;
      if (near) out.push([x, y]);
    }
  return out;
}
