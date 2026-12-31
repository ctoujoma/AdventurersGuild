import { useMemo, useState } from 'preact/hooks';
import { hurtNote } from './hurtNote';
import { audio } from '../audio/audio';
import { canSend } from '../core/game';
import { restHours } from '../core/infirmary';
import type { GameState, Quest } from '../core/model';
import { bossOf, chainDef, jefeDe } from '../core/chains';
import { guaridas, jefeMsg } from '../core/guaridas';
import { placeName } from '../data/places';
import { isBeta } from '../core/motor/beta';
import { conocido } from '../core/bestiary';
import { CaraEnemigo, CaraRival, Emblema, RetratoJefe, TipoEnemigo } from './Guarida';
import { rivalKey, rivalMsg } from '../core/grandes';
import { armaContra, tipoEnemigo } from '../core/contraQuien';
import { bichoOf } from '../core/journey';
import { RejectAsk } from './RejectAsk';
import { PERKS, partyClasses, tripDays } from '../core/classes';
import { RISK_LABELS, skill } from '../core/party';
import { questEstimate } from '../core/resolve';
import { dressingOf } from '../core/crafting';
import { nadieLibre, questFit, repeatParty } from '../core/suggest';
import { dangerClass, dangerLabel, questTypeName, skillName } from '../data/labels';
import { clientLabel } from '../data/quests';
import { MATERIALS, QUEST_MATERIAL } from '../core/materials';
import { help } from './HoldHelp';
import { MatIcon } from './mats';
import { apagado, Why } from './Why';
import { Icon } from './icons';
import { gearHintText, upgradesFor } from './gearHint';
import { outlookYa } from './outlooks';
import { PorTandas } from './PorTandas';
import { listNames } from './text';
import { memberOf } from './view';
import { dawnIn, span } from './when';
import { msg, t, tx } from '../textos';
import { SheetGrip } from './SheetGrip';
import { SheetBar } from './SheetBar';
import { guardNote, HeroPick, pickRank } from './HeroPick';

interface Props {
  game: GameState;
  quest: Quest;
  onClose: () => void;
  /** U1: el panel de debajo (su nombre): «←» vuelve a él y la X cierra todo (`onCloseAll`). */
  from?: string;
  onCloseAll?: () => void;
  /** `unguard`: alguno del grupo está de guardia y la deja para ir. */
  onSend: (ids: string[], unguard: boolean) => void;
  /** Quitarlo del tablón (las historias, los rescates y las guaridas, no). */
  onQuitar?: () => void;
}

/**
 * Ficha de un encargo, como hoja desde abajo: cifras en chapas, la historia plegada, el riesgo con
 * sus barras y quién va en una rejilla de retratos.
 */
