/**
 * El asalto en directo con la cara común de las peleas (T1.2, maquetas aprobadas). Arriba, el
 * cartel «¡Asalto!» con los bandidos y su vida (el que lleva saco, marcado) y, en escritorio, los
 * mandos; la cámara sigue la pelea (la más cercana a la cámara del tesoro) hasta que el jugador
 * arrastra la vista, con «Mirar libre» y «Seguir la pelea»; si hay otra pelea a la vez, una
 * ventanita con ella. Las tarjetas de los nuestros (`FightCrew`) no tapan la taberna: en
 * escritorio van en la columna de la izquierda y en el móvil, en una fila baja en lugar de las
 * pestañas. Con Beta (T3.3): cada bandido enseña su intención (en la barra y, las dos más próximas,
 * en la escena) y cada tarjeta lleva sus dos botones (ataque y respuesta); tocar a uno de los
 * nuestros (la tarjeta o en la escena) lo elige, a cámara lenta salvo con «Auto». Para moverlos se
 * les arrastra en la escena a una sala; tocar a un bandido, a por él.
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import { bufferCanvas } from '../art/canvas';
import { renderPortrait } from '../art/portraits/portrait';
import { isLeader } from '../core/assault';
import type { GameState } from '../core/model';
import { aspectoDe } from '../world/rooms/raid';
import { FightCrew, crewCard, type CrewCard } from './FightCrew';
import { foeDef, tipoDe } from '../data/enemigos';
import { FightControls, FoeBar, type FoeChip, QuienManda } from './FightHud';
import { aCola, actsOf, autoNow, yaEnCola, type ActView } from './intenciones';
import type { GameScene } from './SceneView';
import { heroFrame, lookOf, marksOf } from './view';
import { roomName } from './works';
import { t, tx } from '../textos';

type SceneRef = { current: GameScene | null };

/** Lo que se ve del asalto en directo (se lee de la escena unas siete veces por segundo). */
interface RaidView {
  crew: CrewCard[];
  foes: FoeChip[];
  /** El elegido (T3.3). */
  chosen: string | null;
  /** Cómo ha acabado (si ha acabado). */
  end: string | null;
  /** Las peleas de ahora (la que se sigue, primero), con quién pelea en cada una. */
  fights: { node: string; ids: string[] }[];
  follow: boolean;
  speed: number;
  /** Con el motor nuevo (los dos botones, las intenciones y la leyenda «i»). */
  v2: boolean;
}

