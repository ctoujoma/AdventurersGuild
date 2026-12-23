/**
 * El panel «Habilidades» del héroe (R3 4d, con Beta). Es la propuesta **B** de la maqueta elegida
 * (`docs/maquetas/habilidades/`, el 23 de diciembre): primero la ranura y, debajo, lo que cabe en
 * ella. Tapa la ficha entera, en el mismo sitio.
 *
 * - Arriba, las ramas en pestañas. Al mirar una que no es la suya, un telón tapa las ranuras y las
 *   habilidades, la presenta y pide elegirla; al elegir, se abre.
 * - Las cuatro ranuras: especial, especial 2 (desde el 15), reacción y maestría (reservada: aún no
 *   hay maestrías de arma).
 * - Debajo, lo de esa ranura en la rama que mira: lo que puede llevar (un toque y lo lleva) y luego
 *   lo que le falta (otra rama, investigar, nivel, secretos). Una tira de colores lo filtra.
 * - «Ver el árbol» abre el árbol de su clase (la propuesta A) solo para mirar, mientras no exista
 *   la sala; «atrás» vuelve al mismo héroe, en la misma ranura.
 *
 * Una ficha (`Ficha`) dibuja cada nodo: la forma dice el tipo, la barra el color y el marco el
 * estado. Lo que puede llevar lo dice `core/arboles.ts`; lo guarda la acción `heroKit`.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { ATK_ICON, FAMILY_HEX, RESP_ICON, type IconId } from '../art/intenciones';
import {
  ARBOLES,
  ELIGE_RAMA,
  MEJORA,
  SEGUNDO_ESPECIAL,
  falta,
  puede,
  llegado,
  visible,
  ramasDe,
  vista,
  type ArbolState,
  type Nodo,
  type RamaId,
} from '../core/arboles';
import {
  ATAQUES,
  RESPUESTAS,
  kitDe,
  type AtaqueId,
  type Kit,
  type KitPelea,
  type PasivaId,
  type RespuestaId,
} from '../core/clases';
import type { Hero } from '../core/model';
import type { ColorR3 } from '../core/movimientos';
import { CLASS_NAMES } from '../data/labels';
import { t } from '../textos';
import { GESTOS } from '../world/visor/gestos';
import { Icon } from './icons';
import { PixIcon, QuienIcon } from './PixIcon';
import { Portrait } from './Portrait';
import { lookOf } from './view';

/* ---------- Lo de cada nodo ---------- */

/** El color de un nodo: el del gesto de un especial o el de lo que para una reacción. */
export type Tono = Exclude<ColorR3, 'negro'> | 'gris';
const TONOS: Tono[] = ['rojo', 'naranja', 'azul', 'verde', 'morado', 'amarillo'];

const tonoAtk = (a: AtaqueId): Tono => {
  const c = GESTOS[a]?.color;
  return c && c !== 'negro' ? c : 'gris';
};
export function tonoDe(n: Nodo): Tono {
  if (n.k === 'especial') return tonoAtk(n.ataque);
  if (n.k === 'reaccion') return RESPUESTAS[n.respuesta].color;
  return 'gris';
}
const hex = (c: Tono) => FAMILY_HEX[c === 'gris' ? 'golpe' : c];

const PASIVA_ICON: Record<PasivaId, IconId> = {
  aguanta: 'aguanta',
  esquiva: 'esquivar',
  area: 'furia',
  cura: 'cura',
  lejos: 'certero',
};
const esResp = (id: string): id is RespuestaId => id in RESPUESTAS;
const iconDe = (id: AtaqueId | RespuestaId): IconId =>
  esResp(id) ? RESP_ICON[id] : ATK_ICON[id as AtaqueId];

export function iconoNodo(n: Nodo): IconId | null {
  switch (n.k) {
    case 'especial':
      return ATK_ICON[n.ataque];
    case 'reaccion':
      return RESP_ICON[n.respuesta];
    case 'mejora':
      return iconDe(n.de);
    case 'pasiva':
      return PASIVA_ICON[n.pasiva];
    case 'maestria':
    case 'pronto':
      return null;
  }
}

const nombreDe = (id: AtaqueId | RespuestaId) =>
  t(esResp(id) ? `peleas.respuestas.${id}.nombre` : `peleas.habilidades.${id}.nombre`);

/** El nombre corto (en las listas y el árbol). */
export function nombreNodo(n: Nodo): string {
  switch (n.k) {
    case 'pasiva':
      return t(`peleas.pasivas.${n.pasiva}.nombre`);
    case 'especial':
      return t(`peleas.habilidades.${n.ataque}.nombre`);
    case 'reaccion':
      return t(`peleas.respuestas.${n.respuesta}.nombre`);
    case 'mejora':
      return t('ficha.habilidades.mejora', { nombre: nombreDe(n.de) });
    case 'maestria':
      return t('ficha.habilidades.ranura.a');
    case 'pronto':
      return t('ficha.habilidades.tipo.pronto');
  }
}

