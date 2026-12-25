import type { HiloId } from '../data/hilos';
import type { PiezaId } from '../data/piezas';

/**
 * Las armas a 12 × 12, para la escena (`rackIcon` en `items.ts`): las mismas rejillas de 14 × 14
 * con dos pasos menos en su diagonal. Quitar a la vez una fila y su columna acorta el mango o la
 * hoja sin deformar el resto. Aquí, por modelo o por nombre de legendaria, la segunda de las dos
 * filas que se quitan (la primera es la de encima); con 0, los bordes, que están vacíos.
 */
export const CORTE: Readonly<Record<HiloId, number> & Record<string, number>> = {
  espada_soldado: 3,
  espada_guardia: 2,
  espada_ropera: 3,
  punal_contrabandista: 2,
  punal_estilete: 3,
  punal_monte: 0,
  hacha_guerra: 10,
  hacha_lenador: 9,
  hacha_verdugo: 3,
  maza_guerra: 10,
  maza_sacristan: 10,
  maza_peregrino: 8,
  arco_largo: 8,
  arco_caza: 9,
  arco_montaraz: 6,
  baculo_fresno: 9,
  baculo_cristal: 9,
  baculo_avellano: 9,
  varita_serbal: 9,
  varita_cristal: 9,
  varita_hueso: 9,
  'Hoja de Vadoverde': 2,
  'Mandoble de Hierronegro': 1,
  'La Última Palabra': 2,
  'Colmillo de víbora': 10,
  Partecumbres: 3,
  'Hacha de guerra rúnica': 10,
  Amén: 10,
  'La Penitente': 8,
  'Arco de la Luna Vieja': 7,
  'Arco de los Dos Vientos': 8,
  'Báculo del Primer Invierno': 10,
  'Báculo de ceniza': 9,
  'Varita de la Abuela Tormenta': 10,
  'Cetro de la Reina': 9,
};

/** Una rejilla de 14 × 14 a 12 × 12, sin las filas del corte `r` ni sus columnas. */
export function mini(rows: readonly string[], r: number): string[] {
  const filas = r ? [r - 1, r] : [0, 13];
  const columnas = filas.map((y) => 13 - y);
  return rows
    .filter((_, y) => !filas.includes(y))
    .map((f) => [...f].filter((_, x) => !columnas.includes(x)).join(''));
}

type Dos = readonly [number, number];
/**
 * El resto del equipo a 12 × 12, por modelo o por nombre de legendaria: las dos filas y las dos
 * columnas que se quitan (vacías o repetidas, y a la misma distancia de los lados si es simétrica).
 */
export const CORTE_PIEZA: Readonly<
  Record<PiezaId, readonly [Dos, Dos]> & Record<string, readonly [Dos, Dos]>
> = {
  coraza: [
    [8, 13],
    [4, 9],
  ],
  cota: [
    [7, 13],
    [4, 9],
  ],
  escudo: [
    [3, 8],
    [0, 13],
  ],
  escudoTachonado: [
    [4, 9],
    [4, 9],
  ],
  capa: [
    [8, 13],
    [0, 13],
  ],
  capaForrada: [
    [9, 13],
    [0, 13],
  ],
  botas: [
    [4, 13],
    [0, 13],
  ],
  botasCuero: [
    [0, 1],
    [0, 13],
  ],
  ganzuas: [
    [2, 13],
    [12, 13],
  ],
  ganzuasTempladas: [
    [12, 13],
    [3, 7],
  ],
  amuleto: [
    [0, 13],
    [0, 13],
  ],
  amuletoHierbas: [
    [10, 13],
    [12, 13],
  ],
  'Capa élfica': [
    [8, 13],
    [0, 13],
  ],
  'Capa de piel de ceniza': [
    [5, 9],
    [0, 13],
  ],
  'Coraza de escamas de sierpe': [
    [8, 13],
    [4, 9],
  ],
  'Escudo de escama blanca': [
    [4, 13],
    [0, 13],
  ],
  'Botas de siete leguas': [
    [8, 13],
    [6, 13],
  ],
  'Corona del Rey Ahogado': [
    [0, 13],
    [0, 13],
  ],
};

/** Una rejilla de 14 × 14 sin esas filas ni esas columnas. */
export const sinFilas = (rows: readonly string[], [f, c]: readonly [Dos, Dos]): string[] =>
  rows
    .filter((_, y) => !f.includes(y))
    .map((r) => [...r].filter((_, x) => !c.includes(x)).join(''));