const EMPTY: RaidView = {
  crew: [],
  foes: [],
  chosen: null,
  end: null,
  fights: [],
  follow: true,
  speed: 1,
  v2: false,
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
      // Con el motor nuevo (T3.3): los dos botones y la marca «Auto».
      const bands = live.bands();
      const ai = live.choices
        ? autoNow(
            live.log,
            live.t,
            (e) => e.t,
            (id) => !!live.touched?.(id),
          )
        : null;
      const crew = live
        .defs()
        .filter((d) => !d.worker)
        .map((d) => {
          const h = game.heroes.find((x) => x.id === d.id);
          const ch = live.choices?.(d.id);
          return crewCard(d, {
            ...(ch ? { acts: actsOf(d, ch, bands, !!ai?.has(d.id)) } : {}),
            name: h?.name.split(' ')[0] ?? d.id,
            look: h ? lookOf(h) : undefined,
            marks: h ? marksOf(h) : undefined,
            frame: h ? heroFrame(h) : undefined,
            note: d.to ? undefined : nodeName(game, d.node),
            moving: !!d.to,
          });
        });
      const foes = bands.map((b) => ({
        id: b.id,
        // Con Beta, cada uno por su tipo (matón, arquero, ganzúa, cabecilla).
        name: b.foe
          ? t(`peleas.bandidos.${b.foe}`)
          : isLeader(b)
            ? t('paneles.pelea.cabecilla')
            : t('paneles.pelea.bandido'),
        tipo: tipoDe(b.foe),
        acecha: foeDef(b.foe)?.acecha,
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
        chosen: s.raidChosen,
        end,
        fights,
        follow: s.raidFollow,
        speed: s.raidSpeed,
        v2: !!live.choices,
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
    const { look, marks } = aspectoDe(live!.plan(), id, i);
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
  /** El interruptor «Auto» (T3.3, ajuste `auto`). */
  auto?: boolean;
  onAuto?: (on: boolean) => void;
}

/** Los mandos del asalto: ×1/×2, «Auto» (T3.3: sin cámara lenta; se recuerda) y «Saltar». */
function RaidControls({ scene, view, auto, onAuto }: { view: RaidView } & Props) {
  return (
    <FightControls
      replay={false}
      speed={view.speed}
      onSpeed={(n) => {
        if (scene.current) scene.current.raidSpeed = n;
      }}
      auto={auto}
      onAuto={onAuto ? () => onAuto(!auto) : undefined}
      onSkip={() => scene.current?.skipRaid()}
    />
  );
}

/** Lo de encima de la escena: el cartel con los bandidos, la cámara y la otra pelea. */
export function RaidHud({ game, scene, wide, auto, onAuto }: Props) {
  const view = useRaid(game, scene);
  const thumb = useMemo(() => banditThumb(scene), [scene]);
  useEffect(() => {
    if (scene.current) scene.current.raidAuto = !!auto;
  }, [auto, scene]);
  // Marcar un blanco en la escena también apaga «Auto» (4d): el motor lo dice.
  const apagado = !!auto && scene.current?.liveRaid?.live?.autoOn === false;
  useEffect(() => {
    if (apagado) onAuto?.(false);
  }, [apagado, onAuto]);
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
        {wide && !view.end && (
          <RaidControls game={game} scene={scene} wide view={view} auto={auto} onAuto={onAuto} />
        )}
      </FoeBar>
      {!view.end && <QuienManda auto={!!auto} onManda={onAuto ? () => onAuto(false) : undefined} />}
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
export function RaidCards({ game, scene, wide, auto, onAuto }: Props) {
  const view = useRaid(game, scene);
  if (!view.crew.length) return null;
  const raid = () => scene.current?.liveRaid;
  const v2 = view.crew.some((h) => h.acts);
  /** Uno de los dos botones (T3.3): contra lo que toca y se suelta al héroe. */
  const act = (id: string, a: ActView) => {
    const live = raid()?.live;
    const to = a.to ? { to: a.to } : {};
    // T4.5: si recarga, en cola (otro toque no la quita).
    if (aCola(a)) {
      if (yaEnCola(live?.unit(id), a)) return;
      if (live?.order({ kind: 'cola', act: a.kind, who: id, ...to }) && auto) onAuto?.(false);
      return;
    }
    const ok =
      a.kind !== 'respuesta'
        ? live?.order({ kind: 'skill', who: id, r: a.kind === 'ataque2' ? 2 : 1, ...to })
        : live?.order({ kind: 'respond', who: id, ...to });
    if (ok && scene.current) scene.current.raidChosen = null;
    // Tocar cualquier botón apaga «Auto» entero (4d).
    if (ok && auto && live?.autoOn === false) onAuto?.(false);
  };
  return (
    <div class={`raid-tira ${wide ? 'is-column' : 'is-row'}`}>
      {!wide && !view.end && (
        <RaidControls
          game={game}
          scene={scene}
          wide={wide}
          view={view}
          auto={auto}
          onAuto={onAuto}
        />
      )}
      <FightCrew
        crew={view.crew}
        label={t('paneles.raidcrew.los_que_defienden_la')}
        playing={!view.end}
        column={wide}
        chosen={view.chosen}
        onPick={(id) => {
          // Con Beta, tocar la tarjeta lo elige (cámara lenta); si no, crítico o habilidad.
          const sc = scene.current;
          if (v2 && sc) sc.raidChosen = sc.raidChosen === id ? null : id;
          else raid()?.tap(id);
        }}
        onSkill={(id) => raid()?.live?.order({ kind: 'skill', who: id })}
        onAct={act}
      />
    </div>
  );
}
