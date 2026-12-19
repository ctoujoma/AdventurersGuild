import { useEffect, useMemo, useState } from 'preact/hooks';
import { beds, laxly, stairCost } from '../core/rooms';
import { vetsWithoutWing } from '../core/beds';
import { roster } from '../core/game';
import type { GameState } from '../core/model';
import { GARDEN_PIECES, type GardenPieceId } from '../data/custom';
import { ROOMS, type RoomType } from '../data/rooms';
import { buildChoice, pickTitle, targetsFor, whyNoSpot } from '../world/rooms/works';
import { audio } from '../audio/audio';
import { help } from './HoldHelp';
import { apagado } from './Why';
import { Icon, type IconName } from './icons';
import { NO_GOLD, type Works } from './works';
import { MINI } from './miniaturas';
import { t } from '../textos';

interface Props {
  works: Works;
  /** La lista de obras y salas del gremio (pestaña «Obras»). */
  onMore: () => void;
  /** Sin el catálogo (el tutorial de obras no lo usa: más escena y sitio para la nota). */
  bare?: boolean;
}

/** Pestañas de la cinta, con sus salas (lo que más se construye, primero) y su icono. */
const TABS: { name: string; icon: IconName; rooms: RoomType[] }[] = [
  {
    name: t('barra.worksbar.gente'),
    icon: 'cama',
    rooms: ['dormitorio', 'servicio', 'enfermeria', 'capilla', 'veteranos'],
  },
  { name: t('barra.worksbar.comida'), icon: 'olla', rooms: ['cocina', 'bodega', 'despensa'] },
  { name: t('barra.worksbar.entreno'), icon: 'espadas', rooms: ['armas', 'tiro', 'biblioteca'] },
  {
    name: t('barra.worksbar.defensa'),
    icon: 'escudo',
    rooms: ['armeria', 'torre', 'tesoro', 'recibidor'],
  },
  {
    name: t('barra.worksbar.talleres'),
    icon: 'yunque',
    rooms: ['forja', 'sastreria', 'alquimia', 'pintor'],
  },
  // La última es la del gremio (con la escalera).
  { name: t('barra.worksbar.gremio'), icon: 'jarra', rooms: ['salon', 'mapas', 'almacen'] },
];

const ICON: Record<RoomType, IconName> = {
  dormitorio: 'cama',
  servicio: 'cama',
  veteranos: 'star',
  enfermeria: 'cruz',
  capilla: 'vela',
  cocina: 'olla',
  bodega: 'barril',
  despensa: 'pan',
  armas: 'espadas',
  tiro: 'diana',
  biblioteca: 'libro',
  armeria: 'escudo',
  forja: 'yunque',
  torre: 'torre',
  tesoro: 'cofre',
  recibidor: 'puerta',
  salon: 'jarra',
  mapas: 'mapa',
  sastreria: 'banderin',
  alquimia: 'vela',
  pintor: 'brocha',
  almacen: 'cofre',
};

/** El último filtro de la hoja (-1: todas); la hoja se rehace al volver de elegir sitio. */
let lastTab = -1;

/** Las piezas del jardín y el claustro, con su icono (gratis de momento). */
const GARDEN_TILES: [GardenPieceId | 'claustro', string, IconName][] = [
  ...(Object.keys(GARDEN_PIECES) as GardenPieceId[]).map(
    (k) => [k, GARDEN_PIECES[k], k] as [GardenPieceId, string, IconName],
  ),
  ['claustro', t('barra.worksbar.claustro'), 'claustro'],
];

/** U15: lo que pide la partida ahora (faltan camas, hay heridos sin enfermería…). */
function needed(s: GameState): Set<RoomType> {
  const out = new Set<RoomType>();
  if (roster(s).length >= beds(s.building)) out.add('dormitorio');
  const has = (t: RoomType) => s.building.rooms.some((r) => r.type === t && r.level > 0);
  if (!has('enfermeria') && s.heroes.some((h) => h.status === 'herido')) out.add('enfermeria');
  if (vetsWithoutWing(s).length) out.add('veteranos');
  return out;
}

/**
 * U15, construir: una hoja con la lista de salas (no una fila de tarjetas). Cada una dice qué
 * hace en una línea y su precio; «Hace falta» marca lo que pide la partida; lo que no se puede,
 * apagado y con el motivo. Filtros arriba, «Todas» por defecto.
 */
