/**
 * Elegir quién va (encargos y expediciones, la misma tarjeta): su cara, el nombre con el ánimo,
 * el nivel en la esquina, la clase, la vida (el texto, solo si le falta), una línea propia de
 * cada hoja (las habilidades que pide el encargo) y, si está de guardia, la chapa «De guardia»: se le puede
 * llevar, y deja su puesto (lo retoma al volver).
 */
import type { ComponentChildren } from 'preact';
import type { GameState, Hero } from '../core/model';
import { moraleMod } from '../core/party';
import { guardsAt, postOf } from '../core/guards';
import { CLASS_NAMES, statusLabel } from '../data/labels';
import { help } from './HoldHelp';
import { Icon } from './icons';
import { LifeBar } from './LifeBar';
import { Portrait } from './Portrait';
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
}: {
  game: GameState;
  hero: Hero;
  on: boolean;
  onToggle: () => void;
  /** La línea de debajo (si está libre; si no, dónde está). */
  line?: ComponentChildren;
  /** Lo mismo, en palabras para el lector de pantalla. */
  said?: string;
}) {
  const busy = h.status !== 'ok';
  const guard = !busy && !!h.guard;
  const mood = moraleMod(h);
  const state = busy ? statusLabel(h, false, game) : null;
  return (
    <button
      class={`pick ${guard ? 'is-guard' : ''}`}
      aria-pressed={on}
      disabled={busy}
      {...(guard ? help(t('paneles.questsheet.de_guardia_tocalo_para')) : {})}
      aria-label={[
        h.name,
        t('paneles.questsheet.de_nivel', { clase: CLASS_NAMES[h.cls][h.sex], nivel: h.lvl }),
        mood ? t('paneles.questsheet.animo', { animo: mood > 0 ? 'si' : 'no', sexo: h.sex }) : '',
        state ?? said ?? '',
        guard
          ? on
            ? t('paneles.questsheet.deja_la_guardia_para')
            : t('paneles.questsheet.de_guardia_quitar_de')
          : '',
      ]
        .filter(Boolean)
        .join('. ')}
      onClick={onToggle}
    >
      <Portrait look={lookOf(h)} marks={marksOf(h)} frame={heroFrame(h)} scale={1} alive={false} />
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
      {on && (
        <span class="check" aria-hidden="true">
          <Icon name="check" size={12} />
        </span>
      )}
    </button>
  );
}

/** «Quitar de guardia a X y llevarle»: un botón por cada uno de guardia que aún no va. */
export function Unguard({
  heroes,
  sel,
  onToggle,
}: {
  heroes: readonly Hero[];
  sel: readonly string[];
  onToggle: (id: string) => void;
}) {
  return (
    <>
      {heroes
        .filter((h) => h.status === 'ok' && h.guard && !sel.includes(h.id))
        .map((h) => (
          <button
            key={h.id}
            class="btn btn-wood qs-unguard"
            {...help(t('paneles.questsheet.deja_la_guardia_para_2'))}
            onClick={() => onToggle(h.id)}
          >
            <Icon name="escudo" size={12} />
            <span>
              {t('paneles.questsheet.quitar_de_guardia_y', { nombre: h.name.split(' ')[0] })}
            </span>
          </button>
        ))}
    </>
  );
}

/** Los de guardia que van dejan su puesto: cuántos se quedan en cada uno. */
export function guardNote(game: GameState, party: readonly Hero[]): string | null {
  const guards = party.filter((h) => h.guard);
  if (!guards.length) return null;
  return (['puerta', 'tesoro'] as const)
    .map((post) => {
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
