import { createPortal } from 'preact/compat';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { beds, laxly, stairCost } from '../core/rooms';
import { vetsWithoutWing } from '../core/beds';
import { roster } from '../core/game';
import type { GameState } from '../core/model';
import {
  GARDEN_EDGES,
  GARDEN_GROUNDS,
  GARDEN_PIECES,
  type GardenEdgeId,
  type GardenGroundId,
  type GardenLook,
  type GardenPieceId,
} from '../data/custom';
import { ROOMS, type RoomType } from '../data/rooms';
import { buildChoice, pickTitle, targetsFor, whyNoSpot } from '../world/rooms/works';
import { audio } from '../audio/audio';
import { help } from './HoldHelp';
import { apagado } from './Why';
import { Icon, type IconName } from './icons';
import { NO_GOLD, type Works } from './works';
import { MINI } from './miniaturas';
import { edgeThumb, gardenThumb, groundThumb } from './miniJardin';
import { customOf } from '../core/custom';
import { cloisterParts } from '../world/rooms/jardin';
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
  roble: 'bosque',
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

/** Todo el jardín se arregla aquí, en tres apartados. */
const GARDEN_PARTS = [
  { id: 'piezas', name: t('barra.worksbar.jardin_piezas'), icon: 'arbol' },
  { id: 'suelo', name: t('barra.worksbar.jardin_suelo'), icon: 'losas' },
  { id: 'borde', name: t('barra.worksbar.jardin_borde'), icon: 'seto' },
] as const satisfies readonly { id: string; name: string; icon: IconName }[];
type GardenPart = (typeof GARDEN_PARTS)[number]['id'];
let lastPart: GardenPart = 'piezas';

/** La próxima vez que se abra la hoja, por el jardín (desde Adornos). */
export function openAtGarden() {
  lastTab = TABS.length;
  lastPart = 'piezas';
}

