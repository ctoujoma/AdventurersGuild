import { useMemo } from 'preact/hooks';
import { chainDef } from '../../core/chains';
import type { GameState, Quest } from '../../core/model';
import { RISK_LABELS, moraleBand } from '../../core/party';
import { outlook, type Outlook } from '../../core/suggest';
import { dangerClass, dangerLabel, questTypeName, skillName } from '../../data/labels';
import { MATERIALS, QUEST_MATERIAL } from '../../core/materials';
import { help } from '../HoldHelp';
import { MatIcon } from '../mats';
import { Icon, SKILL_ICON } from '../icons';
import { listNames, shortGold } from '../text';
import { span } from '../when';
import { t, tx } from '../../textos';
import { EmptyNote } from '../EmptyNote';

interface Props {
  game: GameState;
  quests: Quest[];
  /** Con la sala de mapas a nivel 2 se ve el peligro real. */
  seeAll: boolean;
  onOpen: (id: string) => void;
}

/** Lo que cambia la nota: quién hay en casa y cómo está, su equipo y los encargos. */
const outlookKey = (s: GameState) =>
  JSON.stringify([
    s.fac.arm,
    s.quests.map((q) => q.id),
    s.heroes.map((h) => [
      h.id,
      h.status,
      h.guard,
      h.lvl,
      h.attrs,
      h.traits,
      moraleBand(h.morale),
      Object.values(h.worn ?? {}).map((i) => [i?.id, i?.plus]),
    ]),
  ]);

/** Cuánto le queda a la nota, en palabras: el último día no se confunde con los días de viaje. */
const leftWords = (n: number) =>
  n <= 1 ? t('paneles.tablon.ultimo_dia') : t('paneles.tablon.quedan_dias', { n });

/** La fila de lo que pide (verde si el grupo sugerido llega, rojo si no) y la chapa de cómo saldría. */
function Outlook({ q, o, game }: { q: Quest; o: Outlook | undefined; game: GameState }) {
  if (!o) return null;
  const rows = 'est' in o ? o.est.rows : null;
  const names =
    'ids' in o
      ? listNames(o.ids.map((id) => game.heroes.find((h) => h.id === id)?.name.split(' ')[0] ?? ''))
      : '';
  return (
    <span class="note-odds" aria-hidden="true">
      <span
        class="note-skills"
        {...help(rows ? t('paneles.tablon.lo_que_pide_verde') : t('paneles.tablon.lo_que_pide'))}
      >
        {q.challenges.map((c, i) => {
          const r = rows?.[i];
          return (
            <span key={i} class={`note-skill ${r ? (r.power >= r.diff ? 'ok' : 'low') : ''}`}>
              <Icon name={SKILL_ICON[c.skill]} size={10} />
            </span>
          );
        })}
      </span>
      {'est' in o ? (
        <span
          class={`note-chance est-${o.est.level}`}
          {...help(
            t('paneles.tablon.con_de_que_salga', {
              names,
              riesgo: RISK_LABELS[o.est.level].toLowerCase(),
              pct: Math.round(o.est.total * 100),
            }),
          )}
        >
          {t('paneles.tablon.riesgo_pct', {
            riesgo: RISK_LABELS[o.est.level],
            pct: Math.round(o.est.total * 100),
          })}
        </span>
      ) : (
        <span class="note-chance est-none" {...help(o.why)}>
          {t('paneles.tablon.sin_grupo')}
        </span>
      )}
    </span>
  );
}

/**
 * Encargos como notas clavadas en el corcho, con lo justo para elegir: tipo, título, lo que pide
 * y cómo saldría con el mejor grupo de casa, peligro, plazas, días de viaje y paga. El cliente,
 * la historia y el detalle de las pruebas están en su ficha.
 */
/** El montón de cada nota en el corcho: historias, rumores, urgentes, robos y el resto. */
const group = (q: Quest) => (q.chain ? 0 : q.rumor ? 1 : q.urgent ? 2 : q.caravan ? 3 : 4);

