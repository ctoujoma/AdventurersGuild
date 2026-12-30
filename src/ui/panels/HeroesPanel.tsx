import type { ComponentChildren } from 'preact';
import { useCallback, useMemo, useRef, useState } from 'preact/hooks';
import { hpOf, isLight } from '../../core/health';
import { canHire, roster, salaries } from '../../core/game';
import type { GameState, Hero } from '../../core/model';
import type { ClassId } from '../../core/party';
import type { Task } from '../drop';
import { BedNote, CrewList, SeekerList } from './CrewList';
import type { Trade } from '../../data/workers';
import { crewAlerts, taskLabel } from '../crew';
import { moraleBand } from '../../core/party';
import { poderDe } from '../../core/fichaVista';
import { EtiquetaPoder } from '../EtiquetaPoder';
import { isBeta } from '../../core/motor/beta';
import { ctxOf } from '../fichaCombate';
import { beds } from '../../core/rooms';
import { CLASS_NAMES, MORALE_INFO, statusLabel } from '../../data/labels';
import { help } from '../HoldHelp';
import { gearHintText, upgradesFor } from '../gearHint';
import { apagado, Why } from '../Why';
import { Icon } from '../icons';
import { RejectAsk } from '../RejectAsk';
import { GestaEspera } from '../EligeGesta';
import { Portrait } from '../Portrait';
import { LifeBar } from '../LifeBar';
import { Luego } from '../Luego';
import { PorTandas } from '../PorTandas';
import { Tabs } from '../Tabs';
import { lookOf, marksOf, heroFrame } from '../view';
import { t, tx } from '../../textos';
import { EmptyNote } from '../EmptyNote';
import { SinArma } from '../armaVista';
import { GUARD_TIRED } from '../../core/balance';

/** Si la lista va por Poder (se recuerda al volver al panel). */
let porPoderAntes = false;

export type HeroFilter = 'todos' | 'candidatos' | 'trabajadores' | 'equipo';

interface Props {
  game: GameState;
  filter: HeroFilter;
  setFilter: (f: HeroFilter) => void;
  onOpen: (id: string) => void;
  onHire: (id: string) => void;
  onHireWorker: (id: string) => void;
  /** Que se vaya de la barra quien pide entrar o trabajo (pregunta antes). */
  onReject?: (id: string) => void;
  onFireWorker: (id: string) => void;
  /** El anuncio de la barra: pedir un oficio (o quitarlo, con `null`). */
  onAd?: (trade: Trade | null) => void;
  onTask: (who: string, task: Task) => void;
  /** Abre las obras con un dormitorio elegido (U11): el de los héroes o el del servicio. */
  onBeds?: (type: 'dormitorio' | 'servicio') => void;
  /** En Tareas, a quién elegir al abrir. */
  focus?: string | null;
  /** Abre El Roble (desde su cronista, en Tareas). */
  onRoble?: () => void;
  /** La pestaña Equipo: el arcón (lo monta `App`, con sus acciones). */
  equipo: ComponentChildren;
}

/**
 * Lo que más importa de un héroe, en etiquetas de color (caben dos o tres): si pide algo, si está
 * herido leve, su ánimo y, de guardia con la moral bajando, «Cansado» (toca rotarlo).
 */
function heroFlags(h: Hero): { text: string; cls: string }[] {
  const out: { text: string; cls: string }[] = [];
  if (h.status === 'muerto') return out;
  if (h.request)
    out.push({
      text:
        h.request === 'cache' ? t('paneles.heroes.pide_cache') : t('paneles.heroes.pide_aumento'),
      cls: 'request',
    });
  if (isLight(h) && h.status === 'ok')
    out.push({
      text: t('paneles.heroes.leve', { sexo: h.sex, pct: Math.round(hpOf(h) * 100) }),
      cls: 'herido',
    });
  const band = moraleBand(h.morale);
  if (band !== 'normal')
    out.push({ text: MORALE_INFO[band].label[h.sex].replace('.', ''), cls: band });
  else if (h.guard && h.status === 'ok' && h.morale < GUARD_TIRED)
    out.push({ text: t('paneles.heroes.cansado', { sexo: h.sex }), cls: 'cansado' });
  return out;
}

/**
 * Plantilla del gremio, candidatos que esperan en la barra, trabajadores de la casa y el equipo
 * (el arcón: el equipo es de los héroes).
 */
