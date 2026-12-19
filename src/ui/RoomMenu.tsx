import { useEffect, useRef } from 'preact/hooks';
import { unsupported, upgradeCostOf } from '../core/rooms';
import type { GameState } from '../core/model';
import { ROOMS } from '../data/rooms';
import type { RoomScene } from '../world/rooms/RoomScene';
import { Icon } from './icons';
import { t } from '../textos';

interface Props {
  scene: RoomScene;
  game: GameState;
  roomId: string;
  onUpgrade: (id: string) => void;
  onMove: (id: string) => void;
  onDemolish: (id: string) => void;
  onStash: (id: string) => void;
  onShrink: (id: string) => void;
  onInfo: (id: string) => void;
  onClose: () => void;
  /** Solo el nombre y cerrar (el tutorial de obras no usa los botones; así no tapa el «+»). */
  bare?: boolean;
}

/**
 * Menú de obras de la sala elegida, pegado debajo de ella en la escena (la sigue al mover la
 * cámara; así no tapa la casilla «+» de encima): mejorar (con su precio), mover, encoger, al
 * cajón y tirar, con palabra (U15), y «Ver la sala entera ›». Para ampliarla están las casillas
 * «+» de la escena. Si no cabe debajo (lo tapa la barra de abajo), va encima.
 */
export function RoomMenu({
  scene,
  game,
  roomId,
  onUpgrade,
  onMove,
  onDemolish,
  onStash,
  onShrink,
  onInfo,
  onClose,
  bare,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const follow = () => {
      const el = ref.current;
      const r = scene.roomRect(roomId);
      if (el && r) {
        const low = scene.screenOf(r.x + r.w / 2, r.y + r.h);
        const top = scene.screenOf(r.x + r.w / 2, r.y);
        const box = el.offsetParent?.clientHeight ?? innerHeight;
        // Lo que ocupa la barra de abajo del modo obras.
        const foot = document.querySelector('.worksbar')?.getBoundingClientRect().height ?? 0;
        const h = el.offsetHeight + 12;
        // Debajo de la sala; si no cabe (la barra de abajo), dentro de ella, abajo, si es alta;
        // y si no, encima (así casi nunca tapa la casilla «+» de encima).
        const floor = Math.min(low.y, box - foot - 6);
        let where = low.y + h < box - foot ? 'below' : floor - top.y > h ? 'inside' : 'above';
        // Si tampoco cabe encima, donde se salga menos (debajo, tapa un poco la barra; encima,
        // bajaría y taparía la sala).
        if (where === 'above' && h - top.y > low.y + h - (box - foot)) where = 'below';
        const p = where === 'above' ? top : where === 'inside' ? { x: low.x, y: floor } : low;
        // Nunca fuera de la pantalla (el móvil tumbado es bajo): si no cabe arriba, baja y tapa
        // un poco la barra; de lado, dentro.
        const half = el.offsetWidth / 2 + 4;
        const wide = el.offsetParent?.clientWidth ?? innerWidth;
        const x = Math.max(half, Math.min(wide - half, p.x));
        const y = where === 'below' ? Math.min(p.y, box - h) : Math.max(h, Math.min(box - 6, p.y));
        el.classList.toggle('is-below', where === 'below');
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
      }
      raf = requestAnimationFrame(follow);
    };
    raf = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(raf);
  }, [scene, roomId]);
  const room = game.building.rooms.find((r) => r.id === roomId);
  if (!room) return null;
  const def = ROOMS[room.type];
  const cost = upgradeCostOf(room);
  const loose = unsupported(game.building).some((r) => r.id === roomId);
  // Partidas de antes con dos de una única (dos cocinas): se respetan, pero no se hacen más.
  const twins = def.unique ? game.building.rooms.filter((r) => r.type === room.type).length : 0;
  return (
    <div ref={ref} class="room-menu" role="toolbar" aria-label={`Obras: ${def.name}`}>
      <div class="room-menu-head">
        <b class="room-menu-name">
          {t('barra.roommenu.nivel', { nombre: def.name, nivel: room.level })}
        </b>
        <button
          class="btn-icon room-menu-x"
          data-tut="cerrar"
          aria-label={t('barra.roommenu.cerrar')}
          onClick={onClose}
        >
          <Icon name="close" size={12} />
        </button>
      </div>
      {!bare && (
        <>
          {loose && <p class="room-menu-warn">{t('barra.roommenu.sin_apoyo')}</p>}
          {twins > 1 && (
            <p class="room-menu-note">{t('barra.roommenu.unica_de_antes', { n: twins })}</p>
          )}
          {/* U15: botones con palabra (y el precio en el de mejorar). */}
          <div class="room-menu-row">
            <button
              class="btn btn-gold room-menu-btn"
              disabled={cost === null}
              onClick={() => onUpgrade(roomId)}
            >
              <Icon name="mejorar" size={14} />{' '}
              {cost === null
                ? t('barra.roommenu.ya_esta_al_maximo')
                : t('barra.roommenu.mejorar_por', {
                    arreglar: room.level ? 'no' : 'si',
                    oro: cost,
                  })}
            </button>
            {!def.fixed && (
              <button
                class="btn btn-wood room-menu-btn"
                data-tut="mover"
                onClick={() => onMove(roomId)}
              >
                <Icon name="mover" size={14} /> {t('barra.roommenu.mover')}
              </button>
            )}
            {(room.w > 1 || room.h > 1) && (
              <button class="btn btn-wood room-menu-btn" onClick={() => onShrink(roomId)}>
                <Icon name="minus" size={14} /> {t('barra.roommenu.encoger')}
              </button>
            )}
            {!def.fixed && (
              <button
                class={`btn ${loose ? 'btn-gold' : 'btn-wood'} room-menu-btn`}
                onClick={() => onStash(roomId)}
              >
                <Icon name="cofre" size={14} /> {t('barra.roommenu.al_cajon')}
              </button>
            )}
            {!def.keep && (
              <button class="btn btn-wood room-menu-btn" onClick={() => onDemolish(roomId)}>
                <Icon name="papelera" size={14} /> {t('barra.roommenu.tirar')}
              </button>
            )}
          </div>
          <button class="linklike room-menu-more" onClick={() => onInfo(roomId)}>
            {t('barra.roommenu.ver_entera')}
          </button>
        </>
      )}
    </div>
  );
}