function BuildSheet({ works: w }: { works: Works }) {
  const b = w.view.building;
  // Al volver de elegir sitio, el mismo filtro; si se llega eligiendo algo del jardín (desde
  // Adornos), el suyo.
  const [tab, pickTab] = useState(
    w.pick?.kind === 'garden'
      ? TABS.length
      : w.gardenOpen
        ? lastTab
        : Math.min(lastTab, TABS.length - 1),
  );
  const setTab = (i: number) => {
    lastTab = i;
    pickTab(i);
  };
  const garden = w.gardenOpen && tab === TABS.length;
  const need = useMemo(() => needed(w.view), [w.view]);
  const items = useMemo(
    () =>
      laxly(() =>
        (tab === -1 ? TABS.flatMap((x) => x.rooms) : (TABS[tab]?.rooms ?? []))
          // Las únicas que ya están no salen: se amplían tocándolas en la escena.
          .filter((t) => !(ROOMS[t].unique && b.rooms.some((r) => r.type === t)))
          .map((t) => {
            // Solo se pregunta si hay algún sitio (no se calculan todos: pesaba en el móvil).
            const { ok, cost } = buildChoice(w.view, t);
            const have = b.rooms.filter((r) => r.type === t).length;
            return {
              t,
              spots: ok,
              have,
              cost,
              why: ok ? '' : whyNoSpot(w.view, t),
              need: need.has(t) && ok,
            };
          }),
      )
        // Lo que hace falta, primero; lo que no se puede, al final.
        .sort((a, b) => Number(b.need) - Number(a.need) || Number(!a.spots) - Number(!b.spots)),
    [w.view, tab, need],
  );
  const stairs = useMemo(() => laxly(() => targetsFor(w.view, { kind: 'stair' })).length, [w.view]);
  const filters: { name: string; icon?: IconName }[] = [
    { name: t('barra.worksbar.todas') },
    ...TABS,
    ...(w.gardenOpen ? [{ name: t('barra.worksbar.jardin'), icon: 'arbol' as IconName }] : []),
  ];
  return (
    <div class="works-sheet">
      <div class="works-filters" role="tablist" aria-label={t('barra.worksbar.construir')}>
        {filters.map((x, i) => (
          <button
            key={x.name}
            role="tab"
            aria-selected={i - 1 === tab}
            class={`works-filter ${i - 1 === tab ? 'is-on' : ''}`}
            onClick={() => setTab(i - 1)}
          >
            {x.icon && <Icon name={x.icon} size={12} />}
            {x.name}
          </button>
        ))}
      </div>
      {/* La tira: una tarjeta por obra, con la sala en pequeño (sacada de la escena), su nombre
          y su precio; lo que hace, al mantenerla pulsada. */}
      <div class="works-list works-strip" onWheel={sideways}>
        {garden &&
          GARDEN_TILES.map(([k, name, icon]) => (
            <Card
              key={k}
              icon={icon}
              name={name}
              on={w.pick?.kind === 'garden' && w.pick.piece === k}
              cost={t('barra.worksbar.gratis_2')}
              label={t('barra.worksbar.gratis', { nombre: name })}
              about={
                k === 'claustro'
                  ? t('barra.worksbar.soportales_con_arcos_pegados')
                  : t('barra.worksbar.toca_un_trozo_del')
              }
              onClick={() => {
                lastTab = TABS.length;
                w.startPick({ kind: 'garden', piece: k });
              }}
            />
          ))}
        {!garden &&
          items.map(({ t: type, spots, have, cost, why, need: wanted }) => (
            <Card
              key={type}
              icon={ICON[type]}
              thumb={MINI[type]}
              name={ROOMS[type].name}
              off={!spots}
              need={wanted}
              // Única (solo se hace una) o cuántas hay ya de las que se repiten.
              tag={
                ROOMS[type].unique
                  ? t('barra.worksbar.unica')
                  : have > 0
                    ? t('barra.worksbar.tienes', { n: have })
                    : undefined
              }
              cost={spots ? cost : null}
              label={`${t('barra.worksbar.construir')} ${ROOMS[type].name}: ${cost}`}
              about={spots ? ROOMS[type].desc : why}
              onClick={() => {
                // Sin sitio, se dice por qué (el rango, falta excavar…).
                if (!spots) {
                  w.toast(why);
                  audio.play('deselect');
                } else w.startPick({ kind: 'build', type });
              }}
            />
          ))}
        {!garden && !items.length && tab !== TABS.length - 1 && (
          <p class="works-empty">{t('barra.worksbar.ya_las_tienes')}</p>
        )}
        {!garden && (tab === -1 || tab === TABS.length - 1) && (
          <Card
            icon="escalera"
            name={t('barra.worksbar.escalera')}
            off={!stairs}
            cost={stairCost(b)}
            label={t('barra.worksbar.tramo_de_escalera_por', { stair_cost: stairCost(b) })}
            about={t('barra.worksbar.un_tramo_une_una')}
            onClick={() => stairs && w.startPick({ kind: 'stair' })}
          />
        )}
      </div>
    </div>
  );
}

