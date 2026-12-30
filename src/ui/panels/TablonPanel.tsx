import { useRef, useState } from 'preact/hooks';
import { chainDef } from '../../core/chains';
import type { GameState, Quest, QuestType } from '../../core/model';
import { RISK_LABELS } from '../../core/party';
import type { Outlook } from '../../core/suggest';
import { dangerClass, dangerLabel, questTypeName, skillName } from '../../data/labels';
import { MATERIALS, QUEST_MATERIAL } from '../../core/materials';
import { help } from '../HoldHelp';
import { MatIcon } from '../mats';
import { Icon, SKILL_ICON } from '../icons';
import { listNames, shortGold } from '../text';
import { span } from '../when';
import { audio } from '../../audio/audio';
import { t, tx } from '../../textos';
import { EmptyNote } from '../EmptyNote';
import { outlookSabido, outlookYa, useOutlooks } from '../outlooks';
import { Hueco, huecoALaVista } from '../PorTandas';
import { Portrait } from '../Portrait';
import { heroFrame, lookOf, marksOf } from '../view';
import {
  draftEstimate,
  dropHero,
  liveDrafts,
  placeHero,
  trayHeroes,
  type Drafts,
} from '../tablonDraft';
import { TablonTray } from './TablonTray';
import { useMedia } from '../useWide';

/** Móvil tumbado y bajo: la bandeja se quedaría casi con la mitad del corcho, así que no sale
 * (los héroes se eligen tocando la nota, en su hoja). */
const LOW = '(orientation: landscape) and (max-height: 460px)';

interface Props {
  game: GameState;
  quests: Quest[];
  /** Con la sala de mapas a nivel 2 se ve el peligro real. */
  seeAll: boolean;
  onOpen: (id: string) => void;
  /** I7: manda el grupo formado en la nota (sin cerrar el tablón). */
  onSend: (questId: string, heroIds: string[]) => void;
  /** La ficha de un héroe (la «i» de la bandeja). */
  onHero: (id: string) => void;
}

/** Cuánto le queda a la nota, en palabras: el último día no se confunde con los días de viaje. */
const leftWords = (n: number) =>
  n <= 1 ? t('paneles.tablon.ultimo_dia') : t('paneles.tablon.quedan_dias', { n });

/**
 * La fila de lo que pide (verde si el grupo sugerido llega, rojo si no) y la chapa de cómo saldría; si
 * aún se está contando, la chapa vacía. `i`: el sitio de la nota en el corcho.
 */
