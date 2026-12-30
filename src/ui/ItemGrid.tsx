/**
 * El equipo en rejilla: cada objeto es una casilla que dice de un vistazo su rareza (el marco),
 * la mejora del taller (+N), si tiene ventaja (estrella), lo que sube (dos fichas, la principal
 * más grande) y quién lo lleva (su retrato). Un toque corto la elige; manteniendo pulsado (o con
 * el ratón encima) sale un recuadro con todo lo demás.
 */
import { tierOf } from '../art/tiers';
import { createPortal } from 'preact/compat';
import { useEffect, useRef, useState } from 'preact/hooks';
import { tallerDe, temperCost } from '../core/crafting';
import { subidaDe } from '../core/templado';
import { SLOT_NAMES, priceOf, slotOf } from '../core/gear';
import type { Hero, Item } from '../core/model';
import type { SkillId } from '../core/party';
import { RARITY_NAMES, itemName, perkLine, perkName, perkText } from '../data/items';
import { isBeta } from '../core/motor/beta';
import { PiezaPelea, piezaResumen } from './fichaCombate';
import type { Provecho } from '../core/provecho';
import { GanaChapa, VaChapa, ganaTexto } from './Provecho';
import { PiezaCifras } from './PiezaCifras';
import { ROOMS } from '../data/rooms';
import { haptic } from '../platform/haptics';
import { PorTandas } from './PorTandas';
import { ItemImage, itemProps, modeloDe } from './ItemImage';
import { ARMAS, armaDeObjeto } from '../core/armas';
import { ArmaLinea, TipoIcon } from './armaVista';
import { Icon } from './icons';
import { Portrait } from './Portrait';
import { heroFrame, lookOf } from './view';
import { t, tx } from '../textos';
import { skillName } from '../data/labels';

/** Lo que dura la pulsación larga (la misma que la ayuda de `HoldHelp`). */
const HOLD_MS = 450;

export const SKILL_SHORT: Record<SkillId, string> = {
  Combate: 'CMB',
  Trampas: 'TRA',
  Arcano: 'ARC',
  Supervivencia: 'SUP',
};

/** Lo que sube un objeto, con la mejora del taller sumada a lo principal (como en `gearOf`). */
export function itemStats(it: Item): { k: SkillId; n: number; base: number }[] {
  return (Object.entries(it.bonus ?? {}) as [SkillId, number][]).map(([k, v], i) => ({
    k,
    n: v + (i === 0 ? (it.plus ?? 0) : 0),
    base: v,
  }));
}

/** Para ordenar: lo mejor primero (nivel, mejora y lo que sube). */
export const itemScore = (it: Item) =>
  tierOf(it.rarity) * 100 + (it.plus ?? 0) * 10 + itemStats(it).reduce((a, s) => a + s.n, 0);

export interface GridEntry {
  it: Item;
  /** Quién lo lleva puesto (su nombre), si alguien. */
  who?: string;
  /** Y su retrato, en la esquina de la casilla. */
  hero?: Hero;
  /** Clave única en la rejilla (un objeto puesto y otro del arcón pueden compartir id). */
  key: string;
  /** Con Beta, al equipar: su efecto ya se lo da otra pieza que lleva (dos no se suman, T2.4). */
  aviso?: string;
  /** Con Beta, al equipar: por qué no se la puede poner (otra clase, sin mano): en gris y al final. */
  no?: string;
  /** Con Beta, al equipar: lo que gana con ella, y si es de las mejores para él (resaltada). */
  prov?: Provecho;
  mejor?: boolean;
  /** Se vende esta noche si no se hace sitio (la luna) o lleva candado. */
  noche?: boolean;
  candado?: boolean;
  /** Vendiendo varias: si está marcada, y lo que dan por ella (en vez de lo que sube). */
  marca?: boolean;
  precio?: number;
}

/**
 * Mantener pulsado (o el ratón encima) para leer una pieza. `gesto` va en el botón; `leido()`, al
 * principio de su clic: si la pulsación fue para leer, ese toque no hace nada más.
 */
