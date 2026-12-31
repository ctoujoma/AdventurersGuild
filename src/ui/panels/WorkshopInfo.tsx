/**
 * Un taller por dentro (forja, sastrería, alquimia). Sus pestañas van arriba de la ficha, junto a
 * «Sala»: Crear (las recetas, en lista), Templar (lo del arcón que se mejora o se desmonta aquí, en
 * una sola rejilla) y, en la sastrería, Vestir (tinte y prenda de un héroe). Lo que se está
 * haciendo sale en «Sala» y encima de cada pestaña, para ver al momento lo que se encarga.
 */
import { LeyendaEquipo } from '../PiezaCifras';
import { armaDeObjeto } from '../../core/armas';
import { isBeta } from '../../core/motor/beta';
import type { ComponentChildren } from 'preact';
import { createPortal } from 'preact/compat';
import { useEffect, useRef, useState } from 'preact/hooks';
import { ItemImage, itemProps, modeloDe } from '../ItemImage';
import { DRESS_GOLD, DRESS_HOURS, POTION_GOLD, POTION_HOURS } from '../../core/balance';
import { potionIcon } from '../../art/items';
import { BufferImage } from '../BufferImage';
import {
  QUALITY_NAME,
  canCraft,
  canDress,
  canPotion,
  goodChance,
  POTION_MATS,
  canTemper,
  canUndo,
  puestos,
  tallerDe,
  clockHours,
  craftPlaces,
  craftSlots,
  craftState,
  craftsIn,
  knownRecipes,
  qualityOdds,
  recipesFor,
  temperCost,
  undoable,
  undoChance,
  type Quality,
} from '../../core/crafting';
import type { Action } from '../../core/game';
import type { GameState, Item, Room } from '../../core/model';
import { RARITY_NAMES, itemEffect, itemName } from '../../data/items';
import { absentText } from '../absent';
import { tierOf, type Tier } from '../../art/tiers';
import { SLOTS, SLOT_NAMES, slotOf, type Slot } from '../../core/gear';
import { MatCost } from '../mats';
import { ItemGrid } from '../ItemGrid';
import { RECIPES } from '../../data/recipes';
import { GARMENTS, TINTS, type Dress, type GarmentId } from '../../data/custom';
import { TRADES, type Trade } from '../../data/workers';
import { hasUnlock, tintsToShow, unlockSource } from '../../core/goals';
import { listNames } from '../../core/text';
import { apagado, Why } from '../Why';
import { muestra } from '../muestra';
import { Icon } from '../icons';
import { Portrait } from '../Portrait';
import type { TabItem } from '../Tabs';
import { heroFrame, lookOf, marksOf } from '../view';
import { t, tx } from '../../textos';
import { timeLeft } from '../tiempo';
import { potionStock, StockShelf } from '../StockShelf';
import { TallerCrear } from './TallerCrear';
import { seTempla, subidaDe } from '../../core/templado';
import { DeQuien, TemplarArma, calidadArma } from './TemplarArma';

const pct = (p: number) => `${Math.round(p * 100)} %`;

/** «unas 8 h», «menos de 1 h» (lo que dura una receta). */
const hours = (h: number) =>
  h < 1
    ? t('paneles.workshopinfo.menos_de_1_h')
    : t('paneles.workshopinfo.unas_h', { n: Math.round(h) });

/** «común 45 %, bueno 38 %, raro 17 %» (sin las calidades que no pueden salir). */
const oddsText = (odds: Record<Quality, number>) =>
  (Object.keys(QUALITY_NAME) as Quality[])
    .filter((q) => odds[q] > 0)
    .map((q) => `${QUALITY_NAME[q]} ${pct(odds[q])}`)
    .join(', ');

export type WorkTab = 'crear' | 'templar' | 'vestir';

