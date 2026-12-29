import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { DEBT, SCHEDULE, facilityMax } from '../../core/balance';
import {
  canPayDebt,
  canUpgrade,
  debtLeft,
  nextPayment,
  salaries,
  upgradeCost,
} from '../../core/game';
import { notoriety } from '../../core/raids';
import { useDefense } from '../useDefense';
import type { Facilities, GameState } from '../../core/model';
import { FACILITY_INFO } from '../../data/labels';
import { YARD } from '../../data/rooms';
import { help } from '../HoldHelp';
import { nightIn } from '../when';
import { GoalRow } from './LibroPanel';
import { apagado, Why } from '../Why';
import { Icon, type IconName } from '../icons';
import { capBand } from '../../data/raids';
import { isBeta } from '../../core/motor/beta';
import { bandKey } from '../../core/bestiary';
import { t } from '../../textos';

interface Props {
  game: GameState;
  focus: keyof Facilities | null;
  onUpgrade: (k: keyof Facilities) => void;
  onLibro: () => void;
  /** La guía del gremio (tutoriales, notas, novedades y glosario). */
  onGuia: () => void;
  /** Abre el bestiario (por la ficha `key`, si se da). */
  onBestiario: (key?: string) => void;
  onTaberna: () => void;
  /** Pagar a Merlo lo que queda de una vez (abre el modo libre). */
  onPayDebt?: () => void;
  /** Vista de salas: la lista de obras sustituye a la de mejoras (el patio sigue igual). */
  obras?: ComponentChildren;
  /** U1: en las salas (la hoja de dentro; el título y la flecha atrás los pone el panel). */
  salas: boolean;
  onSalas: (on: boolean) => void;
  /** Los adornos con candado (el tutorial): el porqué, que se dice al tocar. */
  adornosLocked?: string;
  onLocked?: (why: string) => void;
}

const OUTSIDE: (keyof Facilities)[] = ['forja', 'establo', 'patio', 'empal', 'torre'];

/**
 * El gremio, lo de la casa: la deuda y la seguridad de un vistazo, los objetivos y botones
 * grandes para las salas y el libro (el arcón está en Héroes; las partidas, los ajustes y el
 * menú principal, en el engranaje de arriba). «Salas» abre, en el mismo panel, la lista de salas
 * por planta y las mejoras del patio.
 */
