import { chainDef } from '../../core/chains';
import { rewardText, statValue } from '../../core/feats';
import { goalProgress } from '../../core/goals';
import type { ActiveGoal, GameState } from '../../core/model';
import { isBeta } from '../../core/motor/beta';
import { FEATS } from '../../data/feats';
import type { Records } from '../../platform/records';
import { Icon } from '../icons';
import { t, tx } from '../../textos';
import { clientLabel } from '../../data/quests';

interface Props {
  game: GameState;
  records: Records;
  /** Abre el historial de encargos (el mismo panel que desde el tablón). */
  onHistory: () => void;
}

/** El botón al historial de encargos (en el Libro y en el Tablón). */
export function HistoryButton({ game, onClick }: { game: GameState; onClick: () => void }) {
  const n = (game.questLog?.length ?? 0) + game.missions.length;
  return (
    <button class="btn btn-wood history-btn" onClick={onClick}>
      <Icon name="lista" size={14} /> {t('paneles.libro.historial_de_encargos', { n })}
    </button>
  );
}

/** Un objetivo en curso: qué pide, cuánto lleva y qué da. */
export function GoalRow({ game, goal }: { game: GameState; goal: ActiveGoal }) {
  const n = goalProgress(game, goal);
  return (
    <article class="feat">
      <b>{tx(goal.text)}</b>
      <span class="track">
        <i style={{ width: `${(n / goal.target) * 100}%` }} />
      </span>
      <small>
        {n}/{goal.target} · {rewardText(goal.reward)}
      </small>
    </article>
  );
}

/**
 * Libro de hazañas: el historial de encargos (botón), objetivos (y lo cumplido), historias,
 * hazañas por niveles, récords y los caídos.
 */
export function LibroPanel({ game, records, onHistory }: Props) {
  const goals = game.goals;
  return (
    <>
      <HistoryButton game={game} onClick={onHistory} />
      {goals && (
        <section>
          <h3 class="sec-title">{t('paneles.libro.objetivos')}</h3>
          <div class="rows">
            {goals.active.map((g) => (
              <GoalRow key={g.id} game={game} goal={g} />
            ))}
          </div>
          {goals.log.length > 0 && (
            <details class="set-fold goal-log">
              <summary>{t('paneles.libro.cumplidos', { length: goals.log.length })}</summary>
              <ul>
                {goals.log.map((l, i) => (
                  <li key={i}>
                    <b>{t('paneles.libro.dia', { dia: l.day })}</b> · {tx(l.text)}{' '}
                    <small>({tx(l.reward)})</small>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>
      )}

      {(game.chains ?? []).length > 0 && (
        <section>
          <h3 class="sec-title">{t('paneles.libro.historias')}</h3>
          <div class="rows">
            {(game.chains ?? []).map((cs) => {
              const def = chainDef(cs.id);
              const n = cs.status === 'hecha' ? def.steps.length : cs.step;
              return (
                <article key={cs.id} class={`feat ${cs.status === 'hecha' ? 'done' : ''}`}>
                  <div class="feat-head">
                    <b>{tx(def.name)}</b>
                    <span class="pips">
                      {def.steps.map((_, i) => (
                        <i key={i} class={i < n ? 'on' : ''} />
                      ))}
                    </span>
                  </div>
                  <small>
                    {clientLabel(def.client)} ·{' '}
                    {cs.status === 'hecha'
                      ? t('paneles.libro.cumplida')
                      : cs.vuelve !== undefined
                        ? t('paneles.libro.vuelve_el_dia', { dia: cs.vuelve })
                        : t('paneles.libro.en_el_tablon', {
                            titulo: tx(def.steps[cs.step]!.title),
                            vueltas: cs.twists ?? 0,
                          })}
                  </small>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <section>
        <h3 class="sec-title">{t('paneles.libro.hazanas')}</h3>
        <div class="rows">
          {FEATS.filter((f) => !f.beta || isBeta()).map((f) => {
            const got = game.feats?.[f.id] ?? 0;
            const v = statValue(game, f.stat);
            const next = f.tiers[got];
            const prev = got ? f.tiers[got - 1]! : 0;
            return (
              <article key={f.id} class={`feat ${next === undefined ? 'done' : ''}`}>
                <div class="feat-head">
                  <b>{f.name}</b>
                  <span
                    class="pips"
                    aria-label={t('paneles.libro.nivel_de', { got, length: f.tiers.length })}
                  >
                    {f.tiers.map((_, i) => (
                      <i key={i} class={i < got ? 'on' : ''} />
                    ))}
                  </span>
                </div>
                {next !== undefined ? (
                  <>
                    <span class="track">
                      <i style={{ width: `${((v - prev) / (next - prev)) * 100}%` }} />
                    </span>
                    <small>
                      {t('paneles.libro.premio', {
                        hazana: t(f.text, { n: next }),
                        v: Math.min(v, next),
                        next,
                        premio: rewardText(f.rewards[got]!),
                      })}
                    </small>
                  </>
                ) : (
                  <small>
                    {t('paneles.libro.completada', { t: t(f.text, { n: f.tiers.at(-1) }) })}
                  </small>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <section>
        <h3 class="sec-title">{t('paneles.libro.records')}</h3>
        <div class="records">
          <span>
            {t('paneles.libro.mejor_llegada_a_la')} <b>{records.bestArrival?.score ?? '—'}</b>
          </span>
          <span>
            {t('paneles.libro.mas_dias_al_frente')} <b>{records.maxDays || '—'}</b>
          </span>
          <span>
            {t('paneles.libro.mas_oro_en_la')} <b>{records.maxGold || '—'}</b>
          </span>
          <span>
            {t('paneles.libro.mas_trofeos')} <b>{records.maxTrophies || '—'}</b>
          </span>
        </div>
      </section>

      {game.fallen.length > 0 && (
        <section>
          <h3 class="sec-title">{t('paneles.libro.muro_de_los_caidos')}</h3>
          <div class="rows">
            {game.fallen.map((f, i) => (
              <div key={i} class={f.back ? t('paneles.libro.fallen_back') : 'fallen'}>
                <b>{tx(f.name)}</b>
                <span>{tx(f.epitaph)}</span>
                {f.back && (
                  <span class="fallen-back">
                    {t('paneles.libro.volvio_del_velo_el', { back: f.back })}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
