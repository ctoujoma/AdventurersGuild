import { useEffect, useMemo, useState } from 'preact/hooks';
import { GuiaLink } from './GuiaLink';
import { audio } from '../audio/audio';
import { DAYS, RANKS, gradoAt, gradoDe, gradoRango } from '../core/balance';
import { tillReady } from '../core/collect';
import { oroDeHoy } from '../core/cuenta';
import { customOf, nextPayment, salaries } from '../core/game';
import { beerCap, dailyYield, foodCap, hungryTonight } from '../core/larder';
import { goldCap, vaultFull } from '../core/vault';
import { premioDe, rankUnlocks } from '../core/ranks';
import { escudoDe, gradoAvance, gradoNombre } from './rango';
import { dawnIn, shortDawn } from './when';
import type { GameState, Report } from '../core/model';
import { Counter } from './Counter';
import { Icon } from './icons';
import { AlertBell, type BellView } from './AlertBell';
import type { Go, Notice } from './alerts';
import { weekOf, nextEvent } from './calendar';
import { BASIC, MATERIAL_LIST, matCap, matOf, storeLevel } from '../core/materials';
import { MatIcon } from './mats';
import { potionCap } from '../core/crafting';
import { potionIcon } from '../art/items';
import { BufferImage } from './BufferImage';
import { t } from '../textos';

/** Lo que se despliega bajo la barra: el oro, la fama, la despensa, los almacenes o la semana. */
type Pop = 'oro' | 'fama' | 'despensa' | 'almacen' | 'semana';

/**
 * Barra superior: día, nombre y rango del gremio, oro, fama, comida, cerveza y próximo pago. Al tocar
 * una cifra se despliega debajo su detalle (de uno en uno; tocar fuera lo cierra). A la derecha, la campana (avisos e informes),
 * el sonido y el engranaje (partidas, ajustes y menú principal).
 */
