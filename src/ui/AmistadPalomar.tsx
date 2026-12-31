/**
 * Hacerse amigos sin coincidir (`docs/online.md`, fase 2): el apodo, el código de siempre, pedir amistad
 * con el de otro y contestar a quien la pide. Va en la pestaña Amigos de El Palomar; los avisos, encima
 * de la taberna.
 */
import { useEffect, useState } from 'preact/hooks';
import { DURA_PETICION, MAX_AMIGOS, type Quien } from '../../puente/buzon';
import { escribeFijo, leeCodigo, leeFijo } from '../../puente/codigo';
import { useAmigos } from '../duelo/Amigos';
import type { Pide } from '../duelo/DueloApp';
import { copia } from '../duelo/Codigo';
import { LARGO_APODO, amigos } from '../platform/amigos';
import { t } from '../textos';
import type { GameState } from '../core/model';
import { Bloque, Plegado } from './Bloque';
import { useAvisoJuntos, type Abre } from './Juntos';
import { useAvisoPractica } from './Practicar';
import { useAvisoPendiente } from './RetoPendiente';

const AMIGO = '#amigo=';
const DIAS = DURA_PETICION / 86_400_000;

/** El código del enlace con el que se ha abierto el juego (…/#amigo=BCDFGHJK), y lo quita de la barra. */
export function invitacion(): string | null {
  if (!location.hash.startsWith(AMIGO)) return null;
  const c = leeFijo(decodeURIComponent(location.hash.slice(AMIGO.length)));
  history.replaceState(null, '', location.pathname + location.search);
  return c;
}

/** Publicado, un enlace que abre el juego; si no (en desarrollo, metido en otra página), el código. */
function enlaceAmigo(codigo: string): string | null {
  if (import.meta.env.DEV || location.protocol !== 'https:' || window.top !== window) return null;
  return `${location.origin}${location.pathname.replace(/[^/]*$/, '')}${AMIGO}${codigo}`;
}

/** Con el nombre de su taberna, si se sabe. */
export const conCasa = (nombre: string, casa: string) =>
  t('palomar.amistad.de', { nombre, casa, hay: !!casa && casa !== nombre });

export function CampoApodo({ valor, onCambia }: { valor: string; onCambia: (x: string) => void }) {
  return (
    <label class="palomar-campo">
      <span>{t('palomar.amistad.apodo')}</span>
      <input
        value={valor}
        maxLength={LARGO_APODO}
        autocomplete="off"
        placeholder={t('palomar.amistad.apodo_ejemplo')}
        onInput={(e) => onCambia(e.currentTarget.value)}
      />
    </label>
  );
}

/** Ponerse apodo, que trae el código. `onHecho`: se está cambiando el que había. */
export function PonApodo({ onHecho }: { onHecho?: () => void }) {
  const [x, setX] = useState(amigos.apodo);
  return (
    <form
      class="palomar-bloque"
      onSubmit={(e) => {
        e.preventDefault();
        amigos.ponApodo(x);
        onHecho?.();
      }}
    >
      {!onHecho && (
        <>
          {amigos.invita?.duelo && amigos.invita.nombre && (
            <p class="palomar-aviso">
              {t('palomar.amistad.duelo', { nombre: amigos.invita.nombre })}
            </p>
          )}
          <h3>{t('palomar.amistad.apodo_titulo')}</h3>
          <p>{t('palomar.amistad.apodo_que')}</p>
        </>
      )}
      <CampoApodo valor={x} onCambia={setX} />
      {!onHecho && <small>{t('palomar.privacidad.codigo', { dias: DIAS })}</small>}
      <div class="palomar-botones">
        {onHecho && (
          <button class="btn btn-wood" type="button" onClick={onHecho}>
            {t('palomar.amistad.deja')}
          </button>
        )}
        <button class="btn btn-gold" type="submit" disabled={!x.trim()}>
          {t(onHecho ? 'palomar.amistad.guarda' : 'palomar.amistad.apodo_pon')}
        </button>
      </div>
    </form>
  );
}

/** Quien quiere ser tu amigo. */
export function Peticiones() {
  if (!amigos.apodo || !amigos.piden.length) return null;
  return (
    <Bloque icono="pata" titulo={t('palomar.amistad.piden')} aviso>
      {amigos.lleno && <p>{t('duelo.amigos.llena', { max: MAX_AMIGOS })}</p>}
      {amigos.piden.map((q) => (
        <div key={q.id} class="palomar-pideme">
          <b>{conCasa(q.nombre, q.casa)}</b>
          <div class="palomar-botones">
            <button
              class="btn btn-wood"
              aria-label={t('palomar.amistad.rechaza_a', { nombre: q.nombre })}
              onClick={() => amigos.niega(q.id)}
            >
              {t('palomar.amistad.rechaza')}
            </button>
            <button
              class="btn btn-gold"
              aria-label={t('palomar.amistad.acepta_a', { nombre: q.nombre })}
              disabled={amigos.lleno}
              onClick={() => amigos.acepta(q)}
            >
              {t('palomar.amistad.acepta')}
            </button>
          </div>
        </div>
      ))}
    </Bloque>
  );
}

