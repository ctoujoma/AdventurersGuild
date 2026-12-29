/**
 * Una casilla de equipo de la ficha con Beta (U12; usuario, 24 dic): el dibujo, el nombre y sus
 * cifras en iconos. Mantener pulsada (o el ratón encima) la explica con texto; un toque abre la
 * ventana de equipar.
 */
import { createPortal } from 'preact/compat';
import { useRef, useState } from 'preact/hooks';
import { ARMAS } from '../core/armas';
import { SLOT_NAMES, type Slot } from '../core/gear';
import type { Hero } from '../core/model';
import { slotIcon } from '../art/materials';
import { tierOf } from '../art/tiers';
import { itemName } from '../data/items';
import { t } from '../textos';
import { ArmaDibujo, ArmaTipo, SinArma, TipoIcon, armaVista } from './armaVista';
import { BufferImage } from './BufferImage';
import { piezaResumen } from './fichaCombate';
import { Icon } from './icons';
import { ItemTip, tipSitio, useCierraTip, useMantener } from './ItemGrid';
import { ItemImage, itemProps } from './ItemImage';
import { PiezaCifras } from './PiezaCifras';

export function CasillaEquipo({
  hero: h,
  slot,
  mejor,
  nota,
  onOpen,
}: {
  hero: Hero;
  slot: Slot;
  /** Hay algo mejor en el arcón: la chapa y, en el recuadro, `nota` (qué ganaría). */
  mejor: boolean;
  nota: string | null;
  onOpen: () => void;
}) {
  const it = h.worn?.[slot];
  const av = slot === 'arma' ? armaVista(h) : null;
  const aPunos = av?.arma === 'punos';
  const tipo = av && ARMAS[av.arma].tipo;
  const nombre = av ? av.nombre : it ? itemName(it) : SLOT_NAMES[slot];
  const ref = useRef<HTMLButtonElement>(null);
  const [at, setAt] = useState<DOMRect | null>(null);
  const { gesto, leido } = useMantener(
    () => setAt((it || av) && ref.current ? ref.current.getBoundingClientRect() : null),
    () => setAt(null),
  );
  useCierraTip(at, () => setAt(null));
  return (
    <>
      <button
        ref={ref}
        data-tut={`equipo-${slot}`}
        class={`doll-slot gear-cell pz tier-${tierOf(it?.rarity)} ${it || av ? '' : 'is-empty'} ${aPunos ? 'is-sin-arma' : ''} ${mejor ? 'has-better' : ''}`}
        aria-label={[
          t('ficha.herocard.ranura', {
            ranura: SLOT_NAMES[slot],
            lleva: !!it || !!av,
            objeto: nombre,
            mejor,
          }),
          it ? piezaResumen(it) : '',
        ]
          .filter(Boolean)
          .join('. ')}
        {...gesto}
        onClick={() => {
          if (leido()) return;
          setAt(null);
          onOpen();
        }}
      >
        {it?.perk && (
          <span class="item-perk">
            <Icon name="star" size={12} />
          </span>
        )}
        {tipo && <TipoIcon tipo={tipo} size={14} />}
        <span class="pz-dibujo">
          {it ? (
            <ItemImage {...itemProps(it)} scale={3} />
          ) : aPunos ? (
            <SinArma hero={h} />
          ) : av ? (
            <ArmaDibujo arma={av.arma} scale={3} />
          ) : (
            <BufferImage buf={slotIcon(slot, 16)} scale={2} />
          )}
        </span>
        <b>{nombre}</b>
        {it && <PiezaCifras it={it} />}
        {!it && !av && <small>{t('ficha.herocard.vacio')}</small>}
        {mejor && <span class="gear-better">{t('ficha.herocard.mejor')}</span>}
      </button>
      {at &&
        createPortal(
          it ? (
            <ItemTip e={{ it, who: h.name, ...(mejor && nota ? { aviso: nota } : {}) }} at={at} />
          ) : (
            <div class="item-tip" role="tooltip" style={tipSitio(at)}>
              <div class="item-tip-head">
                <span>
                  <b>{nombre}</b>
                </span>
              </div>
              {aPunos ? (
                <p>{t('ficha.arma.sin_texto')}</p>
              ) : (
                <p class="arma-linea">
                  <ArmaTipo arma={av!.arma} serie />
                </p>
              )}
              {mejor && nota && <small class="combate-aviso">{nota}</small>}
            </div>
          ),
          document.body,
        )}
    </>
  );
}
