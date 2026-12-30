/**
 * Las piezas del arcón en rejilla (las guardadas y las que llevan puestas), con sus filtros, a quién
 * dárselas y venderlas de una en una o varias a la vez. Sale en Héroes › Equipo y en la ficha de la
 * armería.
 */
import { useMemo, useState } from 'preact/hooks';
import { arconExtra, shelfOf } from '../../core/arcon';
import type { GameState, Hero, Item, ItemIcon } from '../../core/model';
import { RARITY_NAMES, itemName, perkName } from '../../data/items';
import { tierOf, type Tier } from '../../art/tiers';
import { ItemImage, itemProps } from '../ItemImage';
import { ItemFacts, ItemGrid, itemScore, type GridEntry } from '../ItemGrid';
import { CLASS_NAMES, skillName } from '../../data/labels';
import { skill, type SkillId } from '../../core/party';
import { help } from '../HoldHelp';
import { Icon } from '../icons';
import { Portrait } from '../Portrait';
import { lookOf, marksOf, memberOf, heroFrame } from '../view';
import { SLOTS, SLOT_NAMES, priceOf, slotOf, type Slot } from '../../core/gear';
import { t } from '../../textos';
import { EmptyNote } from '../EmptyNote';
import { isBeta } from '../../core/motor/beta';
import { elMejor, provecho } from '../../core/provecho';
import { GanaChapa, VaChapa, ganaTexto } from '../Provecho';
import { LeyendaEquipo } from '../PiezaCifras';
import { noPuede } from '../../core/equipar';
import { avisoPieza } from '../fichaCombate';

export interface PiezasProps {
  game: GameState;
  onEquip: (heroId: string, itemId: string) => void;
  onUnequip: (heroId: string, slot: Slot) => void;
  /** Vender (pregunta antes); `hecho`, cuando se dice que sí. */
  onSell: (itemIds: string[], hecho?: () => void) => void;
  onLock: (itemId: string, on: boolean) => void;
  onHero: (id: string) => void;
}

const isGear = (i: Item) => shelfOf(i) === 'equipo';
const inGuild = (h: Hero) => h.status === 'ok' || h.status === 'herido';

/** Lo que no cabe y se vende esta noche en una balda, con un botón para elegir qué. */
export function EstaNoche({
  items,
  n,
  cap,
  onSitio,
}: {
  items: readonly Item[];
  n: number;
  cap: number;
  onSitio?: () => void;
}) {
  if (!items.length) return null;
  return (
    <div class="arcon-noche" role="status">
      <Icon name="moon" size={20} />
      <span>
        <b>{t('paneles.arcon.noche_titulo', { n: items.length })}</b>
        <small>
          {t('paneles.arcon.noche_texto', {
            n,
            cap,
            oro: items.reduce((a, it) => a + priceOf(it), 0),
          })}
        </small>
      </span>
      {onSitio && (
        <button class="btn btn-wood" onClick={onSitio}>
          {t('paneles.arcon.hacer_sitio')}
        </button>
      )}
    </div>
  );
}

/** Botón de vender: moneda y precio. */
export function Sell({
  name,
  value,
  onSell,
  disabled,
}: {
  name: string;
  value: number;
  onSell: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      class="btn btn-wood"
      disabled={disabled}
      aria-label={t('paneles.arcon.vender_por_monedas', { nombre: name, valor: value })}
      onClick={onSell}
    >
      <Icon name="coin" size={12} /> {value}
    </button>
  );
}

type Filter = 'todo' | Slot;
/** U3: el filtro por ranura, iconos pequeños en la fila del recuento (no otra fila de pestañas). */
const SLOT_ICON: Record<Slot, ItemIcon> = {
  arma: 'espada',
  cuerpo: 'coraza',
  complemento: 'amuleto',
};

