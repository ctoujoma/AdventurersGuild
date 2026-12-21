/**
 * El panel «Habilidades» del héroe (R3 4d, con Beta; maqueta aprobada en `tools/r3-4d2.html`):
 * una ventana aparte desde la ficha. Arriba, sus ranuras (especial, reacción y, desde el 15, un
 * segundo especial); abajo, el árbol de su clase: el nodo inicial y sus dos ramas. Tocar un nodo
 * abierto lo pone en su ranura (al 15, con dos especiales, pregunta cuál cambia). La rama se elige
 * desde el 5 y se cambia aquí mismo, mientras no esté fuera.
 *
 * Lo que puede llevar lo dice `core/arboles.ts` (`puede`, `falta`, `visible`); lo guarda la acción
 * `heroKit` (que lo limpia con `limpiaKit`).
 */
import { Fragment } from 'preact';
import { useState } from 'preact/hooks';
import { FAMILY_HEX, ATK_ICON, RESP_ICON, type IconId } from '../art/intenciones';
import {
  ARBOLES,
  ELIGE_RAMA,
  SEGUNDO_ESPECIAL,
  falta,
  puede,
  ramasDe,
  visible,
  type ArbolState,
  type Nodo,
  type RamaId,
} from '../core/arboles';
import {
  RESPUESTAS,
  kitDe,
  type AtaqueId,
  type Kit,
  type KitPelea,
  type Quien,
} from '../core/clases';
import type { Hero } from '../core/model';
import { CLASS_NAMES } from '../data/labels';
import { t } from '../textos';
import { GESTOS } from '../world/visor/gestos';
import { Icon } from './icons';
import { PixIcon, QuienIcon } from './PixIcon';

/** El color de un especial (el de su gesto) o de una reacción (el de lo que para). */
const colorAtk = (a: AtaqueId) => FAMILY_HEX[GESTOS[a]?.color ?? 'golpe'];
const colorNodo = (n: Nodo): string =>
  n.k === 'especial'
    ? colorAtk(n.ataque)
    : n.k === 'reaccion'
      ? FAMILY_HEX[RESPUESTAS[n.respuesta].color]
      : FAMILY_HEX.golpe;

/** El nombre de lo que hay en un nodo. */
function nombreNodo(n: Nodo): string {
  switch (n.k) {
    case 'pasiva':
      return t(`peleas.pasivas.${n.pasiva}.nombre`);
    case 'especial':
      return t(`peleas.habilidades.${n.ataque}.nombre`);
    case 'reaccion':
      return t(`peleas.respuestas.${n.respuesta}.nombre`);
    case 'mejora': {
      const de =
        n.de in RESPUESTAS
          ? `peleas.respuestas.${n.de}.nombre`
          : `peleas.habilidades.${n.de}.nombre`;
      return t('ficha.habilidades.mejora', { nombre: t(de) });
    }
    case 'pronto':
      return t('ficha.habilidades.pronto');
  }
}

/** Si lo lleva (en una ranura, su pasiva o una mejora de lo que lleva). */
function lleva(n: Nodo, k: KitPelea): boolean {
  switch (n.k) {
    case 'pasiva':
      return true;
    case 'especial':
      return n.ataque === k.ataque || n.ataque === k.ataque2;
    case 'reaccion':
      return n.respuesta === k.respuesta;
    case 'mejora':
      return k.mejoras.includes(n.de);
    case 'pronto':
      return false;
  }
}

type Estado = 'eq' | 'ok' | 'otra' | 'inv' | 'lk' | 'sec' | 'pronto';

/** Cómo está un nodo para este héroe, y la línea de debajo. */
function estado(n: Nodo, h: Hero, k: KitPelea, st?: ArbolState): [Estado, string] {
  if (n.k === 'pronto') return ['pronto', ''];
  if (!visible(n, st)) return ['sec', ''];
  if (lleva(n, k)) return ['eq', t('ficha.habilidades.estado.lleva')];
  if (n.rama && n.rama !== k.rama)
    return [
      'otra',
      t(k.rama ? 'ficha.habilidades.estado.otra_rama' : 'ficha.habilidades.estado.elige_rama'),
    ];
  if (puede(n, { cls: h.cls, lvl: h.lvl, rama: k.rama }, st))
    return ['ok', t(`ficha.habilidades.tipo.${n.k}`)];
  const f = falta(n, { cls: h.cls, lvl: h.lvl, rama: k.rama }, st);
  const nv = f.find((r) => r.k === 'nivel');
  if (nv && nv.k === 'nivel') return ['lk', t('ficha.habilidades.estado.nivel', { n: nv.n })];
  if (f.some((r) => r.k === 'pergamino')) return ['inv', t('ficha.habilidades.estado.pergamino')];
  return ['inv', t('ficha.habilidades.estado.investigar')];
}

