/**
 * La ventana de El Roble (con Beta; tanda 3 de `docs/sala-arbol.md`): investigar el árbol de cada
 * clase. Es la propuesta A de la maqueta elegida (el árbol que crece hacia arriba), hecha con las
 * piezas del panel «Habilidades» de la ficha (`Ficha`, `ArbolRama` y sus colores, `.hab`).
 *
 * - Arriba, lo que hay para pagar y, si la sala está parada (en ruinas o sin cronista), por qué y
 *   adónde ir para arreglarlo.
 * - Lo que se investiga, la espera y quién ayuda. En el móvil, plegado en una línea.
 * - Las clases, y el árbol: en ancho, las dos ramas a la vez; en el móvil, una cada vez.
 * - El detalle del nodo elegido: qué hace, qué pide, cuánto cuesta y el botón.
 *
 * Lo que enseña lo decide `robleVista.ts`; las reglas y los porqués, `core/roble.ts`.
 */
import { useState } from 'preact/hooks';
import { faltaCronista } from '../core/cronista';
import { GuiaLink } from './GuiaLink';
import { ARBOLES, alcanzadoDe, nodo, ramasDe, type Nodo, type RamaId } from '../core/arboles';
import { ROBLE_AYUDA, ROBLE_DEVUELVE, ROBLE_TOPE } from '../core/balance';
import { RESPUESTAS } from '../core/clases';
import type { Action } from '../core/game';
import { hasMats, matOf } from '../core/materials';
import type { GameState } from '../core/model';
import type { ClassId } from '../core/party';
import { nivelRoble, plantaDe, porQueNo, precioDe, quedan, ritmo, robleDe } from '../core/roble';
import { CLASS_NAMES } from '../data/labels';
import { list, numero, t, tx } from '../textos';
import type { Go } from './alerts';
import { ArbolRama, luzDe } from './ArbolRama';
import { Ficha, hex, nombreNodo, recargaDe, textoNodo, tonoDe, type EstadoFicha } from './nodos';
import { Icon } from './icons';
import { MatCost, MatIcon } from './mats';
import { PixIcon, QuienIcon } from './PixIcon';
import { Portrait } from './Portrait';
import {
  cuenta,
  diasDe,
  diasTexto,
  enEspera,
  esperas,
  estadoRoble,
  hecho,
  parada,
  type EstadoRoble,
  type RobleEntrada,
} from './robleVista';
import { useMedia } from './useWide';
import { lookOf } from './view';
import { apagado, Why } from './Why';

const CLASES = Object.keys(ARBOLES) as ClassId[];
/** Con este ancho caben las dos ramas a la vez. */
const DOS = '(min-width: 1100px)';
/** Con este, la columna de la izquierda (detalle y cola): también el móvil tumbado. */
const ANCHA = `(min-width: 900px), (orientation: landscape) and (min-width: 640px)`;

/** El marco de la ficha para cada estado de la sala (los de la ficha del héroe). */
const MARCO: Record<EstadoRoble, EstadoFicha> = {
  hecho: 'lleva',
  curso: 'curso',
  cola: 'cola',
  puede: 'abierto',
  planta: 'nivel',
  oculto: 'oculto',
  secreto: 'secreto',
  pronto: 'pronto',
};

