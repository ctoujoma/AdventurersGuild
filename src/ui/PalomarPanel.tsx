/**
 * El panel de El Palomar (con Beta; `docs/palomar.md`), al lado de la torre. En ruinas: qué es, qué trae,
 * lo que falta y, antes de pagar, lo que se acepta al conectarse. Reparado, la pestaña de la sala (nivel,
 * mejorar y postigos, como en las demás) y una por planta: los amigos, las noticias y el grupo de duelo.
 * Cada amigo (`HojaAmigo.tsx`) y añadir a otro se abren encima, con «←» para volver. Mover la torre, en
 * «Obras». Los duelos se juegan a pantalla completa (`DueloApp`, con `onDuelo`).
 *
 * En PC, con la torre abierta, no hay panel: la torre queda en medio, con un cartel por planta, y lo
 * mismo va repartido en ventanas a los lados (`EnVentanas`).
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
import { preferencias } from '../platform/tablon';
import '../duelo/duelo.css';
import { amigos, type Amigo } from '../platform/amigos';
import { porLeer } from '../platform/gaceta';
import { practicas } from '../platform/practicas';
import { visitas, type Paquete } from '../platform/visitas';
import { t } from '../textos';
import type { Estancia } from '../world/rooms/palomar/estancias';
import { nidoDe, nidoVacio } from '../world/rooms/palomar/nidos';
import { CampoApodo, Peticiones, PideAmistad, PonApodo, TuCodigo } from './AmistadPalomar';
import type { Enlace } from '../data/guides';
import { Bloque, Plegado } from './Bloque';
import { BufferImage } from './BufferImage';
import { Envios, LibroVisitas } from './Envios';
import { HojaAmigo, LoSuyo, QueHacer, QuienEs } from './HojaAmigo';
import { Icon, type IconName } from './icons';
import { BloqueJuntos, FilasJuntos, useCompartidas, type Abre } from './Juntos';
import type { GameScene } from './SceneView';
import { guardados } from './nidos';
import { MiPaloma, PintaPaloma } from './PintaPaloma';
import { Panel } from './Panel';
import { Carteles, Ventana, Ventanas, type Cartel } from './Ventanas';
import { QueVen } from './QueVen';
import { Tabs } from './Tabs';
import { usePracticas } from './Practicar';
import { PRIMER_RETO, faltaPrimerReto } from './tips';
import { PideMejora, TarjetaNivel } from './TarjetaNivel';
import { useVisitas } from './Visita';
import { useWide } from './useWide';
import { compartidas } from '../platform/compartidas';

/** Las plantas, en el orden en que llegan (una por nivel). */
const PLANTAS: readonly Estancia[] = ['nidos', 'posta', 'mesa'];
const ICONO: Record<Estancia, IconName> = { nidos: 'pata', posta: 'pergamino', mesa: 'espadas' };

/** Las pestañas: la sala (cómo está y mejorarla), una por planta y los envíos (lo que sube la polea). */
export type Pestana = 'sala' | 'envios' | Estancia;
/** Lo que se abre encima de los nidos: un amigo (su id), añadir a alguien, pintar la paloma o nada. */
export const ANADE = 'anade';
const PINTA = 'pinta';

