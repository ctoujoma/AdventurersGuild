/**
 * El calendario de la barra (I4): lo que va a pasar los próximos siete días, cada cosa en su día
 * y con adónde lleva. Salarios y deuda, el asalto avisado, quién vuelve y qué encargo se va.
 */
import { nextPayment, salaries } from '../core/game';
import type { GameState } from '../core/model';
import { bandParams } from '../data/raids';
import type { Go } from './alerts';
import type { IconName } from './icons';
import { t, tx } from '../textos';

export interface CalItem {
  icon: IconName;
  text: string;
  /** El encargo o la banda, aparte y en pequeño (en el móvil se corta). */
  detail?: string;
  /** Malo (asalto, pago que no llega), bueno (quien vuelve) o neutro. */
  k: 'bad' | 'good' | 'info';
  go: Go;
}

export interface CalDay {
  day: number;
  items: CalItem[];
}

export const CAL_DAYS = 7;

export function weekOf(s: GameState): CalDay[] {
  const days: CalDay[] = Array.from({ length: CAL_DAYS }, (_, i) => ({
    day: s.day + i,
    items: [],
  }));
  const at = (day: number) => days.find((d) => d.day === Math.max(s.day, day));

  const pay = nextPayment(s);
  if (pay) {
    const due = pay.amount + salaries(s);
    at(pay.day)?.items.push({
      icon: 'coin',
      text: t('barra.calendario.pago', { total: due, deuda: pay.amount > 0 }),
      k: s.gold < due ? 'bad' : 'info',
      go: { panel: 'gremio' },
    });
  }
  // El asalto llega la noche de antes de su día.
  if (s.raid?.warned)
    at(s.raid.day - 1)?.items.push({
      icon: 'flag',
      text: t('barra.calendario.asalto'),
      detail: t('barra.calendario.banda', bandParams(s.raid.band)),
      k: 'bad',
      go: { panel: 'heroes' },
    });
  for (const m of s.missions)
    at(s.day + m.daysLeft)?.items.push({
      icon: 'heroes',
      text: t('barra.calendario.vuelven'),
      detail: tx(m.quest.title),
      k: 'good',
      go: { trip: m.id },
    });
  for (const q of s.quests)
    if (!q.chain && !q.guarida)
      at(s.day + q.expires - 1)?.items.push({
        icon: 'tablon',
        text: t('barra.calendario.caduca'),
        detail: tx(q.title),
        k: 'info',
        go: { quest: q.id },
      });
  return days;
}

/** Lo próximo que pasa (para el botón): en cuántos días, y si es malo. */
export function nextEvent(week: CalDay[], today: number): { in: number; bad: boolean } | null {
  const d = week.find((x) => x.items.length);
  if (!d) return null;
  return { in: d.day - today, bad: week.some((x) => x.items.some((i) => i.k === 'bad')) };
}