export function RobleVentana({
  game,
  entrada,
  onAct,
  onVolver,
  onSala,
  onIr,
  onClose,
}: {
  game: GameState;
  entrada: RobleEntrada;
  onAct: (a: Action) => void;
  /** Volver a la ficha del héroe (con `entrada.vuelve`). */
  onVolver?: () => void;
  /** Abrir la ficha de la sala (arreglarla o mejorarla). */
  onSala: () => void;
  /** Ir a la historia del cronista (el tablón o el grupo que ha salido). */
  onIr: (g: Go) => void;
  onClose: () => void;
}) {
  const ancha = useMedia(ANCHA);
  const dos = useMedia(DOS);
  const [cls, setCls] = useState<ClassId>(entrada.cls);
  const [mira, setMira] = useState<RamaId>(entrada.rama ?? ramasDe(entrada.cls)[0]!);
  const [sel, setSel] = useState<string | null>(entrada.nodo ?? null);
  /** En el móvil, la espera y quién ayuda, desplegadas. */
  const [abierta, setAbierta] = useState(false);
  /** La que se iba a quitar ya empezada: pide un segundo toque (se pierde la mitad). */
  const [seguro, setSeguro] = useState<string | null>(null);

  const r = robleDe(game);
  const nivel = nivelRoble(game);
  const para = parada(game);
  const visto = Math.max(1, alcanzadoDe(cls, game.arbol));
  const todos = ARBOLES[cls];
  const clase = CLASS_NAMES[cls].m;
  const est = (n: Nodo) => estadoRoble(game, n);
  const nomRama = (x: RamaId) => t(`peleas.ramas.${x}.nombre`);
  const quien = entrada.vuelve && game.heroes.find((h) => h.id === entrada.vuelve!.heroId);
  const vuelve = quien ?? game.candidates.find((h) => h.id === entrada.vuelve?.heroId);

  const verClase = (c: ClassId) => {
    setCls(c);
    setMira(ramasDe(c)[0]!);
    setSel(null);
  };
  /** Lleva al árbol de un nodo de la cola. */
  const verNodo = (n: Nodo) => {
    setCls(n.cls);
    if (n.rama) setMira(n.rama);
    setSel(n.id);
    setAbierta(false);
  };
  /** Quita por id (la cola puede haber avanzado); lo empezado, al segundo toque. */
  const quita = (id: string) => {
    const i = r.cola.findIndex((x) => x.id === id);
    if (i < 0) return;
    if (i === 0 && r.hecho > 0 && seguro !== id) return setSeguro(id);
    setSeguro(null);
    onAct({ type: 'robleQuita', i });
  };

  /* ---------- La cabecera y el aviso ---------- */

  const cabeza = (
    <header class="hab-cab">
      {vuelve && onVolver ? (
        <button
          type="button"
          class="hab-atras"
          aria-label={t('ficha.habilidades.volver_a', { nombre: vuelve.name.split(' ')[0]! })}
          onClick={onVolver}
        >
          <span aria-hidden="true">‹</span>
          <Portrait look={lookOf(vuelve)} scale={1} alive={false} />
        </button>
      ) : (
        <Icon name="arbol" size={24} />
      )}
      <div>
        <h3>{t('roble.nombre')}</h3>
        <p>
          {nivel
            ? t('roble.ventana.nivel', { n: nivel, tope: ROBLE_TOPE[nivel]! })
            : t('roble.ventana.ruinas')}
        </p>
      </div>
      <span class="rob-bolsa" aria-label={t('roble.ventana.tienes')}>
        {/* En el móvil el oro ya se ve en la barra de arriba. */}
        {dos && (
          <span>
            <Icon name="coin" size={12} />
            {numero(game.gold)}
          </span>
        )}
        <span>
          <MatIcon m="hierbas" />
          {matOf(game, 'hierbas')}
        </span>
        <span>
          <MatIcon m="cristal" />
          {matOf(game, 'cristal')}
        </span>
      </span>
      {/* Tocar la sala abre esta ventana: por aquí se llega a su ficha (mejorarla). */}
      {nivel > 0 && (
        <button type="button" class="hab-b-liso hab-b-arb" onClick={onSala}>
          <Icon name="puerta" size={12} />
          {t('roble.ventana.sala')}
        </button>
      )}
      <GuiaLink
        a={nivel === 0 ? 'roble' : faltaCronista(game) ? 'cronista' : 'investigar'}
        class="hab-b-x"
      />
      <button
        type="button"
        class="hab-b-x"
        data-tut="cerrar"
        aria-label={t('roble.ventana.cerrar')}
        onClick={onClose}
      >
        <PixIcon id="equis" color="currentColor" size={16} />
      </button>
    </header>
  );

  const aviso = () => {
    if (!para) return null;
    if (para.k === 'ruina')
      return (
        <div class="rob-aviso" role="note">
          <p>
            <b>{t('roble.ventana.ruina')}</b>
            <span>{t('roble.ventana.ruina_sub')}</span>
          </p>
          <button type="button" class="hab-b-oro" onClick={onSala}>
            {t('roble.ventana.ver_sala')}
          </button>
        </div>
      );
    const h = para.historia;
    return (
      <div class="rob-aviso" role="note">
        <p>
          <b>{t('roble.ventana.falta_cronista')}</b>
          <span>
            {h.k === 'carta'
              ? t('roble.ventana.historia.carta')
              : h.k === 'vuelve'
                ? t('roble.ventana.historia.vuelve', { dias: h.dias })
                : t(`roble.ventana.historia.${h.k}`, { titulo: tx(h.titulo) })}
          </span>
        </p>
        {h.k === 'tablon' && (
          <button type="button" class="hab-b-oro" onClick={() => onIr({ quest: h.quest })}>
            {t('roble.ventana.historia.ver')}
          </button>
        )}
        {h.k === 'fuera' && (
          <button type="button" class="hab-b-liso" onClick={() => onIr({ trip: h.mission })}>
            {t('roble.ventana.historia.ver')}
          </button>
        )}
      </div>
    );
  };

  /* ---------- Lo que se investiga, la espera y quién ayuda ---------- */

  const tiempos = esperas(game);
  const espera = enEspera(game);
  const curso = r.cola[0] && nodo(r.cola[0].id);
  const ayuda = r.ayuda ? game.heroes.find((h) => h.id === r.ayuda) : undefined;
  const faltan = quedan(game);
  const barra = (
    <span class="rob-barra" aria-hidden="true">
      <i style={{ width: `${Math.round(100 * hecho(game))}%` }} />
    </span>
  );
  const enCurso = curso ? (
    <button type="button" class="rob-curso" onClick={() => verNodo(curso)}>
      <Ficha n={curso} e="curso" savia={hecho(game)} />
      <span>
        <small>{t('roble.ventana.investigando', { clase: CLASS_NAMES[curso.cls].m })}</small>
        <b>{nombreNodo(curso)}</b>
        {barra}
        <small>
          {faltan === null
            ? t('roble.ventana.parada')
            : t('roble.ventana.falta', { tiempo: diasTexto(faltan) })}
        </small>
      </span>
    </button>
  ) : (
    <p class="rob-nada">{t('roble.ventana.nada')}</p>
  );
  const lista = (
    <>
      <h5>
        {t('roble.ventana.espera')}
        <span>{t('roble.ventana.de', { n: espera.n, de: espera.de })}</span>
      </h5>
      <div class="rob-repisa">
        {Array.from({ length: espera.de }, (_, j) => {
          const x = r.cola[j + 1];
          const n = x && nodo(x.id);
          if (!n) return <i key={j} />;
          const cuando = tiempos[j + 1];
          const tiempo = cuando == null ? t('roble.ventana.parada') : diasTexto(cuando);
          return (
            <button
              key={x.id}
              type="button"
              class={sel === n.id ? 'is-on' : ''}
              aria-label={t('roble.ventana.nodo', {
                nombre: nombreNodo(n),
                estado:
                  cuando == null
                    ? tiempo
                    : t('roble.ventana.lista_en', { clase: CLASS_NAMES[n.cls].m, tiempo }),
              })}
              onClick={() => verNodo(n)}
            >
              <Ficha n={n} e="cola" />
              <small>{tiempo}</small>
            </button>
          );
        })}
      </div>
      {!espera.n && <p class="rob-nada">{t('roble.ventana.espera_nada')}</p>}
      <h5>
        {t('roble.ventana.ayuda')}
        <em>{t('roble.ventana.ayuda_sub', { pct: Math.round(100 * ROBLE_AYUDA) })}</em>
      </h5>
      <div class="rob-ayuda" role="group" aria-label={t('roble.ventana.ayuda')}>
        {game.heroes
          .filter((h) => h.status === 'ok' || h.id === r.ayuda)
          .map((h) => {
            const on = h.id === r.ayuda;
            const nombre = h.name.split(' ')[0]!;
            return (
              <button
                key={h.id}
                type="button"
                class={on ? 'is-on' : ''}
                aria-pressed={on}
                onClick={() => onAct({ type: 'robleAyuda', heroId: on ? null : h.id })}
              >
                <Portrait look={lookOf(h)} scale={1} alive={false} />
                <span>{nombre}</span>
              </button>
            );
          })}
      </div>
      {ayuda && ayuda.status !== 'ok' && (
        <p class="rob-nota">{t('roble.ventana.ayuda_no', { nombre: ayuda.name.split(' ')[0]! })}</p>
      )}
      {r.cronista && (
        <p class="rob-nota">
          {t('roble.ventana.ritmo', {
            cronista: r.cronista.name,
            pct: Math.round(100 * ritmo(game)),
          })}
        </p>
      )}
    </>
  );
  // Parada y sin nada puesto, no hay cola que enseñar: solo el aviso.
  const obra =
    para && !r.cola.length ? null : ancha ? (
      <section class="rob-obra">
        {enCurso}
        {lista}
      </section>
    ) : (
      <section class="rob-obra">
        <div class="rob-obra-f">
          {enCurso}
          <button
            type="button"
            class={`hab-b-liso rob-mas ${abierta ? 'is-on' : ''}`}
            aria-expanded={abierta}
            onClick={() => setAbierta(!abierta)}
          >
            {t('roble.ventana.espera')}
            <b>{t('roble.ventana.de', { n: espera.n, de: espera.de })}</b>
          </button>
        </div>
        {abierta && <div class="rob-obra-l">{lista}</div>}
      </section>
    );

  /* ---------- Las clases y las ramas ---------- */

  const clases = (
    <div class="rob-clases" role="group" aria-label={t('roble.ventana.clases')}>
      {CLASES.map((c) => {
        const q = cuenta(game, c);
        return (
          <button
            key={c}
            type="button"
            class={cls === c ? 'is-on' : ''}
            aria-pressed={cls === c}
            style={{ '--luz': luzDe(c) }}
            onClick={() => verClase(c)}
          >
            <i class="rob-orbe" />
            <span>{CLASS_NAMES[c].m}</span>
            <small>{t('roble.ventana.de', q)}</small>
          </button>
        );
      })}
    </div>
  );
  /** El lema de la rama, junto a su nombre. */
  const lema = (x: RamaId) => <span class="hab-lema">{t(`peleas.ramas.${x}.lema`)}</span>;
  /** Lo que lleva investigado de la rama, en marcas que se llenan. */
  const marcas = (x: RamaId) => {
    const q = cuenta(game, cls, x);
    return (
      <span class="rob-marcas" role="img" aria-label={t('roble.ventana.de', q)}>
        {Array.from({ length: q.de }, (_, i) => (
          <i key={i} class={i < q.n ? 'is-on' : ''} />
        ))}
      </span>
    );
  };

  const pestanas = (
    <div class="hab-tabs" role="group" aria-label={t('ficha.habilidades.ramas')}>
      {ramasDe(cls).map((x) => (
        <button
          key={x}
          type="button"
          class={`hab-tab rob-tab ${mira === x ? 'is-on' : ''}`}
          aria-pressed={mira === x}
          onClick={() => {
            setMira(x);
            setSel(null);
          }}
        >
          <b>{nomRama(x)}</b>
          {marcas(x)}
          {ancha && !dos && lema(x)}
        </button>
      ))}
    </div>
  );

  /* ---------- El árbol ---------- */

  const nombre = (n: Nodo, e: EstadoRoble) =>
    e === 'oculto' || e === 'secreto' ? t(`ficha.habilidades.${e}`) : nombreNodo(n);
  const dibujo = (n: Nodo, e: EstadoRoble) => (
    <span class={`rob-f is-${e}`}>
      <Ficha n={n} e={MARCO[e]} {...(e === 'curso' ? { savia: hecho(game) } : {})} />
      {e === 'cola' && (
        <b class="rob-turno">
          {t('roble.ventana.turno', { n: r.cola.findIndex((x) => x.id === n.id) + 1 })}
        </b>
      )}
    </span>
  );
  const nodoA = (n: Nodo) => {
    const e = est(n);
    const p = precioDe(n);
    return (
      <button
        key={n.id}
        type="button"
        class={`hab-n rob-n is-${e} ${sel === n.id ? 'is-sel' : ''}`}
        aria-pressed={sel === n.id}
        aria-label={t('roble.ventana.nodo', {
          nombre: nombre(n, e),
          estado: t(`roble.ventana.estado.${e}`),
        })}
        onClick={() => {
          setSel(sel === n.id ? null : n.id);
          if (n.rama) setMira(n.rama);
          setAbierta(false);
        }}
      >
        {dibujo(n, e)}
        <span class="hab-n-nom">
          {e !== 'oculto' && nombre(n, e)}
          {e === 'puede' && (
            <em class={game.gold < p.gold || !hasMats(game, p.mats) ? 'is-corto' : ''}>
              <Icon name="coin" size={10} />
              {numero(p.gold)}
            </em>
          )}
        </span>
      </button>
    );
  };
  const arbol = (x: RamaId) => (
    <ArbolRama
      key={x}
      raiz={todos.filter((n) => !n.rama)}
      nodos={todos.filter((n) => n.rama === x)}
      lvl={visto}
      vida={(n) => {
        const e = est(n);
        if (e === 'hecho') return 'hecho';
        return e === 'curso' || e === 'cola' || e === 'puede' ? 'brote' : 'nada';
      }}
      sel={sel}
      abajo
      planta={nivel}
      pinta={nodoA}
      aqui={t('roble.ventana.visto', { clase, n: visto })}
    />
  );

  /* ---------- El detalle ---------- */

  const detalle = () => {
    const n = sel ? todos.find((x) => x.id === sel) : undefined;
    if (!n) return null;
    const e = est(n);
    const tapa = e === 'oculto' || e === 'secreto';
    const c = tonoDe(n);
    const recarga = recargaDe(n);
    const p = precioDe(n);
    const planta = plantaDe(n);
    const why = e === 'puede' ? porQueNo(game, n.id) : null;
    const sitio = r.cola.findIndex((x) => x.id === n.id);
    const lista = tiempos[sitio];
    const pergamino = n.requisitos.some((x) => x.k === 'pergamino');
    // Lo que pide la sala, con lo que ya está.
    const reqs: [boolean, string][] = [];
    if (e === 'puede' || e === 'planta' || tapa) {
      reqs.push([
        e !== 'oculto',
        t('roble.ventana.req.visto', { clase: clase.toLowerCase(), n: n.nivel }),
      ]);
      if (pergamino) reqs.push([e !== 'secreto', t('roble.ventana.req.pergamino')]);
      reqs.push([nivel >= planta, t('roble.ventana.req.planta', { n: planta })]);
    }
    const pueden = game.heroes.filter((h) => h.cls === cls && h.lvl >= n.nivel);
    const nota =
      e === 'hecho'
        ? t(n.rama ? 'roble.ventana.hecho' : 'roble.ventana.de_salida', { n: n.nivel })
        : tapa || e === 'pronto'
          ? null
          : pueden.length
            ? t('roble.ventana.pueden', { lista: list(pueden.map((h) => h.name.split(' ')[0]!)) })
            : t('roble.ventana.nadie', { n: n.nivel });
    return (
      <section class="hab-det" aria-live="polite">
        <div class="hab-det-c">
          {dibujo(n, e)}
          <div>
            <h4>{nombre(n, e)}</h4>
            <p class="hab-tipo">
              {c !== 'gris' && !tapa && <i class="hab-cuad" style={{ background: hex(c) }} />}
              {tapa || c === 'gris'
                ? t(`ficha.habilidades.tipo.${tapa ? e : n.k}`)
                : t('ficha.habilidades.tipo_color', {
                    tipo: t(`ficha.habilidades.tipo.${n.k}`),
                    color: t(`ficha.habilidades.color.${c}`),
                  })}
            </p>
          </div>
          <button
            type="button"
            class="hab-b-x"
            aria-label={t('roble.ventana.cerrar_detalle')}
            onClick={() => setSel(null)}
          >
            <PixIcon id="equis" color="currentColor" size={12} />
          </button>
        </div>
        <p class="hab-tx">
          {e === 'secreto'
            ? t('ficha.habilidades.secreto_texto')
            : e === 'oculto'
              ? t('ficha.habilidades.oculto_texto', { n: n.nivel })
              : textoNodo(n)}
        </p>
        {recarga !== null && !tapa && (
          <p class="hab-datos">
            <span>
              {t('ficha.habilidades.recarga')} <b>{t('ficha.habilidades.seg', { n: recarga })}</b>
            </span>
            {n.k === 'reaccion' && (
              <span>
                <QuienIcon quien={RESPUESTAS[n.respuesta].quien} color="currentColor" />{' '}
                {t(`peleas.quien.${RESPUESTAS[n.respuesta].quien}`)}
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
        {(e === 'puede' || e === 'planta') && (
          <p class="rob-precio">
            <span class={game.gold < p.gold ? 'is-corto' : ''}>
              <Icon name="coin" size={12} /> {numero(p.gold)}
            </span>
            <MatCost game={game} mats={p.mats} />
            <span>
              <Icon name="reloj" size={12} /> {diasTexto(diasDe(game, n))}
            </span>
          </p>
        )}
        {(e === 'curso' || e === 'cola') && (
          <p class="rob-precio">
            <span>
              <Icon name="reloj" size={12} />{' '}
              {lista == null
                ? t('roble.ventana.parada')
                : e === 'curso'
                  ? t('roble.ventana.falta', { tiempo: diasTexto(lista) })
                  : t('roble.ventana.lista', { tiempo: diasTexto(lista) })}
            </span>
          </p>
        )}
        {nota && <p class="rob-nota">{nota}</p>}
        {e === 'planta' && nivel > 0 && (
          <div class="hab-bots">
            <button type="button" class="hab-b-liso" onClick={onSala}>
              {t('roble.ventana.mejorar')}
            </button>
          </div>
        )}
        {e === 'puede' && (
          <>
            <div class="hab-bots">
              <button
                type="button"
                class="hab-b-oro"
                {...apagado(why)}
                onClick={() => onAct({ type: 'robleInvestiga', id: n.id })}
              >
                {t(r.cola.length ? 'roble.ventana.poner_en_espera' : 'roble.ventana.investigar')}
              </button>
            </div>
            <Why why={why} />
          </>
        )}
        {(e === 'curso' || e === 'cola') && (
          <>
            <div class="hab-bots">
              <button type="button" class="hab-b-liso" onClick={() => quita(n.id)}>
                {seguro === n.id
                  ? t('roble.ventana.quitar_seguro')
                  : t(e === 'curso' ? 'roble.ventana.dejar' : 'roble.ventana.quitar')}
              </button>
              {sitio > 1 && (
                <button
                  type="button"
                  class="hab-b-liso"
                  onClick={() => onAct({ type: 'robleAdelanta', i: sitio })}
                >
                  {t('roble.ventana.adelanta')}
                </button>
              )}
            </div>
            <p class="rob-nota">
              {e === 'curso' && r.hecho > 0
                ? t('roble.ventana.devuelve_parte', { pct: Math.round(100 * ROBLE_DEVUELVE) })
                : t('roble.ventana.devuelve_todo')}
            </p>
          </>
        )}
      </section>
    );
  };

  const ramas = ramasDe(cls);
  return (
    <div class="card-backdrop rob-fondo" onClick={onClose}>
      <div
        class={`hab rob rob-piel ${ancha ? 'is-ancha' : ''}`}
        role="dialog"
        aria-label={t('roble.nombre')}
        onClick={(e) => e.stopPropagation()}
      >
        {cabeza}
        {aviso()}
        {ancha ? (
          <div class="rob-ancho">
            <aside>
              {detalle() ?? <p class="rob-nada rob-toca">{t('roble.ventana.toca')}</p>}
              {obra}
            </aside>
            <div class="rob-der">
              {clases}
              {dos ? (
                <div class="rob-dos">
                  {ramas.map((x) => (
                    <section key={x} aria-label={nomRama(x)}>
                      <header class="rob-tit">
                        <h4>{nomRama(x)}</h4>
                        {lema(x)}
                        {marcas(x)}
                      </header>
                      {arbol(x)}
                    </section>
                  ))}
                </div>
              ) : (
                <>
                  {pestanas}
                  {arbol(mira)}
                </>
              )}
            </div>
          </div>
        ) : (
          <>
            {obra}
            {clases}
            {pestanas}
            {lema(mira)}
            {arbol(mira)}
            {detalle()}
          </>
        )}
      </div>
    </div>
  );
}