interface Props {
  scene: { current: GameScene | null };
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
  const wide = useWide();
  const ref = useRef<HTMLDivElement>(null);
  // Lo que se abre, desde arriba.
  useEffect(() => {
    ref.current?.closest('.panel-body')?.scrollTo(0, 0);
  }, [dentro && hoja, props.pestana]);
  const guia: Enlace = amigo
    ? 'visita'
    : !abierto || dentro
      ? 'torre'
      : props.pestana === 'posta'
        ? 'gaceta'
        : 'nidos';
  if (wide && abierto)
    return (
      <EnVentanas
        {...props}
        guia={guia}
        amigo={amigo}
        que={anade ? 'anade' : pinta ? 'pinta' : ''}
      />
    );
  return (
    <Panel
      title={
        amigo
          ? amigo.nombre
          : t(anade ? 'palomar.amistad.anade' : pinta ? 'palomar.paloma.tuya' : 'palomar.nombre')
      }
      guia={guia}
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

/** Las plantas que hay, la que se mira y lo que espera en cada una. */
function usePestanas({ game, pestana }: Props) {
  useGaceta();
  useVisitas();
  const { nivel } = palomarDe(game);
  const plantas = PLANTAS.slice(0, nivel);
  const conEnvios = nivel >= DEJA_DESDE;
  const vista: Pestana =
    pestana === 'sala' || (pestana === 'envios' ? conEnvios : plantas.includes(pestana))
      ? pestana
      : 'nidos';
  const avisa = (p: Pestana) =>
    p === 'nidos' && amigos.apodo
      ? amigos.piden.length
      : p === 'envios'
        ? visitas.porVer
        : Number(p === 'posta' && !!customOf(game).raven && porLeer());
  return { nivel, plantas, conEnvios, vista, avisa };
}

function Abierto(props: Props) {
  const { game, onPestana, onAct } = props;
  const { plantas, conEnvios, vista, avisa } = usePestanas(props);
  /** Cambia al aceptar (o dejar) la gaceta: el tablón se vuelve a mirar. */
  const [vez, setVez] = useState(0);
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
              alert: avisa(p),
            })),
            ...(conEnvios
              ? [
                  {
                    id: 'envios' as const,
                    label: t('palomar.pestana.envios'),
                    icon: 'cofre' as const,
                    mudo: vista !== 'envios',
                    alert: avisa('envios'),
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
          <TablonFama key={vez} game={game} />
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

/** El tablón de fama, en su bloque. */
function TablonFama({ game }: { game: GameState }) {
  const [, pinta] = useState(0);
  return (
    <Bloque icono="trofeo" titulo={t('tablon.titulo')} nota={mesTablon()}>
      <Tablon juego={game} nombre={customOf(game).name} onPref={() => pinta((n) => n + 1)} />
    </Bloque>
  );
}

// ---------- En PC: la torre en medio y ventanas a los lados ----------

/**
 * A la izquierda, lo que se mira; a la derecha, lo que se hace con ello. Los mismos bloques del panel.
 * Las pestañas son carteles colgados de cada planta (`Carteles`).
 */
function EnVentanas(
  props: Props & { guia: Enlace; amigo: Amigo | undefined; que: '' | 'anade' | 'pinta' },
) {
  const { game, amigo, que, onHoja, onAct, onDuelo, onJuntos } = props;
  /** Lo que lleva la ventana de arriba a la derecha: la «×» y el «?» de la guía. */
  const cierra = { onClose: props.onClose, guia: props.guia };
  usePracticas();
  useCompartidas(30_000);
  const { nivel, plantas, conEnvios, vista, avisa } = usePestanas(props);
  const [vez, setVez] = useState(0);
  const nombre = (p: Pestana) =>
    p === 'sala' ? t('paneles.room.sala') : t(`palomar.pestana.${p}`);
  const carteles: Cartel<Pestana>[] = (
    ['sala', ...plantas, ...(conEnvios ? (['envios'] as const) : [])] as Pestana[]
  ).map((id) => ({
    ...{ id, label: nombre(id), alert: avisa(id) },
    en: id === 'sala' ? 'tejado' : id === 'envios' ? 'polea' : id,
  }));
  const vuelve = { label: t('palomar.nombre'), onBack: () => onHoja('') };
  let izq;
  let der;
  if (amigo) {
    izq = (
      <Ventana key={amigo.id} title={amigo.nombre} back={vuelve}>
        <QuienEs amigo={amigo} />
        <LoSuyo game={game} amigo={amigo} />
      </Ventana>
    );
    der = (
      <Ventana
        key={amigo.id}
        title={t('palomar.ventana.con', { nombre: amigo.nombre })}
        {...cierra}
      >
        <QueHacer
          {...{ game, amigo, onDuelo, onJuntos }}
          onVisita={(h) => props.onVisita(amigo, h)}
        />
      </Ventana>
    );
  } else if (que === 'anade') {
    // (Sin apodo aún no hay código que dar.)
    const codigo = !!amigos.apodo;
    izq = (
      <Ventana
        {...{ key: 'anade', title: t('palomar.amistad.anade'), back: vuelve }}
        {...(codigo ? {} : cierra)}
      >
        {!codigo && <PonApodo />}
        <PideAmistad />
        <Sueltos onDuelo={onDuelo} />
      </Ventana>
    );
    der = codigo && (
      <Ventana key="codigo" title={t('palomar.ventana.codigo')} {...cierra} sola>
        <TuCodigo casa={customOf(game).name} />
      </Ventana>
    );
  } else if (que === 'pinta') {
    izq = (
      <Ventana key="pinta" title={t('palomar.paloma.tuya')} back={vuelve} {...cierra}>
        <PintaPaloma game={game} onAct={onAct} />
      </Ventana>
    );
  } else if (vista === 'sala') {
    izq = (
      <Ventana key="sala" title={t('palomar.nombre')}>
        <LaTorre {...props} />
      </Ventana>
    );
    der = (
      <Ventana key="dentro" title={t('palomar.ventana.dentro')} {...cierra}>
        <QueHay {...props} />
        <Conexion game={game} onAct={onAct} />
      </Ventana>
    );
  } else if (vista === 'nidos') {
    // Lo que espera algo, en su ventana y solo si lo hay.
    const espera =
      (!!amigos.apodo && !!amigos.piden.length) ||
      !!compartidas.de(game).length ||
      faltaPrimerReto(game);
    const paloma = nivel >= PINTA_DESDE;
    izq = (
      <Ventana
        {...{ key: 'nidos', title: t('palomar.nidos.titulo'), sola: true }}
        {...(!espera && !paloma ? cierra : {})}
      >
        <TusAmigos {...props} />
      </Ventana>
    );
    der = (
      <>
        {espera && (
          <Ventana key="espera" title={t('palomar.ventana.espera')} {...cierra}>
            <Esperan {...props} />
          </Ventana>
        )}
        {paloma && (
          <Ventana
            {...{ key: 'paloma', title: t('palomar.paloma.tuya'), sola: true }}
            {...(!espera ? cierra : {})}
          >
            <MiPaloma game={game} onPinta={() => onHoja(PINTA)} />
          </Ventana>
        )}
        <Ventana key="juega" title={t('palomar.ventana.juega')} abajo>
          <JugarYa {...props} />
        </Ventana>
      </>
    );
  } else if (vista === 'posta') {
    const { sale, cuenta } = preferencias();
    const ven = <QueVen game={game} onCambia={() => setVez(vez + 1)} />;
    // Con todo ya decidido, plegado: se mira de vez en cuando.
    const plegado = sale && (cuenta || !customOf(game).raven);
    izq = (
      <Ventana key="posta" title={nombre('posta')}>
        <Gaceta game={game} onAct={onAct} />
        {plegado ? <Plegado titulo={t('tablon.ven.titulo')}>{ven}</Plegado> : ven}
      </Ventana>
    );
    der = (
      <Ventana key="tablon" title={t('tablon.titulo')} {...cierra} sola>
        <TablonFama key={vez} game={game} />
      </Ventana>
    );
  } else if (vista === 'mesa') {
    izq = (
      <Ventana key="juntos" title={t('compartida.titulo')} sola>
        <BloqueJuntos game={game} onAbre={onJuntos} />
      </Ventana>
    );
    der = (
      <Ventana key="grupo" title={t('palomar.mesa.grupo')} {...cierra} sola>
        <Grupo game={game} />
      </Ventana>
    );
  } else {
    izq = (
      <Ventana key="cesta" title={nombre('envios')}>
        <Envios {...{ game, onAct }} onAbre={props.onAbre} sinLibro />
      </Ventana>
    );
    der = (
      <Ventana key="libro" title={t('visitas.envios.libro')} {...cierra} sola>
        <LibroVisitas />
      </Ventana>
    );
  }
  return (
    <Ventanas
      label={t('palomar.nombre')}
      izq={izq}
      der={der}
      menu={
        <Carteles
          scene={props.scene}
          carteles={carteles}
          value={vista}
          onChange={props.onPestana}
          label={t('palomar.nombre')}
        />
      }
    />
  );
}

/** La torre: qué es, su nivel y mejorarla, lo que hay en cada planta y los postigos. */
function Sala(props: Props) {
  return (
    <>
      <LaTorre {...props} />
      {!palomarDe(props.game).cerrado && <QueHay {...props} />}
      <Conexion {...props} />
    </>
  );
}

/** Qué es, su nivel y mejorarla. */
function LaTorre({ game, onAct }: Pick<Props, 'game' | 'onAct'>) {
  const { nivel } = palomarDe(game);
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
    </>
  );
}

/** Para qué sirve cada planta. */
function QueHay({ game, onPestana }: Pick<Props, 'game' | 'onPestana'>) {
  const { nivel } = palomarDe(game);
  return (
    <ul class="palomar-plantas">
      {[...PLANTAS.map((p, i) => [p, i + 1] as const), ['envios', DEJA_DESDE] as const].map(
        ([p, desde]) => (
          <li key={p}>
            <button class="palomar-bloque" disabled={nivel < desde} onClick={() => onPestana(p)}>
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
  );
}

/** Dejar de estar a la vista de los amigos, o volver. */
function Conexion({ game, onAct }: Pick<Props, 'game' | 'onAct'>) {
  const { cerrado } = palomarDe(game);
  return (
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
  );
}

function Nidos(props: Props) {
  const { game, onHoja } = props;
  return (
    <>
      <Esperan {...props} />
      <TusAmigos {...props} />
      {palomarDe(game).nivel >= PINTA_DESDE && (
        <MiPaloma game={game} onPinta={() => onHoja(PINTA)} />
      )}
      {/* Jugar ya: al pie del panel, siempre a la vista. */}
      <JugarYa {...props} />
    </>
  );
}

/** Lo que espera algo de quien juega: peticiones, expediciones y el primer reto. */
function Esperan({ game, onDuelo, onAct, onJuntos }: Props) {
  return (
    <>
      <Peticiones />
      <FilasJuntos game={game} suelto onAbre={onJuntos} />
      {faltaPrimerReto(game) && (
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
    </>
  );
}

/** Un nido por amigo, encendido si está jugando; al tocarlo, su hoja. En el primero vacío, añadir. */
function TusAmigos({ onHoja }: Pick<Props, 'onHoja'>) {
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
  const cerca = lista.filter(esta).length;
  return (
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
  );
}

/** Un duelo con quien esté, o contra el muñeco de paja. */
function JugarYa({ game, onDuelo }: Pick<Props, 'game' | 'onDuelo'>) {
  const { lista } = amigos;
  const cerca = lista.some((a) => amigos.aqui.has(a.id));
  return (
    <div class="palomar-pie">
      {lista.length > 0 && <small>{t('palomar.mesa.rapido_que')}</small>}
      <div class="palomar-botones">
        {lista.length > 0 && (
          <button
            // De oro, si hay con quién (y no toca antes el primer reto).
            class={`btn ${cerca && !faltaPrimerReto(game) ? 'btn-gold' : 'btn-wood'}`}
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
  );
}

/** Añadir a alguien: pedirle amistad con su código, darle el tuyo o jugar un duelo suelto. */
function Anade({ game, onDuelo }: Props) {
  return (
    <>
      {!amigos.apodo && <PonApodo />}
      <PideAmistad />
      <TuCodigo casa={customOf(game).name} />
      <Sueltos onDuelo={onDuelo} />
    </>
  );
}

/** Un duelo con quien aún no es amigo. */
function Sueltos({ onDuelo }: Pick<Props, 'onDuelo'>) {
  return (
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
