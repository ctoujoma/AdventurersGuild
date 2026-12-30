/**
 * La expedición con amigos (`docs/palomar.md`, `core/compartida.ts`): sus filas en El Palomar (las invitaciones,
 * las que esperan y las que están en marcha), la hoja de prepararla o de unirse, y verla con el visor de siempre
 * (`ExpeditionView`), con quién está, a qué paso va y lo que vota cada uno.
 */
import { useEffect, useReducer, useRef, useState } from 'preact/hooks';
import { CABEN, MAX_COMPARTIDAS, MAX_INVITADOS, libres, type Va } from '../../puente/compartidas';
import { audio } from '../audio/audio';
import {
  DIA_MIN,
  RACIONES,
  bebe,
  comoPartida,
  diaDe,
  pide,
  pregunta,
  type Viaje,
} from '../core/compartida';
import { HEADINGS, headingOpen } from '../core/expedition';
import type { BossFight, Compartida, GameState, Heading } from '../core/model';
import type { Action } from '../core/game';
import { palomarDe } from '../core/palomar';
import { amigos, type Amigo } from '../platform/amigos';
import { compartidas, type Mia } from '../platform/compartidas';
import { msg, t } from '../textos';
import type { Go } from './alerts';
import { ExpeditionView } from './ExpeditionView';
import { daysOut } from './expedition';
import { HeroPick, guardNote, pickRank } from './HeroPick';
import { hurtNote } from './hurtNote';
import { Icon, type IconName } from './icons';
import { Portrait } from './Portrait';
import { SheetGrip } from './SheetGrip';
import { heroFrame, lookOf, marksOf } from './view';
import { Why, apagado } from './Why';

/** El nivel de la torre desde el que se invita. (Para unirse, basta con tenerla en pie.) */
export const JUNTOS_DESDE = 3;

/** Lo que se abre: preparar una (con ese amigo), unirse a una o verla. */
export type Abre = { que: 'prepara'; amigo?: string } | { que: 'une' | 've'; id: string };

/** Repinta cuando cambian; con `cada`, también cada tanto (ms). */
export function useCompartidas(cada = 0): void {
  const [, pinta] = useReducer((n: number) => n + 1, 0);
  useEffect(() => compartidas.oye(() => pinta(0)), []);
  useEffect(() => amigos.oye(() => pinta(0)), []);
  useEffect(() => {
    if (!cada) return;
    const id = setInterval(() => pinta(0), cada);
    return () => clearInterval(id);
  }, [cada]);
}

// ---------- En El Palomar ----------

/** ¿Está esperando a que él diga algo? (Unirse, o votar.) */
export function esperaTuya(m: Mia): boolean {
  if (!compartidas.yo(m)?.n) return true;
  return votaciones(m).some((x) => !x.mio);
}

/** Lo que se vota ahora, y si él ya ha votado. */
function votaciones(m: Mia): { clave: string; mio?: string }[] {
  if (!m.viaje || !amigos.id) return [];
  const p = pregunta(m.viaje);
  const que = pide(m.viaje);
  const abiertas = m.vista.votaciones;
  const mio = (clave: string) => {
    const voto = abiertas.find((x) => x.clave === clave)?.votos[amigos.id!];
    return voto ? { clave, mio: voto } : { clave };
  };
  return [
    ...(p ? [mio(p.clave)] : []),
    ...(que && abiertas.some((x) => x.clave === que) ? [mio(que)] : []),
  ];
}

/** Las filas: con `amigo`, solo las que hay con él. Null si no hay ninguna. */
export function FilasJuntos({
  game,
  amigo,
  onAbre,
}: {
  game: GameState;
  amigo?: string;
  onAbre: (a: Abre) => void;
}) {
  useCompartidas(30_000);
  const xs = compartidas
    .de(game)
    .filter((m) => !amigo || m.vista.gente.some((x) => x.id === amigo))
    .sort((a, b) => Number(esperaTuya(b)) - Number(esperaTuya(a)));
  if (!xs.length) return null;
  return (
    <>
      {xs.map((m) => (
        <Fila key={m.id} game={game} m={m} onAbre={onAbre} />
      ))}
    </>
  );
}