/** El suelo, o el borde con sus faroles: tarjetas que se ponen al tocarlas. */
function GardenCards({
  works: w,
  part,
  onTip,
}: {
  works: Works;
  part: 'suelo' | 'borde';
  onTip: (tip: Tip | null) => void;
}) {
  const look = customOf(w.view).garden ?? {};
  const free = t('barra.worksbar.gratis_2');
  const card = (
    key: string,
    icon: IconName,
    name: string,
    on: boolean,
    patch: GardenLook,
    about: string,
    thumb?: string,
  ) => (
    <Card
      key={key}
      icon={icon}
      thumb={thumb}
      name={name}
      on={on}
      tag={on ? t('barra.worksbar.puesto') : undefined}
      cost={free}
      label={t('barra.worksbar.gratis', { nombre: name })}
      about={about}
      onTip={onTip}
      onClick={() => w.garden(patch)}
    />
  );
  if (part === 'suelo')
    return (
      <>
        {(Object.keys(GARDEN_GROUNDS) as GardenGroundId[]).map((k) =>
          card(
            k,
            k,
            GARDEN_GROUNDS[k],
            (look.ground ?? 'hierba') === k,
            { ground: k },
            t('barra.worksbar.suelo_ayuda'),
            groundThumb(k),
          ),
        )}
      </>
    );
  return (
    <>
      {card(
        'nada',
        'close',
        t('barra.worksbar.sin_borde'),
        !look.edge,
        { edge: undefined },
        t('barra.worksbar.borde_ayuda'),
        edgeThumb('nada'),
      )}
      {(Object.keys(GARDEN_EDGES) as GardenEdgeId[]).map((k) =>
        card(
          k,
          k === 'flores' ? 'macizo' : k,
          GARDEN_EDGES[k],
          look.edge === k,
          { edge: k },
          t('barra.worksbar.borde_ayuda'),
          edgeThumb(k),
        ),
      )}
      {card(
        'faroles',
        'farol',
        t('barra.worksbar.faroles'),
        !!look.lamps,
        { lamps: !look.lamps },
        t('barra.worksbar.faroles_ayuda'),
        edgeThumb('faroles'),
      )}
    </>
  );
}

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
  const [part, pickPart] = useState<GardenPart>(w.pick?.kind === 'garden' ? 'piezas' : lastPart);
  const pieces = garden && part === 'piezas';
  // Al abrirse por un filtro que no cabe (el jardín, el último), que se vea cuál es.
  const filterRow = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = filterRow.current;
    const on = row?.querySelector<HTMLElement>('.is-on');
    if (row && on) row.scrollLeft = on.offsetLeft - row.offsetLeft - row.clientWidth / 3;
  }, []);
  // Si hay algo puesto en el jardín (para ofrecer quitarlo).
  const look = customOf(w.view).garden;
  const cl = cloisterParts(look?.cloister);
  const placed = !!look?.slots?.some(Boolean) || cl.edificio > 0 || cl.anexo > 0;
  const [tip, setTip] = useState<Tip | null>(null);
  const need = useMemo(() => needed(w.view), [w.view]);
  const items = useMemo(
    () =>
      laxly(() =>
        (tab === -1 ? TABS.flatMap((x) => x.rooms) : (TABS[tab]?.rooms ?? [])).map((type) => {
          const have =
            b.rooms.filter((r) => r.type === type).length +
            (b.stash ?? []).filter((r) => r.type === type).length;
          // Las únicas que ya están salen igual, apagadas: así se ve que existen y por qué no.
          const owned = !!ROOMS[type].unique && have > 0;
          // Solo se pregunta si hay algún sitio (no se calculan todos: pesaba en el móvil).
          const { ok, cost } = owned ? { ok: false, cost: 0 } : buildChoice(w.view, type);
          return {
            t: type,
            spots: ok,
            have,
            owned,
            cost,
            why: owned ? t('barra.worksbar.ya_la_tienes_toca') : ok ? '' : whyNoSpot(w.view, type),
            need: need.has(type) && ok,
          };
        }),
      )
        // Lo que hace falta, primero; lo que no se puede, después; las que ya tienes, al final.
        .sort(
          (a, b) =>
            Number(a.owned) - Number(b.owned) ||
            Number(b.need) - Number(a.need) ||
            Number(!a.spots) - Number(!b.spots),
        ),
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
      <div
        ref={filterRow}
        class="works-filters"
        role="tablist"
        aria-label={t('barra.worksbar.construir')}
      >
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
      {/* El jardín, en sus apartados; y dónde está lo demás de fuera, para no buscarlo aquí. */}
      {garden && (
        <div
          class="works-filters works-parts"
          role="tablist"
          aria-label={t('barra.worksbar.jardin')}
        >
          {GARDEN_PARTS.map((x) => (
            <button
              key={x.id}
              role="tab"
              aria-selected={x.id === part}
              class={`works-filter ${x.id === part ? 'is-on' : ''}`}
              onClick={() => {
                lastPart = x.id;
                pickPart(x.id);
                setTip(null);
              }}
            >
              <Icon name={x.icon} size={12} />
              {x.name}
            </button>
          ))}
          <span class="works-elsewhere">{t('barra.worksbar.fachada_en_adornos')}</span>
        </div>
      )}
      {/* La tira: una tarjeta por obra, con la sala en pequeño (sacada de la escena), su nombre
          y su precio; lo que hace, al mantenerla pulsada. */}
      {/* Fuera de la cinta (en el cuerpo de la página): dentro, «fixed» iría con ella. */}
      {tip &&
        createPortal(
          <div
            class="works-tip"
            role="tooltip"
            style={{
              left: `${Math.max(110, Math.min(innerWidth - 110, tip.x))}px`,
              top: `${tip.y - 8}px`,
            }}
          >
            <b>{tip.title}</b>
            {tip.text}
          </div>,
          document.body,
        )}
      {/* Con otra clave en cada apartado, la tira empieza siempre por el principio. */}
      <div
        key={garden ? part : tab}
        class="works-list works-strip"
        onWheel={sideways}
        onScroll={() => setTip(null)}
      >
        {garden && part !== 'piezas' && <GardenCards works={w} part={part} onTip={setTip} />}
        {pieces &&
          GARDEN_TILES.map(([k, name, icon]) => (
            <Card
              key={k}
              icon={icon}
              thumb={gardenThumb(k)}
              name={name}
              on={w.pick?.kind === 'garden' && w.pick.piece === k}
              cost={t('barra.worksbar.gratis_2')}
              label={t('barra.worksbar.gratis', { nombre: name })}
              about={
                k === 'claustro'
                  ? t('barra.worksbar.soportales_con_arcos_pegados')
                  : t('barra.worksbar.toca_un_trozo_del')
              }
              onTip={setTip}
              onClick={() => {
                lastTab = TABS.length;
                w.startPick({ kind: 'garden', piece: k });
              }}
            />
          ))}
        {/* Quitar lo puesto: marca solo lo que hay (piezas y la planta de arriba del claustro). */}
        {pieces && placed && (
          <Card
            icon="papelera"
            name={t('barra.worksbar.quitar_del_jardin')}
            cost={t('barra.worksbar.gratis_2')}
            label={t('barra.worksbar.quitar_del_jardin')}
            about={t('barra.worksbar.quitar_del_jardin_ayuda')}
            on={w.pick?.kind === 'garden' && w.pick.piece === 'quitar'}
            onTip={setTip}
            onClick={() => {
              lastTab = TABS.length;
              w.startPick({ kind: 'garden', piece: 'quitar' });
            }}
          />
        )}
        {!garden &&
          items.map(({ t: type, spots, have, owned, cost, why, need: wanted }) => (
            <Card
              key={type}
              icon={ICON[type]}
              thumb={MINI[type]}
              name={ROOMS[type].name}
              off={!spots}
              need={wanted}
              // Ya la tienes (única y puesta), única (solo se hace una) o cuántas hay ya.
              tag={
                owned
                  ? t('barra.worksbar.ya_la_tienes')
                  : ROOMS[type].unique
                    ? t('barra.worksbar.unica')
                    : have > 0
                      ? t('barra.worksbar.tienes', { n: have })
                      : undefined
              }
              cost={spots ? cost : null}
              label={`${t('barra.worksbar.construir')} ${ROOMS[type].name}: ${cost}`}
              about={spots ? ROOMS[type].desc : why}
              onTip={setTip}
              onDrag={spots ? (e) => dragCard(w, type, MINI[type], e) : undefined}
              onClick={() => {
                setTip(null);
                // Sin sitio, se dice por qué (el rango, falta excavar…).
                if (!spots) {
                  w.toast(why);
                  audio.play('deselect');
                  return;
                }
                // Con el dedo, lo que hace (en el ordenador ya sale al pasar el ratón) y, las
                // primeras veces, que también se puede arrastrar.
                if (touched)
                  w.toast(
                    dragHints++ < 3
                      ? t('barra.worksbar.desc_y_arrastra', { desc: ROOMS[type].desc })
                      : ROOMS[type].desc,
                  );
                w.startPick({ kind: 'build', type });
              }}
            />
          ))}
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
  /** Al arrastrarla hacia la escena (solo las que se pueden construir). */
  onDrag?: (e: PointerEvent) => void;
  /** Con el ratón encima: la etiqueta con lo que hace (null al salir). */
  onTip?: (tip: Tip | null) => void;
}) {
  return (
    <button
      class={`works-card ${p.off ? 'is-off' : ''} ${p.on ? 'is-on' : ''} ${p.need ? 'is-needed' : ''}`}
      aria-disabled={p.off}
      aria-label={`${p.label}. ${p.about}`}
      data-help={p.about}
      onClick={p.onClick}
      onPointerDown={(e) => p.onDrag?.(e)}
      onPointerEnter={(e) => {
        if (e.pointerType !== 'mouse' || !p.onTip) return;
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        p.onTip({ title: p.name, text: p.about, x: r.left + r.width / 2, y: r.top });
      }}
      onPointerLeave={(e) => e.pointerType === 'mouse' && p.onTip?.(null)}
    >
      <span class="works-card-pic">
        {p.thumb ? (
          <img src={p.thumb} alt="" width={110} height={90} draggable={false} />
        ) : (
          <Icon name={p.icon} size={36} />
        )}
        {/* El icono de la sala en la esquina: se reconoce de un vistazo. */}
        {p.thumb && (
          <span class="works-card-ico" aria-hidden="true">
            <Icon name={p.icon} size={12} />
          </span>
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

/** La etiqueta de una tarjeta con el ratón encima (en la página: centro y borde de arriba). */
interface Tip {
  title: string;
  text: string;
  x: number;
  y: number;
}

/** Si el último toque en una tarjeta fue con el dedo (para decir lo que hace en un aviso). */
let touched = false;
/** Veces que se ha dicho que las tarjetas se arrastran (solo las primeras). */
let dragHints = 0;

/**
 * Arrastrar una tarjeta de la tira a la escena: hacia arriba (de lado, la tira corre), su
 * miniatura va con el dedo, se ven los huecos y se construye donde se suelte. Si no cae en un
 * hueco, se queda eligiendo (se toca uno).
 */
function dragCard(w: Works, type: RoomType, thumb: string | undefined, e: PointerEvent) {
  touched = e.pointerType !== 'mouse';
  if (e.button > 0) return;
  const x0 = e.clientX;
  const y0 = e.clientY;
  let ghost: HTMLElement | null = null;
  const place = (m: PointerEvent) => {
    if (ghost) ghost.style.transform = `translate(${m.clientX}px, ${m.clientY}px)`;
  };
  const move = (m: PointerEvent) => {
    if (m.pointerId !== e.pointerId) return;
    const dx = m.clientX - x0;
    const dy = m.clientY - y0;
    if (!ghost && dy < -12 && Math.abs(dy) > Math.abs(dx)) {
      ghost = document.createElement('div');
      ghost.className = 'works-ghost';
      if (thumb) {
        const img = document.createElement('img');
        img.src = thumb;
        img.alt = '';
        ghost.append(img);
      } else ghost.textContent = ROOMS[type].name;
      document.body.append(ghost);
      w.startPick({ kind: 'build', type });
      audio.play('select', 0.6);
    }
    place(m);
  };
  const up = (u: PointerEvent) => {
    if (u.pointerId !== e.pointerId) return;
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
    if (!ghost) return;
    ghost.remove();
    // Que el toque que suelta no cuente también como clic en lo de debajo.
    const eat = (c: Event) => {
      c.stopPropagation();
      c.preventDefault();
    };
    window.addEventListener('click', eat, { capture: true, once: true });
    setTimeout(() => window.removeEventListener('click', eat, true), 400);
    if (u.type !== 'pointercancel') w.dropAt(u.clientX, u.clientY);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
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
    return (
      <div class="daybar worksbar works-place" role="status">
        <span class="worksbar-text">{pickTitle(w.view, w.pick)}</span>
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

/**
 * El cajón, en un lateral de la escena: una pestaña con cuántas salas guarda que abre el panel
 * con sus tarjetas (se tocan o se arrastran a la escena; las que se pueden tirar, con su papelera).
 * Al mover una sala de la escena (o arrastrarla) se abre solo con un hueco para soltarla ahí.
 */
export function WorksDrawer({ works: w, bare }: { works: Works; bare?: boolean }) {
  const stash = w.view.building.stash ?? [];
  const [open, setOpen] = useState(false);
  const p = w.pick;
  const moving =
    p?.kind === 'move' && w.view.building.rooms.some((r) => r.id === p.id && !ROOMS[r.type].fixed)
      ? p.id
      : null;
  const out = p?.kind === 'move' && stash.some((r) => r.id === p.id);
  // En el tutorial de obras, con algo dentro, se ve siempre (la nota señala lo que hay).
  const shown = !out && !moving && (open || (!!bare && stash.length > 0 && !p));
  // La pestaña da un saltito cuando entra algo (la sala vuela hacia ella).
  const [bump, setBump] = useState(0);
  const had = useRef(stash.length);
  useEffect(() => {
    if (stash.length > had.current) setBump((b) => b + 1);
    had.current = stash.length;
  }, [stash.length]);
  if (out) return null;
  return (
    <div class={`works-drawer ${shown ? 'is-open' : ''}`}>
      {moving && (
        <button
          class="works-drawer-drop works-to-stash"
          data-drop
          onClick={() => {
            w.cancelPick();
            w.work({ type: 'stash', id: moving });
          }}
        >
          <Icon name="cofre" size={16} /> {t('barra.worksbar.sueltala_en_el_cajon')}
        </button>
      )}
      {shown && (
        <div class="works-drawer-panel" role="group" aria-label={t('barra.worksbar.cajon')}>
          <b class="works-drawer-name">{t('barra.worksbar.cajon')}</b>
          {!stash.length && <p class="works-drawer-empty">{t('barra.worksbar.cajon_vacio')}</p>}
          {stash.map((r) => (
            <div key={r.id} class="works-drawer-item">
              <button
                class="works-drawer-card"
                aria-label={t('barra.worksbar.colocar', { sala: ROOMS[r.type].name })}
                data-tut={`cajon-${r.type}`}
                onPointerDown={(e) => dragOut(w, r.id, e)}
              >
                <span class="works-card-pic">
                  {MINI[r.type] && (
                    <img src={MINI[r.type]} alt="" width={110} height={90} draggable={false} />
                  )}
                  <span class="works-card-ico" aria-hidden="true">
                    <Icon name={ICON[r.type]} size={12} />
                  </span>
                </span>
                <span class="works-card-name">{ROOMS[r.type].name}</span>
              </button>
              {!ROOMS[r.type].keep && (
                <button
                  class="works-drawer-del"
                  aria-label={t('barra.worksbar.tirar_del_cajon', { sala: ROOMS[r.type].name })}
                  {...help(t('barra.worksbar.tirar_del_cajon', { sala: ROOMS[r.type].name }))}
                  onClick={() => w.work({ type: 'demolish', id: r.id })}
                >
                  <Icon name="papelera" size={12} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {!moving && (
        <button
          key={bump}
          class={`works-drawer-tab ${bump ? 'is-bump' : ''}`}
          data-tut="cajon"
          aria-expanded={shown}
          aria-label={
            shown ? t('barra.worksbar.cerrar_el_cajon') : t('barra.worksbar.abrir_el_cajon')
          }
          title={t('barra.worksbar.cajon')}
          onClick={() => setOpen(!shown)}
        >
          <Icon name="cofre" size={16} />
          {stash.length > 0 && <b class="works-drawer-n">{stash.length}</b>}
        </button>
      )}
    </div>
  );
}
