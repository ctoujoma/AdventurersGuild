/**
 * Las diapositivas de cada aviso de novedades (`core/novedades.ts`): una imagen (con su marco,
 * si señala algo) y la clave de su texto en `novedades.<aviso>.<clave>` (`titulo` y `texto`).
 * Las imágenes pueden ser las de una guía (como aquí) o propias, en `src/assets/novedades/`.
 */
import { GUIDES, type GuideCard, type GuideId } from './guides';
import viajero from '../assets/novedades/detalles-viajero.jpg';
import anuncio from '../assets/novedades/detalles-anuncio.jpg';
import entreno from '../assets/novedades/detalles-entreno.jpg';
import equipo from '../assets/novedades/detalles-equipo.jpg';
import filtro from '../assets/novedades/heroes-filtro.jpg';
import vender from '../assets/novedades/almacen-vender.jpg';
import subir from '../assets/novedades/recibidor-subir.jpg';
import pasarela from '../assets/novedades/recibidor-pasarela.jpg';
import entrenoPrado from '../assets/novedades/entreno-prado.jpg';
import escenaTocar from '../assets/novedades/escena-tocar.jpg';
import escenaParar from '../assets/novedades/escena-parar.jpg';
import escenaFicha from '../assets/novedades/escena-ficha.jpg';
import sotanoLados from '../assets/novedades/sotano-lados.jpg';
import sotanoJardin from '../assets/novedades/sotano-jardin.jpg';
import sotanoCasas from '../assets/novedades/sotano-casas.jpg';
import palomarRuina from '../assets/novedades/palomar-ruina.jpg';
import palomarRepara from '../assets/novedades/palomar-repara.jpg';
import palomarNidos from '../assets/novedades/palomar-nidos.jpg';
import palomarPlantas from '../assets/novedades/palomar-plantas.jpg';
import palomarPostigos from '../assets/novedades/palomar-postigos.jpg';
import gacetaCarbon from '../assets/novedades/gaceta-carbon.jpg';
import gacetaNoticias from '../assets/novedades/gaceta-noticias.jpg';
import gacetaBrindis from '../assets/novedades/gaceta-brindis.jpg';
import gacetaTuyo from '../assets/novedades/gaceta-tuyo.jpg';
import palomaPinta from '../assets/novedades/paloma-pinta.jpg';
import palomaNidos from '../assets/novedades/paloma-nidos.jpg';
import palomaReto from '../assets/novedades/paloma-reto.jpg';
import guiaDonde from '../assets/novedades/guia-donde.jpg';
import guiaLista from '../assets/novedades/guia-lista.jpg';
import guiaNotas from '../assets/novedades/guia-notas.jpg';
import visitasIr from '../assets/novedades/visitas-ir.jpg';
import visitasDentro from '../assets/novedades/visitas-dentro.jpg';
import visitasFirma from '../assets/novedades/visitas-firma.jpg';
import visitasCesta from '../assets/novedades/visitas-cesta.jpg';
import juntosInvita from '../assets/novedades/juntos-invita.jpg';
import juntosPelea from '../assets/novedades/juntos-pelea.jpg';
import juntosVota from '../assets/novedades/juntos-vota.jpg';
import juntosRitmo from '../assets/novedades/juntos-ritmo.jpg';
import menus from '../assets/novedades/fluidez-menus.jpg';
import carga from '../assets/novedades/fluidez-carga.jpg';
import lista from '../assets/novedades/fluidez-heroes.jpg';
import consejos from '../assets/novedades/fluidez-consejos.jpg';
import fotogramas from '../assets/novedades/fluidez-fotogramas.jpg';
import habLinea from '../assets/novedades/habilidades-linea.jpg';
import habRanura from '../assets/novedades/habilidades-ranura.jpg';
import habTelon from '../assets/novedades/habilidades-telon.jpg';
import habArbol from '../assets/novedades/habilidades-arbol.jpg';
import robleRuina from '../assets/novedades/roble-ruina.jpg';
import roblePlantas from '../assets/novedades/roble-plantas.jpg';
import robleCronista from '../assets/novedades/roble-cronista.jpg';
import robleInvestigar from '../assets/novedades/roble-investigar.jpg';
import robleOrbes from '../assets/novedades/roble-orbes.jpg';
import robleUiArbol from '../assets/novedades/roble-ui-arbol.jpg';
import robleUiCodice from '../assets/novedades/roble-ui-codice.jpg';
import robleUiLema from '../assets/novedades/roble-ui-lema.jpg';
import toquesCalle from '../assets/novedades/toques-calle.jpg';
import toquesCuelga from '../assets/novedades/toques-cuelga.jpg';
import toquesGolpe from '../assets/novedades/toques-golpe.jpg';
import guardTres from '../assets/novedades/guardianes-tres.jpg';
import guardConocidos from '../assets/novedades/guardianes-conocidos.jpg';
import guardTercero from '../assets/novedades/guardianes-tercero.jpg';
import guardVuelven from '../assets/novedades/guardianes-vuelven.jpg';
import guardSalvaje from '../assets/novedades/guardianes-salvaje.jpg';
import trastosDiana from '../assets/novedades/trastos-diana.jpg';
import trastosVela from '../assets/novedades/trastos-vela.jpg';
import trastosCaldero from '../assets/novedades/trastos-caldero.jpg';
import trastosGlobo from '../assets/novedades/trastos-globo.jpg';
import armasMano from '../assets/novedades/armas-mano.jpg';
import armasTipos from '../assets/novedades/armas-tipos.jpg';
import armasMejor from '../assets/novedades/armas-mejor.jpg';
import armasVa from '../assets/novedades/armas-va.jpg';
import armasLeer from '../assets/novedades/armas-leer.jpg';
import hilosModelos from '../assets/novedades/hilos-modelos.jpg';
import hilosTaller from '../assets/novedades/hilos-taller.jpg';
import hilosLegendarias from '../assets/novedades/hilos-legendarias.jpg';
import hilosArcon from '../assets/novedades/hilos-arcon.jpg';
import especialesClases from '../assets/novedades/especiales-clases.jpg';
import especialesMano from '../assets/novedades/especiales-mano.jpg';
import especialesRemate from '../assets/novedades/especiales-remate.jpg';
import acechadoresTres from '../assets/novedades/acechadores-tres.jpg';
import acechadoresSalto from '../assets/novedades/acechadores-salto.jpg';
import acechadoresTrampa from '../assets/novedades/acechadores-trampa.jpg';
import acechadoresManada from '../assets/novedades/acechadores-manada.jpg';
import templadoMejorar from '../assets/novedades/templado-mejorar.jpg';
import templadoSubir from '../assets/novedades/templado-subir.jpg';
import templadoLeyenda from '../assets/novedades/templado-leyenda.jpg';
import templadoSobra from '../assets/novedades/templado-sobra.jpg';
import areasFuego from '../assets/novedades/areas-fuego.jpg';
import areasOla from '../assets/novedades/areas-ola.jpg';
import areasGranizo from '../assets/novedades/areas-granizo.jpg';
import areasLluvia from '../assets/novedades/areas-lluvia.jpg';
import areasRemedio from '../assets/novedades/areas-remedio.jpg';
import maestriasArbol from '../assets/novedades/maestrias-arbol.jpg';
import maestriasEfectos from '../assets/novedades/maestrias-efectos.jpg';
import maestriasFicha from '../assets/novedades/maestrias-ficha.jpg';
import maestriasVacia from '../assets/novedades/maestrias-vacia.jpg';
import reaccionesPropias from '../assets/novedades/reacciones-propias.jpg';
import reaccionesGrupo from '../assets/novedades/reacciones-grupo.jpg';
import reaccionesCortan from '../assets/novedades/reacciones-cortan.jpg';
import rangosEscudos from '../assets/novedades/rangos-escudos.jpg';
import rangosRotulo from '../assets/novedades/rangos-rotulo.jpg';
import rangosPremio from '../assets/novedades/rangos-premio.jpg';
import rangosFama from '../assets/novedades/rangos-fama.jpg';
import guaridasMapa from '../assets/novedades/guaridas-mapa.jpg';
import guaridasGolpes from '../assets/novedades/guaridas-golpes.jpg';
import guaridasCarta from '../assets/novedades/guaridas-carta.jpg';
import guaridasPremio from '../assets/novedades/guaridas-premio.jpg';
import bandasSeis from '../assets/novedades/bandas-seis.jpg';
import bandasAmenaza from '../assets/novedades/bandas-amenaza.jpg';
import bandasSalto from '../assets/novedades/bandas-salto.jpg';
import bandasFicha from '../assets/novedades/bandas-ficha.jpg';

