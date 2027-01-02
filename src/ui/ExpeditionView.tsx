import type { ComponentChildren } from 'preact';
import { GuiaLink } from './GuiaLink';
import { useEffect, useRef, useState } from 'preact/hooks';
import { audio } from '../audio/audio';
import { EXP_HOURS } from '../core/balance';
import { LifeBar } from './LifeBar';
import { hpOf } from '../core/health';
import {
  canDrink,
  canKeepOn,
  distAt,
  expWeather,
  hoursHome,
  itemGlow,
  matGlow,
  riskNow,
  unidos,
} from '../core/expedition';
import type { BossFight, Expedition, GameState } from '../core/model';
import { ExpeditionAnswer, ExpeditionCard, type Votos } from './ExpeditionCard';
import { ExpDiary, lastNotable } from './ExpDiary';
import { ExpLogLine } from './ExpLogLine';
import { matsMsg, type Material } from '../core/materials';
import { dangerClass } from '../data/labels';
import { ESCRITORIO, MOVIL } from '../world/visor/encuadre';
import { Visor } from '../world/visor/escena';
import { GLOW_SFX, glowClass } from './glow';
import { Icon } from './icons';
import { ItemImage, itemProps } from './ItemImage';
import { MatIcon } from './mats';
import { PotionIcon } from './PotionIcon';
import { Portrait } from './Portrait';
import { marchNow } from './expedition';
import { lookOf, marksOf, heroFrame } from './view';
import { t, tx } from '../textos';
import { SheetGrip } from './SheetGrip';
import { FichaUnido, Marca, Unido, type Jugador, type Quiere } from './UnidoCamino';

interface Props {
  game: GameState;
  exp: Expedition;
  /** El paso del reloj de la taberna. */
  reloj: number;
  onClose: () => void;
  onHero: (id: string) => void;
  onBack: () => void;
  /** Que sigan explorando (si se puede: `canKeepOn`). */
  onOn: () => void;
  onChoose: (option: string) => void;
  onMute: (on: boolean) => void;
  /** Ver una pelea del diario. */
  onWatch: (fight: BossFight) => void;
  /** Darle a alguien una de las pociones que llevan. */
  onDrink: (heroId: string) => void;
  /** Es una con un amigo (`Juntos.tsx`): cómo va, de quién es cada héroe, lo votado y si han pedido volver. */
  juntos?: {
    estado: ComponentChildren;
    de: (heroId: string) => { texto: string; jugador: Jugador } | null;
    /** Uno de los que se han unido por el camino: quién lo quiere. */
    quiere: (heroId: string) => Quiere;
    votos: Votos;
    vuelta?: ComponentChildren;
    /** Cómo eligen si no hay nadie para votar. */
    actitud?: ComponentChildren;
  };
}

/** Desde qué ancho de pantalla el visor va a pantalla entera (320 × 200 a ×3). */
const DESK = '(min-width: 1000px)';
/** Pantalla más ancha que alta (para el visor grande). */
const FLAT = '(min-aspect-ratio: 1/1)';

/** Si la pantalla cumple `query` (y lo sigue al girar o cambiar el tamaño). */
function useMedia(query: string): boolean {
  const has = () => typeof matchMedia !== 'undefined' && matchMedia(query).matches;
  const [on, setOn] = useState(has);
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return;
    const mq = matchMedia(query);
    const change = () => setOn(mq.matches);
    mq.addEventListener('change', change);
    return () => mq.removeEventListener('change', change);
  }, [query]);
  return on;
}

/** El visor grande se recuerda en este navegador (si se puede). */
const BIG_KEY = 'jarro.visorGrande';
const bigSaved = () => {
  try {
    return localStorage.getItem(BIG_KEY) === '1';
  } catch {
    return false;
  }
};
const saveBig = (on: boolean) => {
  try {
    localStorage.setItem(BIG_KEY, on ? '1' : '0');
  } catch {
    // Sin almacenamiento: vale para esta vez.
  }
};