function textoNodo(n: Nodo): string {
  switch (n.k) {
    case 'pasiva':
      return t(`peleas.pasivas.${n.pasiva}.texto`);
    case 'especial':
      return t(`peleas.ataques.${n.ataque}`);
    case 'reaccion':
      return t(`peleas.respuestas.${n.respuesta}.texto`);
    case 'mejora':
      return t('ficha.habilidades.mejora_texto', { nombre: nombreDe(n.de) });
    case 'maestria':
      return t('ficha.habilidades.maestria_nada');
    case 'pronto':
      return t('ficha.habilidades.pronto_texto');
  }
}

/**
 * Cómo está un nodo para este héroe. `oculto`: nadie de la clase ha llegado a su nivel (el gremio
 * no lo ve); `nivel`: el gremio lo ve, pero este héroe aún no tiene el nivel.
 */
export type Estado =
  'lleva' | 'abierto' | 'rama' | 'inv' | 'nivel' | 'oculto' | 'secreto' | 'pronto';

/** Si sale «?» (sin nombre): secreto sin pergamino o sin descubrir. */
export const tapado = (e: Estado | 'hueco') => e === 'secreto' || e === 'oculto';

/** El nombre y el texto, con el «?» si está tapado. */
function nomTapado(n: Nodo, e: Estado): string {
  if (e === 'secreto') return t('ficha.habilidades.secreto');
  if (e === 'oculto') return t('ficha.habilidades.oculto');
  return nombreNodo(n);
}
function txTapado(n: Nodo, e: Estado): string {
  if (e === 'secreto') return t('ficha.habilidades.secreto_texto');
  if (e === 'oculto') return t('ficha.habilidades.oculto_texto', { n: n.nivel });
  return textoNodo(n);
}

export function estadoDe(n: Nodo, h: Hero, k: KitPelea, st?: ArbolState): Estado {
  if (n.k === 'pronto') return 'pronto';
  if (n.k === 'pasiva') return 'lleva';
  if (!llegado(n, st) && h.lvl < n.nivel) return 'oculto';
  if (!visible(n, st)) return 'secreto';
  if (n.k === 'especial' && (n.ataque === k.ataque || n.ataque === k.ataque2)) return 'lleva';
  if (n.k === 'reaccion' && n.respuesta === k.respuesta) return 'lleva';
  if (n.k === 'maestria' && n.id === k.maestria) return 'lleva';
  if (n.rama && k.rama && n.rama !== k.rama) return 'rama';
  const q = { cls: h.cls, lvl: h.lvl, rama: k.rama };
  if (puede(n, q, st)) return n.k === 'mejora' ? 'lleva' : 'abierto';
  const f = falta(n, q, st);
  if (f.some((r) => r.k === 'investigado' || r.k === 'pergamino')) return 'inv';
  if (f.some((r) => r.k === 'nivel')) return 'nivel';
  return 'rama';
}

const FORMAS: Record<Nodo['k'], 'E' | 'R' | 'M' | 'P' | 'A'> = {
  especial: 'E',
  reaccion: 'R',
  mejora: 'M',
  pasiva: 'P',
  maestria: 'A',
  pronto: 'E',
};
const MARCA: Partial<Record<Estado, IconId>> = {
  inv: 'matraz',
  nivel: 'candado',
  oculto: 'candado',
  lleva: 'hecho',
  secreto: 'rollo',
};

/** Una ficha: la forma dice el tipo, la barra el color y el marco el estado. */
export function Ficha({
  n,
  e,
  sola,
  hueco,
}: {
  n?: Nodo;
  e: Estado | 'hueco';
  /** Sin la marca de estado (en las ranuras y la línea de la ficha). */
  sola?: boolean;
  /** Una ranura vacía: su forma y lo que pinta dentro. */
  hueco?: { forma: 'E' | 'R' | 'A'; icono?: IconId };
}) {
  const forma = hueco ? hueco.forma : tapado(e) ? 'S' : FORMAS[n!.k];
  const c = n ? hex(tonoDe(n)) : hex('gris');
  const ic = hueco ? hueco.icono : tapado(e) ? 'duda' : n && iconoNodo(n);
  const marca = e === 'hueco' ? undefined : MARCA[e];
  const tenue = !!hueco || tapado(e);
  return (
    <span class={`hf hf-${forma} he-${e}`} style={{ '--c': c }}>
      <span class="hf-pl">
        {ic && (
          <PixIcon
            id={ic}
            color={tenue ? 'var(--h-suave)' : c}
            size={forma === 'M' || forma === 'P' || hueco ? 18 : 24}
          />
        )}
        {(forma === 'E' || forma === 'R') && !hueco && e !== 'pronto' && <i class="hf-bar" />}
      </span>
      {forma === 'M' && (
        <b class="hf-mas">
          <PixIcon id="mas" color="var(--white)" size={9} />
        </b>
      )}
      {marca && !sola && (
        <b class="hf-mk">
          <PixIcon id={marca} color="var(--white)" size={11} />
        </b>
      )}
    </span>
  );
}

