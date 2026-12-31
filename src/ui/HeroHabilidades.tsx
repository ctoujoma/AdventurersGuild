/**
 * El panel «Habilidades» del héroe (R3 4d, con Beta). Es la propuesta **B** de la maqueta elegida
 * (`docs/maquetas/habilidades/`, el 23 de diciembre): primero la ranura y, debajo, lo que cabe en
 * ella. Tapa la ficha entera, en el mismo sitio.
 *
 * - Arriba, las ramas en pestañas. Al mirar una que no es la suya, un telón tapa las ranuras y las
 *   habilidades, la presenta y pide elegirla; al elegir, se abre.
 * - Las cuatro ranuras: especial, especial 2 (desde el 15), reacción y maestría. Esta se pone sola,
 *   con la del arma que lleva; si su rama no la tiene, queda vacía y marcada.
 * - Debajo, lo de esa ranura en la rama que mira: lo que puede llevar (un toque y lo lleva) y luego
 *   lo que le falta (otra rama, investigar, nivel, secretos). Una tira de colores lo filtra.
 * - «Ver el árbol» abre El Roble (`onArbol`) en su clase y su rama; «atrás» vuelve al mismo héroe, en
 *   la misma ranura. Donde no se puede (quien se quiere unir al volver), el árbol aquí, para mirar.
 *
 * Una ficha (`Ficha`, en `nodos.tsx` con lo demás de cada nodo) dibuja cada nodo: la forma dice el
 * tipo, la barra el color y el marco el estado. Lo que puede llevar lo dice `core/arboles.ts`; lo
 * guarda la acción `heroKit`.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { GuiaLink } from './GuiaLink';
import {
  ARBOLES,
  ELIGE_RAMA,
  MEJORA,
  NIVEL_MAESTRIA,
  SEGUNDO_ESPECIAL,
  falta,
  ramasDe,
  vista,
  type ArbolState,
  type Nodo,
  type RamaId,
} from '../core/arboles';
import { ATAQUES, RESPUESTAS, kitDe, type Kit, type KitPelea } from '../core/clases';
import type { ArmaId } from '../core/armas';
import { armasDeRama, maestriaDe, type Maestria } from '../core/maestrias';
import type { Hero } from '../core/model';
import { CLASS_NAMES } from '../data/labels';
import { list, t } from '../textos';
import { ArbolRama } from './ArbolRama';
import { Icon } from './icons';
import { PixIcon, QuienIcon } from './PixIcon';
import { Portrait } from './Portrait';
import { VaConIcono, VaConTexto, vaConDe } from './vaCon';
import { lookOf } from './view';
import {
  Ficha,
  TONOS,
  hex,
  estadoDe,
  nombreNodo,
  nomTapado,
  recargaDe,
  tapado,
  tonoDe,
  txTapado,
  type Estado,
  type Tono,
} from './nodos';

/* ---------- Las ranuras ---------- */

export type Ranura = 'e1' | 'e2' | 'r' | 'a';
const RANURAS: Ranura[] = ['e1', 'e2', 'r', 'a'];
const FORMA: Record<Ranura, 'E' | 'R' | 'A'> = { e1: 'E', e2: 'E', r: 'R', a: 'A' };
const KIND: Record<Ranura, 'especial' | 'reaccion' | 'maestria'> = {
  e1: 'especial',
  e2: 'especial',
  r: 'reaccion',
  a: 'maestria',
};

/** El nodo que lleva en una ranura. */
export function enRanura(r: Ranura, k: KitPelea, todos: readonly Nodo[]): Nodo | undefined {
  const id = r === 'e1' ? k.ataque : r === 'e2' ? k.ataque2 : r === 'r' ? k.respuesta : undefined;
  return id ? todos.find((n) => n.id === id) : undefined;
}
/** El nodo que se ve en la ranura de maestría: su efecto o, sin él aún, el manejo. */
export const enMaestria = (m: Maestria): Nodo | undefined =>
  m.efecto?.tiene ? m.efecto.n : m.manejo?.tiene ? m.manejo.n : undefined;
/** Una ranura vacía: la de maestría, con su arma si es de su rama; si no, marcada. */
export function huecoDe(r: Ranura, cerr: boolean, m: Maestria, k: KitPelea) {
  const forma = FORMA[r];
  if (r !== 'a' || !k.rama) return { forma, icono: cerr ? ('candado' as const) : ('mas' as const) };
  return m.suya && m.manejo?.n.k === 'maestria'
    ? { forma, arma: m.manejo.n.arma }
    : { forma, icono: 'sin_arma' as const };
}
/** En qué ranura lleva un nodo. */
function ranuraDe(n: Nodo, k: KitPelea): Ranura | undefined {
  if (n.k === 'especial')
    return n.ataque === k.ataque ? 'e1' : n.ataque === k.ataque2 ? 'e2' : undefined;
  if (n.k === 'reaccion' && n.respuesta === k.respuesta) return 'r';
  return undefined;
}
/* ---------- El panel ---------- */

