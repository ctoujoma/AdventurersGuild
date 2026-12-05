import { EXP_HOURS } from '../core/balance';
import type { BossFight, ExpKind, ExpLine } from '../core/model';
import { t, tx } from '../textos';
import { choiceOf } from './expChoice';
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
export function ExpLogLine({
  l,
  onWatch,
  bare,
  fresh,
}: {
  l: ExpLine;
  onWatch?: (f: BossFight) => void;
  /** Sin «Día N» delante (en el diario por días ya lo dice la cabecera). */
  bare?: boolean;
  /** Ha pasado con el visor abierto: lleva la marca de nuevo. */
  fresh?: boolean;
}) {
  const watch = l.fight && onWatch;
  // Lo que salió de una decisión lleva delante la opción elegida (la carta deja su rastro).
  const choice = choiceOf(l);
  return (
    <li
      class={`exp-line is-${l.k} ${l.fight ? 'has-fight' : ''} ${l.won === false ? 'is-bad' : ''} ${fresh ? 'is-new' : ''} ${glowClass(l.g)}`}
    >
      <Icon name={KIND_ICON[l.k]} size={l.fight ? 16 : 12} />
      <span class="exp-text">
        {!bare && (
          <>
            <span class="exp-when">
              {t('expediciones.expeditionview.cuando', { dia: Math.floor(l.h / EXP_HOURS) + 1 })}
            </span>{' '}
          </>
        )}
        {l.fight && l.won !== undefined && (
          <>
            <span class={`exp-outcome ${l.won ? 'is-won' : 'is-lost'}`}>
              {t(`expediciones.diariodias.${l.won ? 'ganan' : 'pierden'}`)}
            </span>{' '}
          </>
        )}
        {choice && (
          <>
            <span class="exp-choice">
              {t(`expediciones.sucesos.${choice.kind}.${choice.option}.nombre`)}
            </span>{' '}
          </>
        )}
        {tx(l.t)}
      </span>
      {watch ? (
        <button
          class="btn btn-wood exp-watch"
          aria-label={t('expediciones.carta.ver_pelea')}
          onClick={() => onWatch(l.fight!)}
        >
          <Icon name="avance" size={8} />
          {t('expediciones.carta.ver_corto')}
        </button>
      ) : (
        <span />
      )}
    </li>
  );
}
