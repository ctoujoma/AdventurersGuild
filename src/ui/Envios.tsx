/**
 * Lo que dejan las visitas (`docs/palomar.md`): el aviso de que alguien ha entrado en su taberna, con
 * invitarle a una jarra, y la pestaña «Cesta» de El Palomar: lo que sube la polea (también los regalos
 * que mandan sin venir) y el libro.
 */
import { useEffect, useState } from 'preact/hooks';
import type { Dentro } from '../../puente/visitas';
import { audio } from '../audio/audio';
import type { Action } from '../core/game';
import type { GameState } from '../core/model';
import { cabePropina } from '../core/visita';
import { esFrase } from '../data/frases';
import { Escudo } from '../duelo/Tablon';
import { amigos } from '../platform/amigos';
import {
  espera,
  sinAbrir,
  visitas,
  type Apunte,
  type EnCasa,
  type Paquete,
} from '../platform/visitas';
import { t } from '../textos';
import type { SceneModel } from '../world/scene';
import { Bloque } from './Bloque';
import { halosDe } from './halo';
import { Icon } from './icons';
import { Portrait } from './Portrait';
import { Llegado, nombreRegalo } from './Regalo';
import { VISITANTE, visitanteEnEscena } from './retrato';
import { Etiqueta, Tarjeta, cuandoFue, useVisitas } from './Visita';
import type { GameScene } from './SceneView';

/** El héroe de un amigo que está de visita, en la escena. */
export const idVisita = (x: Dentro) => `${VISITANTE}:${x.id}`;
export const esVisita = (id: string) => id.startsWith(`${VISITANTE}:`);

/** Los que se ven de visita a la vez, como mucho. */
const MAX_VISITAS = 8;

const escudoDe = (x: Dentro) => x.cara?.escudo ?? amigos.lista.find((a) => a.id === x.id)?.escudo;
let halos: ReadonlyMap<string, string> = new Map();
/** El color de cada uno, mientras están. */
function ponHalos(dentro: readonly Dentro[]): ReadonlyMap<string, string> {
  const gente = dentro.map((x) => ({ id: x.id, escudo: escudoDe(x) }));
  return (halos = halosDe(gente, halos));
}

/** Los de visita, en la taberna: cada uno con su color y yendo a lo que mira. */
export function conVisitas(m: SceneModel, dentro: readonly EnCasa[]): SceneModel {
  const color = ponHalos(dentro);
  const vienen = dentro.slice(0, MAX_VISITAS).flatMap((x) => {
    const h = visitanteEnEscena(x.heroe, idVisita(x));
    return h ? [{ ...h, halo: color.get(x.id), mira: x.va }] : [];
  });
  return vienen.length ? { ...m, heroes: [...vienen, ...m.heroes] } : m;
}

/** Cómo le llama en su lista. */
export const nombreDe = (x: { id: string; nombre: string }) =>
  amigos.lista.find((a) => a.id === x.id)?.nombre ?? x.nombre;

/** Lo que tarda en irse solo el aviso (ms). */
const DURA = 15_000;

/**
 * Quién está de visita: su nombre encima y, al llegar (o al tocarlo, `mira`), la tarjeta con «Invitar».
 * `quieto`: con algo abierto delante, solo el nombre.
 */
export function AvisoVisita({
  game,
  scene,
  mira,
  quieto,
  onMira,
}: {
  game: GameState;
  scene: { current: GameScene | null };
  mira: string;
  quieto: boolean;
  onMira: (id: string) => void;
}) {
  useVisitas();
  /** A quiénes ya se ha invitado en esta visita. */
  const [ya, setYa] = useState<readonly string[]>([]);
  const { dentro } = visitas;
  const x = dentro.find((d) => idVisita(d) === mira);
  useEffect(() => {
    if (!mira || quieto) return;
    const id = setTimeout(() => onMira(''), DURA);
    return () => clearTimeout(id);
  }, [mira, quieto]);
  useEffect(() => {
    setYa((l) => (l.length ? l.filter((id) => dentro.some((d) => d.id === id)) : l));
  }, [dentro]);
  const look = x && visitanteEnEscena(x.heroe, '')?.look;
  return (
    <>
      {dentro.map((d) => (
        <Etiqueta
          key={d.id}
          scene={scene}
          id={idVisita(d)}
          nombre={nombreDe(d)}
          de={d.heroe.nombre}
          escudo={escudoDe(d)}
          color={halos.get(d.id)}
        />
      ))}
      {x && look && !quieto && (
        <Tarjeta
          titulo={t('visitas.llega.titulo', { amigo: nombreDe(x) })}
          cara={<Portrait look={look} scale={1} alive={false} />}
          cierra={t('visitas.llega.cierra')}
          onClose={() => onMira('')}
          accion={
            !ya.includes(x.id) && (
              <button
                class="btn btn-gold"
                disabled={game.beer < 1}
                aria-label={t('visitas.llega.invita_que', { heroe: x.heroe.nombre })}
                onClick={() => {
                  visitas.invita(x.id);
                  setYa([...ya, x.id]);
                }}
              >
                <Icon name="jarra" size={14} /> {t('visitas.llega.invita')}
              </button>
            )
          }
        >
          <p>
            {t(
              game.beer < 1 && !ya.includes(x.id)
                ? 'visitas.llega.sin_jarras'
                : 'visitas.llega.que',
              { heroe: x.heroe.nombre },
            )}
          </p>
        </Tarjeta>
      )}
    </>
  );
}

