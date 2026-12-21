import { useEffect, useRef, useState } from 'preact/hooks';
import { FAMILY_HEX } from '../art/intenciones';
import { avisosDe, juzgar, type Veredicto } from '../core/campo';
import {
  ATAQUES,
  CLASES,
  RESPUESTAS,
  abanico,
  nuevasDe,
  type AtaqueId,
  type RespuestaId,
} from '../core/clases';
import { CLASSES } from '../core/generate';
import type { Heading } from '../core/model';
import { intentName } from '../core/movimientos';
import type { ClassId } from '../core/party';
import { CLASS_NAMES } from '../data/labels';
import { expRival } from '../data/rivales';
import { t } from '../textos';
import { drawTele, planIntents } from '../world/intenciones';
import { ESCRITORIO } from '../world/visor/encuadre';
import { Visor } from '../world/visor/escena';
import { cicloMuneco, drawMuneco, type LanceMuneco } from '../world/visor/muneco';
import { HORAS, RUMBOS, VELOCIDADES, enemigosDe, velocidadTexto } from './campoComun';
import { pxCtx } from './lienzo';

const NIVELES = Array.from({ length: 15 }, (_, i) => i + 1);
/** Cuántas reacciones se ven en el registro. */
const REGISTRO = 6;

interface Intento {
  r: RespuestaId;
  v: Veredicto;
  ms: number;
  n: number;
}

/**
 * La pestaña «Muñeco» del Campo de pruebas: un héroe lanza su ataque a un enemigo que no muere, o un
 * enemigo lanza su movimiento a tu héroe y pruebas la reacción (con el ratón o las teclas 1–3): la
 * pantalla dice si llegó a tiempo, antes, tarde o con el color equivocado, como lo juzga el motor
 * (`juzgar`, `core/campo.ts`). Los enemigos y sus movimientos salen de sus fichas: los nuevos, solos.
 */