function Fila({ game, m, onAbre }: { game: GameState; m: Mia; onAbre: (a: Abre) => void }) {
  const con = compartidas.con(m);
  const { rumbo, gente, va } = m.vista;
  const demas = compartidas.otros(m);
  const quien = compartidas.con(m, gente.slice(0, 1));
  if (m.rota) return <small>{t('compartida.fila.rota')}</small>;
  if (!compartidas.yo(m)?.n)
    return (
      <div class="palomar-nov">
        <span class="palomar-que">
          <b>{t('compartida.fila.te_invita', { con: quien })}</b>
          <small>
            <QueInvita m={m} />
          </small>
        </span>
        <div class="palomar-botones">
          <button class="btn btn-wood" onClick={() => compartidas.fuera(m)}>
            {t('compartida.fila.no')}
          </button>
          <button class="btn btn-gold" onClick={() => onAbre({ que: 'une', id: m.id })}>
            {t('compartida.fila.mira')}
          </button>
        </div>
      </div>
    );
  const e = m.viaje?.e;
  const decide = esperaTuya(m);
  const ya = demas.filter((x) => x.n);
  // (A quien no ha contestado y no es amigo suyo no le puede poner nombre.)
  const faltan = demas.filter((x) => !x.n && amigos.lista.some((y) => y.id === x.id));
  const con_ = (xs: Va[]) => (xs.length ? compartidas.con(m, xs) : '');
  // (Las de esta partida que aún no han salido, o que ya van.)
  if (!game.compartidas?.some((c) => c.id === m.id)) return null;
  return (
    <div class={!va && ya.length ? '' : `palomar-lado ${decide ? 'palomar-nov' : ''}`}>
      <span class="palomar-que">
        <b>
          {va
            ? t('compartida.fila.va', { con, rumbo })
            : t('compartida.fila.espera', { con: con_(faltan), n: faltan.length })}
        </b>
        <small>
          {!va || !e
            ? `${t('compartida.fila.espera_que', { rumbo, n: demas.length })}${
                ya.length
                  ? ` ${t('compartida.fila.apuntados', { con: con_(ya), n: ya.length })}`
                  : ''
              }`
            : decide
              ? t('compartida.fila.pregunta')
              : t('compartida.fila.va_que', { dia: diaDe(m.viaje!), vuelta: !!e.turn })}
        </small>
      </span>
      {va && e ? (
        <button
          class={`btn ${decide ? 'btn-gold' : 'btn-wood'}`}
          onClick={() => onAbre({ que: 've', id: m.id })}
        >
          {t('compartida.fila.ve')}
        </button>
      ) : (
        <div class="palomar-botones">
          <button class="btn btn-wood" onClick={() => compartidas.fuera(m)}>
            {t('compartida.fila.retira')}
          </button>
          {!!ya.length && gente[0]!.id === amigos.id && (
            <button class="btn btn-gold" onClick={() => compartidas.ya(m)}>
              {t('compartida.fila.ya')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** A dónde le invitan, con cuántos, los sitios que le quedan y quién más va. */
function QueInvita({ m }: { m: Mia }) {
  const { gente, rumbo } = m.vista;
  const van = gente.reduce((n, x) => n + x.n, 0);
  const mas = compartidas.otros(m).filter((x) => x.id !== gente[0]!.id && x.n);
  return (
    <>
      {t('compartida.fila.te_invita_que', { rumbo, n: van, caben: libres(gente, amigos.id ?? '') })}
      {mas.length
        ? ` ${t('compartida.fila.apuntados', { con: compartidas.con(m, mas), n: mas.length })}`
        : ''}
    </>
  );
}

/** El bloque para prepararla (en la hoja de un amigo y en la pestaña Grupo), con las que haya. */
export function BloqueJuntos({
  game,
  amigo,
  onAbre,
}: {
  game: GameState;
  amigo?: Amigo;
  onAbre: (a: Abre) => void;
}) {
  useCompartidas();
  const puede = palomarDe(game).nivel >= JUNTOS_DESDE;
  const why = !puede
    ? t('compartida.con_nivel')
    : !compartidas.conectadas
      ? t('compartida.sin_red')
      : !amigos.lista.length
        ? t('compartida.sin_amigos')
        : !compartidas.caben
          ? t('compartida.otra', { n: MAX_COMPARTIDAS })
          : '';
  return (
    <section class="palomar-bloque">
      <h3>{t('compartida.titulo')}</h3>
      <FilasJuntos game={game} onAbre={onAbre} {...(amigo ? { amigo: amigo.id } : {})} />
      <div class="palomar-lado">
        <small>{why || t('compartida.que')}</small>
        {puede && (
          <button
            class="btn btn-wood"
            disabled={!!why}
            onClick={() => onAbre({ que: 'prepara', ...(amigo ? { amigo: amigo.id } : {}) })}
          >
            {t('compartida.boton')}
          </button>
        )}
      </div>
    </section>
  );
}

// ---------- Prepararla, o unirse ----------

const ICONO: Record<Heading, IconName> = {
  bosque: 'bosque',
  sierra: 'monte',
  marismas: 'pantano',
  ruinas: 'ruina',
};

/** `m`: la invitación a la que se une (sin ella, se prepara una). */
export function HojaJuntos({
  game,
  amigo,
  m,
  onSale,
  onClose,
  onHecho,
}: {
  game: GameState;
  amigo?: string;
  m?: Mia;
  /** Los suyos se apartan. */
  onSale: (c: Compartida) => void;
  onClose: () => void;
  /** Ha salido el recado (o no). */
  onHecho: (bien: boolean, con: string) => void;
}) {
  useCompartidas();
  const lista = [...amigos.lista].sort(
    (a, b) => Number(amigos.aqui.has(b.id)) - Number(amigos.aqui.has(a.id)),
  );
  const [a, setA] = useState<string[]>(() =>
    amigo ? [amigo] : lista.length === 1 ? [lista[0]!.id] : [],
  );
  const [rumbo, setRumbo] = useState<Heading>((m?.vista.rumbo as Heading) ?? 'bosque');
  const [racion, setRacion] = useState<number>(m?.vista.racion ?? RACIONES.serie);
  const [sel, setSel] = useState<string[]>([]);
  const [manda, setManda] = useState(false);
  const con = m
    ? compartidas.con(m)
    : t('general.lista', { xs: lista.filter((x) => a.includes(x.id)).map((x) => x.nombre) });
  const max = m ? libres(m.vista.gente, amigos.id ?? '') : CABEN - Math.max(1, a.length);
  const total = racion * sel.length;
  const party = game.heroes.filter((h) => sel.includes(h.id));
  const why =
    total > game.food ? t('compartida.hoja.faltan', { hay: Math.floor(game.food), n: total }) : '';
  const nota = guardNote(game, party) ?? hurtNote(game, sel);
  const heroes = game.heroes
    .filter((h) => h.status !== 'muerto')
    .sort((x, y) => pickRank(x) - pickRank(y) || y.lvl - x.lvl);
  const toca = (id: string) => {
    if (sel.includes(id)) {
      audio.play('deselect');
      setSel(sel.filter((x) => x !== id));
    } else if (sel.length < max) {
      audio.play('select');
      setSel([...sel, id]);
    }
  };
  const invitado = (id: string) => {
    const ya = a.includes(id);
    if (!ya && a.length >= MAX_INVITADOS) return;
    audio.play(ya ? 'deselect' : 'select');
    const xs = ya ? a.filter((x) => x !== id) : [...a, id];
    setA(xs);
    // (A cada uno se le guarda un sitio.)
    setSel(sel.slice(0, CABEN - Math.max(1, xs.length)));
  };
  const paso = (d: number) => {
    const n = Math.max(RACIONES.min, Math.min(RACIONES.max, racion + d));
    if (n !== racion) audio.play('select', 0.5);
    setRacion(n);
  };
  const va = async () => {
    setManda(true);
    const bien = m
      ? await compartidas.acepta(game, m, sel, onSale)
      : await compartidas.invita(game, a, rumbo, racion, sel, onSale);
    onHecho(bien, con);
  };
  const titulo = con ? t('compartida.hoja.titulo', { con }) : t('compartida.titulo');
  return (
    <div class="card-backdrop as-sheet" onClick={onClose}>
      <article
        class="herocard questsheet expsheet"
        onClick={(e) => e.stopPropagation()}
        aria-label={titulo}
      >
        <SheetGrip onDown={onClose} />
        <button
          class="btn-icon herocard-x"
          aria-label={t('compartida.hoja.cerrar')}
          onClick={onClose}
        >
          <Icon name="close" size={14} />
        </button>
        <div class="qs-scroll">
          <header class="qs-head">
            <h3>{titulo}</h3>
          </header>
          {!m && lista.length > 1 && (
            <>
              <h4 class="qs-sub">
                {t('compartida.hoja.con_quien_n', { n: a.length, max: MAX_INVITADOS })}
              </h4>
              <div class="juntos-amigos" role="group" aria-label={t('compartida.hoja.con_quien')}>
                {lista.map((x) => {
                  const on = a.includes(x.id);
                  const esta = amigos.aqui.has(x.id);
                  return (
                    <button
                      key={x.id}
                      class={`juntos-paso ${esta ? 'is-vivo' : ''} ${on ? 'is-on' : ''}`}
                      aria-pressed={on}
                      aria-label={
                        esta ? x.nombre : t('compartida.hoja.sin_estar', { nombre: x.nombre })
                      }
                      disabled={!on && a.length >= MAX_INVITADOS}
                      onClick={() => invitado(x.id)}
                    >
                      {x.nombre}
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {m && (
            <p class="tiny">
              <QueInvita m={m} />
            </p>
          )}
          {!m && (
            <>
              <h4 class="qs-sub">{t('compartida.hoja.rumbo')}</h4>
              <div class="exp-headings" role="radiogroup">
                {HEADINGS.map((h) => {
                  const abierto = headingOpen(game, h);
                  return (
                    <button
                      key={h}
                      role="radio"
                      aria-checked={rumbo === h}
                      class={`exp-heading ${abierto ? '' : 'is-works is-locked'}`}
                      disabled={!abierto}
                      onClick={() => {
                        audio.play('select');
                        setRumbo(h);
                      }}
                    >
                      <Icon name={abierto ? ICONO[h] : 'candado'} size={20} />
                      <b>{t(`expediciones.rumbos.${h}.titulo`)}</b>
                    </button>
                  );
                })}
              </div>
            </>
          )}
          <h4 class="qs-sub">{t('compartida.hoja.quien_va', { n: sel.length, max })}</h4>
          <div class="picks">
            {heroes.map((h) => (
              <HeroPick
                key={h.id}
                game={game}
                hero={h}
                on={sel.includes(h.id)}
                onToggle={() => toca(h.id)}
              />
            ))}
          </div>
          {!m && !!a.length && sel.length >= max && (
            <p class="tiny">{t('compartida.hoja.sitio', { con })}</p>
          )}
          <h4 class="qs-sub">{t('compartida.hoja.raciones')}</h4>
          <div class="exp-rations">
            {!m && (
              <button
                class="btn btn-wood"
                aria-label={t('compartida.hoja.menos')}
                onClick={() => paso(-1)}
              >
                −
              </button>
            )}
            <span class="exp-rations-n">
              <Icon name="pan" size={14} />
              <b>{racion}</b>
              <span class="row-sub">
                {t('compartida.hoja.raciones_que', {
                  total,
                  quedan: Math.max(0, Math.floor(game.food) - total),
                })}
              </span>
            </span>
            {!m && (
              <button
                class="btn btn-wood"
                aria-label={t('compartida.hoja.mas')}
                onClick={() => paso(1)}
              >
                +
              </button>
            )}
          </div>
          <p class="tiny">{t('compartida.hoja.dias', { dias: daysOut(1, racion) })}</p>
          <h4 class="qs-sub">{t('compartida.hoja.como')}</h4>
          <ul class="juntos-como">
            {(['como_1', 'como_2', 'como_3'] as const).map((k) => (
              <li key={k}>{t(`compartida.hoja.${k}`, { min: DIA_MIN })}</li>
            ))}
          </ul>
        </div>
        {!why && nota && (
          <p class="qs-warn" role="status">
            {nota}
          </p>
        )}
        <button
          class="btn btn-gold qs-send"
          {...apagado(why)}
          disabled={!sel.length || !!why || manda || !compartidas.conectadas || (!m && !a.length)}
          onClick={() => void va()}
        >
          <Icon name="pasos" size={16} />
          {manda
            ? t('compartida.hoja.mandando')
            : t(m ? 'compartida.hoja.une' : 'compartida.hoja.invita', {
                n: m || a.length ? sel.length : -1,
                k: a.length,
                con,
              })}
        </button>
        <Why why={why} />
      </article>
    </div>
  );
}

// ---------- Verla ----------

/** Las peleas de antes de ahora ya se han visto; a tiempo real, también la de esta hora (duraría una hora). */
function paraVer(v: Viaje, vivo: boolean): Viaje {
  if (vivo) return v;
  const log = v.e.log.map((l) => (l.k === 'pelea' ? { ...l, vista: true as const } : l));
  return { ...v, e: { ...v.e, log } };
}

export function VisorJuntos({
  m,
  onHero,
  onWatch,
  onClose,
}: {
  m: Mia;
  /** Uno de los suyos (su id en casa). */
  onHero: (id: string) => void;
  onWatch: (fight: BossFight, casa: GameState) => void;
  onClose: () => void;
}) {
  useCompartidas(1000);
  if (!m.viaje) return null;
  const { vista } = m;
  const vivo = vista.vivo && compartidas.conectadas;
  const v = paraVer(m.viaje, vivo);
  // (Mientras llega la hora siguiente, que la luz no se adelante a lo que pasa.)
  const casa = comoPartida(v, compartidas.seg(m));
  const puesto = vista.gente.findIndex((x) => x.id === amigos.id);
  const deQuien = (id: string) => vista.gente[Number(id.split('.')[0])];
  const p = pregunta(m.viaje);
  const que = pide(m.viaje);
  const votos = (clave: string) => vista.votaciones.find((x) => x.clave === clave)?.votos ?? {};
  const van = p ? votos(p.clave) : {};
  const mio = amigos.id ? van[amigos.id] : undefined;
  const vota = (clave: string, voto: string) => {
    audio.play('select');
    compartidas.vota(m, clave, voto);
  };
  const demas = compartidas.otros(m).filter((x) => !x.fuera);
  const ausentes = demas.filter((x) => !x.aqui);
  /** Los que están y aún no han votado eso. */
  const faltan = (xs: Record<string, string>) => demas.filter((x) => x.aqui && !xs[x.id]);
  const nombres = (xs: Va[]) => ({ con: xs.length ? compartidas.con(m, xs) : '', n: xs.length });
  const vuelta = que && vista.votaciones.find((x) => x.clave === que);
  const pidio = vuelta && Object.keys(vuelta.votos)[0];
  const miVuelta = vuelta && amigos.id ? vuelta.votos[amigos.id] : undefined;
  return (
    <ExpeditionView
      game={casa}
      exp={v.e}
      reloj={1}
      onClose={onClose}
      onHero={(id) => deQuien(id)?.id === amigos.id && onHero(id.slice(`${puesto}.`.length))}
      onBack={() => vota('volver', 'si')}
      onOn={() => vota('seguir', 'si')}
      onChoose={(o) => p && vota(p.clave, o)}
      onMute={() => {}}
      onWatch={(f) => onWatch(f, casa)}
      onDrink={(id) => {
        audio.play('glint');
        compartidas.cambia(m, (x) => bebe(x, id));
      }}
      juntos={{
        estado: (
          <p class={`juntos-paso ${vivo ? 'is-vivo' : ''}`} role="status">
            {t(
              !compartidas.conectadas
                ? 'compartida.visor.sin_red'
                : vivo
                  ? 'compartida.visor.vivo'
                  : 'compartida.visor.lento',
              { ...nombres(vivo ? demas : ausentes), min: DIA_MIN },
            )}
          </p>
        ),
        de: (id) => {
          const x = deQuien(id);
          if (!x) return '';
          return x.id === amigos.id
            ? t('compartida.visor.tuyo')
            : t('compartida.visor.de', { con: compartidas.nombre(x) });
        },
        votos: {
          de: (o) =>
            vista.gente
              .filter((x) => van[x.id] === o)
              .map((x) =>
                x.id === amigos.id
                  ? t('compartida.visor.voto_mio')
                  : t('compartida.visor.voto_de', { con: compartidas.nombre(x) }),
              ),
          mio,
          nota:
            mio && faltan(van).length
              ? t('compartida.visor.votado', nombres(faltan(van)))
              : t('compartida.visor.vota', {
                  ...nombres(ausentes),
                  otros: demas.length - ausentes.length,
                }),
        },
        vuelta: vuelta ? (
          <div class="juntos-vuelta">
            <b>
              {t(`compartida.visor.${que}_vota`, {
                quien: pidio === amigos.id ? 'tu' : 'el',
                con: compartidas.con(
                  m,
                  demas.filter((x) => x.id === pidio),
                ),
              })}
            </b>
            {miVuelta ? (
              <small>{t('compartida.visor.espera', nombres(faltan(vuelta.votos)))}</small>
            ) : (
              <div class="palomar-botones">
                <button class="btn btn-wood" onClick={() => vota(que, 'no')}>
                  {t('compartida.visor.no')}
                </button>
                <button class="btn btn-gold" onClick={() => vota(que, 'si')}>
                  {t('compartida.visor.si')}
                </button>
              </div>
            )}
          </div>
        ) : undefined,
      }}
    />
  );
}

/** Las suyas, en la lista de los que están fuera (el mapa). */
export function FueraJuntos({ game, onVe }: { game: GameState; onVe: (id: string) => void }) {
  useCompartidas();
  const xs = game.compartidas ?? [];
  if (!xs.length) return null;
  return (
    <>
      <div class="map-trips-h">
        <b>{t('compartida.con_amigos')}</b>
        <span class="row-sub">{xs.length}</span>
      </div>
      <ul class="map-trip-list exp-list">
        {xs.map((c) => {
          const m = compartidas.una(c.id);
          const e = c.va ? m?.viaje?.e : undefined;
          const espera = !!e && esperaTuya(m!);
          return (
            <li key={c.id} class="map-trip">
              <button class="map-trip-main" disabled={!e} onClick={() => onVe(c.id)}>
                <span class="map-trip-faces" aria-hidden="true">
                  {game.heroes
                    .filter((h) => c.heroIds.includes(h.id))
                    .map((h) => (
                      <span key={h.id} class="map-trip-face">
                        <Portrait
                          look={lookOf(h)}
                          marks={marksOf(h)}
                          frame={heroFrame(h)}
                          scale={1}
                          alive={false}
                        />
                      </span>
                    ))}
                </span>
                <span class="map-trip-text">
                  <b>
                    {t(c.va ? 'compartida.fila.va' : 'compartida.fila.espera', {
                      rumbo: c.heading,
                      con: m ? compartidas.con(m) : c.con,
                      n: 1,
                    })}
                  </b>
                  {(e || c.va) && (
                    <span class="row-sub">
                      {e
                        ? espera
                          ? t('compartida.fila.pregunta')
                          : t('compartida.fila.va_que', { dia: diaDe(m!.viaje!), vuelta: !!e.turn })
                        : t('compartida.sin_red')}
                    </span>
                  )}
                </span>
                {espera && (
                  <span class="trip-chip is-wait">{t('expediciones.mappanel.responde')}</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

// ---------- En la partida ----------

/** Cuadra la partida con lo que dice el puente (salen, vuelven) y avisa de lo que pasa. */
export function useJuntos({
  game,
  gameRef,
  mira,
  dispatch,
  toast,
}: {
  game: GameState;
  gameRef: { current: GameState };
  /** La que tiene abierta: de esa no se avisa. */
  mira: string | null;
  dispatch: (a: Action) => void;
  toast: (texto: string, go?: Go) => void;
}): void {
  useCompartidas();
  const avisadas = useRef(new Set<string>());
  const cuadra = () => {
    for (let x = compartidas.toca(gameRef.current); x; x = compartidas.toca(gameRef.current)) {
      const id = x.id;
      const con = gameRef.current.compartidas?.find((c) => c.id === id)?.con ?? '';
      if (x.que === 'va') {
        dispatch({ type: 'compartidaVa', id, con: x.con });
        toast(t('compartida.aviso.salen', { con: x.con }), { juntos: { que: 've', id } });
      } else if (x.que === 'suelta') {
        dispatch({ type: 'compartidaSuelta', id });
        // (Si la ha cancelado él, ya lo sabe.)
        if (x.va) toast(t('compartida.aviso.perdida', { con }));
        else if (x.por) toast(t('compartida.aviso.suelta', { con, por: x.por }));
      } else {
        const { viaje, puesto, de } = x;
        dispatch({ type: 'compartidaRecoge', id, viaje, puesto, de });
        toast(t('compartida.aviso.vuelven', { con }));
      }
    }
    for (const m of compartidas.de(gameRef.current)) {
      if (compartidas.yo(m)?.n || avisadas.current.has(m.id)) continue;
      avisadas.current.add(m.id);
      toast(t('compartida.aviso.invita', { con: compartidas.con(m, m.vista.gente.slice(0, 1)) }), {
        juntos: { que: 'une', id: m.id },
      });
    }
  };
  const ultimo = useRef(cuadra);
  ultimo.current = cuadra;
  useEffect(() => compartidas.oye(() => ultimo.current()), []);
  useEffect(() => ultimo.current(), [game.compartidas, game.seed]);
  compartidas.onSin = (m, xs) => {
    if (gameRef.current.compartidas?.some((c) => c.id === m.id))
      toast(t('compartida.aviso.sin', { con: t('general.lista', { xs }), n: xs.length }));
  };
  compartidas.onPasa = (m, lineas, luego) => {
    if (mira === m.id || !gameRef.current.compartidas?.some((c) => c.id === m.id)) return;
    const con = compartidas.con(m);
    const go = { juntos: { que: 've', id: m.id } } as const;
    const e = m.viaje!.e;
    const peleas = lineas.filter((l) => l.k === 'pelea');
    if (e.pending && lineas.some((l) => l.k === 'suceso'))
      toast(
        t('compartida.aviso.decide', {
          con,
          que: msg(`expediciones.sucesos.${e.pending.kind}.titulo`),
        }),
        go,
      );
    else if (e.llego) return;
    else if (luego) toast(t('compartida.aviso.luego', { con, n: peleas.length }), go);
    else if (peleas.some((l) => l.fight))
      toast(t('compartida.aviso.pelea', { con }), { ...go, pelea: true });
  };
}