function Outlook({
  q,
  o,
  game,
  i,
}: {
  q: Quest;
  o: Outlook | undefined;
  game: GameState;
  i: number;
}) {
  const rows = o && 'est' in o ? o.est.rows : null;
  const names =
    o && 'ids' in o
      ? listNames(o.ids.map((id) => game.heroes.find((h) => h.id === id)?.name.split(' ')[0] ?? ''))
      : '';
  return (
    <span class="note-odds" aria-hidden="true">
      <span
        class="note-skills"
        {...help(rows ? t('paneles.tablon.lo_que_pide_verde') : t('paneles.tablon.lo_que_pide'))}
      >
        {q.challenges.map((c, k) => {
          const r = rows?.[k];
          return (
            <span key={k} class={`note-skill ${r ? (r.power >= r.diff ? 'ok' : 'low') : ''}`}>
              <Icon name={SKILL_ICON[c.skill]} size={10} />
            </span>
          );
        })}
      </span>
      {!o ? (
        <Hueco i={i} forma="hueco-cuenta" />
      ) : 'est' in o ? (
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
/** El montón de cada nota en el corcho: historias, rumores, urgentes, robos, los grandes y el resto. */
const group = (q: Quest) =>
  q.chain ? 0 : q.rumor ? 1 : q.urgent ? 2 : q.caravan ? 3 : q.grande ? 4 : 5;

/** El filtro de arriba: las historias, lo que no espera (rumores, urgentes y robos) o un tipo. */
type Filtro = 'historias' | 'especiales' | QuestType;
const montonDe = (q: Quest): Filtro =>
  q.chain ? 'historias' : q.rumor || q.urgent || q.caravan || q.grande ? 'especiales' : q.type;
const FILTROS: readonly Filtro[] = [
  'historias',
  'especiales',
  'Cazar',
  'Escoltar',
  'Explorar',
  'Recuperar',
  'Investigar',
  'Limpiar',
];
const filtroNombre = (f: Filtro) =>
  f === 'historias' || f === 'especiales' ? t(`paneles.tablon.filtro.${f}`) : questTypeName(f);

export function TablonPanel({ game, quests, seeAll, onOpen, onSend, onHero }: Props) {
  // I7: los grupos a medio formar en cada nota, quién está cogido y la nota que se tiene delante.
  const [rawDrafts, setDrafts] = useState<Drafts>({});
  const [sel, setSel] = useState<string | null>(null);
  const [focusId, setFocus] = useState<string | null>(null);
  const [tip, setTip] = useState('');
  const drafts = liveDrafts(game, rawDrafts);
  const home = trayHeroes(game);
  const low = useMedia(LOW);
  // Sin bandeja durante el tutorial del principio (sus pasos van por la hoja del encargo).
  const tray = !low && home.length > 0 && (!game.tutorial || game.tutorial.track === 'obras');
  // El orden del corcho: historias, rumores, urgentes, robos y el resto; dentro de cada montón,
  // las que caducan hoy, primero (U13; el orden es estable).
  const ordered = [...quests].sort(
    (a, b) => group(a) - group(b) || +(a.expires > 1) - +(b.expires > 1),
  );
  // El filtro (usuario, 26 dic), como el de los héroes; si su montón se vacía, vuelven todos.
  const [pide, setPide] = useState<Filtro | null>(null);
  const montones = FILTROS.map((f) => ({
    f,
    n: quests.filter((q) => montonDe(q) === f).length,
  })).filter((x) => x.n > 0);
  const filtro = montones.some((x) => x.f === pide) ? pide : null;
  const vistos = filtro ? ordered.filter((q) => montonDe(q) === filtro) : ordered;
  // Primero las notas; cómo saldría cada una, enseguida (prueba todos los grupos posibles): antes las
  // que se ven.
  const corcho = useRef<HTMLDivElement>(null);
  useOutlooks(game, vistos, {
    rato: 24,
    primero: () => vistos[huecoALaVista(corcho.current) ?? -1],
  });
  const focus = vistos.find((q) => q.id === focusId) ?? vistos[0] ?? null;
  const used = new Set(Object.values(drafts).flat());
  const nameOf = (id: string) => game.heroes.find((h) => h.id === id)?.name.split(' ')[0] ?? '';
  const put = (hero: string, qid: string) => {
    const q = quests.find((x) => x.id === qid);
    if (!q) return;
    const r = placeHero(drafts, hero, q);
    setSel(null);
    setFocus(qid);
    if (r.full) {
      audio.play('close', 0.5);
      return setTip(t('paneles.tablon.bandeja.no_caben', { n: q.slots }));
    }
    audio.play('select');
    setDrafts(r.drafts);
    const est = draftEstimate(game, q, r.drafts[qid]!);
    setTip(
      t('paneles.tablon.bandeja.puesto', {
        nombre: nameOf(hero),
        titulo: tx(q.title),
        riesgo: RISK_LABELS[est.level],
        pct: Math.round(est.total * 100),
      }),
    );
  };
  const suggest = (qid: string) => {
    const suyo = quests.find((x) => x.id === qid);
    const o = suyo && outlookYa(game, suyo);
    if (!o || 'why' in o) return setTip(o?.why ?? '');
    let d = drafts;
    for (const id of drafts[qid] ?? []) d = dropHero(d, id, qid);
    for (const id of o.ids)
      d = placeHero(
        d,
        id,
        quests.find((x) => x.id === qid)!,
      ).drafts;
    setDrafts(d);
    setFocus(qid);
    setTip(t('paneles.tablon.bandeja.sugerido'));
  };
  if (!quests.length) return <EmptyNote text={t('paneles.tablon.el_tablon_esta_vacio')} />;
  return (
    <>
      {montones.length > 1 && (
        <div
          class="cls-filter notes-filter"
          role="group"
          aria-label={t('paneles.tablon.filtro.titulo')}
        >
          <button class="cls-chip" aria-pressed={!filtro} onClick={() => setPide(null)}>
            {t('paneles.heroes.filtro_todos', { n: quests.length })}
          </button>
          {montones.map(({ f, n }) => (
            <button
              key={f}
              class="cls-chip"
              aria-pressed={filtro === f}
              onClick={() => setPide(filtro === f ? null : f)}
            >
              {filtroNombre(f)} <small>{n}</small>
            </button>
          ))}
        </div>
      )}
      <div class="notes" ref={corcho}>
        {vistos.map((q, i) => {
          const hidden = q.dangerHidden && !seeAll;
          const chain = q.chain ? chainDef(q.chain.id) : null;
          const draft = drafts[q.id];
          const o: Outlook | undefined = draft
            ? { ids: draft, est: draftEstimate(game, q, draft) }
            : outlookSabido(game, q);
          const expires = leftWords(q.expires);
          const tap = () => (sel ? put(sel, q.id) : onOpen(q.id));
          return (
            <div
              key={q.id}
              role="button"
              tabIndex={0}
              data-tut={`quest-${q.id}`}
              data-note={q.id}
              class={`note ${q.chain ? 'note-chain' : ''} ${q.rumor ? 'note-rumor' : ''} ${draft ? 'has-draft' : ''} ${sel ? 'is-target' : ''} ${tray && focus?.id === q.id ? 'is-focus' : ''}`}
              style={{ '--tilt': `${(i % 2 ? 1 : -1) * (0.5 + (i % 3) * 0.3)}deg` }}
              onClick={tap}
              onKeyDown={(e) => {
                if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  tap();
                }
              }}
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
                q.grande ? t('paneles.tablon.es_grande') : '',
                q.humilde ? t('paneles.tablon.es_humilde') : '',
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
                ) : q.grande ? (
                  <span class="note-new note-grande-tag">{t('paneles.tablon.grande')}</span>
                ) : q.humilde ? (
                  <span class="note-new note-humilde-tag">{t('paneles.tablon.humilde')}</span>
                ) : (
                  q.fresh && <span class="note-new">{t('paneles.tablon.nuevo')}</span>
                )}
                {!chain && (
                  <span class={`note-left ${q.expires <= 1 ? 'urgent' : ''}`}>{expires}</span>
                )}
              </span>
              <span class="note-title">{tx(q.title)}</span>
              <Outlook q={q} o={o} game={game} i={i} />
              {/* I7: el grupo que se forma en la nota: sus caras (tocar una la devuelve), sugerir y mandar. */}
              {draft && (
                <span class="note-draft" onClick={(e) => e.stopPropagation()}>
                  <span class="note-slots">
                    {Array.from({ length: q.slots }, (_, k) => {
                      const h = game.heroes.find((x) => x.id === draft[k]);
                      return h ? (
                        <button
                          key={k}
                          class="note-slot is-full"
                          aria-label={t('paneles.tablon.bandeja.quitar', { nombre: h.name })}
                          onClick={() => {
                            setDrafts(dropHero(drafts, h.id, q.id));
                            setTip(t('paneles.tablon.bandeja.vuelve', { nombre: nameOf(h.id) }));
                          }}
                        >
                          <Portrait
                            look={lookOf(h)}
                            marks={marksOf(h)}
                            scale={1}
                            alive={false}
                            frame={heroFrame(h)}
                          />
                        </button>
                      ) : (
                        <span key={k} class="note-slot" aria-hidden="true">
                          +
                        </span>
                      );
                    })}
                  </span>
                  <span class="note-draft-acts">
                    <button class="linklike" onClick={() => suggest(q.id)}>
                      {t('paneles.tablon.bandeja.sugerir')}
                    </button>
                    <button
                      class="btn btn-gold note-send"
                      onClick={() => {
                        const rest = { ...drafts };
                        delete rest[q.id];
                        setDrafts(rest);
                        setTip('');
                        onSend(q.id, draft);
                      }}
                    >
                      {t('paneles.tablon.bandeja.mandar', { n: draft.length, dias: q.days })}
                    </button>
                  </span>
                </span>
              )}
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
            </div>
          );
        })}
      </div>
      {tray && (
        <TablonTray
          game={game}
          heroes={home}
          focus={focus}
          sel={sel}
          used={used}
          tip={
            tip ||
            (sel
              ? t('paneles.tablon.bandeja.ahora_toca', { nombre: nameOf(sel) })
              : t('paneles.tablon.bandeja.como'))
          }
          onSelect={(id) => {
            setSel(id);
            setTip('');
          }}
          onDrop={(hero, qid) => (qid ? put(hero, qid) : setTip(''))}
          onOver={setFocus}
          onInfo={onHero}
        />
      )}
    </>
  );
}