export function CampoMuneco() {
  const [lado, setLado] = useState<'heroe' | 'enemigo'>('enemigo');
  const [heading, setHeading] = useState<Heading>('bosque');
  const [enemigo, setEnemigo] = useState('0');
  const [cls, setCls] = useState<ClassId>('guerrero');
  const [lvl, setLvl] = useState(10);
  const [ataque, setAtaque] = useState<AtaqueId>('provocar');
  const [mov, setMov] = useState(0);
  const [hour, setHour] = useState(13);
  const [vel, setVel] = useState(1);
  const [pausa, setPausa] = useState(false);
  const [registro, setRegistro] = useState<Intento[]>([]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const visor = useRef<Visor | null>(null);

  const ab = abanico(cls, lvl);
  const guardian = enemigo.startsWith('g');
  const idx = Number(enemigo.replace('g', ''));
  const rival = expRival(heading, idx, guardian ? idx : null);
  const avisos = avisosDe(rival.foe);
  const move = avisos[Math.min(mov, avisos.length - 1)];
  const atq = ab.ataques.includes(ataque) ? ataque : ab.ataques[0]!;
  const lance: LanceMuneco | null =
    lado === 'heroe' ? { lado, cls, ataque: atq } : move ? { lado, cls, move } : null;

  // Lo que se lee en el bucle (sin rehacerlo a cada cambio) y lo de esta vuelta.
  const estado = useRef({ lance, heading, idx, guardian, hour, vel, pausa });
  estado.current = { lance, heading, idx, guardian, hour, vel, pausa };
  const vuelta = useRef<{ s: number; parada?: number; pulsada?: number }>({ s: 0 });
  // Al cambiar lo que se lanza, empieza de cero.
  const clave = JSON.stringify([lado, heading, enemigo, cls, atq, mov]);
  useEffect(() => {
    vuelta.current = { s: 0 };
  }, [clave]);

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    visor.current ??= new Visor(ESCRITORIO);
    let raf = 0;
    let last = performance.now();
    let clock = 0;
    let img: ImageData | null = null;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const st = estado.current;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      clock += dt;
      if (!st.lance) return;
      const dur = cicloMuneco(st.lance).dur;
      const v = vuelta.current;
      if (!st.pausa) {
        v.s += dt * st.vel;
        if (v.s >= dur) vuelta.current = { s: v.s % dur };
      }
      const w = vuelta.current;
      const l: LanceMuneco =
        st.lance.lado === 'enemigo'
          ? {
              ...st.lance,
              ...(w.parada !== undefined ? { parada: w.parada } : {}),
              ...(w.pulsada !== undefined ? { pulsada: w.pulsada } : {}),
            }
          : st.lance;
      const b = drawMuneco(
        visor.current!,
        l,
        { idx: st.idx, guardian: st.guardian },
        { heading: st.heading, hour: st.hour },
        w.s,
        clock,
        (buf, cuerpos, prog) => {
          if (l.lado !== 'enemigo') return;
          const plan = planIntents(
            [
              {
                body: cuerpos.enemigo,
                intent: {
                  move: l.move.id,
                  to: ['h'],
                  warn: l.move.warn,
                  left: l.move.warn * (1 - prog),
                },
              },
            ],
            [cuerpos.heroe],
          );
          drawTele(pxCtx(buf), plan.tele, clock);
        },
      );
      img ??= new ImageData(new Uint8ClampedArray(b.data.buffer as ArrayBuffer), b.w, b.h);
      ctx.putImageData(img, 0, 0);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  /** Una reacción: la primera de cada vuelta cuenta (como la recarga en la pelea). */
  const reacciona = (r: RespuestaId) => {
    const l = estado.current.lance;
    const v = vuelta.current;
    if (!l || l.lado !== 'enemigo' || v.pulsada !== undefined) return;
    const c = cicloMuneco(l);
    const j = juzgar(r, l.move, v.s - c.pre);
    v.pulsada = v.s;
    if (j.v === 'a_tiempo') v.parada = v.s;
    setRegistro((reg) => [
      { r, v: j.v, ms: Math.round(j.margen * 1000), n: (reg[0]?.n ?? 0) + 1 },
      ...reg.slice(0, REGISTRO - 1),
    ]);
  };

  // Las teclas 1–3: las reacciones del héroe.
  // Con las nuevas de 4c (solo en el Campo, hasta los árboles).
  const resp = [...ab.respuestas, ...nuevasDe(cls)];
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const k = Number(e.key) - 1;
      if (lado === 'enemigo' && resp[k]) {
        e.preventDefault();
        reacciona(resp[k]);
      }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [lado, resp.join()]);

  const colorDe = (r: RespuestaId) => FAMILY_HEX[RESPUESTAS[r].color];
  const ultimo = registro[0];

  return (
    <div class="campo-cols">
      <div class="campo-col">
        <fieldset class="campo-caja">
          <legend>{t('campo.muneco.quien')}</legend>
          <div class="set-choices" role="radiogroup" aria-label={t('campo.muneco.quien')}>
            {(['enemigo', 'heroe'] as const).map((k) => (
              <button
                key={k}
                role="radio"
                aria-checked={lado === k}
                class="btn btn-wood"
                onClick={() => setLado(k)}
              >
                {t(`campo.muneco.lado_${k}`)}
              </button>
            ))}
          </div>
          <label class="campo-fila">
            <span>{t('campo.muneco.rumbo')}</span>
            <select
              value={heading}
              onChange={(e) => {
                setHeading(e.currentTarget.value as Heading);
                setEnemigo('0');
                setMov(0);
              }}
            >
              {RUMBOS.map((h) => (
                <option key={h} value={h}>
                  {t(`expediciones.rumbos.${h}.titulo`)}
                </option>
              ))}
            </select>
          </label>
          <label class="campo-fila">
            <span>{t('campo.pelea.enemigo')}</span>
            <select
              value={enemigo}
              onChange={(e) => {
                setEnemigo(e.currentTarget.value);
                setMov(0);
              }}
            >
              {enemigosDe(heading).map((x) => (
                <option key={x.id} value={x.id}>
                  {x.nombre}
                </option>
              ))}
            </select>
          </label>
          <label class="campo-fila">
            <span>{t('campo.muneco.clase')}</span>
            <select value={cls} onChange={(e) => setCls(e.currentTarget.value as ClassId)}>
              {CLASSES.map((c) => (
                <option key={c} value={c}>
                  {CLASS_NAMES[c].m}
                </option>
              ))}
            </select>
          </label>
          <label class="campo-fila">
            <span>{t('campo.pelea.nivel')}</span>
            <select value={String(lvl)} onChange={(e) => setLvl(Number(e.currentTarget.value))}>
              {NIVELES.map((n) => (
                <option key={n} value={String(n)}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </fieldset>
        {lado === 'enemigo' ? (
          <fieldset class="campo-caja">
            <legend>{t('campo.muneco.movimientos')}</legend>
            {avisos.length ? (
              avisos.map((m, i) => (
                <button
                  key={`${m.id}:${m.name ?? ''}`}
                  class="campo-item"
                  aria-pressed={i === mov}
                  onClick={() => setMov(i)}
                >
                  <span>
                    <i class="campo-muestra" style={{ background: FAMILY_HEX[m.family] }} />
                    {intentName(m.name ? { move: m.id, name: m.name } : { move: m.id })}
                  </span>
                  <small>{t('campo.muneco.avisa', { s: m.warn })}</small>
                </button>
              ))
            ) : (
              <p class="tiny">{t('campo.muneco.sin_avisos')}</p>
            )}
          </fieldset>
        ) : (
          <fieldset class="campo-caja">
            <legend>{t('campo.muneco.ataques')}</legend>
            {CLASES[cls].ataques.map(({ id, nivel }) => (
              <button
                key={id}
                class="campo-item"
                aria-pressed={id === atq}
                disabled={nivel > lvl}
                onClick={() => setAtaque(id)}
              >
                <span>{t(`peleas.habilidades.${id}.nombre`)}</span>
                <small>
                  {nivel > lvl
                    ? t('campo.muneco.abre', { n: nivel })
                    : t('campo.muneco.cada', { s: ATAQUES[id].every })}
                </small>
              </button>
            ))}
            <p class="tiny">{t(`peleas.ataques.${atq}`)}</p>
          </fieldset>
        )}
      </div>
      <div class="campo-col">
        <canvas
          ref={canvas}
          class="campo-lienzo"
          width={ESCRITORIO.w}
          height={ESCRITORIO.h}
          aria-label={t('campo.pestanas.muneco')}
        />
        {lado === 'enemigo' && move && (
          <fieldset class="campo-caja">
            <legend>{t('campo.muneco.reacciona')}</legend>
            <div class="campo-reacciones">
              {resp.map((r, i) => (
                <button
                  key={r}
                  class="btn campo-reaccion"
                  style={{ background: colorDe(r) }}
                  onClick={() => reacciona(r)}
                >
                  <kbd>{i + 1}</kbd> {t(`peleas.respuestas.${r}.nombre`)}
                </button>
              ))}
            </div>
            <p class={`campo-veredicto${ultimo ? ` es-${ultimo.v}` : ''}`} aria-live="polite">
              {ultimo
                ? t(`campo.muneco.veredicto.${ultimo.v}`, { ms: ultimo.ms })
                : t('campo.muneco.prueba_ayuda', {
                    familia: t(`peleas.leyenda.familias.${move.family}.nombre`),
                  })}
            </p>
            {registro.length > 1 && (
              <ol class="campo-registro">
                {registro.slice(1).map((x) => (
                  <li key={x.n}>
                    {t(`peleas.respuestas.${x.r}.nombre`)} ·{' '}
                    {t(`campo.muneco.veredicto.${x.v}`, { ms: x.ms })}
                  </li>
                ))}
              </ol>
            )}
          </fieldset>
        )}
        <fieldset class="campo-caja">
          <legend>{t('campo.efectos_ui.mandos')}</legend>
          <div class="campo-fila">
            <button class="btn btn-wood" onClick={() => setPausa(!pausa)}>
              {pausa ? t('campo.efectos_ui.seguir') : t('campo.efectos_ui.pausa')}
            </button>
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
        </fieldset>
      </div>
    </div>
  );
}
