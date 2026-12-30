/**
 * El panel de El Palomar (con Beta; `docs/palomar.md`), al lado de la torre. En ruinas: qué es, qué trae,
 * lo que falta y, antes de pagar, lo que se acepta al conectarse. Reparado, la pestaña de la sala (nivel,
 * mejorar y postigos, como en las demás) y una por planta: los amigos, las noticias y el grupo de duelo.
 * Cada amigo (`HojaAmigo.tsx`) y añadir a otro se abren encima, con «←» para volver. Mover la torre, en
 * «Obras». Los duelos se juegan a pantalla completa (`DueloApp`, con `onDuelo`).
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { DURA_PETICION } from '../../puente/buzon';
import { DEJA_DESDE, DURA_CASA } from '../../puente/visitas';
import { PALOMAR_HEROES } from '../core/balance';
import type { Action } from '../core/game';
import type { GameState, Hero } from '../core/model';
import {
  PALOMAR_MAX,
  PINTA_DESDE,
  costePalomar,
  heroesPalomar,
  palomarAbierto,
  palomarDe,
  palomarVeto,
} from '../core/palomar';
import { customOf } from '../core/custom';
import type { Pide } from '../duelo/DueloApp';
import { DIAS_RETO } from './RetoPendiente';
import { CuantoEquipo, EligeEquipo } from '../duelo/EligeEquipo';
import { fichados, guardaGrupo, leeGrupo } from '../duelo/grupo';
import { useAmigos } from '../duelo/Amigos';
import { Gaceta, useGaceta } from '../duelo/Gaceta';
import { Tablon, mesTablon } from '../duelo/Tablon';
import '../duelo/duelo.css';
import { amigos, type Amigo } from '../platform/amigos';
import { porLeer } from '../platform/gaceta';
import { practicas } from '../platform/practicas';
import { visitas, type Paquete } from '../platform/visitas';
import { t } from '../textos';
import type { Estancia } from '../world/rooms/palomar/estancias';
import { nidoDe, nidoVacio } from '../world/rooms/palomar/nidos';
import { CampoApodo, Peticiones, PideAmistad, PonApodo, TuCodigo } from './AmistadPalomar';
import { Bloque } from './Bloque';
import { BufferImage } from './BufferImage';
import { Envios } from './Envios';
import { HojaAmigo } from './HojaAmigo';
import { Icon, type IconName } from './icons';
import { BloqueJuntos, FilasJuntos, type Abre } from './Juntos';
import { guardados } from './nidos';
import { MiPaloma, PintaPaloma } from './PintaPaloma';
import { Panel } from './Panel';
import { QueVen } from './QueVen';
import { Tabs } from './Tabs';
import { usePracticas } from './Practicar';
import { PRIMER_RETO, faltaPrimerReto } from './tips';
import { PideMejora, TarjetaNivel } from './TarjetaNivel';
import { useVisitas } from './Visita';

/** Las plantas, en el orden en que llegan (una por nivel). */
const PLANTAS: readonly Estancia[] = ['nidos', 'posta', 'mesa'];
const ICONO: Record<Estancia, IconName> = { nidos: 'pata', posta: 'pergamino', mesa: 'espadas' };

/** Las pestañas: la sala (cómo está y mejorarla), una por planta y los envíos (lo que sube la polea). */
export type Pestana = 'sala' | 'envios' | Estancia;
/** Lo que se abre encima de los nidos: un amigo (su id), añadir a alguien, pintar la paloma o nada. */
export const ANADE = 'anade';
const PINTA = 'pinta';

interface Props {
  game: GameState;
  pestana: Pestana;
  /** El amigo que se mira (también al tocar su nido en la escena), `ANADE`, `PINTA` o nada. */
  hoja: string;
  onPestana: (p: Pestana) => void;
  onHoja: (h: string) => void;
  onAct: (a: Action) => void;
  onDuelo: (p: Pide) => void;
  onVisita: (a: Amigo, h: Hero) => void;
  /** Abrir el regalo que manda un amigo. */
  onAbre: (x: Paquete) => void;
  /** La expedición con un amigo: prepararla, unirse o verla. */
  onJuntos: (a: Abre) => void;
  onClose: () => void;
}

