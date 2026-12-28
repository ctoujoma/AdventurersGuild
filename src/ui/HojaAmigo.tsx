/**
 * La hoja de un amigo en El Palomar: cómo está, retarle, el cara a cara (con la mesa: el marcador, los
 * últimos duelos, su MVP y su mejor sanador) y sus cifras del mes (con la posta).
 */
import { useEffect, useState } from 'preact/hooks';
import type { Respuesta } from '../../puente/tablon';
import { gradoMsg } from '../core/balance';
import type { GameState, Hero } from '../core/model';
import { palomarDe } from '../core/palomar';
import { CUALES } from '../core/temporada';
import { CLASS_NAMES } from '../data/labels';
import { carasACara, mvpDe, rachaDe, sanadorDe, type Cara, type Gesta } from '../duelo/caraACara';
import { Escudo } from '../duelo/Tablon';
import { amigos, type Amigo } from '../platform/amigos';
import { miraTablon } from '../platform/tablon';
import { currentLang, t, tx } from '../textos';
import { nidoDe } from '../world/rooms/palomar/nidos';
import { BufferImage } from './BufferImage';
import { Portrait } from './Portrait';
import { Reta } from './RetoPendiente';
import { lookOf } from './view';
import { Visitar } from './Visita';

const cifra = (n: number) => new Intl.NumberFormat(currentLang()).format(n);

/** «hoy», «ayer», «hace 3 días». */
const cuando = (ms: number) =>
  new Intl.RelativeTimeFormat(currentLang(), { numeric: 'auto' }).format(
    -Math.max(0, Math.floor((Date.now() - ms) / 86_400_000)),
    'day',
  );

export function HojaAmigo({
  game,
  amigo: a,
  onReta,
  onVisita,
}: {
  game: GameState;
  amigo: Amigo;
  onReta: () => void;
  onVisita: (h: Hero) => void;
}) {
  const { nivel } = palomarDe(game);
  const [seguro, setSeguro] = useState(false);
  const esta = amigos.aqui.has(a.id);
  const cara = carasACara()[a.id];
  return (
    <>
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
      <Visitar game={game} amigo={a} onVisita={onVisita} />
      <Reta amigo={a} onReta={onReta} />
      {nivel >= 3 ? (
        <CaraACara cara={cara} />
      ) : (
        <p class="room-desc">{t('palomar.hoja.con_mesa')}</p>
      )}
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

function CaraACara({ cara: c }: { cara: Cara | undefined }) {
  if (!c)
    return (
      <section>
        <h3>{t('palomar.mesa.caras')}</h3>
        <p>{t('palomar.hoja.nada')}</p>
      </section>
    );
  const racha = rachaDe(c);
  const [mvp, sana, mio] = [mvpDe(c.el), sanadorDe(c.el), mvpDe(c.yo)];
  return (
    <>
      <section>
        <h3>
          {t('palomar.mesa.caras')}
          <small>{t('palomar.hoja.duelos', { n: c.g + c.p + c.e })}</small>
        </h3>
        <p class="palomar-marcador">
          <b class="palomar-cara">{t('palomar.mesa.cara', { g: c.g, p: c.p })}</b>
          <span>
            {t('palomar.mesa.va', { va: c.g > c.p ? 'gana' : c.g < c.p ? 'pierde' : 'igual' })}
            {Math.abs(racha) > 1 && (
              <small>
                {t('palomar.hoja.racha', { va: racha > 0 ? 'gana' : 'pierde', n: Math.abs(racha) })}
              </small>
            )}
          </span>
        </p>
        {c.ult.length > 0 && (
          <div class="palomar-ult">
            <ol aria-label={t('palomar.hoja.ultimos')}>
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
            <small>{t('palomar.hoja.ultimo', { cuando: cuando(c.t) })}</small>
          </div>
        )}
      </section>
      <section>
        <h3>{t('palomar.hoja.heroes')}</h3>
        {!mvp && !sana && !mio && <p>{t('palomar.hoja.sin_heroes')}</p>}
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
      </section>
    </>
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
    <section>
      <h3>
        {t('palomar.hoja.mes')}
        {f && <small>{tx(gradoMsg(f.grado))}</small>}
      </h3>
      {f ? (
        <div class="chips">
          {CUALES.map((c) => (
            <span key={c} class="chip">
              {t(`tablon.cifras.${c}`)} <b>{cifra(f.cifras[c])}</b>
            </span>
          ))}
        </div>
      ) : (
        <p role="status">
          {t(!res ? 'tablon.trayendo' : res === 'mal' ? 'tablon.fallo' : 'palomar.hoja.mes_nada')}
        </p>
      )}
    </section>
  );
}
