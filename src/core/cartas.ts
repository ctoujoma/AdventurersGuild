/**
 * Las cartas que llegan a la campanita (las de las historias, la de fray Ovidio y la del veterano
 * que abre las expediciones), aparte de los informes de los grupos: se abren solas en pantalla en
 * cuanto la taberna está tranquila (`ui/App.tsx`) y luego se releen en «Informes».
 */
import { HISTORIAS } from '../data/chains';
import { visitable } from './guaridas';
import type { GameState, Quest, Report } from './model';

/** La clave de un texto guardado (las frases de partidas viejas no la tienen). */
const clave = (x: Report['heading']) => (x && typeof x === 'object' ? x.k : undefined);

/** Un cliente que vuelve a escribir porque su historia sigue a medias (`core/recordatorio.ts`). */
export const esRecordatorio = (r: Report): boolean =>
  clave(r.heading) === 'historias.recordatorio.titulo';

/** Es una carta de alguien, no el informe de un grupo. */
export const esCarta = (r: Report): boolean =>
  !!r.vet || !!r.guarida || esRecordatorio(r) || clave(r.heading) === 'historias.carta.titulo';

/** La historia de la que habla una carta. */
export const historiaDe = (r: Report) =>
  esCarta(r) && !r.vet && !r.guarida
    ? HISTORIAS.find((x) => clave(x.name) === clave(r.title))
    : undefined;

/**
 * El encargo del que habla la carta, si sigue en el tablón: la primera carta, del primer paso; un
 * recordatorio, del que esté puesto.
 */
export function encargoDeCarta(s: GameState, r: Report): Quest | undefined {
  const h = historiaDe(r);
  return (
    h && s.quests.find((q) => q.chain?.id === h.id && (esRecordatorio(r) || q.chain.step === 0))
  );
}

/**
 * La carta que toca abrir: la más vieja sin leer. Las que ya no dicen nada nuevo (el encargo ya se
 * mandó, o ya se han visto las expediciones) no saltan: se quedan en la campanita.
 */
export function cartaPorAbrir(s: GameState): Report | undefined {
  return s.reports
    .filter(
      (r) =>
        !r.read &&
        esCarta(r) &&
        (r.vet
          ? !s.tips?.includes('expediciones')
          : r.guarida
            ? visitable(s, r.guarida)
            : !!encargoDeCarta(s, r)),
    )
    .at(-1);
}
