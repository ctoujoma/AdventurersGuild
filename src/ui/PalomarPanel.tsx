/**
 * El panel de El Palomar (con Beta; `docs/palomar.md`), al lado de la torre. En ruinas: qué es, qué trae,
 * lo que falta y, antes de pagar, lo que se acepta al conectarse. Reparado, una pestaña por planta (los
 * amigos, las noticias y los retos), y abajo, la torre: levantar otra, moverla y echar los postigos.
 * Los duelos se juegan a pantalla completa (`DueloApp`, con `onDuelo`).
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { DURA_PETICION } from '../../puente/buzon';
import { LEVEL_MAX, PALOMAR_HEROES } from '../core/balance';
import type { Action } from '../core/game';
import type { GameState } from '../core/model';
import {
  PALOMAR_MAX,
  costePalomar,
  heroesPalomar,
  palomarAbierto,
  palomarDe,
  palomarVeto,
  puedeMoverPalomar,
} from '../core/palomar';
import { customOf } from '../core/custom';
import { shafts } from '../core/rooms';
import { carasACara } from '../duelo/caraACara';
import type { Pide } from '../duelo/DueloApp';
import { EligeEquipo } from '../duelo/EligeEquipo';
import { fichados, guardaGrupo, leeGrupo } from '../duelo/grupo';
import { useAmigos } from '../duelo/Amigos';
import { Tablon } from '../duelo/Tablon';
import '../duelo/duelo.css';
import { amigos, type Amigo } from '../platform/amigos';
import { t } from '../textos';
import type { Estancia } from '../world/rooms/palomar/estancias';
import { nidoDe, nidoVacio } from '../world/rooms/palomar/nidos';
import { CampoApodo, Peticiones, PideAmistad, PonApodo, TuCodigo } from './AmistadPalomar';
import { BufferImage } from './BufferImage';
import { Icon, type IconName } from './icons';
import { guardados } from './nidos';
import { Tabs } from './Tabs';
import { apagado, Why } from './Why';

/** Las plantas, en el orden en que llegan (una por nivel). */
const PLANTAS: readonly Estancia[] = ['nidos', 'posta', 'mesa'];
const ICONO: Record<Estancia, IconName> = { nidos: 'pata', posta: 'pergamino', mesa: 'espadas' };

interface Props {
  game: GameState;
  planta: Estancia;
  /** El amigo cuyo nido se ha tocado en la escena: se abre ya elegido. */
  amigo?: string;
  onPlanta: (p: Estancia) => void;
  onAct: (a: Action) => void;
  /** A «Obras», a elegir detrás de qué escalera. */
  onMover: () => void;
  onDuelo: (p: Pide) => void;
}

export function PalomarPanel(props: Props) {
  const { nivel, cerrado } = palomarDe(props.game);
  return (
    <div class="palomar">
      {!nivel ? <Ruina {...props} /> : cerrado ? <Cerrado {...props} /> : <Abierto {...props} />}
    </div>
  );
}

// ---------- En ruinas ----------