/* ---------- Las ranuras ---------- */

type Ranura = 'e1' | 'e2' | 'r' | 'a';
const RANURAS: Ranura[] = ['e1', 'e2', 'r', 'a'];
const FORMA: Record<Ranura, 'E' | 'R' | 'A'> = { e1: 'E', e2: 'E', r: 'R', a: 'A' };
const KIND: Record<Ranura, 'especial' | 'reaccion' | null> = {
  e1: 'especial',
  e2: 'especial',
  r: 'reaccion',
  a: null,
};

/** El nodo que lleva en una ranura. */
export function enRanura(r: Ranura, k: KitPelea, todos: readonly Nodo[]): Nodo | undefined {
  const id = r === 'e1' ? k.ataque : r === 'e2' ? k.ataque2 : r === 'r' ? k.respuesta : undefined;
  return id ? todos.find((n) => n.id === id) : undefined;
}
/** En qué ranura lleva un nodo. */
function ranuraDe(n: Nodo, k: KitPelea): Ranura | undefined {
  if (n.k === 'especial')
    return n.ataque === k.ataque ? 'e1' : n.ataque === k.ataque2 ? 'e2' : undefined;
  if (n.k === 'reaccion' && n.respuesta === k.respuesta) return 'r';
  return undefined;
}
const recargaDe = (n: Nodo): number | null =>
  n.k === 'especial'
    ? ATAQUES[n.ataque].every
    : n.k === 'reaccion'
      ? RESPUESTAS[n.respuesta].every
      : null;

/* ---------- El panel ---------- */

