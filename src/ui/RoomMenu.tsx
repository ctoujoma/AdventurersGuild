import { useEffect, useRef } from 'preact/hooks';
import { GuiaLink } from './GuiaLink';
import { unsupported, upgradeCostOf } from '../core/rooms';
import type { GameState } from '../core/model';
import { ROOMS } from '../data/rooms';
import type { RoomScene } from '../world/rooms/RoomScene';
import { Icon } from './icons';
import { help } from './HoldHelp';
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
 * cámara; así no tapa la casilla «+» de encima): una fila de botones pequeños (mejorar con su
 * precio, mover, al cajón, encoger y tirar) y, arriba, ver la sala entera. Para ampliarla, las casillas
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
        // Si tampoco cabe encima, se toma lo que se salga menos (y abajo se mira de lado).
        if (where === 'above' && h - top.y > low.y + h - (box - foot)) where = 'below';
        const half = el.offsetWidth / 2 + 4;
        const wide = el.offsetParent?.clientWidth ?? innerWidth;
        let p = where === 'above' ? top : where === 'inside' ? { x: low.x, y: floor } : low;
        // Ni encima ni debajo (el móvil tumbado es bajo): a un lado de la sala, sobre la barra,
        // si cabe ahí entero.
        if ((where === 'above' && top.y < h) || (where === 'below' && low.y + h > box - foot)) {
          const l = scene.screenOf(r.x, r.y + r.h).x - half - 6;
          const rr = scene.screenOf(r.x + r.w, r.y + r.h).x + half + 6;
          const sx = rr + half <= wide ? rr : l - half >= 0 ? l : null;
          if (sx !== null && box - foot - 6 >= h) {
            where = 'inside';
            p = { x: sx, y: box - foot - 6 };
          }
        }
        // Tampoco de lado: mejor tapar la propia sala que la barra.
        if (where === 'below' && low.y + h > box - foot) {
          where = 'inside';
          p = { x: low.x, y: floor };
        }
        // Nunca fuera de la pantalla; de lado, dentro.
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
        {!bare && (
          <button
            class="btn-icon room-menu-x"
            aria-label={t('barra.roommenu.ver_entera')}
            {...help(t('barra.roommenu.ver_entera'))}
            onClick={() => onInfo(roomId)}
          >
            <Icon name="info" size={12} />
          </button>
        )}
        {!bare && <GuiaLink a="obrasSala" class="room-menu-x" />}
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
          {/* Una fila de botones pequeños (icono y palabra corta; lo largo, en su ayuda): mejorar
              con su precio, mover, al cajón, encoger y, al final, tirar. */}
          <div class="room-menu-row">
            <button
              class="btn btn-gold room-menu-btn room-menu-up"
              disabled={cost === null}
              aria-label={
                cost === null
                  ? t('barra.roommenu.ya_esta_al_maximo')
                  : t('barra.roommenu.mejorar_por', {
                      arreglar: room.level ? 'no' : 'si',
                      oro: cost,
                    })
              }
              onClick={() => onUpgrade(roomId)}
            >
              <span class="room-menu-ico">
                <Icon name="mejorar" size={14} />
                {cost !== null && (
                  <>
                    <Icon name="coin" size={10} />
                    {cost}
                  </>
                )}
              </span>
              <span class="room-menu-say">
                {cost === null
                  ? t('barra.roommenu.al_maximo')
                  : t('barra.roommenu.mejorar', { arreglar: room.level ? 'no' : 'si' })}
              </span>
            </button>
            {!def.fixed && (
              <button
                class="btn btn-wood room-menu-btn"
                data-tut="mover"
                {...help(t('barra.roommenu.mover_ayuda'))}
                onClick={() => onMove(roomId)}
              >
                <Icon name="mover" size={14} />
                <span class="room-menu-say">{t('barra.roommenu.mover')}</span>
              </button>
            )}
            {!def.fixed && (
              <button
                class={`btn ${loose ? 'btn-gold' : 'btn-wood'} room-menu-btn`}
                aria-label={t('barra.roommenu.al_cajon')}
                {...help(t('barra.roommenu.cajon_ayuda'))}
                onClick={() => onStash(roomId)}
              >
                <Icon name="cofre" size={14} />
                <span class="room-menu-say">{t('barra.roommenu.cajon')}</span>
              </button>
            )}
            {(room.w > 1 || room.h > 1) && (
              <button
                class="btn btn-wood room-menu-btn"
                {...help(t('barra.roommenu.encoger_ayuda'))}
                onClick={() => onShrink(roomId)}
              >
                <Icon name="minus" size={14} />
                <span class="room-menu-say">{t('barra.roommenu.encoger')}</span>
              </button>
            )}
            {!def.keep && (
              <button
                class="btn btn-wood room-menu-btn room-menu-bin"
                {...help(t('barra.roommenu.tirar_ayuda'))}
                onClick={() => onDemolish(roomId)}
              >
                <Icon name="papelera" size={14} />
                <span class="room-menu-say">{t('barra.roommenu.tirar')}</span>
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