export interface NewsSlide {
  card: GuideCard;
  key: string;
}

export interface NewsDeck {
  slides: readonly NewsSlide[];
  /** La guía que se ofrece al final («Ver la guía»), si la hay. */
  guide?: GuideId;
  /** Acaba invitando a entrenar el combate («Entrenar», `ui/Entreno.tsx`). */
  entreno?: boolean;
}

/** Una diapositiva con imagen propia (sin marco: no señala nada). */
const own = (img: string, key: string): NewsSlide => ({
  card: { img, box: [0, 0, 0, 0], key },
  key,
});

const of = (guide: GuideId, key: string): NewsSlide => ({
  card: GUIDES[guide].find((c) => c.key === key)!,
  key,
});

export const NEWS_DECKS: Record<string, NewsDeck> = {
  'obras-cajon': {
    guide: 'obras',
    slides: [
      of('obras', 'ampliar'),
      of('obras', 'cajon'),
      of('obras', 'sala'),
      of('obras', 'mover'),
      of('obras', 'encoger'),
      of('obras', 'construir'),
      of('obras', 'guardar'),
    ],
  },
  'obras-lateral': {
    guide: 'obras',
    slides: [of('obras', 'cajon'), of('obras', 'sala'), of('obras', 'construir')],
  },
  'gremio-detalles': {
    slides: [
      own(viajero, 'viajero'),
      own(anuncio, 'anuncio'),
      own(entreno, 'entreno'),
      own(equipo, 'equipo'),
    ],
  },
  'heroes-filtro': {
    slides: [own(filtro, 'filtro')],
  },
  'almacen-vender': {
    slides: [own(vender, 'vender')],
  },
  'recibidor-alto': {
    slides: [own(subir, 'subir'), own(pasarela, 'pasarela')],
  },
  fluidez: {
    slides: [own(menus, 'menus'), own(carga, 'carga')],
  },
  'fluidez-heroes': {
    slides: [own(lista, 'heroes'), own(consejos, 'consejos'), own(fotogramas, 'fotogramas')],
  },
  habilidades: {
    slides: [
      own(habLinea, 'linea'),
      own(habRanura, 'ranura'),
      own(habTelon, 'telon'),
      own(habArbol, 'arbol'),
    ],
  },
  roble: {
    slides: [
      own(robleRuina, 'ruina'),
      own(roblePlantas, 'plantas'),
      own(robleCronista, 'cronista'),
      own(robleInvestigar, 'investigar'),
      own(robleOrbes, 'orbes'),
    ],
  },
  'roble-ui': {
    slides: [own(robleUiArbol, 'arbol'), own(robleUiCodice, 'codice'), own(robleUiLema, 'lema')],
  },
  toques: {
    slides: [own(toquesCalle, 'calle'), own(toquesCuelga, 'cuelga'), own(toquesGolpe, 'golpe')],
  },
  guardianes: {
    slides: [
      own(guardTres, 'tres'),
      own(guardConocidos, 'conocidos'),
      own(guardTercero, 'tercero'),
      own(guardVuelven, 'vuelven'),
      own(guardSalvaje, 'salvaje'),
    ],
  },
  trastos: {
    slides: [
      own(trastosDiana, 'diana'),
      own(trastosVela, 'vela'),
      own(trastosCaldero, 'caldero'),
      own(trastosGlobo, 'globo'),
    ],
  },
  armas: {
    slides: [
      own(armasMano, 'mano'),
      own(armasTipos, 'tipos'),
      own(armasMejor, 'mejor'),
      own(armasVa, 'va'),
      own(armasLeer, 'leer'),
    ],
  },
  'armas-modelos': {
    slides: [
      own(hilosModelos, 'modelos'),
      own(hilosTaller, 'taller'),
      own(hilosLegendarias, 'legendarias'),
      own(hilosArcon, 'arcon'),
    ],
  },
  especiales: {
    slides: [
      own(especialesClases, 'clases'),
      own(especialesMano, 'mano'),
      own(especialesRemate, 'remate'),
    ],
  },
  acechadores: {
    slides: [
      own(acechadoresTres, 'tres'),
      own(acechadoresSalto, 'salto'),
      own(acechadoresTrampa, 'trampa'),
      own(acechadoresManada, 'manada'),
    ],
  },
  templado: {
    slides: [
      own(templadoMejorar, 'mejorar'),
      own(templadoSubir, 'subir'),
      own(templadoLeyenda, 'leyenda'),
      own(templadoSobra, 'sobra'),
    ],
  },
  areas: {
    slides: [
      own(areasFuego, 'fuego'),
      own(areasOla, 'ola'),
      own(areasGranizo, 'granizo'),
      own(areasLluvia, 'lluvia'),
      own(areasRemedio, 'remedio'),
    ],
  },
  maestrias: {
    slides: [
      own(maestriasArbol, 'arbol'),
      own(maestriasEfectos, 'efectos'),
      own(maestriasFicha, 'ficha'),
      own(maestriasVacia, 'vacia'),
    ],
  },
  reacciones: {
    slides: [
      own(reaccionesPropias, 'propias'),
      own(reaccionesGrupo, 'grupo'),
      own(reaccionesCortan, 'cortan'),
    ],
  },
  rangos: {
    slides: [
      own(rangosEscudos, 'escudos'),
      own(rangosRotulo, 'rotulo'),
      own(rangosPremio, 'premio'),
      own(rangosFama, 'fama'),
    ],
  },
  guaridas: {
    slides: [
      own(guaridasMapa, 'mapa'),
      own(guaridasGolpes, 'golpes'),
      own(guaridasCarta, 'carta'),
      own(guaridasPremio, 'premio'),
    ],
  },
  bandas: {
    slides: [
      own(bandasSeis, 'seis'),
      own(bandasAmenaza, 'amenaza'),
      own(bandasSalto, 'salto'),
      own(bandasFicha, 'ficha'),
    ],
  },
  escena: {
    slides: [own(escenaTocar, 'tocar'), own(escenaParar, 'parar'), own(escenaFicha, 'ficha')],
  },
  sotano: {
    slides: [own(sotanoLados, 'lados'), own(sotanoJardin, 'jardin'), own(sotanoCasas, 'casas')],
  },
  palomar: {
    slides: [
      own(palomarRuina, 'ruina'),
      own(palomarRepara, 'repara'),
      own(palomarNidos, 'nidos'),
      own(palomarPlantas, 'plantas'),
      own(palomarPostigos, 'postigos'),
    ],
  },
  gaceta: {
    slides: [
      own(gacetaCarbon, 'carbon'),
      own(gacetaNoticias, 'noticias'),
      own(gacetaBrindis, 'brindis'),
      own(gacetaTuyo, 'tuyo'),
    ],
  },
  paloma: {
    slides: [own(palomaPinta, 'pinta'), own(palomaNidos, 'nidos'), own(palomaReto, 'reto')],
  },
  visitas: {
    slides: [
      own(visitasIr, 'ir'),
      own(visitasDentro, 'dentro'),
      own(visitasFirma, 'firma'),
      own(visitasCesta, 'cesta'),
    ],
  },
  guia: {
    slides: [
      { card: { img: guiaDonde, box: [36, 68, 27.9, 20], key: 'donde' }, key: 'donde' },
      own(guiaLista, 'lista'),
      own(guiaNotas, 'notas'),
    ],
  },
  juntos: {
    slides: [
      own(juntosInvita, 'invita'),
      own(juntosPelea, 'pelea'),
      own(juntosVota, 'vota'),
      own(juntosRitmo, 'ritmo'),
    ],
  },
  entreno: { slides: [own(entrenoPrado, 'prado')], entreno: true },
};
