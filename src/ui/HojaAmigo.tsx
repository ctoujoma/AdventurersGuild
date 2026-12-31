/**
 * La hoja de un amigo en El Palomar: cómo está y un bloque por cosa que se puede hacer (visitar su taberna,
 * mandarle un regalo, ir juntos de expedición, el duelo en directo con su marcador y practicar contra su grupo): a la izquierda, lo suyo; a la derecha, su botón.
 * Siempre en el mismo orden, y en dorado solo lo que se puede jugar ahora. Debajo, quién destaca y su mes.
 */
import { useEffect, useState } from 'preact/hooks';
import type { Respuesta } from '../../puente/tablon';
import { DEJA_DESDE } from '../../puente/visitas';
import { gradoMsg } from '../core/balance';
import type { GameState, Hero } from '../core/model';
import { palomarDe } from '../core/palomar';
import { CUALES } from '../core/temporada';
import { CLASS_NAMES } from '../data/labels';
import { carasACara, mvpDe, sanadorDe, type Cara, type Gesta } from '../duelo/caraACara';
import type { Pide } from '../duelo/DueloApp';
import { Escudo } from '../duelo/Tablon';
import { amigos, type Amigo } from '../platform/amigos';
import { tardes } from '../platform/tardes';
import { miraTablon } from '../platform/tablon';
import { currentLang, t, tx } from '../textos';
import { nidoDe } from '../world/rooms/palomar/nidos';
import { Bloque } from './Bloque';
import { BufferImage } from './BufferImage';
import { BloqueJuntos, type Abre } from './Juntos';
import { Portrait } from './Portrait';
import { Practicar } from './Practicar';
import { Reta } from './RetoPendiente';
import { Regala } from './Regalo';
import { lookOf } from './view';
import { Visitar } from './Visita';

const cifra = (n: number) => new Intl.NumberFormat(currentLang()).format(n);

interface Props {
  game: GameState;
  amigo: Amigo;
  onDuelo: (p: Pide) => void;
  onVisita: (h: Hero) => void;
  onJuntos: (a: Abre) => void;
}

/** Entera, de arriba abajo (el panel de siempre). En PC, sus dos partes van cada una en su ventana. */
export function HojaAmigo(p: Props) {
  return (
    <>
      <QuienEs amigo={p.amigo} />
      <QueHacer {...p} />
      <LoSuyo game={p.game} amigo={p.amigo} />
    </>
  );
}

/** Su paloma, su taberna y si está. */
export function QuienEs({ amigo: a }: { amigo: Amigo }) {
  const esta = amigos.aqui.has(a.id);
  return (
    <div class="palomar-quien">
      <BufferImage buf={nidoDe(a, esta, !!amigos.pendiente(a.id))} scale={4} />
      <div>
        {a.casa && <b>{a.casa}</b>}
        <span class={esta ? 'is-aqui' : ''} role="status">
          {!amigos.dentro
            ? t('duelo.amigos.mirando')
            : t(esta ? 'duelo.amigos.esta' : 'duelo.amigos.no_esta')}
        </span>
      </div>
      {a.escudo && <Escudo escudo={a.escudo} scale={2} />}
    </div>
  );
}

/** Un bloque por cosa que se puede hacer con él. */
export function QueHacer({ game, amigo: a, onDuelo, onVisita, onJuntos }: Props) {
  const { nivel } = palomarDe(game);
  const esta = amigos.aqui.has(a.id);
  /** Le ha retado y no le dio tiempo a contestar: se dice esta vez. */
  const [tarde] = useState(() => !!tardes.una('reto', a.id) && !amigos.pendiente(a.id));
  useEffect(() => tardes.quita('reto', a.id), [a.id]);
  return (
    <>
      <Visitar game={game} amigo={a} onVisita={onVisita} />
      {nivel >= DEJA_DESDE && <Regala game={game} amigo={a} />}
      <BloqueJuntos game={game} amigo={a} onAbre={onJuntos} />
      <Bloque icono="espadas" titulo={t('palomar.hoja.duelo')}>
        {tarde && <p class="palomar-nov">{t('palomar.hoja.tarde', { esta })}</p>}
        <Reta amigo={a} onReta={() => onDuelo({ que: 'reta', amigo: a })} />
        {nivel >= 3 && (
          <>
            <hr />
            <Marcador cara={carasACara()[a.id]} />
          </>
        )}
      </Bloque>
      <Practicar amigo={a} puede={nivel >= 3 && !esta} onDuelo={onDuelo} />
      {nivel < 3 && <p class="room-desc">{t('palomar.hoja.con_mesa')}</p>}
    </>
  );
}

