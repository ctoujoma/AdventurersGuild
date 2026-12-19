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
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { bufferCanvas } from '../art/canvas';
import { renderPortrait } from '../art/portraits/portrait';
import { isLeader } from '../core/assault';
import type { GameState } from '../core/model';
import { BANDIT_TYPES, banditLook } from '../world/battle';
import { FightCrew, crewCard, type CrewCard } from './FightCrew';
import { FightControls, FoeBar, type FoeChip } from './FightHud';
import { useFightHelp } from './FightHelp';
import {
  aCola,
  actsOf,
  autoNow,
  brokenNow,
  intentView,
  targetedBy,
  type ActView,
} from './intenciones';
import { IntentOverlay, type BadgeAt, type FlagAt } from './IntentOverlay';
import { FAMILY_HEX } from '../art/intenciones';
import { MOVES } from '../core/movimientos';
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
      // Con el motor nuevo (T3.3): los dos botones, el blanco de cada intención y la marca «Auto».
      const bands = live.bands();
      const aimed = live.choices ? targetedBy(bands) : null;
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
          const aim = aimed?.get(d.id);
          return crewCard(d, {
            ...(ch ? { acts: actsOf(d, ch, bands, !!ai?.has(d.id)) } : {}),
            ...(aim ? { aimed: { color: aim.color, icon: aim.icon, secs: aim.secs } } : {}),
            name: h?.name.split(' ')[0] ?? d.id,
            look: h ? lookOf(h) : undefined,
            marks: h ? marksOf(h) : undefined,
            frame: h ? heroFrame(h) : undefined,
            note: d.to ? undefined : nodeName(game, d.node),
            moving: !!d.to,
          });
        });
      const heroName = (id: string) =>
        game.heroes.find((x) => x.id === id)?.name.split(' ')[0] ?? id;
      const foes = bands.map((b) => ({
        id: b.id,
        // Con Beta, cada uno por su tipo (matón, arquero, ganzúa, cabecilla).
        name: b.foe
          ? t(`peleas.bandidos.${b.foe}`)
          : isLeader(b)
            ? t('paneles.pelea.cabecilla')
            : t('paneles.pelea.bandido'),
        hp: Math.max(0, b.hp) / b.max,
        down: b.down || b.gone || b.hp <= 0,
        tag: b.gold > 0 ? t('paneles.pelea.saco', { n: b.gold }) : undefined,
        ...(live.choices && !b.down && !b.gone ? { intent: intentView(b, heroName) } : {}),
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
  /** El interruptor «Auto» (T3.3, ajuste `auto`). */
  auto?: boolean;
  onAuto?: (on: boolean) => void;
}

/**
 * La leyenda «i» del asalto (T3.3): la ayuda vive en `RaidHud` (siempre en pantalla) y los mandos
 * pueden ir en las tarjetas (en el móvil): por aquí la abren.
 */
const raidHelp = { open: () => {} };

/** Los mandos del asalto: ×1/×2, «Auto» (T3.3: sin cámara lenta; se recuerda), «Saltar» y la «i». */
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
      onLegend={view.v2 ? () => raidHelp.open() : undefined}
    />
  );
}

