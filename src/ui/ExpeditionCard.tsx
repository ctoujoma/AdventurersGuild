import type { ComponentChildren } from 'preact';
import { BIG_FIGHTS, EXP_EVENTS, FIGHT_EVENTS } from '../data/expEvents';
import { isBeta } from '../core/motor/beta';
import { EXP_HOURS } from '../core/balance';
import {
  distAt,
  guardName,
  offering,
  optionIssue,
  optionRisk,
  RATION_PRICE,
  enGruta,
  standing,
  sucesoMsg,
} from '../core/expedition';
import type { Expedition, GameState, Hero } from '../core/model';
import { Icon } from './icons';
import { EventScene } from './EventScene';
import { Speaker, Typed, voiceOf } from './Speaker';
import { Portrait } from './Portrait';
import { heroFrame, lookOf, marksOf } from './view';
import { healthOf, hpOf } from '../core/health';
import { msg, t } from '../textos';

interface Props {
  game: GameState;
  exp: Expedition;
  onChoose: (option: string) => void;
  /** Con un amigo, se vota. */
  votos?: Votos | undefined;
}
/** Lo votado: quién ha dicho cada cosa, lo suyo y qué falta. */
export interface Votos {
  de: (option: string) => string[];
  mio: string | undefined;
  nota: string;
}

/** Lo que se le ve fuera: la venda si va tocado (la vida de la expedición, no su estado). */
const marksOut = (h: Hero) => ({ ...marksOf(h), injured: healthOf(h) !== 'sano' });

/**
 * El grupo en el marco de quien habla, todos y volteados para mirar a lo que se encuentran (los
 * heridos con su venda; los caídos, apagados):
 * uno solo, con su retrato entero y su nombre; dos o más, sus caras pequeñas juntas (hasta
 * cuatro) y «El grupo» en la placa.
 */
function PartyFaces({ heroes }: { heroes: Hero[] }) {
  if (heroes.length === 1) {
    const h = heroes[0]!;
    return (
      <Speaker
        look={lookOf(h)}
        marks={marksOut(h)}
        name={h.name.split(' ')[0]!}
        frame={heroFrame(h)}
        scale={2}
        facing
      />
    );
  }
  const names = heroes.map((h) => h.name.split(' ')[0]!).join(', ');
  return (
    <span class="speaker is-party is-facing" role="img" aria-label={names}>
      <span class={`party-faces n-${Math.min(4, heroes.length)}`}>
        {heroes.slice(0, 4).map((h) => (
          <span key={h.id} class={hpOf(h) > 0 ? '' : 'is-down'}>
            <Portrait
              look={lookOf(h)}
              marks={marksOut(h)}
              frame={heroFrame(h)}
              scale={1}
              alive={hpOf(h) > 0}
              label={h.name}
            />
          </span>
        ))}
      </span>
      <b class="speaker-name">{t('expediciones.carta.el_grupo')}</b>
    </span>
  );
}

/**
 * La carta del suceso que espera (EX17): lo que pide la decisión, recortado del visor y con su
 * nombre (el mercader, el santuario, el jefe…), a la derecha, frente al grupo (todos los que
 * siguen en pie, a la izquierda; lo cuenta el primero, con su voz), dónde están y lo que pasa, las opciones (las que se pueden, primero; las que no, apagadas con el candado y el
 * motivo) con su riesgo en palabras y color, y la barra del plazo.
 */
