import { useEffect, useRef } from 'preact/hooks';
import { queueOf, readyIn, tillReady } from '../core/collect';
import type { Action } from '../core/game';
import type { GameState } from '../core/model';
import { isWorkshop } from '../core/crafting';
import { upgradeCostOf } from '../core/rooms';
import { appeal, visitorsOf } from '../core/salon';
import { roomMax } from '../core/balance';
import { ROOMS } from '../data/rooms';
import type { RoomScene } from '../world/rooms/RoomScene';
import { Icon } from './icons';
import { t } from '../textos';

interface Props {
  scene: RoomScene;
  game: GameState;
  roomId: string;
  /** Lo del día (recoger la caja o la cola). */
  onAct: (a: Action) => void;
  /** Abrir la ficha entera; con la ventana de mejorar ya abierta, o en la pestaña «Crear». */
  onOpen: (id: string, as?: 'mejorar' | 'crear') => void;
  onClose: () => void;
  /** El Roble: abrir su ventana (investigar o, en ruinas, mirar el árbol). */
  onRoble?: () => void;
}

/**
 * Tocar una sala (I6): una tarjeta pequeña pegada a ella (la sigue al mover la cámara) con su
 * nivel, cómo va y lo del día. En los talleres, «Crear» lleva a esa pestaña. Mejorar, en pequeño
 * (no se hace cada día); la ficha entera, con un botón a lo ancho que dice adónde lleva.
 */
export function RoomCard({ scene, game, roomId, onAct, onOpen, onClose, onRoble }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const follow = () => {
      const el = ref.current;
      const r = scene.roomRect(roomId);
      const box = el?.parentElement?.getBoundingClientRect();
      if (el && r && box) {
        const p = scene.screenOf(r.x + r.w / 2, r.y + r.h);
        const half = el.offsetWidth / 2 + 6;
        el.style.left = `${Math.max(half, Math.min(box.width - half, p.x))}px`;
        // Debajo de la sala; si no cabe, encima.
        const below = p.y + 10 + el.offsetHeight < box.height - 60;
        // Ni debajo ni encima (El Roble, de tres plantas, llena el móvil): sobre ella, a la vista.
        const top = below
          ? scene.screenOf(r.x, r.y + r.h).y + 10
          : Math.max(el.offsetHeight + 8, scene.screenOf(r.x, r.y).y - 10);
        el.style.top = `${top}px`;
        el.classList.toggle('is-above', !below);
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
  const q = queueOf(game, room);
  const ready = readyIn(game, room);
  const bag = room.type === 'salon' ? tillReady(game) : 0;
  const workshop = isWorkshop(room.type) && room.level > 0 && !room.works;
  const dayGold = bag > 0 || (!!ready && ready.n > 0);
  const v = room.type === 'salon' ? visitorsOf(game, game.day) : null;
  const line = v
    ? t('paneles.roomcard.salon', { atractivo: appeal(game), atendidos: v.served, total: v.total })
    : q && q.cap > 0
      ? t('paneles.roomcard.cola', { que: q.kind, n: Math.floor(q.n), cap: q.cap })
      : def.desc;
  return (
    <div
      ref={ref}
      class="room-card"
      role="dialog"
      aria-label={def.name}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div class="room-card-h">
        <b>{def.name}</b>
        <small>
          {room.level
            ? t('paneles.roomcard.nivel', { n: room.level, max: roomMax(room.type) })
            : t('paneles.room.sin_arreglar')}
        </small>
        <button class="btn-icon room-card-x" aria-label={t('paneles.map.cerrar')} onClick={onClose}>
          <Icon name="close" size={10} />
        </button>
      </div>
      <p class="room-card-line">{line}</p>
      {q && q.cap > 0 && (
        <span class="train-bar" aria-hidden="true">
          <i style={{ width: `${Math.round((100 * q.n) / q.cap)}%` }} />
        </span>
      )}
      <div class="room-card-acts">
        {bag > 0 && (
          <button
            class="btn btn-gold"
            aria-label={t('recoger.caja', { n: bag })}
            onClick={() => onAct({ type: 'collect', what: 'caja' })}
          >
            <Icon name="coin" size={12} /> {t('recoger.caja_corto', { n: bag })}
          </button>
        )}
        {ready && ready.n > 0 && (
          <button
            class={`btn ${bag > 0 ? 'btn-wood' : 'btn-gold'}`}
            onClick={() => onAct({ type: 'collect', what: 'sala', id: room.id })}
          >
            {t('recoger.recoger')}
          </button>
        )}
        {workshop && (
          <button
            class={`btn ${dayGold ? 'btn-wood' : 'btn-gold'} room-card-craft`}
            onClick={() => onOpen(room.id, 'crear')}
          >
            <Icon name="martillo" size={12} /> {t('paneles.roomcard.crear')}
          </button>
        )}
        {room.type === 'roble' && onRoble && (
          <button class={`btn ${room.level ? 'btn-gold' : 'btn-wood'}`} onClick={onRoble}>
            <Icon name="arbol" size={12} />{' '}
            {t(room.level ? 'roble.sala.abrir' : 'roble.sala.mirar')}
          </button>
        )}
        {cost !== null && (
          <button
            class="btn btn-wood room-card-up"
            aria-label={t('paneles.room.mejorar_por', {
              arreglar: room.level === 0,
              sala: def.name,
              coste: cost,
            })}
            onClick={() => onOpen(room.id, 'mejorar')}
          >
            <Icon name="mejorar" size={12} /> {cost}
          </button>
        )}
      </div>
      <button class="btn btn-wood room-card-more" onClick={() => onOpen(room.id)}>
        <span>{t('paneles.roomcard.ver')}</span>
        <span aria-hidden="true">›</span>
      </button>
    </div>
  );
}
