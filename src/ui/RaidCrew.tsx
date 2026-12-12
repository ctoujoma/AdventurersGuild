/**
 * El asalto en directo con la cara común de las peleas (T1.2, maquetas aprobadas). Arriba, el
 * cartel «¡Asalto!» con los bandidos y su vida (el que lleva saco, marcado) y, en escritorio, los
 * mandos; la cámara sigue la pelea (la más cercana a la cámara del tesoro) hasta que el jugador
 * arrastra la vista, con «Mirar libre» y «Seguir la pelea»; si hay otra pelea a la vez, una
 * ventanita con ella. Las tarjetas de los nuestros (`FightCrew`) no tapan la taberna: en
 * escritorio van en la columna de la izquierda y en el móvil, en una fila baja en lugar de las
 * pestañas. Tocar una tarjeta coge el crítico si lo tiene abierto y, si no, lanza la habilidad;
 * para moverlos se les arrastra en la escena a una sala; tocar a un bandido, a por él.
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import { bufferCanvas } from '../art/canvas';
import { renderPortrait } from '../art/portraits/portrait';
import { isLeader } from '../core/assault';
import type { GameState } from '../core/model';
import { BANDIT_TYPES, banditLook } from '../world/battle';
import { FightCrew, crewCard, type CrewCard } from './FightCrew';
import { FightControls, FoeBar, type FoeChip } from './FightHud';
import type { GameScene } from './SceneView';
import { heroFrame, lookOf, marksOf } from './view';
import { roomName } from './works';
import { t, tx } from '../textos';

type SceneRef = { current: GameScene | null };

/** Lo que se ve del asalto en directo (se lee de la escena unas siete veces por segundo). */
interface RaidView {
  crew: CrewCard[];
  foes: FoeChip[];
  warn: boolean;
  /** Cómo ha acabado (si ha acabado). */
  end: string | null;
  /** Las peleas de ahora (la que se sigue, primero), con quién pelea en cada una. */
  fights: { node: string; ids: string[] }[];
  follow: boolean;
  speed: number;
}

const EMPTY: RaidView = {
  crew: [],
  foes: [],
  warn: false,
  end: null,
  fights: [],
  follow: true,
  speed: 1,
};

function useRaid(game: GameState, scene: SceneRef): RaidView {
  const [view, setView] = useState<RaidView>(EMPTY);
  useEffect(() => {
    const read = () => {
      const s = scene.current;
      const show = s?.liveRaid;
      const live = show?.live;
      if (!s || !show || !live) return setView(EMPTY);
      const r = live.result;
      const end = !r
        ? null
        : !r.escaped
          ? t('paneles.raidcrew.los_habeis_echado')
          : r.stolen > 0
            ? t('paneles.raidcrew.se_escapan_con_monedas', { stolen: r.stolen })
            : t('paneles.raidcrew.se_escapan_pero_sin');
      const crew = live
        .defs()
        .filter((d) => !d.worker)
        .map((d) => {
          const h = game.heroes.find((x) => x.id === d.id);
          return crewCard(d, {
            name: h?.name.split(' ')[0] ?? d.id,
            look: h ? lookOf(h) : undefined,
            marks: h ? marksOf(h) : undefined,
            frame: h ? heroFrame(h) : undefined,
            note: d.to ? undefined : nodeName(game, d.node),
            moving: !!d.to,
          });
        });
      const foes = live.bands().map((b) => ({
        id: b.id,
        name: isLeader(b) ? t('paneles.pelea.cabecilla') : t('paneles.pelea.bandido'),
        hp: Math.max(0, b.hp) / b.max,
        down: b.down || b.gone || b.hp <= 0,
        tag: b.gold > 0 ? t('paneles.pelea.saco', { n: b.gold }) : undefined,
      }));
      // Las peleas de ahora, con la que sigue la cámara (la preferida, si sigue) delante.
      const all = show.brawls();
      const first = all.find((f) => f.node === s.raidPrefer) ?? all[0];
      const fights = (first ? [first, ...all.filter((f) => f !== first)] : []).map((f) => ({
        node: f.node,
        ids: live.units.filter((u) => u.node === f.node && !u.to && !u.down).map((u) => u.id),
      }));
      setView({
        crew,
        foes,
        warn: show.warning,
        end,
        fights,
        follow: s.raidFollow,
        speed: s.raidSpeed,
      });
    };
    read();
    const id = setInterval(read, 150);
    return () => clearInterval(id);
  }, [game, scene]);
  return view;
}

/** El nombre de una sala del asalto (o el patio, o fuera). */
function nodeName(game: GameState, node: string): string {
  if (node === 'patio') return t('paneles.pelea.patio');
  if (node === 'fuera') return t('paneles.pelea.fuera');
  return roomName(game, node) || node;
}