export function ExpeditionCard({ game, exp: e, onChoose, votos }: Props) {
  const p = e.pending;
  if (!p) return null;
  const def = EXP_EVENTS[p.kind];
  const left = Math.max(0, p.until - e.hours);
  const total = Math.max(1, p.until - p.h);
  const boss = p.kind === 'guardian' || p.kind === 'jefe';
  // Con Beta (T4.3), las peleas avisan con las mismas palabras: «Jugar» o «Auto-resolver».
  const fight = isBeta() && FIGHT_EVENTS.includes(p.kind);
  const word = (id: string) =>
    votos ? null : fight && id === 'pelear' ? 'jugar' : fight && id === 'solos' ? 'auto' : null;
  // El grupo que decide (los que siguen en pie); lo cuenta el primero: su voz al escribirse.
  const up = standing(e, game);
  const who = up[0];
  // En el marco, todo el grupo: también los heridos y los caídos.
  const party = e.heroIds
    .map((id) => game.heroes.find((h) => h.id === id))
    .filter((h): h is Hero => !!h && h.status !== 'muerto');
  const subject = t(`expediciones.carta.quien.${p.kind}`, {
    que:
      p.kind === 'guardian'
        ? guardName(e, p.foe)
        : p.foe === undefined
          ? ''
          : msg(`expediciones.enemigos.${e.heading}.${p.foe}`),
  });
  const options = def.options
    // (Con un amigo, las peleas van solas.)
    .filter((o) => !votos || o.id !== 'pelear')
    .map((o) => ({ o, issue: optionIssue(game, e, o.id) }))
    .sort((a, b) => Number(!!a.issue) - Number(!!b.issue));
  return (
    <section class={`exp-card is-${p.kind}`} aria-live="polite">
      <span class="eyebrow exp-card-ask">{t('expediciones.carta.pregunta')}</span>
      <h4 class="exp-card-title">
        {t('expediciones.carta.titulo', { que: sucesoMsg(p) })}
        {fight && BIG_FIGHTS.includes(p.kind) && (
          <span class="exp-card-chip">{t('expediciones.carta.importante')}</span>
        )}
      </h4>
      <div class="says-box">
        {/* El grupo a la izquierda (todos: deciden juntos) y, enfrente, lo que se encuentran. */}
        <div class={`says ${party.length ? 'is-duo' : ''}`}>
          {party.length > 0 && <PartyFaces heroes={party} />}
          <div class="says-body">
            <span class="says-where">
              {t('expediciones.carta.donde', {
                rumbo: e.heading,
                dia: Math.floor(e.hours / EXP_HOURS) + 1,
              })}
            </span>
            <Typed
              key={`${e.id}-${p.h}`}
              class="exp-card-text"
              voice={who ? voiceOf(who.seed, who.sex) : undefined}
              text={t(`expediciones.sucesos.${p.kind}.texto${enGruta(p.tras) ? '_cueva' : ''}`, {
                uno: !p.foe,
                rumbo: e.heading,
                n: e.heroIds.length,
                muchos: p.n ?? 0,
                enemigos:
                  p.foe === undefined ? '' : msg(`expediciones.enemigos.${e.heading}.${p.foe}`),
              })}
            />
          </div>
          <span class="speaker is-scene">
            <EventScene game={game} exp={e} label={subject} />
            <b class="speaker-name">{subject}</b>
          </span>
        </div>
      </div>
      <div class="exp-card-options">
        {options.map(({ o, issue }) => {
          const risk = issue ? null : optionRisk(game, e, o.id);
          const cost =
            p.kind === 'santuario' && o.id === 'ofrenda'
              ? offering(distAt(e))
              : p.kind === 'mercader' && o.id === 'comprar'
                ? RATION_PRICE
                : 0;
          return (
            <button
              key={o.id}
              class={`btn btn-wood exp-option ${issue ? 'is-off' : ''} ${votos?.mio === o.id ? 'is-mio' : ''}`}
              disabled={!!issue}
              {...(votos ? { 'aria-pressed': votos.mio === o.id } : {})}
              onClick={() => onChoose(o.id)}
            >
              <b>
                {issue && <Icon name="candado" size={10} />}
                {word(o.id)
                  ? t(`expediciones.carta.${word(o.id)}`)
                  : votos && o.id === 'solos'
                    ? t('compartida.visor.pelea')
                    : t(`expediciones.sucesos.${p.kind}.${o.id}.nombre`)}
                {votos?.de(o.id).map((x) => (
                  <span key={x} class="exp-guest-tag">
                    {x}
                  </span>
                ))}
              </b>
              <span class="exp-option-hint">
                {issue ?? (
                  <>
                    {votos && o.id === 'solos' && <span>{t('compartida.visor.pelea_que')} · </span>}
                    {word(o.id) && <span>{t(`expediciones.carta.${word(o.id)}_ayuda`)} · </span>}
                    <span class={`exp-risk risk-${risk!.level}`}>
                      {t(`expediciones.carta.riesgo.${risk!.level}`)}
                    </span>
                    {o.attr && (
                      <span> · {t('expediciones.carta.depende', { atributo: o.attr })}</span>
                    )}
                    {cost > 0 && <span> · {t('expediciones.carta.cuesta', { n: cost })}</span>}
                  </>
                )}
              </span>
            </button>
          );
        })}
      </div>
      {votos && <p class="tiny">{votos.nota}</p>}
      <div class={`exp-card-time ${left / total < 0.3 ? 'is-late' : ''}`}>
        <span class="train-bar" aria-hidden="true">
          <i style={{ width: `${Math.round((left / total) * 100)}%` }} />
        </span>
        <span class="tiny">
          {p.kind === 'emboscada' || p.kind === 'pelea'
            ? t('expediciones.carta.espera_pelea', { horas: left })
            : boss
              ? t('expediciones.carta.espera_guardian', { horas: left })
              : t('expediciones.carta.espera', { sitio: !!def.site, horas: left })}
        </span>
      </div>
    </section>
  );
}

/**
 * Lo que ha pasado al contestar: la carta deja en su sitio las líneas nuevas del diario, con un
 * enlace al diario, hasta el próximo suceso.
 */
export function ExpeditionAnswer({
  lines,
  onDiary,
}: {
  lines: ComponentChildren;
  onDiary: () => void;
}) {
  return (
    <section class="exp-card is-answer" aria-live="polite">
      <span class="eyebrow exp-card-ask">{t('expediciones.carta.respuesta')}</span>
      <ol class="trip-log exp-log">{lines}</ol>
      <button class="linklike exp-to-diary" onClick={onDiary}>
        {t('expediciones.carta.ver_diario')}
      </button>
    </section>
  );
}
