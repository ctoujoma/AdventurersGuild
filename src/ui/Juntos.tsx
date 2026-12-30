/**
 * La expedición con amigos (`docs/palomar.md`, `core/compartida.ts`): sus filas en El Palomar (las invitaciones,
 * las que se preparan y las que están en marcha), la hoja de invitar, la mesa donde cada uno pone lo suyo a la vista
 * de los demás, y verla con el visor de siempre (`ExpeditionView`), con quién está, a qué paso va y lo que vota cada uno.
 */
import type { ComponentChildren } from 'preact';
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
import { HEADINGS, headingOpen, minRations, potionsMax } from '../core/expedition';
import type { BossFight, Compartida, GameState, Heading, Hero } from '../core/model';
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
import { PotionIcon } from './PotionIcon';
import { SheetGrip } from './SheetGrip';
import { heroFrame, lookOf, marksOf } from './view';
import { Why, apagado } from './Why';

/** El nivel de la torre desde el que se invita. (Para unirse, basta con tenerla en pie.) */
export const JUNTOS_DESDE = 3;

/** Lo que se abre: invitar a una (a ese amigo), prepararla entre todos o verla. */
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

/** ¿Está esperando a que él haga algo? (Poner lo suyo, sacarla si ya están todos, o votar.) */
export function esperaTuya(m: Mia): boolean {
  if (!m.vista.va) return !compartidas.yo(m)?.listo || !compartidas.faltan(m).length;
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
  if (m.rota) return <small>{t('compartida.fila.rota')}</small>;
  const decide = esperaTuya(m);
  if (!va) {
    const faltan = compartidas.faltan(m);
    const nueva = !compartidas.mia(m) && !compartidas.yo(m)?.n;
    return (
      <div class={decide ? 'palomar-nov' : ''}>
        <span class="palomar-que">
          <b>
            {nueva
              ? t('compartida.fila.te_invita', { con: compartidas.con(m, gente.slice(0, 1)) })
              : t('compartida.fila.prepara', { con })}
          </b>
          <small>
            {t('compartida.fila.prepara_que', { rumbo })} <Faltan xs={faltan} />
          </small>
        </span>
        <div class="palomar-botones">
          <button class="btn btn-wood" onClick={() => compartidas.fuera(m)}>
            {t(compartidas.mia(m) ? 'compartida.fila.retira' : 'compartida.fila.no')}
          </button>
          <button
            class={`btn ${decide ? 'btn-gold' : 'btn-wood'}`}
            onClick={() => onAbre({ que: 'une', id: m.id })}
          >
            {t('compartida.fila.abre')}
          </button>
        </div>
      </div>
    );
  }
  const e = m.viaje?.e;
  // (Solo las que lleva esta partida.)
  if (!e || !game.compartidas?.some((c) => c.id === m.id)) return null;
  return (
    <div class={`palomar-lado ${decide ? 'palomar-nov' : ''}`}>
      <span class="palomar-que">
        <b>{t('compartida.fila.va', { con, rumbo })}</b>
        <small>
          {decide
            ? t('compartida.fila.pregunta')
            : t('compartida.fila.va_que', { dia: diaDe(m.viaje!), vuelta: !!e.turn })}
        </small>
      </span>
      <button
        class={`btn ${decide ? 'btn-gold' : 'btn-wood'}`}
        onClick={() => onAbre({ que: 've', id: m.id })}
      >
        {t('compartida.fila.ve')}
      </button>
    </div>
  );
}

/** El nombre de uno. (De quien no ha contestado y no es amigo suyo, no se dice.) */
const quienEs = (x: Va): string => {
  const nombre = compartidas.nombre(x);
  return nombre === '?' ? t('compartida.mesa.otro') : nombre;
};