/** El visor: el paisaje con el grupo en directo y, debajo, cómo van y su diario. */
export function ExpeditionView({
  game,
  exp: e,
  reloj,
  onClose,
  onHero,
  onBack,
  onOn,
  onChoose,
  onMute,
  onWatch,
  onDrink,
  juntos,
}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const now = { ...marchNow(game, e), reloj };
  const nowRef = useRef(now);
  nowRef.current = now;

  // El visor (`world/visor/`): en el móvil, el cuadro de 156 × 140 a ×2; en escritorio, 320 × 200
  // a ×3. Se pinta a unos 12 fotogramas por segundo.
  const desk = useMedia(DESK);
  // En grande, apaisado: el paisaje de escritorio; de pie (el móvil vertical), el cuadro del móvil.
  const flat = useMedia(FLAT);
  // El visor grande: ocupa la ventana entera (el paisaje de escritorio, lo más grande que quepa),
  // arriba el grupo y abajo una franja con lo último del diario o la decisión que espera.
  const [big, setBigState] = useState(bigSaved);
  const setBig = (on: boolean) => {
    audio.play('select');
    saveBig(on);
    setBigState(on);
  };
  useEffect(() => {
    if (!big) return;
    // Esc primero achica el visor (antes de que la taberna lo cierre).
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape') return;
      ev.stopImmediatePropagation();
      saveBig(false);
      setBigState(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [big]);
  const wideScene = big ? flat : desk;
  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const enc = wideScene ? ESCRITORIO : MOVIL;
    c.width = enc.w;
    c.height = enc.h;
    const visor = new Visor(enc);
    let raf = 0;
    let last = -1;
    const start = performance.now();
    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      const tick = Math.floor((ms - start) / 83);
      if (tick === last) return;
      last = tick;
      visor.draw(ctx, nowRef.current, (ms - start) / 1000);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [wideScene, big]);

  // Lo que encuentran con el visor abierto suena y brilla según su rareza (EX18).
  const seen = useRef(e.log.length);
  // Lo que pasa con el visor abierto entra en el diario con la marca de nuevo (I2).
  const [freshFrom] = useState(e.log.length);
  // Al contestar, desde qué línea del diario es la respuesta (la carta la enseña en su sitio).
  const [answered, setAnswered] = useState<number | null>(null);
  const choose = (option: string) => {
    setAnswered(e.log.length);
    onChoose(option);
  };
  const diaryRef = useRef<HTMLHeadingElement>(null);
  const answer =
    !e.pending && answered !== null && e.log.length > answered ? (
      <ExpeditionAnswer
        lines={e.log
          .slice(answered)
          .filter((l) => l.h === e.log[answered]!.h)
          .map((l, j) => (
            <ExpLogLine key={answered + j} l={l} onWatch={onWatch} bare fresh />
          ))}
        onDiary={() => {
          // En grande no hay diario: se achica el visor y se baja hasta él.
          if (big) setBig(false);
          setTimeout(
            () => diaryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
            60,
          );
        }}
      />
    ) : null;
  const [flash, setFlash] = useState<{ g: number; key: number } | null>(null);
  useEffect(() => {
    const fresh = e.log.slice(seen.current).filter((l) => l.k === 'hallazgo' || l.g);
    seen.current = e.log.length;
    if (!fresh.length) return;
    const g = Math.max(...fresh.map((l) => l.g ?? 0)) as 0 | 1 | 2 | 3;
    audio.play(GLOW_SFX[g], g === 0 ? 0.6 : 1);
    if (!g) return;
    setFlash({ g, key: Date.now() });
    const id = setTimeout(() => setFlash(null), g === 3 ? 2600 : 1500);
    return () => clearTimeout(id);
  }, [e.log.length]);

  const heroes = e.heroIds.map((id) => game.heroes.find((h) => h.id === id)).filter((h) => !!h);
  // Los que se les han unido por el camino: van con ellos, y al volver se decide si se quedan.
  const nuevos = unidos(e);
  const [cual, setCual] = useState<string | null>(null);
  const visto = nuevos.find((h) => h.id === cual);
  const retratos = (grande: boolean) =>
    nuevos.map((h) => (
      <Unido
        key={h.id}
        hero={h}
        grande={grande}
        abierto={h.id === cual}
        quiere={juntos?.quiere(h.id)}
        onAbre={(si) => {
          audio.play('select', 0.5);
          setCual(si ? h.id : null);
        }}
      />
    ));
  const ficha = visto && (
    <FichaUnido
      hero={visto}
      fac={game.fac}
      quiere={juntos?.quiere(visto.id)}
      onCierra={() => setCual(null)}
    />
  );
  // En la de amigos, a quien aún no ha dicho si lo quiere.
  const sinDecir = juntos ? nuevos.find((h) => juntos.quiere(h.id).mio === undefined) : undefined;
  const dist = distAt(e);
  const risk = riskNow(game, e);
  const sky = expWeather(e);
  // Tocar las pociones: una para el que está peor (si a alguien le falta vida).
  const worstDrinker = heroes
    .filter((h) => canDrink(game, h.id, e.id))
    .sort((a, b) => hpOf(a) - hpOf(b))[0];
  const mats = Object.keys(e.bag.mats).filter(
    (m) => (e.bag.mats[m as Material] ?? 0) > 0,
  ) as Material[];
  const day = Math.floor(e.hours / EXP_HOURS) + 1;
  const scene = (
    <>
      <canvas
        ref={canvas}
        class="exp-visor-canvas pixel"
        role="img"
        aria-label={t(`expediciones.expeditionview.ahora.${now.mode}`, { vuelta: now.home })}
      />
      {flash && (
        <span
          key={flash.key}
          class={`exp-flash glow-${flash.g}`}
          style={{ left: now.home ? '40%' : '60%' }}
          aria-hidden="true"
        />
      )}
    </>
  );

  if (big) {
    const last = lastNotable(e.log);
    return (
      <div
        class="exp-big"
        role="dialog"
        aria-label={t('expediciones.expeditionview.titulo', { rumbo: e.heading })}
      >
        <header class="exp-big-top">
          <div class="exp-big-title">
            <span class="eyebrow">
              {t('expediciones.expeditionview.dia', { dia: day, vuelta: !!e.turn })}
            </span>
            <b>{t('expediciones.expeditionview.titulo', { rumbo: e.heading })}</b>
          </div>
          <div class="exp-big-crew">
            {heroes.map((h) => (
              <button key={h.id} class="exp-big-member" onClick={() => onHero(h.id)}>
                <span class="pick-name">{h.name.split(' ')[0]}</span>
                <LifeBar hero={h} />
              </button>
            ))}
            {retratos(true)}
          </div>
          <button
            class="btn-icon"
            aria-label={t('expediciones.expeditionview.achicar')}
            title={t('expediciones.expeditionview.achicar')}
            onClick={() => setBig(false)}
          >
            <Icon name="chico" size={14} />
          </button>
          <button
            class="btn-icon"
            aria-label={t('expediciones.expeditionview.cerrar')}
            onClick={onClose}
          >
            <Icon name="close" size={14} />
          </button>
        </header>
        <div class="exp-big-stage">
          {scene}
          {ficha}
        </div>
        <footer class="exp-big-strip">
          {e.pending ? (
            <ExpeditionCard game={game} exp={e} onChoose={choose} votos={juntos?.votos} />
          ) : answer ? (
            answer
          ) : last ? (
            <ol class="trip-log exp-log">
              <ExpLogLine key={last.i} l={last.l} onWatch={onWatch} fresh={last.i >= freshFrom} />
            </ol>
          ) : (
            <p class="tiny">{t('expediciones.expeditionview.nada_aun')}</p>
          )}
        </footer>
      </div>
    );
  }

  return (
    <div class="card-backdrop as-sheet" onClick={onClose}>
      <article
        class="herocard questsheet tripsheet expview"
        onClick={(ev) => ev.stopPropagation()}
        aria-label={t('expediciones.expeditionview.titulo', { rumbo: e.heading })}
      >
        <SheetGrip onDown={onClose} />
        <GuiaLink a={e.pending ? 'suceso' : 'visor'} class="herocard-x is-guia" />
        <button
          class="btn-icon herocard-x"
          aria-label={t('expediciones.expeditionview.cerrar')}
          onClick={onClose}
        >
          <Icon name="close" size={14} />
        </button>
        <div class="qs-scroll">
          <div class={`exp-visor ${desk ? 'is-desk' : 'is-frame'}`}>
            {scene}
            <button
              class="btn-icon exp-grow"
              aria-label={t('expediciones.expeditionview.agrandar')}
              title={t('expediciones.expeditionview.agrandar')}
              onClick={() => setBig(true)}
            >
              <Icon name="grande" size={14} />
            </button>
          </div>
          <header class="qs-head">
            <span class="eyebrow">
              {t('expediciones.expeditionview.dia', { dia: day, vuelta: !!e.turn })}
            </span>
            <h3>{t('expediciones.expeditionview.titulo', { rumbo: e.heading })}</h3>
            {juntos ? (
              juntos.estado
            ) : (
              <label class="exp-mute">
                <input
                  type="checkbox"
                  checked={!!e.mute}
                  onChange={(ev) => onMute((ev.target as HTMLInputElement).checked)}
                />
                <Icon name={e.mute ? 'mute' : 'bell'} size={12} />
                {e.mute ? t('expediciones.carta.silenciada') : t('expediciones.carta.silenciar')}
              </label>
            )}
          </header>
          <ExpeditionCard game={game} exp={e} onChoose={choose} votos={juntos?.votos} />
          {answer}
          <div class="chips qs-facts">
            <span class="fact">
              <Icon name="pasos" size={12} />
              {t('expediciones.expeditionview.lejos', { dias: Math.floor(dist) })}
            </span>
            <span class="fact">
              <Icon name="pan" size={12} />
              {t('expediciones.expeditionview.raciones', { n: e.rations })}
            </span>
            {(e.potions ?? 0) > 0 && (
              <button
                class="fact exp-potions"
                disabled={!worstDrinker}
                aria-label={t('expediciones.expeditionview.pociones_ayuda', { n: e.potions ?? 0 })}
                onClick={() => worstDrinker && onDrink(worstDrinker.id)}
              >
                <PotionIcon />
                {t('expediciones.expeditionview.pociones', { n: e.potions ?? 0 })}
              </button>
            )}
            {sky !== 'claro' && (
              <span class="fact exp-sky">{t(`expediciones.expeditionview.tiempo.${sky}`)}</span>
            )}
            <span class={`danger danger-${dangerClass(risk)}`}>
              {t(`expediciones.expeditionview.riesgo.${risk}`)}
            </span>
          </div>
          <div class="chips exp-bag" aria-label={t('expediciones.expeditionview.mochila')}>
            <b class="qs-sub">{t('expediciones.expeditionview.mochila')}</b>
            {e.bag.gold > 0 && (
              <span class="fact">
                <Icon name="coin" size={12} />
                {e.bag.gold}
              </span>
            )}
            {mats.map((m) => (
              <span
                key={m}
                class={`fact ${glowClass(matGlow(m))}`}
                title={tx(matsMsg({ [m]: e.bag.mats[m] }))}
              >
                <MatIcon m={m} size={12} />
                {e.bag.mats[m]}
              </span>
            ))}
            {(e.bag.items ?? []).map((it) => (
              <span
                key={it.id}
                class={`fact exp-bag-item ${glowClass(itemGlow(it.rarity))}`}
                title={tx(it.name)}
              >
                <ItemImage {...itemProps(it)} scale={1} />
              </span>
            ))}
            {!e.bag.gold && !mats.length && !e.bag.items?.length && (
              <span class="tiny">{t('expediciones.expeditionview.vacia')}</span>
            )}
          </div>
          <div class="exp-crew">
            {heroes.map((h) => {
              const dueno = juntos?.de(h.id);
              return (
                <div key={h.id} class="exp-member-wrap">
                  <button class="exp-member" onClick={() => onHero(h.id)}>
                    <span class="exp-cara">
                      <Portrait
                        look={lookOf(h)}
                        marks={marksOf(h)}
                        frame={heroFrame(h)}
                        scale={1}
                        alive={false}
                      />
                      {dueno && <Marca {...dueno.jugador} />}
                    </span>
                    <span class="pick-name">{h.name.split(' ')[0]}</span>
                    {dueno && <span class="sr-only">{dueno.texto}</span>}
                    <LifeBar hero={h} />
                  </button>
                  {canDrink(game, h.id, e.id) && (
                    <button
                      class="btn btn-wood exp-drink"
                      aria-label={t('expediciones.expeditionview.pocion_a', { heroe: h.name })}
                      onClick={() => onDrink(h.id)}
                    >
                      <PotionIcon />
                      {t('expediciones.expeditionview.pocion')}
                    </button>
                  )}
                </div>
              );
            })}
            {retratos(false).map((x) => (
              <div key={x.key} class="exp-member-wrap">
                {x}
              </div>
            ))}
          </div>
          {ficha}
          {sinDecir && !ficha && (
            <p class="unido-pista">
              <Icon name="mano" size={12} />
              {t('expediciones.unido.pista', { nombre: sinDecir.name.split(' ')[0]! })}
            </p>
          )}
          {juntos?.actitud}
          <h4 class="qs-sub" ref={diaryRef}>
            {t('expediciones.expeditionview.diario')}
          </h4>
          <ExpDiary
            log={e.log}
            heading={e.heading}
            onWatch={onWatch}
            now={{ sky, rations: e.rations }}
            freshFrom={freshFrom}
          />
        </div>
        {juntos?.vuelta}
        {e.turn ? (
          <>
            <p class="qs-warn exp-home" role="status">
              {t('expediciones.expeditionview.de_vuelta', {
                dias: Math.floor(hoursHome(e) / EXP_HOURS),
              })}
            </p>
            {/* Si la vuelta fue cosa tuya, o por un herido que ya se ha recuperado, pueden seguir. */}
            {canKeepOn(game, e) && !juntos?.vuelta && (
              <button class="btn btn-wood qs-send" onClick={onOn}>
                <Icon name="pasos" size={16} />
                {t(`expediciones.expeditionview.${e.turn.why === 'herido' ? 'retomar' : 'seguir'}`)}
              </button>
            )}
          </>
        ) : juntos?.vuelta ? null : (
          <button class="btn btn-wood qs-send" onClick={onBack}>
            <Icon name="home" size={16} />
            {t('expediciones.expeditionview.volver')}
          </button>
        )}
      </article>
    </div>
  );
}