export function useMantener(abre: () => void, cierra: () => void) {
  const hold = useRef<{ t: number; x: number; y: number; fired: boolean } | null>(null);
  const suelta = () => {
    if (hold.current) clearTimeout(hold.current.t);
  };
  useEffect(() => suelta, []);
  return {
    gesto: {
      onPointerDown: (ev: PointerEvent) => {
        if (ev.pointerType === 'mouse') return;
        const t = window.setTimeout(() => {
          if (!hold.current) return;
          hold.current.fired = true;
          haptic('select');
          abre();
        }, HOLD_MS);
        hold.current = { t, x: ev.clientX, y: ev.clientY, fired: false };
      },
      onPointerMove: (ev: PointerEvent) => {
        const h = hold.current;
        if (h && !h.fired && Math.hypot(ev.clientX - h.x, ev.clientY - h.y) > 8) {
          clearTimeout(h.t);
          hold.current = null;
        }
      },
      onPointerUp: suelta,
      onPointerCancel: suelta,
      onPointerEnter: (ev: PointerEvent) => {
        if (ev.pointerType === 'mouse') abre();
      },
      onPointerLeave: (ev: PointerEvent) => {
        if (ev.pointerType === 'mouse') cierra();
      },
      onContextMenu: (ev: Event) => ev.preventDefault(),
    },
    leido: () => {
      const f = !!hold.current?.fired;
      hold.current = null;
      return f;
    },
  };
}

/** Con el dedo, el recuadro se queda hasta el siguiente toque (en cualquier sitio). */
export function useCierraTip(abierto: unknown, cierra: () => void) {
  useEffect(() => {
    if (!abierto) return;
    const off = (ev: PointerEvent) => {
      if (ev.pointerType !== 'mouse') cierra();
    };
    const t = setTimeout(() => document.addEventListener('pointerdown', off, true), 0);
    return () => {
      clearTimeout(t);
      document.removeEventListener('pointerdown', off, true);
    };
  }, [abierto]);
}

/** Dónde va el recuadro de una casilla: debajo o, si no cabe, encima. */
export function tipSitio(at: DOMRect) {
  const W = Math.min(300, innerWidth - 16);
  const left = Math.max(8, Math.min(innerWidth - W - 8, at.left + at.width / 2 - W / 2));
  return at.bottom + 260 < innerHeight || at.top < 260
    ? { left: `${left}px`, top: `${at.bottom + 10}px`, width: `${W}px` }
    : { left: `${left}px`, bottom: `${innerHeight - at.top + 10}px`, width: `${W}px` };
}