function Ruina({ game, onAct }: Props) {
  const [pregunta, setPregunta] = useState(false);
  const [apodo, setApodo] = useState('');
  const llevas = Math.min(PALOMAR_HEROES, heroesPalomar(game));
  const abierto = palomarAbierto(game);
  const esperan = useMemo(() => guardados().length, []);
  if (pregunta)
    return (
      <section class="palomar-pregunta">
        <h3>{t('palomar.privacidad.titulo')}</h3>
        <ul>
          {(['conecta', 'ven', 'guarda', 'codigo', 'mundo', 'cierra'] as const).map((k) => (
            <li key={k}>{t(`palomar.privacidad.${k}`, { dias: DURA_PETICION / 86_400_000 })}</li>
          ))}
        </ul>
        <CampoApodo valor={apodo} onCambia={setApodo} />
        <small>{t('palomar.amistad.apodo_luego')}</small>
        <div class="palomar-botones">
          <button class="btn btn-wood" onClick={() => setPregunta(false)}>
            {t('palomar.privacidad.no')}
          </button>
          <button
            class="btn btn-gold"
            onClick={() => {
              amigos.ponApodo(apodo);
              onAct({ type: 'palomarMejora' });
            }}
          >
            {t('palomar.privacidad.acepta')} <Coste game={game} />
          </button>
        </div>
      </section>
    );
  const why = palomarVeto(game);
  return (
    <>
      <p>{t('palomar.ruina.que')}</p>
      {esperan > 0 && <p class="palomar-aviso">{t('palomar.ruina.esperan', { n: esperan })}</p>}
      <section>
        <h3>{t('palomar.ruina.trae')}</h3>
        <p>{t('palomar.trae.n1')}</p>
      </section>
      <div class="palomar-heroes">
        <span aria-hidden="true">
          {Array.from({ length: PALOMAR_HEROES }, (_, i) => (
            <i key={i} class={abierto || i < llevas ? 'is-si' : ''}>
              <Icon name="heroes" size={16} />
            </i>
          ))}
        </span>
        <b>
          {abierto
            ? t('palomar.ruina.lista')
            : t('palomar.ruina.heroes', { nivel: LEVEL_MAX, llevas, n: PALOMAR_HEROES })}
        </b>
      </div>
      <button class="btn btn-gold" {...apagado(why)} onClick={() => setPregunta(true)}>
        {t('palomar.ruina.repara')} <Coste game={game} />
      </button>
      {/* (Los héroes que faltan ya se cuentan arriba.) */}
      {abierto && <Why why={why} />}
    </>
  );
}

function Coste({ game }: { game: GameState }) {
  return (
    <span class="palomar-coste">
      <Icon name="coin" size={12} /> {costePalomar(game)}
    </span>
  );
}

// ---------- Con los postigos echados ----------

function Cerrado(props: Props) {
  return (
    <>
      <p>{t('palomar.estado.cerrado')}</p>
      <button
        class="btn btn-gold"
        onClick={() => props.onAct({ type: 'palomarPostigos', cerrados: false })}
      >
        {t('palomar.torre.abre')}
      </button>
      <Torre {...props} />
    </>
  );
}

// ---------- Reparado ----------

function Abierto(props: Props) {
  const { game, planta, onPlanta, onDuelo } = props;
  const { nivel } = palomarDe(game);
  useAmigos();
  const plantas = PLANTAS.slice(0, nivel);
  const vista = plantas.includes(planta) ? planta : 'nidos';
  const cerca = amigos.lista.filter((a) => amigos.aqui.has(a.id)).length;
  return (
    <>
      <p class="palomar-estado" role="status">
        {!amigos.lista.length
          ? t('palomar.estado.sin_amigos')
          : amigos.dentro
            ? t('palomar.estado.cerca', { n: cerca })
            : t('palomar.estado.buscando')}
      </p>
      {plantas.length > 1 && (
        <Tabs
          tabs={plantas.map((p) => ({
            id: p,
            label: t(`palomar.pestana.${p}`),
            icon: ICONO[p],
          }))}
          value={vista}
          onChange={onPlanta}
          label={t('palomar.nombre')}
        />
      )}
      {vista === 'nidos' && (
        <Nidos
          amigo={props.amigo ?? ''}
          conRapido={nivel < 3}
          casa={customOf(game).name}
          onDuelo={onDuelo}
        />
      )}
      {vista === 'posta' && <Tablon juego={game} nombre={customOf(game).name} />}
      {vista === 'mesa' && <Mesa game={game} onDuelo={onDuelo} />}
      <Torre {...props} />
    </>
  );
}

function Rapido({ onDuelo }: Pick<Props, 'onDuelo'>) {
  return (
    <div class="palomar-rapido">
      <button class="btn btn-gold" onClick={() => onDuelo({ que: 'rapido' })}>
        <Icon name="espadas" size={14} /> {t('palomar.menu.rapido')}
      </button>
      <small>{t('palomar.mesa.rapido_que')}</small>
    </div>
  );
}