/** Quién destaca en vuestros duelos, su mes y quitarlo. */
export function LoSuyo({ game, amigo: a }: { game: GameState; amigo: Amigo }) {
  const { nivel } = palomarDe(game);
  const [seguro, setSeguro] = useState(false);
  const cara = carasACara()[a.id];
  return (
    <>
      {nivel >= 3 && cara && <Destacan cara={cara} />}
      {nivel >= 2 && <Mes game={game} id={a.id} />}
      <div class="palomar-quita">
        <button
          class="linklike"
          onBlur={() => setSeguro(false)}
          onClick={() => (seguro ? amigos.quita(a.id) : setSeguro(true))}
        >
          {seguro ? t('palomar.hoja.quita_seguro', { nombre: a.nombre }) : t('palomar.hoja.quita')}
        </button>
        {seguro && <small>{t('palomar.hoja.quita_que')}</small>}
      </div>
    </>
  );
}

/** El marcador de vuestros duelos y cómo acabaron los últimos. */
function Marcador({ cara: c }: { cara: Cara | undefined }) {
  if (!c) return <small>{t('palomar.hoja.nada')}</small>;
  return (
    <div class="palomar-lado">
      <b
        class="palomar-cara"
        title={t('palomar.mesa.va', { va: c.g > c.p ? 'gana' : c.g < c.p ? 'pierde' : 'igual' })}
      >
        {t('palomar.mesa.cara', { g: c.g, p: c.p })}
      </b>
      <ol class="palomar-ult" aria-label={t('palomar.hoja.ultimos')}>
        {c.ult.map((como, i) => (
          <li
            key={i}
            class={`is-${como}`}
            aria-label={t('palomar.hoja.como', { como })}
            title={t('palomar.hoja.como', { como })}
          >
            {t('palomar.hoja.letra', { como })}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Quién destaca en vuestros duelos: su MVP, quién cura más de su grupo y tu MVP. */
function Destacan({ cara: c }: { cara: Cara }) {
  const [mvp, sana, mio] = [mvpDe(c.el), sanadorDe(c.el), mvpDe(c.yo)];
  if (!mvp && !sana && !mio) return null;
  return (
    <Bloque icono="star" titulo={t('palomar.hoja.heroes')}>
      <ul class="palomar-heroe">
        {mvp && (
          <Destaca
            h={mvp}
            de={t('palomar.hoja.mvp')}
            que={t('palomar.hoja.mvp_que', { mvp: mvp.mvp, n: mvp.n })}
          />
        )}
        {sana && (
          <Destaca
            h={sana}
            de={t('palomar.hoja.sanador', { sexo: sana.sex })}
            que={t('palomar.hoja.sanador_que', { cura: cifra(sana.cura) })}
          />
        )}
        {mio && (
          <Destaca
            h={mio}
            de={t('palomar.hoja.tuyo')}
            que={t('palomar.hoja.mvp_que', { mvp: mio.mvp, n: mio.n })}
          />
        )}
      </ul>
    </Bloque>
  );
}

/** Un héroe que destaca: su cara, por qué y lo que ha hecho. */
function Destaca({ h, de, que }: { h: Gesta; de: string; que: string }) {
  return (
    <li>
      <Portrait look={lookOf(h as Gesta & Hero)} scale={1} alive={false} />
      <span>
        <small class="palomar-de">{de}</small>
        <b>{h.name}</b>
        <small>
          {CLASS_NAMES[h.cls][h.sex]} · {que}
        </small>
        <small>
          {t('palomar.hoja.hizo', { quita: cifra(h.quita), tumba: h.tumba, hay: h.tumba > 0 })}
        </small>
      </span>
    </li>
  );
}

/** Lo que lleva este mes, si lo comparte (`platform/tablon.ts`). */
function Mes({ game, id }: { game: GameState; id: string }) {
  const [res, setRes] = useState<Respuesta | 'mal' | null>(null);
  useEffect(() => {
    let vale = true;
    setRes(null);
    miraTablon(game, 'fama').then(
      (r) => vale && setRes(r),
      () => vale && setRes('mal'),
    );
    return () => void (vale = false);
    // (La partida va cambiando sola: vale la de ahora.)
  }, [id]);
  const f = res && res !== 'mal' ? res.amigos.find((x) => x.id === id) : undefined;
  return (
    <Bloque icono="trofeo" titulo={t('palomar.hoja.mes')} nota={f && tx(gradoMsg(f.grado))}>
      {f ? (
        <div class="chips">
          {CUALES.map((c) => (
            <span key={c} class="chip">
              {t(`tablon.cifras.${c}`)} <b>{cifra(f.cifras[c])}</b>
            </span>
          ))}
        </div>
      ) : (
        <small role="status">
          {t(!res ? 'tablon.trayendo' : res === 'mal' ? 'tablon.fallo' : 'palomar.hoja.mes_nada')}
        </small>
      )}
    </Bloque>
  );
}
