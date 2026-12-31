/**
 * De visita en la taberna de un amigo (`docs/palomar.md`; el puente, en `platform/visitas.ts`). El viaje:
 * su paloma sale por el arco, un fundido y la fachada del amigo, que se abre hasta el salón. Dentro se mira
 * como la suya, sin tocar nada: arriba, dónde está y volver; abajo, dejar propina, firmar y su héroe. La
 * suya se queda parada mientras (`App.tsx`).
 */
import type { ComponentChildren } from 'preact';
import { GuiaLink } from './GuiaLink';
import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import { DEJA_DESDE, GESTOS, type GestoVisita } from '../../puente/visitas';
import { audio } from '../audio/audio';
import { DAY_SECONDS, VISITA_MORAL, VISITA_PROPINAS, roomMax } from '../core/balance';
import type { GameState, Hero } from '../core/model';
import { palomarDe } from '../core/palomar';
import { paraVisitar } from '../core/visita';
import { frasesPara, type FraseId } from '../data/frases';
import { ROOMS } from '../data/rooms';
import { useAmigos } from '../duelo/Amigos';
import { Bloque } from './Bloque';
import { Escudo } from '../duelo/Tablon';
import { amigos, type Amigo } from '../platform/amigos';
import { visitas, type Visita } from '../platform/visitas';
import { currentLang, t } from '../textos';
import type { SceneModel } from '../world/scene';
import { haloDe } from './halo';
import { Icon } from './icons';
import { Panel } from './Panel';
import { Portrait } from './Portrait';
import {
  VISITANTE,
  leeRetrato,
  retratoDe,
  visitanteDe,
  visitanteEnEscena,
  type TabernaDeOtro,
} from './retrato';
import type { GameScene } from './SceneView';
import { lookOf } from './view';

type Escena = { current: GameScene | null };

/** Vuelve a pintar cuando cambia algo de las visitas. */
export function useVisitas(): void {
  const [, pinta] = useReducer((n: number) => n + 1, 0);
  useEffect(() => visitas.oye(() => pinta(0)), []);
}

/** «hoy», «ayer», «hace 3 días». */
export const cuandoFue = (ms: number) =>
  new Intl.RelativeTimeFormat(currentLang(), { numeric: 'auto' }).format(
    -Math.max(0, Math.floor((Date.now() - ms) / 86_400_000)),
    'day',
  );

/** Con El Palomar abierto, deja en el puente la copia de cómo está la taberna; cerrado, la borra. */
export function useCasaAbierta(online: boolean, conPartida: boolean, game: { current: GameState }) {
  useEffect(() => {
    if (!online) {
      if (conPartida && visitas.sobra) void visitas.borraCopia();
      return;
    }
    const deja = (ya = false) => {
      if (!visitas.toca(ya)) return;
      const s = game.current;
      void visitas.deja(retratoDe(s), palomarDe(s).nivel);
    };
    const seVa = () => document.hidden && deja(true);
    const id = setInterval(deja, 2000);
    document.addEventListener('visibilitychange', seVa);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', seVa);
    };
  }, [online, conPartida]);
}

// ---------- Antes de ir ----------

/** En la hoja del amigo: quién va y, al lado, el botón. */
export function Visitar({
  game,
  amigo: a,
  onVisita,
}: {
  game: GameState;
  amigo: Amigo;
  onVisita: (h: Hero) => void;
}) {
  const pueden = paraVisitar(game);
  const [quien, setQuien] = useState('');
  const h = pueden.find((x) => x.id === quien) ?? pueden[0];
  const why = !h ? t('visitas.hoja.nadie') : !amigos.conVisitas ? t('visitas.hoja.sin_red') : '';
  return (
    <Bloque icono="home" titulo={t('visitas.hoja.visita')}>
      {h && (
        <div class="palomar-lado">
          <Portrait look={lookOf(h)} scale={1} alive={false} />
          <span class="palomar-que">
            <select
              value={h.id}
              aria-label={t('visitas.hoja.elige')}
              onChange={(e) => setQuien(e.currentTarget.value)}
            >
              {pueden.map((x) => (
                <option key={x.id} value={x.id}>
                  {t('visitas.hoja.heroe', {
                    nombre: x.name,
                    nivel: x.lvl,
                  })}
                </option>
              ))}
            </select>
          </span>
          <button class="btn btn-wood" disabled={!!why} onClick={() => onVisita(h)}>
            {t('visitas.hoja.boton')}
          </button>
        </div>
      )}
      <small>{why || t(amigos.aqui.has(a.id) ? 'visitas.hoja.ahora' : 'visitas.hoja.dejo')}</small>
    </Bloque>
  );
}