/** El retrato de un bandido (su cara, como la pinta la escena) en la ficha de arriba. */
function banditThumb(scene: SceneRef) {
  return (id: string, cv: HTMLCanvasElement) => {
    const live = scene.current?.liveRaid?.live;
    const i = live ? live.bands().findIndex((b) => b.id === id) : -1;
    if (i < 0) return;
    const { look, marks } = banditLook(BANDIT_TYPES[i % BANDIT_TYPES.length]!, i);
    const img = bufferCanvas(renderPortrait(look, marks));
    if (cv.width !== img.width) cv.width = img.width;
    if (cv.height !== img.height) cv.height = img.height;
    const g = cv.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, cv.width, cv.height);
    g.drawImage(img, 0, 0);
  };
}

interface Props {
  game: GameState;
  scene: SceneRef;
  /** Escritorio (los mandos arriba; las tarjetas, en la columna de la izquierda). */
  wide: boolean;
}

/** Los mandos del asalto: ×1/×2, «Que se las apañen» (sin órdenes y a ×2) y «Saltar». */
function RaidControls({ scene, view }: { scene: SceneRef; view: RaidView }) {
  const [auto, setAuto] = useState(false);
  return (
    <FightControls
      replay={false}
      speed={view.speed}
      onSpeed={(n) => {
        if (scene.current) scene.current.raidSpeed = n;
      }}
      auto={auto}
      onAuto={() => {
        setAuto(true);
        if (scene.current) scene.current.raidSpeed = 2;
      }}
      onSkip={() => scene.current?.skipRaid()}
      help={t('paneles.raidcrew.arrastra_a_los_tuyos')}
    />
  );
}

/** Lo de encima de la escena: el cartel con los bandidos, la cámara y la otra pelea. */
export function RaidHud({ game, scene, wide }: Props) {
  const view = useRaid(game, scene);
  const thumb = useMemo(() => banditThumb(scene), [scene]);
  if (!view.foes.length) return null;
  const s = () => scene.current;
  const [now, other] = view.fights;
  const band = game.raid ? tx(game.raid.band) : '';
  return (
    <div class="raid-hud">
      <FoeBar
        foes={view.foes}
        thumb={thumb}
        banner={view.end ?? t('paneles.pelea.asalto', { banda: band })}
      >
        {wide && !view.end && <RaidControls scene={scene} view={view} />}
      </FoeBar>
      {!view.end && other && (
        // La ventanita de la otra pelea: quién pelea allí, con su vida, y «Ver esa».
        <aside class="raid-other">
          <b>{t('paneles.pelea.otra_pelea', { sala: nodeName(game, other.node) })}</b>
          <span class="raid-other-who">
            {other.ids.map((id) => {
              const c = view.crew.find((x) => x.id === id);
              const f = view.foes.find((x) => x.id === id);
              const hp = c?.hp ?? f?.hp ?? 0;
              return (
                <span key={id} class={f ? 'is-foe' : ''}>
                  {c?.name ?? f?.name}
                  <i>
                    <s style={{ width: `${Math.round(hp * 100)}%` }} />
                  </i>
                </span>
              );
            })}
          </span>
          <button
            class="btn btn-wood"
            onClick={() => {
              const sc = s();
              if (!sc) return;
              sc.raidPrefer = other.node;
              sc.raidFollow = true;
            }}
          >
            {t('paneles.pelea.ver_otra')}
          </button>
        </aside>
      )}
      {!view.end && (
        <div class={`raid-cam ${view.follow ? 'is-on' : ''}`} role="status">
          {view.follow && now && (
            <span>
              <i aria-hidden="true" />
              {t('paneles.pelea.camara_sigue', { sala: nodeName(game, now.node) })}
            </span>
          )}
          <button
            class="btn btn-wood"
            onClick={() => {
              const sc = s();
              if (sc) sc.raidFollow = !view.follow;
            }}
          >
            {view.follow ? t('paneles.pelea.mirar_libre') : t('paneles.pelea.seguir_pelea')}
          </button>
        </div>
      )}
    </div>
  );
}

/** Las tarjetas de los nuestros: en columna (escritorio) o en fila baja (móvil, con los mandos). */
export function RaidCards({ game, scene, wide }: Props) {
  const view = useRaid(game, scene);
  if (!view.crew.length) return null;
  const raid = () => scene.current?.liveRaid;
  return (
    <div class={`raid-tira ${wide ? 'is-column' : 'is-row'}`}>
      {!wide && !view.end && <RaidControls scene={scene} view={view} />}
      <FightCrew
        crew={view.crew}
        label={t('paneles.raidcrew.los_que_defienden_la')}
        playing={!view.end}
        column={wide}
        onCrit={(id) => raid()?.tap(id)}
        onPick={(id) => raid()?.tap(id)}
        onSkill={(id) => raid()?.live?.order({ kind: 'skill', who: id })}
        warn={view.warn}
        onCover={() => raid()?.cover()}
      />
    </div>
  );
}