/** Quién falta por estar listo. */
function Faltan({ xs }: { xs: Va[] }) {
  const otros = xs.filter((x) => x.id !== amigos.id);
  return (
    <>
      {t('compartida.fila.faltan', {
        tu: otros.length < xs.length,
        n: otros.length,
        con: t('general.lista', { xs: otros.map(quienEs) }),
      })}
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
    : !compartidas.prepara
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

/** A dónde: los rumbos que tiene abiertos quien invita. */
function Rumbos({
  game,
  rumbo,
  onRumbo,
}: {
  game: GameState;
  rumbo: Heading;
  onRumbo: (h: Heading) => void;
}) {
  return (
    <div class="exp-headings" role="radiogroup" aria-label={t('compartida.hoja.rumbo')}>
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
              if (h !== rumbo) onRumbo(h);
            }}
          >
            <Icon name={abierto ? ICONO[h] : 'candado'} size={20} />
            <b>{t(`expediciones.rumbos.${h}.titulo`)}</b>
          </button>
        );
      })}
    </div>
  );
}

function Hoja({
  titulo,
  onClose,
  children,
  pie,
}: {
  titulo: string;
  onClose: () => void;
  children: ComponentChildren;
  pie: ComponentChildren;
}) {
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
          {children}
        </div>
        {pie}
      </article>
    </div>
  );
}

/** Invitar: con quién y a dónde. Lo que lleva cada uno se elige luego, entre todos. */
export function HojaInvita({
  game,
  amigo,
  onClose,
  onAbierta,
  onFallo,
}: {
  game: GameState;
  amigo?: string;
  onClose: () => void;
  onAbierta: (id: string) => void;
  onFallo: () => void;
}) {
  useCompartidas();
  const lista = [...amigos.lista].sort(
    (a, b) => Number(amigos.aqui.has(b.id)) - Number(amigos.aqui.has(a.id)),
  );
  const [a, setA] = useState<string[]>(() =>
    amigo ? [amigo] : lista.length === 1 ? [lista[0]!.id] : [],
  );
  const [rumbo, setRumbo] = useState<Heading>('bosque');
  const [id, setId] = useState<string | null>(null);
  const lista_ = id && !!compartidas.una(id);
  const mal = id && !!compartidas.por(id);
  useEffect(() => {
    if (!id) return;
    if (lista_) return onAbierta(id);
    if (mal) return onFallo();
    const no = setTimeout(onFallo, 10_000);
    return () => clearTimeout(no);
  }, [id, lista_, mal]);
  const con = t('general.lista', {
    xs: lista.filter((x) => a.includes(x.id)).map((x) => x.nombre),
  });
  const invitado = (x: string) => {
    const ya = a.includes(x);
    if (!ya && a.length >= MAX_INVITADOS) return;
    audio.play(ya ? 'deselect' : 'select');
    setA(ya ? a.filter((y) => y !== x) : [...a, x]);
  };
  return (
    <Hoja
      titulo={con ? t('compartida.hoja.titulo', { con }) : t('compartida.titulo')}
      onClose={onClose}
      pie={
        <button
          class="btn btn-gold qs-send"
          disabled={!a.length || !!id || !compartidas.prepara}
          onClick={() => {
            const x = compartidas.abre(game, a, rumbo);
            if (x) setId(x);
            else onFallo();
          }}
        >
          <Icon name="pasos" size={16} />
          {id ? t('compartida.hoja.mandando') : t('compartida.hoja.invita', { n: a.length, con })}
        </button>
      }
    >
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
              aria-label={esta ? x.nombre : t('compartida.hoja.sin_estar', { nombre: x.nombre })}
              disabled={!on && a.length >= MAX_INVITADOS}
              onClick={() => invitado(x.id)}
            >
              {x.nombre}
            </button>
          );
        })}
      </div>
      <h4 class="qs-sub">{t('compartida.hoja.rumbo')}</h4>
      <Rumbos game={game} rumbo={rumbo} onRumbo={setRumbo} />
      <p class="tiny">{t('compartida.hoja.luego')}</p>
      <ComoVa />
    </Hoja>
  );
}

function ComoVa() {
  return (
    <>
      <h4 class="qs-sub">{t('compartida.hoja.como')}</h4>
      <ul class="juntos-como">
        {(['como_1', 'como_2', 'como_3', 'como_4'] as const).map((k) => (
          <li key={k}>{t(`compartida.hoja.${k}`, { min: DIA_MIN })}</li>
        ))}
      </ul>
    </>
  );
}