export function HeroesPanel({
  game,
  filter,
  setFilter,
  onOpen,
  onHire,
  onHireWorker,
  onReject,
  onFireWorker,
  onAd,
  onTask,
  onBeds,
  focus,
  onRoble,
  equipo,
}: Props) {
  const all = game.heroes.filter((h) => h.status !== 'muerto');
  // Filtro por clase (fila fina sobre la lista): solo con héroes de dos clases o más.
  const [cls, setCls] = useState<ClassId | null>(null);
  const classes = (Object.keys(CLASS_NAMES) as ClassId[])
    .map((c) => ({ c, n: all.filter((h) => h.cls === c).length }))
    .filter((x) => x.n > 0);
  const byClass = classes.length > 1 && cls && classes.some((x) => x.c === cls) ? cls : null;
  const [porPoder, setPorPoder] = useState(porPoderAntes);
  const orden = isBeta() && porPoder;
  // El Poder de cada uno: delante de su nombre, y para ordenar.
  const poder = useMemo(
    () =>
      new Map(
        isBeta() ? [...all, ...game.candidates].map((h) => [h.id, poderDe(h, ctxOf(game))]) : [],
      ),
    [game],
  );
  const clase = byClass ? all.filter((h) => h.cls === byClass) : all;
  const mine = orden ? [...clase].sort((a, b) => poder.get(b.id)! - poder.get(a.id)!) : clase;
  const cands = game.candidates;
  const cap = beds(game.building);
  const full = cands.length > 0 && roster(game).length >= cap;

  const abre = useRef(onOpen);
  abre.current = onOpen;

  const row = (h: Hero, candidate: boolean) => {
    const why = candidate ? canHire(game, h.id) : null;
    const flags = candidate ? [] : heroFlags(h);
    // Lo que hace: su tarea si está en casa («Entrena Fuerza»), o su estado si está fuera.
    const doing = candidate ? statusLabel(h, true) : taskLabel(game, h.id);
    const pill = h.status === 'ok' ? (h.guard ? 'guard' : 'ok') : h.status;
    // Equipo olvidado: hay algo mejor en el arcón para alguna de sus ranuras.
    const ups = candidate ? [] : upgradesFor(game, h);
    const gearHint = ups.length ? gearHintText(h.name.split(' ')[0]!, ups, h, game) : null;
    return (
      <article key={h.id} class="row">
        <button
          data-tut={`hero-${h.id}`}
          class="row-main"
          aria-label={t('paneles.heroes.de_nivel_ver_ficha', {
            nombre: h.name,
            clase: CLASS_NAMES[h.cls][h.sex],
            nivel: h.lvl,
            doing,
            hay_aviso: flags.length > 0,
            aviso: flags.map((f) => f.text).join('. '),
            hay_pista: !!gearHint,
            pista: gearHint ?? '',
          })}
          onClick={() => abre.current(h.id)}
        >
          <span class="row-face">
            <Portrait
              look={lookOf(h)}
              marks={marksOf(h)}
              frame={heroFrame(h)}
              scale={1}
              alive={false}
            />
            {!candidate && <SinArma hero={h} />}
            {!candidate && <GestaEspera hero={h} />}
            {!candidate &&
              (h.status === 'ok' || h.status === 'herido' || h.status === 'mision') && (
                <LifeBar hero={h} bare />
              )}
          </span>
          <span class="row-info" aria-hidden="true">
            <b>
              {poder.has(h.id) && <EtiquetaPoder n={poder.get(h.id)!} solo />}
              {h.name} {h.nick && <span class="nick">{tx(h.nick)}</span>}
              {gearHint && (
                <span class="gear-mark" {...help(gearHint)}>
                  <Icon name="cofre" size={10} />
                </span>
              )}
            </b>
            <span class="row-sub">
              {CLASS_NAMES[h.cls][h.sex]} · {h.lvl} · <Icon name="coin" size={10} />
              {t('paneles.heroes.sem', { salary: h.salary })}
            </span>
            {candidate && !full && <Why why={why} />}
          </span>
        </button>
        <div class="row-side">
          {!candidate && (
            <span class={`pill pill-${pill}`} aria-hidden="true">
              {doing}
            </span>
          )}
          {flags.length > 0 && (
            <span class="row-tags" aria-hidden="true">
              {flags.map((f) => (
                <span key={f.cls} class={`row-tag tag-${f.cls}`}>
                  {f.text}
                </span>
              ))}
            </span>
          )}
          {candidate && (
            <span class="hire-pair">
              <button
                class="btn btn-gold"
                data-tut="contratar"
                {...apagado(why)}
                title={why ? undefined : t('paneles.heroes.prima_de_fichaje', { paga: h.fee })}
                aria-label={t('paneles.heroes.contratar_a_por_monedas', {
                  nombre: h.name,
                  paga: h.fee,
                })}
                onClick={() => onHire(h.id)}
              >
                {t('paneles.crewlist.contratar')} <Icon name="coin" size={12} />
                {h.fee}
              </button>
              {onReject && <RejectAsk name={h.name} onReject={() => onReject(h.id)} />}
            </span>
          )}
        </div>
      </article>
    );
  };

  // Las filas no se rehacen mientras no cambie la partida: el reloj repinta el panel cuatro veces por
  // segundo, y abrir una ficha encima, otra.
  const fila = useCallback((i: number) => row(mine[i]!, false), [game, byClass, orden]);

  return (
    <>
      <Tabs
        label={t('paneles.heroes.heroes')}
        value={filter}
        onChange={setFilter}
        tabs={[
          {
            id: 'todos',
            label: t('paneles.heroes.heroes'),
            icon: 'heroe',
            count: roster(game).length,
            help: t('paneles.heroes.tus_heroes_quien_esta'),
          },
          {
            id: 'candidatos',
            label: t('paneles.heroes.barra'),
            icon: 'jarra',
            count: cands.length + game.seekers.length,
            help: t('paneles.heroes.buscan_trabajo_en_la'),
          },
          {
            id: 'trabajadores',
            label: t('paneles.heroes.tareas'),
            icon: 'martillo',
            alert: crewAlerts(game).length,
            help: t('paneles.heroes.quien_hace_que_en'),
          },
          {
            id: 'equipo',
            label: t('paneles.heroes.equipo'),
            icon: 'cofre',
            // Con tres cifras no cabría la palabra; las del arcón ya van dentro.
            ...(game.inventory.length < 100 ? { count: game.inventory.length } : {}),
            help: t('paneles.heroes.el_arcon_el_equipo'),
          },
        ]}
      />
      <Luego key={filter} ya={filter === 'todos' || filter === 'trabajadores'}>
        {() =>
          filter === 'equipo' ? (
            equipo
          ) : filter === 'trabajadores' ? (
            <CrewList
              game={game}
              onOpen={onOpen}
              onTask={onTask}
              onFire={onFireWorker}
              focus={focus}
              onRoble={onRoble}
            />
          ) : filter === 'todos' ? (
            <>
              {all.length > 1 && (
                <div class="cls-filter" role="group" aria-label={t('paneles.heroes.filtro_clase')}>
                  {isBeta() && (
                    <button
                      class="cls-chip cls-orden"
                      aria-pressed={orden}
                      aria-label={t('paneles.heroes.orden_poder')}
                      onClick={() => setPorPoder((porPoderAntes = !porPoder))}
                    >
                      {t('ficha.poder.nombre')} ↓
                    </button>
                  )}
                  <button class="cls-chip" aria-pressed={!byClass} onClick={() => setCls(null)}>
                    {t('paneles.heroes.filtro_todos', { n: all.length })}
                  </button>
                  {classes.length > 1 &&
                    classes.map(({ c, n }) => (
                      <button
                        key={c}
                        class={`cls-chip pf-${c}`}
                        aria-pressed={byClass === c}
                        onClick={() => setCls(byClass === c ? null : c)}
                      >
                        <i class="cls-dot" aria-hidden="true" />
                        {CLASS_NAMES[c].m} <small>{n}</small>
                      </button>
                    ))}
                </div>
              )}
              <PorTandas class="rows" n={mine.length} tanda={10} forma="hueco-fila">
                {fila}
              </PorTandas>
              {!mine.length && <EmptyNote text={t('paneles.heroes.no_te_queda_nadie')} />}
              {mine.length > 0 && (
                <p class="row-foot" {...help(t('paneles.heroes.los_salarios_se_pagan'))}>
                  <Icon name="cama" size={10} />{' '}
                  {t('paneles.heroes.de_camas', { length: roster(game).length, cabe: cap })}{' '}
                  <Icon name="coin" size={10} />{' '}
                  {t('paneles.heroes.salarios_por_semana', { salaries: salaries(game) })}
                </p>
              )}
            </>
          ) : (
            <>
              <section class="crew-group" aria-label={t('paneles.heroes.heroes_que_buscan_gremio')}>
                <h3 class="crew-h">
                  <span>{t('paneles.heroes.heroes')}</span>
                  <span class="row-sub">
                    {t('paneles.heroes.de_camas_2', { length: roster(game).length, cabe: cap })}
                  </span>
                </h3>
                {full && (
                  <BedNote
                    text={t('partida.error.sin_sitio')}
                    action={t('paneles.heroes.ampliar_dormitorios')}
                    onAction={onBeds && (() => onBeds('dormitorio'))}
                  />
                )}
                <div class="rows">{cands.map((h) => row(h, true))}</div>
                {!cands.length && <EmptyNote text={t('paneles.heroes.hoy_no_hay_ningun')} />}
              </section>
              <SeekerList
                game={game}
                onHire={onHireWorker}
                onReject={onReject}
                onBeds={onBeds && (() => onBeds('servicio'))}
                onAd={onAd}
              />
            </>
          )
        }
      </Luego>
    </>
  );
}
