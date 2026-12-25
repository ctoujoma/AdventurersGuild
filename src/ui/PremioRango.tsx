import { useState } from 'preact/hooks';
import { RANKS, gradoDe } from '../core/balance';
import type { GameState, PremioRango as Premio } from '../core/model';
import { jefeMsg } from '../core/guaridas';
import { rankUnlocks } from '../core/ranks';
import { RARITY_NAMES } from '../data/items';
import { t, tx } from '../textos';
import { BufferImage } from './BufferImage';
import { ItemFacts, ItemGrid } from './ItemGrid';
import { trofeoJefe } from './trofeoJefe';
import { escudoDe, gradoNombre, rangoEscudo } from './rango';

/**
 * El premio de un rango nuevo: el escudo con su marco, lo que se abre y tres piezas para quedarse
 * una. A las partidas de antes de los escalones se los cuenta (la carta del estreno).
 */
export function PremioRango({
  game,
  premio,
  onElige,
}: {
  game: GameState;
  premio: Premio;
  onElige: (index: number) => void;
}) {
  const [sel, setSel] = useState<string | null>(null);
  const { estreno, jefe, rango } = premio;
  const abre = jefe ? [] : rankUnlocks(rango);
  const pieza = premio.piezas.find((it) => it.id === sel);
  const titulo = jefe
    ? t('historias.revancha.premio_titulo', { jefe: tx(jefeMsg(jefe, 'corto')) })
    : estreno
      ? t('rangos.premio.titulo_estreno', { grado: gradoNombre(gradoDe(game.rep)) })
      : t('rangos.premio.titulo', { rango: RANKS[rango]!.name });
  return (
    <div class="card-backdrop">
      <article class="herocard eventcard premio-rango" role="dialog" aria-label={titulo}>
        <div class="qs-scroll">
          <div class="premio-top">
            <BufferImage
              buf={
                jefe
                  ? trofeoJefe(jefe.boss, jefe.vez)
                  : escudoDe(game, estreno ? rangoEscudo(game) : { rango, paso: 1 })
              }
              scale={jefe ? 2 : 4}
            />
            <div>
              <span class="eyebrow">
                {t(
                  jefe
                    ? 'historias.revancha.premio_eyebrow'
                    : estreno
                      ? 'rangos.premio.eyebrow_estreno'
                      : 'rangos.premio.eyebrow',
                )}
              </span>
              <h3>{titulo}</h3>
            </div>
          </div>
          {estreno && <p class="event-text">{t('rangos.premio.estreno')}</p>}
          {estreno?.antes !== undefined && (
            <p class="event-text">
              {t('rangos.premio.bajada', { antes: estreno.antes, fama: game.rep })}
            </p>
          )}
          {abre.length > 0 && (
            <>
              <p class="hud-pop-line">
                {t(estreno ? 'rangos.premio.abierto' : 'rangos.premio.abre', {
                  rango: RANKS[rango]!.name,
                })}
              </p>
              <ul class="hud-opens">
                {abre.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
            </>
          )}
          <p class="event-text">
            {t(jefe ? 'historias.revancha.premio_elige' : 'rangos.premio.elige')}
          </p>
          <ItemGrid
            label={t('rangos.premio.piezas')}
            entries={premio.piezas.map((it) => ({ key: it.id, it }))}
            selected={sel}
            onPick={setSel}
          />
          <div class="premio-pieza">
            {pieza ? (
              <>
                <b>{tx(pieza.name)}</b> <small>{RARITY_NAMES[pieza.rarity ?? 0]}</small>
                <ItemFacts it={pieza} />
              </>
            ) : (
              <p class="row-sub">{t('rangos.premio.toca')}</p>
            )}
          </div>
          <button
            class="btn btn-gold"
            disabled={!pieza}
            onClick={() => pieza && onElige(premio.piezas.indexOf(pieza))}
          >
            {t('rangos.premio.quedar')}
          </button>
        </div>
      </article>
    </div>
  );
}