// ---------- El viaje ----------

type Paso = 'paloma' | 'velo' | 'llega' | 'dentro' | 'vuelve';
/** Lo que dura cada parte (ms). */
const PALOMA = 950;
const VELO = 260;

export interface EnVisita {
  paso: Paso | null;
  v: Visita | null;
  /** La taberna que se ve, si es la suya. */
  otra: TabernaDeOtro | null;
  modelo: SceneModel | null;
  empieza: (a: Amigo, h: Hero) => void;
  /** Se salta lo que quede del camino. */
  salta: () => void;
  vuelve: () => void;
  /** A casa de golpe (ha aceptado un reto). */
  corta: () => void;
}

/** `onCasa`: ya de vuelta, con quién fue y si ha llegado a entrar. */
export function useVisita(
  scene: Escena,
  calma: boolean,
  onCasa: (heroe: string, v: Visita | null) => void,
): EnVisita {
  useVisitas();
  const [paso, setPaso] = useState<Paso | null>(null);
  const [tapado, setTapado] = useState(false);
  const heroe = useRef('');
  const saltaLlegada = useRef(() => {});
  const { visita: v } = visitas;
  const texto = paso && v?.fase === 'dentro' ? v.texto : '';
  const leida = useMemo(() => {
    if (!texto) return null;
    try {
      return leeRetrato(texto);
    } catch {
      return null;
    }
  }, [texto]);
  // Lo último que se ha podido ver (si se cierra estando dentro, se avisa con ello detrás).
  const ultima = useRef<TabernaDeOtro | null>(null);
  if (leida) ultima.current = leida;
  else if (!paso) ultima.current = null;
  useEffect(() => {
    if (texto && !leida) visitas.no('rota');
  }, [texto, leida]);
  const alli = paso === 'llega' || paso === 'dentro' || paso === 'vuelve';
  const otra = alli ? ultima.current : null;

  const quien = v?.heroe;
  const va = v?.va;
  const modelo = useMemo((): SceneModel | null => {
    if (!otra) return null;
    // (Entra por la puerta cuando la vista ya está dentro. El primero: que quepa.)
    const h = paso !== 'llega' && quien ? visitanteEnEscena(quien, VISITANTE) : null;
    if (!h) return otra.modelo;
    const suyo = { ...h, halo: haloDe(amigos.escudo), mira: va };
    return { ...otra.modelo, heroes: [suyo, ...otra.modelo.heroes] };
  }, [otra, quien, va, paso === 'llega']);

  const acaba = () => {
    const { visita } = visitas;
    const id = heroe.current;
    heroe.current = '';
    visitas.sal();
    setPaso(null);
    onCasa(id, ultima.current ? visita : null);
  };
  const acabaRef = useRef(acaba);
  acabaRef.current = acaba;

  useEffect(() => {
    setTapado(false);
    if (paso === 'llega') {
      const ya = () => setPaso((p) => (p === 'llega' ? 'dentro' : p));
      const s = scene.current;
      if (s) saltaLlegada.current = s.llega(calma, ya);
      else ya();
    }
    const luego: Partial<Record<Paso, [number, () => void]>> = {
      paloma: [PALOMA, () => setPaso('velo')],
      velo: [VELO, () => setTapado(true)],
      vuelve: [VELO, () => acabaRef.current()],
    };
    const x = paso && luego[paso];
    if (!x) return;
    const id = setTimeout(x[1], x[0]);
    return () => clearTimeout(id);
  }, [paso]);
  // Con el fundido echado y la puerta abierta, se entra.
  const lista = paso === 'velo' && tapado && !!leida;
  useEffect(() => {
    if (lista) setPaso('llega');
  }, [lista]);

  // La hora de allí: la de la copia y, si está jugando, corriendo hasta la siguiente.
  const reloj = otra?.modelo.clock?.secs;
  const aqui = !!v && amigos.aqui.has(v.amigo.id);
  useEffect(() => {
    if (reloj === undefined) return;
    let secs = reloj;
    const pon = () => scene.current?.setTime(Math.min(1, secs / DAY_SECONDS));
    pon();
    if (!aqui) return;
    const id = setInterval(() => {
      secs++;
      pon();
    }, 1000);
    return () => clearInterval(id);
  }, [otra, reloj, aqui]);

  return {
    paso,
    v,
    otra,
    modelo,
    empieza: (a, h) => {
      heroe.current = h.id;
      visitas.entra(a, visitanteDe(h));
      setPaso(calma ? 'velo' : 'paloma');
    },
    salta: () => {
      if (paso === 'paloma') setPaso('velo');
      else if (paso === 'llega') saltaLlegada.current();
    },
    vuelve: () => setPaso((p) => (p === 'dentro' || p === 'llega' ? 'vuelve' : p)),
    corta: () => paso && acaba(),
  };
}