/** A quién se da un objeto: los retratos de los de casa, con lo que gana cada uno. */
function GivePicks({
  game,
  it,
  takers,
  onGive,
}: {
  game: GameState;
  it: Item;
  takers: Hero[];
  onGive: (heroId: string) => void;
}) {
  // Con Beta (Armas): un arma, solo a quien la puede llevar; un escudo, si le queda mano.
  const quienes = takers.filter((h) => noPuede(h, it) !== 'clase');
  // Y lo que gana cada uno en la pelea: de más a menos, y el que más partido le saca, resaltado.
  const provs = useMemo(
    () =>
      new Map(
        isBeta()
          ? quienes
              .filter((h) => !noPuede(h, it))
              .map((h) => [h.id, provecho(h, it, { fac: game.fac, arbol: game.arbol })] as const)
          : [],
      ),
    [it, game.heroes, game.fac],
  );
  if (provs.size)
    quienes.sort((a, b) => (provs.get(b.id)?.gana ?? -9) - (provs.get(a.id)?.gana ?? -9));
  const mejor = elMejor(quienes.map((h) => provs.get(h.id)));
  return (
    <div
      class="picks arcon-picks"
      role="group"
      aria-label={t('paneles.arcon.a_quien_le_das', { item_name: itemName(it) })}
    >
      {quienes.map((h, i) => {
        const prov = provs.get(h.id);
        const slot = slotOf(it) ?? 'arma';
        const was = h.worn?.[slot];
        const sinMano = noPuede(h, it) === 'manos';
        // Cómo le queda lo que mejora el objeto: de su cifra de ahora a la nueva.
        const gains = (Object.keys(it.bonus ?? {}) as SkillId[]).map((k) => {
          const now = skill(memberOf(h, game.fac), k);
          const then = skill(memberOf({ ...h, worn: { ...h.worn, [slot]: it } }, game.fac), k);
          return { k, now, then };
        });
        // Con Beta: si ya le da ese efecto otra pieza, que lo diga (T2.4: dos no se suman).
        const aviso = isBeta() ? avisoPieza(h.worn, slot, it) : null;
        const efecto = it.perk ? perkName(it.perk) : '';
        return (
          <button
            key={h.id}
            class={`pick ${i === mejor ? 'is-mejor' : ''}`}
            disabled={sinMano}
            aria-label={[
              t('paneles.arcon.darselo_a', { nombre: h.name }),
              t('paneles.arcon.de_nivel', { clase: CLASS_NAMES[h.cls][h.sex], nivel: h.lvl }),
              was
                ? t('paneles.arcon.cambia', { objeto: itemName(was) })
                : t('paneles.arcon.libre', { ranura: SLOT_NAMES[slot].toLowerCase() }),
              ...gains.map((g) =>
                t('paneles.arcon.sube', { hab: skillName(g.k), antes: g.now, despues: g.then }),
              ),
              ...(aviso ? [aviso] : []),
              ...(sinMano ? [t('ficha.arma.sin_mano')] : []),
              ...(prov && ganaTexto(prov) ? [ganaTexto(prov)] : []),
            ].join('. ')}
            onClick={() => onGive(h.id)}
          >
            <Portrait
              look={lookOf(h)}
              marks={marksOf(h)}
              frame={heroFrame(h)}
              scale={1}
              alive={false}
            />
            {prov && <GanaChapa p={prov} />}
            {prov && <VaChapa p={prov} it={it} />}
            <span class="pick-name" aria-hidden="true">
              {h.name.split(' ')[0]}
            </span>
            <span class="pick-skills" aria-hidden="true">
              <span>
                {CLASS_NAMES[h.cls][h.sex]} · {h.lvl}
              </span>
              {gains.map((g) => (
                <span key={g.k} class={g.then > g.now ? 'up' : ''}>
                  {t('paneles.arcon.sube_corto', {
                    hab: skillName(g.k).slice(0, 3),
                    antes: g.now,
                    despues: g.then,
                  })}
                </span>
              ))}
              <span class="pick-gear">
                {sinMano
                  ? t('ficha.arma.sin_mano')
                  : was
                    ? t('paneles.arcon.cambia', { objeto: itemName(was) })
                    : t('paneles.arcon.libre', { ranura: SLOT_NAMES[slot].toLowerCase() })}
              </span>
              {aviso && (
                <span class="pick-aviso" title={aviso}>
                  <Icon name="star" size={10} /> {t('ficha.combate.no_se_suma_corto', { efecto })}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function PiezasArcon({
  game,
  cap,
  onEquip,
  onUnequip,
  onSell,
  onLock,
  onHero,
}: PiezasProps & { cap: number }) {
  const stock = game.inventory.filter(isGear);
  const worn = game.heroes
    .filter((h) => h.status !== 'muerto')
    .flatMap((h) =>
      SLOTS.flatMap((slot) => (h.worn?.[slot] ? [{ h, slot, it: h.worn[slot]! }] : [])),
    );
  const takers = game.heroes.filter(inGuild);
  const [giving, setGiving] = useState(false);
  const [filter, setFilter] = useState<Filter>('todo');
  const [sel, setSel] = useState<string | null>(null);
  // Filtro por nivel (con el contador de cada uno); se suma al de la ranura.
  const [tier, setTier] = useState<Tier | null>(null);
  /** Vender varias: las marcadas (null, no se está vendiendo). */
  const [marcadas, setMarcadas] = useState<ReadonlySet<string> | null>(null);
  const extra = arconExtra(game).filter(isGear);
  const seVan = new Set(extra.map((it) => it.id));

  if (marcadas)
    return (
      <VenderVarias
        items={stock}
        marcadas={marcadas}
        onMarcar={setMarcadas}
        onNo={() => setMarcadas(null)}
        onSell={(ids) => onSell(ids, () => setMarcadas(null))}
      />
    );

  const inSlot = (it: Item) => filter === 'todo' || slotOf(it) === filter;
  const fits = (it: Item) => inSlot(it) && (tier === null || tierOf(it.rarity) === tier);
  // El arcón y lo puesto juntos: primero lo que se va esta noche y luego lo mejor; lo puesto lleva
  // el retrato de quien lo lleva.
  const all: (GridEntry & { heroId?: string; slot?: Slot; canTake?: boolean })[] = [
    ...stock.map((it) => ({
      it,
      key: `a:${it.id}`,
      ...(seVan.has(it.id) ? { noche: true } : {}),
      ...(it.candado ? { candado: true } : {}),
    })),
    ...worn.map(({ h, slot, it }) => ({
      it,
      key: `p:${h.id}:${slot}`,
      who: h.name,
      hero: h,
      heroId: h.id,
      slot,
      canTake: inGuild(h),
    })),
  ];
  const entries = all
    .filter((e) => fits(e.it))
    .sort((a, b) => Number(!!b.noche) - Number(!!a.noche) || itemScore(b.it) - itemScore(a.it));
  // Cuántos hay de cada nivel (en la ranura elegida), del mejor al peor.
  const tiers = new Map<Tier, { n: number; name: string }>();
  for (const e of all.filter((x) => inSlot(x.it))) {
    const t = tierOf(e.it.rarity);
    const name = RARITY_NAMES[e.it.rarity ?? 0];
    tiers.set(t, { n: (tiers.get(t)?.n ?? 0) + 1, name });
  }
  const tierList = [...tiers.entries()].sort((a, b) => b[0] - a[0]);
  const chosen = entries.find((e) => e.key === sel);

  return (
    <>
      <EstaNoche
        items={extra}
        n={stock.length}
        cap={cap}
        onSitio={() => setMarcadas(new Set(seVan))}
      />
      <div class="item-count">
        <span class="slot-pips" role="group" aria-label={t('paneles.arcon.filtrar_por_ranura')}>
          {(['todo', ...SLOTS] as Filter[]).map((f) => (
            <button
              key={f}
              class="slot-pip"
              aria-pressed={filter === f}
              aria-label={f === 'todo' ? t('paneles.arcon.todo') : SLOT_NAMES[f]}
              title={f === 'todo' ? t('paneles.arcon.todo') : SLOT_NAMES[f]}
              onClick={() => {
                setFilter(f);
                setTier(null);
                setSel(null);
              }}
            >
              {f === 'todo' ? (
                t('paneles.arcon.todo')
              ) : (
                <ItemImage icon={SLOT_ICON[f]} name="" scale={1} />
              )}
            </button>
          ))}
        </span>
        {tierList.length > 1 && (
          <span class="tier-pips" role="group" aria-label={t('paneles.arcon.filtrar_por_nivel')}>
            {tierList.map(([t, { n, name }]) => (
              <button
                key={t}
                class={`tier-pip tier-${t}`}
                aria-pressed={tier === t}
                aria-label={`${name}: ${n}`}
                title={name}
                onClick={() => {
                  setTier(tier === t ? null : t);
                  setSel(null);
                }}
              >
                <i />
                {n}
              </button>
            ))}
          </span>
        )}
        {isBeta() && <LeyendaEquipo />}
        {stock.length > 0 && (
          <button
            class="btn btn-wood item-sell"
            aria-label={t('paneles.arcon.vender_varias')}
            onClick={() => {
              setSel(null);
              setMarcadas(new Set());
            }}
          >
            {t('paneles.arcon.vender')}
          </button>
        )}
      </div>
      {!entries.length && (
        <EmptyNote
          text={
            filter === 'todo'
              ? t('paneles.arcon.vacio_los_encargos_con')
              : t('paneles.arcon.nada_de_esta_ranura')
          }
        />
      )}
      <ItemGrid
        label={t('paneles.arcon.equipo')}
        entries={entries}
        selected={sel}
        onPick={(k) => {
          setSel(k);
          setGiving(false);
        }}
      />
      {chosen && (
        <div class="item-bar">
          {giving && !chosen.who && (
            <GivePicks
              game={game}
              it={chosen.it}
              takers={takers}
              onGive={(h) => {
                onEquip(h, chosen.it.id);
                setGiving(false);
                setSel(null);
              }}
            />
          )}
          <div class="item-bar-row">
            <span class={`act-slot tier-${tierOf(chosen.it.rarity)}`} aria-hidden="true">
              <ItemImage {...itemProps(chosen.it)} plus={0} scale={1} />
            </span>
            <b class="item-bar-name">
              {itemName(chosen.it)}
              <small> · {RARITY_NAMES[chosen.it.rarity ?? 0]}</small>
            </b>
            {chosen.who ? (
              <>
                <button class="btn btn-wood" onClick={() => onHero(chosen.heroId!)}>
                  <Icon name="heroe" size={12} /> {chosen.who.split(' ')[0]}
                </button>
                {chosen.canTake && (
                  <button
                    class="btn btn-wood"
                    onClick={() => {
                      onUnequip(chosen.heroId!, chosen.slot!);
                      setSel(null);
                    }}
                  >
                    {t('paneles.arcon.quitar')}
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  class="btn btn-wood"
                  disabled={!takers.length}
                  aria-expanded={giving}
                  aria-pressed={giving}
                  onClick={() => setGiving(!giving)}
                >
                  <Icon name="heroe" size={12} /> {t('paneles.arcon.dar')}
                </button>
                <button
                  class="btn btn-wood item-lock"
                  aria-pressed={!!chosen.it.candado}
                  aria-label={t(
                    chosen.it.candado ? 'paneles.arcon.quitar_candado' : 'paneles.arcon.candado',
                    { nombre: itemName(chosen.it) },
                  )}
                  {...help(t('paneles.arcon.candado_ayuda'))}
                  onClick={() => onLock(chosen.it.id, !chosen.it.candado)}
                >
                  <Icon name="candado" size={14} />
                </button>
                <Sell
                  name={itemName(chosen.it)}
                  value={priceOf(chosen.it)}
                  disabled={!!chosen.it.candado}
                  onSell={() => {
                    onSell([chosen.it.id]);
                    setSel(null);
                  }}
                />
              </>
            )}
          </div>
          <ItemFacts it={chosen.it} />
        </div>
      )}
    </>
  );
}

/**
 * Vender varias piezas: se marcan en la rejilla (lo más barato primero) o de golpe por calidad, y
 * abajo se ve cuántas van y lo que dan. Lo que lleva candado no sale.
 */
function VenderVarias({
  items,
  marcadas,
  onMarcar,
  onNo,
  onSell,
}: {
  items: readonly Item[];
  marcadas: ReadonlySet<string>;
  onMarcar: (ids: ReadonlySet<string>) => void;
  onNo: () => void;
  onSell: (ids: string[]) => void;
}) {
  const list = items
    .filter((it) => !it.candado)
    .sort((a, b) => priceOf(a) - priceOf(b) || itemScore(a) - itemScore(b));
  const van = list.filter((it) => marcadas.has(it.id));
  const rarezas = [...new Set(list.map((it) => it.rarity ?? 0))].sort((a, b) => a - b);
  const conCandado = items.length - list.length;
  return (
    <>
      <div class="sell-head">
        <b>{t('paneles.arcon.marca_que_vender')}</b>
        <button class="btn btn-wood" onClick={onNo}>
          {t('paneles.arcon.cancelar')}
        </button>
      </div>
      <div class="sell-kinds" role="group" aria-label={t('paneles.arcon.marcar_por_calidad')}>
        {rarezas.map((r) => {
          const ids = list.filter((it) => (it.rarity ?? 0) === r).map((it) => it.id);
          const todas = ids.every((id) => marcadas.has(id));
          return (
            <button
              key={r}
              class={`sell-kind tier-${tierOf(r)}`}
              aria-pressed={todas}
              onClick={() => {
                const next = new Set(marcadas);
                for (const id of ids) {
                  if (todas) next.delete(id);
                  else next.add(id);
                }
                onMarcar(next);
              }}
            >
              <i />
              {t('paneles.arcon.calidad_n', { calidad: RARITY_NAMES[r], n: ids.length })}
            </button>
          );
        })}
      </div>
      <ItemGrid
        label={t('paneles.arcon.marca_que_vender')}
        entries={list.map((it) => ({
          it,
          key: it.id,
          marca: marcadas.has(it.id),
          precio: priceOf(it),
        }))}
        selected={null}
        onPick={(id) => {
          if (!id) return;
          const next = new Set(marcadas);
          if (!next.delete(id)) next.add(id);
          onMarcar(next);
        }}
      />
      {conCandado > 0 && (
        <p class="row-sub item-hint">{t('paneles.arcon.con_candado', { n: conCandado })}</p>
      )}
      <div class="item-bar sell-bar">
        <p class="sell-total" role="status">
          <span>{t('paneles.arcon.marcadas', { n: van.length })}</span>
          <b>
            <Icon name="coin" size={16} /> {van.reduce((a, it) => a + priceOf(it), 0)}
          </b>
        </p>
        <button
          class="btn btn-gold"
          disabled={!van.length}
          onClick={() => onSell(van.map((it) => it.id))}
        >
          {t('paneles.arcon.vender_marcadas', { n: van.length })}
        </button>
      </div>
    </>
  );
}