/** Lo que ha puesto uno, a la vista de todos. */
function Puesto({
  nombre,
  estado,
  listo,
  esta,
  heroes,
  raciones,
  pociones,
}: {
  nombre: string;
  estado: string;
  listo: boolean;
  esta: boolean;
  heroes: readonly Hero[];
  raciones: number;
  pociones: number;
}) {
  return (
    <li class={`mesa-puesto ${listo ? 'is-listo' : ''}`}>
      <span class={`juntos-paso ${esta ? 'is-vivo' : ''}`}>
        <b>{nombre}</b>
      </span>
      <span class="mesa-estado">{estado}</span>
      {!!heroes.length && (
        <>
          <span class="mesa-caras">
            {heroes.map((h) => (
              <span
                key={h.id}
                class="mesa-cara"
                role="img"
                aria-label={t('compartida.mesa.heroe', { heroe: h.name, nivel: h.lvl })}
              >
                <Portrait
                  look={lookOf(h)}
                  marks={marksOf(h)}
                  frame={heroFrame(h)}
                  scale={1}
                  alive={false}
                />
                <small>{h.name.split(' ')[0]}</small>
                <small>{t('paneles.questsheet.nv', { nivel: h.lvl })}</small>
              </span>
            ))}
          </span>
          <span
            class="mesa-lleva"
            role="img"
            aria-label={t('compartida.mesa.lleva', { raciones, pociones })}
          >
            <span>
              <Icon name="pan" size={12} /> {raciones}
            </span>
            <span>
              <PotionIcon /> {pociones}
            </span>
          </span>
        </>
      )}
    </li>
  );
}

/** Cuánto pone de algo: con botones y, si hay mucho, deslizando. */
function Cuanto({
  que,
  icono,
  n,
  max,
  paso,
  onN,
}: {
  que: 'raciones' | 'pociones';
  icono: ComponentChildren;
  n: number;
  max: number;
  paso: number;
  onN: (n: number) => void;
}) {
  const pon = (x: number) => {
    const y = Math.max(0, Math.min(max, x));
    if (y === n) return;
    audio.play('select', 0.5);
    onN(y);
  };
  return (
    <>
      <h4 class="qs-sub">{t(`compartida.mesa.${que}`)}</h4>
      <div class="exp-rations">
        <button
          class="btn btn-wood"
          aria-label={t(`compartida.mesa.menos_${que}`)}
          onClick={() => pon(n - paso)}
        >
          −
        </button>
        <span class="exp-rations-n">
          {icono}
          <b>{n}</b>
          <span class="row-sub">{t('compartida.mesa.quedan', { n: max - n })}</span>
        </span>
        <button
          class="btn btn-wood"
          aria-label={t(`compartida.mesa.mas_${que}`)}
          onClick={() => pon(n + paso)}
        >
          +
        </button>
      </div>
      {max > 12 && (
        <input
          type="range"
          class="exp-rations-slider"
          min={0}
          max={max}
          step={1}
          value={n}
          aria-label={t(`compartida.mesa.${que}`)}
          onInput={(e) => onN(Number(e.currentTarget.value))}
        />
      )}
    </>
  );
}

/** Lo que se espera a contar un cambio a los demás (ms): que se pueda ir tocando. */
const POSA = 300;

/**
 * La mesa: arriba, lo que pone cada uno, al momento; abajo, lo suyo, hasta que dice que está listo. Con todos
 * listos, la pone en marcha cualquiera.
 */
