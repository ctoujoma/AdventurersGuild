import { useEffect, useRef } from 'preact/hooks';
import type { Expedition } from '../core/model';
import { Icon } from './icons';
import type { GameScene } from './SceneView';
import { t } from '../textos';
import { atEdge, placeMark } from './edgeMark';

interface Props {
  exp: Expedition;
  /** La sala de la puerta (el recibidor). */
  room: string;
  scene: { current: GameScene | null };
  onOpen: () => void;
}

/**
 * M9: una expedición espera respuesta y se ve desde la taberna: un globo «¿Qué hacemos?» sobre
 * la puerta, como los avisos de incidente; tocarlo abre su visor. Se mueve con la cámara y, si la
 * puerta no se ve, se queda en el borde con su flecha.
 */
export function ExpAskMark({ exp, room, scene, onOpen }: Props) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    let raf = 0;
    const follow = () => {
      const el = ref.current;
      const s = scene.current;
      const at = s?.roomTop(room);
      if (el && s && at) {
        // Algo a la derecha del centro: si hay un incidente en la puerta, no se tapan.
        const p = s.screenOf(at.x + 26, at.y);
        placeMark(el, p.x, p.y);
      }
      raf = requestAnimationFrame(follow);
    };
    raf = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(raf);
  }, [exp.id, room]);
  return (
    <button
      ref={ref}
      class="exp-ask"
      data-tut="exp-ask"
      aria-label={t('barra.expmark.pregunta', { rumbo: exp.heading })}
      onClick={(e) => (atEdge(e.currentTarget) ? scene.current?.focus(room) : onOpen())}
    >
      <Icon name="mapa" size={14} />
      <span>{t('barra.expmark.que_hacemos')}</span>
    </button>
  );
}
