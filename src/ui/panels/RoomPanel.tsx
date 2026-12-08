import { createPortal } from 'preact/compat';
import { MatShelf } from '../mats';
import { queueOf, readyIn, tillReady } from '../../core/collect';
import {
  cotsIn,
  cotsOf,
  healAt,
  infirmaryPlan,
  restHours,
  staffing,
  wantsCot,
} from '../../core/infirmary';
import { hpOf } from '../../core/health';
import { LifeBar } from '../LifeBar';
import { absentText } from '../absent';
import { restText } from '../../data/labels';
import { useState } from 'preact/hooks';
import { EXP_POTION_HP, roomMax } from '../../core/balance';
import { canDrink } from '../../core/expedition';
import { PotionIcon } from '../PotionIcon';
import { appeal, neighborsOf, seatsOf, visitorList, visitorsOf } from '../../core/salon';
import { canWork, roster, type Action } from '../../core/game';
import type { DecorId, TintId } from '../../data/custom';
import { beerCap, dailyYield, eatersOf, foodCap } from '../../core/larder';
import { ATTR_NAMES, trainCap } from '../../core/training';
import {
  CLERIC_NURSE,
  COTS_EXTRA,
  HEAL_IN_BED,
  TRAIN_HERO_BASE,
  TRAIN_MAIN_BONUS,
  TRAIN_PER_LEVEL,
} from '../../core/balance';
import { raidRoute, routeTime } from '../../core/assault';
import { defense } from '../../core/raids';
import { doorTime, goldCap, lockTime } from '../../core/vault';
import type { GameState, Hero, Room } from '../../core/model';
import {
  beds,
  planDemolish,
  planExtend,
  roomBeds,
  upgradeCostOf,
  worksOpen,
  type ExtendDir,
} from '../../core/rooms';
import { FACILITY_INFO } from '../../data/labels';
import { roomEffect } from '../../data/roomInfo';
import { ROOMS, TRAINS, type RoomType } from '../../data/rooms';
import { listNames } from '../../core/text';
import { hasPosts, isTrainRoom, staffBeds, workerCap } from '../../core/workers';
import type { ComponentChildren } from 'preact';
import { help } from '../HoldHelp';
import { apagado, Why } from '../Why';
import { Icon, type IconName } from '../icons';
import { CrewGroup, Face } from './CrewList';
import { WorkshopInfo, workshopTabs, type WorkTab } from './WorkshopInfo';
import { DormList } from './DormList';
import { isWorkshop, potionCap } from '../../core/crafting';
import { arconStock, potionStock, StockShelf, type Stock } from '../StockShelf';
import { crewGroups } from '../crew';
import { GUARD, GUARD_VAULT, type Task } from '../drop';
import { dawnIn } from '../when';
import { RoomCustom, canCustomize, feastPending } from './RoomCustom';
import { Tabs, type TabItem } from '../Tabs';
import { t } from '../../textos';
import { NO_GOLD } from '../works';

/** A dónde lleva cada sala: los paneles de siempre que tienen que ver con ella. */
export type RoomLink =
  | 'tablon'
  | 'candidatos'
  | 'heroes'
  | 'trabajadores'
  | 'libro'
  | 'fuera'
  | 'equipo'
  | 'tesoros'
  | 'trofeos';

const WORK = { to: 'trabajadores', label: t('paneles.room.tareas'), icon: 'martillo' } as const;

const LINKS: Partial<Record<RoomType, { to: RoomLink; label: string; icon: IconName }[]>> = {
  salon: [
    { to: 'tablon', label: t('paneles.room.tablon'), icon: 'tablon' },
    { to: 'candidatos', label: t('paneles.room.barra'), icon: 'jarra' },
    WORK,
  ],
  cocina: [WORK],
  bodega: [WORK],
  enfermeria: [WORK],
  servicio: [WORK],
  dormitorio: [{ to: 'heroes', label: t('paneles.room.heroes'), icon: 'heroe' }],
  veteranos: [{ to: 'heroes', label: t('paneles.room.heroes'), icon: 'heroe' }],
  mapas: [
    { to: 'fuera', label: t('paneles.room.mapa'), icon: 'mapa' },
    { to: 'libro', label: t('paneles.room.libro'), icon: 'libro' },
  ],
  armeria: [{ to: 'equipo', label: t('paneles.room.equipo'), icon: 'espadas' }],
  forja: [{ to: 'equipo', label: t('paneles.room.equipo'), icon: 'espadas' }],
  tesoro: [{ to: 'tesoros', label: t('paneles.room.tesoros'), icon: 'coin' }],
};

/** Una cifra de la sala en una chapa; lo que significa, manteniendo pulsado. */
function Fact({
  children,
  info,
  warn,
}: {
  children: ComponentChildren;
  info?: string;
  warn?: boolean;
}) {
  return (
    <span class={`fact ${warn ? 'fact-alert' : ''}`} {...(info ? help(info) : {})}>
      {children}
    </span>
  );
}

