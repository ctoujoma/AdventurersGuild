/**
 * Los enemigos nuevos de la segunda y la tercera tanda (a prueba, a la espera de que el usuario elija; aún no los
 * usa el juego): el dibujo de cada uno y cuántos colores tiene. Para las herramientas y las pruebas.
 */
import type { FoeArt } from '../foes';
import { barqueroArt } from './barquero';
import { babosaArt } from './babosa';
import { carneroArt } from './carnero';
import { espantapajarosArt } from './espantapajaros';
import { gargolaArt } from './gargola';
import { libroArt } from './libro';
import { plantaArt } from './planta';
import { carambanoArt } from './carambano';
import { pescadorArt } from './pescador';
import { titereArt } from './titere';
import { totemArt } from './totem';
import { urracaArt } from './urraca';
import { cerrojoArt } from './cerrojo';
import { erizoArt } from './erizo';
import { espejoArt } from './espejo';
import { koboldArt } from './kobold';
import { cangrejoArt } from './cangrejo';
import { gusanoArt } from './gusano';
import { lamparaArt } from './lampara';
import { toconArt } from './tocon';
import { minotauroArt } from './minotauro';
import { hidraArt } from './hidra';
import { tejedoraArt } from './tejedora';
import { mamutArt } from './mamut';
import { licheArt } from './liche';
import { arpiaArt } from './arpia';
import { yetiArt } from './yeti';
import { momiaArt } from './momia';
import { cuboArt } from './cubo';
import { guivernoArt } from './guiverno';
import { sabuesoArt } from './sabueso';
import { diablilloArt } from './diablillo';
import { salamandraArt } from './salamandra';
import { jineteArt } from './jinete';
import { colosoArt } from './coloso';
import { manticoraArt } from './manticora';
import { descabezadoArt } from './descabezado';
import { polillaArt } from './polilla';
import { krakenArt } from './kraken';
import { ojoArt } from './ojosello';
import { cerberoArt } from './cerbero';
import { fenixArt } from './fenix';
import { gorgonaArt } from './gorgona';
import { licantropoArt } from './licantropo';
import { mandragoraArt } from './mandragora';
import { escarabajoArt } from './escarabajo';
import { ciempiesArt } from './ciempies';
import { cocatrizArt } from './cocatriz';
import { lagartoArt } from './lagarto';
import { escorpionArt } from './escorpion';
import { elementalArt } from './elemental';
import { necrofagoArt } from './necrofago';
import { alquimistaArt } from './alquimista';
import { hadaArt } from './hada';
import { topoArt } from './topo';
import { medusaArt } from './medusa';
import { quelpiArt } from './quelpi';
import { arqueroArt } from './arquero';
import { cultistaArt } from './cultista';

export type Nuevo = readonly [(k?: number) => FoeArt, number];

export const GUARDIANES_2: Readonly<Record<string, Nuevo>> = {
  tocon: [toconArt, 1],
  gusano: [gusanoArt, 1],
  barquero: [barqueroArt, 1],
  cangrejo: [cangrejoArt, 1],
  lampara: [lamparaArt, 1],
};

export const BICHOS_2: Readonly<Record<string, Nuevo>> = {
  babosa: [babosaArt, 3],
  cerrojo: [cerrojoArt, 2],
  erizo: [erizoArt, 2],
  espejo: [espejoArt, 2],
  kobold: [koboldArt, 3],
  carnero: [carneroArt, 2],
  espantapajaros: [espantapajarosArt, 2],
  gargola: [gargolaArt, 2],
  libro: [libroArt, 3],
  planta: [plantaArt, 2],
  carambano: [carambanoArt, 2],
  pescador: [pescadorArt, 2],
  titere: [titereArt, 2],
  totem: [totemArt, 2],
  urraca: [urracaArt, 2],
};

/** La tercera tanda (fantasía de la de siempre, y guardianes con varios ataques). */
export const GUARDIANES_3: Readonly<Record<string, Nuevo>> = {
  minotauro: [minotauroArt, 1],
  hidra: [hidraArt, 1],
  tejedora: [tejedoraArt, 1],
  mamut: [mamutArt, 1],
  liche: [licheArt, 1],
  coloso: [colosoArt, 1],
  manticora: [manticoraArt, 1],
  descabezado: [descabezadoArt, 1],
  polilla: [polillaArt, 1],
  kraken: [krakenArt, 1],
  ojo: [ojoArt, 1],
  cerbero: [cerberoArt, 1],
  fenix: [fenixArt, 1],
  gorgona: [gorgonaArt, 1],
  licantropo: [licantropoArt, 1],
};

export const BICHOS_3: Readonly<Record<string, Nuevo>> = {
  arpia: [arpiaArt, 2],
  yeti: [yetiArt, 2],
  momia: [momiaArt, 2],
  cubo: [cuboArt, 3],
  guiverno: [guivernoArt, 3],
  sabueso: [sabuesoArt, 3],
  diablillo: [diablilloArt, 3],
  salamandra: [salamandraArt, 2],
  jinete: [jineteArt, 2],
  mandragora: [mandragoraArt, 2],
  escarabajo: [escarabajoArt, 3],
  ciempies: [ciempiesArt, 2],
  cocatriz: [cocatrizArt, 2],
  lagarto: [lagartoArt, 3],
  escorpion: [escorpionArt, 3],
  elemental: [elementalArt, 3],
  necrofago: [necrofagoArt, 2],
  alquimista: [alquimistaArt, 3],
  hada: [hadaArt, 3],
  topo: [topoArt, 2],
  medusa: [medusaArt, 3],
  quelpi: [quelpiArt, 2],
  arquero: [arqueroArt, 3],
  cultista: [cultistaArt, 3],
};

/** Todos, los de las dos tandas de esta carpeta. */
export const TODOS_NUEVOS: Readonly<Record<string, Nuevo>> = {
  ...GUARDIANES_2,
  ...BICHOS_2,
  ...GUARDIANES_3,
  ...BICHOS_3,
};