export function PalomarPanel(props: Props) {
  useAmigos();
  const { hoja, onHoja } = props;
  const { nivel, cerrado } = palomarDe(props.game);
  const abierto = nivel > 0 && !cerrado;
  const amigo = abierto ? amigos.lista.find((a) => a.id === hoja) : undefined;
  const anade = abierto && hoja === ANADE;
  const pinta = abierto && nivel >= PINTA_DESDE && hoja === PINTA;
  const dentro = !!amigo || anade || pinta;
  const ref = useRef<HTMLDivElement>(null);
  // Lo que se abre, desde arriba.
  useEffect(() => {
    ref.current?.closest('.panel-body')?.scrollTo(0, 0);
  }, [dentro && hoja, props.pestana]);
  return (
    <Panel
      title={
        amigo
          ? amigo.nombre
          : t(anade ? 'palomar.amistad.anade' : pinta ? 'palomar.paloma.tuya' : 'palomar.nombre')
      }
      variant="cork"
      half
      {...(dentro ? { back: { label: t('palomar.nombre'), onBack: () => onHoja('') } } : {})}
      onClose={props.onClose}
    >
      <div class="palomar" ref={ref}>
        {!nivel ? (
          <Ruina {...props} />
        ) : cerrado ? (
          <Sala {...props} />
        ) : amigo ? (
          <HojaAmigo
            key={amigo.id}
            game={props.game}
            amigo={amigo}
            onDuelo={props.onDuelo}
            onVisita={(h) => props.onVisita(amigo, h)}
            onJuntos={props.onJuntos}
          />
        ) : anade ? (
          <Anade {...props} />
        ) : pinta ? (
          <PintaPaloma game={props.game} onAct={props.onAct} />
        ) : (
          <Abierto {...props} />
        )}
      </div>
    </Panel>
  );
}

// ---------- En ruinas ----------

