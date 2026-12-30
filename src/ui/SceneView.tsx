import { useEffect, useRef, useState } from 'preact/hooks';
import { audio } from '../audio/audio';
import { RoomScene } from '../world/rooms/RoomScene';
import type { Point, SceneCallbacks, SceneModel } from '../world/scene';
import { t } from '../textos';

/** La escena que se ve: el gremio por salas. */
export type GameScene = RoomScene;

interface Props {
  model: SceneModel;
  /** De quién es la taberna que se ve: si cambia, se pasa a la otra de golpe. */
  casa?: string;
  onReady: (scene: GameScene) => void;
  onHotspot: (id: string, label: string, at: Point) => void;
  /** Un toque donde no hay nada (el cielo, la tierra). */
  onEmpty?: () => void;
  onHero: (id: string, at: Point) => void;
  onHover: (label: string | null, at: Point | null) => void;
  /** Arrastrar a alguien a una sala (solo en la vista de salas). */
  canDrag?: (id: string) => boolean;
  onDragOver?: (id: string, room: string | null, at: Point) => { ok: boolean } | null;
  onDrop?: (id: string, room: string | null) => void;
  onArrive?: (id: string, room: string) => void;
  onThiefIn?: (id: string) => void;
  onRoomDrag?: (id: string) => void;
  onRoomDrop?: (at?: { x: number; y: number }) => void;
  paused?: boolean;
}

/** La escena por salas, si el navegador puede pintar 3D (WebGL). */
function roomScene(canvas: HTMLCanvasElement, cb: SceneCallbacks): RoomScene | null {
  try {
    return new RoomScene(canvas, cb);
  } catch {
    return null;
  }
}

/** La taberna viva a pantalla completa. */
export function SceneView(props: Props) {
  const { model, onReady, paused } = props;
  const [failed, setFailed] = useState(false);
  /** A cámara lenta: los bordes más oscuros y la imagen con menos color (ver `.scene.slow`). */
  const [slow, setSlow] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<GameScene | null>(null);
  const handlers = useRef(props);
  handlers.current = props;

  useEffect(() => {
    const callbacks: SceneCallbacks = {
      onHotspot: (id, label, at) => handlers.current.onHotspot(id, label, at),
      onEmpty: () => handlers.current.onEmpty?.(),
      onHero: (id, at) => handlers.current.onHero(id, at),
      onHover: (label, at) => handlers.current.onHover(label, at),
      canDrag: (id) => handlers.current.canDrag?.(id) ?? false,
      onDragOver: (id, room, at) => handlers.current.onDragOver?.(id, room, at) ?? null,
      onDrop: (id, room) => handlers.current.onDrop?.(id, room),
      onArrive: (id, room) => handlers.current.onArrive?.(id, room),
      onThiefIn: (id) => handlers.current.onThiefIn?.(id),
      onRoomDrag: (id) => handlers.current.onRoomDrag?.(id),
      onRoomDrop: (at) => handlers.current.onRoomDrop?.(at),
      onSound: (name, vol) => audio.play(name, vol),
      onFrame: (p) => audio.listen(p),
      onWeather: (w) => audio.weather(w),
      onThunder: (delay, power) => audio.thunder(delay, power),
      onSlow: (on) => {
        setSlow(on);
        audio.setSlow(on);
      },
    };
    const s = roomScene(canvas.current!, callbacks);
    if (!s) {
      setFailed(true);
      return;
    }
    scene.current = s;
    // Gancho de depuración para pruebas automáticas (solo con #debug en la URL).
    if (location.hash === '#debug') (window as unknown as { __scene: GameScene }).__scene = s;
    s.setModel(model);
    const el = wrap.current!;
    const fit = () => s.resize(el.clientWidth, el.clientHeight);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    s.start();
    onReady(s);
    const vis = () => (document.hidden ? s.stop() : s.start());
    document.addEventListener('visibilitychange', vis);
    return () => {
      audio.setSlow(false);
      ro.disconnect();
      s.dispose();
      document.removeEventListener('visibilitychange', vis);
    };
    // La escena se crea una sola vez.
  }, []);

  const { casa } = props;
  const deQuien = useRef(casa);
  useEffect(() => {
    if (deQuien.current === casa) scene.current?.setModel(model);
    else scene.current?.muda(model);
    deQuien.current = casa;
  }, [model, casa]);

  useEffect(() => {
    if (!scene.current) return;
    if (paused) scene.current.stop();
    else scene.current.start();
  }, [paused]);

  return (
    <div class={slow ? t('barra.sceneview.scene_slow') : 'scene'} ref={wrap}>
      <canvas
        ref={canvas}
        class="pixel scene-canvas"
        aria-label={t('barra.sceneview.la_taberna_el_jarro')}
      />
      {failed && (
        <p class="scene-fail" role="alert">
          {t('barra.sceneview.este_navegador_no_puede')}
        </p>
      )}
    </div>
  );
}
