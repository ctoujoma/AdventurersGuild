/**
 * La pestaña «Tácticas» de la ficha del héroe (T4.5, CB9, con Beta; maquetas de F4, láminas e1 y
 * e2, y L14–L17): qué ataque y qué respuesta lleva, del abanico de su clase (se abren con el
 * nivel), y sus reglas («macros»: si pasa esto, haz esto), de arriba abajo, que se reordenan
 * arrastrando. Las sigue cuando no le tocas: en las peleas que se resuelven solas y con «Auto».
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { ATK_FAMILY, ATK_ICON, FAMILY_HEX, RESP_ICON } from '../art/intenciones';
import {
  CLASES,
  CONDICIONES,
  MAX_REGLAS,
  RESPUESTAS,
  condicionDeSerie,
  kitDe,
  levanta,
  mismasReglas,
  reglasDeSerie,
  tacticasDe,
  type AtaqueId,
  type Condicion,
  type Kit,
  type RespuestaId,
  type Tactica,
} from '../core/clases';
import { stops, strikes } from '../core/fight';
import type { Hero } from '../core/model';
import { CLASS_NAMES } from '../data/labels';
import { MOVES, type MoveId } from '../core/movimientos';
import { list, t } from '../textos';
import { Icon } from './icons';
import { PixIcon } from './PixIcon';

const MOVS = Object.keys(MOVES) as MoveId[];

/** Los movimientos que para (o corta) ese botón: las variantes de «si un enemigo avisa de…». */
function paraQue(usa: Tactica['usa'], kit: { ataque: AtaqueId; respuesta: RespuestaId }): MoveId[] {
  if (usa === 'respuesta') return MOVS.filter((m) => stops(kit.respuesta, m));
  const a = kit.ataque;
  return a === 'punalada' || a === 'bola' ? MOVS.filter((m) => strikes(a, m)) : [];
}

/** El texto de una condición (el de la regla y el del desplegable). */
export function condicionTexto(c: Condicion): string {
  switch (c.si) {
    case 'aliado_bajo':
    case 'yo_bajo':
      return t(`ficha.tacticas.cond.${c.si}`, { pct: Math.round(c.bajo * 100) });
    case 'enemigos':
      return t('ficha.tacticas.cond.enemigos', { n: c.n });
    case 'intencion':
      return c.mov
        ? t('ficha.tacticas.cond.intencion_mov', {
            movimiento: t(`peleas.movimientos.${c.mov}.nombre`).toLowerCase(),
          })
        : t('ficha.tacticas.cond.intencion');
    default:
      return t(`ficha.tacticas.cond.${c.si}`);
  }
}

const valorDe = (c: Condicion) => (c.si === 'intencion' && c.mov ? `intencion:${c.mov}` : c.si);

/** La condición de un valor del desplegable (con las cifras de la que había, si es la misma). */
function deValor(v: string, antes: Condicion): Condicion {
  const [si, mov] = v.split(':') as [Condicion['si'], MoveId | undefined];
  if (si === 'intencion') return mov ? { si, mov } : { si };
  if (si === antes.si) return antes;
  return condicionDeSerie(si);
}

/** Las condiciones que tienen sentido para ese botón (y sus variantes de intención). */
function opciones(
  usa: Tactica['usa'],
  kit: { ataque: AtaqueId; respuesta: RespuestaId },
): { v: string; label: string }[] {
  const out: { v: string; label: string }[] = [];
  for (const c of CONDICIONES) {
    if (!c.usa.includes(usa)) continue;
    if (c.si === 'caido' && !levanta(kit.respuesta)) continue;
    if (c.si === 'intencion') {
      const movs = paraQue(usa, kit);
      if (!movs.length) continue;
      out.push({ v: 'intencion', label: t('ficha.tacticas.cond.intencion') });
      if (movs.length > 1)
        for (const m of movs)
          out.push({ v: `intencion:${m}`, label: condicionTexto({ si: 'intencion', mov: m }) });
      continue;
    }
    const base = condicionDeSerie(c.si);
    out.push({
      v: c.si,
      label:
        base.si === 'aliado_bajo' || base.si === 'yo_bajo'
          ? t(`ficha.tacticas.cond.${base.si}_x`)
          : base.si === 'enemigos'
            ? t('ficha.tacticas.cond.enemigos_x')
            : condicionTexto(base),
    });
  }
  return out;
}

