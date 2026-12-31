/**
 * Las guías de la «Guía del gremio» (`ui/GuiaGremio.tsx`): tarjetas con una captura fija del juego, el marco de
 * lo que hay que tocar y su texto (`src/textos/<idioma>/guias.yaml`). Las capturas y los marcos
 * los saca `tools/shots/guia.mjs` jugando el tutorial; si cambia la escena, se vuelven a sacar.
 * Las de «Los primeros días» y «El día a día», `tools/shots/guia-nuevos.mjs`.
 * Para una guía nueva: sus tarjetas en `GUIDES`, sus textos (con `nombre` y `lema`) y su sitio en
 * `GUIDE_GROUPS`; si es de algo que solo sale con Beta, también en `GUIDES_BETA`.
 */
import type { RoomType } from './rooms';
import marcos from '../assets/guia/marcos.json';
import o1 from '../assets/guia/obras-1.jpg';
import o2 from '../assets/guia/obras-2.jpg';
import o3 from '../assets/guia/obras-3.jpg';
import o4 from '../assets/guia/obras-4.jpg';
import o5 from '../assets/guia/obras-5.jpg';
import o6 from '../assets/guia/obras-6.jpg';
import o7 from '../assets/guia/obras-7.jpg';
import o8 from '../assets/guia/obras-8.jpg';
import o9 from '../assets/guia/obras-9.jpg';
import o10 from '../assets/guia/obras-10.jpg';
import o11 from '../assets/guia/obras-11.jpg';
import o12 from '../assets/guia/obras-12.jpg';
import o13 from '../assets/guia/obras-13.jpg';
import o14 from '../assets/guia/obras-14.jpg';
import e1 from '../assets/guia/exp-1.jpg';
import e2 from '../assets/guia/exp-2.jpg';
import e3 from '../assets/guia/exp-3.jpg';
import e4 from '../assets/guia/exp-4.jpg';
import e5 from '../assets/guia/exp-5.jpg';
import e6 from '../assets/guia/exp-6.jpg';
import e7 from '../assets/guia/exp-7.jpg';
import e8 from '../assets/guia/exp-8.jpg';
import e9 from '../assets/guia/exp-9.jpg';
import e10 from '../assets/guia/exp-10.jpg';
import casa from '../assets/guia/nuevo-casa.jpg';
import caja from '../assets/guia/nuevo-caja.jpg';
import tablon from '../assets/guia/nuevo-tablon.jpg';
import grupo from '../assets/guia/nuevo-grupo.jpg';
import informe from '../assets/guia/nuevo-informe.jpg';
import barra from '../assets/guia/nuevo-barra.jpg';
import tareas from '../assets/guia/nuevo-tareas.jpg';
import cena from '../assets/guia/nuevo-cena.jpg';
import pago from '../assets/guia/nuevo-pago.jpg';
import cama from '../assets/guia/nuevo-cama.jpg';
import equipo from '../assets/guia/nuevo-equipo.jpg';
import ratas from '../assets/guia/nuevo-ratas.jpg';
import rumor from '../assets/guia/nuevo-rumor.jpg';
import moral from '../assets/guia/nuevo-moral.jpg';
import objetivos from '../assets/guia/nuevo-objetivos.jpg';
import armasTipos from '../assets/novedades/armas-tipos.jpg';
import armasVa from '../assets/novedades/armas-va.jpg';
import hilosTaller from '../assets/novedades/hilos-taller.jpg';
import templadoMejorar from '../assets/novedades/templado-mejorar.jpg';
import templadoSubir from '../assets/novedades/templado-subir.jpg';
import templadoLeyenda from '../assets/novedades/templado-leyenda.jpg';
import templadoSobra from '../assets/novedades/templado-sobra.jpg';
import habilidadesLinea from '../assets/novedades/habilidades-linea.jpg';
import habilidadesRanura from '../assets/novedades/habilidades-ranura.jpg';
import habilidadesTelon from '../assets/novedades/habilidades-telon.jpg';
import roblePlantas from '../assets/novedades/roble-plantas.jpg';
import robleCronista from '../assets/novedades/roble-cronista.jpg';
import robleInvestigar from '../assets/novedades/roble-investigar.jpg';
import palomarRuina from '../assets/novedades/palomar-ruina.jpg';
import palomarRepara from '../assets/novedades/palomar-repara.jpg';
import palomarNidos from '../assets/novedades/palomar-nidos.jpg';
import gacetaNoticias from '../assets/novedades/gaceta-noticias.jpg';
import visitasIr from '../assets/novedades/visitas-ir.jpg';
import visitasFirma from '../assets/novedades/visitas-firma.jpg';
import combateBlanco from '../assets/novedades/combate-blanco.jpg';
import combateAuto from '../assets/novedades/combate-auto.jpg';
import escenaTocar from '../assets/novedades/escena-tocar.jpg';
import escenaParar from '../assets/novedades/escena-parar.jpg';
import escenaFicha from '../assets/novedades/escena-ficha.jpg';
import acechadoresManada from '../assets/novedades/acechadores-manada.jpg';
import bandasSalto from '../assets/novedades/bandas-salto.jpg';
import palomarPostigos from '../assets/novedades/palomar-postigos.jpg';