/** Las pestañas del taller (van en la fila de la ficha, tras «Sala»). */
export function workshopTabs(game: GameState, room: Room): TabItem<WorkTab>[] {
  const known = knownRecipes(game).filter((id) => recipesFor(room.type).includes(id));
  return [
    {
      id: 'crear',
      label: t('paneles.workshopinfo.crear'),
      icon: 'martillo',
      count: known.length + (room.type === 'alquimia' ? 1 : 0),
    },
    {
      id: 'templar',
      label: t('paneles.workshopinfo.templar'),
      icon: 'mejorar',
      count: forWork(game, room).length,
    },
    ...(room.type === 'sastreria'
      ? [{ id: 'vestir', label: t('paneles.workshopinfo.vestir'), icon: 'tijeras' } as const]
      : []),
  ];
}

/**
 * Lo del taller que va en una pestaña: en «Sala» (`tab` vacío), lo que está en marcha con la
 * explicación de si falta artesano; en las demás, lo que está en marcha y debajo lo suyo.
 */
export function WorkshopInfo({
  game,
  room,
  tab,
  onAct,
}: {
  game: GameState;
  room: Room;
  tab?: WorkTab;
  onAct?: (a: Action) => void;
}) {
  const jobs = craftsIn(game, room.id).map((c) => craftState(game, c));
  const smith =
    TRADES[room.type as Trade]?.name.m.toLowerCase() ?? t('paneles.workshopinfo.alguien');
  return (
    <div class="forge">
      {/* Las pociones guardadas, lo primero que se ve de la alquimia. */}
      <h4 class="sec-title">{t('paneles.workshopinfo.en_marcha')}</h4>
      <span class="row-sub">
        {jobs.length
          ? t('paneles.workshopinfo.trabajando_de', {
              usados: jobs.length,
              sitios: craftPlaces(room),
              puestos: craftSlots(room),
            })
          : t('paneles.workshopinfo.libre_puede_hacer_a', {
              n: craftSlots(room),
              sitios: craftPlaces(room),
            })}
      </span>
      {!tab && !game.workers.some((w) => w.room === room.id && w.trade === room.type) && (
        <span class="row-sub">
          {t('paneles.workshopinfo.sin_solo_trabaja_un', { smith, smith2: smith })}
        </span>
      )}
      {jobs.map(({ craft: c, frac, hoursLeft, walking, queued }) => {
        const rc = c.recipe ? RECIPES[c.recipe] : null;
        const dueno = c.de && game.heroes.find((h) => h.id === c.de!.hero);
        const who = c.dress && game.heroes.find((h) => h.id === c.dress!.hero);
        const what = who
          ? t('paneles.workshopinfo.vistiendo_a', { nombre: who.name })
          : c.item && c.sube
            ? c.item.rarity === 4
              ? t('paneles.workshopinfo.mejorando_a', {
                  item_name: tx(c.item.name),
                  mas: (c.item.plus ?? 0) + 1,
                })
              : t('talleres.templar.subiendo', {
                  objeto: itemName(c.item),
                  calidad: calidadArma((c.item.rarity ?? 0) + 1),
                })
            : c.item && c.temper
              ? t('paneles.workshopinfo.mejorando_a', {
                  item_name: itemName(c.item),
                  mas: (c.item.plus ?? 0) + 1,
                })
              : c.item
                ? t('paneles.workshopinfo.desmontando', { item_name: itemName(c.item) })
                : c.potion
                  ? t('talleres.pocion.preparando')
                  : t('paneles.workshopinfo.creando', { objeto: rc!.name });
        return (
          <article key={c.id} class="row forge-job">
            {who ? (
              <Portrait look={lookOf(who)} marks={marksOf(who)} scale={1} alive={false} />
            ) : c.potion ? (
              <BufferImage buf={potionIcon()} scale={2} />
            ) : (
              <ItemImage
                arma={c.item ? armaDeObjeto(c.item) : rc!.common.arma}
                modelo={modeloDe(c.item ?? rc!)}
                icon={c.item?.icon ?? rc!.icon}
                rarity={c.item?.rarity}
                plus={c.item?.plus}
                name={tx(c.item?.name)}
                scale={2}
              />
            )}
            <span class="row-info">
              <b>{what}</b>
              <span class="train-bar" aria-label={pct(frac)}>
                <i style={{ width: `${Math.round(frac * 100)}%` }} />
              </span>
              <span class={`row-sub ${hoursLeft === null && !queued ? 'room-bad' : ''}`}>
                {queued
                  ? t('paneles.workshopinfo.en_cola')
                  : hoursLeft === null
                    ? who && who.status !== 'ok'
                      ? t('paneles.workshopinfo.en_pausa_sigue_cuando', {
                          nombre: who.name,
                          mision: who.status === 'mision',
                        })
                      : (absentText(game, room) ??
                        t('paneles.workshopinfo.parado_pon_a_un', { smith }))
                    : c.ready
                      ? t('paneles.workshopinfo.listo')
                      : walking && who
                        ? t('paneles.workshopinfo.viene_de_camino', { nombre: who.name })
                        : t('paneles.workshopinfo.le_quedan', { horas: timeLeft(hoursLeft) })}
              </span>
              {dueno && (
                <span class="row-sub">{t('talleres.templar.es_de', { heroe: dueno.name })}</span>
              )}
            </span>
            {onAct && c.ready && (
              <button
                class="btn btn-gold"
                onClick={() => onAct({ type: 'collect', what: 'taller', id: c.id })}
              >
                {t('paneles.workshopinfo.recoger')}
              </button>
            )}
            {onAct && !c.ready && (
              <button class="btn btn-wood" onClick={() => onAct({ type: 'cancelCraft', id: c.id })}>
                {t('paneles.workshopinfo.cancelar')}
              </button>
            )}
          </article>
        );
      })}
      {tab === 'crear' && room.type === 'alquimia' && (
        <PotionRow game={game} room={room} onAct={onAct} />
      )}
      {tab === 'crear' &&
        (isBeta() ? (
          <TallerCrear game={game} room={room} onAct={onAct} />
        ) : (
          <CraftList game={game} room={room} onAct={onAct} />
        ))}
      {tab === 'templar' && <TemperGrid game={game} room={room} onAct={onAct} />}
      {tab === 'vestir' && room.type === 'sastreria' && (
        <DressPicker game={game} room={room} onAct={onAct} />
      )}
    </div>
  );
}

