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
  ACTITUDES,
  DIA_MIN,
  RACIONES,
  bebe,
  comoPartida,
  diaDe,
  pide,
  pregunta,
  type Viaje,
} from '../core/compartida';
import {
  HEADINGS,
  actitudDe,
  headingOpen,
  minRations,
  potionsMax,
  unidos,
} from '../core/expedition';
import type { Actitud, BossFight, Compartida, GameState, Heading } from '../core/model';
import { Marca, type Jugador } from './UnidoCamino';
import { roster, type Action } from '../core/game';
import { customOf } from '../core/custom';
import { beds } from '../core/rooms';
import { palomarDe } from '../core/palomar';
import { amigos, type Amigo } from '../platform/amigos';
import { compartidas, type Mia } from '../platform/compartidas';
import { tardes } from '../platform/tardes';
import { msg, t } from '../textos';
import { nidoDe } from '../world/rooms/palomar/nidos';
import type { Go } from './alerts';
import { Bloque } from './Bloque';
import { BufferImage } from './BufferImage';
import { EscenaGrupos, paisaje } from './EscenaGrupos';
import { ExpeditionView } from './ExpeditionView';
import { daysOut } from './expedition';
import { HeroPick, guardNote, pickRank } from './HeroPick';
import { hurtNote } from './hurtNote';
import { Icon, type IconName } from './icons';
import { Portrait } from './Portrait';
import { PotionIcon } from './PotionIcon';
import { SheetBar } from './SheetBar';
import { SheetGrip } from './SheetGrip';
import { heroFrame, lookOf, marksOf } from './view';
import { Why, apagado } from './Why';

/** El nivel de la torre desde el que se invita. (Para unirse, basta con tenerla en pie.) */
export const JUNTOS_DESDE = 3;

/** Lo que se abre: invitar a una (a ese amigo), prepararla entre todos, verla, o saber por qué ya no está. */
export type Abre = { que: 'prepara'; amigo?: string } | { que: 'une' | 've' | 'tarde'; id: string };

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
  suelto,
  onAbre,
}: {
  game: GameState;
  amigo?: string;
  /** Fuera del bloque de la expedición: con el suyo. */
  suelto?: boolean;
  onAbre: (a: Abre) => void;
}) {
  useCompartidas(30_000);
  const xs = compartidas
    .de(game)
    .filter((m) => !amigo || m.vista.gente.some((x) => x.id === amigo))
    .sort((a, b) => Number(esperaTuya(b)) - Number(esperaTuya(a)));
  if (!xs.length) return null;
  const filas = xs.map((m) => <Fila key={m.id} game={game} m={m} onAbre={onAbre} />);
  return suelto ? (
    <Bloque icono="mapa" titulo={t('compartida.titulo')}>
      {filas}
    </Bloque>
  ) : (
    <>{filas}</>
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
    <Bloque icono="mapa" titulo={t('compartida.titulo')}>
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
    </Bloque>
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
    <div
      class="exp-headings juntos-rumbos"
      role="radiogroup"
      aria-label={t('compartida.hoja.rumbo')}
    >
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
            <span class="rumbo-vista" aria-hidden="true">
              <BufferImage buf={paisaje(h)} scale={2} />
              {!abierto && <Icon name="candado" size={18} />}
            </span>
            <b>{t(`expediciones.rumbos.${h}.titulo`)}</b>
          </button>
        );
      })}
    </div>
  );
}

function Hoja({
  titulo,
  escena,
  onClose,
  children,
  pie,
}: {
  titulo: string;
  escena: ComponentChildren;
  onClose: () => void;
  children?: ComponentChildren;
  pie: ComponentChildren;
}) {
  return (
    <div class="card-backdrop as-sheet" onClick={onClose}>
      <article
        class="herocard questsheet expsheet juntos-hoja"
        onClick={(e) => e.stopPropagation()}
        aria-label={titulo}
      >
        <SheetGrip onDown={onClose} />
        <SheetBar title={titulo} onClose={onClose} closeLabel={t('compartida.hoja.cerrar')} />
        {escena}
        {children && <div class="qs-scroll">{children}</div>}
        <div class="juntos-pie">{pie}</div>
      </article>
    </div>
  );
}

