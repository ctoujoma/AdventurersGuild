import type { Hero } from '../core/model';
import { Portrait } from './Portrait';
import { lookOf, marksOf } from './view';

interface Props {
  /** Quien va delante. */
  hero: Hero;
  n: number;
  /** Espera respuesta: «!» en vez del número. */
  wait?: boolean;
  /** Lo que llevan de viaje (0 a 1); sin él, no hay rayita. */
  done?: number;
  /** En PC, una etiqueta corta debajo. */
  tag?: string;
}

/**
 * Lo de dentro de la marca de un grupo en los mapas (M8): la cara de quien va delante, cuántos van
 * en la esquina y la rayita de progreso. El botón (y su borde) lo pone cada mapa: `.map-party`
 * con `has-face`.
 */
export function PartyFace({ hero, n, wait, done, tag }: Props) {
  return (
    <>
      <span class="map-party-face" aria-hidden="true">
        <Portrait look={lookOf(hero)} marks={marksOf(hero)} scale={1} alive={false} />
      </span>
      <b class="map-party-n" aria-hidden="true">
        {wait ? '!' : n}
      </b>
      {done !== undefined && (
        <i class="map-party-bar" aria-hidden="true">
          <i style={{ width: `${Math.round(done * 100)}%` }} />
        </i>
      )}
      {tag && (
        <small class="map-party-tag" aria-hidden="true">
          {tag}
        </small>
      )}
    </>
  );
}