export function HojaMesa({
  game,
  m,
  onSale,
  onClose,
}: {
  game: GameState;
  m: Mia;
  /** Los suyos se apartan. */
  onSale: (c: Compartida) => void;
  onClose: () => void;
}) {
  useCompartidas();
  const { gente } = m.vista;
  const rumbo = m.vista.rumbo as Heading;
  const yo = compartidas.yo(m);
  const mia = compartidas.mia(m);
  const puesto = m.mesa[gente.findIndex((x) => x.id === amigos.id)] ?? null;
  const [elige, setElige] = useState<string[]>(() => puesto?.heroes.map((h) => h.id) ?? []);
  // (Sin tocarlas, las que se proponen para los que van.)
  const [come, setCome] = useState<number | null>(puesto?.raciones ?? null);
  const [bebe_, setBebe] = useState(puesto?.pociones ?? 0);
  const listo = !!yo?.listo;
  const manda = !listo && compartidas.mandando(m);
  const fijo = listo || manda;
  const apartados = game.compartidas?.find((c) => c.id === m.id);
  // Lo que había puesto y ya no puede ir (ha salido a otra cosa), fuera.
  const van = elige.filter((id) => {
    const h = game.heroes.find((x) => x.id === id);
    return h && (h.status === 'ok' || apartados?.heroIds.includes(id));
  });
  const comida = Math.min(RACIONES.max, Math.floor(game.food) + (apartados?.raciones ?? 0));
  const botica = Math.min(99, potionsMax(game) + (apartados?.pociones ?? 0));
  const raciones = fijo
    ? (puesto?.raciones ?? apartados?.raciones ?? 0)
    : Math.min(comida, come ?? RACIONES.serie * van.length);
  const pociones = Math.min(botica, bebe_);
  const max = libres(gente, amigos.id ?? '');

  // Lo que va tocando, a los demás.
  const cuenta = useRef<(() => void) | null>(null);
  const toco = () => {
    cuenta.current = () => {
      cuenta.current = null;
      if (van_.current.van.length <= max) void compartidas.pone(game, m, ...van_.current.pone);
    };
  };
  const van_ = useRef({ van, pone: [van, { raciones, pociones }] as const });
  van_.current = { van, pone: [van, { raciones, pociones }] };
  const cambio = `${van.join()}|${raciones}|${pociones}`;
  useEffect(() => {
    if (!cuenta.current) return;
    const id = setTimeout(() => cuenta.current?.(), POSA);
    return () => clearTimeout(id);
  }, [cambio]);
  useEffect(() => () => cuenta.current?.(), []);

  const toca = (id: string) => {
    const ya = van.includes(id);
    if (!ya && van.length >= max) return;
    audio.play(ya ? 'deselect' : 'select');
    setElige(ya ? van.filter((x) => x !== id) : [...van, id]);
    toco();
  };
  const party = game.heroes.filter((h) => van.includes(h.id));
  const heroes = game.heroes
    .filter((h) => h.status !== 'muerto')
    .sort((x, y) => pickRank(x) - pickRank(y) || y.lvl - x.lvl);
  const nota = fijo ? null : (guardNote(game, party) ?? hurtNote(game, van));

  // Entre todos.
  const pone = gente.map((x, i) =>
    x.id === amigos.id ? { raciones, pociones } : { raciones: 0, pociones: 0, ...m.mesa[i] },
  );
  const total = gente.reduce((n, x) => n + (x.id === amigos.id ? van.length : x.n), 0);
  const pan = pone.reduce((n, x) => n + x.raciones, 0);
  const faltan = compartidas.faltan(m);
  const poco =
    pan < minRations(total) ? t('compartida.mesa.pocas', { n: minRations(total), hay: pan }) : '';
  const sobran = van.length > max;
  const sale = () => {
    audio.play('select');
    compartidas.ya(m);
  };
  const puedeYa = listo && (!faltan.length || (mia && gente.length - faltan.length > 1));
  return (
    <Hoja
      titulo={t('compartida.hoja.titulo', { con: compartidas.con(m) })}
      onClose={onClose}
      pie={
        <>
          {(nota || sobran) && (
            <p class="qs-warn" role="status">
              {sobran ? t('compartida.mesa.sobran', { max }) : nota}
            </p>
          )}
          {fijo ? (
            <>
              <p class="mesa-pie" role="status">
                {manda ? (
                  t('compartida.hoja.mandando')
                ) : faltan.length ? (
                  <>
                    <Faltan xs={faltan} /> {t('compartida.mesa.espera')}
                  </>
                ) : (
                  t('compartida.mesa.todos')
                )}
              </p>
              <div class="palomar-botones">
                <button
                  class="btn btn-wood"
                  disabled={manda}
                  onClick={() => {
                    audio.play('deselect');
                    compartidas.cambiaDeIdea(game, m);
                  }}
                >
                  {t('compartida.mesa.cambia')}
                </button>
                {puedeYa && (
                  <button
                    class={`btn ${faltan.length ? 'btn-wood' : 'btn-gold'}`}
                    {...apagado(poco)}
                    disabled={!!poco || !compartidas.conectadas}
                    onClick={sale}
                  >
                    <Icon name="pasos" size={16} />
                    {faltan.length
                      ? t('compartida.mesa.sin', {
                          con: t('general.lista', { xs: faltan.map(quienEs) }),
                        })
                      : t('compartida.mesa.salen')}
                  </button>
                )}
              </div>
              <Why why={puedeYa && poco} />
            </>
          ) : (
            <button
              class="btn btn-gold qs-send"
              disabled={!van.length || sobran || !compartidas.conectadas}
              onClick={() => {
                audio.play('select');
                cuenta.current = null;
                setElige(van);
                setCome(raciones);
                void compartidas.pone(game, m, van, { raciones, pociones }, onSale);
              }}
            >
              <Icon name="check" size={16} />
              {t('compartida.mesa.listo', { n: van.length })}
            </button>
          )}
        </>
      }
    >
      {mia && !fijo ? (
        <Rumbos game={game} rumbo={rumbo} onRumbo={(h) => compartidas.rumbo(m, h)} />
      ) : (
        <p class="tiny mesa-rumbo">
          <Icon name={ICONO[rumbo] ?? 'bosque'} size={16} />
          {t('compartida.mesa.rumbo', {
            rumbo,
            mia,
            con: mia ? '' : compartidas.con(m, gente.slice(0, 1)),
          })}
        </p>
      )}
      <h4 class="qs-sub">{t('compartida.mesa.van', { n: total, max: CABEN })}</h4>
      <ul class="mesa">
        {gente.map((x, i) => {
          const soy = x.id === amigos.id;
          const suyo = soy ? { heroes: listo && puesto ? puesto.heroes : party } : m.mesa[i];
          return (
            <Puesto
              key={x.id}
              nombre={soy ? t('compartida.mesa.tu') : quienEs(x)}
              estado={t('compartida.mesa.estado', {
                que: x.listo ? 'listo' : soy || x.aqui ? 'elige' : x.n ? 'medias' : 'nada',
              })}
              listo={!!x.listo}
              esta={soy || x.aqui}
              heroes={suyo?.heroes ?? []}
              {...pone[i]!}
            />
          );
        })}
      </ul>
      <p class="tiny" role="status">
        {total
          ? t('compartida.mesa.total', {
              raciones: pan,
              pociones: pone.reduce((n, x) => n + x.pociones, 0),
              dias: daysOut(total, pan),
            })
          : t('compartida.mesa.vacia')}
      </p>
      {!fijo && (
        <>
          <h3 class="mesa-tuyo">{t('compartida.mesa.tuyo')}</h3>
          <h4 class="qs-sub">{t('compartida.hoja.quien_va', { n: van.length, max })}</h4>
          <div class="picks">
            {heroes.map((h) => (
              <HeroPick
                key={h.id}
                game={game}
                hero={h}
                on={van.includes(h.id)}
                onToggle={() => toca(h.id)}
              />
            ))}
          </div>
          <Cuanto
            que="raciones"
            icono={<Icon name="pan" size={14} />}
            n={raciones}
            max={comida}
            paso={Math.max(1, van.length)}
            onN={(n) => {
              setCome(n);
              toco();
            }}
          />
          {botica > 0 && (
            <Cuanto
              que="pociones"
              icono={<PotionIcon />}
              n={pociones}
              max={botica}
              paso={1}
              onN={(n) => {
                setBebe(n);
                toco();
              }}
            />
          )}
        </>
      )}
      <ComoVa />
      <button
        class="btn btn-wood mesa-fuera"
        onClick={() => {
          audio.play('close');
          compartidas.fuera(m);
          onClose();
        }}
      >
        {t(mia ? 'compartida.mesa.cancela' : 'compartida.mesa.no_voy')}
      </button>
    </Hoja>
  );
}

