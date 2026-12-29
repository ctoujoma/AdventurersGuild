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
  // Uno por habilidad (aprobados por el usuario, 25 dic): `r_`, reacciones; `a_`, especiales. Como
  // mucho 9 × 9, para que quepan en su medalla (`ui/arbolArte.ts`).
  r_escudo_arcano: ['..#####..', '.#.....#.', '#...w...#', '#..www..#', '#...w...#', '#..w.w..#', '#########'],
  r_muro: ['##.###.##', '#w.#w#.w#', '#w.#w#.w#', '#w.#w#.w#', '##.###.##', '#..###..#', '....#....'],
  r_arremeter: ['.....###.', '##..##w##', '....##w##', '###.##w##', '....##w##', '##..##w##', '.....###.'],
  r_zancadilla: ['.###.....', '.###.....', '.###.....', '.####....', '.######..', '.#######.', '.........', 'www.w.www'],
  r_antidoto: ['.#####.', '..#.#..', '..#.#..', '.#.w.#.', '#.www.#', '##.w.##', '#######', '.#####.'],
  r_parpadeo: ['..###....', '.#...#.w.', '#..w..#..', '#.www.#.w', '#.www.#..', '#..w..#.w', '.#...#.w.', '..###....'],
  r_contrahechizo: ['.######..', '.......#.', '..w....##', '.www...##', '..w....##', '.#.....#.', '########.', '.#.......'],
  r_egida: ['#..###..#', '#########', '####w####', '.##www##.', '#.##w##.#', '..#####..', '...###...', '....#....'],
  r_escudo_fe: ['..www..', '.w...w.', '..www..', '.......', '#######', '##.w.##', '#.www.#', '##.w.##', '.#####.'],
  r_rodar: ['...###...', '.##...##.', '.#.....#.', '#...w..#.', '#..w.####', '#...w.##.', '.#.....#.', '.##...##.', '...###...'],
  r_hierbas: ['.....####', '...#####.', '..###w##.', '.###w###.', '.##w###..', '.#w###...', '.w##.....', 'w........'],
  r_paso_atras: ['...#...#.', '..##..##.', '.##..##.w', '##..##..w', '.##..##.w', '..##..##.', '...#...#.'],
  r_desviar: ['##..####.', '##...###.', '##..#.##.', '##.#...#.', '##w......', '##.#.....', '##..#....', '##...#...'],
  r_al_vuelo: ['..#.#.#..', '..#.#.##.', '..######.', 'w.######w', 'ww#####ww', 'w.######w', '..#####..', '...###...'],
  r_cuerpo_tierra: ['......w..', 'wwwwwwww.', '......w..', '.........', '.##......', '####.###.', '.##.#####'],
  r_sudor_frio: ['.#######.', '#########', '#w.###.w#', '##.###.##', '#########', '#wwwwwww#', '#w#w#w#w#', '.#######.'],
  r_romper: ['....w....', '###.w.###', '#.#...#.#', '#..w.w..#', '#.#...#.#', '###.w.###', '....w....'],
  r_escapista: ['.###.....', '#...#.#..', '#...#.##.', '#..wwww##', '#...#.##.', '#...#.#..', '.###.....'],
  r_liberar: ['....w....', '###.w.###', '#.##w##.#', '#...w...#', '#.##w##.#', '###.w.###', '....w....', '...www...'],
  r_disipar: ['..####...', '.#....#..', '#..##..#.', '#.#..#.#.', '#.#.w#.#.', '#..##.#..', '.#...#..w', '..###..w.', '......w..'],
  r_silencio: ['.#######.', '#.......#', '#.w...w.#', '#..w.w..#', '#...w...#', '#..w.w..#', '#.w...w.#', '.#######.', '..##.....'],
  r_muro_llamas: ['..#...#..', '.##..##..', '.##..###.', '###.####.', '#########', '##w###w##', '#ww##www#', '.#######.'],
  a_escudazo: ['.####..#.', '#####.#..', '#www#....', '#w#w#.www', '#www#....', '.###..#..', '..#....#.'],
  a_tajo: ['...####..', '.....###.', '......###', '.......##', '......w##', '.....w###', '...ww###.', '.www###..'],
  a_hoja_veneno: ['.......##', '......##.', '.....##..', '....##...', '#.###..w.', '.##...www', '#.#...www', '.......w.'],
  a_golpe_bajo: ['##.......', '.##......', '..##..#..', '...##.#..', '....###..', '..#####..', '.........', 'wwwwwwwww'],
  a_rayo: ['.....###.', '....###..', '...###...', '..######.', '....###..', '...###...', '..###....', '..##.....', '..#......'],
  a_barrera: ['..#####..', '.#.....#.', '#...w...#', '#..www..#', '#...w...#', '#..w.w..#', '#..w.w..#', '.#.....#.', '..#####..'],
  a_bendicion: ['...w...', '..www..', '...w...', '...#...', '..###..', '.##.##.', '##.#.##', '..###..', '.##.##.'],
  a_luz_sagrada: ['#...#...#', '.#..#..#.', '..##w##..', '..#www#..', '##wwwww##', '..#www#..', '..##w##..', '.#..#..#.', '#...#...#'],
  a_castigo: ['...###...', '...#w#...', '...#w#...', '...#w#...', '.###w###.', '..##w##..', '...#w#...', '#...#...#', '.##...##.'],
  a_lluvia: ['#.......#', '#...#...#', '#...#...#', '#...#...#', '##..#..##', '#..###..#', '....#....'],
  a_trampa: ['#########', '#.#.#.#.#', 'w.w.w.w.w', '.........', 'w.w.w.w.w', '#.#.#.#.#', '#########'],
  a_golpe_brutal: ['....#....', '...##w...', '...##w...', '...##w...', '...##w...', '.#######.', '....#....', '#...#...#', '.#..#..#.'],
  a_desgarro: ['...#..#.#', '..##.##.#', '..#..#.##', '.##.##.#.', '.#..#.##.', '##.##.#..', '#..#..#..', 'w..w..w..'],
  a_cuchillo: ['w..#.....', '...##....', 'ww.######', '...##....', 'w..#.....'],
  a_plaga: ['..###.##.', '.########', '##w###w##', '#########', '.#######.', '.........', '.w..w..w.', '..w..w...'],
  a_escarcha: ['....#....', '.#.###.#.', '..#.#.#..', '.#.###.#.', '####w####', '.#.###.#.', '..#.#.#..', '.#.###.#.', '....#....'],
  a_lanza_luz: ['.....####', '......###', '.....#w##', '....#w#.#', '...#w#...', '..#w#....', '.#w#.....', '##.......'],
  a_atadura: ['..####...', '.#....#..', '#......#.', '.#....#..', '..####...', '....##...', '.....##..', '......##.', '.......##'],
  a_disparo_apuntado: ['#.#...#..', '.#.#..##.', '..######w', '.#.#..##.', '#.#...#..'],
  a_flecha_fuego: ['.....#...', '...#.##..', '....###.#', '...##w##.', '..##ww##.', '...#w##..', '..#.##...', '.#.......', '#........'],
  a_grito: ['..##.....', '.###..#..', '####...#.', '####.#.#.', '####...#.', '.###..#..', '..##.....'],
  a_danza: ['...##....', '....##.#.', '...#####.', '##.##.##.', '.###w###.', '.##.##.##', '.#####...', '.#.##....', '....##...'],
  a_levantar: ['....w....', '...www...', '..wwwww..', '....w....', '....w....', '.........', '.##......', '####.###.', '.##.#####'],
  // Los movimientos nuevos de los enemigos (por decidir).
  pisoton: ['..####...', '..####...', '..####...', '..#####..', '..######.', '.........', '#.#.#.#.#', '.#.....#.'],
  maldicion: ['..#####..', '.#######.', '.#ww#ww#.', '.#ww#ww#.', '.###w###.', '..#####..', '..#.#.#..', '.........', '#..###..#'],
  tunel: ['....w....', '...www...', '..w.w.w..', '....w....', '....w....', '.........', '##.....##', '.###.###.', '..#####..'],
  // Los golpes de las revanchas (`core/revanchas.ts`).
  espalda: ['..#####..', '.#.....#.', '#.......#', '#...w..w#', '#...w.w.#', '....ww..#', '....wwww.', '.........', '##...##..'],
  calla: ['.#######.', '#.......#', '#w.....w#', '#.w...w.#', '#..www..#', '#.w...w.#', '#w.....w#', '.#######.', '...##....'],
  remolino: ['..#####..', '.#.....#.', '#..www..#', '#.w...w.#', '#.w.w.w.#', '#.w..w..#', '#..w....#', '.#..####.', '..#......'],
  engulle: ['#########', '#w#w#w#w#', '#.......#', '....w....', '...www...', '....w....', '#.......#', '#w#w#w#w#', '#########'],
  piara: ['.##...##.', '####.####', '#w##.#w##', '####w####', '.........', '...##....', '..####...', '..#w##w..', '..####...'],
  hilos: ['.#######.', '..#.#.#..', '..#.#.#..', '..#.#.#..', '..#www#..', '..#www#..', '...www...', '..w.w.w..', '...w.w...'],
  hielo: ['...###...', '..#...#..', '.#..w..#.', '#..www..#', '#..www..#', '#...w...#', '#..w.w..#', '#..w.w..#', '#########'],
  a_andanada: ['.....#...', '######...', '.....#.#.', '..#######', '.....#.#.', '######...', '.....#...'],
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
  pisoton: 'pisoton',
  maldicion: 'maldicion',
  desgarro: 'a_desgarro',
  tunel: 'tunel',
  espalda: 'espalda',
  calla: 'calla',
  remolino: 'remolino',
  engulle: 'engulle',
  piara: 'piara',
  hilos: 'hilos',
  hielo: 'hielo',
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
  escudo_arcano: 'r_escudo_arcano',
  purificar: 'purificar',
  tiro_certero: 'certero',
  muro: 'r_muro',
  arremeter: 'r_arremeter',
  zancadilla: 'r_zancadilla',
  antidoto: 'r_antidoto',
  parpadeo: 'r_parpadeo',
  contrahechizo: 'r_contrahechizo',
  egida: 'r_egida',
  escudo_fe: 'r_escudo_fe',
  rodar: 'r_rodar',
  hierbas: 'r_hierbas',
  paso_atras: 'r_paso_atras',
  desviar: 'r_desviar',
  al_vuelo: 'r_al_vuelo',
  cuerpo_tierra: 'r_cuerpo_tierra',
  sudor_frio: 'r_sudor_frio',
  romper: 'r_romper',
  escapista: 'r_escapista',
  liberar: 'r_liberar',
  disipar: 'r_disipar',
  silencio: 'r_silencio',
  muro_llamas: 'r_muro_llamas',
};

export const ATK_ICON: Readonly<Record<AtaqueId, IconId>> = {
  provocar: 'provocar',
  punalada: 'punal',
  bola: 'fuego',
  curar: 'curar',
  andanada: 'a_andanada',
  escudazo: 'a_escudazo',
  tajo: 'a_tajo',
  hoja_veneno: 'a_hoja_veneno',
  golpe_bajo: 'a_golpe_bajo',
  rayo: 'a_rayo',
  barrera: 'a_barrera',
  bendicion: 'a_bendicion',
  castigo: 'a_castigo',
  lluvia: 'a_lluvia',
  trampa: 'a_trampa',
  golpe_brutal: 'a_golpe_brutal',
  desgarro: 'a_desgarro',
  cuchillo: 'a_cuchillo',
  plaga: 'a_plaga',
  escarcha: 'a_escarcha',
  lanza_luz: 'a_lanza_luz',
  luz_sagrada: 'a_luz_sagrada',
  atadura: 'a_atadura',
  disparo_apuntado: 'a_disparo_apuntado',
  flecha_fuego: 'a_flecha_fuego',
  grito: 'a_grito',
  danza: 'a_danza',
  levantar: 'a_levantar',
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
