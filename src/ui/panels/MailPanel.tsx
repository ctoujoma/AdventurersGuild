import { gradeOf } from '../../core/assault';
import { esCarta } from '../../core/cartas';
import type { Report } from '../../core/model';
import { OUTCOME_CLASS, outcomeLabel } from '../../data/labels';
import { Icon, type IconName } from '../icons';
import { idText, t, tx } from '../../textos';
import { EmptyNote } from '../EmptyNote';

/** U5: el sello de cada informe dice cómo fue, con su color y su icono. */
function sealOf(r: Report): { k: string; icon: IconName } {
  if (esCarta(r) || idText(r.heading).startsWith('Carta')) return { k: 'carta', icon: 'letter' };
  if (r.raid)
    return {
      repelido: { k: 'win', icon: 'escudo' as const },
      algo: { k: 'mid', icon: 'calavera' as const },
      saqueo: { k: 'lose', icon: 'calavera' as const },
    }[gradeOf(r.raid)];
  if (r.outcome === 'Desastre') return { k: 'baja', icon: 'calavera' };
  const k = OUTCOME_CLASS[r.outcome];
  return { k, icon: k === 'win' ? 'check' : k === 'mid' ? 'avance' : 'close' };
}

/**
 * Correo del amanecer: los informes de los grupos que han vuelto, uno por fila y agrupados por
 * día (U5), con el sello del resultado y «Leído todo» como enlace.
 */
export function MailPanel({
  reports,
  onOpen,
  onReadAll,
  today,
}: {
  reports: Report[];
  onOpen: (id: string) => void;
  /** Marca todo como leído (sale si hay algo sin leer). */
  onReadAll?: () => void;
  /** El día de hoy (para «Hoy» y «Ayer» en los grupos). */
  today?: number;
}) {
  if (!reports.length) return <EmptyNote text={t('paneles.mail.nadie_ha_vuelto_todavia')} />;
  const unread = reports.filter((r) => !r.read).length;
  const days: { day: number; list: Report[] }[] = [];
  for (const r of reports) {
    const last = days[days.length - 1];
    if (last?.day === r.day) last.list.push(r);
    else days.push({ day: r.day, list: [r] });
  }
  return (
    <div class="rows">
      {onReadAll && unread > 1 && (
        <button class="linklike mail-all" onClick={onReadAll}>
          {t('paneles.mail.leido_todo', { unread })}
        </button>
      )}
      {days.map(({ day, list }) => (
        <section key={day} class="mail-day">
          <h4 class="mail-day-head">
            {t('paneles.mail.dia_grupo', {
              cuando:
                today === undefined ? 'otro' : today - day <= 1 ? String(today - day) : 'otro',
              dia: day,
            })}
          </h4>
          {list.map((r) => {
            const seal = sealOf(r);
            return (
              <button
                key={r.id}
                data-tut={r.read ? undefined : 'informe'}
                class={`row mail ${r.read ? 'read' : ''}`}
                onClick={() => onOpen(r.id)}
              >
                <span
                  class={`seal seal-sm seal-${seal.k} ${r.read ? 'seal-read' : ''}`}
                  aria-hidden="true"
                >
                  <Icon name={seal.icon} size={12} />
                </span>
                <span class="mail-info">
                  <b>{tx(r.title)}</b>
                  <span class="row-sub">{tx(r.who)}</span>
                </span>
                <span class="mail-side">
                  <span
                    class={`outcome-pill outcome-${seal.k === 'carta' ? 'mid' : OUTCOME_CLASS[r.outcome]}`}
                  >
                    {seal.k === 'carta'
                      ? t('paneles.mail.carta')
                      : r.raid
                        ? {
                            repelido: t('paneles.mail.repelido'),
                            algo: t('paneles.mail.algo'),
                            saqueo: t('paneles.mail.saqueo'),
                          }[gradeOf(r.raid)]
                        : outcomeLabel(r.outcome)}
                  </span>
                  {!r.read && <small class="row-sub">{t('paneles.mail.nuevo')}</small>}
                </span>
              </button>
            );
          })}
        </section>
      ))}
      <p class="panel-note">{t('paneles.mail.se_guardan_los_ultimos')}</p>
    </div>
  );
}
