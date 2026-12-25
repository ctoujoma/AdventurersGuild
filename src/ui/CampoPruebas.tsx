import { ARMAS_DE, type ArmaId } from '../core/armas';
import { useState } from 'preact/hooks';
import { delArbol } from '../core/clases';
import { SEGUNDO_ESPECIAL } from '../core/arboles';
import { isBeta } from '../core/motor/beta';
import { AGUANTE, type Aguante, type HeroeMano, type Montaje, type Prueba } from '../core/campo';
import { EXP_FOE_COUNT } from '../core/expedition';
import type { ExpWeather, Heading } from '../core/model';
import { CLASSES } from '../core/generate';
import type { ClassId } from '../core/party';
import { BOSSES, type BossKind } from '../data/bosses';
import { LEYENDAS, LEYENDA_IDS } from '../data/hilos';
import { CLASS_NAMES } from '../data/labels';
import { t } from '../textos';
import { CampoEfectos } from './CampoEfectos';
import { CampoMuneco } from './CampoMuneco';
import { HORAS, RUMBOS, enemigosDe } from './campoComun';

/**
 * El Campo de pruebas (solo con Beta; `docs/combate-rumbo.md`): una pantalla aparte, desde el
 * menú principal, para probar peleas montadas a mano (y, más adelante, el muñeco y los efectos).
 * Todo sale de los datos del juego: los jefes y enemigos nuevos aparecen solos. No toca la
 * partida: el grupo es una copia y la pelea no da ni quita nada.
 */
interface Props {
  /** Hay partida (se puede usar su grupo). */
  guardado: boolean;
  /** Se puede probar el asalto (la partida abierta, en la taberna). */
  asalto: boolean;
  auto: boolean;
  onAuto: (on: boolean) => void;
  onPelea: (m: Montaje) => void;
  onAsalto: (lvl: number | null) => void;
  onClose: () => void;
}

const TIEMPOS: ExpWeather[] = ['claro', 'lluvia', 'niebla', 'nieve', 'viento', 'polvo', 'tormenta'];
const NIVELES = Array.from({ length: 15 }, (_, i) => i + 1);
const FUERZAS: [string, number][] = [
  ['floja', 0.1],
  ['normal', 0.5],
  ['fuerte', 0.9],
];
const GUARDA = 'campo:montaje';

/** Una semilla nueva (corta, para leerla y escribirla). */
const nuevaSemilla = () => Math.random().toString(36).slice(2, 8);

const DE_SERIE: Montaje = {
  pelea: { kind: 'jefe', boss: 'bestia' },
  grupo: 'serie',
  mano: [
    { cls: 'guerrero', lvl: 5 },
    { cls: 'mago', lvl: 5 },
    { cls: 'clerigo', lvl: 5 },
    { cls: 'picaro', lvl: 5 },
  ],
  lvl: 5,
  hora: null,
  tiempo: null,
  semilla: 'campo',
  aguante: 'nadie',
};

/** El último montaje (se guarda en el navegador para no rehacerlo cada vez). */
function leer(): Montaje {
  try {
    const raw = globalThis.localStorage?.getItem(GUARDA);
    if (raw) return { ...DE_SERIE, ...(JSON.parse(raw) as Partial<Montaje>) };
  } catch {
    // Sin navegador o con algo roto: lo de serie.
  }
  return { ...DE_SERIE, semilla: nuevaSemilla() };
}

/** El valor del desplegable «Contra»: un jefe, un rumbo o el asalto. */
const tipoDe = (p: Prueba): string => (p.kind === 'jefe' ? `jefe:${p.boss}` : `rumbo:${p.heading}`);

