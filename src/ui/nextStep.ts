/**
 * «¿Qué hago ahora?» (I5): lo más útil ahora mismo, por orden de importancia, con su botón. Una
 * lista fija de reglas: cada una mira la partida y, si se cumple, da su frase y adónde lleva. La
 * franja enseña la primera (y deja pasar a las siguientes). Sin tutorial: con él, ya manda la nota.
 */
import { sucesoMsg } from '../core/expedition';
import { nextPayment, salaries } from '../core/game';
import { queueOf, readyIn } from '../core/collect';
import { esDelCronista, faltaCronista } from '../core/cronista';
import type { GameState, Quest } from '../core/model';
import type { Outlook } from '../core/suggest';
import { tutorialOn } from '../core/tutorial';
import { bandParams } from '../data/raids';
import type { Go } from './alerts';
import type { IconName } from './icons';
import { outlookYa } from './outlooks';
import { t, tx } from '../textos';
import { nightIn } from './when';

export interface Step {
  /** Fijo mientras dure lo mismo. */
  id: string;
  icon: IconName;
  /** Lo que no espera (respuestas, asaltos, pagos): se marca en rojo. */
  urgent: boolean;
  title: string;
  sub: string;
  /** El texto del botón. */
  act: string;
  go: Go;
}

/** Cuánto de llena tiene que estar una cola para avisar (antes de que pare). */
const QUEUE_FULL = 0.75;
/** Lo que tiene que salir un encargo con el grupo sugerido para proponerlo. */
const GOOD_ODDS = 0.5;

/** Los libres sin nada que hacer. */
const ociosos = (s: GameState) => s.heroes.filter((h) => h.status === 'ok' && !h.guard && !h.job);

/** Si el consejo de los ociosos necesita saber cómo saldrían los encargos (es caro: `outlooks.ts`). */
export const miraEncargos = (s: GameState) => !s.over && !tutorialOn(s) && ociosos(s).length > 0;

/** El mejor encargo para los que están en casa sin hacer nada, y cuántos les van. */
let ultimo: { seed: string; day: number; best: { id: string; n: number } | null } | null = null;
function bestIdle(s: GameState, sabe: Sabe): { id: string; n: number } | null {
  let best: { id: string; v: number } | null = null;
  let n = 0;
  for (const q of s.quests) {
    const o = sabe(s, q);
    // Aún se está contando: lo último que se dijo, si sigue en pie.
    if (!o)
      return ultimo?.seed === s.seed &&
        ultimo.day === s.day &&
        s.quests.some((x) => x.id === ultimo!.best?.id)
        ? ultimo.best
        : null;
    if ('why' in o || o.est.total < GOOD_ODDS) continue;
    n++;
    if (!best || o.est.total > best.v) best = { id: q.id, v: o.est.total };
  }
  const out = best ? { id: best.id, n } : null;
  ultimo = { seed: s.seed, day: s.day, best: out };
  return out;
}

/** Cómo saldría un encargo, si ya se sabe. */
type Sabe = (s: GameState, q: Quest) => Outlook | undefined;

/** `sabe`: de dónde sale cómo irían los encargos; por defecto, se cuentan al momento. */
export function nextSteps(s: GameState, sabe: Sabe = outlookYa): Step[] {
  if (s.over || tutorialOn(s)) return [];
  const out: Step[] = [];

  // 1. Una expedición espera respuesta.
  for (const e of s.expeditions ?? [])
    if (e.pending)
      out.push({
        id: `exp:${e.id}:${e.pending.h}`,
        icon: 'mapa',
        urgent: true,
        title: t('consejos.expedicion.titulo', { rumbo: e.heading }),
        sub: t('consejos.expedicion.sub', {
          que: sucesoMsg(e.pending),
          horas: Math.max(1, Math.ceil(e.pending.until - e.hours)),
        }),
        act: t('consejos.decidir'),
        go: { exp: e.id },
      });

  // 2. Un grupo, ante su jefe.
  for (const m of s.missions)
    if (m.waiting)
      out.push({
        id: `jefe:${m.id}`,
        icon: 'calavera',
        urgent: true,
        title: t('consejos.jefe.titulo'),
        sub: t('consejos.jefe.sub', { titulo: tx(m.quest.title) }),
        act: t('consejos.decidir'),
        go: { trip: m.id },
      });

  // 3. Un asalto avisado para esta noche o la siguiente, sin nadie de guardia.
  const raid = s.raid;
  if (raid?.warned && raid.day - s.day <= 1 && !s.heroes.some((h) => h.guard))
    out.push({
      id: `asalto:${raid.day}`,
      icon: 'escudo',
      urgent: true,
      title: t('consejos.asalto.titulo', { cuando: nightIn(Math.max(0, raid.day - s.day)) }),
      sub: t('consejos.asalto.sub', bandParams(raid.band, {})),
      act: t('consejos.asalto.boton'),
      go: { panel: 'heroes' },
    });

  // 4. El pago de mañana (o de hoy) no llega.
  const pay = nextPayment(s);
  if (pay) {
    const due = pay.amount + salaries(s);
    const left = pay.day - s.day;
    if (left <= 1 && s.gold < due)
      out.push({
        id: `pago:${pay.day}`,
        icon: 'coin',
        urgent: true,
        title: t('consejos.pago.titulo', { dias: Math.max(0, left), faltan: due - s.gold }),
        sub: t('consejos.pago.sub'),
        act: t('consejos.pago.boton'),
        go: { panel: 'gremio' },
      });
  }

  // 5. El Roble arreglado y parado: el encargo de fray Ovidio, en el tablón (con Beta).
  const fray = faltaCronista(s) ? s.quests.find(esDelCronista) : undefined;
  if (fray && s.heroes.some((h) => h.status === 'ok'))
    out.push({
      id: `cronista:${fray.id}`,
      icon: 'historia',
      urgent: false,
      title: t('consejos.cronista.titulo', { titulo: fray.title }),
      sub: t('consejos.cronista.sub'),
      act: t('consejos.cronista.boton'),
      go: { quest: fray.id },
    });

  // 6. Una cocina o una bodega a punto de llenarse: llena, para.
  for (const r of s.building.rooms) {
    const q = queueOf(s, r);
    const ready = readyIn(s, r);
    if (!q || !ready || q.cap <= 0 || ready.n <= 0 || q.n / q.cap < QUEUE_FULL) continue;
    out.push({
      id: `cola:${r.id}`,
      icon: q.kind === 'food' ? 'pan' : 'jarra',
      urgent: false,
      title: t('consejos.cola.titulo', { que: q.kind }),
      sub: t('consejos.cola.sub', { n: Math.floor(q.n), cap: q.cap }),
      act: t('consejos.cola.boton'),
      go: { room: r.id },
    });
  }

  // 7. Héroes en casa sin hacer nada y encargos que les van.
  const free = ociosos(s);
  if (free.length && s.quests.length) {
    const best = bestIdle(s, sabe);
    if (best)
      out.push({
        id: `ociosos:${s.day}`,
        icon: 'heroes',
        urgent: false,
        title: t('consejos.ociosos.titulo', { n: free.length }),
        sub: t('consejos.ociosos.sub', { n: best.n }),
        act: t('consejos.ociosos.boton'),
        go: { quest: best.id },
      });
  }

  return out;
}