/** Lo del arcón que se trabaja en un taller: se mejora (y aún no está a tope) o se desmonta. */
function forWork(game: GameState, room: Room) {
  const undo = undoable(game, room.id);
  const suya = (it: Item) => {
    const cost = temperCost(it);
    return cost && cost.room === room.type ? cost : null;
  };
  const arcon = game.inventory.flatMap((it) => {
    const temper = suya(it);
    const unmake = undo.includes(it);
    return temper || unmake ? [{ key: it.id, it, temper, unmake, h: undefined }] : [];
  });
  // Y lo que llevan puesto los de casa, si aún se puede mejorar (desmontarlo, no).
  const lleva = puestos(game).flatMap(({ it, h }) => {
    const temper = suya(it);
    const sube = seTempla(it) && tallerDe(it) === room.type && subidaDe(it);
    return temper || sube ? [{ key: `${h.id}:${it.id}`, it, temper, unmake: false, h }] : [];
  });
  return [...arcon, ...lleva];
}

/** Crear: una fila por receta sabida; las que faltan por aprender, en una línea al final. */
/** Las pociones guardadas, en su estante (las mismas que se ven junto a las raciones). */
function PotionStock({ game }: { game: GameState }) {
  return <StockShelf items={[potionStock(game)]} />;
}