export function CampoPruebas(props: Props) {
  const [tab, setTab] = useState<'pelea' | 'muneco' | 'efectos'>('pelea');
  const [m, setM] = useState<Montaje>(leer);
  const [asalto, setAsalto] = useState(false);
  const set = (patch: Partial<Montaje>) => {
    const next = { ...m, ...patch };
    setM(next);
    try {
      globalThis.localStorage?.setItem(GUARDA, JSON.stringify(next));
    } catch {
      // Sin sitio: no pasa nada, se rehace a mano.
    }
  };
  const p = m.pelea;
  const setPelea = (patch: Partial<Extract<Prueba, { kind: 'expedicion' }>>) =>
    p.kind === 'expedicion' && set({ pelea: { ...p, ...patch } });
  const setMano = (i: number, patch: Partial<HeroeMano>) =>
    set({ mano: m.mano.map((x, j) => (j === i ? { ...x, ...patch } : x)) });

  const tipo = (v: string) => {
    if (v === 'asalto') return setAsalto(true);
    setAsalto(false);
    const [k, id] = v.split(':') as [string, string];
    if (k === 'jefe') set({ pelea: { kind: 'jefe', boss: id as BossKind } });
    else
      set({
        pelea: {
          kind: 'expedicion',
          heading: id as Heading,
          foe: 0,
          many: EXP_FOE_COUNT[id as Heading][0],
        },
      });
  };

  const pelea = (
    <div class="campo-cols">
      <div class="campo-col">
        <fieldset class="campo-caja">
          <legend>{t('campo.pelea.enemigos')}</legend>
          <label class="campo-fila">
            <span>{t('campo.pelea.tipo')}</span>
            <select
              value={asalto ? 'asalto' : tipoDe(p)}
              onChange={(e) => tipo(e.currentTarget.value)}
            >
              <optgroup label={t('campo.pelea.jefe')}>
                {(Object.keys(BOSSES) as BossKind[]).map((b) => (
                  <option key={b} value={`jefe:${b}`}>
                    {BOSSES[b].name}
                  </option>
                ))}
              </optgroup>
              {RUMBOS.map((h) => (
                <option key={h} value={`rumbo:${h}`}>
                  {t('campo.pelea.rumbo', { rumbo: t(`expediciones.rumbos.${h}.titulo`) })}
                </option>
              ))}
              <option value="asalto" disabled={!props.asalto}>
                {t('campo.pelea.asalto')}
              </option>
            </select>
          </label>
          {!props.asalto && <p class="tiny">{t('campo.pelea.sin_taberna')}</p>}
          {!asalto && p.kind === 'expedicion' && (
            <>
              <label class="campo-fila">
                <span>{t('campo.pelea.enemigo')}</span>
                <select
                  value={p.guardian ? `g${p.foe}` : String(p.foe)}
                  onChange={(e) => {
                    const v = e.currentTarget.value;
                    const g = v.startsWith('g');
                    const foe = Number(g ? v.slice(1) : v);
                    setPelea({
                      foe,
                      guardian: g,
                      many: g ? 1 : EXP_FOE_COUNT[p.heading][foe],
                    });
                  }}
                >
                  {enemigosDe(p.heading).map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.nombre}
                    </option>
                  ))}
                </select>
              </label>
              {!p.guardian && (
                <label class="campo-fila">
                  <span>{t('campo.pelea.cuantos')}</span>
                  <select
                    value={String(p.many ?? 1)}
                    onChange={(e) => setPelea({ many: Number(e.currentTarget.value) })}
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={String(n)}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label class="campo-fila">
                <span>{t('campo.pelea.lejania')}</span>
                <select
                  value={String(p.dist ?? 6)}
                  onChange={(e) => setPelea({ dist: Number(e.currentTarget.value) })}
                >
                  {NIVELES.slice(0, 12).map((n) => (
                    <option key={n} value={String(n)}>
                      {t('campo.pelea.dias', { n })}
                    </option>
                  ))}
                </select>
              </label>
              <label class="campo-fila">
                <span>{t('campo.pelea.fuerza')}</span>
                <select
                  value={String(p.roll ?? 0.5)}
                  onChange={(e) => setPelea({ roll: Number(e.currentTarget.value) })}
                >
                  {FUERZAS.map(([k, v]) => (
                    <option key={k} value={String(v)}>
                      {t(`campo.pelea.${k}`)}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
        </fieldset>

        <fieldset class="campo-caja">
          <legend>{t('campo.pelea.grupo')}</legend>
          <div class="set-choices" role="radiogroup" aria-label={t('campo.pelea.grupo')}>
            {(['serie', 'guardado', 'mano'] as const)
              .filter((g) => g !== 'guardado' || props.guardado || asalto)
              .map((g) => (
                <button
                  key={g}
                  role="radio"
                  aria-checked={m.grupo === g}
                  class="btn btn-wood"
                  disabled={asalto && g !== 'guardado'}
                  onClick={() => set({ grupo: g })}
                >
                  {t(
                    `campo.pelea.${g === 'serie' ? 'de_serie' : g === 'mano' ? 'a_mano' : 'guardado'}`,
                  )}
                </button>
              ))}
          </div>
          {(m.grupo !== 'mano' || asalto) && (
            <label class="campo-fila">
              <span>{t('campo.pelea.nivel')}</span>
              <select
                value={m.lvl === null ? '' : String(m.lvl)}
                onChange={(e) =>
                  set({ lvl: e.currentTarget.value ? Number(e.currentTarget.value) : null })
                }
              >
                <option value="">{t('campo.pelea.su_nivel')}</option>
                {NIVELES.map((n) => (
                  <option key={n} value={String(n)}>
                    {t('campo.pelea.nivel_n', { n })}
                  </option>
                ))}
              </select>
            </label>
          )}
          {m.grupo === 'mano' &&
            !asalto &&
            m.mano.map((h, i) => {
              // Del árbol entero de su clase (el Campo lo tiene todo abierto).
              const a = delArbol(h.cls);
              return (
                <div class="campo-heroe" key={i}>
                  <select
                    aria-label={t('campo.pelea.clase')}
                    value={h.cls}
                    onChange={(e) =>
                      setMano(i, {
                        cls: e.currentTarget.value as ClassId,
                        ataque: undefined,
                        ataque2: undefined,
                        respuesta: undefined,
                        arma: undefined,
                        leyenda: undefined,
                      })
                    }
                  >
                    {CLASSES.map((c) => (
                      <option key={c} value={c}>
                        {CLASS_NAMES[c].m}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label={t('campo.pelea.nivel')}
                    value={String(h.lvl)}
                    onChange={(e) => {
                      const lvl = Number(e.currentTarget.value);
                      setMano(i, {
                        lvl,
                        ...(lvl < SEGUNDO_ESPECIAL ? { ataque2: undefined } : {}),
                      });
                    }}
                  >
                    {NIVELES.map((n) => (
                      <option key={n} value={String(n)}>
                        {t('campo.pelea.nivel_n', { n })}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label={t('campo.pelea.arma')}
                    value={h.leyenda ?? h.arma ?? ARMAS_DE[h.cls][0]}
                    onChange={(e) => {
                      const v = e.currentTarget.value;
                      const leyenda = LEYENDA_IDS.find((id) => id === v);
                      setMano(
                        i,
                        leyenda
                          ? { leyenda, arma: undefined }
                          : { arma: v as ArmaId, leyenda: undefined },
                      );
                    }}
                  >
                    {ARMAS_DE[h.cls].map((x) => (
                      <option key={x} value={x}>
                        {t(`peleas.armas.nombre.${x}`)}
                      </option>
                    ))}
                    {LEYENDA_IDS.filter((id) => ARMAS_DE[h.cls].includes(LEYENDAS[id].arma)).map(
                      (id) => (
                        <option key={id} value={id}>
                          ★ {t(`objetos.equipo.${id}.nombre`)}
                        </option>
                      ),
                    )}
                  </select>
                  <select
                    aria-label={t('campo.pelea.ataque')}
                    value={h.ataque ?? ''}
                    onChange={(e) =>
                      setMano(i, {
                        ataque: (e.currentTarget.value || undefined) as HeroeMano['ataque'],
                      })
                    }
                  >
                    <option value="">{t('campo.pelea.de_serie_kit')}</option>
                    {a.ataques.map((x) => (
                      <option key={x} value={x}>
                        {t(`peleas.habilidades.${x}.nombre`)}
                      </option>
                    ))}
                  </select>
                  {h.lvl >= SEGUNDO_ESPECIAL && (
                    <select
                      aria-label={t('campo.pelea.ataque2')}
                      value={h.ataque2 ?? ''}
                      onChange={(e) =>
                        setMano(i, {
                          ataque2: (e.currentTarget.value || undefined) as HeroeMano['ataque2'],
                        })
                      }
                    >
                      <option value="">{t('campo.pelea.sin_segundo')}</option>
                      {a.ataques.map((x) => (
                        <option key={x} value={x}>
                          {t(`peleas.habilidades.${x}.nombre`)}
                        </option>
                      ))}
                    </select>
                  )}
                  <select
                    aria-label={t('campo.pelea.respuesta')}
                    value={h.respuesta ?? ''}
                    onChange={(e) =>
                      setMano(i, {
                        respuesta: (e.currentTarget.value || undefined) as HeroeMano['respuesta'],
                      })
                    }
                  >
                    <option value="">{t('campo.pelea.de_serie_kit')}</option>
                    {a.respuestas.map((x) => (
                      <option key={x} value={x}>
                        {t(`peleas.respuestas.${x}.nombre`)}
                      </option>
                    ))}
                  </select>
                  {m.mano.length > 1 && (
                    <button
                      class="btn btn-wood campo-quitar"
                      aria-label={t('campo.pelea.quitar')}
                      title={t('campo.pelea.quitar')}
                      onClick={() => set({ mano: m.mano.filter((_, j) => j !== i) })}
                    >
                      ×
                    </button>
                  )}
                </div>
              );
            })}
          {m.grupo === 'mano' && !asalto && m.mano.length < 4 && (
            <button
              class="btn btn-wood"
              onClick={() => set({ mano: [...m.mano, { cls: 'guerrero', lvl: 5 }] })}
            >
              {t('campo.pelea.anadir')}
            </button>
          )}
        </fieldset>
      </div>

      <div class="campo-col">
        {!asalto && (
          <fieldset class="campo-caja">
            <legend>{t('campo.pelea.escena')}</legend>
            <label class="campo-fila">
              <span>{t('campo.pelea.hora')}</span>
              <select
                value={m.hora === null ? '' : String(m.hora)}
                onChange={(e) =>
                  set({ hora: e.currentTarget.value ? Number(e.currentTarget.value) : null })
                }
              >
                <option value="">{t('campo.pelea.hora_partida')}</option>
                {HORAS.map(([k, h]) => (
                  <option key={k} value={String(h)}>
                    {t(`campo.pelea.horas.${k}`)}
                  </option>
                ))}
              </select>
            </label>
            <label class="campo-fila">
              <span>{t('campo.pelea.tiempo')}</span>
              <select
                value={m.tiempo ?? ''}
                onChange={(e) =>
                  set({ tiempo: (e.currentTarget.value || null) as ExpWeather | null })
                }
              >
                <option value="">{t('campo.pelea.tiempo_sitio')}</option>
                {TIEMPOS.map((w) => (
                  <option key={w} value={w}>
                    {t(`expediciones.diariodias.tiempo.${w}`)}
                  </option>
                ))}
              </select>
            </label>
          </fieldset>
        )}
        {!asalto && (
          <fieldset class="campo-caja">
            <legend>{t('campo.pelea.prueba')}</legend>
            <label class="campo-fila">
              <span>{t('campo.pelea.semilla')}</span>
              <span class="campo-semilla">
                <input
                  value={m.semilla}
                  onInput={(e) => set({ semilla: e.currentTarget.value })}
                  aria-label={t('campo.pelea.semilla')}
                />
                <button
                  class="btn btn-wood"
                  title={t('campo.pelea.semilla_nueva')}
                  aria-label={t('campo.pelea.semilla_nueva')}
                  onClick={() => set({ semilla: nuevaSemilla() })}
                >
                  🎲
                </button>
              </span>
            </label>
            <p class="tiny">{t('campo.pelea.semilla_ayuda')}</p>
            <div class="campo-fila">
              <span>{t('campo.pelea.aguante')}</span>
              <div class="set-choices" role="radiogroup" aria-label={t('campo.pelea.aguante')}>
                {(['nadie', 'heroes', 'todos'] as Aguante[]).map((a) => (
                  <button
                    key={a}
                    role="radio"
                    aria-checked={m.aguante === a}
                    class="btn btn-wood"
                    onClick={() => set({ aguante: a })}
                  >
                    {t(`campo.pelea.aguante_${a}`)}
                  </button>
                ))}
              </div>
            </div>
            {m.aguante !== 'nadie' && (
              <p class="tiny">{t('campo.pelea.aguante_ayuda', { n: AGUANTE })}</p>
            )}
            {isBeta() && (
              <>
                <div class="campo-fila">
                  <span>{t('campo.pelea.replica')}</span>
                  <div class="set-choices" role="radiogroup" aria-label={t('campo.pelea.replica')}>
                    {(['nadie', 'jefe', 'todos'] as const).map((q) => (
                      <button
                        key={q}
                        role="radio"
                        aria-checked={(m.replica ?? 'nadie') === q}
                        class="btn btn-wood"
                        onClick={() => set({ replica: q })}
                      >
                        {t(`campo.pelea.replica_${q}`)}
                      </button>
                    ))}
                  </div>
                </div>
                {(m.replica ?? 'nadie') !== 'nadie' && (
                  <p class="tiny">{t('campo.pelea.replica_ayuda')}</p>
                )}
              </>
            )}
            <label class="set-check">
              <input
                type="checkbox"
                checked={props.auto}
                onChange={(e) => props.onAuto(e.currentTarget.checked)}
              />
              <span>{t('campo.pelea.auto')}</span>
            </label>
          </fieldset>
        )}
        <button
          class="btn btn-gold campo-pelear"
          disabled={asalto && !props.asalto}
          onClick={() => (asalto ? props.onAsalto(m.lvl) : props.onPelea(m))}
        >
          {t('campo.pelea.pelear')}
        </button>
      </div>
    </div>
  );

  return (
    <section class="campo-screen" aria-label={t('campo.titulo')}>
      <header class="campo-barra">
        <button class="btn btn-wood" onClick={props.onClose}>
          ← {t('campo.volver')}
        </button>
        <h2>{t('campo.titulo')}</h2>
        <span class="campo-beta">{t('campo.beta')}</span>
      </header>
      <nav class="campo-tabs" role="tablist">
        {(['pelea', 'muneco', 'efectos'] as const).map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>
            {t(`campo.pestanas.${k}`)}
          </button>
        ))}
      </nav>
      <div class="campo-cuerpo">
        <p class="tiny">{t('campo.ayuda')}</p>
        {tab === 'pelea' ? pelea : tab === 'efectos' ? <CampoEfectos /> : <CampoMuneco />}
      </div>
    </section>
  );
}
