/**
 * Una gesta con cuatro rasgos ya (Beta, `core/gestas.ts`): cuál de los ganados deja por ella, o se
 * queda como está. En su ficha y en el resultado de la pelea; mientras no se conteste, espera.
 */
import { useState } from 'preact/hooks';
import { esGanado } from '../core/gestas';
import type { Hero } from '../core/model';
import type { Trait, TraitId } from '../core/party';
import { rasgoDesc, traitLabel } from '../data/traits';
import { t } from '../textos';

interface Props {
  hero: Hero;
  gesta: Trait;
  onElige: (quita: TraitId | null) => void;
}

export function EligeGesta({ hero: h, gesta, onElige }: Props) {
  const suyos = h.traits.filter((x) => esGanado(x.id));
  const [cual, setCual] = useState<TraitId | null>(suyos[0]?.id ?? null);
  const sale = suyos.find((x) => x.id === cual);
  return (
    <section class="gesta">
      <small>{t('rasgos.gestas.gesta')}</small>
      <b>
        {t('rasgos.gestas.puede', {
          nombre: h.name.split(' ')[0]!,
          rasgo: traitLabel(gesta, h.sex),
        })}
      </b>
      <p>{rasgoDesc(gesta)}</p>
      <p class="gesta-cual">{t('rasgos.gestas.cual')}</p>
      <div role="radiogroup" aria-label={t('rasgos.gestas.cual')}>
        {suyos.map((x) => (
          <button
            key={x.id}
            role="radio"
            aria-checked={cual === x.id}
            class="gesta-op"
            onClick={() => setCual(x.id)}
          >
            <b>{traitLabel(x, h.sex)}</b>
            <span>{rasgoDesc(x)}</span>
          </button>
        ))}
      </div>
      <p class="gesta-fijos">
        {t('rasgos.gestas.fijos', {
          xs: h.traits
            .filter((x) => !esGanado(x.id))
            .map((x) => traitLabel(x, h.sex))
            .join(', '),
        })}
      </p>
      <div class="gesta-acts">
        {sale && (
          <button class="btn btn-gold" onClick={() => onElige(sale.id)}>
            {t('rasgos.gestas.dejar', { rasgo: traitLabel(sale, h.sex) })}
          </button>
        )}
        <button class="btn btn-wood" onClick={() => onElige(null)}>
          {t('rasgos.gestas.quedarse')}
        </button>
      </div>
    </section>
  );
}

/** La marca de quien tiene una gesta por contestar, en la esquina del retrato. */
export const GestaEspera = ({ hero: h }: { hero: Pick<Hero, 'gestas'> }) =>
  h.gestas?.espera?.length ? (
    <span
      class="gesta-marca"
      role="img"
      aria-label={t('rasgos.gestas.marca')}
      title={t('rasgos.gestas.marca')}
    >
      !
    </span>
  ) : null;