// ---------- La pestaña ----------

/** Lo de una misma visita, junto. */
interface Grupo {
  clave: string;
  t: number;
  de: Apunte;
  cosas: Apunte[];
}
function agrupa(l: readonly Apunte[]): Grupo[] {
  const out: Grupo[] = [];
  for (const x of l) {
    const clave = `${x.id}|${x.heroe}|${new Date(x.t).toDateString()}`;
    const g = out.find((y) => y.clave === clave);
    if (g) g.cosas.unshift(x);
    else out.push({ clave, t: x.t, de: x, cosas: [x] });
  }
  return out;
}

const dice = (x: Apunte): string =>
  x.k === 'vino'
    ? t('visitas.envios.vino', { heroe: x.heroe })
    : x.k === 'propina'
      ? t('visitas.envios.propina', { n: x.n })
      : x.k === 'regalo'
        ? t('visitas.envios.regalo', { que: nombreRegalo(x.r) })
        : x.k === 'gracias'
          ? t('visitas.envios.gracias', { que: x.que })
          : esFrase(x.frase)
            ? `«${t(`visitas.frase.${x.frase}`)}»`
            : '';

function Fila({ g, solo }: { g: Grupo; solo?: 'firma' }) {
  const escudo = amigos.lista.find((a) => a.id === g.de.id)?.escudo;
  const cosas = g.cosas.filter((x) => !solo || x.k === solo);
  return (
    <li>
      {escudo ? <Escudo escudo={escudo} scale={1} /> : <Icon name="home" size={18} />}
      <span>
        <b>{nombreDe(g.de)}</b>
        <span>{cosas.map(dice).filter(Boolean).join(' ')}</span>
      </span>
      <small>{cuandoFue(g.t)}</small>
    </li>
  );
}

/** Lo que se enseña del libro de primeras. */
const POCAS = 5;

export function Envios({
  game,
  onAct,
  onAbre,
  sinLibro,
}: {
  game: GameState;
  onAct: (a: Action) => void;
  onAbre: (x: Paquete) => void;
  /** El libro va en su ventana (PC). */
  sinLibro?: boolean;
}) {
  useVisitas();
  // Lo que había sin leer al abrir se queda a la vista en la cesta.
  const [nuevas] = useState(() => new Set(visitas.libro.filter((x) => !x.visto).map((x) => x.t)));
  const { libro, porVer } = visitas;
  useEffect(() => {
    for (const x of libro) if (!x.visto) nuevas.add(x.t);
    visitas.visto();
  }, [porVer]);
  const propinas = libro.flatMap((x) => (x.k === 'propina' && !x.cobrada ? [x] : []));
  // Los regalos, arriba y por orden de llegada; ya abiertos, con lo demás.
  const regalos = libro.filter(sinAbrir).reverse();
  const cesta = agrupa(
    libro.filter((x) => !sinAbrir(x) && (!x.visto || nuevas.has(x.t) || espera(x))),
  );
  // Las que caben, de una en una (si no caben todas, las demás se quedan).
  let oro = 0;
  const caben = propinas.filter((x) => {
    const cabe = cabePropina(game, oro + x.n);
    if (cabe) oro += x.n;
    return cabe;
  });
  return (
    <>
      {regalos.map((x) => (
        <Llegado key={`${x.id}${x.t}`} game={game} x={x} onAbre={onAbre} />
      ))}
      <Bloque icono="cofre" titulo={t('visitas.envios.cesta')}>
        {cesta.length ? (
          <ul class="envios">
            {cesta.map((g) => (
              <Fila key={g.clave} g={g} />
            ))}
          </ul>
        ) : (
          <small>{t('visitas.envios.nada')}</small>
        )}
        {propinas.length > 0 &&
          (caben.length ? (
            <button
              class="btn btn-gold"
              onClick={() => {
                for (const x of caben) {
                  visitas.cobra(x);
                  onAct({ type: 'visitaRecoge', n: x.n });
                }
                audio.play('coin');
              }}
            >
              <Icon name="coin" size={14} /> {t('visitas.envios.recoge', { n: oro })}
            </button>
          ) : (
            <p class="palomar-aviso">{t('visitas.envios.no_cabe')}</p>
          ))}
      </Bloque>
      {!sinLibro && <LibroVisitas />}
    </>
  );
}

/** El libro de visitas: lo que han firmado en la taberna. */
export function LibroVisitas() {
  useVisitas();
  const [todo, setTodo] = useState(false);
  const firmas = visitas.libro.filter((x) => x.k === 'firma');
  return (
    <Bloque icono="libro" titulo={t('visitas.envios.libro')}>
      <small>
        {firmas.length
          ? t('visitas.envios.firmas', {
              n: firmas.length,
              amigos: new Set(firmas.map((x) => x.id)).size,
            })
          : t('visitas.envios.sin_firmas')}
      </small>
      {firmas.length > 0 && (
        <ul class="envios">
          {agrupa(firmas)
            .slice(0, todo ? undefined : POCAS)
            .map((g) => (
              <Fila key={g.clave} g={g} solo="firma" />
            ))}
        </ul>
      )}
      {!todo && agrupa(firmas).length > POCAS && (
        <button class="linklike" onClick={() => setTodo(true)}>
          {t('visitas.envios.todo')}
        </button>
      )}
    </Bloque>
  );
}