/** El fundido, y lo que se dice mientras no abren o si no se puede entrar. */
export function VeloVisita({ x }: { x: EnVisita }) {
  const { paso, v } = x;
  const no = v?.fase === 'no';
  const [tarda, setTarda] = useState(false);
  useEffect(() => {
    if (paso !== 'velo') return setTarda(false);
    const id = setTimeout(() => setTarda(true), 700);
    return () => clearTimeout(id);
  }, [paso]);
  if (!paso) return null;
  const amigo = v?.amigo.nombre ?? '';
  return (
    <div
      class={`visita-velo ${paso === 'velo' || paso === 'vuelve' ? 'is-echado' : ''} ${paso === 'dentro' && !no ? 'is-fuera' : ''}`}
      onClick={x.salta}
    >
      {no && paso !== 'paloma' && paso !== 'vuelve' ? (
        <div class="visita-no" role="alert">
          <h3>{t('visitas.no.titulo')}</h3>
          <p>{t(`visitas.no.${v.por ?? 'fallo'}`, { amigo })}</p>
          <button class="btn btn-gold" onClick={x.corta}>
            {t('visitas.no.vuelve')}
          </button>
        </div>
      ) : paso === 'velo' && tarda ? (
        <p role="status">{t('visitas.viaje.llama', { amigo })}</p>
      ) : paso === 'paloma' || paso === 'llega' ? (
        <button class="visita-salta" aria-label={t('visitas.viaje.salta')} />
      ) : null}
    </div>
  );
}

// ---------- Dentro ----------

/** Arriba: dónde está, de quién es y volver. */
export function BarraVisita({ x }: { x: EnVisita }) {
  useAmigos();
  const { v, otra } = x;
  if (!v || !otra) return <header class="hud visita-hud" />;
  const a = v.amigo;
  const aqui = amigos.aqui.has(a.id);
  return (
    <header class="hud visita-hud" aria-label={t('visitas.barra.titulo', { amigo: a.nombre })}>
      {a.escudo && <Escudo escudo={a.escudo} scale={2} />}
      <div>
        <b>{otra.modelo.name ?? a.casa ?? a.nombre}</b>
        <small>
          {t('visitas.barra.de', { amigo: a.nombre })} ·{' '}
          {aqui ? (
            <i>{t('visitas.barra.aqui')}</i>
          ) : (
            t('visitas.barra.dejo', { cuando: cuandoFue(v.t) })
          )}
        </small>
      </div>
      <GuiaLink a="firma" />
      <button class="btn btn-wood" onClick={x.vuelve}>
        <Icon name="home" size={14} /> {t('visitas.barra.vuelve')}
      </button>
    </header>
  );
}

const ICONO = { saluda: 'mano', brinda: 'jarra', rie: 'risa' } as const;
/** Lo que se tarda en poder hacer otro gesto (ms): algo más que lo que dura y que el tope del puente. */
const DURA_GESTO = 2500;

export type HojaVisita = 'propina' | 'firma' | null;

/** Abajo: lo que se puede hacer. */
export function BotonesVisita({
  x,
  hoja,
  onHoja,
  onHeroe,
  onGesto,
}: {
  x: EnVisita;
  hoja: HojaVisita;
  onHoja: (h: HojaVisita) => void;
  onHeroe: () => void;
  onGesto: (g: GestoVisita) => void;
}) {
  const { v } = x;
  /** Haciendo uno: hasta que acabe, no hay otro. */
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => {
    if (!ocupado) return;
    const id = setTimeout(() => setOcupado(false), DURA_GESTO);
    return () => clearTimeout(id);
  }, [ocupado]);
  if (!v || !x.otra) return <nav class="tabs visita-pie" />;
  const abre = (h: HojaVisita) => {
    audio.play('open', 0.6);
    onHoja(hoja === h ? null : h);
  };
  return (
    <nav class="tabs visita-pie">
      <div class="visita-gestos" role="group" aria-label={t('visitas.gesto.titulo')}>
        {GESTOS.map((g) => (
          <button
            key={g}
            class="btn btn-wood"
            disabled={ocupado}
            onClick={() => {
              setOcupado(true);
              onGesto(g);
            }}
          >
            <Icon name={ICONO[g]} size={14} /> <span>{t(`visitas.gesto.${g}`)}</span>
          </button>
        ))}
      </div>
      <button class={`btn ${v.propina ? 'btn-gold' : 'btn-wood'}`} onClick={() => abre('propina')}>
        <Icon name="coin" size={14} /> {t('visitas.propina.boton')}
      </button>
      <button class="btn btn-wood" onClick={() => abre('firma')}>
        <Icon name="historia" size={14} /> {t('visitas.firma.boton')}
      </button>
      <button class="btn btn-wood" onClick={onHeroe}>
        <Icon name="heroe" size={14} /> <span>{v.heroe.nombre.split(' ')[0]}</span>
      </button>
    </nav>
  );
}

