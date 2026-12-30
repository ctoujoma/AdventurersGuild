/**
 * Las tarjetas de los nuestros en cualquier pelea (el jefe, el visor y el asalto; T1.2): cada una
 * con su retrato, su nombre, a por quién va, su vida con la cifra y, debajo, sus dos botones (T3.3,
 * maquetas aprobadas): el ataque (dorado; si también responde, del color de lo que para) y la
 * respuesta (con una franja del color de la familia que para; entera y con «¡ahora!» si hay algo
 * que parar), cada uno con su recarga, y apagado con el motivo si no se puede. La tarjeta del
 * blanco de una intención lleva su color y los segundos; la del que tiene el contraataque, la chapa
 * «crítico»; y la respuesta que lanza la IA, la marca «Auto». Tocar la tarjeta la elige (cámara
 * lenta; lo hace cada pelea, `onPick`). Sin botones del motor nuevo (las peleas de la v1), su
 * habilidad de siempre. En fila (abajo) o en columna (el asalto en escritorio).
 */
import type { TipoArma } from '../core/armas';
import { TipoIcon } from './armaVista';
import type { HeroLook, HeroMarks } from '../art/heroes/look';
import { INK } from '../art/intenciones';
import { ABILITIES, alive, skillCharge, type AbilityId } from '../core/fight';
import type { FightUnit } from '../core/fight';
import { colorEspecial } from './BotonHeroe';
import { Life } from './FightHud';
import { aCola, whyText, type ActView } from './intenciones';
import { PixIcon, QuienIcon } from './PixIcon';
import { Portrait } from './Portrait';
import { t } from '../textos';
import { colorHeroe } from '../world/intenciones';

/** Lo que la barra enseña de cada uno. */
export interface CrewCard {
  id: string;
  name: string;
  /** Vida (0–1), y en cifras (si se saben). */
  hp: number;
  now?: number;
  max?: number;
  down: boolean;
  skill?: AbilityId;
  /** El tipo de su arma (Beta). */
  tipo?: TipoArma | undefined;
  /** Carga de la habilidad (0–1; 1, lista). */
  charge: number;
  /** Con Beta (T3.3): sus dos botones (ataque y respuesta), de lo que dice la pelea. */
  acts?: ActView[];
  look?: HeroLook;
  marks?: HeroMarks;
  frame?: string;
  /** Lo que está haciendo (a por quién va, corriendo…). */
  note?: string;
  /** De camino a otra sala. */
  moving?: boolean;
  /** Al empezar (con Beta, T2.3): su puesto en el primer golpe («1º 0,5 s»). */
  orden?: string;
  /** Su puesto es el primero (la chapa, dorada). */
  primero?: boolean;
  /** En la pausa del principio (T4.4), la chapa dice su fila: la que ha cambiado, en verde. */
  cambia?: boolean;
}

/** La tarjeta de una unidad del motor (lo demás, retrato y nota, lo pone cada pelea). */
export function crewCard(
  u: FightUnit,
  extra: Omit<CrewCard, 'id' | 'hp' | 'down' | 'skill' | 'charge' | 'tipo'>,
): CrewCard {
  return {
    id: u.id,
    hp: u.hp / u.max,
    now: Math.max(0, Math.ceil(u.hp)),
    max: Math.round(u.max),
    down: !alive(u),
    skill: u.ability,
    charge: skillCharge(u),
    tipo: u.tipo,
    ...extra,
  };
}

interface Props {
  crew: CrewCard[];
  label: string;
  /** El jugador da órdenes (si no, solo se mira). */
  playing: boolean;
  /** El elegido (tocado: cámara lenta y sus blancos). */
  chosen?: string | null;
  /** Su habilidad de siempre (las peleas sin los dos botones). */
  onSkill: (id: string) => void;
  /** Uno de los dos botones (T3.3). */
  onAct?: (id: string, act: ActView) => void;
  /** Tocar la tarjeta. */
  onPick?: (id: string) => void;
  /** Empezar a arrastrarla (a un enemigo o a una sala). */
  onPress?: (id: string, e: PointerEvent) => void;
  /** En columna (el asalto en escritorio). */
  column?: boolean;
  /** Una nota encima (la repetición: «las habilidades las lanzó su IA»). */
  tag?: string;
  /**
   * La pausa del principio (T4.4): se eligen blancos. En vez de los botones con su recarga, qué
   * lleva cada uno: icono de su color y nombre (usuario, 28 dic).
   */
  colocando?: boolean;
}