export function TablonPanel({ game, quests, seeAll, onOpen }: Props) {
  // El grupo sugerido prueba todos los grupos posibles (unos ms por nota): una vez por cambio
  // de quién hay en casa, no en cada vuelta del reloj.
  const key = outlookKey(game);
  const odds = useMemo(
    () => new Map(game.quests.map((q) => [q.id, outlook(game, q.id)] as const)),
    [key],
  );
  if (!quests.length) return <EmptyNote text={t('paneles.tablon.el_tablon_esta_vacio')} />;
  return (
    <div class="notes">
      {[
        ...quests.filter((q) => q.chain),
        ...quests.filter((q) => q.rumor),
        ...quests.filter((q) => q.urgent),
        ...quests.filter((q) => q.caravan),
        ...quests.filter((q) => !q.chain && !q.rumor && !q.urgent && !q.caravan),
      ]
        // U13: dentro de cada montón, las que caducan hoy, primero (el orden es estable).
        .sort((a, b) => group(a) - group(b) || +(a.expires > 1) - +(b.expires > 1))
        .map((q, i) => {
          const hidden = q.dangerHidden && !seeAll;
          const chain = q.chain ? chainDef(q.chain.id) : null;
          const o = odds.get(q.id);
          const expires = leftWords(q.expires);
          return (
            <button
              key={q.id}
              data-tut={`quest-${q.id}`}
              class={`note ${q.chain ? 'note-chain' : ''} ${q.rumor ? 'note-rumor' : ''}`}
              style={{ '--tilt': `${(i % 2 ? 1 : -1) * (0.5 + (i % 3) * 0.3)}deg` }}
              onClick={() => onOpen(q.id)}
              aria-label={[
                tx(q.title),
                chain
                  ? t('paneles.tablon.paso_de', {
                      nombre: tx(chain.name),
                      paso: q.chain!.step + 1,
                      pasos: chain.steps.length,
                    })
                  : questTypeName(q.type),
                q.rumor ? t('paneles.tablon.de_un_rumor_con') : '',
                q.urgent ? t('paneles.tablon.urgente_lo_trajo_un') : '',
                q.caravan ? t('paneles.tablon.de_la_caravana') : '',
                t('paneles.tablon.pide', { que: q.challenges.map((c) => skillName(c.skill)) }),
                o && 'est' in o
                  ? t('paneles.tablon.con_tu_mejor_grupo', {
                      riesgo: RISK_LABELS[o.est.level].toLowerCase(),
                      pct: Math.round(o.est.total * 100),
                    })
                  : o?.why,
                t('paneles.tablon.peligro', { peligro: dangerLabel(q.danger, hidden) }),
                t('paneles.tablon.de_viaje', { span: span(q.days) }),
                t('paneles.tablon.hasta_heroes', { n: q.slots }),
                t('paneles.tablon.monedas', { oro: q.reward, objeto: !!q.item }),
                t('paneles.tablon.trae_material', {
                  material: MATERIALS[QUEST_MATERIAL[q.type]].name.toLowerCase(),
                }),
                chain ? '' : expires,
              ]
                .filter(Boolean)
                .join('. ')}
            >
              <span class="pin" aria-hidden="true" />
              {chain && (
                <span class="seal note-seal" aria-hidden="true">
                  {q.chain!.step + 1}
                </span>
              )}
              <span class="note-top" aria-hidden="true">
                {chain ? (
                  <span class="note-story">
                    {tx(chain.name)} · {q.chain!.step + 1}/{chain.steps.length}
                  </span>
                ) : (
                  <span class="note-type">{questTypeName(q.type)}</span>
                )}
                {q.rumor ? (
                  <span class="note-new note-rumor-tag">{t('paneles.tablon.rumor')}</span>
                ) : q.urgent ? (
                  <span class="note-new note-urgent-tag">{t('paneles.tablon.urgente')}</span>
                ) : q.caravan ? (
                  <span class="note-new note-urgent-tag">{t('paneles.tablon.robado')}</span>
                ) : (
                  q.fresh && <span class="note-new">{t('paneles.tablon.nuevo')}</span>
                )}
                {!chain && (
                  <span class={`note-left ${q.expires <= 1 ? 'urgent' : ''}`}>{expires}</span>
                )}
              </span>
              <span class="note-title">{tx(q.title)}</span>
              <Outlook q={q} o={o} game={game} />
              <span class="note-foot" aria-hidden="true">
                <span class={`danger danger-${dangerClass(q.danger, hidden)}`}>
                  {dangerLabel(q.danger, hidden)}
                </span>
                <span class="note-k" {...help(t('paneles.tablon.dias_de_viaje'))}>
                  <Icon name="pasos" size={10} />
                  {q.days} d
                </span>
                <span class="note-k" {...help(t('paneles.tablon.heroes_que_caben'))}>
                  <Icon name="heroe" size={10} />
                  {q.slots}
                </span>
                <span
                  class="note-k note-mat"
                  {...help(
                    t('paneles.tablon.trae', {
                      material: MATERIALS[QUEST_MATERIAL[q.type]].name.toLowerCase(),
                    }),
                  )}
                >
                  <MatIcon m={QUEST_MATERIAL[q.type]} size={12} />
                </span>
                <b class="reward">
                  <Icon name="coin" size={12} />
                  {shortGold(q.reward)}
                  {q.item ? '+' : ''}
                </b>
              </span>
            </button>
          );
        })}
    </div>
  );
}