/** Con la rueda del ratón, la tira corre de lado. */
function sideways(e: WheelEvent) {
  const el = e.currentTarget as HTMLElement;
  if (!e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  if (el.scrollWidth <= el.clientWidth) return;
  el.scrollLeft += e.deltaY;
  e.preventDefault();
}

/**
 * Una tarjeta de la tira: la miniatura de la sala (o su icono, si no la hay), el nombre, el
 * precio y una etiqueta («Única», «Tienes 2»). Lo que hace (o por qué no se puede), al mantenerla
 * pulsada o al pasar el ratón.
 */
function Card(p: {
  icon: IconName;
  thumb?: string;
  name: string;
  tag?: string;
  need?: boolean;
  off?: boolean;
  on?: boolean;
  /** El precio (número), un texto («Gratis») o null si no se puede (candado). */
  cost: number | string | null;
  label: string;
  about: string;
  onClick: () => void;
}) {
  return (
    <button
      class={`works-card ${p.off ? 'is-off' : ''} ${p.on ? 'is-on' : ''} ${p.need ? 'is-needed' : ''}`}
      aria-disabled={p.off}
      aria-label={`${p.label}. ${p.about}`}
      {...help(p.about)}
      onClick={p.onClick}
    >
      <span class="works-card-pic">
        {p.thumb ? (
          <img src={p.thumb} alt="" width={110} height={90} draggable={false} />
        ) : (
          <Icon name={p.icon} size={36} />
        )}
        {p.need && <em class="works-need">{t('barra.worksbar.hace_falta')}</em>}
      </span>
      <b class="works-card-name">{p.name}</b>
      <span class="works-card-foot">
        <span class="works-row-cost">
          {p.cost === null ? (
            <Icon name="candado" size={12} />
          ) : typeof p.cost === 'number' ? (
            <>
              <Icon name="coin" size={10} /> {p.cost}
            </>
          ) : (
            p.cost
          )}
        </span>
        {p.tag && <em class="works-tag">{p.tag}</em>}
      </span>
    </button>
  );
}

/**
 * Una sala del cajón: al tocarla se eligen sus sitios; al arrastrarla, su silueta va con el dedo
 * por la escena y se coloca donde se suelte (si es una casilla buena). Se escucha en la ventana:
 * el cajón se esconde en cuanto se empieza a elegir sitio.
 */
function dragOut(w: Works, id: string, e: PointerEvent) {
  if (e.button > 0) return;
  const x0 = e.clientX;
  const y0 = e.clientY;
  let moved = false;
  const move = (m: PointerEvent) => {
    if (m.pointerId !== e.pointerId) return;
    if (!moved && Math.hypot(m.clientX - x0, m.clientY - y0) > 8) {
      moved = true;
      w.startPick({ kind: 'move', id });
    }
    if (moved) w.carry(id, m.clientX, m.clientY);
  };
  const up = (u: PointerEvent) => {
    if (u.pointerId !== e.pointerId) return;
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
    if (!moved) return w.startPick({ kind: 'move', id });
    if (u.type === 'pointercancel' || !w.dropAt(u.clientX, u.clientY)) {
      w.carry(null);
      w.cancelPick();
    }
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
}

/**
 * U15: lo apuntado, solo cuando hay algo («Apuntado: 2 obras · 300», «Deshacer» y «Pagar 300»);
 * sin nada, qué hacer y la salida. «Salas» abre la lista del gremio por plantas.
 */
function WorksFoot({ works: w, onMore }: Props) {
  const n = w.steps.length;
  const [leaving, setLeaving] = useState(false);
  useEffect(() => setLeaving(false), [n]);
  return (
    <div class="works-foot">
      <div class="works-foot-head">
        <span class="worksbar-text ribbon-text">
          {n ? (
            <>
              {t('barra.worksbar.apuntado', { n })}
              {' · '}
              {w.planCost < 0 ? (
                <>
                  {t('barra.worksbar.recuperas')} <Icon name="coin" size={10} /> {-w.planCost}
                </>
              ) : (
                <>
                  <Icon name="coin" size={10} /> {w.planCost}
                </>
              )}
            </>
          ) : w.selected ? (
            t('barra.worksbar.cambia_la_sala')
          ) : (
            t('barra.worksbar.elige_una_sala_abajo')
          )}
          {w.issue && (
            <span class="worksbar-issue">
              {w.issue}
              {w.issue.startsWith(NO_GOLD) && <> {t('barra.worksbar.guardalo_para_luego_con')}</>}
            </span>
          )}
        </span>
        {/* Al preguntar si se sale, solo guardar o descartar (en el móvil no caben tres). */}
        {!leaving && (
          <button
            class="btn btn-wood"
            {...help(t('barra.worksbar.lista_de_salas_todas'))}
            onClick={onMore}
          >
            <Icon name="lista" size={14} /> {t('barra.worksbar.salas')}
          </button>
        )}
        {leaving && (
          <button
            class="btn btn-wood ribbon-keep"
            aria-label={t('barra.worksbar.guardar_el_borrador_para')}
            {...help(t('barra.worksbar.guarda_lo_apuntado_sin'))}
            onClick={w.keep}
          >
            {t('barra.worksbar.guardar')}
          </button>
        )}
        <button
          class={`btn ${leaving ? 'btn-red' : 'btn-wood'} ribbon-exit`}
          aria-label={
            leaving
              ? t('barra.worksbar.descartar_las_obras_y')
              : t('barra.worksbar.salir_del_modo_obras')
          }
          onClick={() => {
            // Con obras apuntadas, el primer toque pregunta (guardar o descartar).
            if (!n || leaving) w.discard();
            else setLeaving(true);
          }}
        >
          {leaving ? t('barra.worksbar.descartar') : <Icon name="close" size={14} />}
        </button>
      </div>
      {/* El cajón: salas sacadas mientras se recoloca; se tocan para volver a ponerlas. */}
      {!!w.view.building.stash?.length && (
        <div class="works-stash" role="group" aria-label={t('barra.worksbar.cajon')}>
          <b class="works-stash-name">{t('barra.worksbar.cajon')}</b>
          {w.view.building.stash.map((r) => (
            <span key={r.id} class="works-stash-item">
              <button
                class="btn btn-wood"
                aria-label={t('barra.worksbar.colocar', { sala: ROOMS[r.type].name })}
                data-tut={`cajon-${r.type}`}
                onPointerDown={(e) => dragOut(w, r.id, e)}
              >
                <Icon name={ICON[r.type]} size={14} /> {ROOMS[r.type].name}
              </button>
              {!ROOMS[r.type].keep && (
                <button
                  class="btn-icon"
                  aria-label={t('barra.worksbar.tirar_del_cajon', { sala: ROOMS[r.type].name })}
                  onClick={() => w.work({ type: 'demolish', id: r.id })}
                >
                  <Icon name="papelera" size={12} />
                </button>
              )}
            </span>
          ))}
        </div>
      )}
      {n > 0 && (
        <div class="works-foot-row">
          <button class="btn btn-wood" onClick={w.undo}>
            <Icon name="deshacer" size={14} /> {t('barra.worksbar.deshacer')}
          </button>
          <button
            class="btn btn-gold ribbon-pay"
            data-tut="pagar"
            {...apagado(w.issue)}
            aria-label={
              w.planCost >= 0
                ? t('barra.worksbar.pagar_las_obras_monedas', { plan_cost: w.planCost })
                : t('barra.worksbar.pagar_las_obras_recuperas', { oro: -w.planCost })
            }
            onClick={w.pay}
          >
            <Icon name="coin" size={14} />{' '}
            {t('barra.worksbar.pagar_oro', { oro: Math.abs(w.planCost) })}
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Barra de abajo del modo obras: la cinta de salas y lo que lleva el borrador; mientras se elige
 * sitio para una obra de la cinta (o a dónde mover una sala), qué se está eligiendo y «Volver».
 */
export function WorksBar({ works: w, onMore, bare }: Props) {
  if (!w.planning) return null;
  // U15, colocar: la hoja se baja y queda qué se coloca y «Cancelar»; los huecos, en verde.
  if (w.pick) {
    // Al mover una sala de la escena, el cajón: se suelta ahí o se toca.
    const p = w.pick;
    const r = p.kind === 'move' ? w.view.building.rooms.find((x) => x.id === p.id) : undefined;
    return (
      <div class="daybar worksbar works-place" role="status">
        <span class="worksbar-text">{pickTitle(w.view, w.pick)}</span>
        {r && !ROOMS[r.type].fixed && (
          <button
            class="btn btn-wood works-to-stash"
            onClick={() => {
              w.cancelPick();
              w.work({ type: 'stash', id: r.id });
            }}
          >
            <Icon name="cofre" size={14} /> {t('barra.roommenu.al_cajon')}
          </button>
        )}
        <button class="btn btn-wood" onClick={w.cancelPick}>
          {t('barra.worksbar.cancelar')}
        </button>
      </div>
    );
  }
  // Con una sala elegida, su tarjeta manda: sin el catálogo debajo (solo lo apuntado).
  return (
    <div class="worksbar ribbon" role="toolbar" aria-label={t('barra.worksbar.modo_obras')}>
      {!w.selected && !bare && <BuildSheet works={w} />}
      <WorksFoot works={w} onMore={onMore} />
    </div>
  );
}