/** Encima del paisaje: a dónde van. */
const Destino = ({ rumbo }: { rumbo: Heading }) => (
  <span class="fact">
    <Icon name={ICONO[rumbo] ?? 'bosque'} size={14} />
    {t(`expediciones.rumbos.${rumbo}.titulo`)}
  </span>
);

/** El nombre de uno bajo su grupo, con su punto (si está) y cómo va. */
function Cabeza({ nombre, esta, estado }: { nombre: string; esta: boolean; estado: string }) {
  return (
    <>
      <b class={`juntos-paso ${esta ? 'is-vivo' : ''}`}>
        <span>{nombre}</span>
      </b>
      <small class="grupos-estado">{estado}</small>
    </>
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
  const van = lista.filter((x) => a.includes(x.id));
  return (
    <Hoja
      titulo={t('compartida.titulo')}
      escena={
        <EscenaGrupos
          heading={rumbo}
          label={t('compartida.hoja.escena', { rumbo, n: van.length, con })}
          grupos={[
            {
              id: 'yo',
              gente: [],
              sombras: 1,
              escudo: miEscudo(game),
              pie: <Cabeza nombre={t('compartida.mesa.tu')} esta estado="" />,
            },
            ...van.map((x) => ({
              id: x.id,
              gente: [],
              sombras: 1,
              escudo: x.escudo ?? CUALQUIERA,
              pie: (
                <Cabeza
                  nombre={x.nombre}
                  esta={amigos.aqui.has(x.id)}
                  estado={t('compartida.hoja.esta', { esta: amigos.aqui.has(x.id) })}
                />
              ),
            })),
          ]}
        >
          <Destino rumbo={rumbo} />
        </EscenaGrupos>
      }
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
      <div
        class="palomar-nidos juntos-amigos"
        role="group"
        aria-label={t('compartida.hoja.con_quien')}
      >
        {lista.map((x) => {
          const on = a.includes(x.id);
          const esta = amigos.aqui.has(x.id);
          return (
            <button
              key={x.id}
              class={`${esta ? 'is-aqui' : ''} ${on ? 'is-on' : ''}`}
              aria-pressed={on}
              aria-label={esta ? x.nombre : t('compartida.hoja.sin_estar', { nombre: x.nombre })}
              disabled={!on && a.length >= MAX_INVITADOS}
              onClick={() => invitado(x.id)}
            >
              <BufferImage buf={nidoDe(x, esta, false)} scale={2} />
              <span>{x.nombre}</span>
              {on && (
                <span class="check" aria-hidden="true">
                  <Icon name="check" size={12} />
                </span>
              )}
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
    <details class="juntos-como">
      <summary>{t('compartida.hoja.como')}</summary>
      <ul>
        {(['como_1', 'como_2', 'como_3', 'como_4', 'como_5', 'como_6'] as const).map((k) => (
          <li key={k}>{t(`compartida.hoja.${k}`, { min: DIA_MIN })}</li>
        ))}
      </ul>
    </details>
  );
}

/** El escudo de su taberna; y el de quien aún no se sabe. */
const miEscudo = (game: GameState): [string, string] => {
  const { color, symbol } = customOf(game);
  return [color, symbol];
};
const CUALQUIERA: [string, string] = ['noche', 'jarra'];

/** Cuántas raciones y pociones. */
const Lleva = ({ raciones, pociones }: { raciones: number; pociones: number }) => (
  <span
    class="grupos-lleva"
    role="img"
    aria-label={t('compartida.mesa.lleva', { raciones, pociones })}
  >
    <Icon name="pan" size={12} /> {raciones}
    <PotionIcon /> {pociones}
  </span>
);

/** Lo que tarda en repetirse con el botón apretado, y cada cuánto (ms). */
const REPITE = [400, 90] as const;

/** Cuánto pone de algo: menos y más (apretado, sigue). */
function Cuanto({
  que,
  icono,
  n,
  max,
  onN,
}: {
  que: 'raciones' | 'pociones';
  icono: ComponentChildren;
  n: number;
  max: number;
  onN: (n: number) => void;
}) {
  const va = useRef(n);
  va.current = n;
  const id = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const suelta = () => clearTimeout(id.current);
  useEffect(() => suelta, []);
  const pon = (d: number) => {
    const y = Math.max(0, Math.min(max, va.current + d));
    if (y === va.current) return suelta();
    audio.play('select', 0.5);
    onN(y);
  };
  const boton = (d: 1 | -1) => (
    <button
      class="btn btn-wood"
      aria-label={t(`compartida.mesa.${d > 0 ? 'mas' : 'menos'}_${que}`)}
      disabled={d > 0 ? n >= max : n <= 0}
      onPointerDown={() => {
        const sigue = () => {
          pon(d);
          id.current = setTimeout(sigue, REPITE[1]);
        };
        suelta();
        id.current = setTimeout(sigue, REPITE[0]);
      }}
      onPointerUp={suelta}
      onPointerLeave={suelta}
      onPointerCancel={suelta}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => pon(d)}
    >
      {d > 0 ? '+' : '−'}
    </button>
  );
  return (
    <div class="mesa-cuanto" role="group" aria-label={t(`compartida.mesa.${que}`)}>
      {boton(-1)}
      <span>
        <b>
          {icono} {n}
        </b>
        <small>{t('compartida.mesa.quedan', { n: max - n })}</small>
      </span>
      {boton(1)}
    </div>
  );
}

/** Su marca: el color de su escudo y su inicial (dos letras, si coincide con la de otro). */
function jugadorDe(game: GameState, gente: readonly Va[], x: Va): Jugador {
  const letras = (y: Va, n: number) =>
    [...compartidas.nombre(y).trim()].slice(0, n).join('').toLocaleUpperCase();
  const igual = gente.some((y) => y !== x && letras(y, 1) === letras(x, 1));
  const suyo = x.cara?.escudo ?? amigos.lista.find((a) => a.id === x.id)?.escudo;
  return {
    id: x.id,
    nombre: compartidas.nombre(x),
    letras: letras(x, igual ? 2 : 1),
    color: (x.id === amigos.id ? miEscudo(game) : (suyo ?? CUALQUIERA))[0],
  };
}

/**
 * Cómo eligen si no hay nadie para votar: cada uno marca la que prefiere y manda la más marcada (en dorado). Lo
 * que ha marcado cada uno, con su inicial.
 */
function Actitudes({
  game,
  gente,
  marcan,
  fijo,
  onMarca,
}: {
  game: GameState;
  gente: readonly Va[];
  /** Por puesto. */
  marcan: readonly (Actitud | undefined)[];
  fijo: boolean;
  onMarca: (a: Actitud) => void;
}) {
  const sale = actitudDe(marcan.filter((a) => !!a));
  const mia = marcan[gente.findIndex((x) => x.id === amigos.id)];
  return (
    <section class="actitudes">
      <h4 class="qs-sub">{t('compartida.actitud.titulo')}</h4>
      <div role="radiogroup" aria-label={t('compartida.actitud.titulo')}>
        {ACTITUDES.map((a) => {
          const xs = gente.filter((_, i) => marcan[i] === a);
          return (
            <button
              key={a}
              role="radio"
              aria-checked={mia === a}
              class={`btn btn-wood ${sale === a ? 'is-sale' : ''}`}
              disabled={fijo}
              onClick={() => {
                audio.play('select');
                if (a !== mia) onMarca(a);
              }}
            >
              {t(`compartida.actitud.${a}`)}
              {xs.length > 0 && (
                <span class="marcas">
                  {xs.map((x) => (
                    <Marca key={x.id} {...jugadorDe(game, gente, x)} />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <small role="status">{t(`compartida.actitud.${sale}_que`)}</small>
    </section>
  );
}

/** Lo que se espera a contar un cambio a los demás (ms): que se pueda ir tocando. */
const POSA = 300;

/**
 * La mesa: arriba, en el paisaje, los héroes de cada uno, según los pone, con lo que llevan; abajo, los suyos, y
 * al pie lo que saca de la despensa, hasta que dice que está listo. Con todos listos, la pone en marcha cualquiera.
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
  const [actitud, setActitud] = useState(puesto?.actitud);
  /** Cambiando el destino. */
  const [rumbos, setRumbos] = useState(false);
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
  const lleva = { raciones, pociones, ...(actitud ? { actitud } : {}) };
  const van_ = useRef({ van, pone: [van, lleva] as const });
  van_.current = { van, pone: [van, lleva] };
  const cambio = `${van.join()}|${raciones}|${pociones}|${actitud}`;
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
      escena={
        <EscenaGrupos
          heading={rumbo}
          label={t('compartida.mesa.van', { n: total, max: CABEN })}
          grupos={gente.map((x, i) => {
            const soy = x.id === amigos.id;
            const heroes = (soy ? (listo && puesto?.heroes) || party : m.mesa[i]?.heroes) ?? [];
            const amigo = amigos.lista.find((y) => y.id === x.id);
            return {
              id: x.id,
              gente: heroes.map((h) => ({ id: h.id, look: lookOf(h), marks: marksOf(h) })),
              sombras: 1,
              escudo: soy ? miEscudo(game) : (x.cara?.escudo ?? amigo?.escudo ?? CUALQUIERA),
              listo: !!x.listo,
              festeja: !faltan.length,
              pie: (
                <>
                  <Cabeza
                    nombre={soy ? t('compartida.mesa.tu') : quienEs(x)}
                    esta={soy || x.aqui}
                    estado={t('compartida.mesa.estado', {
                      que: x.listo ? 'listo' : soy || x.aqui ? 'elige' : x.n ? 'medias' : 'nada',
                    })}
                  />
                  {!!heroes.length && (
                    <>
                      <Lleva {...pone[i]!} />
                      <small>
                        {heroes.map((h) => (
                          <span
                            key={h.id}
                            aria-label={t('compartida.mesa.heroe', { heroe: h.name, nivel: h.lvl })}
                          >
                            {h.name.split(' ')[0]} {h.lvl}
                          </span>
                        ))}
                      </small>
                    </>
                  )}
                </>
              ),
            };
          })}
        >
          {mia && !fijo ? (
            <button
              class="fact juntos-destino"
              aria-expanded={rumbos}
              onClick={() => {
                audio.play('click', 0.5);
                setRumbos(!rumbos);
              }}
            >
              <Icon name={ICONO[rumbo] ?? 'bosque'} size={14} />
              {t(`expediciones.rumbos.${rumbo}.titulo`)}
              <span class="juntos-cambia">{t('compartida.mesa.cambia_rumbo')}</span>
            </button>
          ) : (
            <Destino rumbo={rumbo} />
          )}
          {total > 0 && (
            <span class="fact" title={t('compartida.mesa.dias_que')}>
              <Icon name="pasos" size={14} />
              {t('compartida.mesa.dias', { dias: daysOut(total, pan) })}
            </span>
          )}
        </EscenaGrupos>
      }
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
            <>
              <div class="mesa-cuantos">
                <Cuanto
                  que="raciones"
                  icono={<Icon name="pan" size={14} />}
                  n={raciones}
                  max={comida}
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
                    onN={(n) => {
                      setBebe(n);
                      toco();
                    }}
                  />
                )}
              </div>
              <button
                class="btn btn-gold qs-send"
                disabled={!van.length || sobran || !compartidas.conectadas}
                onClick={() => {
                  audio.play('select');
                  cuenta.current = null;
                  setElige(van);
                  setCome(raciones);
                  void compartidas.pone(game, m, van, lleva, onSale);
                }}
              >
                <Icon name="check" size={16} />
                {t('compartida.mesa.listo', { n: van.length })}
              </button>
            </>
          )}
        </>
      }
    >
      {mia && !fijo && rumbos && (
        <Rumbos
          game={game}
          rumbo={rumbo}
          onRumbo={(h) => {
            compartidas.rumbo(m, h);
            setRumbos(false);
          }}
        />
      )}
      {!fijo && (
        <>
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
        </>
      )}
      <Actitudes
        game={game}
        gente={gente}
        marcan={gente.map((x, i) => (x.id === amigos.id ? actitud : m.mesa[i]?.actitud))}
        fijo={fijo}
        onMarca={(a) => {
          setActitud(a);
          toco();
        }}
      />
      <ComoVa />
      <button
        class="linklike mesa-fuera"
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

/** Una a la que le invitaban y ya no está: qué ha sido de ella. Al cerrarla, se olvida. */
export function HojaTarde({
  game,
  id,
  onOtra,
  onClose,
}: {
  game: GameState;
  id: string;
  /** Preparar otra con ese amigo. */
  onOtra: (amigo: string) => void;
  onClose: () => void;
}) {
  useCompartidas();
  const [x] = useState(() => tardes.una('juntos', id));
  useEffect(() => tardes.quita('juntos', id), [id]);
  const amigo = x?.k === 'juntos' ? amigos.lista.find((a) => a.id === x.de) : undefined;
  if (x?.k !== 'juntos' || !amigo) return null;
  const rumbo = x.rumbo as Heading;
  const con = amigo.nombre;
  const puede = palomarDe(game).nivel >= JUNTOS_DESDE && compartidas.prepara && compartidas.caben;
  return (
    <Hoja
      titulo={t('compartida.tarde.titulo')}
      escena={
        <EscenaGrupos
          heading={rumbo}
          hour={19}
          label={t('compartida.tarde.que', { por: x.por, con, rumbo })}
          grupos={[
            {
              id: x.de,
              gente: [],
              sombras: x.por === 'salieron' ? 3 : 0,
              escudo: amigo.escudo ?? CUALQUIERA,
              listo: x.por === 'salieron',
              pie: (
                <Cabeza
                  nombre={con}
                  esta={amigos.aqui.has(x.de)}
                  estado={t('compartida.hoja.esta', { esta: amigos.aqui.has(x.de) })}
                />
              ),
            },
          ]}
        >
          <Destino rumbo={rumbo} />
        </EscenaGrupos>
      }
      onClose={onClose}
      pie={
        <div class="palomar-botones">
          <button class="btn btn-wood" onClick={onClose}>
            {t('compartida.hoja.cerrar')}
          </button>
          {puede && (
            <button class="btn btn-gold" onClick={() => onOtra(x.de)}>
              {t('compartida.tarde.otra')}
            </button>
          )}
        </div>
      }
    >
      <p class="juntos-tarde">{t('compartida.tarde.que', { por: x.por, con, rumbo })}</p>
      <p class="tiny">{t('compartida.tarde.casa')}</p>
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
  game,
  onHero,
  onWatch,
  onClose,
}: {
  m: Mia;
  /** Su partida. */
  game: GameState;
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
  const jugador = (x: Va) => jugadorDe(game, vista.gente, x);
  const marcan = vista.gente.map((x, i) =>
    x.id === amigos.id ? compartidas.actitud(m) : v.e.actitudes?.[i],
  );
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
          if (!x) return null;
          const texto =
            x.id === amigos.id
              ? t('compartida.visor.tuyo')
              : t('compartida.visor.de', { con: compartidas.nombre(x) });
          return { texto, jugador: jugador(x) };
        },
        quiere: (id) => {
          const dicen = vista.quieren?.[id] ?? {};
          const xs = vista.gente.filter((x) => dicen[x.id]);
          const mio = amigos.id ? dicen[amigos.id] : undefined;
          return {
            ...(mio === undefined ? {} : { mio }),
            quienes: xs.map(jugador),
            otros: nombres(xs.filter((x) => x.id !== amigos.id)),
            lleno: roster(game).length >= beds(game.building),
            onQuiere: (si) => compartidas.quiere(m, id, si),
          };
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
        actitud: !v.e.llego && (
          <Actitudes
            game={game}
            gente={vista.gente}
            marcan={marcan}
            fijo={!compartidas.conectadas}
            onMarca={(a) => compartidas.marcaActitud(m, a)}
          />
        ),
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
  const preguntado = useRef(new Set<string>());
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
        const { viaje, puesto, de, van } = x;
        dispatch({ type: 'compartidaRecoge', id, viaje, puesto, de, van });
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
    // Uno que se ha unido, si aún no ha dicho si lo quiere (una vez).
    const nuevo = unidos(e).find(
      (h) =>
        m.vista.quieren?.[h.id]?.[amigos.id ?? ''] === undefined &&
        !preguntado.current.has(`${m.id} ${h.id}`),
    );
    if (e.pending && lineas.some((l) => l.k === 'suceso'))
      toast(
        t('compartida.aviso.decide', {
          con,
          que: msg(`expediciones.sucesos.${e.pending.kind}.titulo`),
        }),
        go,
      );
    else if (e.llego) return;
    else if (nuevo) {
      preguntado.current.add(`${m.id} ${nuevo.id}`);
      toast(t('compartida.aviso.se_une', { con, heroe: nuevo.name.split(' ')[0]! }), go);
    } else if (luego) toast(t('compartida.aviso.luego', { con, n: peleas.length }), go);
    else if (peleas.some((l) => l.fight))
      toast(t('compartida.aviso.pelea', { con }), { ...go, pelea: true });
  };
}
