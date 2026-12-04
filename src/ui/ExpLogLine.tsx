import { EXP_HOURS } from '../core/balance';
import type { BossFight, ExpKind, ExpLine } from '../core/model';
import { t, tx } from '../textos';
import { glowClass } from './glow';
import { Icon, type IconName } from './icons';

const KIND_ICON: Record<ExpKind, IconName> = {
  salida: 'flag',
  camino: 'pasos',
  hallazgo: 'cofre',
  raciones: 'pan',
  pelea: 'espadas',
  herida: 'cruz',
  cura: 'cruz',
  noche: 'fogata',
  aviso: 'banderin',
  vuelta: 'home',
  llegada: 'home',
  suceso: 'star',
  eleccion: 'check',
};

/**
 * Una línea del diario de la expedición, la misma en el visor y en la carta (F1): tres columnas
 * fijas (icono · día y texto · acción). «Ver la pelea» va siempre a la derecha, arriba, igual en
 * todas; la línea de una pelea lleva fondo propio.
 */
export function ExpLogLine({ l, onWatch }: { l: ExpLine; onWatch?: (f: BossFight) => void }) {
  const watch = l.fight && onWatch;
  return (
    <li
      class={`exp-line is-${l.k} ${l.fight ? 'has-fight' : ''} ${l.won === false ? 'is-bad' : ''} ${glowClass(l.g)}`}
    >
      <Icon name={KIND_ICON[l.k]} size={12} />
      <span class="exp-text">
        <span class="exp-when">
          {t('expediciones.expeditionview.cuando', { dia: Math.floor(l.h / EXP_HOURS) + 1 })}
        </span>{' '}
        {tx(l.t)}
      </span>
      {watch ? (
        <button
          class="btn btn-wood exp-watch"
          aria-label={t('expediciones.carta.ver_pelea')}
          onClick={() => onWatch(l.fight!)}
        >
          <Icon name="espadas" size={10} />
          {t('expediciones.carta.ver_pelea')}
        </button>
      ) : (
        <span />
      )}
    </li>
  );
}
