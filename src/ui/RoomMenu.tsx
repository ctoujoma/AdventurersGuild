import { useEffect, useRef } from 'preact/hooks';
import { upgradeCostOf } from '../core/rooms';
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
  onInfo: (id: string) => void;
  onClose: () => void;
}

/**
 * Menú de obras de la sala elegida, pegado encima de ella en la escena (la sigue al mover la
 * cámara): mejorar (con su precio), mover y tirar, con palabra (U15), y «Ver la sala entera ›».
 * Para ampliarla están las casillas «+» de la escena.
 */
export function RoomMenu({
  scene,
  game,
  roomId,
  onUpgrade,
  onMove,
  onDemolish,
  onStash,
  onInfo,
  onClose,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const follow = () => {
      const el = ref.current;
      const r = scene.roomRect(roomId);
      if (el && r) {
        const p = scene.screenOf(r.x + r.w / 2, r.y);
        el.style.left = `${p.x}px`;
        el.style.top = `${p.y}px`;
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
            : t('barra.roommenu.mejorar_por', { arreglar: room.level ? 'no' : 'si', oro: cost })}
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
        {!def.fixed && (
          <button class="btn btn-wood room-menu-btn" onClick={() => onStash(roomId)}>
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
    </div>
  );
}