const NIVELES = [5, 8, 10, 12, 15];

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
  /** Al 15, con dos especiales: el que se iba a poner, esperando a saber cuál cambia. */
  const [cual, setCual] = useState<AtaqueId | null>(null);
  const puedeTocar = !!onKit && !lock;
  const guarda = (cambio: Partial<Kit>) => {
    if (!onKit) return;
    const base: Kit = { ...h.kit, ...(k.rama ? { rama: k.rama } : {}) };
    onKit({ ...base, ...cambio });
  };
  const pon = (n: Nodo) => {
    if (!puedeTocar) return;
    if (n.k === 'reaccion') guarda({ respuesta: n.respuesta });
    else if (n.k === 'especial') {
      if (h.lvl < SEGUNDO_ESPECIAL) guarda({ ataque: n.ataque });
      else if (!k.ataque2) guarda({ ataque: k.ataque, ataque2: n.ataque });
      else setCual(n.ataque);
    }
  };
  const ramaNueva = (r: RamaId) => {
    if (!puedeTocar || r === k.rama) return;
    // Lo de la otra rama cae solo (`limpiaKit`); lo del nodo inicial se queda.
    guarda({ rama: r });
  };
  const nodos = ARBOLES[h.cls];
  const raiz = nodos.filter((n) => !n.rama);
  const ramas = ramasDe(h.cls);

  const nodoBtn = (n: Nodo) => {
    const [e, sub] = estado(n, h, k, arbol);
    const tocable = puedeTocar && e === 'ok' && (n.k === 'especial' || n.k === 'reaccion');
    const name = e === 'sec' ? '?' : nombreNodo(n);
    return (
      <button
        key={n.id}
        type="button"
        class={`hab-nodo is-${e}`}
        style={{ '--c': colorNodo(n) }}
        disabled={!tocable}
        aria-pressed={e === 'eq'}
        onClick={() => pon(n)}
      >
        {name}
        {sub && <small>{sub}</small>}
        {n.k === 'reaccion' && e !== 'sec' && (
          <QuienIcon quien={RESPUESTAS[n.respuesta].quien} color="currentColor" />
        )}
      </button>
    );
  };

  const ranura = (
    label: string,
    nombre: string | null,
    color: string,
    texto?: string,
    icon?: IconId,
    quien?: Quien,
  ) => (
    <div class={`hab-ranura ${nombre ? '' : 'is-vacia'}`} style={{ '--c': color }}>
      <span>{label}</span>
      {quien && <QuienIcon quien={quien} color="currentColor" />}
      <b>
        {icon && <PixIcon id={icon} color={color} size={14} />}
        {nombre ?? '—'}
      </b>
      {texto && <i>{texto}</i>}
    </div>
  );

  return (
    <div class="equip-scrim" onClick={onClose}>
      <div
        class="equip-pop hab-pop"
        role="dialog"
        aria-label={t('ficha.habilidades.titulo', { nombre: h.name })}
        onClick={(e) => e.stopPropagation()}
      >
        <h4>
          {t('ficha.habilidades.titulo', { nombre: h.name.split(' ')[0]! })}
          <button
            class="btn-icon"
            data-tut="cerrar"
            aria-label={t('ficha.herocard.cerrar')}
            onClick={onClose}
          >
            <Icon name="close" size={10} />
          </button>
        </h4>
        <div class="hab-top">
          <span>
            {CLASS_NAMES[h.cls][h.sex === 'f' ? 'f' : 'm']} ·{' '}
            {t('ficha.habilidades.nivel', { n: h.lvl })}
          </span>
          {h.lvl < ELIGE_RAMA ? (
            <small>{t('ficha.habilidades.rama_al', { n: ELIGE_RAMA })}</small>
          ) : (
            <div class="hab-ramas" role="radiogroup" aria-label={t('ficha.habilidades.rama')}>
              {ramas.map((r) => (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={r === k.rama}
                  class={`hab-rama ${r === k.rama ? 'is-on' : ''}`}
                  disabled={!puedeTocar}
                  onClick={() => ramaNueva(r)}
                >
                  {t(`peleas.ramas.${r}.nombre`)}
                </button>
              ))}
            </div>
          )}
        </div>
        {lock && <p class="row-sub gear-lock">{lock}</p>}
        <div class="hab-ranuras">
          {ranura(
            t('ficha.habilidades.tipo.especial'),
            t(`peleas.habilidades.${k.ataque}.nombre`),
            colorAtk(k.ataque),
            t(`peleas.ataques.${k.ataque}`),
            ATK_ICON[k.ataque],
          )}
          {ranura(
            t('ficha.habilidades.tipo.reaccion'),
            t(`peleas.respuestas.${k.respuesta}.nombre`),
            FAMILY_HEX[RESPUESTAS[k.respuesta].color],
            t(`peleas.respuestas.${k.respuesta}.texto`),
            RESP_ICON[k.respuesta],
            RESPUESTAS[k.respuesta].quien,
          )}
          {h.lvl >= SEGUNDO_ESPECIAL ? (
            <div class="hab-ranura-2">
              {ranura(
                t('ficha.habilidades.especial2'),
                k.ataque2 ? t(`peleas.habilidades.${k.ataque2}.nombre`) : null,
                k.ataque2 ? colorAtk(k.ataque2) : FAMILY_HEX.negro,
                k.ataque2 ? t(`peleas.ataques.${k.ataque2}`) : undefined,
                k.ataque2 ? ATK_ICON[k.ataque2] : undefined,
              )}
              {k.ataque2 && puedeTocar && (
                <button
                  type="button"
                  class="btn btn-wood btn-sm"
                  onClick={() => guarda({ ataque2: undefined })}
                >
                  {t('ficha.habilidades.quitar')}
                </button>
              )}
            </div>
          ) : (
            ranura(
              t('ficha.habilidades.especial2_al', { n: SEGUNDO_ESPECIAL }),
              null,
              FAMILY_HEX.negro,
            )
          )}
        </div>
        {cual && (
          <div class="hab-cual" role="group" aria-label={t('ficha.habilidades.cual')}>
            <b>{t('ficha.habilidades.cual')}</b>
            {[k.ataque, k.ataque2!].map((a, i) => (
              <button
                key={a}
                type="button"
                class="btn btn-wood btn-sm"
                onClick={() => {
                  guarda(
                    i === 0
                      ? { ataque: cual, ataque2: k.ataque2 }
                      : { ataque: k.ataque, ataque2: cual },
                  );
                  setCual(null);
                }}
              >
                {t(`peleas.habilidades.${a}.nombre`)}
              </button>
            ))}
            <button type="button" class="btn btn-sm" onClick={() => setCual(null)}>
              {t('ficha.habilidades.no')}
            </button>
          </div>
        )}
        <div class="hab-arbol" style={{ '--n': ramas.length }}>
          <span class="hab-nv">{t('ficha.habilidades.nv', { n: 1 })}</span>
          <div class="hab-raiz">{raiz.map(nodoBtn)}</div>
          <span />
          {ramas.map((r) => (
            <div key={r} class={`hab-rama-tit ${r === k.rama ? 'is-on' : ''}`}>
              {t(`peleas.ramas.${r}.nombre`)}
            </div>
          ))}
          {NIVELES.map((lv) => (
            <Fragment key={lv}>
              <span class="hab-nv">{t('ficha.habilidades.nv', { n: lv })}</span>
              {ramas.map((r) => (
                <div key={r} class="hab-celda">
                  {nodos.filter((n) => n.rama === r && n.nivel === lv).map(nodoBtn)}
                </div>
              ))}
            </Fragment>
          ))}
        </div>
        <p class="hab-ley">
          <span class="is-eq">{t('ficha.habilidades.ley.lleva')}</span>
          <span>{t('ficha.habilidades.ley.toca')}</span>
          <span class="is-inv">{t('ficha.habilidades.ley.investigar')}</span>
          <span class="is-lk">{t('ficha.habilidades.ley.nivel')}</span>
          <span>{t('ficha.habilidades.ley.secreto')}</span>
        </p>
      </div>
    </div>
  );
}
