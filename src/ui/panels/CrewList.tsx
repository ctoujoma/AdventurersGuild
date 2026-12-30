import { useEffect, useRef, useState } from 'preact/hooks';
import type { GameState } from '../../core/model';
import { adTrades, canHireWorker, workerCap } from '../../core/workers';
import { TRADES, type Trade } from '../../data/workers';
import {
  candidatesFor,
  crewAlerts,
  crewGroups,
  taskOf,
  taskOptions,
  CRONISTA_ID,
  type Group,
  type Member,
} from '../crew';
import type { Task } from '../drop';
import { help } from '../HoldHelp';
import { apagado, Why } from '../Why';
import { Icon } from '../icons';
import { Portrait } from '../Portrait';
import { Hueco, useTandas } from '../PorTandas';
import { RejectAsk } from '../RejectAsk';
import { lookOf, marksOf, workerLook, heroFrame, workerFrame } from '../view';
import { cronistaLook } from '../../art/heroes/look';
import { t } from '../../textos';

interface Props {
  game: GameState;
  /** Abre la ficha de un héroe. */
  onOpen: (id: string) => void;
  onTask: (who: string, task: Task) => void;
  onFire: (id: string) => void;
  /** Alguien a quien elegir al abrir (al tocarlo en la escena). */
  focus?: string | null;
  /** Abre El Roble (desde su cronista). */
  onRoble?: () => void;
}

/** Del valor de un desplegable a la tarea («» es descansar). */
const toTask = (v: string): Task => v || null;

/** El retrato de alguien de la casa (trabajador, héroe o quien pide trabajo). */
export function Face({ game, id }: { game: GameState; id: string }) {
  if (id === CRONISTA_ID)
    return <Portrait look={cronistaLook()} frame="frame-stranger" scale={1} alive={false} />;
  const w = game.workers.find((x) => x.id === id) ?? game.seekers.find((x) => x.id === id);
  if (w) return <Portrait look={workerLook(w)} frame={workerFrame(w)} scale={1} alive={false} />;
  const h = game.heroes.find((x) => x.id === id);
  return h ? (
    <Portrait look={lookOf(h)} marks={marksOf(h)} frame={heroFrame(h)} scale={1} alive={false} />
  ) : null;
}