export function GremioPanel({
  game,
  focus,
  onUpgrade,
  onLibro,
  onGuia,
  onBestiario,
  onTaberna,
  onPayDebt,
  obras,
  adornosLocked,
  onLocked,
  salas,
  onSalas: setSalas,
}: Props) {
  /** Pagar todo a Merlo: el primer toque pide confirmar. */
  const [sure, setSure] = useState(false);
  useEffect(() => {
    if (focus) setSalas(true);
  }, [focus]);
  const keys = Object.keys(FACILITY_INFO) as (keyof Facilities)[];
  const affordable = keys.filter((k) => upgradeCost(game, k) !== null && !canUpgrade(game, k));
  const next = nextPayment(game);
  // Con Beta, la banda del chivatazo se toca y abre su ficha del bestiario.
  const banda = isBeta() && game.raid ? bandKey(game.raid.band) : null;
  const home = game.heroes.filter((h) => h.status === 'ok').length;
  const guards = game.heroes.filter((h) => h.guard).length;
  const odds = useDefense(game);
  const def = odds === null ? null : Math.round(odds * 10);
  const nights = game.raid ? Math.max(0, game.raid.day - game.day) : 0;

  const facility = (k: keyof Facilities) => {
    const level = game.fac[k];
    const info = FACILITY_INFO[k];
    const cost = upgradeCost(game, k);
    const why = canUpgrade(game, k);
    return (
      <article key={k} class={`row facility-row ${focus === k ? 'is-focus' : ''}`}>
        <div class="row-info" {...help(info.levels[level])}>
          <b>
            {info.name}{' '}
            <span
              class="pips"
              aria-label={t('paneles.gremio.nivel_de', {
                nivel: level,
                facility_max: facilityMax(k),
              })}
            >
              {Array.from({ length: facilityMax(k) }, (_, i) => (
                <i key={i} class={i < level ? 'on' : ''} />
              ))}
            </span>
          </b>
          {level > 0 && <span class="row-sub">{info.effect(level)}</span>}
          {cost !== null && (
            <span class="next-level">
              {t('paneles.gremio.mejora', { efecto: info.effect(level + 1) })}
            </span>
          )}
          {cost !== null && <Why why={why} />}
        </div>
        {cost !== null ? (
          <button
            class="btn btn-gold"
            aria-label={t('paneles.gremio.mejorar_por_monedas', { nombre: info.name, coste: cost })}
            {...apagado(why)}
            onClick={() => onUpgrade(k)}
          >
            <Icon name="coin" size={12} /> {cost}
          </button>
        ) : (
          <span class="pill pill-ok">{t('paneles.gremio.maximo')}</span>
        )}
      </article>
    );
  };

  if (salas)
    return (
      <>
        {obras ? (
          <>
            {obras}
            <section>
              <h3 class="sec-title">{t('paneles.gremio.fuera')}</h3>
              <div class="rows">{YARD.map(facility)}</div>
            </section>
          </>
        ) : (
          (
            [
              [t('paneles.gremio.en_la_casa'), keys.filter((x) => !OUTSIDE.includes(x))],
              [t('paneles.gremio.fuera'), OUTSIDE],
            ] as const
          ).map(([title, list]) => (
            <section key={title}>
              <h3 class="sec-title">{title}</h3>
              <div class="rows">{list.map(facility)}</div>
            </section>
          ))
        )}
      </>
    );

  let cum = 0;
  const tile = (
    icon: IconName,
    label: string,
    onClick: () => void,
    extra?: ComponentChildren,
    lock?: string,
  ) => (
    <button
      class={`tile ${lock ? 'is-locked' : ''}`}
      aria-disabled={lock ? true : undefined}
      data-help={lock}
      onClick={() => (lock ? onLocked?.(lock) : onClick())}
    >
      <Icon name={icon} size={22} />
      <span>{label}</span>
      {extra}
    </button>
  );

  return (
    <>
      {game.mode === 'libre' ? (
        <div class="debt">
          <div class="debt-top">
            <b>{t('paneles.gremio.el_gremio_es_tuyo')}</b>
            <span class="row-sub">{t('paneles.gremio.deuda_saldada')}</span>
          </div>
          <span class="row-sub">
            <Icon name="coin" size={10} />{' '}
            {t('paneles.gremio.salarios_cada_7_dias', {
              salaries: salaries(game),
              hay: !!next,
              dia: next?.day ?? 0,
            })}
          </span>
          {(game.unpaid ?? 0) > 0 && (
            <span class="qs-warn">{t('paneles.gremio.la_semana_pasada_no')}</span>
          )}
        </div>
      ) : (
        <div
          class="debt"
          {...help(t('paneles.gremio.mas_los_salarios_por', { salaries: salaries(game) }))}
        >
          <div class="debt-top">
            <b>{t('paneles.gremio.deuda_con_merlo')}</b>
            <span class="debt-num">
              {game.paid} / {DEBT}
            </span>
          </div>
          <div class="bar">
            <i style={{ width: `${(game.paid / DEBT) * 100}%` }} />
          </div>
          <div class="sched">
            {SCHEDULE.map((p) => {
              cum += p.amount;
              const paid = game.paid >= cum;
              return (
                <span key={p.day} class={paid ? 'paid' : p === next ? 'next' : ''}>
                  {paid && <Icon name="check" size={8} class="sched-ok" />}
                  {t('paneles.gremio.dia', { dia: p.day, cantidad: p.amount })}
                </span>
              );
            })}
          </div>
          {onPayDebt && !canPayDebt(game) && (
            // Dos toques: el primero pregunta (es mucho oro y no tiene vuelta atrás).
            <button
              class={`btn ${sure ? 'btn-gold' : 'btn-wood'} debt-pay`}
              {...help(t('paneles.gremio.adelanto.ayuda'))}
              onClick={() => (sure ? onPayDebt() : setSure(true))}
              onBlur={() => setSure(false)}
            >
              <Icon name="coin" size={12} />{' '}
              {t(sure ? 'paneles.gremio.adelanto.seguro' : 'paneles.gremio.adelanto.boton', {
                n: debtLeft(game),
              })}
            </button>
          )}
        </div>
      )}

      <div class="chips gremio-safe">
        {game.raid?.warned &&
          (banda ? (
            <button class="fact fact-alert is-link" onClick={() => onBestiario(banda)}>
              <Icon name="flag" size={12} /> {capBand(game.raid.band)}: {nightIn(nights)}
            </button>
          ) : (
            <span class="fact fact-alert" role="status">
              <Icon name="flag" size={12} /> {capBand(game.raid.band)}: {nightIn(nights)}
            </span>
          ))}
        {!game.raid?.warned && (game.truce ?? 0) > game.day && (
          <span class="fact">{t('paneles.gremio.tregua_hasta_el_dia', { truce: game.truce })}</span>
        )}
        <span
          class="fact"
          {...help(
            def === null
              ? t('paneles.gremio.defensa_contando_ayuda')
              : t('paneles.gremio.si_asaltaran_esta_noche', { def, home, guards }),
          )}
        >
          <Icon name="escudo" size={12} />{' '}
          {def === null
            ? t('paneles.gremio.defensa_contando')
            : t('paneles.gremio.defensa_10', { def })}
        </span>
        <span class="fact" {...help(t('paneles.gremio.notoriedad_cuanto_mas_famoso'))}>
          <Icon name="star" size={12} />{' '}
          {t('paneles.gremio.notoriedad', { notoriety: notoriety(game) })}
        </span>
        {(game.threat ?? 0) > 0 && (
          <span class="fact" {...help(t('paneles.gremio.amenaza_en_la_comarca'))}>
            <Icon name="calavera" size={12} />{' '}
            {t('paneles.gremio.amenaza', { threat: game.threat })}
          </span>
        )}
      </div>

      {game.goals && game.goals.active.length > 0 && (
        <section class="gremio-goals">
          <h3 class="sec-title">
            {t('paneles.gremio.objetivos')}{' '}
            <button class="linklike" onClick={onLibro}>
              {t('paneles.gremio.ver_en_el_libro')}
            </button>
          </h3>
          <div class="rows">
            {game.goals.active.map((g) => (
              <GoalRow key={g.id} game={game} goal={g} />
            ))}
          </div>
        </section>
      )}

      <div class="tiles">
        {tile(
          'martillo',
          t('paneles.gremio.salas'),
          () => setSalas(true),
          !obras && affordable.length > 0 ? (
            <span class="badge">{affordable.length}</span>
          ) : undefined,
        )}
        {tile(
          'banderin',
          t('paneles.gremio.adornos'),
          onTaberna,
          adornosLocked ? <Icon name="candado" size={12} /> : undefined,
          adornosLocked,
        )}
        {tile('libro', t('paneles.gremio.libro'), onLibro)}
        {tile('espadas', t('bestiario.titulo'), onBestiario)}
        {tile('info', t('guias.ui.corto'), onGuia)}
      </div>
    </>
  );
}