/** Las invitaciones que ya ha visto, o para las que ha dicho «ahora no» (hasta volver a abrir el juego). */
const vistas = new Set<string>();

/** Encima de la taberna: le invitan a una expedición. Se queda hasta que diga algo; null si no hay ninguna. */
export function useAvisoJuntos(game: GameState | null, onAbre: (a: Abre) => void) {
  const [, pinta] = useReducer((n: number) => n + 1, 0);
  useCompartidas();
  const m =
    game &&
    compartidas
      .de(game)
      .find(
        (x) => !x.vista.va && !compartidas.mia(x) && !compartidas.yo(x)?.listo && !vistas.has(x.id),
      );
  if (!m) return null;
  const deja = () => {
    vistas.add(m.id);
    pinta(0);
  };
  const con = compartidas.con(m, m.vista.gente.slice(0, 1));
  return (
    <div class="duelo-reto is-flota" role="alert">
      <b>{t('compartida.fila.te_invita', { con })}</b>
      <span>{t('compartida.aviso.invita_que', { rumbo: m.vista.rumbo })}</span>
      <button class="btn btn-wood" onClick={deja}>
        {t('duelo.amigos.rechaza')}
      </button>
      <button
        class="btn btn-gold"
        onClick={() => {
          deja();
          onAbre({ que: 'une', id: m.id });
        }}
      >
        {t('compartida.fila.abre')}
      </button>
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
          const prepara = !c.va && !!m;
          const espera = (!!e || prepara) && esperaTuya(m!);
          return (
            <li key={c.id} class="map-trip">
              <button class="map-trip-main" disabled={!e && !prepara} onClick={() => onVe(c.id)}>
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
                    {t(c.va ? 'compartida.fila.va' : 'compartida.fila.prepara', {
                      rumbo: c.heading,
                      con: m ? compartidas.con(m) : c.con,
                    })}
                  </b>
                  {prepara && (
                    <span class="row-sub">
                      <Faltan xs={compartidas.faltan(m)} />
                    </span>
                  )}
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
                {espera && !prepara && (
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
  /** De las que se preparan, lo último que se ha avisado. */
  const dicho = useRef(new Map<string, string>());
  const cuadra = () => {
    for (let x = compartidas.toca(gameRef.current); x; x = compartidas.toca(gameRef.current)) {
      const id = x.id;
      const con = gameRef.current.compartidas?.find((c) => c.id === id)?.con ?? '';
      if (x.que === 'va') {
        dispatch({ type: 'compartidaVa', id, con: x.con });
        if (ultima.current !== id)
          toast(t('compartida.aviso.salen', { con: x.con }), { juntos: { que: 've', id } });
      } else if (x.que === 'suelta') {
        dispatch({ type: 'compartidaSuelta', id });
        // (Si la ha cancelado él, ya lo sabe.)
        if (x.va) toast(t('compartida.aviso.perdida', { con }));
        else if (x.por)
          toast(t('compartida.aviso.suelta', { con, por: x.por }), { juntos: { que: 'une', id } });
      } else {
        const { viaje, puesto, de } = x;
        dispatch({ type: 'compartidaRecoge', id, viaje, puesto, de });
        toast(t('compartida.aviso.vuelven', { con }));
      }
    }
    for (const m of compartidas.de(gameRef.current)) {
      if (m.vista.va) continue;
      // Están todos listos, o solo falta él.
      const faltan = compartidas.faltan(m);
      const que = !faltan.length
        ? 'listos'
        : faltan.length === 1 && faltan[0]!.id === amigos.id
          ? 'solo_tu'
          : '';
      // (Si aún tiene la invitación a la vista, ya se lo dice ella.)
      if (que === 'solo_tu' && !vistas.has(m.id)) continue;
      if (dicho.current.get(m.id) === que) continue;
      dicho.current.set(m.id, que);
      if (que && ultima.current !== m.id)
        toast(t(`compartida.aviso.${que}`, { con: compartidas.con(m) }), {
          juntos: { que: 'une', id: m.id },
        });
    }
  };
  const ultima = useRef(mira);
  ultima.current = mira;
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