export function Hud({
  game,
  onSettings,
  onGuia,
  onSaves,
  onTitle,
  alerts,
  onAlert,
  onHush,
  hushedCount,
  onUnhush,
  quiet,
  reports,
  onReport,
  onReadAll,
  onHistory,
  bell,
  onBell,
  onGo,
}: {
  game: GameState;
  onSettings: () => void;
  onGuia: () => void;
  onSaves: () => void;
  onTitle: () => void;
  alerts: Notice[];
  onAlert: (n: Notice) => void;
  onHush: (ids: string[]) => void;
  hushedCount: number;
  onUnhush: () => void;
  quiet?: boolean;
  reports: Report[];
  onReport: (id: string) => void;
  onReadAll: () => void;
  onHistory: () => void;
  bell: BellView | null;
  onBell: (v: BellView | null) => void;
  /** Tocar algo del calendario lleva a lo suyo. */
  onGo: (g: Go) => void;
}) {
  const [pop, setPop] = useState<Pop | null>(null);
  const flip = (p: Pop) => {
    audio.play(pop === p ? 'close' : 'open', 0.5);
    setGear(false);
    onBell(null);
    setPop((cur) => (cur === p ? null : p));
  };
  const [gear, setGear] = useState(false);
  const abierto = !!pop || gear || !!bell;
  const cierra = () => {
    setPop(null);
    setGear(false);
    onBell(null);
  };
  useEffect(() => {
    if (!pop && !gear) return;
    // En captura: Escape cierra solo lo de la barra, no también la hoja que haya debajo.
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      setPop(null);
      setGear(false);
    };
    document.addEventListener('keydown', esc, true);
    return () => document.removeEventListener('keydown', esc, true);
  }, [pop, gear]);
  // Cuando la partida manda (la noche, el amanecer, un pago, una pelea), la barra se recoge.
  useEffect(() => {
    if (!quiet) return;
    setPop(null);
    setGear(false);
  }, [quiet]);
  /** Una entrada del engranaje: cierra el menú y abre lo suyo. */
  const gearItem = (
    icon: 'pergamino' | 'info' | 'ajustes' | 'puerta',
    label: string,
    go: () => void,
  ) => (
    <button
      class="gear-item"
      onClick={() => {
        audio.play('select');
        setGear(false);
        go();
      }}
    >
      <Icon name={icon} size={16} />
      <span>{label}</span>
    </button>
  );
  const [sound, setSound] = useState(audio.on);
  useEffect(() => audio.subscribe(setSound), []);
  const pay = nextPayment(game);
  const due = pay ? pay.amount + salaries(game) : 0;
  const close = pay ? pay.day - game.day <= 2 : false;
  const short = pay ? game.gold < due : false;
  // El escalón de ahora y el siguiente; `sube`: el siguiente rango que abre algo.
  const grado = gradoDe(game.rep);
  const at = gradoAt(grado + 1);
  const sube = RANKS[gradoRango(grado) + 1];
  const left = pay ? pay.day - game.day : 0;
  const when = dawnIn(left);
  const made = dailyYield(game);
  const opens = sube ? rankUnlocks(gradoRango(grado) + 1) : [];
  const premio = premioDe(grado + 1);
  const escudo = useMemo(() => escudoDe(game), [game.custom, grado]);
  const hungry = hungryTonight(game);
  const hoy = oroDeHoy(game);
  const caja = tillReady(game);
  const oroCap = goldCap(game);
  // Despensa y almacenes (F3) y la semana (I4).
  const foodMax = foodCap(game.building);
  const beerMax = beerCap(game.building);
  const potMax = potionCap(game);
  const mats = MATERIAL_LIST.filter(
    (m) => BASIC.includes(m) || matOf(game, m) > 0 || matCap(game, m) > 0,
  );
  const stores = game.building.rooms.filter((r) => r.type === 'almacen' && r.level > 0).length;
  const matsFull = mats.some((m) => matCap(game, m) > 0 && matOf(game, m) >= matCap(game, m));
  const week = weekOf(game);
  const next = nextEvent(week, game.day);
  const payBad = close && short;
  const raidSoon = !!game.raid?.warned;
  const calCls = raidSoon || payBad ? 'danger' : close || short ? 'warn' : '';
  const capBar = (v: number) => (
    <i class="hud-cap" aria-hidden="true">
      <i style={{ width: `${Math.round(Math.max(0, Math.min(1, v)) * 100)}%` }} />
    </i>
  );
  return (
    <header class={`hud ${abierto ? 'is-abierta' : ''}`}>
      {abierto && <div class="hud-scrim" onClick={cierra} />}
      <div class="hud-day">
        <span class="hud-k">{t('barra.hud.dia')}</span>
        <b>{game.mode === 'libre' ? game.day : Math.min(game.day, DAYS)}</b>
        {game.mode !== 'libre' && <small>/{DAYS}</small>}
      </div>
      <div class="hud-name">
        <BufferImage buf={escudo} scale={2} />
        <div>
          <b>{customOf(game).name}</b>
          <span>{t('barra.hud.gremio_de', { nombre: gradoNombre(grado) })}</span>
        </div>
      </div>
      <div class="hud-stats">
        <button
          data-gold
          class={`hud-stat ${game.gold >= oroCap ? 'danger' : vaultFull(game) ? 'warn' : ''} ${pop === 'oro' ? 'is-open' : ''}`}
          aria-label={t('barra.hud.oro', { oro: game.gold, cabe: oroCap })}
          aria-expanded={pop === 'oro'}
          onClick={() => flip('oro')}
        >
          <span class="hud-num">
            <Icon name="coin" size={16} />
            <Counter value={game.gold} />
          </span>
          {capBar(game.gold / Math.max(1, oroCap))}
        </button>
        <button
          class={`hud-stat ${pop === 'fama' ? 'is-open' : ''}`}
          aria-label={t('barra.hud.fama', { fama: game.rep, hay: true, at })}
          aria-expanded={pop === 'fama'}
          onClick={() => flip('fama')}
        >
          <span class="hud-num">
            {/* En estrecho no cabe el nombre: el escudo va aquí, en vez de la estrella. */}
            <span class="hud-escudo">
              <BufferImage buf={escudo} scale={1} />
            </span>
            <Icon name="star" size={16} class="hud-estrella" />
            <Counter value={game.rep} />
          </span>
          {capBar(gradoAvance(game.rep))}
        </button>
        <button
          data-food
          data-beer
          class={`hud-stat hud-pick ${hungry ? 'warn' : ''} ${pop === 'despensa' ? 'is-open' : ''}`}
          aria-label={t('barra.hud.despensa', { raciones: game.food, jarras: game.beer })}
          aria-expanded={pop === 'despensa'}
          onClick={() => flip('despensa')}
        >
          <span class="hud-num">
            <Icon name="pan" size={16} />
            <Counter value={game.food} />
            <span class="hud-caret" aria-hidden="true">
              ▾
            </span>
          </span>
          {capBar(game.food / Math.max(1, foodMax))}
        </button>
        <button
          class={`hud-stat hud-pick ${matsFull ? 'warn' : ''} ${pop === 'almacen' ? 'is-open' : ''}`}
          aria-label={t('barra.hud.almacenes', { n: stores })}
          aria-expanded={pop === 'almacen'}
          onClick={() => flip('almacen')}
        >
          <Icon name="barril" size={16} />
          <span class="hud-caret" aria-hidden="true">
            ▾
          </span>
        </button>
        <button
          class={`hud-stat hud-pick hud-cal ${calCls} ${pop === 'semana' ? 'is-open' : ''}`}
          aria-label={t('barra.hud.semana', { hay: !!next, dias: next?.in ?? 0 })}
          aria-expanded={pop === 'semana'}
          onClick={() => flip('semana')}
        >
          <Icon name="calendario" size={16} />
          {next && <small class="hud-due">{shortDawn(next.in)}</small>}
          {(raidSoon || payBad) && <i class="hud-dot" aria-hidden="true" />}
        </button>
        <AlertBell
          alerts={alerts}
          onGo={onAlert}
          onHush={onHush}
          hushedCount={hushedCount}
          onUnhush={onUnhush}
          quiet={quiet}
          reports={reports}
          onReport={onReport}
          onReadAll={onReadAll}
          onHistory={onHistory}
          open={bell}
          onOpen={(v) => {
            setPop(null);
            setGear(false);
            onBell(v);
          }}
          today={game.day}
        />
        <button
          class="btn-icon hud-sound"
          aria-label={sound ? t('barra.hud.silenciar') : t('barra.hud.activar_sonido')}
          aria-pressed={sound}
          onClick={() => audio.toggle()}
        >
          <Icon name={sound ? 'sound' : 'mute'} size={16} />
        </button>
        <div class="alerts gear">
          <button
            class="btn-icon"
            data-tut="engranaje"
            aria-label={t('barra.hud.partidas_ajustes_y_menu')}
            aria-expanded={gear}
            onClick={() => {
              audio.play(gear ? 'close' : 'open');
              setPop(null);
              onBell(null);
              setGear(!gear);
            }}
          >
            <Icon name="ajustes" size={16} />
          </button>
          {gear && (
            <>
              <div class="alerts-pop gear-pop" role="menu" aria-label={t('barra.hud.sistema')}>
                {gearItem('pergamino', t('barra.hud.partidas'), onSaves)}
                {gearItem('info', t('guias.ui.nombre'), onGuia)}
                {gearItem('ajustes', t('barra.hud.ajustes'), onSettings)}
                {gearItem('puerta', t('barra.hud.menu_principal'), onTitle)}
              </div>
            </>
          )}
        </div>
      </div>
      {pop === 'oro' && (
        <div class="hud-pop" role="dialog" aria-label={t('barra.hud.oro_titulo')}>
          <h5>
            {t('barra.hud.oro_titulo')}
            <GuiaLink a="caja" />
          </h5>
          <div class={`hud-res ${vaultFull(game) ? 'is-full' : ''}`}>
            <Icon name="coin" size={16} />
            <span>{t('barra.hud.oro_tesoro')}</span>
            <b>
              {game.gold}/{oroCap}
            </b>
            {capBar(game.gold / Math.max(1, oroCap))}
            {vaultFull(game) && <small>{t('barra.hud.oro_lleno')}</small>}
          </div>
          {pay && (
            <div class={`hud-res ${short ? 'is-corto' : ''}`}>
              <Icon name="calendario" size={16} />
              <span>{t('barra.hud.oro_salarios')}</span>
              <b>{due - pay.amount}</b>
              {pay.amount > 0 && (
                <>
                  <span class="hud-res-2">{t('barra.hud.oro_cuota')}</span>
                  <b>{pay.amount}</b>
                </>
              )}
              <small>
                {t('barra.hud.oro_pago', {
                  when,
                  dia: pay.day,
                  deuda: pay.amount > 0,
                  total: due,
                  falta: Math.max(0, due - game.gold),
                })}
              </small>
            </div>
          )}
          <div class="hud-oro-hoy">
            <span>{t('barra.hud.oro_hoy')}</span>
            <b class="is-entra">+{hoy.entra}</b>
            <b class="is-sale">−{hoy.sale}</b>
          </div>
          {caja > 0 && <p class="hud-pop-line">{t('barra.hud.oro_caja', { n: caja })}</p>}
        </div>
      )}
      {/* U7: la fama, con lo que falta para el siguiente rango y lo que abre (antes, una frase larga). */}
      {pop === 'fama' && (
        <div class="hud-pop" role="dialog" aria-label={t('barra.hud.fama_titulo')}>
          <h5>{t('barra.hud.gremio_de', { nombre: gradoNombre(grado) })}</h5>
          <div class="hud-res hud-fama">
            <BufferImage buf={escudo} scale={2} />
            <span>{t('barra.hud.fama_hasta', { nombre: gradoNombre(grado + 1) })}</span>
            <b>
              {game.rep}/{at}
            </b>
            {capBar(gradoAvance(game.rep))}
            {/* El de un escalón ya cobrado (se perdió la fama y se recupera) no se repite. */}
            {grado >= (game.grado ?? 0) && (
              <small>
                {t('barra.hud.fama_premio', {
                  premio:
                    'pieza' in premio
                      ? t('rangos.premio.da_pieza')
                      : t('rangos.premio.da_oro', { oro: premio.oro, planos: premio.planos }),
                })}
              </small>
            )}
          </div>
          {sube && opens.length > 0 && (
            <>
              <p class="hud-pop-line">{t('barra.hud.fama_abre', { nombre: sube.name })}</p>
              <ul class="hud-opens">
                {opens.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
            </>
          )}
          <p class="hud-pop-line">{t('barra.hud.fama_como')}</p>
        </div>
      )}
      {pop === 'despensa' && (
        <div class="hud-pop" role="dialog" aria-label={t('barra.hud.despensa_titulo')}>
          <h5>
            {t('barra.hud.despensa_titulo')}
            <GuiaLink a="cena" />
          </h5>
          <div class="hud-res">
            <Icon name="pan" size={16} />
            <span>{t('barra.hud.raciones')}</span>
            <b>
              {game.food}/{foodMax}
            </b>
            {capBar(game.food / Math.max(1, foodMax))}
            <small>{t('barra.hud.raciones_dia', { hace: made.food, sin_cena: hungry })}</small>
          </div>
          <div class="hud-res">
            <Icon name="jarra" size={16} />
            <span>{t('barra.hud.jarras')}</span>
            <b>
              {game.beer}/{beerMax}
            </b>
            {capBar(game.beer / Math.max(1, beerMax))}
            <small>{t('barra.hud.jarras_dia', { saca: made.beer })}</small>
          </div>
          {(potMax > 0 || (game.potions ?? 0) > 0) && (
            <div class="hud-res">
              <BufferImage buf={potionIcon()} scale={1} />
              <span>{t('barra.hud.pociones')}</span>
              <b>
                {game.potions ?? 0}/{potMax}
              </b>
            </div>
          )}
        </div>
      )}
      {pop === 'almacen' && (
        <div class="hud-pop" role="dialog" aria-label={t('barra.hud.almacenes_titulo')}>
          <h5>{t('barra.hud.almacenes_titulo')}</h5>
          <p class="hud-pop-line">
            {storeLevel(game)
              ? t('barra.hud.almacenes_hay', { n: stores, cabe: matCap(game, 'hierro') })
              : t('barra.hud.almacenes_sin', { cabe: matCap(game, 'hierro') })}
          </p>
          {mats.map((m) => {
            const cap = matCap(game, m);
            const n = matOf(game, m);
            return (
              <div key={m} class={`hud-res ${cap > 0 && n >= cap ? 'is-full' : ''}`}>
                <MatIcon m={m} size={16} />
                <span>{t(`materiales.${m}.nombre`)}</span>
                <b>{cap > 0 ? `${n}/${cap}` : n}</b>
                {cap > 0 && capBar(n / cap)}
              </div>
            );
          })}
        </div>
      )}
      {pop === 'semana' && (
        <div class="hud-pop hud-week" role="dialog" aria-label={t('barra.hud.semana_titulo')}>
          <h5>
            {t('barra.hud.semana_titulo')}
            <GuiaLink a="pago" />
          </h5>
          <div class="hud-days">
            {week.map((d) => (
              <div key={d.day} class={`hud-day-col ${d.day === game.day ? 'is-today' : ''}`}>
                <b>{d.day === game.day ? t('barra.calendario.hoy') : d.day}</b>
                <div class={`hud-day-list ${d.items.length > 3 ? 'is-many' : ''}`}>
                  {d.items.map((it, i) => (
                    <button
                      key={i}
                      class={`hud-ev is-${it.k}`}
                      title={it.detail ? `${it.text}: ${it.detail}` : it.text}
                      onClick={() => {
                        setPop(null);
                        onGo(it.go);
                      }}
                    >
                      <Icon name={it.icon} size={12} />
                      <span>{it.text}</span>
                      {it.detail && <small>{it.detail}</small>}
                    </button>
                  ))}
                </div>
                {d.items.length > 3 && (
                  <small class="hud-day-more">
                    {t('barra.calendario.mas', { n: d.items.length - 3 })}
                  </small>
                )}
              </div>
            ))}
          </div>
          {pay && (
            <p class="hud-pop-line">
              {pay.amount
                ? t('barra.hud.proximo_pago_el_dia', {
                    dia: pay.day,
                    when,
                    deuda: pay.amount,
                    salarios: due - pay.amount,
                    total: due,
                    no_llega: short,
                  })
                : t('barra.hud.salarios_del_dia_monedas', {
                    dia: pay.day,
                    when,
                    total: due,
                    no_llega: short,
                  })}
            </p>
          )}
        </div>
      )}
    </header>
  );
}
