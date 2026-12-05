import type { ComponentChildren } from 'preact';
import { EXP_EVENTS } from '../data/expEvents';
import { EXP_HOURS } from '../core/balance';
import {
  distAt,
  offering,
  optionIssue,
  optionRisk,
  RATION_PRICE,
  standing,
} from '../core/expedition';
import type { Expedition, GameState } from '../core/model';
import { Icon } from './icons';
import { Speaker, Typed, voiceOf } from './Speaker';
import { heroFrame, lookOf } from './view';
import { msg, t } from '../textos';

interface Props {
  game: GameState;
  exp: Expedition;
  onChoose: (option: string) => void;
}

/**
 * La carta del suceso que espera (EX17): quién lo cuenta y dónde, lo que pasa, las opciones (las
 * que se pueden, primero; las que no, apagadas con el candado y el motivo) con su riesgo en
 * palabras y color, y la barra del plazo. El dibujo del sitio ya está en el visor, encima.
 */
export function ExpeditionCard({ game, exp: e, onChoose }: Props) {
  const p = e.pending;
  if (!p) return null;
  const def = EXP_EVENTS[p.kind];
  const left = Math.max(0, p.until - e.hours);
  const total = Math.max(1, p.until - p.h);
  const boss = p.kind === 'guardian' || p.kind === 'jefe';
  // I1: lo cuenta uno del grupo (el primero en pie), con su cara y dónde están.
  const who = standing(e, game)[0];
  const options = def.options
    .map((o) => ({ o, issue: optionIssue(game, e, o.id) }))
    .sort((a, b) => Number(!!a.issue) - Number(!!b.issue));
  return (
    <section class={`exp-card is-${p.kind}`} aria-live="polite">
      <span class="eyebrow exp-card-ask">{t('expediciones.carta.pregunta')}</span>
      <h4 class="exp-card-title">
        {t('expediciones.carta.titulo', { que: msg(`expediciones.sucesos.${p.kind}.titulo`) })}
      </h4>
      <div class={who ? 'says' : ''}>
        {who && (
          <Speaker
            look={lookOf(who)}
            name={who.name.split(' ')[0]!}
            frame={heroFrame(who)}
            scale={2}
          />
        )}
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
            text={t(`expediciones.sucesos.${p.kind}.texto`, {
              rumbo: e.heading,
              n: e.heroIds.length,
              enemigos:
                p.foe === undefined ? '' : msg(`expediciones.enemigos.${e.heading}.${p.foe}`),
            })}
          />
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
              class={`btn btn-wood exp-option ${issue ? 'is-off' : ''}`}
              disabled={!!issue}
              onClick={() => onChoose(o.id)}
            >
              <b>
                {issue && <Icon name="candado" size={10} />}
                {t(`expediciones.sucesos.${p.kind}.${o.id}.nombre`)}
              </b>
              <span class="exp-option-hint">
                {issue ?? (
                  <>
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
      <div class={`exp-card-time ${left / total < 0.3 ? 'is-late' : ''}`}>
        <span class="train-bar" aria-hidden="true">
          <i style={{ width: `${Math.round((left / total) * 100)}%` }} />
        </span>
        <span class="tiny">
          {boss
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