/** Un nido por amigo, encendido si está jugando; al tocarlo, lo que se puede hacer con él. */
function Nidos({
  amigo,
  conRapido,
  casa,
  onDuelo,
}: { amigo: string; conRapido: boolean; casa: string } & Pick<Props, 'onDuelo'>) {
  const [mira, setMira] = useState(amigo);
  const [quita, setQuita] = useState(false);
  const esta = (a: Amigo) => amigos.aqui.has(a.id);
  const lista = [...amigos.lista].sort(
    (a, b) => Number(esta(b)) - Number(esta(a)) || a.nombre.localeCompare(b.nombre),
  );
  const sel = lista.find((a) => a.id === mira);
  const huecos = Math.max(0, 8 - lista.length);
  return (
    <>
      {!amigos.apodo && <PonApodo />}
      <Peticiones />
      <ul class="palomar-nidos">
        {lista.map((a) => (
          <li key={a.id}>
            <button
              class={esta(a) ? 'is-aqui' : ''}
              aria-pressed={a === sel}
              aria-label={t('palomar.nidos.mira', { nombre: a.nombre })}
              onClick={() => {
                setMira(a === sel ? '' : a.id);
                setQuita(false);
              }}
            >
              <BufferImage buf={nidoDe(a.id, esta(a))} scale={3} />
              <span>{a.nombre}</span>
            </button>
          </li>
        ))}
        {Array.from({ length: huecos }, (_, i) => (
          <li key={`vacio${i}`} class="is-vacio" aria-hidden="true">
            <BufferImage buf={nidoVacio(!lista.length && !i)} scale={3} />
          </li>
        ))}
      </ul>
      {sel && (
        <section class="palomar-amigo">
          <div>
            <b>{sel.nombre}</b>
            {sel.casa && <small>{sel.casa}</small>}
            <small class={esta(sel) ? 'is-aqui' : ''}>
              {!amigos.dentro
                ? t('duelo.amigos.mirando')
                : t(esta(sel) ? 'duelo.amigos.esta' : 'duelo.amigos.no_esta')}
            </small>
          </div>
          <button
            class="btn btn-wood"
            aria-label={t('duelo.amigos.quita_de', { nombre: sel.nombre })}
            onBlur={() => setQuita(false)}
            onClick={() => (quita ? amigos.quita(sel.id) : setQuita(true))}
          >
            {t(quita ? 'duelo.amigos.quita_seguro' : 'duelo.amigos.quita')}
          </button>
          <button
            class="btn btn-gold"
            aria-label={t('duelo.amigos.reta_a', { nombre: sel.nombre })}
            disabled={!esta(sel)}
            onClick={() => onDuelo({ que: 'reta', amigo: sel })}
          >
            {t('duelo.amigos.reta')}
          </button>
        </section>
      )}
      {!lista.length && <p>{t('palomar.nidos.vacio')}</p>}
      <PideAmistad />
      <TuCodigo casa={casa} />
      {conRapido && lista.length > 0 && <Rapido onDuelo={onDuelo} />}
      <section>
        <h3>{t('palomar.nidos.sueltos')}</h3>
        <p>{t('palomar.nidos.sueltos_que')}</p>
        <div class="palomar-botones">
          <button class="btn btn-wood" onClick={() => onDuelo({ que: 'crea' })}>
            {t('palomar.nidos.invita')}
          </button>
          <button class="btn btn-wood" onClick={() => onDuelo({ que: 'entra' })}>
            {t('palomar.nidos.codigo')}
          </button>
          <button class="btn btn-wood" onClick={() => onDuelo({ que: 'practica' })}>
            {t('palomar.nidos.practica')}
          </button>
        </div>
      </section>
    </>
  );
}