/** Pedir amistad con el código de otro, esté o no. */
export function PideAmistad() {
  const [x, setX] = useState(() => (amigos.invita ? escribeFijo(amigos.invita.codigo) : ''));
  const p = amigos.pedida;
  const bien = p?.que === 'bien' || p?.que === 'juntos';
  useEffect(() => {
    if (bien) setX('');
  }, [p]);
  if (!amigos.apodo) return null;
  // (Con cinco letras es el de una sala de duelo.)
  const deDuelo = !!leeCodigo(x);
  return (
    <Bloque icono="mano" titulo={t('palomar.amistad.con_el_suyo')}>
      {amigos.invita?.codigo && (
        <p class="palomar-aviso">
          {amigos.invita.nombre
            ? t('palomar.amistad.te_invita', { nombre: amigos.invita.nombre })
            : t('palomar.amistad.te_invitan')}
        </p>
      )}
      <form
        class="palomar-pide"
        onSubmit={(e) => {
          e.preventDefault();
          amigos.pide(x);
        }}
      >
        <input
          value={x}
          aria-label={t('palomar.amistad.su_codigo')}
          placeholder={t('palomar.amistad.su_codigo')}
          autocomplete="off"
          autocapitalize="characters"
          spellcheck={false}
          onInput={(e) => {
            amigos.pedida = null;
            setX(e.currentTarget.value);
          }}
        />
        <button
          class="btn btn-gold"
          type="submit"
          disabled={!x.trim() || deDuelo || !amigos.conCarta || amigos.lleno}
        >
          {t('palomar.amistad.pide')}
        </button>
      </form>
      {amigos.lleno && <p>{t('duelo.amigos.llena', { max: MAX_AMIGOS })}</p>}
      {deDuelo && <p>{t('palomar.amistad.de_duelo')}</p>}
      {p && (
        <p class={bien ? 'palomar-bien' : 'duelo-mal'} role="status">
          {t(`palomar.amistad.pedida.${p.que}`, { dias: DIAS })}
        </p>
      )}
      {amigos.esperan.length > 0 && (
        <small>
          {t('palomar.amistad.esperan', {
            n: amigos.esperan.length,
            codigos: amigos.esperan.map(escribeFijo),
          })}
        </small>
      )}
    </Bloque>
  );
}

/** Su código, para darlo; y cambiarlo, cambiar el apodo o quedarse sin nada. */
export function TuCodigo({ casa }: { casa: string }) {
  const [copiado, setCopiado] = useState(false);
  const [edita, setEdita] = useState(false);
  const [seguro, setSeguro] = useState<'otro' | 'borra' | null>(null);
  if (!amigos.apodo) return null;
  if (edita) return <PonApodo onHecho={() => setEdita(false)} />;
  const { codigo, apodo } = amigos;
  const enlace = codigo && enlaceAmigo(codigo);
  const dudoso = (que: 'otro' | 'borra', f: () => void) => (
    <button
      class="btn btn-wood"
      disabled={!amigos.conCarta}
      onBlur={() => setSeguro(null)}
      onClick={() => {
        setSeguro(seguro === que ? null : que);
        if (seguro === que) f();
      }}
    >
      {t(seguro === que ? 'palomar.amistad.seguro' : `palomar.amistad.${que}`)}
    </button>
  );
  return (
    <Bloque icono="letter" titulo={t('palomar.amistad.tuyo')}>
      <small>{t('palomar.amistad.tuyo_que', { quien: conCasa(apodo, casa) })}</small>
      {codigo ? (
        <output class="palomar-codigo" aria-label={[...codigo].join(' ')}>
          {escribeFijo(codigo)}
        </output>
      ) : (
        <p role="status">{t('palomar.amistad.sacando')}</p>
      )}
      {codigo && (
        <div class="palomar-botones">
          <button
            class="btn btn-gold"
            onClick={() =>
              void copia(enlace || escribeFijo(codigo)).then(() => {
                setCopiado(true);
                setTimeout(() => setCopiado(false), 2000);
              })
            }
          >
            {copiado
              ? t('duelo.conecta.copiado')
              : t(enlace ? 'duelo.puente.enlace' : 'duelo.conecta.copia')}
          </button>
          {'share' in navigator && (
            <button
              class="btn btn-wood"
              onClick={() =>
                void navigator
                  .share({
                    text: t('palomar.amistad.comparte', {
                      apodo,
                      codigo: escribeFijo(codigo),
                      hay: !!enlace,
                      enlace: enlace || '',
                    }),
                  })
                  .catch(() => {})
              }
            >
              {t('duelo.conecta.comparte')}
            </button>
          )}
        </div>
      )}
      <Plegado titulo={t('palomar.amistad.ajusta')}>
        <div class="palomar-botones">
          <button class="btn btn-wood" onClick={() => setEdita(true)}>
            {t('palomar.amistad.cambia')}
          </button>
          {dudoso('otro', () => amigos.otroCodigo())}
          {dudoso('borra', () => amigos.borraCodigo())}
        </div>
        {seguro && <small>{t(`palomar.amistad.${seguro}_que`)}</small>}
      </Plegado>
    </Bloque>
  );
}

