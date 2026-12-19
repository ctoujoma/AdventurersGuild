import { useEffect, useState } from 'preact/hooks';
import { audio } from '../audio/audio';
import type { Cheat } from '../core/cheats';
import type { BossKind } from '../data/bosses';
import { BOSSES } from '../data/bosses';
import { expFoes } from '../data/rivales';
import { EXP_FOE_COUNT } from '../core/expedition';
import type { Prueba } from '../core/campo';
import type { Heading } from '../core/model';
import { GLOSSARY } from '../data/glossary';
import { isBeta } from '../core/motor/beta';
import { canVibrate } from '../platform/haptics';
import { UI_STYLES, saveSettings, type Settings } from '../platform/settings';
import { WEATHER_KINDS, WEATHER_LABEL, type WeatherKind } from '../world/weather';
import { VERSION } from '../version';
import { GuideCards } from './GuideCards';
import { Icon } from './icons';
import { currentLang, LANGS, langName, t } from '../textos';
import { SheetGrip } from './SheetGrip';
import { SheetBar } from './SheetBar';

interface Props {
  settings: Settings;
  onChange: (s: Settings) => void;
  onClose: () => void;
  /** Modo prueba: atajos y peleas contra jefes. */
  onCheat: (kind: Cheat) => string;
  onBoss: (boss: BossKind, won: boolean) => void;
  /** Modo prueba: el tiempo forzado (null: el que toque) y cómo cambiarlo. */
  weather?: WeatherKind | null;
  onWeather?: (k: WeatherKind | null) => void;
  onLightning?: () => void;
  /**
   * El campo de pruebas (con Beta): abre una pelea de prueba. `guardado`: hay partida (su grupo);
   * `asalto`: se puede probar el asalto (la partida abierta, en la taberna).
   */
  onPrueba?: (p: PruebaElegida) => void;
  guardado?: boolean;
  asalto?: boolean;
}

/** Lo que se elige en el campo de pruebas. */
export interface PruebaElegida {
  pelea: Prueba | { kind: 'asalto' };
  /** Con el grupo del guardado (si no, el de serie). */
  guardado: boolean;
  /** El nivel (null: el suyo). */
  lvl: number | null;
}

const RUMBOS: Heading[] = ['bosque', 'sierra', 'marismas', 'ruinas'];
/** Las peleas del campo de pruebas: los jefes, una de expedición por rumbo (su grande) y el asalto. */
const PRUEBAS: { id: string; pelea: PruebaElegida['pelea'] }[] = [
  ...(Object.keys(BOSSES) as BossKind[]).map((boss) => ({
    id: boss,
    pelea: { kind: 'jefe' as const, boss },
  })),
  ...RUMBOS.map((heading) => ({
    id: `exp-${heading}`,
    pelea: { kind: 'expedicion' as const, heading, foe: expFoes(heading, true)[0] ?? 0 },
  })),
  // Y una manada por rumbo (varios a la vez: las dos líneas de T4.4).
  ...RUMBOS.flatMap((heading) => {
    const foe = expFoes(heading, false).find((i) => (EXP_FOE_COUNT[heading][i] ?? 1) > 1);
    return foe === undefined
      ? []
      : [{ id: `exp-${heading}-manada`, pelea: { kind: 'expedicion' as const, heading, foe } }];
  }),
  { id: 'asalto', pelea: { kind: 'asalto' } },
];
const pruebaNombre = (p: PruebaElegida['pelea']): string =>
  p.kind === 'jefe'
    ? BOSSES[p.boss].name
    : p.kind === 'asalto'
      ? t('pantallas.settingsmenu.campo.asalto')
      : t('pantallas.settingsmenu.campo.exp_opcion', {
          rumbo: t(`expediciones.rumbos.${p.heading}.titulo`),
          enemigo: t(`expediciones.enemigos.${p.heading}.${p.foe}`),
        });