/** La mesa: duelo rápido, el cara a cara (con la revancha de un toque) y el grupo preparado. */
function Mesa({ game, onDuelo }: Pick<Props, 'game' | 'onDuelo'>) {
  const caras = carasACara();
  const con = amigos.lista
    .flatMap((a) => (caras[a.id] ? [{ a, c: caras[a.id]! }] : []))
    .sort((x, y) => y.c.t - x.c.t);
  return (
    <>
      <Rapido onDuelo={onDuelo} />
      <section>
        <h3>{t('palomar.mesa.caras')}</h3>
        {!con.length && <p>{t('palomar.mesa.caras_nada')}</p>}
        <ul class="palomar-caras">
          {con.map(({ a, c }) => (
            <li key={a.id}>
              <BufferImage buf={nidoDe(a.id, amigos.aqui.has(a.id))} scale={2} />
              <span>
                <b>{a.nombre}</b>
                <small>
                  {t('palomar.mesa.va', {
                    va: c.g > c.p ? 'gana' : c.g < c.p ? 'pierde' : 'igual',
                  })}
                </small>
              </span>
              <b class="palomar-cara">{t('palomar.mesa.cara', { g: c.g, p: c.p })}</b>
              <button
                class="btn btn-wood"
                aria-label={t('palomar.mesa.revancha_de', { nombre: a.nombre })}
                disabled={!amigos.aqui.has(a.id)}
                onClick={() => onDuelo({ que: 'reta', amigo: a })}
              >
                {t('palomar.mesa.revancha')}
              </button>
            </li>
          ))}
        </ul>
      </section>
      <Grupo game={game} />
    </>
  );
}

function Grupo({ game }: { game: GameState }) {
  const [g, setG] = useState(() =>
    leeGrupo(customOf(game).name.slice(0, 20), game.heroes, game.arbol),
  );
  const heroes = useMemo(() => fichados(g.heroes, game), [g.heroes, game.heroes]);
  return (
    <section>
      <h3>{t('palomar.mesa.grupo')}</h3>
      <p>{t('palomar.mesa.grupo_que')}</p>
      <EligeEquipo
        heroes={heroes}
        casa={game}
        real
        quieto={false}
        onCambia={(hs) => {
          const n = { ...g, mios: true, heroes: hs.map((e) => ({ ...e, ficha: undefined })) };
          setG(n);
          guardaGrupo(n);
        }}
      />
    </section>
  );
}

// ---------- La torre ----------

function Torre({ game, onAct, onMover }: Props) {
  const { nivel, cerrado } = palomarDe(game);
  const [seguro, setSeguro] = useState(false);
  useEffect(() => setSeguro(false), [nivel, cerrado]);
  const why = palomarVeto(game);
  const otra = shafts(game.building).some((at) => puedeMoverPalomar(game, at));
  const fila = (texto: ComponentChildren, boton: ComponentChildren) => (
    <div class="palomar-fila">
      <span>{texto}</span>
      {boton}
    </div>
  );
  return (
    <section class="palomar-torre">
      <h3>
        {t('palomar.torre.titulo')}
        <small>{t('palomar.estado.nivel', { n: nivel, max: PALOMAR_MAX })}</small>
      </h3>
      {nivel < PALOMAR_MAX &&
        fila(
          <>
            {t(`palomar.trae.n${(nivel + 1) as 2 | 3}`)}
            <Why why={why} />
          </>,
          <button
            class="btn btn-gold"
            {...apagado(why)}
            aria-label={t('palomar.torre.sube')}
            onClick={() => onAct({ type: 'palomarMejora' })}
          >
            <Icon name="mejorar" size={12} /> <Coste game={game} />
          </button>,
        )}
      {fila(
        otra ? t('palomar.torre.mueve_que') : t('palomar.mueve.una'),
        <button class="btn btn-wood" disabled={!otra} onClick={onMover}>
          <Icon name="mover" size={12} /> {t('palomar.torre.mueve')}
        </button>,
      )}
      {!cerrado &&
        fila(
          t('palomar.torre.cierra_que'),
          <button
            class="btn btn-wood"
            onBlur={() => setSeguro(false)}
            onClick={() =>
              seguro ? onAct({ type: 'palomarPostigos', cerrados: true }) : setSeguro(true)
            }
          >
            {seguro ? t('tablon.privado.seguro') : t('palomar.torre.cierra')}
          </button>,
        )}
    </section>
  );
}