/** Lo de encima de la escena: el cartel con los bandidos, la cámara y la otra pelea. */
export function RaidHud({ game, scene, wide, auto, onAuto }: Props) {
  const view = useRaid(game, scene);
  const thumb = useMemo(() => banditThumb(scene), [scene]);
  const [marks, setMarks] = useState<HTMLElement | null>(null);
  useIntentBadges(game, scene, wide, marks);
  useEffect(() => {
    if (scene.current) scene.current.raidAuto = !!auto;
  }, [auto, scene]);
  // La nota de la primera vez de cada intención y la leyenda «i» (T3.3): paran el asalto.
  const heroName = (id: string) => game.heroes.find((x) => x.id === id)?.name.split(' ')[0] ?? id;
  const help = useFightHelp({
    lessons: !auto,
    heroes: () => scene.current?.liveRaid?.live?.defs().filter((d) => !d.worker) ?? [],
    nameOf: (id) => {
      const u = scene.current?.liveRaid?.live?.unit(id);
      return u?.side === 'e' && u.foe ? t(`peleas.bandidos.${u.foe}`) : heroName(id);
    },
    tip: t('paneles.raidcrew.arrastra_a_los_tuyos'),
  });
  raidHelp.open = help.open;
  useEffect(() => {
    const id = setInterval(() => {
      const sc = scene.current;
      const live = sc?.liveRaid?.live;
      if (!sc) return;
      if (live?.choices && !live.result) help.check(live.bands());
      else if (help.busy) help.close();
      sc.raidHold = help.hold.current;
    }, 100);
    return () => {
      clearInterval(id);
      if (scene.current) scene.current.raidHold = false;
    };
  }, [scene, help.busy]);
  if (!view.foes.length) return null;
  const s = () => scene.current;
  const [now, other] = view.fights;
  const band = game.raid ? tx(game.raid.band) : '';
  return (
    <div class="raid-hud">
      <div class="raid-marks" aria-hidden="true" ref={setMarks} />
      {!view.end && help.view}
      <FoeBar
        foes={view.foes}
        thumb={thumb}
        banner={view.end ?? t('paneles.pelea.asalto', { banda: band })}
      >
        {wide && !view.end && (
          <RaidControls game={game} scene={scene} wide view={view} auto={auto} onAuto={onAuto} />
        )}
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
export function RaidCards({ game, scene, wide, auto, onAuto }: Props) {
  const view = useRaid(game, scene);
  if (!view.crew.length) return null;
  const raid = () => scene.current?.liveRaid;
  const v2 = view.crew.some((h) => h.acts);
  /** Uno de los dos botones (T3.3): contra lo que toca y se suelta al héroe. */
  const act = (id: string, a: ActView) => {
    const live = raid()?.live;
    const to = a.to ? { to: a.to } : {};
    // T4.5: si recarga o ya está en cola, en cola (o fuera de ella).
    if (aCola(a)) {
      live?.order({ kind: 'cola', act: a.kind, who: id, ...to });
      return;
    }
    const ok =
      a.kind === 'ataque'
        ? live?.order({ kind: 'skill', who: id, ...to })
        : live?.order({ kind: 'respond', who: id, ...to });
    if (ok && scene.current) scene.current.raidChosen = null;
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

/**
 * Los iconos de la intención sobre la escena del asalto (T3.3): los de las dos más próximas, la
 * diana sobre el blanco y «¡Parada!», en HTML encima de la escena y a cada fotograma.
 */
function useIntentBadges(
  game: GameState,
  scene: SceneRef,
  wide: boolean,
  root: HTMLElement | null,
): void {
  const wideRef = useRef(wide);
  wideRef.current = wide;
  useEffect(() => {
    if (!root) return;
    const overlay = new IntentOverlay(root, () => !wideRef.current);
    let raf = 0;
    const heroName = (id: string) => game.heroes.find((x) => x.id === id)?.name.split(' ')[0] ?? id;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const s = scene.current;
      const show = s?.liveRaid;
      const live = show?.live;
      if (!s || !show || !live?.choices || live.result) return overlay.clear();
      const badges: BadgeAt[] = [];
      for (const f of show.intents.shown) {
        const u = live.unit(f.body.id);
        const view = u ? intentView(u, heroName) : undefined;
        const p = s.screenOf(f.body.x, f.body.top);
        if (view) badges.push({ key: f.body.id, x: p.x, y: p.y, view });
      }
      const flags: FlagAt[] = [];
      for (const h of show.intents.aimed) {
        const by = show.intents.shown.find((f) => f.intent.to[0] === h.id);
        const p = s.screenOf(h.x, h.top - 1);
        flags.push({
          key: `d${h.id}`,
          kind: 'diana',
          x: p.x,
          y: p.y,
          color: FAMILY_HEX[by ? MOVES[by.intent.move].family : 'uno'],
          icon: 'debil',
        });
      }
      for (const [id, br] of brokenNow(live.log, live.t, (e) => e.t)) {
        const u = live.unit(id);
        const w = u ? show.spotOf(id) : null;
        if (!w) continue;
        const p = s.screenOf(w.x, w.y - 30);
        flags.push({
          key: `r${id}`,
          kind: 'roto',
          x: p.x,
          y: p.y,
          color: FAMILY_HEX[MOVES[br.move].family],
          text: t(`peleas.respuesta.${br.how}`),
        });
      }
      overlay.update(badges, flags);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      overlay.clear();
    };
  }, [game, scene, root]);
}
