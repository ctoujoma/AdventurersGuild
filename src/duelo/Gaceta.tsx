/**
 * La gaceta, en la posta de El Palomar (encima del tablón): lo más sonado de cada amigo, un número al día.
 * La trae Carbón: sin él, se ofrece traerlo. Contar lo propio (y con ello brindar) se acepta aparte.
 */
import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import { audio } from '../audio/audio';
import { RAVEN_F, ravenStrip } from '../art/pets';
import type { ClaseHecho } from '../core/gaceta';
import { customOf } from '../core/custom';
import type { Action } from '../core/game';
import type { GameState } from '../core/model';
import { RAVEN_PRICE } from '../data/custom';
import { amigos } from '../platform/amigos';
import {
  brinda,
  brindanPor,
  cuentaBrindis,
  lee,
  misNoticias,
  numeros,
  oyeGaceta,
  type Linea,
  type Numero,
} from '../platform/gaceta';
import {
  callaGaceta,
  guardaPreferencias,
  mandaTablon,
  miraGaceta,
  preferencias,
} from '../platform/tablon';
import { currentLang, list, t } from '../textos';
import { BufferImage } from '../ui/BufferImage';
import { Icon, type IconName } from '../ui/icons';
import { cuenta, porLoDe, seCuenta } from './noticias';

const ICONO: Record<ClaseHecho, IconName> = {
  copa: 'trofeo',
  historia: 'libro',
  jefe: 'calavera',
  rango: 'banderin',
  legendario: 'star',
  caido: 'vela',
  duelos: 'espadas',
  asalto: 'escudo',
  expedicion: 'pasos',
};

/** Vuelve a pintar cuando llega, se lee o se brinda. */
export function useGaceta(): void {
  const [, pinta] = useReducer((n: number) => n + 1, 0);
  useEffect(() => oyeGaceta(() => pinta(0)), []);
}

function Carbon() {
  const buf = useMemo(() => {
    const s = ravenStrip();
    return s.img.crop(RAVEN_F.perch * s.w, 0, s.w, s.h);
  }, []);
  return <BufferImage buf={buf} scale={3} class="gaceta-carbon" />;
}

export function Gaceta({
  game,
  onAct,
  onCuenta,
}: {
  game: GameState;
  onAct: (a: Action) => void;
  /** Ha cambiado lo que se manda (el tablón lo enseña). */
  onCuenta: () => void;
}) {
  useGaceta();
  const [mal, setMal] = useState(false);
  // Al abrir, los brindis al día (sin red, los últimos que se supieron).
  useEffect(() => {
    if (customOf(game).raven && amigos.lista.length)
      void miraGaceta(game).then(cuentaBrindis, () => {});
  }, []);
  const si = preferencias().cuenta;
  const acepta = () => {
    guardaPreferencias({ ...preferencias(), cuenta: true, sale: true });
    onCuenta();
    void mandaTablon(game, true);
  };
  const deja = () =>
    callaGaceta().then(
      () => setMal(false),
      () => setMal(true),
    );

  if (!customOf(game).raven) {
    const faltan = RAVEN_PRICE - game.gold;
    return (
      <section class="gaceta-falta">
        <Carbon />
        <div>
          <h3>{t('gaceta.titulo')}</h3>
          <p>{t('gaceta.falta.que')}</p>
          <button
            class="btn btn-gold"
            disabled={faltan > 0}
            aria-label={t('gaceta.falta.por', { coste: RAVEN_PRICE })}
            onClick={() => {
              audio.play('coin');
              onAct({ type: 'buyRaven' });
            }}
          >
            {t('gaceta.falta.trae')} <Icon name="coin" size={12} /> {RAVEN_PRICE}
          </button>
          {faltan > 0 && <small>{t('gaceta.falta.pobre', { n: faltan })}</small>}
        </div>
      </section>
    );
  }
  const hay = numeros();
  return (
    <>
      {hay.length ? (
        <Pliego hay={hay} brindo={si} onBrinda={() => void mandaTablon(game, true)} />
      ) : (
        <section class="gaceta-falta">
          <Carbon />
          <div>
            <h3>{t('gaceta.titulo')}</h3>
            <p>{t(amigos.lista.length ? 'gaceta.vacia' : 'gaceta.sin_amigos')}</p>
          </div>
        </section>
      )}
      {!si ? (
        amigos.lista.length > 0 && (
          <section class="palomar-aviso">
            <h3>{t('gaceta.tuyo.titulo')}</h3>
            <p>{t('gaceta.tuyo.que')}</p>
            <button class="btn btn-gold" onClick={acepta}>
              {t('gaceta.tuyo.si')}
            </button>
          </section>
        )
      ) : (
        <section class="gaceta-mio">
          <h3>{t('gaceta.tuyo.leen')}</h3>
          <Mias game={game} />
          <p>
            <button class="linklike" onClick={() => void deja()}>
              {t('gaceta.tuyo.deja')}
            </button>
            {mal && <span role="status"> {t('tablon.fallo')}</span>}
          </p>
        </section>
      )}
    </>
  );
}

