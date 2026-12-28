/**
 * Los retos pendientes: para el amigo que no está (`puente/buzon.ts`). En su hoja se pide, se retira o se
 * contesta; encima de la taberna, el que han dejado y el que ya se puede jugar porque han coincidido.
 */
import { useReducer } from 'preact/hooks';
import { DURA_PENDIENTE, type Pendiente } from '../../puente/buzon';
import { amigos, type Amigo } from '../platform/amigos';
import { currentLang, t } from '../textos';
import { Icon } from './icons';

const DIA = 86_400_000;
export const DIAS_RETO = DURA_PENDIENTE / DIA;

/** «hoy», «mañana», «dentro de 5 días». */
const cuando = (ms: number) =>
  new Intl.RelativeTimeFormat(currentLang(), { numeric: 'auto' }).format(
    Math.max(0, Math.round((ms - Date.now()) / DIA)),
    'day',
  );

/** Hay algo que hacer: contestar al suyo, o jugar el que quieren los dos porque ya está. */
const toca = (p: Pendiente) => (p.si ? amigos.aqui.has(p.id) : !p.mio);

/** Lo que se le ofrece cuando toca. (`no`: en el aviso; en la hoja, en dorado solo lo que se juega ya.) */
function Botones({
  p,
  amigo,
  onReta,
  no,
}: {
  p: Pendiente;
  amigo: Amigo;
  onReta: (a: Amigo) => void;
  no?: () => void;
}) {
  const esta = amigos.aqui.has(p.id);
  return (
    <>
      {p.si ? (
        no && (
          <button class="btn btn-wood" onClick={no}>
            {t('duelo.amigos.rechaza')}
          </button>
        )
      ) : (
        <button class="btn btn-wood" onClick={() => amigos.queda('pasa', p.id)}>
          {t('palomar.pendiente.pasa')}
        </button>
      )}
      <button
        class={`btn ${esta || no ? 'btn-gold' : 'btn-wood'}`}
        onClick={() => (esta ? onReta(amigo) : amigos.queda('apunta', p.id))}
      >
        {esta && <Icon name="espadas" size={14} />}
        {t(esta ? 'palomar.pendiente.juega' : 'palomar.pendiente.apunta')}
      </button>
    </>
  );
}
const titulo = (p: Pendiente, { nombre }: Amigo) =>
  t(p.si ? 'palomar.pendiente.aqui' : 'palomar.pendiente.te_deja', { nombre });
const dice = (p: Pendiente) =>
  t(
    p.si
      ? 'palomar.pendiente.aqui_que'
      : amigos.aqui.has(p.id)
        ? 'palomar.pendiente.te_deja_aqui'
        : 'palomar.pendiente.te_deja_que',
  );

/** Los «ahora no» (hasta recargar). */
const callados = new Set<string>();

/** Encima de la taberna; null si no hay nada que decir. */
export function useAvisoPendiente(onReta: (a: Amigo) => void) {
  const [, pinta] = useReducer((n: number) => n + 1, 0);
  const p = amigos.pendientes.find((x) => toca(x) && !callados.has(x.id));
  const amigo = p && amigos.lista.find((x) => x.id === p.id);
  if (!p || !amigo) return null;
  return (
    <div class="duelo-reto is-flota" role="alert">
      <b>{titulo(p, amigo)}</b>
      <span>{dice(p)}</span>
      <Botones
        p={p}
        amigo={amigo}
        onReta={onReta}
        no={() => {
          callados.add(p.id);
          pinta(0);
        }}
      />
    </div>
  );
}

/** En la hoja del amigo: «Retar» si está; si no, «Pedir», o lo que haya ya con él. */
export function Reta({ amigo: a, onReta }: { amigo: Amigo; onReta: () => void }) {
  const esta = amigos.aqui.has(a.id);
  const p = amigos.pendiente(a.id);
  if (p && toca(p))
    return (
      <div class="palomar-nov">
        <b>{titulo(p, a)}</b>
        <small>{dice(p)}</small>
        <div class="palomar-botones">
          <Botones p={p} amigo={a} onReta={onReta} />
        </div>
      </div>
    );
  const [que, boton, va]: [string, string, (() => void) | null] = esta
    ? [t('palomar.hoja.directo'), t('duelo.amigos.reta'), onReta]
    : !amigos.conRetos
      ? [t('palomar.hoja.sin_red'), t('palomar.pendiente.deja'), null]
      : p
        ? [
            t(p.si ? 'palomar.pendiente.listo' : 'palomar.pendiente.dejado', {
              cuando: cuando(p.hasta),
            }),
            t(p.si ? 'palomar.pendiente.cancela' : 'palomar.pendiente.retira'),
            () => amigos.queda('recoge', a.id),
          ]
        : [
            t('palomar.pendiente.deja_que'),
            t('palomar.pendiente.deja'),
            () => amigos.queda('deja', a.id),
          ];
  return (
    <>
      <div class="palomar-lado">
        <small role="status">{que}</small>
        <button
          class={`btn ${esta ? 'btn-gold' : 'btn-wood'}`}
          disabled={!va}
          onClick={() => va?.()}
        >
          {boton}
        </button>
      </div>
      {!esta && !p && amigos.sinDejar === a.id && (
        <p class="duelo-mal" role="alert">
          {t('palomar.pendiente.falla')}
        </p>
      )}
    </>
  );
}