/** Una casilla. */
export function ItemTile({
  e,
  selected,
  onPick,
  onTip,
}: {
  e: GridEntry;
  selected: boolean;
  onPick: () => void;
  onTip: (el: HTMLElement | null) => void;
}) {
  const { it, who, hero, aviso, no, prov, mejor, noche, candado, marca, precio } = e;
  const arma = isBeta() ? armaDeObjeto(it) : null;
  const tipo = arma && ARMAS[arma].tipo;
  const stats = itemStats(it);
  // Dos fichas como mucho, la mayor primero; solo se agranda si sube más que la otra.
  const chips = [...stats].sort((a, b) => b.n - a.n).slice(0, 2);
  const tie = chips.length === 2 && chips[0]!.n === chips[1]!.n;
  const ref = useRef<HTMLButtonElement>(null);
  const { gesto, leido } = useMantener(
    () => onTip(ref.current),
    () => onTip(null),
  );
  const label = [
    itemName(it),
    RARITY_NAMES[it.rarity ?? 0],
    ...(isBeta()
      ? [piezaResumen(it)]
      : [...stats.map((s) => `+${s.n} ${s.k}`), it.perk ? perkLine(it.perk) : '']),
    who ? t('ficha.itemgrid.lo_lleva', { quien: who }) : '',
    aviso ?? '',
    no ?? '',
    prov ? ganaTexto(prov) : '',
    noche ? t('paneles.arcon.se_va') : '',
    candado ? t('paneles.arcon.lleva_candado') : '',
    precio !== undefined ? t('ficha.itemgrid.vale_monedas', { price_of: precio }) : '',
  ]
    .filter(Boolean)
    .join(', ');
  return (
    <button
      ref={ref}
      class={`item-tile tier-${tierOf(it.rarity)} ${selected || marca ? 'is-sel' : ''} ${no ? 'is-no' : ''} ${mejor ? 'is-mejor' : ''}`}
      aria-label={label}
      aria-disabled={no ? true : undefined}
      aria-pressed={selected || !!marca}
      {...gesto}
      onClick={() => {
        // Lo que se mantuvo pulsado para leer no se elige al soltar.
        if (leido()) return;
        // La que no se puede poner solo se lee.
        if (no) return onTip(ref.current);
        // El recuadro taparía lo que sale al elegirla.
        onTip(null);
        onPick();
      }}
    >
      {it.plus ? <b class="item-plus">+{it.plus}</b> : null}
      {it.perk && (
        <span class={`item-perk ${aviso ? 'is-repe' : ''}`}>
          <Icon name="star" size={10} />
        </span>
      )}
      <ItemImage
        icon={it.icon ?? 'espada'}
        rarity={it.rarity}
        name={tx(it.name)}
        arma={arma}
        modelo={modeloDe(it)}
        scale={3}
      />
      {tipo && !no && <TipoIcon tipo={tipo} size={12} />}
      {prov && <GanaChapa p={prov} />}
      {prov && <VaChapa p={prov} it={it} />}
      {no && <span class="item-no">{no}</span>}
      {(noche || candado) && (
        <span class={`item-tag ${noche ? 'is-noche' : ''}`} aria-hidden="true">
          <Icon name={noche ? 'moon' : 'candado'} size={12} />
        </span>
      )}
      {marca !== undefined && (
        <span class={`item-marca ${marca ? 'is-on' : ''}`} aria-hidden="true">
          {marca && <Icon name="check" size={12} />}
        </span>
      )}
      {precio !== undefined ? (
        <span class="item-precio">
          <Icon name="coin" size={10} /> {precio}
        </span>
      ) : no ? null : isBeta() ? (
        // Con Beta (T2.3): lo que da en la pelea, en iconos, o, si nada, su ventaja.
        <PiezaCifras it={it} size={12} />
      ) : (
        <span class="item-chips">
          {chips.map((s, i) => (
            <span
              key={s.k}
              class={`item-chip skill-${SKILL_SHORT[s.k]} ${i || tie ? '' : 'is-main'}`}
            >
              {t('ficha.itemgrid.chapa', { hab: t(`etiquetas.habilidades_corto.${s.k}`), n: s.n })}
            </span>
          ))}
        </span>
      )}
      {hero && (
        <span class="item-who" aria-hidden="true">
          <Portrait look={lookOf(hero)} scale={1} alive={false} frame={heroFrame(hero)} />
        </span>
      )}
    </button>
  );
}

/** El recuadro con todo lo de un objeto, pegado a su casilla (debajo o, si no cabe, encima). */
/** Lo que sube, su ventaja y si se puede mejorar (en el recuadro y en la barra del elegido, U3). */
export function ItemFacts({ it }: { it: Item }) {
  const cost = temperCost(it);
  if (isBeta()) {
    // Con Beta (T2.3): lo que da en la pelea por su ranura, su ventaja y, al pie, lo de los encargos.
    const stats = itemStats(it);
    return (
      <>
        <ArmaLinea it={it} />
        <PiezaPelea it={it} />
        {cost && (
          <small class="item-tip-more">
            {t('ficha.itemgrid.se_puede_mejorar_a', {
              to: cost.to,
              sala: ROOMS[cost.room].name.toLowerCase(),
            })}
          </small>
        )}
        {subidaDe(it)?.sin && (
          <small class="item-tip-more">
            {t('ficha.itemgrid.puede_subir', { sala: ROOMS[tallerDe(it)].name.toLowerCase() })}
          </small>
        )}
        {stats.length > 0 && (
          <small class="item-tip-encargos">
            <span>{t('ficha.combate.en_los_encargos')}</span>{' '}
            {stats
              .map((s) => t('ficha.itemgrid.sube', { n: s.n, hab: skillName(s.k) }))
              .join(' · ')}
          </small>
        )}
      </>
    );
  }
  return (
    <div class="item-tip-stats">
      {itemStats(it).map((s) => (
        <span key={s.k}>
          <b class={`item-chip skill-${SKILL_SHORT[s.k]}`}>
            {t(`etiquetas.habilidades_corto.${s.k}`)}
          </b>{' '}
          {t('ficha.itemgrid.sube', { n: s.n, hab: skillName(s.k) })}
          {s.n !== s.base && (
            <small> {t('ficha.itemgrid.del_taller', { base: s.base, taller: s.n - s.base })}</small>
          )}
        </span>
      ))}
      {it.perk && (
        <span>
          <Icon name="star" size={12} /> <b>{perkName(it.perk)}:</b> {perkText(it.perk)}
        </span>
      )}
      {cost ? (
        <small>
          {t('ficha.itemgrid.se_puede_mejorar_a', {
            to: cost.to,
            sala: ROOMS[cost.room].name.toLowerCase(),
          })}
        </small>
      ) : it.plus ? (
        <small>{t('ficha.itemgrid.mejorado_del_todo_no')}</small>
      ) : null}
    </div>
  );
}