export interface GuideCard {
  /** La captura (recorte de 420 × 360 del móvil). */
  img: string;
  /** Lo que hay que tocar, en % de la captura: x, y, ancho y alto. */
  box: readonly [number, number, number, number];
  /** Clave del paso en `guias.<guía>` (con `titulo` y `texto`). */
  key: string;
  /** En vez de captura, la lista de los colores de las reacciones. */
  colores?: boolean;
  /** La tarjeta es de otra guía: de ella salen sus textos. */
  de?: string;
}

const BOXES = marcos as unknown as Record<string, [number, number, number, number]>;
const card = (img: string, shot: string, key: string): GuideCard => ({
  img,
  box: BOXES[shot] ?? [0, 0, 0, 0],
  key,
});

/** Una tarjeta sin marco (las imágenes de los avisos de novedades). */
const foto = (img: string, key: string): GuideCard => ({ img, box: [0, 0, 0, 0], key });

/** El triángulo de las armas: la misma tarjeta en las guías de combate, talleres y habilidades. */
const tipos: GuideCard = { ...foto(armasTipos, 'tipos'), de: 'combate' };

export const GUIDES = {
  primeros: [
    card(casa, 'nuevo-casa', 'casa'),
    card(caja, 'nuevo-caja', 'caja'),
    card(tablon, 'nuevo-tablon', 'tablon'),
    card(grupo, 'nuevo-grupo', 'grupo'),
    card(informe, 'nuevo-informe', 'informe'),
    card(barra, 'nuevo-barra', 'barra'),
    card(tareas, 'nuevo-tareas', 'tareas'),
    card(cena, 'nuevo-cena', 'cena'),
    card(pago, 'nuevo-pago', 'pago'),
  ],
  diario: [
    card(cama, 'nuevo-cama', 'cama'),
    card(equipo, 'nuevo-equipo', 'equipo'),
    card(ratas, 'nuevo-ratas', 'ratas'),
    card(rumor, 'nuevo-rumor', 'rumor'),
    card(moral, 'nuevo-moral', 'moral'),
    card(objetivos, 'nuevo-objetivos', 'objetivos'),
    card(o1, 'obras-1', 'obras'),
  ],
  obras: [
    card(o1, 'obras-1', 'abrir'),
    card(o2, 'obras-2', 'solar'),
    card(o3, 'obras-3', 'ampliar'),
    card(o14, 'obras-14', 'sala'),
    card(o4, 'obras-4', 'cajon'),
    card(o5, 'obras-5', 'mover'),
    card(o6, 'obras-6', 'encoger'),
    card(o7, 'obras-7', 'rojo'),
    card(o8, 'obras-8', 'excavar'),
    card(o9, 'obras-9', 'construir'),
    card(o10, 'obras-10', 'pagar'),
    card(o11, 'obras-11', 'falta'),
    card(o12, 'obras-12', 'guardar'),
    card(o13, 'obras-13', 'seguir'),
  ],
  expediciones: [
    card(e1, 'exp-1', 'abrir'),
    card(e2, 'exp-2', 'rumbo'),
    card(e3, 'exp-3', 'quien'),
    card(e4, 'exp-4', 'raciones'),
    card(e5, 'exp-5', 'salir'),
    card(e6, 'exp-6', 'visor'),
    card(e7, 'exp-7', 'suceso'),
    card(e8, 'exp-8', 'vida'),
    card(e9, 'exp-9', 'volver'),
    card(e10, 'exp-10', 'mochila'),
  ],
  combate: [
    foto(combateBlanco, 'blanco'),
    tipos,
    foto(escenaTocar, 'tocar'),
    foto(escenaParar, 'parar'),
    { ...foto('', 'colores'), colores: true },
    foto(escenaFicha, 'ficha'),
    foto(acechadoresManada, 'lineas'),
    foto(combateAuto, 'auto'),
    foto(bandasSalto, 'asaltos'),
  ],
  talleres: [
    tipos,
    foto(hilosTaller, 'fabricar'),
    foto(templadoMejorar, 'mejorar'),
    foto(templadoSubir, 'subir'),
    foto(templadoLeyenda, 'leyenda'),
    foto(templadoSobra, 'sobra'),
  ],
  habilidades: [
    foto(habilidadesLinea, 'linea'),
    foto(habilidadesRanura, 'ranura'),
    foto(habilidadesTelon, 'rama'),
    foto(armasVa, 'arma'),
    tipos,
    foto(roblePlantas, 'roble'),
    foto(robleCronista, 'cronista'),
    foto(robleInvestigar, 'investigar'),
  ],
  palomar: [
    foto(palomarRuina, 'torre'),
    foto(palomarRepara, 'repara'),
    foto(palomarNidos, 'nidos'),
    foto(gacetaNoticias, 'gaceta'),
    foto(visitasIr, 'visita'),
    foto(visitasFirma, 'firma'),
    foto(palomarPostigos, 'postigos'),
  ],
} satisfies Record<string, readonly GuideCard[]>;