export function HeroHabilidades({
  hero: h,
  arbol,
  lock,
  onKit,
  onClose,
  onArbol,
  ranura,
}: {
  hero: Hero;
  arbol?: ArbolState;
  /** Por qué no se puede cambiar ahora (fuera de la posada). */
  lock?: string | null;
  onKit?: (kit: Kit | null) => void;
  onClose: () => void;
  /**
   * Abrir El Roble (`RobleVentana.tsx`) en su clase y su rama, con un nodo elegido si se viene de
   * él; `ranura`: dónde estaba, para volver a ella. Sin esto, el árbol se ve aquí, solo para mirar.
   */
  onArbol?: (a: { rama?: RamaId; nodo?: string; ranura: Ranura }) => void;
  /** La ranura marcada al abrir (al volver de El Roble). */
  ranura?: Ranura;
}) {
  const k = kitDe(h.cls, h.lvl, h.kit, arbol);
  const todos = ARBOLES[h.cls];
  const ramas = ramasDe(h.cls);
  const raiz = todos.filter((n) => !n.rama);
  const nombre = h.name.split(' ')[0]!;
  const clase = CLASS_NAMES[h.cls][h.sex === 'f' ? 'f' : 'm'];
  const puedeTocar = !!onKit && !lock;
  const mae = maestriaDe(h, h.worn?.arma, arbol);
  const nomArma = (a: ArmaId) => t(`peleas.armas.nombre.${a}`);

  const [mira, setMira] = useState<RamaId | null>(k.rama ?? null);
  const [ran, setRan] = useState<Ranura>(ranura ?? 'e1');
  const [color, setColor] = useState<Tono | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [nueva, setNueva] = useState<Ranura | null>(null);
  const [abre, setAbre] = useState(false);
  const [aviso, setAviso] = useState('');
  /** «Ver el árbol»: el árbol de la clase, solo para mirar (sin la sala), con su nodo elegido. */
  const [arb, setArb] = useState<{ sel: string | null } | null>(null);
  const verArbol = (nodo: string | null) => {
    if (!onArbol) return setArb({ sel: nodo });
    const rama = (nodo && todos.find((n) => n.id === nodo)?.rama) || mira;
    onArbol({ ...(rama ? { rama } : {}), ...(nodo ? { nodo } : {}), ranura: ran });
  };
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
    if (est(n) === 'abierto' && n.k !== 'maestria' && KIND[ran] === n.k && puedeTocar)
      return pon(n, ran);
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

  /** El lema de la rama que mira, bajo las pestañas. */
  const lema = (r: RamaId) => <p class="hab-lema">{t(`peleas.ramas.${r}.lema`)}</p>;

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
        <button type="button" class="hab-b-liso hab-b-arb" onClick={() => verArbol(null)}>
          <Icon name="arbol" size={14} />
          {t('ficha.habilidades.ver_arbol')}
        </button>
      )}
      <GuiaLink a={enArbol ? 'ramas' : 'ranuras'} class="hab-b-x" />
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
    const va = vaConDe(n, h);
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
        <button type="button" class="hab-b-liso" onClick={() => verArbol(n.id)}>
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
        {va && !secreto && (
          <p class="hab-va-det">
            <VaConIcono {...va} />
            <VaConTexto {...va} />
          </p>
        )}
        {recarga !== null && !secreto && (
          <p class="hab-datos">
            <span>
              {t('ficha.habilidades.recarga')}{' '}
              <b>
                {t('ficha.habilidades.seg', {
                  n: recargaDe(n, tieneMej ? MEJORA.recarga : 0)!,
                })}
              </b>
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
            <div>
              <small>{t('ficha.habilidades.maestrias')}</small>
              <span>
                {armasDeRama(mira).map((a) => (
                  <Ficha key={a} e="abierto" hueco={{ forma: 'A', arma: a }} />
                ))}
              </span>
            </div>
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
    const va = vaConDe(n, h);
    return (
      <div
        key={n.id}
        class={`hab-fi is-${e} ${n.k === 'maestria' ? 'is-mae' : ''} ${on && on === ran ? 'is-esta' : ''} ${sel === n.id ? 'is-sel' : ''}`}
      >
        <button type="button" aria-expanded={sel === n.id} onClick={() => tocaFila(n)}>
          <span class="hab-fi-i">
            <Ficha n={n} e={e} />
            {va && !secreto && <VaConIcono {...va} />}
          </span>
          <span class="hab-fi-t">
            <b>{nomTapado(n, e)}</b>
            <small>{txTapado(n, e)}</small>
            {va?.lleva && !secreto && <VaConTexto {...va} />}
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

  /* ---- La maestría: se pone sola, con el arma que lleva ---- */
  const vaciaA = () =>
    !k.rama
      ? t('ficha.habilidades.vacia')
      : !mae.suya
        ? t('ficha.habilidades.maestria.sin')
        : h.lvl < NIVEL_MAESTRIA.manejo
          ? t('ficha.habilidades.al_nivel', { n: NIVEL_MAESTRIA.manejo })
          : t('ficha.habilidades.maestria.falta');
  const notaA = () => {
    if (!k.rama || mira !== k.rama) return null;
    const datos = {
      arma: nomArma(mae.arma),
      rama: nomRama(k.rama),
      armas: list(armasDeRama(k.rama).map(nomArma)),
    };
    return (
      <p class={`hab-mae ${mae.suya ? '' : 'is-sin'}`}>
        {t(
          mae.suya ? 'ficha.habilidades.maestria.nota' : 'ficha.habilidades.maestria.nota_sin',
          datos,
        )}
      </p>
    );
  };

  /* ---- B: el petate ---- */
  const petate = () => {
    const kind = KIND[ran];
    const de = [...raiz, ...(mira ? todos.filter((n) => n.rama === mira) : [])];
    let xs = de.filter((n) => n.k === kind);
    const deArma = kind === 'maestria';
    const tira = !deArma
      ? TONOS.map((c) => {
          const ys = xs.filter((n) => tonoDe(n) === c && !tapado(est(n)));
          return { c, n: ys.length, ab: ys.some((n) => ['lleva', 'abierto'].includes(est(n))) };
        })
      : null;
    if (color) xs = xs.filter((n) => tonoDe(n) === color && !tapado(est(n)));
    const visibles = xs.filter((n) => est(n) !== 'secreto');
    const sec = !color ? xs.filter((n) => est(n) === 'secreto') : [];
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
            const x = r === 'a' ? enMaestria(mae) : enRanura(r, k, todos);
            // Su rama no tiene maestría de esa arma: vacía y marcada, que se vea.
            const sin = r === 'a' && !!k.rama && !mae.suya;
            const cerr = r === 'e2' && h.lvl < SEGUNDO_ESPECIAL;
            return (
              <button
                key={r}
                type="button"
                class={`hab-ran ${ran === r ? 'is-on' : ''} ${cerr ? 'is-cerr' : ''} ${nueva === r ? 'is-nueva' : ''} ${sin ? 'is-sin' : ''}`}
                aria-pressed={ran === r}
                onClick={() => tocaRanura(r)}
              >
                <small>{nomRanura(r)}</small>
                {x ? (
                  <Ficha key={x.id} n={x} e="lleva" sola />
                ) : (
                  <Ficha e="hueco" hueco={huecoDe(r, cerr, mae, k)} />
                )}
                <span class="hab-ran-n">
                  {x
                    ? nombreNodo(x)
                    : cerr
                      ? t('ficha.habilidades.al_nivel', { n: SEGUNDO_ESPECIAL })
                      : r === 'a'
                        ? vaciaA()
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
            {deArma && notaA()}
            {visibles.length > 0 || sec.length > 0 ? (
              <>
                {deArma ? (
                  <>
                    {grupo(t('ficha.habilidades.grupo.tiene'), ['lleva'])}
                    {grupo(t('ficha.habilidades.grupo.otra_arma'), ['abierto'])}
                  </>
                ) : (
                  grupo(t('ficha.habilidades.grupo.puede'), ['lleva', 'abierto'])
                )}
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
                {t(deArma ? 'ficha.habilidades.maestria.elige' : 'ficha.habilidades.nada')}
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
    const nodoA = (n: Nodo) => {
      const e = est(n);
      const nom = nomTapado(n, e);
      return (
        <button
          key={n.id}
          type="button"
          class={`hab-n is-${e} ${selId === n.id ? 'is-sel' : ''}`}
          aria-pressed={selId === n.id}
          aria-label={nom}
          onClick={() => setArb({ sel: selId === n.id ? null : n.id })}
        >
          <Ficha n={n} e={e} />
          <span class="hab-n-nom">{e !== 'oculto' && nom}</span>
        </button>
      );
    };
    const selN = selId ? todos.find((n) => n.id === selId) : undefined;
    return (
      <>
        {pestanas}
        {lema(r)}
        <ArbolRama
          key={r}
          raiz={raiz}
          nodos={ns}
          lvl={h.lvl}
          vida={(n) => {
            const e = est(n);
            return e === 'lleva' || e === 'abierto' ? 'hecho' : e === 'inv' ? 'brote' : 'nada';
          }}
          sel={selId}
          pinta={nodoA}
          aqui={t('ficha.habilidades.arbol.aqui', { nombre, n: h.lvl })}
        />
        {selN && detalle(selN, true)}
      </>
    );
  };

  return (
    <div
      class={`hab ${arb ? 'rob-piel' : ''}`}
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
          {mira && mira === k.rama && lema(mira)}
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
