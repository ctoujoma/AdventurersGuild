/**
 * Lo que la interfaz enseña de la intención y de la respuesta (T3.3; maquetas aprobadas en
 * `docs/maquetas/combate-intenciones/`), sacado de la pelea en marcha: la intención de cada enemigo
 * en la barra de arriba (icono en su anillo, segundos, nombre y a por quién va; rota en gris con
 * «¡Parada!» o «¡Cortada!»), las marcas de sus fases, y los dos botones de cada héroe (ataque y
 * respuesta, con el color de la familia que paran). Solo con el motor nuevo (v2, con Beta).
 */
import { ATK_FAMILY, ATK_ICON, FAMILY_HEX, RESP_ICON, type IconId } from '../art/intenciones';
import { RESPUESTAS, type AtaqueId, type RespuestaId } from '../core/clases';
import {
  ABILITIES,
  alive,
  type ChoiceWhy,
  type FightEvent,
  type FightUnit,
  type HeroChoices,
} from '../core/fight';
import { MOVES, type MoveFamily } from '../core/movimientos';
import { phaseMarks } from '../data/enemigos';
import { t } from '../textos';

/** Lo que dura la marca «Auto» en el botón de la respuesta que lanzó la IA (s de pelea). */
export const AUTO_FOR = 2;

/** Cuándo pasó un suceso (s de pelea): los de `Combat` llevan su paso; los del asalto, `t`. */
export type When<E> = (e: E) => number;
export const byStep =
  (step: number): When<{ step: number }> =>
  (e) =>
    e.step * step;

/** Las marcas de fase en la vida de un enemigo y la chapa de la que va (si ha pasado alguna). */
export function phaseView(u: FightUnit): { marks: number[]; badge?: string } | undefined {
  const marks = phaseMarks(u.foe).map((m) => m.at);
  if (!marks.length) return undefined;
  const k = u.phase ?? 0;
  return { marks, ...(k > 0 ? { badge: t('peleas.intencion.fase', { n: k + 1 }) } : {}) };
}

/** Un botón de la tarjeta de un héroe (ataque o respuesta). */
export interface ActView {
  kind: 'ataque' | 'respuesta';
  id: AtaqueId | RespuestaId;
  name: string;
  /** El texto de ayuda (qué hace). */
  text: string;
  icon: IconId;
  /** El color de su familia (la respuesta; o el ataque que también responde). */
  fam?: MoveFamily;
  color?: string;
  /** Lleva cargado (0–1) y si se puede usar ya. */
  charge: number;
  ready: boolean;
  /** Segundos de recarga que quedan (si recarga). */
  secs?: number;
  /** Por qué no se puede (apagado y con el motivo). */
  why?: ChoiceWhy;
  /** Lista y hay algo que para: «¡ahora!». */
  now?: boolean;
  /** A por quién iría ahora (el enemigo cuya intención para, o su blanco sugerido). */
  to?: string;
  /** El ataque, como contraataque (su próximo golpe entra crítico). */
  counter?: boolean;
  /** La respuesta la acaba de lanzar la IA («Auto»). */
  auto?: boolean;
  /** En cola (T4.5): sale sola en cuanto se pueda; tocarlo otra vez la quita. */
  queued?: boolean;
}

/**
 * Si tocar el botón lo deja en cola (T4.5) en vez de lanzarlo: recarga, ya está en cola o es la
 * pausa del principio.
 */
export const aCola = (a: ActView, pausa = false): boolean =>
  pausa || !!a.queued || (!a.ready && a.why === 'recarga');

/** Los dos botones de un héroe, de lo que dice la pelea (`choices`). */
export function actsOf(
  u: FightUnit,
  ch: HeroChoices,
  foes: readonly FightUnit[],
  auto = false,
): ActView[] {
  const out: ActView[] = [];
  const a = ch.ataque;
  if (a && u.ability) {
    const id = u.ability as AtaqueId;
    const fam = u.response ? ATK_FAMILY[id] : undefined;
    // El ataque que también responde: la Puñalada contra lo que se corta; la Bola, la barrera.
    const hits = fam
      ? foes.filter(
          (f) =>
            alive(f) &&
            a.to.includes(f.id) &&
            ((f.intent &&
              (MOVES[f.intent.move].corta.includes(id as 'punalada') ||
                MOVES[f.intent.move].rompe.includes(id as 'bola'))) ||
              (id === 'bola' && (f.barrier ?? 0) > 0)),
        )
      : [];
    const left = u.charge ?? 0;
    out.push({
      kind: 'ataque',
      id,
      name: ABILITIES[u.ability].name,
      text: t(`peleas.ataques.${id}`),
      icon: u.counter ? 'golpe' : ATK_ICON[id],
      ...(fam ? { fam, color: FAMILY_HEX[fam] } : {}),
      charge: a.charge,
      ready: a.ready,
      ...(left > 0 ? { secs: Math.ceil(left) } : {}),
      ...(a.why ? { why: a.why } : {}),
      ...(a.ready && hits.length
        ? { now: true, ...(id === 'punalada' ? { to: hits[0]!.id } : {}) }
        : {}),
      ...(u.counter ? { counter: true } : {}),
      ...(u.qAtaque !== undefined ? { queued: true } : {}),
    });
  }
  const r = ch.respuesta;
  if (r) {
    const fam = RESPUESTAS[r.id].paran[0]!;
    const left = u.rcharge ?? 0;
    out.push({
      kind: 'respuesta',
      id: r.id,
      name: t(`peleas.respuestas.${r.id}.nombre`),
      text: t(`peleas.respuestas.${r.id}.texto`),
      icon: RESP_ICON[r.id],
      fam,
      color: FAMILY_HEX[fam],
      charge: r.charge,
      ready: r.ready,
      ...(left > 0 ? { secs: Math.ceil(left) } : {}),
      ...(r.why ? { why: r.why } : {}),
      ...(r.ready && r.para.length ? { now: true, to: r.para[0] } : {}),
      ...(auto ? { auto: true } : {}),
      ...(u.qRespuesta !== undefined ? { queued: true } : {}),
    });
  }
  return out;
}

/**
 * Los héroes cuya respuesta acaba de lanzar la IA (en los últimos `AUTO_FOR` s): la marca «Auto».
 * `touched`: los que ha tocado el jugador (esos no son de la IA).
 */
export function autoNow<E extends { kind: string }>(
  events: readonly E[],
  now: number,
  at: When<E>,
  touched: (id: string) => boolean,
): Set<string> {
  const out = new Set<string>();
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i]!;
    if (now - at(e) > AUTO_FOR) break;
    if (e.kind !== 'respond') continue;
    const from = (e as unknown as Extract<FightEvent, { kind: 'respond' }>).from;
    if (!touched(from)) out.add(from);
  }
  return out;
}

/** El motivo de un botón apagado. */
export const whyText = (w: ChoiceWhy) =>
  w === 'nadie' ? t('peleas.intencion.no_llega') : t(`peleas.respuesta.no_puede.${w}`);