/**
 * Encima de la taberna: una expedición a la que le invitan, un reto pendiente, alguien pide amistad o la ha aceptado, o se ha abierto el juego con la invitación de alguien.
 * «Ahora no» solo lo quita de delante: sigue en El Palomar. La invitación se dice una vez sin tener la torre y otra al
 * tenerla.
 */
export function AvisoAmistad({
  online,
  beta,
  onVer,
  onDuelo,
  game,
  onJuntos,
}: {
  online: boolean;
  beta: boolean;
  onVer: () => void;
  onDuelo: (p: Pide) => void;
  game: GameState;
  /** (Null: ya tiene abierta una expedición con amigos.) */
  onJuntos: ((a: Abre) => void) | null;
}) {
  useAmigos();
  const [luego, setLuego] = useState<readonly string[]>([]);
  const quita = (id: string) => setLuego((x) => [...x, id]);
  const pendiente = useAvisoPendiente((amigo) => onDuelo({ que: 'reta', amigo }));
  const practica = useAvisoPractica(onDuelo);
  const juntos = useAvisoJuntos(game, (a) => onJuntos?.(a));
  if (amigos.reto) return null;
  if (online && onJuntos && juntos) return juntos;
  if (online && pendiente) return pendiente;
  const { invita } = amigos;
  const vista = online ? 2 : 1;
  if (invita && (invita.vista ?? 0) < vista) {
    const { codigo, nombre } = invita;
    const visto = () => amigos.ponInvita(online && !codigo ? null : { ...invita, vista });
    return (
      <div class="duelo-reto is-flota" role="alert">
        <b>{nombre ? t('palomar.amistad.duelo', { nombre }) : t('palomar.amistad.invitado')}</b>
        <span>
          {!codigo
            ? t('palomar.amistad.duelo_sin', { online })
            : !online
              ? t('palomar.amistad.invitado_luego', { beta })
              : nombre
                ? t('palomar.amistad.duelo_ya')
                : t('palomar.amistad.invitado_ya', { codigo: escribeFijo(codigo) })}
        </span>
        <button class={`btn ${online && codigo ? 'btn-wood' : 'btn-gold'}`} onClick={visto}>
          {t(online && codigo ? 'duelo.amigos.rechaza' : 'palomar.amistad.vale')}
        </button>
        {online && codigo && (
          <button
            class="btn btn-gold"
            onClick={() => {
              visto();
              onVer();
            }}
          >
            {t('palomar.amistad.ver')}
          </button>
        )}
      </div>
    );
  }
  const nuevo = amigos.nuevos[0];
  if (nuevo)
    return (
      <div class="duelo-reto is-flota" role="status">
        <b>{t('duelo.amigos.hecho', { nombre: nuevo.nombre })}</b>
        <button class="btn btn-gold" onClick={() => amigos.contado(nuevo.id)}>
          {t('palomar.amistad.vale')}
        </button>
      </div>
    );
  const q: Quien | undefined =
    online && amigos.apodo && !amigos.lleno
      ? amigos.piden.find((x) => !luego.includes(x.id))
      : undefined;
  if (!q) return online ? practica : null;
  return (
    <div class="duelo-reto is-flota" role="alert">
      <b>{t('palomar.amistad.quiere', { quien: conCasa(q.nombre, q.casa) })}</b>
      <button class="btn btn-wood" onClick={() => quita(q.id)}>
        {t('duelo.amigos.rechaza')}
      </button>
      <button class="btn btn-gold" onClick={() => amigos.acepta(q)}>
        {t('palomar.amistad.acepta')}
      </button>
    </div>
  );
}