/** Si una regla sigue valiendo con lo que lleva (al cambiar de respuesta, p. ej.). */
const vale = (x: Tactica, kit: { ataque: AtaqueId; respuesta: RespuestaId }) =>
  opciones(x.usa, kit).some((o) => o.v === valorDe(x.cuando));

/** Sube o baja la cifra de una condición (el umbral o cuántos enemigos). */
function ajusta(c: Condicion, d: number): Condicion {
  if (c.si === 'aliado_bajo' || c.si === 'yo_bajo')
    return { ...c, bajo: Math.round(Math.min(0.9, Math.max(0.1, c.bajo + d * 0.1)) * 10) / 10 };
  if (c.si === 'enemigos') return { ...c, n: Math.min(6, Math.max(2, c.n + d)) };
  return c;
}

const fams = (f: readonly string[]) =>
  list(
    f.map((x) => t(`peleas.leyenda.familias.${x}.nombre`).toLowerCase()),
    'y',
  );

interface Props {
  hero: Hero;
  /** Guardar lo que lleva (`null`: todo de serie). Sin esto, solo se mira. */
  onKit?: (kit: Kit | null) => void;
}

export function HeroTacticas({ hero: h, onKit }: Props) {
  const kit = kitDe(h.cls, h.lvl, h.kit);
  const reglas = tacticasDe(h.cls, h.lvl, h.kit);
  const serie = reglasDeSerie(h.cls, kit.ataque);
  const propias = !!h.kit?.tacticas && !mismasReglas(reglas, serie);
  const nombre = h.name.split(' ')[0]!;
  const clase = CLASES[h.cls];
  /** Mientras se arrastra una regla: su orden provisional y cuál se lleva. */
  const [arrastre, setArrastre] = useState<{ from: number; orden: Tactica[] } | null>(null);
  const lista = useRef<HTMLOListElement>(null);

  const guarda = (k: Kit) => {
    const limpio: Kit = { ...k };
    if (limpio.tacticas) {
      const nk = kitDe(h.cls, h.lvl, limpio);
      const s = reglasDeSerie(h.cls, nk.ataque);
      // Las de serie (con lo que lleva) no se guardan: así siguen al ataque que elija.
      const ts = limpio.tacticas.filter((x) => vale(x, nk));
      if (mismasReglas(ts, s)) delete limpio.tacticas;
      else limpio.tacticas = ts;
    }
    if (!limpio.ataque) delete limpio.ataque;
    if (!limpio.respuesta) delete limpio.respuesta;
    onKit?.(Object.keys(limpio).length ? limpio : null);
  };
  const reglasGuarda = (ts: Tactica[]) => guarda({ ...h.kit, tacticas: ts });

  // Arrastrar para reordenar (ratón y dedo): la regla sobre la que está el puntero toma su sitio.
  useEffect(() => {
    if (!arrastre) return;
    const move = (e: PointerEvent) => {
      const el = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest<HTMLElement>('[data-regla]');
      if (!el || !lista.current?.contains(el)) return;
      const to = Number(el.dataset.regla);
      if (to === arrastre.from) return;
      const orden = [...arrastre.orden];
      const [x] = orden.splice(arrastre.from, 1);
      orden.splice(to, 0, x!);
      setArrastre({ from: to, orden });
    };
    const up = () => {
      reglasGuarda(arrastre.orden);
      setArrastre(null);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [arrastre]);

  const vista = arrastre?.orden ?? reglas;
  const mover = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= reglas.length) return;
    const orden = [...reglas];
    [orden[i], orden[j]] = [orden[j]!, orden[i]!];
    reglasGuarda(orden);
  };
  const cambia = (i: number, x: Tactica) => reglasGuarda(reglas.map((r, k) => (k === i ? x : r)));

  const tarjetas = (kind: 'ataque' | 'respuesta') => {
    const items = kind === 'ataque' ? clase.ataques : clase.respuestas;
    const puesto = kind === 'ataque' ? kit.ataque : kit.respuesta;
    return (
      <div class="htac-abanico" role="radiogroup" aria-label={t(`ficha.tacticas.${kind}_titulo`)}>
        {items.map(({ id, nivel }) => {
          const abierto = nivel <= h.lvl;
          const lleva = id === puesto;
          const fam =
            kind === 'respuesta'
              ? RESPUESTAS[id as RespuestaId].paran[0]
              : ATK_FAMILY[id as AtaqueId];
          const color = fam ? FAMILY_HEX[fam] : '#feae34';
          const icon = kind === 'ataque' ? ATK_ICON[id as AtaqueId] : RESP_ICON[id as RespuestaId];
          const name =
            kind === 'ataque'
              ? t(`peleas.habilidades.${id}.nombre`)
              : t(`peleas.respuestas.${id}.nombre`);
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={lleva}
              class={`htac-card ${lleva ? 'is-on' : ''} ${abierto ? '' : 'is-locked'}`}
              style={{ '--c': color }}
              disabled={!abierto || !onKit}
              onClick={() => guarda({ ...h.kit, [kind]: id })}
            >
              {abierto ? (
                <PixIcon id={icon} color={color} size={16} />
              ) : (
                <Icon name="candado" size={14} />
              )}
              <b>{name}</b>
              <small>
                {lleva
                  ? t('ficha.tacticas.lleva')
                  : abierto
                    ? kind === 'respuesta'
                      ? t('ficha.tacticas.para', {
                          familias: fams(RESPUESTAS[id as RespuestaId].paran),
                        })
                      : t('ficha.tacticas.elegir')
                    : t('ficha.tacticas.abre', { n: nivel })}
              </small>
            </button>
          );
        })}
      </div>
    );
  };

  const nombreDe = (usa: Tactica['usa']) =>
    usa === 'ataque'
      ? t(`peleas.habilidades.${kit.ataque}.nombre`)
      : t(`peleas.respuestas.${kit.respuesta}.nombre`);
  const resp = RESPUESTAS[kit.respuesta];

  return (
    <section class="htac" aria-label={t('ficha.tacticas.pestana')}>
      <p class="htac-intro">{t('ficha.tacticas.intro', { nombre })}</p>

      <h4 class="ficha-sec">{t('ficha.tacticas.ataque_titulo')}</h4>
      {tarjetas('ataque')}
      <p
        class="htac-desc"
        style={{ '--c': ATK_FAMILY[kit.ataque] ? FAMILY_HEX[ATK_FAMILY[kit.ataque]!] : '#feae34' }}
      >
        <b>{t(`peleas.habilidades.${kit.ataque}.nombre`)}</b> · {t(`peleas.ataques.${kit.ataque}`)}
      </p>

      <h4 class="ficha-sec">{t('ficha.tacticas.respuesta_titulo')}</h4>
      {tarjetas('respuesta')}
      <p class="htac-desc" style={{ '--c': FAMILY_HEX[resp.paran[0]!] }}>
        <b>{t(`peleas.respuestas.${kit.respuesta}.nombre`)}</b> ·{' '}
        {t(`peleas.respuestas.${kit.respuesta}.texto`)}
      </p>

      <h4 class="ficha-sec">
        {t('ficha.tacticas.reglas_titulo')}{' '}
        <small>
          ·{' '}
          {propias
            ? t('ficha.tacticas.propias')
            : t('ficha.tacticas.de_serie', {
                clase: CLASS_NAMES[h.cls][h.sex === 'f' ? 'f' : 'm'].toLowerCase(),
              })}
        </small>
      </h4>
      <p class="htac-intro">{t('ficha.tacticas.reglas_intro')}</p>
      <ol class={`htac-reglas ${arrastre ? 'is-dragging' : ''}`} ref={lista}>
        {vista.map((x, i) => {
          const cambiada = propias && !(serie[i] && mismasReglas([x], [serie[i]!]));
          const ops = opciones(x.usa, kit);
          const ajustable =
            x.cuando.si === 'aliado_bajo' ||
            x.cuando.si === 'yo_bajo' ||
            x.cuando.si === 'enemigos';
          return (
            <li
              key={i}
              data-regla={i}
              class={`htac-regla ${cambiada ? 'is-changed' : ''} ${arrastre?.from === i ? 'is-held' : ''}`}
            >
              <span class="htac-n">{i + 1}</span>
              <select
                class="htac-cond"
                aria-label={t('ficha.tacticas.condicion', { n: i + 1 })}
                value={valorDe(x.cuando)}
                disabled={!onKit}
                onChange={(e) =>
                  cambia(i, {
                    ...x,
                    cuando: deValor((e.target as HTMLSelectElement).value, x.cuando),
                  })
                }
              >
                {ops.map((o) => (
                  <option key={o.v} value={o.v}>
                    {o.v === valorDe(x.cuando) ? condicionTexto(x.cuando) : o.label}
                  </option>
                ))}
              </select>
              {ajustable && onKit && (
                <span class="htac-cifra">
                  <button
                    type="button"
                    class="btn btn-wood"
                    aria-label={t('ficha.tacticas.menos')}
                    onClick={() => cambia(i, { ...x, cuando: ajusta(x.cuando, -1) })}
                  >
                    −
                  </button>
                  <button
                    type="button"
                    class="btn btn-wood"
                    aria-label={t('ficha.tacticas.mas')}
                    onClick={() => cambia(i, { ...x, cuando: ajusta(x.cuando, 1) })}
                  >
                    +
                  </button>
                </span>
              )}
              <span class="htac-flecha" aria-hidden="true">
                →
              </span>
              <select
                class={`htac-accion is-${x.usa}`}
                aria-label={t('ficha.tacticas.accion', { n: i + 1 })}
                value={x.usa}
                disabled={!onKit}
                onChange={(e) => {
                  const usa = (e.target as HTMLSelectElement).value as Tactica['usa'];
                  const y = { usa, cuando: x.cuando };
                  cambia(i, vale(y, kit) ? y : { usa, cuando: { si: 'listo' } });
                }}
              >
                <option value="ataque">{nombreDe('ataque')}</option>
                <option value="respuesta">{nombreDe('respuesta')}</option>
              </select>
              {cambiada && <em class="htac-chip">{t('ficha.tacticas.cambiada')}</em>}
              {onKit && (
                <span class="htac-mandos">
                  <button
                    type="button"
                    class="htac-asa"
                    aria-label={t('ficha.tacticas.mover', { n: i + 1 })}
                    title={t('ficha.tacticas.mover', { n: i + 1 })}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      setArrastre({ from: i, orden: [...reglas] });
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowUp') mover(i, -1);
                      else if (e.key === 'ArrowDown') mover(i, 1);
                      else return;
                      e.preventDefault();
                    }}
                  >
                    ⠿
                  </button>
                  <button
                    type="button"
                    class="htac-quitar"
                    aria-label={t('ficha.tacticas.quitar', { n: i + 1 })}
                    title={t('ficha.tacticas.quitar', { n: i + 1 })}
                    onClick={() => reglasGuarda(reglas.filter((_, k) => k !== i))}
                  >
                    <Icon name="close" size={10} />
                  </button>
                </span>
              )}
            </li>
          );
        })}
        {!vista.length && <li class="htac-vacia">{t('ficha.tacticas.vacia')}</li>}
      </ol>
      {onKit && (
        <div class="htac-botones">
          <button
            type="button"
            class="btn btn-wood"
            disabled={reglas.length >= MAX_REGLAS}
            title={reglas.length >= MAX_REGLAS ? t('ficha.tacticas.tope', { n: MAX_REGLAS }) : ''}
            onClick={() => reglasGuarda([...reglas, { usa: 'ataque', cuando: { si: 'listo' } }])}
          >
            <Icon name="plus" size={12} /> {t('ficha.tacticas.anadir')}
          </button>
          <button
            type="button"
            class="btn btn-wood"
            disabled={!h.kit?.tacticas}
            onClick={() => {
              const rest = { ...h.kit };
              delete rest.tacticas;
              guarda(rest);
            }}
          >
            {t('ficha.tacticas.serie')}
          </button>
        </div>
      )}
      <p class="trait-legend">{t('ficha.tacticas.manda')}</p>
    </section>
  );
}