/** La poción, la receta de serie de la alquimia: no sale un objeto, suben las pociones. */
function PotionRow({
  game,
  room,
  onAct,
}: {
  game: GameState;
  room: Room;
  onAct?: (a: Action) => void;
}) {
  const why = canPotion(game, room.id);
  return (
    <>
      <PotionStock game={game} />
      <div class="rows">
        <article class="row">
          <BufferImage buf={potionIcon()} scale={2} />
          <span class="row-info">
            <b>{t('talleres.pocion.nombre')}</b>
            <span class="row-sub">
              {t('talleres.pocion.ayuda')} {hours(clockHours(POTION_HOURS))} ·{' '}
              {t('talleres.pocion.dos', { pct: Math.round(goodChance(game, room.id) * 100) })}
            </span>
            <MatCost game={game} mats={POTION_MATS} />
            <Why why={onAct && why} />
          </span>
          {onAct && (
            <button
              class="btn btn-gold"
              {...apagado(why)}
              aria-label={t('talleres.pocion.preparar')}
              onClick={() => onAct({ type: 'potion', room: room.id })}
            >
              {t('paneles.workshopinfo.crear_2')} <Icon name="coin" size={10} /> {POTION_GOLD}
            </button>
          )}
        </article>
      </div>
    </>
  );
}

function CraftList({
  game,
  room,
  onAct,
}: {
  game: GameState;
  room: Room;
  onAct?: (a: Action) => void;
}) {
  const known = knownRecipes(game);
  const all = recipesFor(room.type);
  const locked = all.filter((id) => !known.includes(id));
  return (
    <>
      <span class="row-sub">
        {t('paneles.workshopinfo.ahora_con_quien_trabaja', {
          odds_text: oddsText(qualityOdds(game, room.id)),
        })}
      </span>
      <div class="rows">
        {all
          .filter((id) => known.includes(id))
          .map((id) => {
            const rc = RECIPES[id];
            const why = canCraft(game, room.id, id);
            return (
              <article key={id} class="row">
                <ItemImage icon={rc.icon} scale={2} />
                <span class="row-info">
                  <b>{tx(rc.common.name)}</b>
                  <span class="row-sub">
                    {itemEffect({ ...rc.common, id })} · {hours(clockHours(rc.hours))} ·{' '}
                    <span
                      class={`forge-good tier-${tierOf(rc.good.rarity)}`}
                      title={tx(rc.good.name)}
                    >
                      <em>{t('paneles.workshopinfo.raro')}</em> {itemEffect({ ...rc.good, id })}
                    </span>
                  </span>
                  <MatCost game={game} mats={rc.mats} />
                  <Why why={onAct && why} />
                </span>
                {onAct && (
                  <button
                    class="btn btn-gold"
                    {...apagado(why)}
                    aria-label={t('paneles.workshopinfo.crear_por_monedas', {
                      nombre: tx(rc.common.name),
                      oro: rc.gold,
                    })}
                    onClick={() => onAct({ type: 'craft', room: room.id, recipe: id })}
                  >
                    {t('paneles.workshopinfo.crear_2')} <Icon name="coin" size={10} /> {rc.gold}
                  </button>
                )}
              </article>
            );
          })}
      </div>
      {locked.length > 0 && (
        <span class="row-sub forge-locked">
          <Icon name="pergamino" size={12} />{' '}
          {t('paneles.workshopinfo.por_aprender_desmontando_uno', {
            recetas: listNames(locked.map((id) => RECIPES[id].name)),
          })}
        </span>
      )}
    </>
  );
}

