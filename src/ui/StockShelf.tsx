/**
 * Lo guardado en una sala, a la vista (raciones, jarras, pociones, oro): sobre una balda como la
 * del almacén, cada cosa con su dibujo grande, cuántas hay de cuántas caben y una barra de lo
 * llena que está. Debajo, una nota corta (cuánto dura, cuánto sube, cuántas se preparan).
 */
import type { ComponentChildren } from 'preact';
import { help } from './HoldHelp';
import { potionIcon } from '../art/items';
import { potionCap, potionsBrewing } from '../core/crafting';
import type { GameState } from '../core/model';
import { BufferImage } from './BufferImage';
import { t } from '../textos';

export interface Stock {
  key: string;
  /** El nombre corto («Raciones»). */
  label: string;
  n: number;
  cap: number;
  /** Su dibujo, en grande. */
  icon: ComponentChildren;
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
            {!s.open && (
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

/** Las pociones de la alquimia en el estante: barra como lo demás; las que se preparan, en la nota. */
export function potionStock(game: GameState): Stock {
  const coming = Math.min(potionsBrewing(game), Math.max(0, potionCap(game) - (game.potions ?? 0)));
  return {
    key: 'pociones',
    label: t('paneles.room.estante.pociones'),
    n: game.potions ?? 0,
    cap: potionCap(game),
    icon: <BufferImage buf={potionIcon()} scale={2} />,
    info: t('talleres.pocion.ayuda'),
    ...(coming ? { note: t('paneles.room.estante.en_marcha', { n: coming }) } : {}),
  };
}
