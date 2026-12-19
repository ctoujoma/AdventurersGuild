/**
 * Lo que la interfaz enseña de la intención y de la respuesta (T3.3; maquetas aprobadas en
 * `docs/maquetas/combate-intenciones/`), sacado de la pelea en marcha: la intención de cada enemigo
 * en la barra de arriba (icono en su anillo, segundos, nombre y a por quién va; rota en gris con
 * «¡Parada!» o «¡Cortada!»), las marcas de sus fases, y los dos botones de cada héroe (ataque y
 * respuesta, con el color de la familia que paran). Solo con el motor nuevo (v2, con Beta).
 */
import {
  ATK_FAMILY,
  ATK_ICON,
  FAMILY_HEX,
  RESP_ICON,
  intentIcon,
  type IconId,
} from '../art/intenciones';
import { RESPUESTAS, type AtaqueId, type RespuestaId } from '../core/clases';
import {
  ABILITIES,
  alive,
  type ChoiceWhy,
  type FightEvent,
  type FightUnit,
  type HeroChoices,
} from '../core/fight';
import { MOVES, intentName, type Intent, type MoveFamily } from '../core/movimientos';
import { phaseMarks } from '../data/enemigos';
import { t } from '../textos';

/** Lo que dura en la barra la intención rota («¡Parada!»), en segundos de pelea. */
export const BROKEN_FOR = 1.6;
/** Lo que dura la marca «Auto» en el botón de la respuesta que lanzó la IA (s de pelea). */
export const AUTO_FOR = 2;

/** Cómo se rompió: parada (la carga, el área…), cortada (conjuro, cura, invocar) o rota (barrera). */
export type Broken = 'parada' | 'cortada' | 'rota';

/** La intención de un enemigo, para la barra y la escena. */
export interface IntentView {
  fam: MoveFamily;
  color: string;
  icon: IconId;
  name: string;
  /** Debajo del nombre: a por quién y los segundos («a Quiteria · 3 s»), o cómo se rompió. */
  sub: string;
  /** Segundos que quedan (redondeados hacia arriba) y lo que queda de la cuenta (0–1). */
  secs: number;
  frac: number;
  broken?: Broken;
  /** El golpe de siempre (sin aviso): gris y sin anillo. */
  plain?: boolean;
}

/** Cómo queda rota una intención según con qué se rompió. */
export function brokenOf(e: Extract<FightEvent, { kind: 'answer' }>): Broken {
  const m = MOVES[e.move];
  if (m.corta.includes(e.by)) return 'cortada';
  if (m.rompe.includes(e.by)) return 'rota';
  return 'parada';
}

/** Cuándo pasó un suceso (s de pelea): los de `Combat` llevan su paso; los del asalto, `t`. */
export type When<E> = (e: E) => number;
export const byStep =
  (step: number): When<{ step: number }> =>
  (e) =>
    e.step * step;

/**
 * La última intención rota de cada enemigo que aún se ve (en los últimos `BROKEN_FOR` s), de los
 * sucesos de la pelea (`at`: cuándo pasó cada uno).
 */
export function brokenNow<E extends { kind: string }>(
  events: readonly E[],
  now: number,
  at: When<E>,
): Map<string, { move: Intent['move']; how: Broken; to: string }> {
  const out = new Map<string, { move: Intent['move']; how: Broken; to: string }>();
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i]!;
    if (now - at(e) > BROKEN_FOR) break;
    if (e.kind !== 'answer') continue;
    const a = e as unknown as Extract<FightEvent, { kind: 'answer' }>;
    if (!out.has(a.to)) out.set(a.to, { move: a.move, how: brokenOf(a), to: a.from });
  }
  return out;
}

/** La intención de un enemigo para la barra (o nada: héroes y peleas sin fichas). */
export function intentView(
  u: FightUnit,
  nameOf: (id: string) => string,
  broken?: { move: Intent['move']; how: Broken },
): IntentView | undefined {
  if (u.side !== 'e' || !u.foe || !alive(u)) return undefined;
  const i = u.intent;
  if (!i && broken) {
    const fam = MOVES[broken.move].family;
    return {
      fam,
      color: FAMILY_HEX[fam],
      icon: intentIcon({ move: broken.move }),
      name: t(`peleas.movimientos.${broken.move}.nombre`),
      sub: t(`peleas.respuesta.${broken.how}`),
      secs: 0,
      frac: 0,
      broken: broken.how,
    };
  }
  if (!i) {
    return {
      fam: 'golpe',
      color: FAMILY_HEX.golpe,
      icon: 'golpe',
      name: t('peleas.movimientos.golpe.nombre'),
      sub: u.target ? t('peleas.intencion.va_a', { quien: nameOf(u.target) }) : '',
      secs: 0,
      frac: 0,
      plain: true,
    };
  }
  const m = MOVES[i.move];
  const secs = Math.max(0, Math.ceil(i.left - 1e-6));
  const frac = i.warn > 0 ? Math.max(0, Math.min(1, i.left / i.warn)) : 0;
  const sub =
    m.aim === 'todos'
      ? t('peleas.intencion.a_todos', { s: secs })
      : i.to.length && i.to[0] !== u.id
        ? t('peleas.intencion.a_uno', { quien: nameOf(i.to[0]!), s: secs })
        : t('peleas.intencion.a_si', { s: secs });
  return {
    fam: m.family,
    color: FAMILY_HEX[m.family],
    icon: intentIcon(i),
    name: intentName(i),
    sub,
    secs,
    frac,
  };
}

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

/** Los héroes a por quienes va alguna intención (la chapa de su tarjeta: color y segundos). */
export function targetedBy(
  foes: readonly FightUnit[],
): Map<string, { fam: MoveFamily; color: string; icon: IconId; secs: number }> {
  const out = new Map<string, { fam: MoveFamily; color: string; icon: IconId; secs: number }>();
  const list = foes
    .filter((f) => alive(f) && f.intent && f.intent.to.length)
    .sort((a, b) => a.intent!.left - b.intent!.left);
  for (const f of list) {
    const i = f.intent!;
    const fam = MOVES[i.move].family;
    for (const id of i.to)
      if (id !== f.id && !out.has(id))
        out.set(id, {
          fam,
          color: FAMILY_HEX[fam],
          icon: intentIcon(i),
          secs: Math.max(0, Math.ceil(i.left - 1e-6)),
        });
  }
  return out;
}