/** Un botón de la tarjeta: ataque o respuesta, con su recarga, su color y su estado. */
function ActButton({
  a,
  who,
  playing,
  onClick,
}: {
  a: ActView;
  who: string;
  playing: boolean;
  onClick: () => void;
}) {
  const resp = a.kind === 'respuesta';
  const off = !a.ready && !!a.why && a.why !== 'recarga';
  const lit = a.now || a.counter;
  const color = a.color ?? 'var(--gold)';
  // Siempre el nombre (para que se aprenda cuál es); el porqué de apagado, en pequeño y en el title.
  const label = a.counter ? t('peleas.respuesta.contraataque') : a.name;
  const why = off ? whyText(a.why!) : undefined;
  const fill = a.ready || lit ? 0 : Math.round(Math.min(1, a.charge) * 100);
  return (
    <button
      class={`tc-act ${resp ? 'is-resp' : ''} ${a.ready ? 'is-ready' : ''} ${a.now ? 'is-now' : ''} ${off ? 'is-off' : ''} ${a.counter ? 'is-counter' : ''}`}
      style={{ '--c': color }}
      data-act={a.id}
      disabled={!playing || !(a.ready || aCola(a))}
      title={why ? `${a.name} (${why}): ${a.text}` : `${a.name}: ${a.text}`}
      aria-label={why ? `${who}: ${a.name} (${why})` : `${who}: ${a.name}`}
      onClick={onClick}
    >
      <i style={{ width: `${fill}%` }} />
      <PixIcon
        id={a.icon}
        color={lit ? INK : a.ready || a.color ? (a.color ?? '#feae34') : '#e9e4f2'}
        size={14}
      />
      <span>{label}</span>
      {why ? (
        <small class="tc-act-why">{why}</small>
      ) : (
        a.secs !== undefined &&
        !a.ready && <small>{t('peleas.intencion.recarga', { s: a.secs })}</small>
      )}
      {a.now &&
        (resp ? (
          <em class="tc-act-para" aria-hidden="true">
            {t('peleas.intencion.para')}
          </em>
        ) : (
          <em class="tc-act-now">{t('peleas.intencion.ahora')}</em>
        ))}
      {a.auto && <em class="tc-act-auto">{t('peleas.auto.marca')}</em>}
      {a.queued && <em class="tc-act-cola">{t('peleas.cola.marca')}</em>}
      {a.quien && <QuienIcon quien={a.quien} color="#e9e4f2" />}
    </button>
  );
}

/** Lo que lleva, sin más: el icono de su color y el nombre (la pausa del principio). */
function Lleva({ acts }: { acts: ActView[] }) {
  return (
    <ul class="tc-lleva">
      {acts.map((a) => (
        <li key={a.kind} title={`${a.name}: ${a.text}`}>
          <PixIcon
            id={a.icon}
            color={a.kind === 'respuesta' ? a.color! : colorEspecial(a.id)}
            size={14}
          />
          <span>{a.name}</span>
        </li>
      ))}
    </ul>
  );
}

