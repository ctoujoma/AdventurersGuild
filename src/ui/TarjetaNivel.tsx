/**
 * La tarjeta de nivel de una sala (la ficha de sala y El Palomar): puntos, nivel, mejorar (pequeño) y,
 * en verde, lo que se gana. Y la ventana que confirma el gasto (U9).
 */
import type { ComponentChildren, JSX } from 'preact';
import { createPortal } from 'preact/compat';
import { t } from '../textos';
import { Icon } from './icons';
import { apagado, Why } from './Why';

/** Lo que pone el botón: «Mejorar · 220» (o «Arreglar»). */
function Precio({ verbo, coste, size }: { verbo: string; coste: number; size: number }) {
  return (
    <>
      <Icon name="mejorar" size={size} /> {verbo} · <Icon name="coin" size={10} /> {coste}
    </>
  );
}

export function TarjetaNivel({
  nivel,
  max,
  estado,
  extra,
  ayuda,
  coste,
  verbo,
  oro,
  why,
  label,
  tut,
  onMejora,
  children,
}: {
  nivel: number;
  max: number;
  /** En vez del nivel, si está rota. */
  estado?: string | undefined;
  /** Al lado del nivel (los huecos que ocupa). */
  extra?: string | undefined;
  ayuda?: JSX.HTMLAttributes<HTMLDivElement> | undefined;
  /** Lo que cuesta el siguiente (null: al máximo). */
  coste: number | null;
  verbo: string;
  /** De oro, si es lo que toca hacer. */
  oro?: boolean;
  why: string | null;
  label: string;
  tut?: string;
  onMejora: () => void;
  /** Las líneas de debajo (`room-gain`, `room-now`). */
  children?: ComponentChildren;
}) {
  const deNivel = t('paneles.room.nivel_de', { nivel, max });
  return (
    <div class="room-lvl">
      <div class="room-top">
        <div class="room-head" {...ayuda}>
          <span class="pips" aria-label={deNivel}>
            {Array.from({ length: max }, (_, i) => (
              <i key={i} class={i < nivel ? 'on' : ''} />
            ))}
          </span>
          <span class="row-sub">
            <span class="nowrap">{estado ?? deNivel}</span>
            {extra && (
              <>
                {' · '}
                <span class="nowrap">{extra}</span>
              </>
            )}
          </span>
        </div>
        {coste !== null ? (
          <button
            // Arreglar es lo que toca con una sala rota (de oro); mejorar, sin prisa (madera).
            class={`btn ${oro ? 'btn-gold' : 'btn-wood'} room-up`}
            data-tut={tut}
            aria-label={label}
            {...apagado(why)}
            onClick={onMejora}
          >
            <Precio verbo={verbo} coste={coste} size={12} />
          </button>
        ) : (
          <span class="pill pill-ok room-max">{t('paneles.room.al_maximo')}</span>
        )}
      </div>
      {children}
      {coste !== null && <Why why={why} />}
    </div>
  );
}

/** «Mejorar» (U9): qué da, cuánto cuesta y confirmar. */
export function PideMejora({
  titulo,
  label,
  coste,
  verbo,
  why,
  tut,
  onSi,
  onNo,
  children,
}: {
  titulo: string;
  label: string;
  coste: number;
  verbo: string;
  why: string | null;
  tut?: string;
  onSi: () => void;
  onNo: () => void;
  children: ComponentChildren;
}) {
  // Al cuerpo de la página: dentro de la ficha (corta, con su propio recorte) se cortaba y no se
  // veían los botones.
  return createPortal(
    <div class="room-ask-scrim" onClick={onNo}>
      <div class="room-ask" role="dialog" aria-label={label} onClick={(e) => e.stopPropagation()}>
        <h4>{titulo}</h4>
        {children}
        <div class="room-ask-btns">
          <button class="btn btn-wood" data-tut="cerrar" onClick={onNo}>
            {t('paneles.room.cancelar')}
          </button>
          <button class="btn btn-gold" data-tut={tut} {...apagado(why)} onClick={onSi}>
            <Precio verbo={verbo} coste={coste} size={14} />
          </button>
        </div>
        <Why why={why} class="room-ask-why" />
      </div>
    </div>,
    document.body,
  );
}
