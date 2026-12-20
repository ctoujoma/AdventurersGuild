import { canHire } from '../core/game';
import type { GameState, Hero } from '../core/model';
import { CLASS_NAMES } from '../data/labels';
import { apagado, Why } from './Why';
import { Icon } from './icons';
import { Portrait } from './Portrait';
import { heroFrame, lookOf, marksOf } from './view';
import { t } from '../textos';

interface Props {
  game: GameState;
  hero: Hero;
  onAnswer: (op: 'hire' | 'bar' | 'bye') => void;
}

/**
 * Vuelve una expedición con alguien que se les unió por el camino: ¿se queda en el gremio o se
 * va? Si no se le puede contratar ahora (sin cama o sin oro para la prima), puede esperar en la
 * barra como los demás candidatos.
 */
export function JoinerAsk({ game, hero: h, onAnswer }: Props) {
  const why = canHire(game, h.id);
  return (
    <div class="card-backdrop">
      <article
        class="herocard eventcard joinerask"
        role="alertdialog"
        aria-label={t('expediciones.joiner.titulo', { nombre: h.name })}
      >
        <div class="qs-scroll">
          <div class="herocard-top">
            <Portrait
              look={lookOf(h)}
              marks={marksOf(h)}
              frame={heroFrame(h)}
              scale={2}
              alive={false}
            />
            <div class="herocard-id">
              <span class="eyebrow">{t('expediciones.joiner.eyebrow')}</span>
              <h3>{h.name}</h3>
              <span class="row-sub">
                {t('expediciones.joiner.nivel', { clase: CLASS_NAMES[h.cls][h.sex], nivel: h.lvl })}
              </span>
            </div>
          </div>
          <p class="event-text">{t('expediciones.joiner.texto', { nombre: h.name })}</p>
          <p class="row-sub">
            <Icon name="coin" size={12} /> {t('expediciones.joiner.prima', { n: h.fee })}
          </p>
          <div class="herocard-actions joinerask-actions">
            <button class="btn btn-gold" {...apagado(why)} onClick={() => onAnswer('hire')}>
              {t('expediciones.joiner.contratar')}
            </button>
            {why && (
              <button class="btn btn-wood" onClick={() => onAnswer('bar')}>
                {t('expediciones.joiner.barra')}
              </button>
            )}
            <button class="btn btn-wood" onClick={() => onAnswer('bye')}>
              {t('expediciones.joiner.que_se_vaya')}
            </button>
          </div>
          <Why why={why} />
        </div>
      </article>
    </div>
  );
}