function Ruina({ game, onAct }: Props) {
  const [pregunta, setPregunta] = useState(false);
  const [apodo, setApodo] = useState('');
  const llevas = Math.min(PALOMAR_HEROES, heroesPalomar(game));
  const abierto = palomarAbierto(game);
  const esperan = useMemo(() => guardados().length, []);
  // Quien le invitó a un duelo con un enlace.
  const reta = useMemo(() => {
    const i = amigos.quienInvita();
    return i?.duelo && i.nombre;
  }, []);
  if (pregunta)
    return (
      <section class="palomar-pregunta">
        <h3>{t('palomar.privacidad.titulo')}</h3>
        <ul>
          {(
            [
              ...(['conecta', 'ven', 'visitan', 'grupo', 'guarda', 'codigo'] as const),
              ...(['retos', 'juntos', 'mundo', 'cierra'] as const),
            ] as const
          ).map((k) => (
            <li key={k}>
              {t(`palomar.privacidad.${k}`, {
                dias: DURA_PETICION / 86_400_000,
                reto: DIAS_RETO,
                copia: DURA_CASA / 86_400_000,
              })}
            </li>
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
  return (
    <>
      <p class="room-desc">{t('palomar.ruina.que')}</p>
      <TarjetaNivel
        nivel={0}
        max={PALOMAR_MAX}
        estado={t('palomar.ruina.estado')}
        coste={costePalomar(game)}
        verbo={t('palomar.ruina.repara')}
        oro
        why={palomarVeto(game)}
        label={t('palomar.ruina.repara_por', { coste: costePalomar(game) ?? 0 })}
        onMejora={() => setPregunta(true)}
      >
        <p class="room-gain">
          <b>{t('palomar.ruina.trae')}</b> {t('palomar.trae.n1')}
        </p>
        {/* (Cuántos faltan lo dice debajo el porqué del botón.) */}
        <div class="palomar-heroes">
          <span aria-hidden="true">
            {Array.from({ length: PALOMAR_HEROES }, (_, i) => (
              <i key={i} class={abierto || i < llevas ? 'is-si' : ''}>
                <Icon name="heroes" size={16} />
              </i>
            ))}
          </span>
          {abierto && <small>{t('palomar.ruina.lista')}</small>}
        </div>
      </TarjetaNivel>
      {esperan > 0 && <p class="palomar-aviso">{t('palomar.ruina.esperan', { n: esperan })}</p>}
      {reta && <p class="palomar-aviso">{t('palomar.ruina.reta', { nombre: reta })}</p>}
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

// ---------- Reparado ----------

function Abierto(props: Props) {
  const { game, pestana, onPestana, onAct } = props;
  useGaceta();
  useVisitas();
  /** Cambia al aceptar (o dejar) la gaceta: el tablón se vuelve a mirar. */
  const [vez, setVez] = useState(0);
  const [, pinta] = useState(0);
  const { nivel } = palomarDe(game);
  const plantas = PLANTAS.slice(0, nivel);
  const conEnvios = nivel >= DEJA_DESDE;
  const vista =
    pestana === 'sala' || (pestana === 'envios' ? conEnvios : plantas.includes(pestana))
      ? pestana
      : 'nidos';
  return (
    <>
      <div class="room-tabs">
        <Tabs<Pestana>
          tabs={[
            {
              id: 'sala',
              label: t('paneles.room.sala'),
              icon: 'puerta',
              // Con más de dos, solo el icono: que quepan las demás. (La que se mira, siempre con nombre.)
              mudo: plantas.length > 1 && vista !== 'sala',
            },
            ...plantas.map((p) => ({
              id: p,
              label: t(`palomar.pestana.${p}`),
              icon: ICONO[p],
              // (Con las cinco no cabe más de una palabra: la de la que se mira.)
              mudo: plantas.length > 2 && vista !== p,
              alert:
                p === 'nidos' && amigos.apodo
                  ? amigos.piden.length
                  : Number(p === 'posta' && !!customOf(game).raven && porLeer()),
            })),
            ...(conEnvios
              ? [
                  {
                    id: 'envios' as const,
                    label: t('palomar.pestana.envios'),
                    icon: 'cofre' as const,
                    mudo: vista !== 'envios',
                    alert: visitas.porVer,
                  },
                ]
              : []),
          ]}
          value={vista}
          onChange={onPestana}
          label={t('palomar.nombre')}
        />
      </div>
      {vista === 'sala' && <Sala {...props} />}
      {vista === 'nidos' && <Nidos {...props} />}
      {vista === 'posta' && (
        <>
          <Gaceta game={game} onAct={onAct} />
          <Bloque icono="trofeo" titulo={t('tablon.titulo')} nota={mesTablon()}>
            <Tablon
              key={vez}
              juego={game}
              nombre={customOf(game).name}
              onPref={() => pinta((n) => n + 1)}
            />
          </Bloque>
          <QueVen game={game} onCambia={() => setVez(vez + 1)} />
        </>
      )}
      {vista === 'mesa' && (
        <>
          <BloqueJuntos game={game} onAbre={props.onJuntos} />
          <Grupo game={game} />
        </>
      )}
      {vista === 'envios' && <Envios game={game} onAct={onAct} onAbre={props.onAbre} />}
    </>
  );
}

/** La torre: qué es, su nivel y mejorarla, lo que hay en cada planta y los postigos. */
function Sala({ game, onPestana, onAct }: Props) {
  const { nivel, cerrado } = palomarDe(game);
  const [pide, setPide] = useState(false);
  const why = palomarVeto(game);
  const coste = costePalomar(game);
  const sala = t('palomar.nombre');
  const sube = {
    verbo: t('paneles.room.mejorar'),
    label: t('paneles.room.mejorar_por', { arreglar: false, sala, coste: coste ?? 0 }),
  };
  const trae = (n: number) => t(`palomar.trae.n${n as 1 | 2 | 3}`);
  return (
    <>
      <p class="room-desc">{t('palomar.que')}</p>
      <TarjetaNivel
        nivel={nivel}
        max={PALOMAR_MAX}
        coste={coste}
        {...sube}
        why={why}
        onMejora={() => setPide(true)}
      >
        {coste !== null && (
          <p class="room-gain">
            <b>{t('paneles.room.al_nivel', { n: nivel + 1 })}</b> {trae(nivel + 1)}
          </p>
        )}
      </TarjetaNivel>
      {pide && coste !== null && (
        <PideMejora
          titulo={t('paneles.room.mejorar_a', { sala, n: nivel + 1 })}
          {...sube}
          coste={coste}
          why={why}
          onNo={() => setPide(false)}
          onSi={() => {
            setPide(false);
            onAct({ type: 'palomarMejora' });
          }}
        >
          <p>{trae(nivel + 1)}</p>
        </PideMejora>
      )}
      {!cerrado && (
        <ul class="palomar-plantas">
          {[...PLANTAS.map((p, i) => [p, i + 1] as const), ['envios', DEJA_DESDE] as const].map(
            ([p, desde]) => (
              <li key={p}>
                <button
                  class="palomar-bloque"
                  disabled={nivel < desde}
                  onClick={() => onPestana(p)}
                >
                  <Icon name={p === 'envios' ? 'cofre' : ICONO[p]} size={22} />
                  <span>
                    <b>{t(`palomar.pestana.${p}`)}</b>
                    <small>
                      {nivel < desde
                        ? t('palomar.planta_luego', { n: desde })
                        : t(`palomar.planta_que.${p}`)}
                    </small>
                  </span>
                  {nivel >= desde && <i aria-hidden="true">›</i>}
                </button>
              </li>
            ),
          )}
        </ul>
      )}
      <Bloque
        icono="puerta"
        titulo={t('palomar.conexion.titulo')}
        nota={t(cerrado ? 'palomar.conexion.cerrado' : 'palomar.conexion.abierto')}
      >
        <div class="palomar-lado">
          <small>{t(cerrado ? 'palomar.estado.cerrado' : 'palomar.torre.cierra_que')}</small>
          <button
            class={`btn ${cerrado ? 'btn-gold' : 'btn-wood'}`}
            onClick={() => onAct({ type: 'palomarPostigos', cerrados: !cerrado })}
          >
            {t(cerrado ? 'palomar.torre.abre' : 'palomar.torre.cierra')}
          </button>
        </div>
      </Bloque>
    </>
  );
}

/** Un nido por amigo, encendido si está jugando; al tocarlo, su hoja. En el primero vacío, añadir. */
function Nidos({ game, onHoja, onDuelo, onAct, onJuntos }: Props) {
  usePracticas();
  const esta = (a: Amigo) => amigos.aqui.has(a.id);
  /** Ha practicado contra el suyo y aún no lo ha visto. */
  const practica = (a: Amigo) => practicas.porVer.some((x) => x.id === a.id);
  const lista = [...amigos.lista].sort(
    (a, b) => Number(esta(b)) - Number(esta(a)) || a.nombre.localeCompare(b.nombre),
  );
  const cabe = !amigos.lleno;
  const llenos = lista.length + Number(cabe);
  // Filas enteras.
  const huecos = Math.ceil(llenos / 4) * 4 - llenos;
  const primero = faltaPrimerReto(game);
  const cerca = lista.filter(esta).length;
  return (
    <>
      <Peticiones />
      <FilasJuntos game={game} suelto onAbre={onJuntos} />
      {primero && (
        <Bloque icono="espadas" titulo={t('palomar.primero.titulo')} aviso>
          <small>{t('palomar.primero.que')}</small>
          <div class="palomar-botones">
            <button class="btn btn-wood" onClick={() => onAct({ type: 'tip', id: PRIMER_RETO })}>
              {t('palomar.primero.no')}
            </button>
            <button class="btn btn-gold" onClick={() => onDuelo({ que: 'primero' })}>
              {t('palomar.primero.reta')}
            </button>
          </div>
        </Bloque>
      )}
      <Bloque
        icono="pata"
        titulo={t('palomar.nidos.titulo')}
        nota={
          !!lista.length && (
            <span role="status">
              {t(amigos.dentro ? 'palomar.estado.cerca' : 'palomar.estado.buscando', { n: cerca })}
            </span>
          )
        }
      >
        {!lista.length && <small>{t('palomar.nidos.vacio')}</small>}
        <ul class="palomar-nidos">
          {lista.map((a) => (
            <li key={a.id}>
              <button
                class={esta(a) ? 'is-aqui' : ''}
                aria-label={t(
                  amigos.pendiente(a.id)
                    ? 'palomar.nidos.mira_reto'
                    : practica(a)
                      ? 'palomar.nidos.mira_practica'
                      : 'palomar.nidos.mira',
                  { nombre: a.nombre },
                )}
                onClick={() => onHoja(a.id)}
              >
                <BufferImage
                  buf={nidoDe(a, esta(a), !!amigos.pendiente(a.id) || practica(a))}
                  scale={3}
                />
                <span>{a.nombre}</span>
              </button>
            </li>
          ))}
          {cabe && (
            <li>
              <button
                class="is-mas"
                aria-label={t('palomar.amistad.anade')}
                onClick={() => onHoja(ANADE)}
              >
                <i>
                  <BufferImage buf={nidoVacio(!lista.length)} scale={3} />
                  {lista.length > 0 && <b aria-hidden="true">+</b>}
                </i>
                <span>{t('palomar.nidos.anade')}</span>
              </button>
            </li>
          )}
          {Array.from({ length: huecos }, (_, i) => (
            <li key={`vacio${i}`} class="is-vacio" aria-hidden="true">
              <BufferImage buf={nidoVacio(false)} scale={3} />
            </li>
          ))}
        </ul>
        {!lista.length && (
          <button class="btn btn-gold" onClick={() => onHoja(ANADE)}>
            {t('palomar.amistad.anade')}
          </button>
        )}
      </Bloque>
      {palomarDe(game).nivel >= PINTA_DESDE && (
        <MiPaloma game={game} onPinta={() => onHoja(PINTA)} />
      )}
      {/* Jugar ya: al pie del panel, siempre a la vista. */}
      <div class="palomar-pie">
        {lista.length > 0 && <small>{t('palomar.mesa.rapido_que')}</small>}
        <div class="palomar-botones">
          {lista.length > 0 && (
            <button
              // De oro, si hay con quién (y no toca antes el primer reto).
              class={`btn ${cerca && !primero ? 'btn-gold' : 'btn-wood'}`}
              onClick={() => onDuelo({ que: 'rapido' })}
            >
              <Icon name="espadas" size={14} /> {t('palomar.menu.rapido')}
            </button>
          )}
          <button class="btn btn-wood" onClick={() => onDuelo({ que: 'practica' })}>
            {t(lista.length ? 'palomar.nidos.practica_corto' : 'palomar.nidos.practica')}
          </button>
        </div>
      </div>
    </>
  );
}

/** Añadir a alguien: pedirle amistad con su código, darle el tuyo o jugar un duelo suelto. */
function Anade({ game, onDuelo }: Props) {
  return (
    <>
      {!amigos.apodo && <PonApodo />}
      <PideAmistad />
      <TuCodigo casa={customOf(game).name} />
      <Bloque icono="espadas" titulo={t('palomar.nidos.sueltos')}>
        <small>{t('palomar.nidos.sueltos_que')}</small>
        <div class="palomar-botones">
          <button class="btn btn-wood" onClick={() => onDuelo({ que: 'crea' })}>
            {t('palomar.nidos.invita')}
          </button>
          <button class="btn btn-wood" onClick={() => onDuelo({ que: 'entra' })}>
            {t('palomar.nidos.codigo')}
          </button>
        </div>
      </Bloque>
    </>
  );
}

/** El grupo de duelo, preparado: con él se entra en los duelos y contra él practican los amigos si no está. */
function Grupo({ game }: { game: GameState }) {
  const [g, setG] = useState(() =>
    leeGrupo(customOf(game).name.slice(0, 20), game.heroes, game.arbol),
  );
  const heroes = useMemo(() => fichados(g.heroes, game), [g.heroes, game.heroes]);
  return (
    <Bloque
      icono="espadas"
      titulo={t('palomar.mesa.grupo')}
      nota={<CuantoEquipo heroes={heroes} real />}
    >
      <small>{t('palomar.mesa.grupo_que')}</small>
      <EligeEquipo
        enBloque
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
    </Bloque>
  );
}