/** Por qué no se le puede dejar nada (o nada, si se puede). */
function sinPolea(game: GameState, v: Visita): string {
  if (palomarDe(game).nivel < DEJA_DESDE) return t('visitas.sin_polea.tuya', { n: DEJA_DESDE });
  return v.nivel < DEJA_DESDE ? t('visitas.sin_polea.suya', { amigo: v.amigo.nombre }) : '';
}

/** Dejar propina o firmar. `onDeja`: con lo que se ha mandado. */
export function HojaDeVisita({
  game,
  x,
  hoja,
  onDeja,
  onClose,
}: {
  game: GameState;
  x: EnVisita;
  hoja: 'propina' | 'firma';
  onDeja: (propina: number) => void;
  onClose: () => void;
}) {
  const [n, setN] = useState<number>(VISITA_PROPINAS[1]);
  const [frase, setFrase] = useState<FraseId | null>(null);
  /** Mandado: a esperar a que conteste el puente. */
  const [va, setVa] = useState(false);
  const { v, otra } = x;
  if (!v || !otra) return null;
  const amigo = v.amigo.nombre;
  const puede = v[hoja];
  const no = sinPolea(game, v) || (puede ? '' : t(`visitas.${hoja}.hoy`));
  return (
    <Panel title={t(`visitas.${hoja}.titulo`)} variant="cork" half onClose={onClose}>
      <div class="palomar">
        <p>{no || t(`visitas.${hoja}.que`, { amigo })}</p>
        {!no && hoja === 'propina' && (
          <>
            <div class="visita-monedas" role="radiogroup" aria-label={t('visitas.propina.cuanto')}>
              {VISITA_PROPINAS.map((m) => (
                <button
                  key={m}
                  role="radio"
                  aria-checked={m === n}
                  class={`btn ${m === n ? 'btn-gold' : 'btn-wood'}`}
                  disabled={game.gold < m}
                  onClick={() => {
                    audio.play('select', 0.5);
                    setN(m);
                  }}
                >
                  <Icon name="coin" size={16} />
                  <b>{m}</b>
                </button>
              ))}
            </div>
            <button
              class="btn btn-gold"
              disabled={va || game.gold < n}
              onClick={() => {
                if (!visitas.propina(n)) return;
                setVa(true);
                onDeja(n);
              }}
            >
              {t(game.gold < n ? 'visitas.propina.sin_oro' : 'visitas.propina.deja', { n })}
            </button>
          </>
        )}
        {!no && hoja === 'firma' && (
          <>
            <div class="visita-frases" role="radiogroup" aria-label={t('visitas.firma.elige')}>
              {frasesPara(otra.modelo).map((f) => (
                <button
                  key={f}
                  role="radio"
                  aria-checked={f === frase}
                  class={`btn ${f === frase ? 'btn-gold' : 'btn-wood'}`}
                  onClick={() => {
                    audio.play('select', 0.5);
                    setFrase(f);
                  }}
                >
                  {t(`visitas.frase.${f}`)}
                </button>
              ))}
            </div>
            <div class="palomar-pie">
              <button
                class="btn btn-gold"
                disabled={!frase || va}
                onClick={() => frase && visitas.firma(frase) && setVa(true)}
              >
                <Icon name="lapiz" size={14} /> {t('visitas.firma.firma')}
              </button>
            </div>
          </>
        )}
      </div>
    </Panel>
  );
}

// ---------- Fichas y nombres ----------

/** Una tarjeta corta sobre la escena. */
export function Tarjeta({
  titulo,
  cara,
  children,
  accion,
  onClose,
  cierra = t('visitas.ficha.cierra'),
}: {
  titulo: string;
  cara?: ComponentChildren;
  children: ComponentChildren;
  accion?: ComponentChildren;
  onClose: () => void;
  cierra?: string;
}) {
  return (
    <div class="visita-carta" role="status">
      {cara}
      <div>
        <h3>{titulo}</h3>
        {children}
      </div>
      {accion}
      <button class="btn-icon" aria-label={cierra} onClick={onClose}>
        <Icon name="close" size={12} />
      </button>
    </div>
  );
}