/** La ventana con las opciones de una pieza, encima de todo y con lo de detrás desenfocado. */
function VentanaPieza({
  it,
  onClose,
  children,
}: {
  it: Item;
  onClose: () => void;
  children: ComponentChildren;
}) {
  const cierra = useRef(onClose);
  cierra.current = onClose;
  useEffect(() => {
    // En captura: Escape cierra solo la ventana, no también el panel del taller.
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      cierra.current();
    };
    document.addEventListener('keydown', esc, true);
    return () => document.removeEventListener('keydown', esc, true);
  }, []);
  const nombre = itemName(it);
  // Fuera del panel: dentro, su animación descoloca lo que va en posición fija.
  return createPortal(
    <div class="equip-scrim pieza-scrim" onClick={onClose}>
      <div
        class="equip-pop pieza-pop"
        role="dialog"
        aria-label={nombre}
        onClick={(e) => e.stopPropagation()}
      >
        <h4>
          <ItemImage {...itemProps(it)} scale={2} />
          <span>{nombre}</span>
          <button class="btn-icon" aria-label={t('barra.panel.cerrar')} onClick={onClose}>
            <Icon name="close" size={10} />
          </button>
        </h4>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/**
 * Templar: una sola rejilla con lo del arcón y lo puesto que se trabaja en este taller; al tocar uno,
 * sus opciones en una ventana encima (al pie de la lista, con mucho equipo no se veían).
 */
function TemperGrid({
  game,
  room,
  onAct,
}: {
  game: GameState;
  room: Room;
  onAct?: (a: Action) => void;
}) {
  const [pick, setPick] = useState<string | null>(null);
  const [ranura, setRanura] = useState<Slot | null>(null);
  const [nivel, setNivel] = useState<Tier | null>(null);
  const work = forWork(game, room);
  if (!work.length) return <span class="row-sub">{t('paneles.workshopinfo.no_hay_nada_en')}</span>;
  const sel = work.find((w) => w.key === pick);
  // Los filtros, como en Héroes: solo lo que hay, con cuántas; si se acaban las de uno, se quita.
  const ranuras = SLOTS.map((v) => ({
    v,
    n: work.filter((w) => slotOf(w.it) === v).length,
  })).filter((x) => x.n);
  const porRanura = ranuras.some((x) => x.v === ranura) ? ranura : null;
  const deRanura = work.filter((w) => !porRanura || slotOf(w.it) === porRanura);
  const niveles = ([0, 1, 2, 3, 4] as Tier[])
    .map((v) => ({ v, n: deRanura.filter((w) => tierOf(w.it.rarity) === v).length }))
    .filter((x) => x.n);
  const porNivel = niveles.some((x) => x.v === nivel) ? nivel : null;
  const vistas = deRanura.filter((w) => porNivel === null || tierOf(w.it.rarity) === porNivel);
  return (
    <>
      <span class="row-sub">
        {t(isBeta() ? 'talleres.templar.intro' : 'paneles.workshopinfo.lo_del_arcon_que')}{' '}
        {isBeta() && <LeyendaEquipo />}
      </span>
      {ranuras.length > 1 && (
        <div class="cls-filter" role="group" aria-label={t('paneles.arcon.filtrar_por_ranura')}>
          <button class="cls-chip" aria-pressed={!porRanura} onClick={() => setRanura(null)}>
            {t('talleres.templar.todas', { n: work.length })}
          </button>
          {ranuras.map(({ v, n }) => (
            <button
              key={v}
              class="cls-chip"
              aria-pressed={porRanura === v}
              onClick={() => setRanura(porRanura === v ? null : v)}
            >
              {SLOT_NAMES[v]} <small>{n}</small>
            </button>
          ))}
        </div>
      )}
      {(niveles.length > 1 || porNivel !== null) && (
        <div class="cls-filter" role="group" aria-label={t('paneles.arcon.filtrar_por_nivel')}>
          {niveles.map(({ v, n }) => (
            <button
              key={v}
              class={`cls-chip tier-${v}`}
              aria-pressed={porNivel === v}
              onClick={() => setNivel(porNivel === v ? null : v)}
            >
              <i class="cls-dot" aria-hidden="true" />
              {RARITY_NAMES[v]} <small>{n}</small>
            </button>
          ))}
        </div>
      )}
      <ItemGrid
        label={t('paneles.workshopinfo.lo_del_arcon_para')}
        entries={vistas.map(({ it, key, h }) => ({ it, key, who: h?.name, hero: h }))}
        selected={pick}
        onPick={setPick}
      />
      {sel && (
        <VentanaPieza it={sel.it} onClose={() => setPick(null)}>
          {seTempla(sel.it) ? (
            <TemplarArma
              key={sel.key}
              game={game}
              room={room}
              it={sel.it}
              dueno={sel.h}
              onAct={onAct}
              onHecho={() => setPick(null)}
            />
          ) : (
            <article class="row item-act forge-pick">
              <span class="row-info">
                {sel.h && <DeQuien h={sel.h} />}
                {sel.temper && <b>{t('talleres.templar.mejorar_a', { n: sel.temper.to })}</b>}
                {sel.temper ? (
                  <>
                    <span class="row-sub">
                      <b class="forge-plus">
                        +1
                        {Object.keys(sel.it.bonus ?? {})[0]
                          ? ` ${Object.keys(sel.it.bonus ?? {})[0]}`
                          : ''}
                      </b>{' '}
                      · {hours(clockHours(sel.temper.hours))}
                    </span>
                    <MatCost game={game} mats={sel.temper.mats} />
                  </>
                ) : (
                  <span class="row-sub">{t('paneles.workshopinfo.ya_esta_mejorado_del')}</span>
                )}
                {!sel.h && (
                  <span class="row-sub">
                    {sel.unmake
                      ? t('paneles.workshopinfo.desmontar_se_pierde_de', {
                          pct: pct(undoChance(game, room.id)),
                        })
                      : t('paneles.workshopinfo.desmontar_ya_sabes_hacerlo')}
                  </span>
                )}
                {onAct && sel.temper && (
                  <Why why={canTemper(game, room.id, sel.it.id, sel.h?.id)} />
                )}
                {onAct &&
                  sel.unmake &&
                  canUndo(game, room.id, sel.it.id) !==
                    (sel.temper && canTemper(game, room.id, sel.it.id, sel.h?.id)) && (
                    <Why why={canUndo(game, room.id, sel.it.id)} />
                  )}
              </span>
              {onAct && (
                <span class="forge-acts">
                  {sel.temper && (
                    <button
                      class="btn btn-gold"
                      {...apagado(canTemper(game, room.id, sel.it.id, sel.h?.id))}
                      aria-label={t('paneles.workshopinfo.mejorar_a_por_monedas', {
                        item_name: itemName(sel.it),
                        to: sel.temper.to,
                        oro: sel.temper.gold,
                      })}
                      onClick={() => {
                        onAct({
                          type: 'temper',
                          room: room.id,
                          itemId: sel.it.id,
                          ...(sel.h ? { heroId: sel.h.id } : {}),
                        });
                        setPick(null);
                      }}
                    >
                      {t('paneles.workshopinfo.mejorar')} <Icon name="coin" size={10} />{' '}
                      {sel.temper.gold}
                    </button>
                  )}
                  {sel.unmake && (
                    <button
                      class="btn btn-wood"
                      {...apagado(canUndo(game, room.id, sel.it.id))}
                      onClick={() => {
                        onAct({ type: 'undoItem', room: room.id, itemId: sel.it.id });
                        setPick(null);
                      }}
                    >
                      {t('paneles.workshopinfo.desmontar')}
                    </button>
                  )}
                </span>
              )}
            </article>
          )}
        </VentanaPieza>
      )}
    </>
  );
}

/** Vestir a un héroe de casa: el tinte (los que se tienen) y la prenda, con el retrato de cómo queda. */
function DressPicker({
  game,
  room,
  onAct,
}: {
  game: GameState;
  room: Room;
  onAct?: (a: Action) => void;
}) {
  const home = game.heroes.filter((h) => h.status === 'ok');
  const [who, setWho] = useState<string | null>(null);
  const [to, setTo] = useState<Dress>({});
  const [locked, setLocked] = useState<string | null>(null);
  const h = home.find((x) => x.id === who) ?? null;
  const pick = (id: string) => {
    const x = home.find((y) => y.id === id)!;
    setWho(id);
    setTo({ ...x.dress });
    setLocked(null);
  };
  const why = h ? canDress(game, room.id, h.id, to) : null;
  return (
    <div class="dress-pick">
      <span class="row-sub">
        {t('paneles.workshopinfo.cambia_el_color_de', {
          horas: Math.round(clockHours(DRESS_HOURS)),
        })}
      </span>
      {!home.length && <span class="row-sub">{t('paneles.workshopinfo.no_hay_nadie_en')}</span>}
      <div
        class="picks dress-who"
        role="group"
        aria-label={t('paneles.workshopinfo.a_quien_vestir')}
      >
        {home.map((x) => (
          <button
            key={x.id}
            class="pick"
            aria-pressed={who === x.id}
            aria-label={t('paneles.workshopinfo.vestir_a', { nombre: x.name })}
            onClick={() => pick(x.id)}
          >
            <Portrait
              look={lookOf(x)}
              marks={marksOf(x)}
              frame={heroFrame(x)}
              scale={1}
              alive={false}
            />
            <span class="pick-name" aria-hidden="true">
              {x.name.split(' ')[0]}
            </span>
          </button>
        ))}
      </div>
      {h && (
        <div class="dress-body">
          <Portrait
            look={lookOf({ ...h, dress: to })}
            marks={marksOf(h)}
            scale={2}
            label={t('paneles.workshopinfo.asi_quedaria', { nombre: h.name })}
          />
          <div class="dress-opts">
            <div
              class="tav-swatches"
              role="radiogroup"
              aria-label={t('paneles.workshopinfo.tinte')}
            >
              <button
                role="radio"
                aria-checked={!to.dye}
                aria-label={t('paneles.workshopinfo.el_de_su_clase')}
                title={t('paneles.workshopinfo.el_de_su_clase')}
                class={`tav-swatch room-swatch house ${to.dye ? '' : 'on'}`}
                onClick={() => setTo({ ...to, dye: undefined })}
              />
              {tintsToShow(game).map((id) => {
                const off = !hasUnlock(game, `tint:${id}`);
                const label = off
                  ? t('paneles.workshopinfo.se_gana_con', {
                      nombre: TINTS[id].name,
                      unlock_source: unlockSource(`tint:${id}`),
                    })
                  : TINTS[id].name;
                return (
                  <button
                    key={id}
                    role="radio"
                    aria-checked={to.dye === id}
                    aria-disabled={off}
                    aria-label={label}
                    title={label}
                    class={`tav-swatch room-swatch ${to.dye === id ? 'on' : ''} ${off ? 'locked' : ''}`}
                    style={{ background: muestra(id) }}
                    onClick={() => {
                      if (off) return setLocked(`${label}.`);
                      setLocked(null);
                      setTo({ ...to, dye: id });
                    }}
                  >
                    {off && <Icon name="candado" size={10} />}
                  </button>
                );
              })}
            </div>
            {locked && <small class="lock-why">{locked}</small>}
            <div
              class="dress-garments"
              role="radiogroup"
              aria-label={t('paneles.workshopinfo.prenda')}
            >
              {([undefined, ...Object.keys(GARMENTS)] as (GarmentId | undefined)[]).map((g) => (
                <button
                  key={g ?? 'nada'}
                  role="radio"
                  aria-checked={to.garment === g}
                  class={`btn btn-wood`}
                  onClick={() => setTo({ ...to, garment: g })}
                >
                  {g ? GARMENTS[g].name : t('paneles.workshopinfo.sin_prenda')}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {h && onAct && (
        <button
          class="btn btn-gold room-act"
          {...apagado(why !== t('talleres.ropa.igual') && why)}
          disabled={!!why}
          onClick={() => {
            onAct({ type: 'dressAt', room: room.id, heroId: h.id, dress: to });
            setWho(null);
          }}
        >
          {t('paneles.workshopinfo.vestir_2')} <Icon name="coin" size={10} /> {DRESS_GOLD}
        </button>
      )}
      {h && onAct && <Why why={why !== t('talleres.ropa.igual') && why} />}
    </div>
  );
}
