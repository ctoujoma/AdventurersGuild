/**
 * Lo que da una pieza en la pelea, en iconos con su número (Beta; usuario, 24 dic: el equipo, sin
 * párrafos), y el botón «?» con su leyenda. El texto entero sale al mantener pulsada la pieza
 * (`ItemTip`).
 */
import { createPortal } from 'preact/compat';
import { GuiaLink } from './GuiaLink';
import { useEffect, useState } from 'preact/hooks';
import type { IconId } from '../art/intenciones';
import type { TipoArma } from '../core/armas';
import type { Cifra } from '../core/fichaVista';
import type { Item } from '../core/model';
import { t } from '../textos';
import { BufferImage } from './BufferImage';
import { GanaChapa } from './Provecho';
import { TipoIcon, armaBuf, tipoNombre } from './armaVista';
import { chapasPelea } from './fichaCombate';
import { Icon } from './icons';
import { PixIcon } from './PixIcon';

const ICONO: Partial<Record<Cifra, { id: IconId; color: string }>> = {
  atk: { id: 'golpe', color: '#e43b44' },
  def: { id: 'barrera', color: '#5a6988' },
  max: { id: 'curar', color: '#3e8948' },
  crit: { id: 'certero', color: '#be4a2f' },
  mind: { id: 'conjuro', color: '#68386c' },
  dodge: { id: 'esquivar', color: '#0099db' },
};

/** El icono de una cifra de la pelea (las de tiempo, un reloj). */
export const CifraIcono = ({ k, size = 14 }: { k: Cifra; size?: number }) => {
  const x = ICONO[k];
  return x ? <PixIcon id={x.id} color={x.color} size={size} /> : <Icon name="reloj" size={size} />;
};

/** Sus cifras (dos como mucho) o, si no da ninguna, el nombre de su ventaja. */
export function PiezaCifras({ it, size = 14 }: { it: Item; size?: number }) {
  return (
    <span class="pz-cifras">
      {chapasPelea(it).map((c) =>
        c.k === 'perk' ? (
          <span key={c.k} class="item-chip chapa-perk">
            {c.n}
          </span>
        ) : (
          <span key={c.k}>
            <CifraIcono k={c.k} size={size} />
            {c.n}
          </span>
        ),
      )}
    </span>
  );
}

const CIFRAS_LEYENDA: Cifra[] = ['atk', 'def', 'max', 'crit', 'mind', 'dodge', 'every'];
const TIPOS: TipoArma[] = ['pesada', 'ligera', 'magica'];
const GANA: Record<TipoArma, TipoArma> = { pesada: 'ligera', ligera: 'magica', magica: 'pesada' };

/** El botón «?»: qué quiere decir cada icono del equipo. */
export function LeyendaEquipo() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    // Escape cierra la leyenda, no lo que hay debajo.
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      setOpen(false);
    };
    document.addEventListener('keydown', key, true);
    return () => document.removeEventListener('keydown', key, true);
  }, [open]);
  return (
    <>
      <button
        type="button"
        class="leyenda-btn"
        aria-label={t('ficha.leyenda.titulo')}
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        ?
      </button>
      {open &&
        createPortal(
          <div class="leyenda-velo" onClick={() => setOpen(false)}>
            <div
              class="item-tip leyenda"
              role="dialog"
              aria-label={t('ficha.leyenda.titulo')}
              onClick={(e) => e.stopPropagation()}
            >
              <h4>
                {t('ficha.leyenda.titulo')}
                <button
                  type="button"
                  class="btn-icon"
                  aria-label={t('ficha.herocard.cerrar')}
                  onClick={() => setOpen(false)}
                >
                  <Icon name="close" size={10} />
                </button>
              </h4>
              <ul>
                {CIFRAS_LEYENDA.map((k) => (
                  <li key={k}>
                    <CifraIcono k={k} size={20} />
                    <span>{t(`ficha.leyenda.cifra.${k}`)}</span>
                  </li>
                ))}
                <li>
                  <Icon name="star" size={18} />
                  <span>{t('ficha.leyenda.ventaja')}</span>
                </li>
                <li>
                  <GanaChapa p={{ gana: 0.2, va: [] }} />
                  <span>{t('ficha.leyenda.gana_pieza')}</span>
                </li>
                <li>
                  <span class="va-con is-on">
                    <BufferImage buf={armaBuf('baculo')} scale={1} />
                  </span>
                  <span>{t('ficha.leyenda.va')}</span>
                </li>
              </ul>
              <b>{t('ficha.leyenda.tipos')}</b>
              <ul>
                {TIPOS.map((x) => (
                  <li key={x}>
                    <TipoIcon tipo={x} size={18} />
                    <span>
                      {t('ficha.leyenda.gana', {
                        tipo: tipoNombre(x),
                        a: tipoNombre(GANA[x]).toLowerCase(),
                      })}
                    </span>
                  </li>
                ))}
              </ul>
              <small>{t('ficha.leyenda.manten')}</small>
              <GuiaLink a="tipos" texto />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