export function HeroHabilidades({
  hero: h,
  arbol,
  lock,
  onKit,
  onClose,
}: {
  hero: Hero;
  arbol?: ArbolState;
  /** Por qué no se puede cambiar ahora (fuera de la posada). */
  lock?: string | null;
  onKit?: (kit: Kit | null) => void;
  onClose: () => void;
}) {
  const k = kitDe(h.cls, h.lvl, h.kit, arbol);
  const todos = ARBOLES[h.cls];
  const ramas = ramasDe(h.cls);
  const raiz = todos.filter((n) => !n.rama);
  const nombre = h.name.split(' ')[0]!;
  const clase = CLASS_NAMES[h.cls][h.sex === 'f' ? 'f' : 'm'];
  const puedeTocar = !!onKit && !lock;

  const [mira, setMira] = useState<RamaId | null>(k.rama ?? null);
  const [ran, setRan] = useState<Ranura>('e1');
  const [color, setColor] = useState<Tono | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [nueva, setNueva] = useState<Ranura | null>(null);
  const [abre, setAbre] = useState(false);
  const [aviso, setAviso] = useState('');
  /** «Ver el árbol»: el árbol de la clase, solo para mirar (sin la sala), con su nodo elegido. */
  const [arb, setArb] = useState<{ sel: string | null } | null>(null);
  const reloj = useRef(0);
  const reloj2 = useRef(0);
  useEffect(
    () => () => {
      clearTimeout(reloj.current);
      clearTimeout(reloj2.current);
    },
    [],
  );
  const di = (s: string) => {
    setAviso(s);
    clearTimeout(reloj.current);
    reloj.current = window.setTimeout(() => setAviso(''), 2600);
  };

  const est = (n: Nodo) => estadoDe(n, h, k, arbol);
  const guarda = (cambio: Partial<Kit>) => {
    if (!onKit) return;
    onKit({ ...h.kit, ...(k.rama ? { rama: k.rama } : {}), ...cambio });
  };
  const nomRanura = (r: Ranura) => t(`ficha.habilidades.ranura.${r}`);
  const nomRama = (r: RamaId) => t(`peleas.ramas.${r}.nombre`);

  /** Pone un nodo en una ranura (si ya lo lleva en la otra de especial, se cambian). */
  const pon = (n: Nodo, r: Ranura) => {
    if (!puedeTocar) return;
    if (n.k === 'reaccion') guarda({ respuesta: n.respuesta });
    else if (n.k === 'especial' && r === 'e2') {
      if (n.ataque === k.ataque) {
        if (!k.ataque2) return di(t('ficha.habilidades.aviso.ya', { ranura: nomRanura('e1') }));
        guarda({ ataque: k.ataque2, ataque2: n.ataque });
      } else guarda({ ataque: k.ataque, ataque2: n.ataque });
    } else if (n.k === 'especial')
      guarda(
        n.ataque === k.ataque2
          ? { ataque: n.ataque, ataque2: k.ataque }
          : { ataque: n.ataque, ...(k.ataque2 ? { ataque2: k.ataque2 } : {}) },
      );
    else return;
    setRan(r);
    setNueva(r);
    setSel(n.id);
    di(t('ficha.habilidades.aviso.puesta', { nombre: nombreNodo(n), ranura: nomRanura(r) }));
  };
  const quita2 = () => {
    if (!puedeTocar) return;
    guarda({ ataque2: undefined });
    setSel(null);
    di(t('ficha.habilidades.aviso.vacia'));
  };
  const eligeRama = (r: RamaId) => {
    if (!puedeTocar) return;
    guarda({ rama: r });
    setMira(r);
    setSel(null);
    setAbre(true);
    clearTimeout(reloj2.current);
    reloj2.current = window.setTimeout(() => setAbre(false), 480);
    di(t('ficha.habilidades.aviso.rama', { rama: nomRama(r) }));
  };
  const tocaRanura = (r: Ranura) => {
    setNueva(null);
    if (r === 'e2' && h.lvl < SEGUNDO_ESPECIAL)
      return di(t('ficha.habilidades.aviso.e2', { n: SEGUNDO_ESPECIAL }));
    setRan(r);
    setSel(null);
    setColor(null);
  };
  const tocaFila = (n: Nodo) => {
    setNueva(null);
    if (est(n) === 'abierto' && KIND[ran] === n.k && puedeTocar) return pon(n, ran);
    setSel(sel === n.id ? null : n.id);
  };

  const pips = (r: RamaId) => {
    const cs = TONOS.filter((c) => todos.some((n) => n.rama === r && tonoDe(n) === c));
    return (
      <span class="hab-pips" aria-hidden="true">
        {cs.map((c) => (
          <i key={c} style={{ background: hex(c) }} />
        ))}
      </span>
    );
  };
  const pestanas = (
    <div class="hab-tabs" role="group" aria-label={t('ficha.habilidades.ramas')}>
      {ramas.map((r) => (
        <button
          key={r}
          type="button"
          class={`hab-tab ${mira === r ? 'is-on' : ''}`}
          aria-pressed={mira === r}
          onClick={() => {
            setMira(r);
            setSel(null);
          }}
        >
          <b>
            {k.rama === r && <PixIcon id="hecho" color="currentColor" size={10} />}
            {nomRama(r)}
          </b>
          {pips(r)}
        </button>
      ))}
    </div>
  );

  const cara = <Portrait look={lookOf(h)} scale={1} alive={false} />;
  const cabeza = (enArbol: boolean) => (
    <header class="hab-cab">
      {enArbol ? (
        <button
          type="button"
          class="hab-atras"
          aria-label={t('ficha.habilidades.volver_a', { nombre })}
          onClick={() => setArb(null)}
        >
          <span aria-hidden="true">‹</span>
          {cara}
        </button>
      ) : (
        cara
      )}
      <div>
        <h3>{enArbol ? t('ficha.habilidades.arbol.titulo', { clase }) : h.name}</h3>
        <p>
          {enArbol
            ? t('ficha.habilidades.arbol.sub')
            : t('ficha.habilidades.clase_nivel', { clase, n: h.lvl })}
        </p>
      </div>
      {!enArbol && (
        <button type="button" class="hab-b-liso hab-b-arb" onClick={() => setArb({ sel: null })}>
          <Icon name="arbol" size={14} />
          {t('ficha.habilidades.ver_arbol')}
        </button>
      )}
      <button
        type="button"
        class="hab-b-x"
        data-tut="cerrar"
        aria-label={t('ficha.herocard.cerrar')}
        onClick={onClose}
      >
        <PixIcon id="equis" color="currentColor" size={16} />
      </button>
    </header>
  );

  /** El detalle de un nodo (en su fila, o al pie del árbol). */
  const detalle = (n: Nodo, enArbol: boolean) => {
    const e = est(n);
    const r = ranuraDe(n, k);
    const c = tonoDe(n);
    const secreto = tapado(e);
    const f = falta(n, { cls: h.cls, lvl: h.lvl, rama: k.rama }, arbol);
    const mej =
      n.k === 'especial' || n.k === 'reaccion'
        ? todos.find((m) => m.k === 'mejora' && m.de === n.id && (!k.rama || m.rama === k.rama))
        : undefined;
    const tieneMej = mej ? est(mej) === 'lleva' : false;
    const recarga = recargaDe(n);
    const reqs: [boolean, string][] = [];
    if (!secreto && n.rama && n.k !== 'pronto' && e !== 'lleva') {
      reqs.push([h.lvl >= n.nivel, t('ficha.habilidades.req.nivel', { n: n.nivel })]);
      if (f.some((x) => x.k === 'pergamino'))
        reqs.push([false, t('ficha.habilidades.req.pergamino')]);
      reqs.push([!f.some((x) => x.k === 'investigado'), t('ficha.habilidades.req.investigar')]);
      if (k.rama !== n.rama)
        reqs.push([false, t('ficha.habilidades.req.rama', { rama: nomRama(n.rama) })]);
    }
    let bot: preact.JSX.Element | null = null;
    if (!enArbol && puedeTocar) {
      if (e === 'abierto' && (n.k === 'especial' || n.k === 'reaccion')) {
        const sitio: Ranura = KIND[ran] === n.k ? ran : n.k === 'especial' ? 'e1' : 'r';
        const enVez = sitio !== ran ? enRanura(sitio, k, todos) : undefined;
        bot = (
          <button type="button" class="hab-b-oro" onClick={() => pon(n, sitio)}>
            {enVez
              ? t('ficha.habilidades.en_vez', { nombre: nombreNodo(enVez) })
              : t('ficha.habilidades.llevar')}
          </button>
        );
      } else if (e === 'lleva' && r === 'e2')
        bot = (
          <button type="button" class="hab-b-liso" onClick={quita2}>
            {t('ficha.habilidades.quitar')}
          </button>
        );
      else if (e === 'rama' && n.rama && k.rama && h.lvl >= ELIGE_RAMA)
        bot = (
          <button type="button" class="hab-b-liso" onClick={() => setMira(n.rama!)}>
            {t('ficha.habilidades.cambiar_a', { rama: nomRama(n.rama) })}
          </button>
        );
    }
    if (!enArbol && (e === 'inv' || tapado(e)))
      bot = (
        <button type="button" class="hab-b-liso" onClick={() => setArb({ sel: n.id })}>
          {t('ficha.habilidades.ver_en_arbol')}
        </button>
      );
    return (
      <section class="hab-det" aria-live="polite">
        <div class="hab-det-c">
          <Ficha n={n} e={e} sola />
          <div>
            <h4>{nomTapado(n, e)}</h4>
            <p class="hab-tipo">
              {c !== 'gris' && !secreto && <i class="hab-cuad" style={{ background: hex(c) }} />}
              {secreto
                ? t(`ficha.habilidades.tipo.${e === 'oculto' ? 'oculto' : 'secreto'}`)
                : c !== 'gris'
                  ? t('ficha.habilidades.tipo_color', {
                      tipo: t(`ficha.habilidades.tipo.${n.k}`),
                      color: t(`ficha.habilidades.color.${c}`),
                    })
                  : t(`ficha.habilidades.tipo.${n.k}`)}
            </p>
          </div>
        </div>
        <p class="hab-tx">{txTapado(n, e)}</p>
        {recarga !== null && !secreto && (
          <p class="hab-datos">
            <span>
              {t('ficha.habilidades.recarga')}{' '}
              <b>{t('ficha.habilidades.seg', { n: recarga - (tieneMej ? MEJORA.recarga : 0) })}</b>
            </span>
            {n.k === 'especial' && (
              <span>
                {t('ficha.habilidades.aviso_de')}{' '}
                <b>{t(`ficha.habilidades.avisos.${ATAQUES[n.ataque].aviso ?? 'ninguno'}`)}</b>
              </span>
            )}
            {n.k === 'reaccion' && (
              <span>
                <QuienIcon quien={RESPUESTAS[n.respuesta].quien} color="currentColor" />{' '}
                {t(`peleas.quien.${RESPUESTAS[n.respuesta].quien}`)}
              </span>
            )}
            {mej && (
              <span>
                {t('ficha.habilidades.mejora_de')}{' '}
                <b>
                  {tieneMej
                    ? t('ficha.habilidades.la_tiene')
                    : t('ficha.habilidades.nv', { n: mej.nivel })}
                </b>
              </span>
            )}
          </p>
        )}
        {reqs.length > 0 && (
          <ul class="hab-reqs">
            {reqs.map(([ok, s]) => (
              <li key={s} class={ok ? 'is-ok' : ''}>
                {ok ? <PixIcon id="hecho" color="currentColor" size={10} /> : <i />}
                {s}
              </li>
            ))}
          </ul>
        )}
        {(e === 'lleva' || bot) && (
          <div class="hab-bots">
            {e === 'lleva' && (
              <span class="hab-ya">
                <PixIcon id="hecho" color="currentColor" size={10} />
                {n.k === 'mejora' || n.k === 'pasiva'
                  ? t('ficha.habilidades.siempre_tiene')
                  : t('ficha.habilidades.la_lleva')}
              </span>
            )}
            {bot}
          </div>
        )}
      </section>
    );
  };

  /* ---- El telón: al mirar una rama que no es la suya ---- */
  const telon = () => {
    if (abre)
      return (
        <div class="hab-telon is-abre" aria-hidden="true">
          <i />
          <i />
        </div>
      );
    if (!mira || mira === k.rama) return null;
    const ns = todos.filter((n) => n.rama === mira && vista(n, arbol));
    const suya = k.rama && nomRama(k.rama);
    const deja = [enRanura('e1', k, todos), enRanura('e2', k, todos), enRanura('r', k, todos)]
      .filter((n): n is Nodo => !!n?.rama && n.rama === k.rama)
      .map(nombreNodo);
    const joven = h.lvl < ELIGE_RAMA;
    const grupo = (kind: Nodo['k'], s: string) => {
      const xs = ns.filter((n) => n.k === kind);
      return xs.length ? (
        <div>
          <small>{s}</small>
          <span>
            {xs.map((n) => (
              <Ficha key={n.id} n={n} e="abierto" sola />
            ))}
          </span>
        </div>
      ) : null;
    };
    const rn = nomRama(mira);
    return (
      <div class="hab-telon" role="group" aria-label={rn}>
        <div class="hab-t-in">
          {pips(mira)}
          <h4>{rn}</h4>
          <p>{t(`peleas.ramas.${mira}.lema`)}</p>
          <div class="hab-t-que">
            {grupo('especial', t('ficha.habilidades.especiales'))}
            {grupo('reaccion', t('ficha.habilidades.reacciones'))}
          </div>
          {deja.length > 0 && !joven && (
            <p class="hab-t-deja">
              {t('ficha.habilidades.telon.deja', { lista: deja.join(' · ') })}
            </p>
          )}
          {joven ? (
            <p class="hab-t-no">
              <PixIcon id="candado" color="currentColor" size={14} />
              {t('ficha.habilidades.telon.joven', { nombre, n: ELIGE_RAMA })}
            </p>
          ) : lock ? (
            <p class="hab-t-no">{lock}</p>
          ) : (
            puedeTocar && (
              <button type="button" class="hab-b-oro" onClick={() => eligeRama(mira)}>
                {t(suya ? 'ficha.habilidades.telon.cambiar' : 'ficha.habilidades.telon.elegir', {
                  rama: rn,
                })}
              </button>
            )
          )}
          <button
            type="button"
            class="hab-b-liso"
            onClick={() => {
              setMira(k.rama ?? null);
              setSel(null);
            }}
          >
            {suya
              ? t('ficha.habilidades.telon.seguir', { rama: suya })
              : t('ficha.habilidades.telon.volver')}
          </button>
          {!joven && puedeTocar && <p class="hab-t-pie">{t('ficha.habilidades.telon.pie')}</p>}
        </div>
      </div>
    );
  };

  const fila = (n: Nodo) => {
    const e = est(n);
    const on = ranuraDe(n, k);
    const secreto = tapado(e);
    const pide =
      e === 'secreto'
        ? t('ficha.habilidades.pergamino')
        : e === 'nivel' || e === 'oculto'
          ? t('ficha.habilidades.nv', { n: n.nivel })
          : '';
    const recarga = recargaDe(n);
    return (
      <div
        key={n.id}
        class={`hab-fi is-${e} ${on && on === ran ? 'is-esta' : ''} ${sel === n.id ? 'is-sel' : ''}`}
      >
        <button type="button" aria-expanded={sel === n.id} onClick={() => tocaFila(n)}>
          <Ficha n={n} e={e} />
          <span class="hab-fi-t">
            <b>{nomTapado(n, e)}</b>
            <small>{txTapado(n, e)}</small>
          </span>
          <span class="hab-fi-d">
            {on ? (
              <em>
                {on === ran
                  ? t('ficha.habilidades.la_lleva')
                  : t('ficha.habilidades.en_ranura', { ranura: nomRanura(on) })}
              </em>
            ) : (
              pide && <em>{pide}</em>
            )}
            {!secreto && (
              <span>
                {n.k === 'reaccion' && (
                  <QuienIcon quien={RESPUESTAS[n.respuesta].quien} color="currentColor" />
                )}
                {recarga !== null && t('ficha.habilidades.seg', { n: recarga })}
              </span>
            )}
          </span>
        </button>
        {sel === n.id && detalle(n, false)}
      </div>
    );
  };

  /* ---- B: el petate ---- */
  const petate = () => {
    const kind = KIND[ran];
    const de = [...raiz, ...(mira ? todos.filter((n) => n.rama === mira) : [])];
    let xs = kind ? de.filter((n) => n.k === kind) : [];
    const tira = kind
      ? TONOS.map((c) => {
          const ys = xs.filter((n) => tonoDe(n) === c && !tapado(est(n)));
          return { c, n: ys.length, ab: ys.some((n) => ['lleva', 'abierto'].includes(est(n))) };
        })
      : null;
    if (color) xs = xs.filter((n) => tonoDe(n) === color && !tapado(est(n)));
    const visibles = xs.filter((n) => est(n) !== 'secreto');
    const sec = kind && !color ? xs.filter((n) => est(n) === 'secreto') : [];
    const grupo = (tit: string, es: Estado[], sub?: string) => {
      const l = visibles.filter((n) => es.includes(est(n)));
      return l.length ? (
        <>
          <h5>
            {tit}
            <span>{l.length}</span>
            {sub && <em>{sub}</em>}
          </h5>
          {l.map(fila)}
        </>
      ) : null;
    };
    const siempre = [
      ...raiz.filter((n) => n.k === 'pasiva'),
      ...todos.filter((n) => n.k === 'mejora' && n.rama === (mira ?? k.rama)),
    ];
    const selN = sel ? todos.find((n) => n.id === sel) : undefined;
    return (
      <div class="hab-petate">
        {telon()}
        {!k.rama && !mira && (
          <p class={`hab-elige ${h.lvl >= ELIGE_RAMA ? 'is-ya' : ''}`}>
            {h.lvl < ELIGE_RAMA
              ? t('ficha.habilidades.elige_no', { nombre, n: ELIGE_RAMA })
              : t('ficha.habilidades.elige_ya', { nombre })}
          </p>
        )}
        <div class="hab-rans">
          {RANURAS.map((r) => {
            const x = enRanura(r, k, todos);
            const cerr = r === 'e2' && h.lvl < SEGUNDO_ESPECIAL;
            return (
              <button
                key={r}
                type="button"
                class={`hab-ran ${ran === r ? 'is-on' : ''} ${cerr ? 'is-cerr' : ''} ${nueva === r ? 'is-nueva' : ''}`}
                aria-pressed={ran === r}
                onClick={() => tocaRanura(r)}
              >
                <small>{nomRanura(r)}</small>
                {x ? (
                  <Ficha key={x.id} n={x} e="lleva" sola />
                ) : (
                  <Ficha e="hueco" hueco={{ forma: FORMA[r], icono: cerr ? 'candado' : 'mas' }} />
                )}
                <span class="hab-ran-n">
                  {x
                    ? nombreNodo(x)
                    : cerr
                      ? t('ficha.habilidades.al_nivel', { n: SEGUNDO_ESPECIAL })
                      : r === 'a'
                        ? t('ficha.habilidades.vacia')
                        : t('ficha.habilidades.elige_uno')}
                </span>
              </button>
            );
          })}
        </div>
        {lock && <p class="hab-lock">{lock}</p>}
        <div class="hab-hoja">
          {tira && (
            <div class="hab-cols" role="group" aria-label={t('ficha.habilidades.colores')}>
              {tira.map(({ c, n, ab }) => (
                <button
                  key={c}
                  type="button"
                  class={`${color === c ? 'is-on' : ''} ${ab ? 'is-ab' : ''}`}
                  style={{ '--c': hex(c) }}
                  aria-pressed={color === c}
                  aria-label={t('ficha.habilidades.color_n', {
                    color: t(`ficha.habilidades.color.${c}`),
                    n,
                  })}
                  onClick={() => setColor(color === c ? null : c)}
                >
                  <i />
                  {n}
                </button>
              ))}
            </div>
          )}
          <div class="hab-scroll">
            {kind && (visibles.length > 0 || sec.length > 0) ? (
              <>
                {grupo(t('ficha.habilidades.grupo.puede'), ['lleva', 'abierto'])}
                {grupo(
                  t(
                    k.rama
                      ? 'ficha.habilidades.grupo.otra_rama'
                      : 'ficha.habilidades.grupo.al_elegir',
                  ),
                  ['rama'],
                )}
                {grupo(
                  t('ficha.habilidades.grupo.investigar'),
                  ['inv'],
                  t('ficha.habilidades.grupo.investigar_sub'),
                )}
                {grupo(t('ficha.habilidades.grupo.nivel'), ['nivel', 'oculto'])}
                {sec.length > 0 && (
                  <>
                    <h5>
                      {t('ficha.habilidades.grupo.secretos')}
                      <span>{sec.length}</span>
                    </h5>
                    {sec.map(fila)}
                  </>
                )}
              </>
            ) : (
              <p class="hab-nada">
                {kind ? t('ficha.habilidades.nada') : t('ficha.habilidades.maestria_nada')}
              </p>
            )}
            <h5>{t('ficha.habilidades.grupo.siempre')}</h5>
            <div class="hab-siempre">
              {siempre.map((n) => {
                const e = est(n);
                return (
                  <button
                    key={n.id}
                    type="button"
                    class={`${e === 'lleva' ? '' : 'is-aun'} ${sel === n.id ? 'is-on' : ''}`}
                    aria-expanded={sel === n.id}
                    onClick={() => setSel(sel === n.id ? null : n.id)}
                  >
                    <Ficha n={n} e={e} />
                    <span>{nomTapado(n, e)}</span>
                  </button>
                );
              })}
            </div>
            {selN && (selN.k === 'mejora' || selN.k === 'pasiva') && detalle(selN, false)}
          </div>
        </div>
      </div>
    );
  };

  /* ---- A: el árbol de la clase, solo para mirar ---- */
  const arbolVista = (selId: string | null) => {
    const r = mira ?? k.rama ?? ramas[0]!;
    const ns = todos.filter((n) => n.rama === r);
    const niveles = [...new Set(ns.map((n) => n.nivel))].sort((a, b) => a - b);
    const nodoA = (n: Nodo) => {
      const e = est(n);
      const nom = nomTapado(n, e);
      return (
        <button
          key={n.id}
          type="button"
          class={`hab-n is-${e} ${selId === n.id ? 'is-sel' : ''}`}
          aria-pressed={selId === n.id}
          onClick={() => setArb({ sel: selId === n.id ? null : n.id })}
        >
          <Ficha n={n} e={e} />
          <span class="hab-n-nom">{nom}</span>
        </button>
      );
    };
    /** La rama horizontal de una fila: del nodo de más a la izquierda al de más a la derecha. */
    const rm = (l: number, r: number) =>
      l || r
        ? { '--l': `${l ? 47.5 - l * 19 : 50}%`, '--r': `${r ? 47.5 - r * 19 : 50}%` }
        : undefined;
    const placa = (lv: number) => (
      <span class="hab-placa">{t('ficha.habilidades.nv', { n: lv })}</span>
    );
    const pisos: preact.JSX.Element[] = [
      <div class="hab-piso is-raiz is-viva" key="raiz">
        <div class="hab-fila" style={rm(1, 1)}>
          <div class="hab-iz">{raiz.filter((n) => n.k === 'especial').map(nodoA)}</div>
          <div class="hab-ce">{raiz.filter((n) => n.k === 'pasiva').map(nodoA)}</div>
          <div class="hab-de">{raiz.filter((n) => n.k === 'reaccion').map(nodoA)}</div>
        </div>
        <div class="hab-cepa" />
      </div>,
    ];
    const aqui = (
      <div class="hab-aqui" key="aqui">
        <span>
          {cara}
          {t('ficha.habilidades.arbol.aqui', { nombre, n: h.lvl })}
        </span>
      </div>
    );
    let puesto = false;
    for (const lv of niveles) {
      if (!puesto && h.lvl < lv) {
        pisos.push(aqui);
        puesto = true;
      }
      const xs = ns.filter((n) => n.nivel === lv);
      const es = xs.filter((n) => n.k === 'especial');
      const rs = xs.filter((n) => n.k === 'reaccion');
      const cs = xs.filter((n) => n.k === 'mejora' || n.k === 'pronto');
      const nf = Math.max(Math.ceil(es.length / 2), Math.ceil(rs.length / 2), cs.length, 1);
      const filas: preact.JSX.Element[] = [];
      for (let i = 0; i < nf; i++)
        filas.push(
          <div
            class="hab-fila"
            key={i}
            style={rm(es.slice(i * 2, i * 2 + 2).length, rs.slice(i * 2, i * 2 + 2).length)}
          >
            <div class="hab-iz">
              {es
                .slice(i * 2, i * 2 + 2)
                .reverse()
                .map(nodoA)}
            </div>
            <div class="hab-ce">{cs[i] ? nodoA(cs[i]!) : i === 0 && placa(lv)}</div>
            <div class="hab-de">{rs.slice(i * 2, i * 2 + 2).map(nodoA)}</div>
          </div>,
        );
      pisos.push(
        <div class={`hab-piso ${h.lvl >= lv ? 'is-viva' : ''}`} key={lv}>
          {cs.length > 0 && placa(lv)}
          {filas.reverse()}
        </div>,
      );
    }
    if (!puesto) pisos.push(aqui);
    const selN = selId ? todos.find((n) => n.id === selId) : undefined;
    return (
      <>
        {pestanas}
        <ArbolScroll key={r}>
          <div class="hab-ley">
            <span>{t('ficha.habilidades.especiales')}</span>
            <span>{t('ficha.habilidades.reacciones')}</span>
          </div>
          {pisos.reverse()}
        </ArbolScroll>
        {selN && detalle(selN, true)}
      </>
    );
  };

  return (
    <div
      class="hab"
      role="dialog"
      aria-label={t('ficha.habilidades.titulo', { nombre: h.name })}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        e.stopPropagation();
        if (arb) setArb(null);
        else onClose();
      }}
    >
      {arb ? (
        <>
          {cabeza(true)}
          {arbolVista(arb.sel)}
        </>
      ) : (
        <>
          {cabeza(false)}
          {pestanas}
          {petate()}
        </>
      )}
      {aviso && (
        <div class="hab-aviso" role="status">
          {aviso}
        </div>
      )}
    </div>
  );
}

/** El árbol con su desplazamiento, que al abrir baja hasta donde está el héroe. */
function ArbolScroll({ children }: { children: preact.ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    const a = el?.querySelector<HTMLElement>('.hab-aqui');
    if (el && a) el.scrollTop = Math.max(0, a.offsetTop - el.clientHeight * 0.34);
  }, []);
  return (
    <div class="hab-arb" ref={ref}>
      {children}
    </div>
  );
}