/** Lo que se ha tocado: una sala (`sala:…`), la torre (`palomar`) o alguien (`heroe:…`). */
export function FichaVisita({
  game,
  x,
  que,
  onClose,
}: {
  game: GameState;
  x: EnVisita;
  que: string;
  onClose: () => void;
}) {
  const { otra, v } = x;
  if (!otra || !v) return null;
  const [k, id = ''] = que.split(/:(.*)/s);
  if (k === 'heroe') {
    const suyo = id === VISITANTE ? visitanteEnEscena(v.heroe, id) : null;
    const g = suyo
      ? { nombre: suyo.name, que: suyo.title ?? '', look: suyo.look }
      : otra.gente.get(id);
    if (!g) return null;
    const nivel = 'nivel' in g ? g.nivel : undefined;
    return (
      <Tarjeta
        titulo={g.nombre}
        cara={<Portrait look={g.look} scale={1} alive={false} />}
        onClose={onClose}
      >
        {g.que && <p>{nivel ? t('visitas.ficha.heroe', { clase: g.que, nivel }) : g.que}</p>}
      </Tarjeta>
    );
  }
  const torre = k === 'palomar';
  const sala = otra.modelo.building.rooms.find((r) => r.id === id);
  if (!torre && !sala) return null;
  const suyo = torre ? (otra.modelo.palomar?.nivel ?? 0) : sala!.level;
  const mias = torre
    ? [palomarDe(game).nivel]
    : game.building.rooms.filter((r) => r.type === sala!.type).map((r) => r.level);
  const conNivel = torre || roomMax(sala!.type) > 1;
  return (
    <Tarjeta titulo={torre ? t('palomar.nombre') : ROOMS[sala!.type].name} onClose={onClose}>
      {conNivel && (
        <p>
          {suyo ? t('visitas.ficha.nivel', { n: suyo }) : t('visitas.ficha.ruina')}{' '}
          {mias.length
            ? t('visitas.ficha.tuya', { n: Math.max(...mias) })
            : t('visitas.ficha.no_tienes')}
        </p>
      )}
      {sala?.type === 'tesoro' && <p>{t('visitas.ficha.tesoro')}</p>}
    </Tarjeta>
  );
}

/** Dónde está cada etiqueta: si dos coinciden, la que llegó después va encima. */
const puestas = new Map<string, { x: number; y: number; w: number; h: number }>();
function sinPisar(id: string, x: number, y0: number, w: number, h: number): number {
  let y = y0;
  for (const [otra, r] of puestas) {
    if (otra === id) break;
    if (Math.abs(r.x - x) < (r.w + w) / 2 + 2 && y > r.y - r.h - 2 && y - h < r.y + 2)
      y = r.y - r.h - 4;
  }
  puestas.set(id, { x, y, w, h });
  return y;
}

/** De quién es el que está de visita, encima de él. */
export function Etiqueta({
  scene,
  id,
  nombre,
  de,
  escudo,
  color,
}: {
  scene: Escena;
  id: string;
  /** El apodo de quien juega y, debajo, su héroe. */
  nombre: string;
  de: string;
  escudo?: readonly [string, string];
  /** El de su contorno. */
  color?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const sigue = () => {
      const el = ref.current;
      const s = scene.current;
      const p = s?.heroPosition(id);
      if (el && el.hidden === !!p) el.hidden = !p;
      if (!p) puestas.delete(id);
      else if (el && s) {
        const { x, y: cabeza } = s.screenOf(p.x, p.y);
        const y = sinPisar(id, x, cabeza - s.bocadillo(id), el.offsetWidth, el.offsetHeight);
        el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
      }
      raf = requestAnimationFrame(sigue);
    };
    sigue();
    return () => {
      cancelAnimationFrame(raf);
      puestas.delete(id);
    };
  }, [id]);
  return (
    <div
      class="visita-nombre"
      ref={ref}
      hidden
      aria-hidden="true"
      style={color ? `--suyo: ${color}` : undefined}
    >
      {escudo && <Escudo escudo={escudo} />}
      <span>
        {nombre}
        <small>{de}</small>
      </span>
    </div>
  );
}

/** Lo que se dice al volver, si le ha sentado bien (una vez al día). */
export const textoVuelta = (h: Hero, v: Visita): string =>
  t('visitas.vuelta', { sexo: h.sex, heroe: h.name, amigo: v.amigo.nombre, n: VISITA_MORAL });
