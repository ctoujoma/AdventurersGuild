import { AWAY_MAX_DAYS, DAY_SECONDS, DUSK, NIGHT_RUSH, WORK_END } from '../core/balance';
import { type Pace, paceLabel } from '../platform/settings';
import { help } from './HoldHelp';
import { Icon } from './icons';
import { countdown } from './when';
import { t } from '../textos';

interface Props {
  /** Parte del día que ha pasado (0 por la mañana, 1 de noche). */
  part: number;
  /** Ya es de noche: se puede cerrar la taberna. */
  canClose: boolean;
  /** Pasando la noche (con o sin asalto): el reloj de mañana aún no corre. */
  night?: boolean;
  pace: Pace;
  /** «Pasar la noche» puesto: de noche el reloj corre a `NIGHT_RUSH`. */
  rushing?: boolean;
  onRushNight?: () => void;
  /**
   * Algo espera respuesta (`puerta`, `incidente`, `rumor`, `forastero`, `jefe`) y el reloj va a ×½
   * hasta contestar: el reloj lo dice y tocarlo lleva a ello (`onHeld`).
   */
  held?: string;
  onHeld?: () => void;
  /** Tiempo que corre solo: sin cerrar; la barra dice cuánto falta para la noche. */
  real?: boolean;
  /** Con el tiempo que corre solo, se puede acelerar (mientras dura «La deuda» y en pruebas). */
  rush?: boolean;
  onPace: () => void;
  /** El tutorial tiene el reloj parado: la barra lo dice en vez de la cuenta o la acción. */
  frozen?: boolean;
  onDusk: () => void;
  onEndDay: () => void;
}

/** Nombre de la hora del día, para el reloj de la barra. */
export function partName(part: number, dusk: number): string {
  if (part >= WORK_END) return t('barra.daybar.noche');
  if (part >= dusk) return t('barra.daybar.anochecer');
  return part < dusk / 2 ? t('barra.daybar.manana') : t('barra.daybar.tarde');
}

/**
 * Barra del día sobre la escena (el correo está en la campana de arriba y los grupos fuera, en
 * la pestaña Mapa): el reloj y una acción: de día, saltar al
 * anochecer; al anochecer, cerrar la taberna y pasar la noche. Con el tiempo que corre solo, en
 * vez de la acción, cuánto falta para que anochezca o caiga la noche.
 */
export function DayBar(p: Props) {
  const dusk = DUSK;
  const part = p.night ? 1 : p.part;
  // Con el tiempo que corre solo, cuánto falta para el anochecer o para la noche.
  const night = part >= WORK_END;
  const speed = p.held ? 0.5 : night && p.rushing ? NIGHT_RUSH : p.real && !p.rush ? 1 : p.pace;
  const toDusk = ((dusk - part) * DAY_SECONDS) / speed;
  const toNight = ((WORK_END - part) * DAY_SECONDS) / speed;
  const toDawn = ((1 - part) * DAY_SECONDS) / speed;
  return (
    <div class="daybar">
      {p.held ? (
        <button
          class="clock clock-speed is-held"
          data-help={t('barra.daybar.a_medio_ayuda', { que: p.held })}
          onClick={p.onHeld}
        >
          <Icon name="bell" size={12} />
          <span class="clock-pace">×½</span>
        </button>
      ) : (
        (!p.real || p.rush) && (
          <button
            class="clock clock-speed"
            aria-label={t('barra.daybar.velocidad_toca_para_cambiarla', {
              part_name: partName(part, dusk),
              pace_label: paceLabel(p.pace),
            })}
            data-help={
              p.real ? t('barra.daybar.el_reloj_del_dia_2') : t('barra.daybar.el_reloj_del_dia_3')
            }
            onClick={p.onPace}
          >
            {/* U8: la velocidad como botón de avance (▶ ×1, ▶▶ ×2, ▶▶▶ ×4 o más). */}
            <span class="clock-arrows" aria-hidden="true">
              {Array.from({ length: p.pace >= 4 ? 3 : p.pace >= 2 ? 2 : 1 }, (_, i) => (
                <Icon key={i} name="avance" size={10} />
              ))}
            </span>
            <span class="clock-pace">×{paceLabel(p.pace)}</span>
          </button>
        )
      )}
      <span
        class="clock clock-day"
        aria-label={partName(part, dusk)}
        {...help(t('barra.daybar.el_reloj_del_dia', { dias: AWAY_MAX_DAYS }))}
      >
        {/* El sol hasta el anochecer y la luna después: la hora, no un reloj de arena. */}
        <Icon name={part < dusk ? 'sol' : 'moon'} size={14} />
        <span class="clock-bar" aria-hidden="true">
          <i style={{ width: `${Math.round(part * 100)}%` }} />
          <b style={{ left: `${dusk * 100}%` }} />
        </span>
      </span>
      {p.frozen && !p.night ? (
        <span
          class="daybar-left daybar-frozen"
          role="status"
          {...help(t('barra.daybar.parado_ayuda'))}
        >
          <Icon name="reloj" size={16} />
          <span class="daybar-word">{t('barra.daybar.parado')}</span>
        </span>
      ) : p.night ? null : night && p.onRushNight && (p.real || !p.canClose) ? (
        <button
          class="btn btn-wood endday"
          aria-pressed={!!p.rushing}
          data-help={t('barra.daybar.pasar_la_noche_el', { night_rush: NIGHT_RUSH })}
          onClick={p.onRushNight}
        >
          <Icon name="moon" size={18} />
          {p.rushing ? (
            <>
              ×{p.held ? '½' : NIGHT_RUSH} · {countdown(toDawn)}
            </>
          ) : (
            <>{t('barra.daybar.pasar_la_noche')}</>
          )}
        </button>
      ) : p.real ? (
        <span class="daybar-left" aria-live="off">
          <span class="daybar-word">
            {part < dusk ? t('barra.daybar.anochece_en') : t('barra.daybar.noche_en')}
          </span>
          {countdown(part < dusk ? toDusk : toNight)}
        </span>
      ) : p.canClose ? (
        <button
          class="btn btn-gold endday"
          data-help={t('barra.daybar.cerrar_cierra_la_taberna')}
          onClick={p.onEndDay}
        >
          <Icon name="moon" size={18} /> {t('barra.daybar.cerrar')}
        </button>
      ) : (
        <button
          class="btn btn-wood endday"
          data-help={t('barra.daybar.anochecer_salta_al_final')}
          onClick={p.onDusk}
        >
          <Icon name="reloj" size={18} /> {t('barra.daybar.anochecer')}
        </button>
      )}
    </div>
  );
}