/** Lo tuyo, como lo leen tus amigos, con los brindis que lleva. */
function Mias({ game }: { game: GameState }) {
  const mias = misNoticias(game).filter(seCuenta);
  if (!mias.length) return <p>{t('gaceta.tuyo.nada')}</p>;
  return (
    <ul>
      {mias.map((x) => {
        const van = brindanPor(x);
        return (
          <li key={x.k + x.t}>
            <Icon name={ICONO[x.k]} size={18} />
            <div>
              <p>{cuenta({ ...x, de: amigos.id ?? '', nombre: amigos.apodo })}</p>
              {van.length > 0 && <small>{list(van)}</small>}
            </div>
            <Van n={van.length} />
          </li>
        );
      })}
    </ul>
  );
}

/** La jarra con los brindis que lleva. */
function Van({ n }: { n: number }) {
  return (
    <span class="gaceta-van" role="img" aria-label={t('gaceta.van', { n })}>
      <Icon name="jarra" size={14} /> {n}
    </span>
  );
}

/** Un número, como sale de la imprenta: la primera noticia, en grande; las demás, debajo. */
function Pliego({
  hay,
  brindo,
  onBrinda,
}: {
  hay: Numero[];
  brindo: boolean;
  onBrinda: () => void;
}) {
  const [i, setI] = useState(0);
  const cual = useRef<HTMLElement>(null);
  useEffect(() => lee(), [hay[0]!.n]);
  const { n, t: cuando, lineas } = hay[Math.min(i, hay.length - 1)]!;
  const se = lineas.filter(seCuenta);
  const pasa = (d: number) => {
    audio.play('open', 0.5);
    setI(i + d);
    cual.current?.scrollIntoView({ block: 'nearest' });
  };
  const fecha = new Intl.DateTimeFormat(currentLang(), { day: 'numeric', month: 'long' });
  // Los que han brindado por lo mismo, juntos.
  const brindis = new Map<string, Linea[]>();
  for (const x of se.filter((y) => y.mio)) {
    const k = `${x.k}|${x.q}|${x.t}`;
    brindis.set(k, [...(brindis.get(k) ?? []), x]);
  }
  return (
    <article class="gaceta" ref={cual} aria-label={t('gaceta.titulo')}>
      <header>
        <h3>{t('gaceta.titulo')}</h3>
        <p>
          <button
            aria-label={t('gaceta.antes')}
            disabled={i >= hay.length - 1}
            onClick={() => pasa(1)}
          >
            ‹
          </button>
          <span>{t('gaceta.numero', { n, fecha: fecha.format(cuando) })}</span>
          <button aria-label={t('gaceta.luego')} disabled={!i} onClick={() => pasa(-1)}>
            ›
          </button>
        </p>
      </header>
      <ul>
        {se
          .filter((x) => !x.mio)
          .map((x) => (
            <li key={`${x.de}${x.k}${x.t}`}>
              <Icon name={ICONO[x.k]} size={18} />
              <p>{cuenta(x)}</p>
              {brindo || x.salud ? (
                <button
                  class={x.salud ? 'is-si' : ''}
                  disabled={x.salud}
                  aria-label={t(x.salud ? 'gaceta.brindado' : 'gaceta.brinda', {
                    casa: x.nombre,
                    n: x.n ?? 0,
                  })}
                  onClick={() => {
                    audio.play('cheer', 0.6);
                    brinda(x);
                    onBrinda();
                  }}
                >
                  <b>
                    <Icon name="jarra" size={14} /> {x.n || ''}
                  </b>
                  <span>{t('gaceta.salud')}</span>
                </button>
              ) : (
                !!x.n && <Van n={x.n} />
              )}
            </li>
          ))}
      </ul>
      {brindis.size > 0 && (
        <footer>
          {[...brindis.values()].map((xs) => (
            <p key={xs[0]!.k + xs[0]!.t}>
              <Icon name="jarra" size={14} />{' '}
              {t('gaceta.brindis', {
                n: xs.length,
                quienes: list(xs.map((x) => x.nombre)),
                por: porLoDe(xs[0]!),
              })}
            </p>
          ))}
        </footer>
      )}
    </article>
  );
}
