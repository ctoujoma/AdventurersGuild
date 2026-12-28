/**
 * El asalto en directo (Beta). Arriba, el cartel «¡Asalto!» con cuántos bandidos quedan en pie; los
 * mandos de la pelea (velocidad, «Auto» y «Saltar»), ahí mismo en escritorio y en una fila baja, en
 * lugar de las pestañas, en el móvil. Los héroes se mandan en la escena (`MandosAsalto`; usuario,
 * 28 dic). La cámara sigue la pelea hasta que el jugador arrastra la vista: entonces sale «Seguir la
 * pelea».
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { FightControls, FoeBar, QuienManda } from './FightHud';
import { MandosAsalto } from './MandosAsalto';
import type { GameScene } from './SceneView';
import { t, tx } from '../textos';

type SceneRef = { current: GameScene | null };

/** Lo que se ve del asalto en directo (se lee de la escena unas siete veces por segundo). */
interface RaidView {
  /** Bandidos en pie, de los que venían. */
  quedan: number;
  eran: number;
  /** Cómo ha acabado (si ha acabado). */
  end: string | null;
  follow: boolean;
  speed: number;
}

function useRaid(scene: SceneRef): RaidView | null {
  const [view, setView] = useState<RaidView | null>(null);
  useEffect(() => {
    const read = () => {
      const s = scene.current;
      const live = s?.liveRaid?.live;
      if (!s || !live) return setView(null);
      const r = live.result;
      const bands = live.bands();
      setView({
        quedan: bands.filter((b) => !b.down && !b.gone && b.hp > 0).length,
        eran: bands.length,
        end: !r
          ? null
          : !r.escaped
            ? t('paneles.raidcrew.los_habeis_echado')
            : r.stolen > 0
              ? t('paneles.raidcrew.se_escapan_con_monedas', { stolen: r.stolen })
              : t('paneles.raidcrew.se_escapan_pero_sin'),
        follow: s.raidFollow,
        speed: s.raidSpeed,
      });
    };
    read();
    const id = setInterval(read, 150);
    return () => clearInterval(id);
  }, [scene]);
  return view;
}

interface Props {
  scene: SceneRef;
  /** El interruptor «Auto» (T3.3, ajuste `auto`). */
  auto?: boolean;
  onAuto?: (on: boolean) => void;
}

/** Los mandos del asalto: ×1/×2, «Auto» (se recuerda) y «Saltar». */
function RaidControls({ scene, speed, auto, onAuto }: { speed: number } & Props) {
  return (
    <FightControls
      replay={false}
      speed={speed}
      onSpeed={(n) => {
        if (scene.current) scene.current.raidSpeed = n;
      }}
      auto={auto}
      onAuto={onAuto ? () => onAuto(!auto) : undefined}
      onSkip={() => scene.current?.skipRaid()}
    />
  );
}

/** Lo de encima de la escena: el cartel, los héroes y la cámara. `wide`: escritorio. */
export function RaidHud({
  game,
  scene,
  wide,
  auto,
  onAuto,
}: { game: GameState; wide: boolean } & Props) {
  const view = useRaid(scene);
  useEffect(() => {
    if (scene.current) scene.current.raidAuto = !!auto;
  }, [auto, scene]);
  // Marcar un blanco en la escena también apaga «Auto» (4d): el motor lo dice. (Solo al pasar de
  // encendido a apagado: recién encendido, el motor aún no se ha enterado.)
  const estaba = useRef(false);
  useEffect(() => {
    const esta = scene.current?.liveRaid?.live?.autoOn !== false;
    if (auto && estaba.current && !esta) onAuto?.(false);
    estaba.current = esta;
  }, [auto, view, scene, onAuto]);
  if (!view) return null;
  const banda = game.raid ? tx(game.raid.band) : '';
  return (
    <div class="raid-hud">
      <MandosAsalto game={game} scene={scene} auto={auto} onAuto={onAuto} />
      <FoeBar foes={[]} banner={view.end ?? t('paneles.pelea.asalto', { banda })}>
        {!view.end && (
          <span class="raid-quedan">
            {t('paneles.pelea.bandidos_en_pie', { n: view.quedan, max: view.eran })}
          </span>
        )}
        {wide && !view.end && (
          <RaidControls scene={scene} speed={view.speed} auto={auto} onAuto={onAuto} />
        )}
      </FoeBar>
      {!view.end && <QuienManda auto={!!auto} onManda={onAuto ? () => onAuto(false) : undefined} />}
      {!view.end && !view.follow && (
        <button
          class="btn btn-wood raid-cam"
          onClick={() => {
            if (scene.current) scene.current.raidFollow = true;
          }}
        >
          {t('paneles.pelea.seguir_pelea')}
        </button>
      )}
    </div>
  );
}

/** En el móvil, los mandos en una fila baja, en lugar de las pestañas. */
export function RaidTira({ scene, auto, onAuto }: Props) {
  const view = useRaid(scene);
  return (
    <div class="raid-tira">
      <RaidControls scene={scene} speed={view?.speed ?? 1} auto={auto} onAuto={onAuto} />
    </div>
  );
}
