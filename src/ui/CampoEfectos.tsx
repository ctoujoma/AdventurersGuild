import { useEffect, useRef, useState } from 'preact/hooks';
import type { Heading } from '../core/model';
import { t } from '../textos';
import { ESCRITORIO } from '../world/visor/encuadre';
import { Visor } from '../world/visor/escena';
import { HORAS, RUMBOS, VELOCIDADES, velocidadTexto } from './campoComun';
import {
  COLORES_R3,
  GALERIA,
  drawGaleria,
  type ColorR3,
  type EfectoGaleria,
} from '../world/visor/galeria';

/** El color de cada uno de R3 en la lista (la muestra). */
export const COLOR_R3: Record<ColorR3, string> = {
  rojo: '#e43b44',
  naranja: '#f77622',
  azul: '#0099db',
  verde: '#63c74d',
  morado: '#9b5fc0',
  amarillo: '#fee761',
  negro: '#262b44',
};

/**
 * La pestaña «Efectos» del Campo de pruebas: cada efecto de la pelea solo y en bucle, sin pelea,
 * con el lugar y la hora que se elijan y con su luz (`world/visor/galeria.ts`). Los que aún no
 * existen, marcados: la lista de lo que falta del catálogo.
 */
export function CampoEfectos() {
  const [sel, setSel] = useState(GALERIA.find((g) => g.make)!.id);
  const [heading, setHeading] = useState<Heading>('bosque');
  const [gruta, setGruta] = useState(false);
  const [hour, setHour] = useState(13);
  const [vel, setVel] = useState(1);
  const [firma, setFirma] = useState<ColorR3>('rojo');
  const [pausa, setPausa] = useState(false);
  const [instante, setInstante] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const visor = useRef<Visor | null>(null);
  const ef = GALERIA.find((g) => g.id === sel)!;
  // Lo que se lee en el bucle (sin rehacerlo a cada cambio).
  const estado = useRef({ ef, heading, gruta, hour, vel, pausa, instante, firma });
  estado.current = { ef, heading, gruta, hour, vel, pausa, instante, firma };

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    visor.current ??= new Visor(ESCRITORIO);
    let raf = 0;
    let last = performance.now();
    let s = 0;
    let clock = 0;
    let img: ImageData | null = null;
    const tick = (now: number) => {
      const st = estado.current;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      clock += dt;
      if (st.pausa) s = st.instante * st.ef.dur;
      else {
        s = (s + dt * st.vel) % st.ef.dur;
        setInstante(s / st.ef.dur);
      }
      const b = drawGaleria(
        visor.current!,
        st.ef,
        {
          heading: st.heading,
          hour: st.hour,
          gruta: st.gruta,
          ...(st.ef.momento ? { color: st.firma } : {}),
        },
        s,
        clock,
      );
      img ??= new ImageData(new Uint8ClampedArray(b.data.buffer as ArrayBuffer), b.w, b.h);
      ctx.putImageData(img, 0, 0);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div class="campo-cols">
      <div class="campo-col">
        <fieldset class="campo-caja campo-galeria">
          <legend>{t('campo.efectos_ui.galeria')}</legend>
          <div class="campo-color">
            <h4>{t('campo.efectos_ui.momentos')}</h4>
            {GALERIA.filter((g) => g.momento).map((g) => (
              <Item key={g.id} g={g} sel={sel} setSel={setSel} />
            ))}
          </div>
          {COLORES_R3.map((c) => (
            <div key={c} class="campo-color">
              <h4>
                <i style={{ background: COLOR_R3[c] }} />
                {t(`campo.colores.${c}`)}
              </h4>
              {GALERIA.filter((g) => g.color === c && !g.momento).map((g) => (
                <Item key={g.id} g={g} sel={sel} setSel={setSel} />
              ))}
            </div>
          ))}
        </fieldset>
      </div>
      <div class="campo-col">
        <canvas
          ref={canvas}
          class="campo-lienzo"
          width={ESCRITORIO.w}
          height={ESCRITORIO.h}
          aria-label={t(`campo.efectos.${sel}`)}
        />
        {!ef.make && <p class="tiny">{t('campo.efectos_ui.falta_ayuda')}</p>}
        <fieldset class="campo-caja">
          <legend>{t('campo.efectos_ui.mandos')}</legend>
          <div class="campo-fila">
            <button class="btn btn-wood" onClick={() => setPausa(!pausa)}>
              {pausa ? t('campo.efectos_ui.seguir') : t('campo.efectos_ui.pausa')}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={instante}
              aria-label={t('campo.efectos_ui.instante')}
              onInput={(e) => {
                setPausa(true);
                setInstante(Number(e.currentTarget.value));
              }}
            />
          </div>
          <div class="campo-fila">
            <span>{t('campo.efectos_ui.velocidad')}</span>
            <div class="set-choices" role="radiogroup" aria-label={t('campo.efectos_ui.velocidad')}>
              {VELOCIDADES.map((v) => (
                <button
                  key={v}
                  role="radio"
                  aria-checked={vel === v}
                  class="btn btn-wood"
                  onClick={() => setVel(v)}
                >
                  {velocidadTexto(v)}
                </button>
              ))}
            </div>
          </div>
          {ef.momento && (
            <div class="campo-fila">
              <span>{t('campo.efectos_ui.firma')}</span>
              <div class="set-choices" role="radiogroup" aria-label={t('campo.efectos_ui.firma')}>
                {COLORES_R3.map((c) => (
                  <button
                    key={c}
                    role="radio"
                    aria-checked={firma === c}
                    aria-label={t(`campo.colores.${c}`)}
                    title={t(`campo.colores.${c}`)}
                    class="btn btn-wood campo-firma"
                    onClick={() => setFirma(c)}
                  >
                    <i style={{ background: COLOR_R3[c] }} />
                  </button>
                ))}
              </div>
            </div>
          )}
          <label class="campo-fila">
            <span>{t('campo.pelea.hora')}</span>
            <select value={String(hour)} onChange={(e) => setHour(Number(e.currentTarget.value))}>
              {HORAS.map(([k, h]) => (
                <option key={k} value={String(h)}>
                  {t(`campo.pelea.horas.${k}`)}
                </option>
              ))}
            </select>
          </label>
          <label class="campo-fila">
            <span>{t('campo.efectos_ui.lugar')}</span>
            <select
              value={gruta ? 'gruta' : heading}
              onChange={(e) => {
                const v = e.currentTarget.value;
                setGruta(v === 'gruta');
                if (v !== 'gruta') setHeading(v as Heading);
              }}
            >
              {RUMBOS.map((h) => (
                <option key={h} value={h}>
                  {t(`expediciones.rumbos.${h}.titulo`)}
                </option>
              ))}
              <option value="gruta">{t('campo.efectos_ui.gruta')}</option>
            </select>
          </label>
        </fieldset>
      </div>
    </div>
  );
}

/** Un efecto de la lista (con «existe» o «falta»). */
function Item({ g, sel, setSel }: { g: EfectoGaleria; sel: string; setSel: (id: string) => void }) {
  return (
    <button class="campo-item" aria-pressed={sel === g.id} onClick={() => setSel(g.id)}>
      <span>{t(`campo.efectos.${g.id}`)}</span>
      <small class={g.make ? '' : 'falta'}>
        {t(g.make ? 'campo.efectos_ui.existe' : 'campo.efectos_ui.falta')}
      </small>
    </button>
  );
}
