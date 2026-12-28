import { useCallback, useRef } from 'preact/hooks';
import type { GameState, Hero, Quest } from '../../core/model';
import { Icon, SKILL_ICON } from '../icons';
import { PorTandas } from '../PorTandas';
import { Portrait } from '../Portrait';
import { trayNumbers } from '../tablonDraft';
import { heroFrame, lookOf, marksOf } from '../view';
import { t, tx } from '../../textos';

interface Props {
  game: GameState;
  heroes: Hero[];
  /** La nota que se tiene delante: sus números salen en cada ficha. */
  focus: Quest | null;
  /** Quien está cogido (tocado): la próxima nota que se toque se lo lleva. */
  sel: string | null;
  /** Los que ya van en alguna nota (se ven apagados). */
  used: Set<string>;
  tip: string;
  onSelect: (id: string | null) => void;
  /** Al soltar sobre una nota (su id) o fuera (null). */
  onDrop: (hero: string, quest: string | null) => void;
  /** Mientras se arrastra, la nota que hay debajo (para sus números y su marco). */
  onOver: (quest: string | null) => void;
  onInfo: (id: string) => void;
}

/** La nota del tablón que hay en un punto de la pantalla. */
const noteAt = (x: number, y: number): string | null =>
  (document.elementFromPoint(x, y)?.closest('[data-note]') as HTMLElement | null)?.dataset.note ??
  null;

/**
 * I7: la bandeja del tablón con los que están en casa. Se arrastran a una nota, o se tocan y luego
 * se toca la nota. Cada ficha enseña los números que pide la nota que se tiene delante (en verde,
 * los que llegan a su parte); la «i» abre su ficha.
 */
export function TablonTray({
  game,
  heroes,
  focus,
  sel,
  used,
  tip,
  onSelect,
  onDrop,
  onOver,
  onInfo,
}: Props) {
  // Las fichas no se rehacen con cada paso del reloj: lo que llaman, siempre lo último.
  const pide = useRef({ sel, onSelect, onDrop, onOver, onInfo });
  pide.current = { sel, onSelect, onDrop, onOver, onInfo };
  const elige = (id: string) => pide.current.onSelect(pide.current.sel === id ? null : id);
  const drag = useRef<{
    id: string;
    x: number;
    y: number;
    moved: boolean;
    ghost: HTMLElement | null;
    over: string | null;
    /** Arrastrando hacia un lado con el ratón: se desplaza la tira (desde este `scrollLeft`). */
    pan?: number;
  } | null>(null);
  const end = () => {
    drag.current?.ghost?.remove();
    drag.current = null;
    document.querySelectorAll('.note.is-over').forEach((n) => n.classList.remove('is-over'));
  };
  const down = (e: PointerEvent, id: string) => {
    if ((e.target as Element).closest('.tray-i')) return;
    drag.current = { id, x: e.clientX, y: e.clientY, moved: false, ghost: null, over: null };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const chips = (e.currentTarget as HTMLElement).parentElement!;
    if (d.pan !== undefined) {
      chips.scrollLeft = d.pan - (e.clientX - d.x);
      return;
    }
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 8) return;
    // Hacia los lados no se arrastra al héroe: se desplaza la tira (con el dedo lo hace el
    // navegador, por `touch-action: pan-x`; con el ratón, a mano).
    if (!d.moved && Math.abs(dx) > Math.abs(dy)) {
      if (e.pointerType === 'mouse') d.pan = chips.scrollLeft + dx;
      else end();
      return;
    }
    if (!d.moved) {
      d.moved = true;
      const g = document.createElement('div');
      g.className = 'tray-ghost';
      const c = (e.currentTarget as HTMLElement).querySelector('canvas');
      if (c) {
        const img = document.createElement('img');
        img.src = c.toDataURL();
        img.alt = '';
        g.append(img);
      }
      document.body.append(g);
      d.ghost = g;
    }
    d.ghost!.style.left = `${e.clientX}px`;
    d.ghost!.style.top = `${e.clientY}px`;
    const over = noteAt(e.clientX, e.clientY);
    if (over !== d.over) {
      document.querySelectorAll('.note.is-over').forEach((n) => n.classList.remove('is-over'));
      if (over) document.querySelector(`[data-note="${over}"]`)?.classList.add('is-over');
      d.over = over;
      if (over) pide.current.onOver(over);
    }
    // Cerca del borde de arriba o de abajo del corcho, el corcho se desplaza.
    const body = (e.currentTarget as HTMLElement).closest('.panel-body');
    if (body) {
      const r = body.getBoundingClientRect();
      if (e.clientY < r.top + 48) body.scrollTop -= 12;
      else if (e.clientY > r.bottom - 150) body.scrollTop += 12;
    }
  };
  const up = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const id = d.id;
    const moved = d.moved;
    if (d.pan !== undefined) return end();
    const over = moved ? noteAt(e.clientX, e.clientY) : null;
    end();
    if (moved) pide.current.onDrop(id, over);
    else elige(id);
  };
  const ficha = useCallback(
    (i: number) => {
      const h = heroes[i]!;
      return (
        <div
          key={h.id}
          class={`tray-hero ${sel === h.id ? 'is-sel' : ''} ${used.has(h.id) ? 'is-used' : ''}`}
          role="button"
          tabIndex={0}
          aria-pressed={sel === h.id}
          aria-label={t('paneles.tablon.bandeja.heroe', { nombre: h.name })}
          onPointerDown={(e) => down(e, h.id)}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={end}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              elige(h.id);
            }
          }}
        >
          <Portrait
            look={lookOf(h)}
            marks={marksOf(h)}
            scale={1}
            alive={false}
            frame={heroFrame(h)}
          />
          <b>{h.name.split(' ')[0]}</b>
          {focus && (
            <span class="tray-nums">
              {trayNumbers(game, h, focus).map((x, i) => (
                <span key={i} class={x.hi ? 'is-hi' : ''}>
                  <Icon name={SKILL_ICON[x.skill]} size={10} />
                  {x.n}
                </span>
              ))}
            </span>
          )}
          <button
            class="tray-i"
            aria-label={t('paneles.tablon.bandeja.ficha', { nombre: h.name })}
            onClick={(e) => {
              e.stopPropagation();
              pide.current.onInfo(h.id);
            }}
          >
            i
          </button>
        </div>
      );
    },
    [game, focus, sel, [...used].join()],
  );
  return (
    <div class="tablon-tray" role="group" aria-label={t('paneles.tablon.bandeja.titulo')}>
      <div class="tray-head">
        <b>{t('paneles.tablon.bandeja.en_casa', { n: heroes.length })}</b>
        {focus && (
          <span class="tray-for">
            {t('paneles.tablon.bandeja.numeros_para', { titulo: tx(focus.title) })}
          </span>
        )}
      </div>
      <PorTandas
        class="tray-chips"
        n={heroes.length}
        tanda={8}
        forma="hueco-tray"
        ya
        onWheel={(e) => {
          // La rueda (arriba y abajo) también desplaza la tira, si no cabe.
          const el = e.currentTarget as HTMLElement;
          if (!e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
          if (el.scrollWidth <= el.clientWidth) return;
          el.scrollLeft += e.deltaY;
          e.preventDefault();
        }}
      >
        {ficha}
      </PorTandas>
      <p class="tray-tip" role="status">
        {tip}
      </p>
    </div>
  );
}