export function ItemTip({ e, at }: { e: Omit<GridEntry, 'key'>; at: DOMRect }) {
  const { it, who, aviso, no } = e;
  const slot = slotOf(it);
  return (
    <div class={`item-tip tier-${tierOf(it.rarity)}`} role="tooltip" style={tipSitio(at)}>
      <div class="item-tip-head">
        <span class={`item-tip-icon tier-${tierOf(it.rarity)}`}>
          <ItemImage {...itemProps(it)} plus={0} scale={2} />
        </span>
        <span>
          <b>
            {tx(it.name)}
            {it.plus ? <span class="item-tip-plus"> +{it.plus}</span> : null}
          </b>
          <em>
            {RARITY_NAMES[it.rarity ?? 0]}
            {slot ? ` · ${SLOT_NAMES[slot]}` : ''}
          </em>
        </span>
      </div>
      <ItemFacts it={it} />
      {aviso && <small class="combate-aviso">{aviso}</small>}
      {no && <small class="combate-aviso">{no}</small>}
      {it.desc && <p class="item-tip-desc">«{tx(it.desc)}»</p>}
      <div class="item-tip-foot">
        <span>
          {who ? t('ficha.itemgrid.lo_lleva_2', { quien: who }) : t('ficha.itemgrid.en_el_arcon')}
        </span>
        <span>{t('ficha.itemgrid.vale_monedas', { price_of: priceOf(it) })}</span>
      </div>
    </div>
  );
}

/** Cuántas casillas se montan de cada vez: algo más de lo que cabe en un móvil sin deslizar. */
const TANDA = 28;

/**
 * La rejilla. `selected` y `onPick` son la casilla elegida (un toque); el recuadro lo lleva ella
 * sola (pulsación larga en el móvil, ratón encima en el ordenador) y se va con el siguiente toque.
 */
export function ItemGrid({
  entries,
  selected,
  onPick,
  label,
  tut,
}: {
  entries: GridEntry[];
  selected: string | null;
  onPick: (key: string | null) => void;
  label: string;
  /** Para que el tutorial la señale. */
  tut?: string;
}) {
  const [tip, setTip] = useState<{ key: string; at: DOMRect } | null>(null);
  useCierraTip(tip, () => setTip(null));
  const shown = tip && entries.find((e) => e.key === tip.key);
  return (
    <>
      <PorTandas
        class="item-grid"
        role="group"
        aria-label={label}
        data-tut={tut}
        n={entries.length}
        tanda={TANDA}
        forma="hueco-casilla"
        ya
      >
        {(i) => {
          const e = entries[i]!;
          return (
            <ItemTile
              key={e.key}
              e={e}
              selected={selected === e.key}
              onPick={() => onPick(selected === e.key ? null : e.key)}
              onTip={(el) => setTip(el ? { key: e.key, at: el.getBoundingClientRect() } : null)}
            />
          );
        }}
      </PorTandas>
      {/* Fuera del panel: dentro, su animación descoloca lo que va en posición fija. */}
      {shown && tip && createPortal(<ItemTip e={shown} at={tip.at} />, document.body)}
    </>
  );
}