/** El desplegable con todo lo que puede hacer alguien (trabajar, entrenar, guardia, descansar). */
export function TaskSelect({
  game,
  who,
  name,
  onTask,
}: {
  game: GameState;
  who: string;
  name: string;
  onTask: (who: string, task: Task) => void;
}) {
  const now = taskOf(game, who);
  return (
    <select
      class="job-select"
      aria-label={t('paneles.crewlist.tarea_de', { nombre: name })}
      value={now ?? ''}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => onTask(who, toTask((e.target as HTMLSelectElement).value))}
    >
      {taskOptions(game, who).map((o) => (
        <option key={o.task ?? ''} value={o.task ?? ''} disabled={!!o.why} title={o.why}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/** Lo que se puede hacer con quien está elegido: cambiarle la tarea, ver su ficha o despedirlo. */
function Detail({
  game,
  m,
  onOpen,
  onTask,
  onFire,
  onRoble,
}: {
  game: GameState;
  m: Member;
  onOpen: (id: string) => void;
  onTask: (who: string, task: Task) => void;
  onFire?: (id: string) => void;
  onRoble?: () => void;
}) {
  const [sure, setSure] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  // Al elegir a alguien desde un aviso, la lista baja hasta él.
  useEffect(() => ref.current?.scrollIntoView?.({ block: 'nearest' }), []);
  const home = !m.hero || game.heroes.some((h) => h.id === m.id && h.status === 'ok');
  if (m.fijo)
    return (
      <div class="crew-detail" ref={ref}>
        {m.more && <span class="row-sub crew-more">{m.more}</span>}
        {onRoble && (
          <button class="btn btn-gold" onClick={onRoble}>
            {t('roble.cronista.abrir')}
          </button>
        )}
      </div>
    );
  return (
    <div class="crew-detail" ref={ref}>
      {m.more && <span class="row-sub crew-more">{m.more}</span>}
      {home && <TaskSelect game={game} who={m.id} name={m.name} onTask={onTask} />}
      {m.hero ? (
        <button class="btn btn-wood" onClick={() => onOpen(m.id)}>
          {t('paneles.crewlist.ficha')}
        </button>
      ) : !onFire ? null : sure ? (
        <span class="crew-sure">
          <button class="btn btn-red" onClick={() => onFire(m.id)}>
            {t('paneles.crewlist.despedir')}
          </button>
          <button class="btn btn-wood" onClick={() => setSure(false)}>
            {t('paneles.crewlist.no')}
          </button>
        </span>
      ) : (
        <button
          class="btn-icon"
          aria-label={t('paneles.crewlist.despedir_a', { nombre: m.name })}
          {...help(t('paneles.crewlist.despedir_a', { nombre: m.name }))}
          onClick={() => setSure(true)}
        >
          <Icon name="papelera" size={16} />
        </button>
      )}
    </div>
  );
}

/** Un hueco libre: se elige a quién poner ahí. */
function FreeSlot({
  game,
  task,
  onTask,
}: {
  game: GameState;
  task: Task;
  onTask: (who: string, task: Task) => void;
}) {
  const who = candidatesFor(game, task);
  if (!who.length)
    return (
      <span
        class="crew-slot crew-free"
        aria-label={t('paneles.crewlist.nadie_libre')}
        title={t('paneles.crewlist.nadie_libre')}
      >
        <span class="crew-who">
          <b>{t('paneles.crewlist.libre')}</b>
          <small>{t('paneles.crewlist.nadie_libre_corto')}</small>
        </span>
      </span>
    );
  return (
    <select
      class="crew-slot crew-free"
      value=""
      aria-label={t('paneles.crewlist.puesto_libre_poner_a')}
      onChange={(e) => {
        const v = (e.target as HTMLSelectElement).value;
        if (v) onTask(v, task);
      }}
    >
      <option value="">{t('paneles.crewlist.libre_2')}</option>
      {who.map((m) => (
        <option key={m.id} value={m.id}>
          {m.name} ({m.sub})
        </option>
      ))}
    </select>
  );
}

/** Los puestos sin nadie de un grupo. */
const libres = (g: Group) => (g.slots === undefined ? 0 : Math.max(0, g.slots - g.people.length));

/** Un grupo con sus huecos: la gente (tocar para elegir) y los puestos libres. */
export function CrewGroup({
  game,
  g,
  title = g.title,
  sel,
  setSel,
  onOpen,
  onTask,
  onFire,
  onRoble,
  rest = false,
  tandas,
}: {
  game: GameState;
  g: Group;
  /** En una lista larga: desde qué puesto cuenta este grupo y cuáles van aún vacíos (`useTandas`). */
  tandas?: { desde: number; falta: (i: number) => boolean };
  /** Otro título (en la ficha de sala: «Trabajan aquí»). */
  title?: string;
  /** Una X en cada héroe para quitarle de ahí y que descanse (en la ficha de una sala: los que
   * entrenan, trabajan o hacen guardia en ella). A los trabajadores, no. */
  rest?: boolean;
  sel: string | null;
  setSel: (id: string | null) => void;
  onOpen: (id: string) => void;
  onTask: (who: string, task: Task) => void;
  onFire?: (id: string) => void;
  onRoble?: () => void;
}) {
  const chosen = g.people.find((p) => p.id === sel);
  const free = libres(g);
  const hueco = (i: number) =>
    tandas?.falta(tandas.desde + i) && (
      <Hueco key={`hueco-${i}`} i={tandas.desde + i} forma="hueco-puesto" />
    );
  return (
    <section class="crew-group" aria-label={title}>
      <h3 class="crew-h">
        <span>{title}</span>
        {g.slots !== undefined && (
          <span class="row-sub">
            {t('paneles.crewlist.de', { length: g.people.length, slots: g.slots })}
          </span>
        )}
      </h3>
      {g.note && <span class="row-sub">{g.note}</span>}
      <div class="crew-slots">
        {g.people.map(
          (p, i) =>
            hueco(i) || (
              <div key={p.id} class={`crew-slot-wrap ${rest && p.hero ? 'has-x' : ''}`}>
                <button
                  class={`crew-slot ${p.hero ? 'is-hero' : ''} ${sel === p.id ? 'is-sel' : ''}`}
                  aria-expanded={sel === p.id}
                  onClick={() => setSel(sel === p.id ? null : p.id)}
                >
                  <Face game={game} id={p.id} />
                  <span class="crew-who">
                    <b>{p.name}</b>
                    <small>{p.sub}</small>
                    {p.off && (
                      <small class="crew-off">{t('paneles.crewlist.no_es_su_oficio')}</small>
                    )}
                    {p.gives && (
                      <small class={`crew-gives ${p.maxed ? 'is-max' : ''}`}>{p.gives}</small>
                    )}
                    {p.progress !== undefined && (
                      <span
                        class={`train-bar ${p.maxed ? 'is-max' : ''}`}
                        aria-label={
                          p.maxed
                            ? t('paneles.crewlist.al_maximo')
                            : `${Math.round(p.progress * 100)} %`
                        }
                      >
                        <i style={{ width: `${Math.round(p.progress * 100)}%` }} />
                      </span>
                    )}
                  </span>
                </button>
                {rest && p.hero && (
                  <button
                    class="btn-icon crew-rest"
                    aria-label={t('paneles.crewlist.a_descansar', { nombre: p.name })}
                    {...help(t('paneles.crewlist.a_descansar', { nombre: p.name }))}
                    onClick={() => {
                      if (sel === p.id) setSel(null);
                      onTask(p.id, null);
                    }}
                  >
                    <Icon name="close" size={12} />
                  </button>
                )}
              </div>
            ),
        )}
        {Array.from(
          { length: free },
          (_, i) =>
            hueco(g.people.length + i) || (
              <FreeSlot key={i} game={game} task={g.task ?? null} onTask={onTask} />
            ),
        )}
      </div>
      {chosen && (
        <Detail
          key={chosen.id}
          game={game}
          m={chosen}
          onOpen={onOpen}
          onTask={onTask}
          onFire={onFire}
          onRoble={onRoble}
        />
      )}
    </section>
  );
}

/**
 * Quién hace qué en la casa: cada sala con sus puestos (ocupados o libres), los que entrenan,
 * la guardia, quien descansa y quien está fuera, con los avisos arriba. Tocar a alguien deja
 * cambiarle la tarea; tocar un hueco libre, elegir a quién poner. Quien pide trabajo está en la
 * barra (`SeekerList`).
 */
export function CrewList({ game, onOpen, onTask, onFire, focus, onRoble }: Props) {
  const [sel, setSel] = useState<string | null>(focus ?? null);
  useEffect(() => {
    if (focus) setSel(focus);
  }, [focus]);
  const alerts = crewAlerts(game);
  const groups = crewGroups(game);
  // Todos los puestos seguidos, por tandas: el desde de cada grupo es lo que suman los de antes.
  let puestos = 0;
  const desde = groups.map((g) => {
    const n = puestos;
    puestos += g.people.length + libres(g);
    return n;
  });
  const { caja, falta, faltan } = useTandas<HTMLDivElement>(puestos, 16);
  return (
    <div class="crew-list" ref={caja} aria-busy={faltan || undefined}>
      {alerts.length > 0 && (
        <ul class="crew-alerts" aria-label={t('paneles.crewlist.avisos')}>
          {alerts.map((a) => (
            <li key={a.text}>
              {a.who ? (
                <button class="crew-alert" onClick={() => setSel(a.who!)}>
                  {a.text}
                </button>
              ) : (
                <span class="crew-alert">{a.text}</span>
              )}
            </li>
          ))}
        </ul>
      )}
      {groups.map((g, i) =>
        !g.people.length && g.slots === undefined ? null : (
          <CrewGroup
            key={g.key}
            game={game}
            g={g}
            tandas={{ desde: desde[i]!, falta }}
            sel={sel}
            setSel={setSel}
            onOpen={onOpen}
            onTask={onTask}
            onRoble={onRoble}
            onFire={(id) => {
              setSel(null);
              onFire(id);
            }}
          />
        ),
      )}
    </div>
  );
}

/** Quien viene a pedir trabajo de cocinero, herrero…: se contrata en la barra. */
export function SeekerList({
  game,
  onHire,
  onReject,
  onBeds,
  onAd,
}: {
  game: GameState;
  onHire: (id: string) => void;
  /** Que se vaya de la barra (pregunta antes). */
  onReject?: (id: string) => void;
  /** Abre las obras con el dormitorio del servicio elegido (U11). */
  onBeds?: () => void;
  /** Poner un anuncio pidiendo un oficio, o quitarlo (`null`). */
  onAd?: (trade: Trade | null) => void;
}) {
  const full = game.seekers.length > 0 && game.workers.length >= workerCap(game);
  return (
    <section class="crew-group" aria-label={t('paneles.crewlist.trabajadores_que_piden_trabajo')}>
      <h3 class="crew-h">
        <span>{t('paneles.crewlist.trabajadores')}</span>
        <span class="row-sub">
          {t('paneles.crewlist.de_trabajadores', {
            length: game.workers.length,
            worker_cap: workerCap(game),
          })}
        </span>
      </h3>
      {/* U11: sin cama, un aviso para todos (no uno por persona) y adónde ir a arreglarlo. */}
      {full && (
        <BedNote
          text={
            game.mode === 'libre'
              ? t('paneles.crewlist.sin_cama_aviso')
              : t('trabajadores.error.basta')
          }
          action={game.mode === 'libre' ? t('paneles.crewlist.ampliar_servicio') : undefined}
          onAction={onBeds}
        />
      )}
      {game.seekers.map((w) => {
        const why = canHireWorker(game, w.id);
        return (
          <article key={w.id} class="row" {...help(t('ficha.crew.cita', { cita: w.quote }))}>
            <Face game={game} id={w.id} />
            <span class="row-info">
              <b>{w.name}</b>
              <span class="row-sub">
                {t('paneles.crewlist.mana', { oficio: TRADES[w.trade].name[w.sex], mana: w.skill })}{' '}
                <Icon name="coin" size={10} />
                {t('paneles.crewlist.sem', { salary: w.salary })}
              </span>
              {!full && <Why why={why} />}
            </span>
            <button
              class="btn btn-gold"
              {...apagado(why)}
              aria-label={t('paneles.crewlist.contratar_a_por_monedas', {
                nombre: w.name,
                paga: w.fee,
              })}
              onClick={() => onHire(w.id)}
            >
              {t('paneles.crewlist.contratar')} <Icon name="coin" size={12} />
              {w.fee}
            </button>
            {onReject && <RejectAsk name={w.name} onReject={() => onReject(w.id)} />}
          </article>
        );
      })}
      {!game.seekers.length && (
        <p class="panel-note">
          {game.mode === 'libre'
            ? t('paneles.crewlist.hoy_no_ha_venido')
            : t('paneles.crewlist.cuando_el_gremio_sea')}
        </p>
      )}
      {onAd && game.mode === 'libre' && <AdRow game={game} onAd={onAd} />}
    </section>
  );
}

/** «Cocinero o cocinera» (o uno solo si se dice igual). */
const tradeName = (tr: Trade, lower = false) => {
  const n = TRADES[tr].name;
  const x = t('trabajadores.anuncio.oficio', { m: n.m, f: n.f.toLowerCase(), igual: n.m === n.f });
  return lower ? x.toLowerCase() : x;
};

/**
 * El anuncio de la barra: pedir un oficio que falte (de las salas que hay). Puesto, dice qué se
 * busca y una X para quitarlo; se quita solo al contratar a alguien de ese oficio.
 */
function AdRow({ game, onAd }: { game: GameState; onAd: (trade: Trade | null) => void }) {
  const trades = adTrades(game);
  // Primero los oficios que aún no tiene nadie en casa.
  const lack = trades.filter((tr) => !game.workers.some((w) => w.trade === tr));
  const order = [...lack, ...trades.filter((tr) => !lack.includes(tr))];
  const [pick, setPick] = useState<Trade | ''>('');
  const ad = game.ad;
  if (!ad && !order.length) return null;
  return (
    <div class="cartel-fila" {...help(t('trabajadores.anuncio.ayuda'))}>
      <Icon name="pergamino" size={14} />
      {ad ? (
        <>
          <span class="cartel-texto">
            {t('trabajadores.anuncio.puesto', { oficio: tradeName(ad.trade, true), dia: ad.day })}
          </span>
          <button
            class="btn-icon"
            aria-label={t('trabajadores.anuncio.quitar')}
            title={t('trabajadores.anuncio.quitar')}
            onClick={() => onAd(null)}
          >
            <Icon name="close" size={12} />
          </button>
        </>
      ) : (
        <>
          <select
            class="cartel-oficio"
            aria-label={t('trabajadores.anuncio.elegir')}
            value={pick}
            onChange={(e) => setPick((e.target as HTMLSelectElement).value as Trade | '')}
          >
            <option value="">{t('trabajadores.anuncio.elegir')}</option>
            {order.map((tr) => (
              <option key={tr} value={tr}>
                {tradeName(tr)}
              </option>
            ))}
          </select>
          <button class="btn btn-wood" disabled={!pick} onClick={() => pick && onAd(pick)}>
            {t('trabajadores.anuncio.poner')}
          </button>
        </>
      )}
    </div>
  );
}

/** «No queda cama», una vez arriba de la lista, con el botón que lleva a hacer sitio (U11). */
export function BedNote({
  text,
  action,
  onAction,
}: {
  text: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <p class="bed-note" role="status">
      <Icon name="cama" size={14} />
      <span>{text}</span>
      {action && onAction && (
        <button class="btn btn-wood" onClick={onAction}>
          <Icon name="martillo" size={12} /> {action}
        </button>
      )}
    </p>
  );
}
