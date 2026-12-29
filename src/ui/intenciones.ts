/**
 * Lo que la interfaz enseña de la intención y de la respuesta (T3.3; maquetas aprobadas en
 * `docs/maquetas/combate-intenciones/`), sacado de la pelea en marcha: la intención de cada enemigo
 * en la barra de arriba (icono en su anillo, segundos, nombre y a por quién va; rota en gris con
 * «¡Parada!» o «¡Cortada!»), las marcas de sus fases, y los dos botones de cada héroe (ataque y
 * respuesta, con el color de la familia que paran). Solo con el motor nuevo (v2, con Beta).
 */
import { ATK_FAMILY, ATK_ICON, FAMILY_HEX, RESP_ICON, type IconId } from '../art/intenciones';
import { RESPUESTAS, type AtaqueId, type Quien, type RespuestaId } from '../core/clases';
import {
  abilityOf,
  ABILITIES,
  alive,
  type ChoiceWhy,
  type FightEvent,
  type FightUnit,
  type HeroChoices,
  strikes,
} from '../core/fight';
import type { MoveFamily } from '../core/movimientos';
import { phaseMarks } from '../data/enemigos';
import { t } from '../textos';
import { textoAtaque, textoRespuesta } from './textosHab';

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
  /** `ataque2`: el segundo especial (4d, desde el nivel 15). */
  kind: 'ataque' | 'ataque2' | 'respuesta';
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
  /** La reacción: por quién va (4d: solo por él, por el grupo o contra el que prepara). */
  quien?: Quien;
}

/**
 * Si tocar el botón lo deja en cola (T4.5) en vez de lanzarlo: recarga, ya está en cola o es la
 * pausa del principio.
 */
export const aCola = (a: ActView, pausa = false): boolean =>
  pausa || !!a.queued || (!a.ready && a.why === 'recarga');

/**
 * Si ya está en cola en la pelea de ahora mismo (la vista del botón va con algo de retraso). En
 * plena pelea, tocar otra vez no la quita: quien insiste quiere que salga, y cada toque deshacía el
 * de antes. Solo se quita en la pausa del principio.
 */
export const yaEnCola = (u: FightUnit | undefined, a: Pick<ActView, 'kind'>): boolean =>
  (a.kind === 'ataque' ? u?.qAtaque : a.kind === 'ataque2' ? u?.qAtaque2 : u?.qRespuesta) !==
  undefined;

/** Los dos botones de un héroe, de lo que dice la pelea (`choices`). */
export function actsOf(
  u: FightUnit,
  ch: HeroChoices,
  foes: readonly FightUnit[],
  auto = false,
): ActView[] {
  const out: ActView[] = [];
  for (const r of [1, 2] as const) {
    const a = r === 1 ? ch.ataque : ch.ataque2;
    const ab = abilityOf(u, r);
    if (!a || !ab) continue;
    const id = ab as AtaqueId;
    const fam = u.response ? ATK_FAMILY[id] : undefined;
    // El ataque que también para (4c): la Puñalada, lo amarillo; la Bola, la barrera.
    const by = id === 'punalada' || id === 'bola' ? id : undefined;
    const hits =
      fam && by
        ? foes.filter(
            (f) =>
              alive(f) &&
              a.to.includes(f.id) &&
              ((f.intent && strikes(by, f.intent.move)) || (by === 'bola' && (f.barrier ?? 0) > 0)),
          )
        : [];
    const left = (r === 1 ? u.charge : u.charge2) ?? 0;
    // El contraataque va en el primero.
    const counter = r === 1 && !!u.counter;
    out.push({
      kind: r === 1 ? 'ataque' : 'ataque2',
      id,
      name: ABILITIES[ab].name,
      text: textoAtaque(id),
      icon: counter ? 'golpe' : ATK_ICON[id],
      ...(fam ? { fam, color: FAMILY_HEX[fam] } : {}),
      charge: a.charge,
      ready: a.ready,
      ...(left > 0 ? { secs: Math.ceil(left) } : {}),
      ...(a.why ? { why: a.why } : {}),
      ...(a.ready && hits.length
        ? { now: true, ...(id === 'punalada' ? { to: hits[0]!.id } : {}) }
        : {}),
      ...(counter ? { counter: true } : {}),
      ...((r === 1 ? u.qAtaque : u.qAtaque2) !== undefined ? { queued: true } : {}),
    });
  }
  const rs = ch.respuesta;
  if (rs) {
    const fam = RESPUESTAS[rs.id].color;
    const left = u.rcharge ?? 0;
    out.push({
      kind: 'respuesta',
      id: rs.id,
      name: t(`peleas.respuestas.${rs.id}.nombre`),
      text: textoRespuesta(rs.id),
      icon: RESP_ICON[rs.id],
      quien: RESPUESTAS[rs.id].quien,
      fam,
      color: FAMILY_HEX[fam],
      charge: rs.charge,
      ready: rs.ready,
      ...(left > 0 ? { secs: Math.ceil(left) } : {}),
      ...(rs.why ? { why: rs.why } : {}),
      ...(rs.ready && rs.para.length ? { now: true, to: rs.para[0] } : {}),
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