export function FightCrew({
  crew,
  label,
  playing,
  chosen,
  onSkill,
  onAct,
  onPick,
  onPress,
  column,
  tag,
  colocando,
}: Props) {
  // En el móvil, la tarjeta elegida se ensancha (maquetas, duda 5).
  const wide = !!chosen && crew.some((h) => h.id === chosen && h.acts);
  return (
    <div class={`tc ${column ? 'is-column' : ''}`}>
      {tag && <p class="tc-tag">{tag}</p>}
      <ul
        class={`tc-list ${wide ? 'is-wide' : ''} ${crew.length > 3 ? 'is-many' : ''}`}
        aria-label={label}
        style={{ '--cols': Math.min(crew.length, 6), '--colsw': Math.min(crew.length, 6) + 1 }}
      >
        {crew.map((h, i) => {
          const ready = h.charge >= 1 && !h.down;
          const skill = h.skill ? ABILITIES[h.skill] : null;
          const state = h.down
            ? t('paneles.fightcrew.en_el_suelo')
            : h.moving
              ? t('paneles.fightcrew.corriendo')
              : (h.note ?? '');
          const label = [h.name, `vida ${Math.round(h.hp * 100)} %`, state]
            .filter(Boolean)
            .join(', ');
          const counter = !h.down && h.acts?.some((a) => a.counter);
          return (
            <li
              key={h.id}
              // Su color (4d, por su puesto en el grupo): el borde de abajo, como su flecha y su aro.
              style={{ '--hc': colorHeroe(i) }}
              class={`tc-card ${h.down ? 'is-down' : ''} ${ready ? 'is-ready' : ''} ${chosen === h.id ? 'is-chosen' : ''} ${h.hp < 0.35 ? 'is-low' : ''}`}
            >
              {h.orden && (
                <span
                  class={`tc-orden ${h.primero ? 'is-first' : ''} ${h.cambia ? 'is-cambia' : ''}`}
                  aria-hidden="true"
                >
                  {h.orden}
                </span>
              )}
              {counter && (
                <span class="tc-crit" aria-hidden="true">
                  {t('peleas.intencion.critico')}
                </span>
              )}
              <button
                class="tc-hit"
                disabled={!playing || h.down}
                aria-label={label}
                title={h.name}
                onPointerDown={(e) => {
                  if (playing && !h.down) onPress?.(h.id, e);
                }}
                onClick={() => onPick?.(h.id)}
              >
                <span class="tc-face">
                  {h.look && (
                    <Portrait
                      look={h.look}
                      marks={h.marks}
                      scale={1}
                      alive={!h.down}
                      frame={h.frame}
                    />
                  )}
                  {h.tipo && !h.down && <TipoIcon tipo={h.tipo} size={10} />}
                  {h.moving && !h.down && (
                    <i class="tc-run" aria-hidden="true">
                      »
                    </i>
                  )}
                </span>
                <span class="tc-info" aria-hidden="true">
                  <span class="tc-top">
                    <span class="tc-name">
                      {h.down ? t('paneles.fightcrew.en_el_suelo') : h.name}
                    </span>
                    {state && !h.down && <small class="tc-note">{state}</small>}
                  </span>
                  <span class="tc-life">
                    <Life hp={h.hp} low={h.hp < 0.35} />
                    {h.now !== undefined && h.max !== undefined && (
                      <span class="tc-num">
                        {t('paneles.pelea.cifra', { n: h.now, max: h.max })}
                      </span>
                    )}
                  </span>
                </span>
              </button>
              {colocando && h.acts ? (
                <Lleva acts={h.acts} />
              ) : (
                <span class={`tc-acts ${h.acts ? 'is-dual' : ''}`}>
                  {h.acts ? (
                    h.acts.map((a) => (
                      <ActButton
                        key={a.kind}
                        a={a}
                        who={h.name}
                        playing={playing && !h.down}
                        onClick={() => onAct?.(h.id, a)}
                      />
                    ))
                  ) : (
                    <>
                      {skill && (
                        <button
                          class="tc-skill"
                          disabled={!playing || !ready}
                          title={`${skill.name}: ${skill.text}`}
                          aria-label={
                            ready
                              ? `${h.name}: ${skill.name}`
                              : t('paneles.fightcrew.cargando', { nombre: skill.name })
                          }
                          onClick={() => onSkill(h.id)}
                        >
                          <i style={{ width: `${Math.round(Math.min(1, h.charge) * 100)}%` }} />
                          <span>{skill.name}</span>
                        </button>
                      )}
                    </>
                  )}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