export type GuideId = keyof typeof GUIDES;
/** El orden y los apartados de la lista (`guias.grupo.<clave>`). */
export const GUIDE_GROUPS: readonly { key: string; guides: readonly GuideId[] }[] = [
  { key: 'empezar', guides: ['primeros', 'diario'] },
  {
    key: 'despues',
    guides: ['obras', 'expediciones', 'combate', 'talleres', 'habilidades', 'palomar'],
  },
];
/** Las de lo que solo está con Beta. */
export const GUIDES_BETA: readonly GuideId[] = ['combate', 'talleres', 'habilidades', 'palomar'];

/**
 * A qué tarjeta lleva el «?» de cada pantalla (`ui/GuiaLink.tsx`): `[guía, tarjeta]`. Los de una guía
 * de Beta solo salen con Beta.
 */
export const ENLACES = {
  casa: ['primeros', 'casa'],
  caja: ['primeros', 'caja'],
  tablon: ['primeros', 'tablon'],
  encargo: ['primeros', 'grupo'],
  informes: ['primeros', 'informe'],
  barra: ['primeros', 'barra'],
  tareas: ['primeros', 'tareas'],
  cena: ['primeros', 'cena'],
  pago: ['primeros', 'pago'],
  curar: ['diario', 'cama'],
  equipo: ['diario', 'equipo'],
  moral: ['diario', 'moral'],
  objetivos: ['diario', 'objetivos'],
  obras: ['obras', 'abrir'],
  obrasSala: ['obras', 'sala'],
  expediciones: ['expediciones', 'abrir'],
  rumbo: ['expediciones', 'rumbo'],
  visor: ['expediciones', 'visor'],
  suceso: ['expediciones', 'suceso'],
  combate: ['combate', 'blanco'],
  tipos: ['combate', 'tipos'],
  tacticas: ['combate', 'auto'],
  fabricar: ['talleres', 'fabricar'],
  ranuras: ['habilidades', 'ranura'],
  ramas: ['habilidades', 'rama'],
  roble: ['habilidades', 'roble'],
  cronista: ['habilidades', 'cronista'],
  investigar: ['habilidades', 'investigar'],
  torre: ['palomar', 'torre'],
  nidos: ['palomar', 'nidos'],
  gaceta: ['palomar', 'gaceta'],
  visita: ['palomar', 'visita'],
  firma: ['palomar', 'firma'],
} as const satisfies Record<string, readonly [GuideId, string]>;
export type Enlace = keyof typeof ENLACES;

/** El de la ficha de cada sala; las demás, el de la taberna. */
const DE_SALA: Partial<Record<RoomType, Enlace>> = {
  salon: 'caja',
  tesoro: 'caja',
  cocina: 'cena',
  bodega: 'cena',
  despensa: 'cena',
  enfermeria: 'curar',
  armeria: 'equipo',
  servicio: 'tareas',
  mapas: 'expediciones',
};
export const enlaceDeSala = (type: RoomType, beta: boolean): Enlace =>
  beta && (type === 'forja' || type === 'sastreria') ? 'fabricar' : (DE_SALA[type] ?? 'casa');