interface Props {
  game: GameState;
  roomId: string;
  onUpgrade: (id: string) => void;
  onLink: (to: RoomLink) => void;
  /** Obras de verdad (ampliar, destruir) y elegir en la escena a dónde mover la sala. */
  onWork?: (a: Action) => void;
  onMove?: (id: string) => void;
  /** Cambiar la tarea de alguien (ponerlo en un hueco de la sala o sacarlo). */
  onTask?: (who: string, task: Task) => void;
  /** Abrir la ficha de un héroe. */
  onOpen?: (id: string) => void;
  /** Modo prueba: cambiar el color de sus telas gratis y al momento (`null`: los de la casa). */
  onTint?: (room: string, tint: TintId | null) => void;
  /** Lo que se hace en la sala (crear y desmontar en los talleres). Sin él, solo se mira. */
  onAct?: (a: Action) => void;
  /** Enseñar en la escena cómo quedaría la sala con un color, unos segundos. */
  onPreview?: (room: string, tint: TintId | null) => void;
  /** Poner o quitar un adorno del salón (en «Personalizar»). */
  onDecor?: (id: DecorId, on: boolean) => void;
  /** Montar la fiesta de la comarca (en «Personalizar» del salón). */
  onFeast?: () => void;
  /** Abrir con la ventana de mejorar ya a la vista (desde la tarjeta de la sala, I6). */
  askUpgrade?: boolean;
  /** Abrir en una pestaña del taller («Crear» desde la tarjeta de la sala). */
  startTab?: WorkTab;
}

/** Dónde está `sep` en `text` fuera de paréntesis (lo de dentro no se parte). */
function topLevel(text: string, sep: string): number[] {
  const at: number[] = [];
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '(') depth++;
    else if (c === ')') depth = Math.max(0, depth - 1);
    else if (depth === 0 && text.startsWith(sep, i)) at.push(i);
  }
  return at;
}

/** Corta `text` por `sep` fuera de paréntesis. */
function splitTop(text: string, sep: string): string[] {
  const bits: string[] = [];
  let from = 0;
  for (const i of topLevel(text, sep)) {
    bits.push(text.slice(from, i));
    from = i + sep.length;
  }
  return [...bits, text.slice(from)];
}

/**
 * Parte una frase de efecto en sus trozos («+2 de Atractivo, +1 encargo y 2 huecos»), sin cortar
 * lo que va entre paréntesis («2 sitios (lo de más, en cola)»). El punto y coma separa más que la
 * coma, y un trozo con lista («sale: común 45 %, bueno 38 %») va entero. Lo que no lleva cifra
 * antes de una coma es entrada de lo que sigue («al desmontar, 60 %…»); la «y» del final solo
 * parte si lo de antes lleva cifra («+1 Combate, Trampas y Supervivencia» no se parte ahí).
 */
export function parts(text: string): string[] {
  const num = /\d/;
  return splitTop(text, '; ')
    .flatMap((seg) => {
      if (seg.includes(': ')) return [seg];
      const bits = splitTop(seg, ', ').reduce<string[]>((acc, b) => {
        const prev = acc[acc.length - 1];
        if (prev !== undefined && !num.test(prev)) acc[acc.length - 1] = `${prev}, ${b}`;
        else acc.push(b);
        return acc;
      }, []);
      const last = bits.pop() ?? '';
      const i = topLevel(last, ' y ')[0] ?? -1;
      const tail =
        i > 0 && num.test(last.slice(0, i)) ? [last.slice(0, i), last.slice(i + 3)] : [last];
      return [...bits, ...tail].map((b) => b.replace(/^y /, ''));
    })
    .filter(Boolean);
}

/**
 * Lo de ahora y lo del siguiente nivel, trozo a trozo; lo que solo trae el nivel siguiente, en
 * filas de más. Si las dos frases no casan, una fila con cada una entera.
 */
export function levelRows(now: string | null, next: string): [string, string][] {
  const a = now ? parts(now) : [];
  const b = parts(next);
  return a.length && Math.abs(a.length - b.length) <= 2
    ? Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i] ?? '', b[i] ?? ''])
    : [[now ?? '', next]];
}

/**
 * Lo que da la sala ahora y lo que daría el siguiente nivel, fila a fila (U9), en la ventana de
 * mejorar: lo que cambia, en negrita y con flecha.
 */