export function QuestSheet({ game, quest: q, onClose, from, onCloseAll, onSend, onQuitar }: Props) {
  const [sel, setSel] = useState<string[]>([]);
  /** El jefe al que se visita, si es en su guarida. */
  const cueva = q.guarida ? guaridas(game).find((g) => g.id === q.guarida) : undefined;
  /** El jefe del final de su historia, en todos sus pasos; hasta enfrentarse a él, un «?». */
  const alFinal = q.chain && jefeDe(q.chain.id);
  const visto = !!alFinal && conocido(game, `jefe:${alFinal.boss}`);
  /** El paso de la historia en que se pelea con él. */
  const pasoJefe = q.chain ? chainDef(q.chain.id).steps.findIndex((x) => x.boss) + 1 : 0;
  /** La formación de esta salida (T4.4, con Beta; sin ella, la de serie). */
  const [warn, setWarn] = useState<string | null>(null);
  /** La historia del encargo, plegada a dos líneas hasta que se toca. */
  const [story, setStory] = useState(false);
  const heroes = game.heroes.filter((h) => h.status !== 'muerto');
  // Primero los libres, luego los de guardia (se les puede llevar) y al final quien no está;
  // en cada grupo, quien más aporta a este encargo (`questFit`, con su equipo puesto).
  const fit = useMemo(
    () => new Map(heroes.map((h) => [h.id, questFit(q, memberOf(h, game.fac))])),
    [game, q],
  );
  const ranked = [...heroes].sort(
    (a, b) => pickRank(a) - pickRank(b) || fit.get(b.id)! - fit.get(a.id)!,
  );
  const party = sel.map((id) => heroes.find((h) => h.id === id)!).filter(Boolean);
  // U10: sin nadie libre, un aviso con quién queda libre antes (y no botones apagados sin más).
  const back = heroes
    .filter((h) => h.status === 'mision' || h.status === 'herido')
    .map((h) => ({
      h,
      d: h.status === 'mision' ? Math.ceil(h.days) : Math.ceil(restHours(game, h) / 24),
    }));
  const soon = Math.min(...back.map((b) => b.d));
  const nobody = heroes.length > 0 && heroes.every((h) => h.status !== 'ok');
  const firstBack = back.filter((b) => b.d === soon).map((b) => b.h.name.split(' ')[0]!);
  const members = party.map((h) => memberOf(h, game.fac));
  const est = questEstimate(q, members, game.fac, game.arbol);
  // Con jefe (y Beta), el encargo se decide solo en su pelea: una barra, y no las pruebas.
  const jefe = bossOf(q);
  const jefeSolo = isBeta() && !!jefe;
  // Contra quién se pelea seguro, y el arma de cada uno (de un jefe, solo si ya os habéis enfrentado).
  const tipo = jefe && !conocido(game, rivalKey(q, jefe)) ? undefined : tipoEnemigo(q);
  const barras = !jefeSolo
    ? est.rows.map((r) => ({ id: r.skill, nombre: skillName(r.skill), ...r }))
    : [
        {
          id: 'jefe',
          nombre: t('paneles.questsheet.contra_el_jefe'),
          power: est.jefe?.poder ?? 0,
          diff: est.jefe?.pide ?? 0,
        },
      ];
  const scale = Math.max(1, ...barras.map((r) => Math.max(r.diff, r.power))) * 1.15;
  // Los de guardia que van: dejan su puesto (y lo retoman al volver).
  const guards = party.filter((h) => h.guard);
  const unguard = guards.length > 0;
  const blocked = party.length ? canSend(game, q.id, sel, unguard) : null;
  const guardNote_ = guardNote(game, party);
  // Equipo olvidado: lo mejor del arcón para los que van.
  const gearNotes = party.flatMap((h) => {
    const ups = upgradesFor(game, h);
    return ups.length ? [gearHintText(h.name.split(' ')[0]!, ups, h, game)] : [];
  });
  // Si a alguno le están cosiendo, la sastrería le espera (se puede cancelar desde allí).
  const sewing = party.filter((h) => dressingOf(game, h.id));
  const sewNames = listNames(sewing.map((h) => h.name.split(' ')[0]!));
  const sewNote = !sewing.length
    ? null
    : sewing.length > 1
      ? t('paneles.questsheet.a_les_estan_cosiendo', { sew_names: sewNames })
      : t('paneles.questsheet.a_le_estan_cosiendo', { sew_names: sewNames });
  const mage = party.find((h) => h.cls === 'mago');
  const days = tripDays(q, members, game.fac.establo);
  const hideDanger = q.dangerHidden && !mage && game.fac.mapas < 2;

  // El mejor grupo que se puede mandar ahora: se cuenta al pedirlo (si no lo sabía ya el tablón).
  const sinSugerir = nadieLibre(game);
  const suggest = () => {
    const suggestion = outlookYa(game, q);
    if ('why' in suggestion) return setWarn(suggestion.why);
    setWarn(null);
    audio.play('select');
    setSel(suggestion.ids);
  };

  // El grupo de antes (el del paso anterior de la historia, o el último que salió).
  const repeat = repeatParty(game, q.id);
  const repeatNames = listNames(
    (repeat?.ids ?? []).map((id) => heroes.find((h) => h.id === id)?.name.split(' ')[0] ?? ''),
  );
  const again = () => {
    if (!repeat) return;
    const why = repeat.skipped.length ? `${repeat.skipped.join('. ')}.` : null;
    if (!repeat.ids.length) return setWarn(why ?? t('paneles.questsheet.nadie_de_aquel_grupo'));
    audio.play('select');
    setSel(repeat.ids);
    setWarn(why);
  };

  const toggle = (id: string) => {
    setWarn(null);
    if (sel.includes(id)) {
      audio.play('deselect');
      setSel(sel.filter((x) => x !== id));
    } else if (sel.length < q.slots) {
      audio.play('select');
      setSel([...sel, id]);
    } else setWarn(t('paneles.questsheet.este_encargo_admite_como', { n: q.slots }));
  };

  return (
    <div class="card-backdrop as-sheet" onClick={onClose}>
      <article
        class="herocard questsheet"
        onClick={(e) => e.stopPropagation()}
        aria-label={t('paneles.questsheet.encargo', { titulo: tx(q.title) })}
      >
        <SheetGrip onDown={onClose} />
        <SheetBar
          title={tx(q.title)}
          back={from ? { label: from, onBack: onClose } : undefined}
          onClose={onCloseAll ?? onClose}
          guia="encargo"
          closeLabel={t('paneles.questsheet.cerrar')}
        />
        <div class="qs-scroll">
          <header class="qs-head">
            <span class="eyebrow">
              {q.chain
                ? t('paneles.questsheet.paso_de', {
                    nombre: tx(chainDef(q.chain.id).name),
                    paso: q.chain.step + 1,
                    pasos: chainDef(q.chain.id).steps.length,
                  })
                : q.guarida
                  ? t('paneles.questsheet.guarida_y_cliente', { cliente: clientLabel(q.client) })
                  : t('paneles.questsheet.tipo_y_cliente', {
                      tipo: questTypeName(q.type),
                      cliente: clientLabel(q.client),
                    })}
            </span>
          </header>
          {cueva && (
            <div class="qs-jefe">
              <Emblema game={game} g={cueva} scale={2} />
              <span>
                <b>{tx(jefeMsg(cueva, 'nombre'))}</b>
                <span class="row-sub">{placeName(cueva.lugar)}</span>
                {tipo && <TipoEnemigo tipo={tipo} />}
              </span>
            </div>
          )}
          {alFinal && (
            <div class="qs-jefe">
              <RetratoJefe
                boss={alFinal.boss}
                visto={visto}
                paso={`${q.chain!.step + 1}/${pasoJefe}`}
              />
              <span>
                <b>
                  {visto
                    ? t(`jefes.jefes.${alFinal.boss}.nombre`)
                    : t('paneles.questsheet.jefe_desconocido')}
                </b>
                <span class="row-sub">
                  {bossOf(q)
                    ? t('paneles.questsheet.jefe_aqui')
                    : t('paneles.questsheet.jefe_al_final')}
                </span>
                {jefe && tipo && <TipoEnemigo tipo={tipo} />}
              </span>
            </div>
          )}
          {q.grande && jefe && (
            <div class="qs-jefe">
              <CaraRival q={q} boss={jefe} />
              <span>
                <b>{t('expediciones.pelea.nombre', { enemigos: rivalMsg(q, jefe) })}</b>
                <span class="row-sub">{t('paneles.questsheet.grande_solo_oro')}</span>
                {tipo && <TipoEnemigo tipo={tipo} />}
              </span>
            </div>
          )}
          {!jefe && tipo && (
            <div class="qs-jefe">
              <CaraEnemigo q={q} />
              <span>
                <b>
                  {t('expediciones.pelea.nombre', {
                    enemigos: msg(`viaje.enemigos.${bichoOf(q)}`),
                  })}
                </b>
                <TipoEnemigo tipo={tipo} />
              </span>
            </div>
          )}
          <div class="chips qs-facts">
            <span class="fact" {...help(t('paneles.questsheet.paga_si_sale_bien'))}>
              <Icon name="coin" size={12} />
              {q.reward}
            </span>
            <span
              class="fact"
              {...help(
                t('paneles.questsheet.trae_mas_cuanto_mejor', {
                  material: MATERIALS[QUEST_MATERIAL[q.type]].name.toLowerCase(),
                }),
              )}
            >
              <MatIcon m={QUEST_MATERIAL[q.type]} size={12} />
              {MATERIALS[QUEST_MATERIAL[q.type]].name}
            </span>
            <span class="fact" {...help(t('paneles.questsheet.lo_que_dura_el'))}>
              <Icon name="pasos" size={12} />
              {span(days)}
            </span>
            <span class="fact" {...help(t('paneles.questsheet.heroes_elegidos_y_cuantos'))}>
              <Icon name="heroe" size={12} />
              {party.length}/{q.slots}
            </span>
            <span class={`danger danger-${dangerClass(q.danger, hideDanger)}`}>
              {t('paneles.questsheet.peligro', { danger_label: dangerLabel(q.danger, hideDanger) })}
            </span>
            {q.item && <span class="chal chal-item">{t('paneles.questsheet.objeto')}</span>}
          </div>
          <button
            class={`qs-story ${story ? 'open' : ''}`}
            aria-expanded={story}
            onClick={() => setStory(!story)}
          >
            {tx(q.text)}
          </button>
          {onQuitar && (
            <RejectAsk
              pregunta={t('paneles.questsheet.quitar_pregunta', { titulo: tx(q.title) })}
              boton={t('paneles.questsheet.quitar')}
              si={t('paneles.questsheet.quitar_si')}
              onReject={onQuitar}
            />
          )}

          <div class={`estimate est-${party.length ? est.level : 'none'}`}>
            <div class="est-head">
              <b>{party.length ? RISK_LABELS[est.level] : t('paneles.questsheet.lo_que_pide')}</b>
              {partyClasses(members).map((c) => (
                <span key={c} class="perk-chip" {...help(`${PERKS[c].name}: ${PERKS[c].desc}`)}>
                  {PERKS[c].name}
                </span>
              ))}
            </div>
            <div class="cbars">
              {barras.map((r) => {
                const k = jefeSolo
                  ? est.level === 0
                    ? 'ok'
                    : est.level === 1
                      ? 'close'
                      : 'low'
                  : r.power >= r.diff
                    ? 'ok'
                    : r.power >= r.diff - 3
                      ? 'close'
                      : 'low';
                return (
                  <div key={r.id} class="cbar">
                    <span>{r.nombre}</span>
                    <span
                      class="track"
                      title={
                        jefeSolo
                          ? t('paneles.questsheet.raya_jefe')
                          : t('paneles.questsheet.dificultad', { diff: r.diff })
                      }
                    >
                      <i class={k} style={{ width: `${(r.power / scale) * 100}%` }} />
                      {r.diff > 0 && <b style={{ left: `${(r.diff / scale) * 100}%` }} />}
                    </span>
                    <span class="v">
                      {/* Con Beta, el poder lleva decimales: hacia abajo, para que solo iguale lo
                          que pide si de verdad llega. */}
                      {r.diff > 0 ? `${Math.floor(r.power)}/${Math.ceil(r.diff)}` : '?'}
                    </span>
                  </div>
                );
              })}
            </div>
            {jefeSolo && (
              <p class="est-jefe">
                {t(
                  party.length
                    ? 'paneles.questsheet.raya_jefe'
                    : 'paneles.questsheet.jefe_sin_grupo',
                )}
              </p>
            )}
          </div>
          {est.reveal && mage && (
            <div class="twist" role="status">
              <b>{t('paneles.questsheet.nota_algo_raro', { nombre: mage.name })}</b>{' '}
              {t('paneles.questsheet.el_primer_desafio_sera', { twist: tx(q.twist) })}
            </div>
          )}
          {mage && q.dangerHidden && game.fac.mapas < 2 && (
            <div class="twist" role="status">
              <b>{t('paneles.questsheet.no_se_fia_del', { nombre: mage.name })}</b>{' '}
              {t('paneles.questsheet.el_peligro_real_es')}
            </div>
          )}

          <div class="qs-who">
            <h4 class="qs-sub">{t('paneles.questsheet.quien_va')}</h4>
            {!nobody && (
              <button
                data-tut="sugerir"
                class={`btn btn-wood qs-suggest ${sinSugerir ? 'is-off' : ''}`}
                aria-disabled={!!sinSugerir}
                {...help(sinSugerir ?? t('paneles.questsheet.elige_el_grupo_que'))}
                onClick={suggest}
              >
                <Icon name="star" size={12} /> {t('paneles.questsheet.sugerir')}
              </button>
            )}
          </div>
          {nobody && (
            <p class="qs-warn qs-nobody" role="status">
              {firstBack.length
                ? t('paneles.questsheet.nadie_libre', {
                    n: firstBack.length,
                    quien: listNames(firstBack),
                    cuando: dawnIn(soon),
                  })
                : t('paneles.questsheet.nadie_libre_sin_mas')}
            </p>
          )}
          {repeat && !nobody && (
            <button
              class={`btn btn-wood qs-repeat ${repeat.ids.length ? '' : 'is-off'}`}
              aria-disabled={!repeat.ids.length}
              {...help(
                repeat.from === 'paso'
                  ? t('paneles.questsheet.el_grupo_que_hizo')
                  : t('paneles.questsheet.el_ultimo_grupo_que'),
              )}
              onClick={again}
            >
              <Icon name="pasos" size={12} />
              <span>
                {repeat.from === 'paso'
                  ? t('paneles.questsheet.como_en_el_paso')
                  : t('paneles.questsheet.como_la_ultima_vez')}
                {repeatNames ? `: ${repeatNames}` : ''}
              </span>
            </button>
          )}
          {gearNotes.map((t) => (
            <p key={t} class="qs-gear" role="status">
              <Icon name="cofre" size={12} /> {t}
            </p>
          ))}
          {/* La hoja sale con su alto de verdad; los que no caben de entrada, enseguida. */}
          <PorTandas class="picks" n={ranked.length} tanda={12} forma="hueco-pick" ya>
            {(i) => {
              const h = ranked[i]!;
              const skills = q.challenges.map((c) =>
                t('paneles.questsheet.habilidad', {
                  habilidad: skillName(c.skill),
                  n: skill(memberOf(h, game.fac), c.skill),
                }),
              );
              return (
                <HeroPick
                  key={h.id}
                  game={game}
                  hero={h}
                  on={sel.includes(h.id)}
                  onToggle={() => toggle(h.id)}
                  line={skills.map((x) => (
                    <span key={x}>{x}</span>
                  ))}
                  said={skills.join(', ')}
                  arma={armaContra(h, tipo)}
                />
              );
            }}
          </PorTandas>
        </div>
        {(warn || guardNote_ || sewNote) && (
          <p class="qs-warn" role="status">
            {warn ?? guardNote_ ?? sewNote}
          </p>
        )}
        {hurtNote(game, sel) && (
          <p class="qs-warn" role="status">
            {hurtNote(game, sel)}
          </p>
        )}
        <button
          class="btn btn-gold qs-send"
          data-tut="enviar"
          {...apagado(blocked)}
          disabled={!party.length || !!blocked}
          aria-label={
            party.length
              ? t('paneles.questsheet.enviar_a', {
                  list_names: listNames(party.map((h) => h.name)),
                })
              : t('paneles.questsheet.elige_al_menos_un')
          }
          onClick={() => onSend(sel, unguard)}
        >
          <Icon name="espadas" size={16} />
          {party.length
            ? t('paneles.questsheet.enviar', { length: party.length, dias: span(days) })
            : nobody
              ? t('paneles.questsheet.nadie_libre_boton')
              : t('paneles.questsheet.elige_quien_va')}
        </button>
        <Why why={blocked} />
      </article>
    </div>
  );
}
