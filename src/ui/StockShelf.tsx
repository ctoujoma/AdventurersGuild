/**
 * Lo guardado en una sala, a la vista (raciones, jarras, pociones, oro): sobre una balda como la
 * del almacén, cada cosa con su dibujo grande, cuántas hay de cuántas caben y cómo de llena está.
 * Si caben pocas (las pociones), un hueco por cada una: las que hay, las que se preparan y las que
 * faltan; si caben muchas, una barra. Debajo, una nota corta (cuánto dura, cuánto sube).
 */
import type { ComponentChildren } from 'preact';
import { help } from './HoldHelp';
import { potionIcon } from '../art/items';
import { potionCap, potionsBrewing } from '../core/crafting';
import type { GameState } from '../core/model';
import { BufferImage } from './BufferImage';
import { arconCap, arconUse, SHELVES } from '../core/arcon';
import { TROPHY_APPEAL, TROPHY_SLOTS } from '../core/balance';
import { Icon } from './icons';
import { t } from '../textos';

export interface Stock {
  key: string;
  /** El nombre corto («Raciones»). */
  label: string;
  n: number;
  cap: number;
  /** Su dibujo, en grande (en los huecos se usa el mismo). */
  icon: ComponentChildren;
  /** Un hueco por cada una en lugar de la barra (para lo que cabe poco). */
  slots?: boolean;
  /** De las que faltan, cuántas se están haciendo (sus huecos, a medio llenar). */
  coming?: number;
  /** Lo que se dice al mantener pulsado. */
  info?: string;
  /** La nota de debajo y si es un aviso. */
  note?: ComponentChildren;
  warn?: boolean;
  /** Sin el rojo de «queda poco» (el oro: tener poco en una cámara grande no es un aviso). */
  calm?: boolean;
  /** Sin tope (los trofeos): solo cuántos hay, sin «/tope» ni barra. */
  open?: boolean;
  /** Al tocarlo, lleva a donde se ve (la pestaña del arcón). */
  go?: () => void;
}

/** Por debajo de esto (en parte de lo que cabe), la barra se pone en rojo. */
const LOW = 0.15;

/** `row`: todo en una fila, repartida a partes iguales (las baldas del arcón). */
export function StockShelf({ items, row }: { items: Stock[]; row?: boolean }) {
  return (
    <div class={`stock-shelf ${row ? 'is-row' : ''}`}>
      {items.map((s) => {
        const f = s.cap > 0 ? Math.min(1, s.n / s.cap) : 0;
        const state = s.open
          ? ''
          : s.cap > 0 && s.n >= s.cap
            ? 'is-full'
            : f < LOW && !s.calm
              ? 'is-low'
              : '';
        return (
          <div
            key={s.key}
            class={`stock ${state} ${s.go ? 'is-link' : ''}`}
            {...(s.info ? help(s.info) : {})}
            {...(s.go
              ? {
                  role: 'button',
                  tabIndex: 0,
                  onClick: s.go,
                  onKeyDown: (e: KeyboardEvent) => {
                    if (e.key !== 'Enter' && e.key !== ' ') return;
                    e.preventDefault();
                    s.go!();
                  },
                }
              : {})}
          >
            <span class="stock-top">
              <span class="stock-icon" aria-hidden="true">
                {s.icon}
              </span>
              <span class="stock-num">
                <b>
                  {s.n}
                  {!s.open && <small>/{s.cap}</small>}
                </b>
                <span class="stock-label">{s.label}</span>
              </span>
            </span>
            {s.open ? null : s.slots ? (
              <span class="stock-slots" aria-hidden="true">
                {Array.from({ length: s.cap }, (_, i) => (
                  <span
                    key={i}
                    class={`stock-slot ${i < s.n ? 'is-on' : i < s.n + (s.coming ?? 0) ? 'is-coming' : ''}`}
                  >
                    {s.icon}
                  </span>
                ))}
              </span>
            ) : (
              <span class="stock-bar" aria-hidden="true">
                <i style={{ width: `${Math.round(f * 100)}%` }} />
              </span>
            )}
            {s.note && <small class={`stock-note ${s.warn ? 'is-warn' : ''}`}>{s.note}</small>}
          </div>
        );
      })}
    </div>
  );
}

/** Las pociones de la alquimia en el estante: un hueco por cada una que cabe. */
export function potionStock(game: GameState): Stock {
  const coming = Math.min(potionsBrewing(game), Math.max(0, potionCap(game) - (game.potions ?? 0)));
  return {
    key: 'pociones',
    label: t('paneles.room.estante.pociones'),
    n: game.potions ?? 0,
    cap: potionCap(game),
    icon: <BufferImage buf={potionIcon()} scale={2} />,
    slots: true,
    coming,
    info: t('talleres.pocion.ayuda'),
    ...(coming ? { note: t('paneles.room.estante.en_marcha', { n: coming }) } : {}),
  };
}

/** Las pestañas del arcón, a las que lleva tocar cada balda. */
export type ArconShelf = 'equipo' | 'tesoros' | 'trofeos';

/**
 * Las dos baldas del arcón (equipo y tesoros): cuántas cosas hay de cuántas caben. Detrás, los
 * trofeos: sin tope, solo cuántos hay y cuántos lucen en la pared del salón. Con `go`, tocar cada
 * una lleva a su pestaña del arcón.
 */
export function arconStock(game: GameState, go?: (tab: ArconShelf) => void): Stock[] {
  const n = game.trophies.length;
  const trophies: Stock = {
    key: 'trofeos',
    label: t('paneles.room.estante.trofeos'),
    n,
    cap: 0,
    open: true,
    icon: <Icon name="trofeo" size={24} />,
    info: t('paneles.room.estante.trofeos_ayuda', {
      trophy_slots: TROPHY_SLOTS,
      trophy_appeal: TROPHY_APPEAL,
    }),
    ...(n ? { note: t('paneles.room.estante.en_la_pared', { n: Math.min(n, TROPHY_SLOTS) }) } : {}),
    ...(go ? { go: () => go('trofeos') } : {}),
  };
  const shelves = SHELVES.map((shelf): Stock => {
    const gear = shelf === 'equipo';
    const n = arconUse(game, shelf);
    const cap = arconCap(game.building, shelf);
    return {
      key: shelf,
      label: t(gear ? 'paneles.room.estante.equipo' : 'paneles.room.estante.tesoros'),
      n,
      cap,
      icon: <Icon name={gear ? 'espadas' : 'cofre'} size={24} />,
      info: t(gear ? 'paneles.room.estante.equipo_ayuda' : 'paneles.room.estante.tesoros_ayuda'),
      calm: true,
      ...(n > cap
        ? { note: t('paneles.room.estante.arcon_sobra', { n: n - cap }), warn: true }
        : n === cap
          ? { note: t('paneles.room.estante.arcon_lleno') }
          : {}),
      ...(go ? { go: () => go(gear ? 'equipo' : 'tesoros') } : {}),
    };
  });
  return [...shelves, trophies];
}
