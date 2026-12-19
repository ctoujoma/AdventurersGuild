/**
 * Las diapositivas de cada aviso de novedades (`core/novedades.ts`): una imagen (con su marco,
 * si señala algo) y la clave de su texto en `novedades.<aviso>.<clave>` (`titulo` y `texto`).
 * Las imágenes pueden ser las de una guía (como aquí) o propias, en `src/assets/novedades/`.
 */
import { GUIDES, type GuideCard, type GuideId } from './guides';

export interface NewsSlide {
  card: GuideCard;
  key: string;
}

export interface NewsDeck {
  slides: readonly NewsSlide[];
  /** La guía que se ofrece al final («Ver la guía»), si la hay. */
  guide?: GuideId;
}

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
};
