/**
 * Elegir quién va (encargos y expediciones, la misma tarjeta): su cara, el nombre con el ánimo,
 * el nivel en la esquina, la clase, la vida (el texto, solo si le falta), una línea propia de
 * cada hoja (las habilidades que pide el encargo) y, si está de guardia o entrenando, su chapa («De
 * guardia», «Entrenando»): se le puede llevar, y deja su puesto o su sala (los retoma al volver).
 */
import type { ComponentChildren } from 'preact';
import type { GameState, Hero } from '../core/model';
import { moraleMod } from '../core/party';
import { POSTS, guardsAt, postOf } from '../core/guards';
import { trainingOf } from '../core/training';
import { CLASS_NAMES, statusLabel } from '../data/labels';
import { help } from './HoldHelp';
import { Icon } from './icons';
import { LifeBar } from './LifeBar';
import { Portrait } from './Portrait';
import { SinArma } from './armaVista';
import { GestaEspera } from './EligeGesta';
import { sinArma } from '../core/equipar';
import { listNames } from './text';
import { heroFrame, lookOf, marksOf } from './view';
import { t } from '../textos';

/** Primero los libres, luego los de guardia (se les puede llevar) y al final quien no está. */
export const pickRank = (h: Hero) => (h.status !== 'ok' ? 2 : h.guard ? 1 : 0);

export function HeroPick({
  game,
  hero: h,
  on,
  onToggle,
  line,
  said,
  arma,
}: {
  game: GameState;
  hero: Hero;
  on: boolean;
  onToggle: () => void;
  /** La línea de debajo (si está libre; si no, dónde está). */
  line?: ComponentChildren;
  /** Lo mismo, en palabras para el lector de pantalla. */
  said?: string;
  /** Su arma contra el enemigo del encargo: 1 a favor, -1 en contra (0 o nada, sin marca). */
  arma?: number;
}) {
  const busy = h.status !== 'ok';
  const guard = !busy && !!h.guard;
  const train = !busy && !guard && !!trainingOf(game, h);
  const mood = moraleMod(h);
  const state = busy ? statusLabel(h, false, game) : null;
  return (
    <button
      class={`pick ${guard ? 'is-guard' : ''} ${train ? 'is-train' : ''}`}
      aria-pressed={on}
      disabled={busy}
      {...(guard
        ? help(t('paneles.questsheet.de_guardia_tocalo_para'))
        : train
          ? help(t('paneles.questsheet.entrenando_ayuda'))
          : {})}
      aria-label={[
        h.name,
        t('paneles.questsheet.de_nivel', { clase: CLASS_NAMES[h.cls][h.sex], nivel: h.lvl }),
        mood ? t('paneles.questsheet.animo', { animo: mood > 0 ? 'si' : 'no', sexo: h.sex }) : '',
        state ?? said ?? '',
        sinArma(h) ? t('ficha.arma.aviso') : '',
        !busy && arma ? t('paneles.questsheet.arma_va', { va: arma > 0 ? 'si' : 'no' }) : '',
        guard
          ? on
            ? t('paneles.questsheet.deja_la_guardia_para')
            : t('paneles.questsheet.de_guardia_quitar_de')
          : train
            ? t('paneles.questsheet.entrenando_ayuda')
            : '',
      ]
        .filter(Boolean)
        .join('. ')}
      onClick={onToggle}
    >
      <span class="con-marca">
        <Portrait
          look={lookOf(h)}
          marks={marksOf(h)}
          frame={heroFrame(h)}
          scale={1}
          alive={false}
        />
        <SinArma hero={h} />
        {!busy && !!arma && (
          <span class={`arma-va ${arma > 0 ? '' : 'is-no'}`}>{arma > 0 ? '▲' : '▼'}</span>
        )}
        <GestaEspera hero={h} />
      </span>
      <span class="pick-name" aria-hidden="true">
        {h.name.split(' ')[0]}
        {mood > 0 && <span class="mood up"> +</span>}
        {mood < 0 && <span class="mood down"> −</span>}
      </span>
      {/* La clase, siempre (en los encargos no se veía). */}
      <span class="pick-cls" aria-hidden="true">
        {CLASS_NAMES[h.cls][h.sex]}
      </span>
      {/* Su nivel, en la esquina (usuario, 28 de noviembre). */}
      <span class="pick-lvl" aria-hidden="true">
        {t('paneles.questsheet.nv', { nivel: h.lvl })}
      </span>
      {/* La vida que le queda (los heridos leves pueden ir; los de la cama, para ver cuánto les
          falta). */}
      {(!busy || h.status === 'herido') && <LifeBar hero={h} hurtOnly />}
      {(state ?? line) && (
        <span class="pick-skills" aria-hidden="true">
          {state ?? line}
        </span>
      )}
      {guard && (
        <span class="pick-guard" aria-hidden="true">
          <Icon name="escudo" size={10} />
          {t('paneles.questsheet.de_guardia')}
        </span>
      )}
      {train && (
        <span class="pick-guard pick-train" aria-hidden="true">
          <Icon name="diana" size={10} />
          {t('paneles.questsheet.entrenando')}
        </span>
      )}
      {on && (
        <span class="check" aria-hidden="true">
          <Icon name="check" size={12} />
        </span>
      )}
    </button>
  );
}

/** Los de guardia que van dejan su puesto: cuántos se quedan en cada uno. */
export function guardNote(game: GameState, party: readonly Hero[]): string | null {
  const guards = party.filter((h) => h.guard);
  if (!guards.length) return null;
  return POSTS.map((post) => {
    const off = guards.filter((h) => postOf(h) === post);
    if (!off.length) return null;
    const left = guardsAt(game, post).length - off.length;
    return t('paneles.questsheet.la_guardia_se_queda', {
      quienes: listNames(off.map((h) => h.name.split(' ')[0]!)),
      n: off.length,
      puesto: post,
      quedan: left,
    });
  })
    .filter(Boolean)
    .join(' ');
}