function LevelTable({
  now,
  next,
  nextLabel,
}: {
  now: string | null;
  next: string;
  nextLabel: string;
}) {
  const rows = levelRows(now, next);
  return (
    <table class="room-cmp">
      <thead>
        <tr>
          <th>{t('paneles.room.col_ahora')}</th>
          <th>{nextLabel}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([x, y], i) => (
          <tr key={i}>
            <td>{x || '—'}</td>
            <td class={x !== y ? 'up' : ''}>{y}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** El salón por dentro: su Atractivo, las plazas y quién viene hoy. */
function SalonInfo({ game, onAct }: { game: GameState; onAct?: (a: Action) => void }) {
  const v = visitorsOf(game, game.day);
  const bag = tillReady(game);
  return (
    <>
      <div class="chips">
        <Fact info={t('paneles.room.mas_atractivo_decoracion_fachada')}>
          <Icon name="star" size={12} /> {t('paneles.room.atractivo', { appeal: appeal(game) })}
        </Fact>
        <Fact info={t('paneles.room.sitios_para_sentarse_en')}>
          {t('paneles.room.plazas', { seats_of: seatsOf(game.building) })}
        </Fact>
        <Fact info={t('paneles.room.visitantes_de_hoy_y')} warn={v.served < v.total}>
          <Icon name="heroes" size={12} /> {v.served}/{v.total}
        </Fact>
      </div>
      <span class="row-sub">
        {t('paneles.room.hoy_vienen', {
          n: v.total,
          quienes: visitorList(v),
          faltan: v.served < v.total,
          atendidos: v.served,
        })}
      </span>
      {onAct && bag > 0 && (
        <button class="btn btn-gold" onClick={() => onAct({ type: 'collect', what: 'caja' })}>
          <Icon name="coin" size={12} /> {t('recoger.caja', { n: bag })}
        </button>
      )}
    </>
  );
}

/** La nota del estante de la cocina o la bodega: lleno, cuánto sobra o para cuántos días da. */
function larderNote(n: number, cap: number, net: number): Pick<Stock, 'note' | 'warn'> {
  if (net >= 0)
    return n >= cap && net > 0
      ? { note: t('paneles.room.estante.lleno'), warn: true }
      : net > 0
        ? { note: t('paneles.room.estante.sube', { n: net }) }
        : {};
  return { note: t('paneles.room.estante.dura', { dias: Math.floor(n / -net) }), warn: n < -net };
}

/** Lo que hacen y gastan al día la cocina o la bodega (y cuántos visitantes y de casa comen). */
function larderFlow(game: GameState, room: Room) {
  const beer = room.type === 'bodega';
  const v = visitorsOf(game, game.day);
  const e = eatersOf(game);
  const home = e.heroes.length + e.workers.length;
  const made = dailyYield(game)[beer ? 'beer' : 'food'];
  const need = beer ? v.served : v.served + home;
  return { beer, v, home, made, need };
}

/** El estante de la cocina, la despensa o la bodega: raciones (y pociones) o jarras. */
function larderStock(game: GameState, room: Room): Stock[] {
  const { beer, made, need } = larderFlow(game, room);
  const n = beer ? game.beer : game.food;
  const cap = beer ? beerCap(game.building) : foodCap(game.building);
  // El tope es de todas las salas que guardan lo mismo juntas (no solo de esta): se dice.
  const keep = game.building.rooms.filter(
    (r) =>
      (beer ? r.type === 'bodega' : r.type === 'cocina' || r.type === 'despensa') && r.level > 0,
  ).length;
  const stock: Stock[] = [
    {
      key: beer ? 'jarras' : 'raciones',
      label: t(beer ? 'paneles.room.estante.jarras' : 'paneles.room.estante.raciones', {
        salas: keep,
      }),
      n,
      cap,
      icon: <Icon name={beer ? 'jarra' : 'pan'} size={24} />,
      info: beer
        ? t('paneles.room.jarras_guardadas_y_cuantas')
        : t('paneles.room.raciones_guardadas_y_cuantas'),
      ...larderNote(n, cap, made - need),
    },
  ];
  // Junto a las raciones, las pociones de la alquimia (las dos se llevan de expedición).
  if (!beer && (potionCap(game) > 0 || (game.potions ?? 0) > 0)) stock.push(potionStock(game));
  return stock;
}

/** Lo que se gasta: raciones en la cocina y la despensa, jarras en la bodega (el estante va arriba). */
function LarderInfo({
  game,
  room,
  onAct,
}: {
  game: GameState;
  room: Room;
  onAct?: (a: Action) => void;
}) {
  const { beer, v, home, made, need } = larderFlow(game, room);
  const q = queueOf(game, room);
  const ready = readyIn(game, room);
  return (
    <>
      <div class="chips">
        <Fact info={t('paneles.room.lo_que_se_hace')} warn={made < need}>
          {t('paneles.room.al_dia', { made })}
        </Fact>
      </div>
      <span class="row-sub">
        {beer
          ? t('paneles.room.hoy_beberan_visitantes', { served: v.served })
          : t('paneles.room.hoy_comen_visitantes_y', { served: v.served, home })}
        {made < need && <> {t('paneles.room.se_gasta_mas_de')}</>}
      </span>
      {q && q.cap > 0 && (
        <div class="queue-row">
          <Fact info={t('recoger.cola_ayuda', { que: q.kind })} warn={q.n >= q.cap}>
            {t('recoger.cola', { que: q.kind, n: Math.floor(q.n), cap: q.cap })}
          </Fact>
          <span class="train-bar" aria-hidden="true">
            <i style={{ width: `${Math.round((100 * q.n) / q.cap)}%` }} />
          </span>
          {onAct && ready && (
            <button
              class="btn btn-gold"
              disabled={ready.n <= 0}
              title={ready.full ? t('recoger.lleno', { que: ready.kind }) : undefined}
              onClick={() => onAct({ type: 'collect', what: 'sala', id: room.id })}
            >
              {t('recoger.recoger')}
            </button>
          )}
        </div>
      )}
      {ready?.full && (
        <span class="row-sub room-bad">{t('recoger.lleno', { que: ready.kind })}</span>
      )}
    </>
  );
}

/** El estante de la cámara del tesoro: el oro y cuánto cabe. */
function vaultStock(game: GameState): Stock {
  const cap = goldCap(game);
  return {
    key: 'oro',
    label: t('paneles.room.estante.oro'),
    n: game.gold,
    cap,
    icon: <Icon name="coin" size={24} />,
    info: t('paneles.room.oro_guardado_y_cuanto'),
    calm: true,
    ...(game.gold >= cap ? { note: t('paneles.room.estante.lleno'), warn: true } : {}),
  };
}

/** La cámara del tesoro: cuánto aguanta la cerradura y por dónde vendrían (el oro, arriba). */
function VaultInfo({ game }: { game: GameState }) {
  const route = raidRoute(game.building).slice(1, -1);
  const names = route.map((id) => {
    const r = game.building.rooms.find((x) => x.id === id);
    return r ? ROOMS[r.type].name.toLowerCase() : '';
  });
  const odds = Math.round(defense(game) * 10);
  return (
    <>
      <div class="chips">
        <Fact info={t('paneles.room.cuanto_aguanta_la_cerradura')}>
          {t('paneles.room.cerradura_s', { lock_time: lockTime(game) })}
        </Fact>
        <Fact
          info={t('paneles.room.lo_que_tardarian_los', {
            hay: names.length > 0,
            salas: listNames(names),
          })}
        >
          {t('paneles.room.camino_s', { route_time: routeTime(game.building) })}
        </Fact>
        <Fact
          info={t('paneles.room.si_asaltaran_esta_noche', {
            odds,
          })}
        >
          <Icon name="escudo" size={12} /> {odds}/10
        </Fact>
      </div>
    </>
  );
}

/** El recibidor: cuánto aguanta la puerta (los de guardia, en sus huecos). */
function DoorInfo({ game }: { game: GameState }) {
  return (
    <div class="chips">
      <Fact info={t('paneles.room.cuanto_aguanta_la_puerta')}>
        {t('paneles.room.puerta_s', { door_time: doorTime(game) })}
      </Fact>
    </div>
  );
}

/**
 * Una enfermería: sus catres (el ancho), lo que cura cada noche en ellos (el nivel, pero solo con
 * quien trabaje: en proporción a su mano) y quién está en ellos, hasta tener la vida entera. Como en
 * los dormitorios, tocar a alguien deja cambiarlo por otro herido o darle el alta, y en un catre
 * libre se elige a quién acostar. Abajo, los heridos sin catre. Las cuentas, en `core/infirmary.ts`.
 */
function InfirmaryInfo({
  game,
  room,
  onOpen,
  onAct,
}: {
  game: GameState;
  room: Room;
  onOpen?: (id: string) => void;
  onAct?: (a: Action) => void;
}) {
  const [sel, setSel] = useState<string | null>(null);
  const plan = infirmaryPlan(game);
  const heal = healAt(game, room);
  const staff = staffing(game, room);
  const here = cotsOf(game, room.id);
  const free = Math.max(0, cotsIn(room) - here.length);
  // Quien podría venir a un catre de esta sala: los heridos de casa que no están ya en ella.
  const movers = game.heroes
    .filter((h) => wantsCot(h) || (plan.has(h.id) && plan.get(h.id) !== room.id))
    .sort((x, y) => hpOf(x) - hpOf(y));
  const out = movers.filter((h) => !plan.has(h.id));
  const label = (h: Hero) =>
    t('paneles.room.enf.opcion', {
      nombre: h.name,
      pct: Math.round(hpOf(h) * 100),
      otra: plan.has(h.id),
    });
  const row = (h: Hero, mine: boolean) => (
    <button
      key={h.id}
      class={`crew-slot is-hero ${sel === h.id ? 'is-sel' : ''}`}
      aria-label={t('paneles.room.en_cama_de', { nombre: h.name })}
      aria-expanded={mine ? sel === h.id : undefined}
      onClick={() => (mine && onAct ? setSel(sel === h.id ? null : h.id) : onOpen?.(h.id))}
    >
      <Face game={game} id={h.id} />
      <span class="crew-who">
        <b>{h.name}</b>
        <LifeBar hero={h} />
        <small>{t('paneles.room.enf.falta', { tiempo: restText(restHours(game, h, plan)) })}</small>
      </span>
    </button>
  );
  const chosen = here.find((h) => h.id === sel);
  return (
    <>
      <div class="chips">
        <Fact info={t('paneles.room.enf.catres_ayuda', { extra: COTS_EXTRA })}>
          <Icon name="cama" size={12} />{' '}
          {t('paneles.room.enf.catres', { n: here.length, de: cotsIn(room) })}
        </Fact>
        <Fact
          info={t('paneles.room.enf.cura_ayuda', { cama: HEAL_IN_BED, nivel: room.level })}
          warn={staff === 0 && here.length > 0}
        >
          <Icon name="cruz" size={12} /> {t('paneles.room.dias_por_noche', { n: heal })}
        </Fact>
        <Fact info={t('paneles.room.enf.mano_ayuda', { clerigo: CLERIC_NURSE })} warn={staff < 1}>
          <Icon name="martillo" size={12} />{' '}
          {t('paneles.room.enf.mano', { pct: Math.round(staff * 100) })}
        </Fact>
        {(game.potions ?? 0) > 0 && here.length > 0 && (
          <Fact info={t('paneles.room.enf.pociones_ayuda')}>
            <PotionIcon /> {t('paneles.room.enf.pociones', { n: game.potions ?? 0 })}
          </Fact>
        )}
      </div>
      {staff === 0 && (
        <span class="row-sub room-bad">
          {absentText(game, room) ?? t('paneles.room.enf.sin_nadie')}
        </span>
      )}
      <div class="crew-slots infirmary-list">
        {here.map((h) => row(h, true))}
        {Array.from({ length: free }, (_, i) =>
          onAct && movers.length ? (
            <select
              key={`f${i}`}
              class="crew-slot crew-free"
              value=""
              aria-label={t('paneles.room.enf.libre_traer')}
              onChange={(e) => {
                const v = (e.target as HTMLSelectElement).value;
                if (v) onAct({ type: 'cot', who: v, room: room.id });
              }}
            >
              <option value="">{t('paneles.room.enf.libre_traer')}</option>
              {movers.map((h) => (
                <option key={h.id} value={h.id}>
                  {label(h)}
                </option>
              ))}
            </select>
          ) : (
            <span key={`f${i}`} class="crew-slot crew-free">
              {t('paneles.room.enf.libre')}
            </span>
          ),
        )}
      </div>
      {chosen && onAct && (
        <div class="crew-detail">
          {movers.length > 0 && (
            <select
              class="job-select"
              aria-label={t('paneles.room.enf.cambiar', { nombre: chosen.name })}
              value=""
              onChange={(e) => {
                const v = (e.target as HTMLSelectElement).value;
                if (v) onAct({ type: 'cot', who: v, room: room.id, out: chosen.id });
                setSel(null);
              }}
            >
              <option value="">{t('paneles.room.enf.cambiar', { nombre: chosen.name })}</option>
              {movers.map((h) => (
                <option key={h.id} value={h.id}>
                  {label(h)}
                </option>
              ))}
            </select>
          )}
          <button
            class="btn btn-wood"
            onClick={() => {
              onAct({ type: 'cot', who: chosen.id });
              setSel(null);
            }}
          >
            {t('paneles.room.enf.alta')}
          </button>
          {canDrink(game, chosen.id) && (
            <button
              class="btn btn-wood"
              {...help(t('ficha.herocard.pocion_ayuda', { pct: Math.round(EXP_POTION_HP * 100) }))}
              onClick={() => onAct({ type: 'drink', heroId: chosen.id })}
            >
              <PotionIcon />
              {t('paneles.room.enf.pocion', { n: game.potions ?? 0 })}
            </button>
          )}
          {onOpen && (
            <button class="btn btn-wood" onClick={() => onOpen(chosen.id)}>
              {t('paneles.dormlist.ficha')}
            </button>
          )}
        </div>
      )}
      {out.length > 0 && (
        <>
          <span class="row-sub">{t('paneles.room.enf.sin_catre', { cama: HEAL_IN_BED })}</span>
          <div class="crew-slots infirmary-list">{out.map((h) => row(h, false))}</div>
        </>
      )}
    </>
  );
}

/** Una sala de entrenamiento: qué se entrena y hasta dónde (cómo va cada uno, en sus huecos). */
function TrainInfo({ room }: { room: Room }) {
  const attr = TRAINS[room.type]!;
  return (
    <div class="chips">
      <Fact
        info={t('paneles.room.pon_aqui_a_un', {
          train_hero_base: TRAIN_HERO_BASE,
          train_per_level: TRAIN_PER_LEVEL,
          train_main_bonus: TRAIN_MAIN_BONUS,
        })}
      >
        {t('paneles.room.hasta', { atributo: ATTR_NAMES[attr], train_cap: trainCap(room) })}
      </Fact>
    </div>
  );
}

/**
 * Los puestos de la sala como huecos (los mismos de Héroes › Tareas): quién está, lo que pone y
 * los libres para poner a alguien. En el recibidor y en la cámara, los de guardia.
 */
function RoomCrew({
  game,
  room,
  onTask,
  onOpen,
}: {
  game: GameState;
  room: Room;
  onTask: (who: string, task: Task) => void;
  onOpen: (id: string) => void;
}) {
  const [sel, setSel] = useState<string | null>(null);
  const key = room.type === 'recibidor' ? GUARD : room.type === 'tesoro' ? GUARD_VAULT : room.id;
  const g = crewGroups(game).find((x) => x.key === key);
  if (!g) return null;
  const title =
    key === GUARD || key === GUARD_VAULT
      ? t('paneles.room.de_guardia')
      : isTrainRoom(room.type)
        ? t('paneles.room.entrenan_aqui')
        : t('paneles.room.trabajan_aqui');
  return (
    <CrewGroup
      game={game}
      g={g}
      title={title}
      sel={sel}
      setSel={setSel}
      onOpen={onOpen}
      onTask={onTask}
    />
  );
}

const DIRS: { dir: ExtendDir; label: string }[] = [
  { dir: 'left', label: t('paneles.room.ampliar_a_la_izquierda') },
  { dir: 'right', label: t('paneles.room.ampliar_a_la_derecha') },
  { dir: 'up', label: t('paneles.room.subir_una_planta') },
];

/** Ampliar, mover y destruir: lo que se puede hacer con la sala una vez pagada la deuda. */
function RoomWorks({
  game,
  room,
  onWork,
  onMove,
}: {
  game: GameState;
  room: Room;
  onWork: (a: Action) => void;
  onMove?: (id: string) => void;
}) {
  const [sure, setSure] = useState(false);
  const def = ROOMS[room.type];
  if (!worksOpen(game)) return <span class="muted">{t('paneles.room.ampliar_mover_o_tirar')}</span>;
  if (room.works) return null;
  const grow = DIRS.filter(
    ({ dir }) => (dir === 'up' ? room.h < def.maxH : room.w < def.maxW) && room.level > 0,
  ).map((d) => ({ ...d, plan: planExtend(game, room.id, d.dir) }));
  const open = grow.filter((g) => !('error' in g.plan));
  // Si falta oro se dice; si no, es que al lado no hay hueco.
  const growWhy =
    grow.map((g) => ('error' in g.plan ? g.plan.error : '')).find((e) => e.startsWith(NO_GOLD)) ??
    t('paneles.room.no_hay_hueco_libre');
  const demolish = planDemolish(game, room.id);
  const refund = 'error' in demolish ? 0 : -demolish.cost;
  return (
    <div class="room-works">
      {open.map((g) => (
        <button
          key={g.dir}
          class="btn btn-wood"
          onClick={() => onWork({ type: 'extend', id: room.id, dir: g.dir })}
        >
          {g.label} <Icon name="coin" size={10} /> {'cost' in g.plan ? g.plan.cost : ''}
        </button>
      ))}
      {grow.length > 0 && !open.length && (
        <span class="muted">{t('paneles.room.ampliar', { grow_why: growWhy })}</span>
      )}
      {!def.fixed && onMove && (
        <button class="btn btn-wood" onClick={() => onMove(room.id)}>
          {t('paneles.room.mover')}
        </button>
      )}
      {!def.fixed &&
        (sure ? (
          <span class="room-sure">
            <span>
              {def.keep
                ? t('paneles.room.quitarla_del_plano_antes')
                : refund > 0
                  ? t('paneles.room.tirarla_recuperas_monedas', { refund })
                  : t('paneles.room.tirarla_no_recuperas_nada')}
            </span>
            <button class="btn btn-red" onClick={() => onWork({ type: 'demolish', id: room.id })}>
              {t('paneles.room.tirar')}
            </button>
            <button class="btn btn-wood" onClick={() => setSure(false)}>
              {t('paneles.room.no')}
            </button>
          </span>
        ) : (
          <button class="btn btn-wood" onClick={() => setSure(true)}>
            {t('paneles.room.tirar')}
          </button>
        ))}
    </div>
  );
}

/** Las pestañas de la ficha: «Sala» siempre; las del taller y «Personalizar», según la sala. */
type RoomTab = 'sala' | WorkTab | 'custom';

/**
 * Ficha de una sala. Arriba de todo, bajo el título, sus pestañas (si tiene más de una): «Sala»
 * (nivel y mejorar, para qué sirve, quién trabaja, lo que está en marcha y sus obras), las del
 * taller (Crear · Templar · Vestir) y «Personalizar» (colores y, en el salón, fiesta y adornos).
 */
export function RoomPanel({
  game,
  roomId,
  onUpgrade,
  onLink,
  onWork,
  onMove,
  onTask,
  onOpen,
  onTint,
  onAct,
  onPreview,
  onDecor,
  onFeast,
  askUpgrade,
  startTab,
}: Props) {
  // La pestaña elegida es de esta sala: al abrir otra, se vuelve a «Sala».
  const [pick, setPick] = useState<{ room: string; tab: RoomTab }>({
    room: roomId,
    tab: startTab ?? 'sala',
  });
  /** La ventana de «Mejorar» (U9): qué da, cuánto cuesta y confirmar. */
  const [asking, setAsking] = useState<string | null>(askUpgrade ? roomId : null);
  const room = game.building.rooms.find((r) => r.id === roomId);
  if (!room) return <p class="panel-note">{t('paneles.room.esa_sala_ya_no')}</p>;
  const def = ROOMS[room.type];
  const info = def.fac ? FACILITY_INFO[def.fac] : null;
  const max = roomMax(room.type);
  const cost = upgradeCostOf(room);
  const why = canWork(game, { type: 'upgradeRoom', id: room.id });
  const size = room.w * room.h;
  const state = room.works
    ? t('paneles.room.en_obras_estara', {
        mudanza: room.works.kind === 'move',
        dawn_in: dawnIn(room.works.nights),
      })
    : room.level === 0
      ? room.type === 'torre'
        ? t('paneles.room.solar_vacio_hay_que')
        : t('paneles.room.rota_hay_que_arreglarla')
      : null;
  const links = LINKS[room.type] ?? [];
  const cells = room.w * room.h;
  const larder = room.type === 'cocina' || room.type === 'bodega';
  const dayAction =
    room.level > 0 &&
    ((room.type === 'salon' && !!onAct && tillReady(game) > 0) ||
      (larder && !!onAct && (readyIn(game, room)?.n ?? 0) > 0));
  const nextLabel =
    room.level > 0
      ? t('paneles.room.nivel_n', { n: room.level + 1 })
      : room.type === 'torre'
        ? t('paneles.room.levantada')
        : t('paneles.room.arreglada');
  const nowText = room.level > 0 ? roomEffect(room.type, room.level, cells) : null;
  const nextText = cost !== null ? roomEffect(room.type, room.level + 1, cells) : null;
  // La línea verde de la tarjeta de nivel: lo que cambia al mejorar (lo dos primero, y cuántos más).
  const gains = nextText
    ? levelRows(nowText, nextText)
        .filter(([x, y]) => y && x !== y)
        .map(([, y]) => y)
    : [];
  const look = { onAct, onTint, onPreview, onDecor, onFeast };
  const customizable = canCustomize(room, look);
  const feast = customizable && feastPending(game, room);
  const workshop = isWorkshop(room.type) && room.level > 0 && !room.works;
  const tabs: TabItem<RoomTab>[] = [
    { id: 'sala', label: t('paneles.room.sala'), icon: 'puerta' },
    ...(workshop ? workshopTabs(game, room) : []),
    ...(customizable
      ? [
          {
            id: 'custom',
            label: t('paneles.room.personalizar'),
            icon: 'brocha',
            alert: feast ? 1 : 0,
          } as const,
        ]
      : []),
  ];
  const want = pick.room === roomId ? pick.tab : 'sala';
  const tab = tabs.some((t) => t.id === want) ? want : 'sala';
  const bar = tabs.length > 1 && (
    <div class="room-tabs">
      <Tabs
        tabs={tabs}
        value={tab}
        onChange={(t) => setPick({ room: roomId, tab: t })}
        label={`Ficha: ${def.name}`}
      />
    </div>
  );
  if (tab === 'custom')
    return (
      <>
        {bar}
        <RoomCustom game={game} room={room} {...look} />
      </>
    );
  if (tab !== 'sala')
    return (
      <>
        {bar}
        <WorkshopInfo key={room.id} game={game} room={room} tab={tab} onAct={onAct} />
      </>
    );
  // Lo guardado, siempre arriba del todo (antes que la descripción y el nivel).
  const keeps = room.type === 'cocina' || room.type === 'despensa' || room.type === 'bodega';
  const shelf =
    room.type === 'tesoro' ? (
      <StockShelf items={[vaultStock(game)]} />
    ) : room.type === 'armeria' ? (
      <StockShelf row items={arconStock(game, onLink)} />
    ) : room.level === 0 ? null : room.type === 'almacen' ? (
      <MatShelf game={game} room={room} />
    ) : keeps ? (
      <StockShelf items={larderStock(game, room)} />
    ) : room.type === 'alquimia' && workshop ? (
      <StockShelf items={[potionStock(game)]} />
    ) : null;
  return (
    <>
      {bar}
      {shelf}
      <p class="room-desc">{def.desc}</p>
      {/* La tarjeta de nivel: puntos, nivel, mejorar (pequeño) y, en verde, lo que se gana. */}
      <div class="room-lvl">
        <div class="room-top">
          <div class="room-head" {...(info ? help(info.levels[room.level]) : {})}>
            <span class="pips" aria-label={t('paneles.room.nivel_de', { nivel: room.level, max })}>
              {Array.from({ length: max }, (_, i) => (
                <i key={i} class={i < room.level ? 'on' : ''} />
              ))}
            </span>
            <span class="row-sub">
              <span class="nowrap">
                {room.level
                  ? t('paneles.room.nivel_de', { nivel: room.level, max })
                  : t('paneles.room.sin_arreglar')}
              </span>
              {size > 1 && (
                <>
                  {' · '}
                  <span class="nowrap">{t('paneles.room.huecos', { n: size })}</span>
                </>
              )}
            </span>
          </div>
          {cost !== null ? (
            <button
              // Arreglar es lo que toca con una sala rota (de oro); mejorar, sin prisa (madera).
              class={`btn ${room.level === 0 && !dayAction ? 'btn-gold' : 'btn-wood'} room-up`}
              data-tut={`mejorar-${room.type}`}
              aria-label={t('paneles.room.mejorar_por', {
                arreglar: room.level === 0,
                sala: def.name,
                coste: cost,
              })}
              {...apagado(why)}
              onClick={() => setAsking(room.id)}
            >
              <Icon name="mejorar" size={12} />{' '}
              {room.level === 0 ? t('paneles.room.arreglar') : t('paneles.room.mejorar')} ·{' '}
              <Icon name="coin" size={10} /> {cost}
            </button>
          ) : (
            <span class="pill pill-ok room-max">{t('paneles.room.al_maximo')}</span>
          )}
        </div>
        {gains.length > 0 && (
          <p class="room-gain">
            <b>{room.level > 0 ? t('paneles.room.al_nivel', { n: room.level + 1 }) : nextLabel}</b>{' '}
            {gains.slice(0, 2).join(' · ')}
            {gains.length > 2 && (
              <>
                {' '}
                <button
                  class="linklike room-more"
                  aria-label={t('paneles.room.que_da_mejorar')}
                  onClick={() => setAsking(room.id)}
                >
                  {t('paneles.room.y_mas', { n: gains.length - 2 })}
                </button>
              </>
            )}
          </p>
        )}
        {cost === null && nowText && (
          <p class="room-now">
            <b>{t('paneles.room.ahora')}</b> {nowText}.
          </p>
        )}
        {cost !== null && <Why why={why} />}
      </div>
      {state && <p class="room-state">{state}</p>}
      {room.type === 'salon' && room.level > 0 && <SalonInfo game={game} onAct={onAct} />}
      {(room.type === 'cocina' || room.type === 'despensa' || room.type === 'bodega') &&
        room.level > 0 && <LarderInfo game={game} room={room} onAct={onAct} />}
      {isTrainRoom(room.type) && room.level > 0 && <TrainInfo room={room} />}
      {room.type === 'enfermeria' && room.level > 0 && (
        <InfirmaryInfo game={game} room={room} onOpen={onOpen} onAct={onAct} />
      )}
      {room.type === 'tesoro' && <VaultInfo game={game} />}
      {room.type === 'recibidor' && <DoorInfo game={game} />}
      {(room.type === 'dormitorio' || room.type === 'veteranos') && room.level > 0 && (
        <div class="chips">
          <Fact info={t('paneles.room.camas_de_esta_sala')}>
            <Icon name="cama" size={12} /> {t('paneles.room.aqui', { n: roomBeds(room) })}
          </Fact>
          <Fact info={t('paneles.room.heroes_en_el_gremio')}>
            <Icon name="heroe" size={12} />{' '}
            {t('paneles.room.de_heroes', {
              length: roster(game).length,
              beds: beds(game.building),
            })}
          </Fact>
        </div>
      )}
      {room.type === 'servicio' && room.level > 0 && (
        <div class="chips">
          <Fact info={t('paneles.room.camas_del_servicio_una')}>
            <Icon name="cama" size={12} />{' '}
            {t('paneles.room.camas', { n: staffBeds(game.building) })}
          </Fact>
          <Fact info={t('paneles.room.trabajadores_y_cuantos_puede')}>
            <Icon name="martillo" size={12} />{' '}
            {t('paneles.room.de_trabajadores', {
              length: game.workers.length,
              worker_cap: workerCap(game),
            })}
          </Fact>
        </div>
      )}
      {hasPosts(room.type) && room.level === 0 && (
        <span class="row-sub">
          {t('paneles.room.arreglada_tendra', { n: room.w * 2, entrenar: isTrainRoom(room.type) })}
        </span>
      )}
      {neighborsOf(game.building, room).map((n) => (
        <span key={n.text} class={n.good ? 'next-level' : 'row-sub room-bad'}>
          {n.text}
        </span>
      ))}
      {onAct &&
        (room.type === 'dormitorio' || room.type === 'veteranos' || room.type === 'servicio') &&
        room.level > 0 &&
        (!room.works || room.works.kind === 'extend') && (
          <DormList game={game} room={room} onAct={onAct} onOpen={onOpen} />
        )}
      {onTask &&
        onOpen &&
        (hasPosts(room.type) || room.type === 'recibidor' || room.type === 'tesoro') && (
          <RoomCrew game={game} room={room} onTask={onTask} onOpen={onOpen} />
        )}
      {workshop && <WorkshopInfo key={room.id} game={game} room={room} onAct={onAct} />}
      {links.length > 0 && (
        <p class="room-links" role="group" aria-label={t('paneles.room.ir_a')}>
          <span>{t('paneles.room.ir_a')}:</span>
          {links.map((l) => (
            <button key={l.to} class="linklike" onClick={() => onLink(l.to)}>
              {l.label}
            </button>
          ))}
        </p>
      )}
      {onWork && <RoomWorks game={game} room={room} onWork={onWork} onMove={onMove} />}
      {/* Al cuerpo de la página: dentro de la ficha (corta, con su propio recorte) se cortaba y no
          se veían los botones. */}
      {asking === room.id &&
        cost !== null &&
        nextText &&
        createPortal(
          <div class="room-ask-scrim" onClick={() => setAsking(null)}>
            <div
              class="room-ask"
              role="dialog"
              aria-label={t('paneles.room.mejorar_por', {
                arreglar: room.level === 0,
                sala: def.name,
                coste: cost,
              })}
              onClick={(e) => e.stopPropagation()}
            >
              <h4>
                {room.level === 0
                  ? t('paneles.room.arreglar_sala', { sala: def.name })
                  : t('paneles.room.mejorar_a', { sala: def.name, n: room.level + 1 })}
              </h4>
              <LevelTable now={nowText} next={nextText} nextLabel={nextLabel} />
              <div class="room-ask-btns">
                <button class="btn btn-wood" data-tut="cerrar" onClick={() => setAsking(null)}>
                  {t('paneles.room.cancelar')}
                </button>
                <button
                  class="btn btn-gold"
                  data-tut={`mejorar-ok-${room.type}`}
                  {...apagado(why)}
                  onClick={() => {
                    setAsking(null);
                    onUpgrade(room.id);
                  }}
                >
                  <Icon name="mejorar" size={14} />{' '}
                  {room.level === 0 ? t('paneles.room.arreglar') : t('paneles.room.mejorar')} ·{' '}
                  <Icon name="coin" size={10} /> {cost}
                </button>
              </div>
              <Why why={why} class="room-ask-why" />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