const CHEATS: { kind: Cheat; label: string }[] = [
  { kind: 'oro', label: t('pantallas.settingsmenu.n_500_monedas') },
  { kind: 'fama', label: t('pantallas.settingsmenu.n_50_reputacion') },
  { kind: 'dias', label: t('pantallas.settingsmenu.pasar_3_dias') },
  { kind: 'curar', label: t('pantallas.settingsmenu.curar_y_animar') },
  { kind: 'obras', label: t('pantallas.settingsmenu.mejoras_al_maximo') },
  { kind: 'asalto', label: t('pantallas.settingsmenu.asalto_esta_noche') },
  { kind: 'historia', label: t('pantallas.settingsmenu.avanzar_historia') },
  { kind: 'forastero', label: t('pantallas.settingsmenu.forastero_de_la_tormenta') },
  { kind: 'ladron', label: t('pantallas.settingsmenu.ladron') },
  { kind: 'mensajero', label: t('pantallas.settingsmenu.mensajero_tardio') },
  { kind: 'pesadilla', label: t('pantallas.settingsmenu.pesadilla') },
  { kind: 'gato', label: t('pantallas.settingsmenu.gato_cazador') },
];

const SPEEDS: Settings['speed'][] = [1, 1.5, 2];

/** Ajustes: volúmenes, velocidad de la escena, lectura, movimiento y vibración. */
export function SettingsMenu({
  settings: s,
  onChange,
  onClose,
  onCheat,
  onBoss,
  weather,
  onWeather,
  onLightning,
  onPrueba,
  guardado = false,
  asalto = false,
}: Props) {
  const set = (patch: Partial<Settings>) => onChange({ ...s, ...patch });
  // Silenciar o no está aquí (en el móvil ya no hay botón arriba).
  const [sound, setSound] = useState(audio.on);
  useEffect(() => audio.subscribe(setSound), []);
  // Cinco toques seguidos en el título abren el modo prueba.
  const [taps, setTaps] = useState(0);
  const tapTitle = () => {
    const n = taps + 1;
    setTaps(n);
    if (n >= 5 && !s.tester) set({ tester: true });
  };
  const [won, setWon] = useState(true);
  const [prueba, setPrueba] = useState(PRUEBAS[0]!.id);
  const [suyo, setSuyo] = useState(guardado);
  const [lvl, setLvl] = useState<number | null>(guardado ? null : 5);
  const elegida = PRUEBAS.find((p) => p.id === prueba)!.pelea;
  const [note, setNote] = useState<string | null>(null);
  const [guides, setGuides] = useState(false);
  const slider = (key: 'music' | 'sfx' | 'ambient', label: string) => (
    <label class="set-row">
      <span>{label}</span>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={Math.round(s[key] * 100)}
        onInput={(e) => set({ [key]: Number(e.currentTarget.value) / 100 })}
        aria-valuetext={`${Math.round(s[key] * 100)} %`}
      />
      <b>{Math.round(s[key] * 100)}</b>
    </label>
  );
  return (
    <div class="card-backdrop save-backdrop as-sheet" onClick={onClose}>
      <article
        class="herocard settings"
        onClick={(e) => e.stopPropagation()}
        aria-label={t('pantallas.settingsmenu.ajustes')}
      >
        <SheetGrip onDown={onClose} />
        <SheetBar
          title=<span onClick={tapTitle}>{t('pantallas.settingsmenu.ajustes')}</span>
          onClose={onClose}
          closeLabel={t('pantallas.settingsmenu.cerrar')}
        />
        <div class="qs-scroll">
          <span class="eyebrow">{t('pantallas.settingsmenu.a_tu_gusto')}</span>
          {/* U16: «Silenciar todo» en la cabecera del sonido, en vez de una casilla más. */}
          <div class="set-head">
            <h4 class="qs-sub">{t('pantallas.settingsmenu.sonido')}</h4>
            <button
              class={`btn btn-wood set-mute`}
              aria-pressed={!sound}
              onClick={() => audio.toggle()}
            >
              <Icon name={sound ? 'sound' : 'mute'} size={14} />
              {t('pantallas.settingsmenu.silenciar_todo')}
            </button>
          </div>
          {slider('music', t('pantallas.settingsmenu.musica'))}
          {slider('sfx', t('pantallas.settingsmenu.efectos'))}
          {slider('ambient', t('pantallas.settingsmenu.ambiente'))}
          <h4 class="qs-sub">{t('pantallas.settingsmenu.velocidad_de_la_escena')}</h4>
          <p class="tiny">{t('pantallas.settingsmenu.noches_asaltos_y_el')}</p>
          <div
            class="set-choices"
            role="radiogroup"
            aria-label={t('pantallas.settingsmenu.velocidad')}
          >
            {SPEEDS.map((v) => (
              <button
                key={v}
                role="radio"
                aria-checked={s.speed === v}
                class={`btn btn-wood`}
                onClick={() => set({ speed: v })}
              >
                ×{String(v).replace('.', ',')}
              </button>
            ))}
          </div>
          {LANGS.length > 1 && (
            <>
              <h4 class="qs-sub">{t('pantallas.settingsmenu.idioma')}</h4>
              <div
                class="set-choices"
                role="radiogroup"
                aria-label={t('pantallas.settingsmenu.idioma')}
              >
                {LANGS.map((l) => (
                  <button
                    key={l}
                    role="radio"
                    lang={l}
                    aria-checked={currentLang() === l}
                    class={`btn btn-wood`}
                    onClick={() => {
                      if (l === currentLang()) return;
                      // Los textos se eligen al arrancar: se guarda y se recarga (la partida se
                      // guarda sola al salir).
                      saveSettings({ ...s, lang: l });
                      location.reload();
                    }}
                  >
                    {langName(l)}
                  </button>
                ))}
              </div>
            </>
          )}
          <h4 class="qs-sub">{t('pantallas.settingsmenu.tutoriales')}</h4>
          <p class="tiny">{t('pantallas.settingsmenu.repetir_tutoriales_ayuda')}</p>
          <button class="btn btn-wood" onClick={() => setGuides(true)}>
            {t('pantallas.settingsmenu.repetir_tutoriales')}
          </button>
          <h4 class="qs-sub">{t('pantallas.settingsmenu.lectura')}</h4>
          <label class="set-check">
            <input
              type="checkbox"
              checked={s.tips}
              onChange={(e) => set({ tips: e.currentTarget.checked })}
            />
            <span>{t('pantallas.settingsmenu.consejos')}</span>
          </label>
          <label class="set-check">
            <input
              type="checkbox"
              checked={s.bigText}
              onChange={(e) => set({ bigText: e.currentTarget.checked })}
            />
            <span>{t('pantallas.settingsmenu.letra_mas_grande_en')}</span>
          </label>
          <label class="set-check">
            <input
              type="checkbox"
              checked={s.calm}
              onChange={(e) => set({ calm: e.currentTarget.checked })}
            />
            <span>{t('pantallas.settingsmenu.menos_movimiento_en_la')}</span>
          </label>
          <label class="set-check">
            <input
              type="checkbox"
              checked={s.dawnAll}
              onChange={(e) => set({ dawnAll: e.currentTarget.checked })}
            />
            <span>{t('pantallas.settingsmenu.carta_del_amanecer_de')}</span>
          </label>
          {isBeta() && (
            <label class="set-check">
              <input
                type="checkbox"
                checked={s.auto}
                onChange={(e) => set({ auto: e.currentTarget.checked })}
              />
              <span>{t('pantallas.settingsmenu.peleas_auto')}</span>
            </label>
          )}
          {isBeta() && (
            <label class="set-check con-hint">
              <input
                type="checkbox"
                checked={s.avisaPeleas}
                onChange={(e) => set({ avisaPeleas: e.currentTarget.checked })}
              />
              <span>
                {t('pantallas.settingsmenu.avisa_peleas')}
                <small class="set-hint">{t('pantallas.settingsmenu.avisa_peleas_ayuda')}</small>
              </span>
            </label>
          )}
          {isBeta() && onPrueba && (
            <details class="set-fold campo">
              <summary class="qs-sub">{t('pantallas.settingsmenu.campo.titulo')}</summary>
              <p class="tiny">{t('pantallas.settingsmenu.campo.ayuda')}</p>
              <label class="set-row">
                <span>{t('pantallas.settingsmenu.campo.pelea')}</span>
                <select value={prueba} onChange={(e) => setPrueba(e.currentTarget.value)}>
                  <optgroup label={t('pantallas.settingsmenu.campo.jefes')}>
                    {PRUEBAS.filter((p) => p.pelea.kind === 'jefe').map((p) => (
                      <option key={p.id} value={p.id}>
                        {pruebaNombre(p.pelea)}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label={t('pantallas.settingsmenu.campo.expedicion')}>
                    {PRUEBAS.filter((p) => p.pelea.kind === 'expedicion').map((p) => (
                      <option key={p.id} value={p.id}>
                        {pruebaNombre(p.pelea)}
                      </option>
                    ))}
                  </optgroup>
                  <option value="asalto" disabled={!asalto}>
                    {pruebaNombre({ kind: 'asalto' })}
                  </option>
                </select>
              </label>
              {!asalto && <p class="tiny">{t('pantallas.settingsmenu.campo.sin_taberna')}</p>}
              {guardado && elegida.kind !== 'asalto' && (
                <div class="set-row">
                  <span>{t('pantallas.settingsmenu.campo.grupo')}</span>
                  <div
                    class="set-choices"
                    role="radiogroup"
                    aria-label={t('pantallas.settingsmenu.campo.grupo')}
                  >
                    {[false, true].map((v) => (
                      <button
                        key={String(v)}
                        role="radio"
                        aria-checked={suyo === v}
                        class="btn btn-wood"
                        onClick={() => setSuyo(v)}
                      >
                        {v
                          ? t('pantallas.settingsmenu.campo.guardado')
                          : t('pantallas.settingsmenu.campo.de_serie')}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <label class="set-row">
                <span>{t('pantallas.settingsmenu.campo.nivel')}</span>
                <select
                  value={lvl === null ? '' : String(lvl)}
                  onChange={(e) =>
                    setLvl(e.currentTarget.value ? Number(e.currentTarget.value) : null)
                  }
                >
                  <option value="">{t('pantallas.settingsmenu.campo.su_nivel')}</option>
                  {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={String(n)}>
                      {t('pantallas.settingsmenu.campo.nivel_n', { n })}
                    </option>
                  ))}
                </select>
              </label>
              <button
                class="btn btn-gold"
                disabled={elegida.kind === 'asalto' && !asalto}
                onClick={() =>
                  onPrueba({
                    pelea: elegida,
                    guardado: elegida.kind === 'asalto' || (guardado && suyo),
                    lvl,
                  })
                }
              >
                {t('pantallas.settingsmenu.campo.pelear')}
              </button>
            </details>
          )}
          {canVibrate() && (
            <label class="set-check">
              <input
                type="checkbox"
                checked={s.vibrate}
                onChange={(e) => set({ vibrate: e.currentTarget.checked })}
              />
              <span>{t('pantallas.settingsmenu.vibracion_en_golpes_monedas')}</span>
            </label>
          )}
          <label class="set-check">
            <input
              type="checkbox"
              checked={s.share}
              onChange={(e) => set({ share: e.currentTarget.checked })}
            />
            <span>{t('pantallas.settingsmenu.enviar_mi_partida_a')}</span>
          </label>
          <h4 class="qs-sub">{t('pantallas.settingsmenu.imagen')}</h4>
          <div class="set-row">
            <span>{t('pantallas.settingsmenu.estilo')}</span>
            <div
              class="set-choices"
              role="radiogroup"
              aria-label={t('pantallas.settingsmenu.estilo')}
            >
              {UI_STYLES.map((v) => (
                <button
                  key={v}
                  role="radio"
                  aria-checked={s.style === v}
                  class={`btn btn-wood`}
                  onClick={() => set({ style: v })}
                >
                  {v === 'cristal'
                    ? t('pantallas.settingsmenu.estilo_cristal')
                    : t('pantallas.settingsmenu.estilo_madera')}
                </button>
              ))}
            </div>
          </div>
          <label class="set-check">
            <input
              type="checkbox"
              checked={s.moodLight}
              onChange={(e) => set({ moodLight: e.currentTarget.checked })}
            />
            <span>{t('pantallas.settingsmenu.luz_con_ambiente_salas')}</span>
          </label>
          {s.moodLight && (
            <div class="set-row">
              <span>{t('pantallas.settingsmenu.clima')}</span>
              <div
                class="set-choices"
                role="radiogroup"
                aria-label={t('pantallas.settingsmenu.clima')}
              >
                {(['normal', 'clear'] as const).map((v) => (
                  <button
                    key={v}
                    role="radio"
                    aria-checked={s.weather === v}
                    class={`btn btn-wood`}
                    onClick={() => set({ weather: v })}
                  >
                    {v === 'normal'
                      ? t('pantallas.settingsmenu.normal')
                      : t('pantallas.settingsmenu.siempre_despejado')}
                  </button>
                ))}
              </div>
            </div>
          )}
          <h4 class="qs-sub">{t('pantallas.settingsmenu.rendimiento')}</h4>
          <label class="set-check">
            <input
              type="checkbox"
              checked={s.fewLights}
              onChange={(e) => set({ fewLights: e.currentTarget.checked })}
            />
            <span>{t('pantallas.settingsmenu.pocas_luces_solo_las')}</span>
          </label>
          {s.tester && (
            <>
              <h4 class="qs-sub">{t('pantallas.settingsmenu.modo_prueba')}</h4>
              <p class="tiny">{t('pantallas.settingsmenu.atajos_para_probar_sin')}</p>
              <div class="tester-grid">
                {CHEATS.map((c) => (
                  <button
                    key={c.kind}
                    class="btn btn-wood"
                    onClick={() => setNote(onCheat(c.kind))}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              {note && (
                <p class="tester-note" role="status">
                  {note}
                </p>
              )}
              {onWeather && (
                <label class="set-row">
                  <span>{t('pantallas.settingsmenu.forzar_el_tiempo')}</span>
                  <select
                    value={weather ?? ''}
                    onChange={(e) =>
                      onWeather((e.currentTarget.value || null) as WeatherKind | null)
                    }
                  >
                    <option value="">{t('pantallas.settingsmenu.el_que_toque')}</option>
                    {WEATHER_KINDS.map((k) => (
                      <option key={k} value={k}>
                        {WEATHER_LABEL[k]}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {onLightning && (
                <button class="btn btn-wood" onClick={onLightning}>
                  {t('pantallas.settingsmenu.relampago')}
                </button>
              )}
              <p class="tiny">{t('pantallas.settingsmenu.ver_una_pelea_contra')}</p>
              <div
                class="set-choices"
                role="radiogroup"
                aria-label={t('pantallas.settingsmenu.resultado')}
              >
                {[true, false].map((v) => (
                  <button
                    key={String(v)}
                    role="radio"
                    aria-checked={won === v}
                    class={`btn btn-wood`}
                    onClick={() => setWon(v)}
                  >
                    {v ? t('pantallas.settingsmenu.ganan') : t('pantallas.settingsmenu.pierden')}
                  </button>
                ))}
              </div>
              <div class="tester-grid">
                {(Object.keys(BOSSES) as BossKind[]).map((b) => (
                  <button key={b} class="btn btn-wood" onClick={() => onBoss(b, won)}>
                    {BOSSES[b].name}
                  </button>
                ))}
              </div>
              <label class="set-check">
                <input
                  type="checkbox"
                  checked={s.classicTime}
                  onChange={(e) => set({ classicTime: e.currentTarget.checked })}
                />
                <span>{t('pantallas.settingsmenu.dias_a_la_antigua')}</span>
              </label>
              <label class="set-check">
                <input
                  type="checkbox"
                  checked={s.tester}
                  onChange={(e) => set({ tester: e.currentTarget.checked })}
                />
                <span>{t('pantallas.settingsmenu.modo_prueba_activado')}</span>
              </label>
              <label class="set-check">
                <input
                  type="checkbox"
                  checked={s.perf}
                  onChange={(e) => set({ perf: e.currentTarget.checked })}
                />
                <span>{t('pantallas.settingsmenu.medidor_rendimiento')}</span>
              </label>
            </>
          )}
          {/* El glosario, plegado: casi nadie lo lee entero y ocupaba cuatro pantallas. */}
          <details class="set-fold">
            <summary class="qs-sub">{t('pantallas.settingsmenu.que_es_cada_cosa')}</summary>
            <p class="tiny">{t('pantallas.settingsmenu.manten_pulsado_un_boton')}</p>
            <dl class="glossary">
              {GLOSSARY.map((g) => (
                <div key={g.term}>
                  <dt>{g.term}</dt>
                  <dd>{g.text}</dd>
                </div>
              ))}
            </dl>
          </details>
          <p class="tiny set-version">
            {t('pantallas.settingsmenu.version', { version: VERSION })}
          </p>
        </div>
      </article>
      {guides && <GuideCards onClose={() => setGuides(false)} />}
    </div>
  );
}
