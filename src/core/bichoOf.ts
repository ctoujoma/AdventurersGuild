/**
 * Qué enemigo es el de un encargo, por lo que dice su texto (`data/bichos.ts`). Aparte del viaje
 * (`journey.ts`) para que el riesgo (`resolve.ts`) lo pueda usar sin traérselo entero.
 */
import { AMENAZA_BICHO, BICHOS, FAMILIA_BICHO, TEXTO_BICHO, type BichoId } from '../data/bichos';
import { FOE_BY_TYPE, FOE_WORDS, type FoeKind } from '../data/journey';
import { PLACE_INFO, placeMsg, type Terrain } from '../data/places';
import type { Mission } from './model';
import { Rng } from './rng';
import { idText, type Msg, type Txt } from '../textos';

/** Lo que dice que hay agua en un encargo (muertos: ahogados; bandidos: contrabandistas). */
const WET =
  /ahogad|r[ií]o\b|lago|laguna|pantano|ci[eé]naga|marism|pozo|puerto|barco|naufrag|muelle|agua/i;

/** Si el encargo tiene agua de por medio: por el sitio o por lo que dice su texto. */
export function wetOf(q: Mission['quest'], terrain: Terrain): boolean {
  if (terrain === 'rio' || terrain === 'costa' || terrain === 'pantano') return true;
  return WET.test(`${idText(q.title)} ${idText(q.text)}`);
}

/** La frase de la plantilla (los rumores y los recados del mensajero la llevan dentro). */
const plantilla = (x: Txt): Msg | undefined => {
  if (typeof x === 'string') return undefined;
  const dentro = x.p?.texto;
  return x.k.startsWith('encargos.plantillas.')
    ? x
    : typeof dentro === 'object'
      ? plantilla(dentro as Msg)
      : undefined;
};

/** El enemigo que nombra el encargo, si lo nombra, y si su texto sale de una plantilla. */
function nombrado(q: Mission['quest']): { bicho?: BichoId; hecho: boolean } {
  const base = `encargos.plantillas.${q.type}.`;
  const de = [plantilla(q.text), plantilla(q.title)].filter((m) => m?.k.startsWith(base));
  if (!de.length) return { hecho: false };
  for (const m of de) {
    const amenaza = m!.p?.amenaza;
    if (typeof amenaza !== 'object') continue;
    // Solo si la frase la dice (todas la llevan de hueco).
    if (
      !idText(m)
        .toLowerCase()
        .includes(idText(amenaza as Msg).toLowerCase())
    )
      continue;
    const i = Number((amenaza as Msg).k.split('.').pop());
    const b = AMENAZA_BICHO[q.type][i];
    if (b) return { bicho: b, hecho: true };
  }
  return { bicho: TEXTO_BICHO[q.type]?.[de[0]!.k.slice(base.length)], hecho: true };
}

/** Contra qué familia se pelea en un encargo: lo que diga su texto o, si no, lo propio del tipo. */
export function foeOf(q: Mission['quest']): FoeKind {
  const { bicho, hecho } = nombrado(q);
  if (bicho) return BICHOS[bicho].kind;
  // Sin plantilla: por las palabras, sin contar el nombre del sitio («la ermita»).
  const text = `${idText(q.title)} ${idText(q.text)}`.replaceAll(idText(placeMsg(q.place)), '');
  return (hecho ? undefined : FOE_WORDS.find(([re]) => re.test(text))?.[1]) ?? FOE_BY_TYPE[q.type];
}

/**
 * El enemigo de un encargo (`data/bichos.ts`): el que nombra o, si solo se sabe la familia, lo suyo
 * en ese sitio. Siempre el mismo para el mismo encargo (la hoja lo puede enseñar antes de salir).
 */
export function bichoOf(q: Mission['quest']): BichoId {
  const { bicho } = nombrado(q);
  // (Los bandidos, con agua de por medio, son contrabandistas.)
  if (bicho && bicho !== 'saqueadores') return bicho;
  const f = FAMILIA_BICHO[foeOf(q)];
  // («Si no se lo han comido las ratas», en una historia.)
  if (f === FAMILIA_BICHO.alimana && /\bratas?\b/i.test(idText(q.text))) return 'ratas';
  const list = (wetOf(q, PLACE_INFO[q.place]?.terrain ?? 'campo') && f.agua) || f.seco;
  return new Rng(`bicho-${q.id}`).pick(list);
}
