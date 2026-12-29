/**
 * Lo que se pinta encima de la pelea en las tres propuestas: los avisos sobre los enemigos, las
 * burbujas sobre los héroes, la ficha al dejar el dedo y los momentos clave. Lee la pelea en
 * marcha (`__combat`, `__escena`, `__impact`) y le da órdenes de verdad.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { FAMILY_HEX, INK, intentIcon, type IconId } from '../../src/art/intenciones';
import { audio } from '../../src/audio/audio';
import type { CombatRun } from '../../src/core/motor';
import { alive } from '../../src/core/fight';
import type { BossFight, GameState } from '../../src/core/model';
import { intentLook, intentName, type Intent } from '../../src/core/movimientos';
import { haptic } from '../../src/platform/haptics';
import { Life } from '../../src/ui/FightHud';
import type { Impact } from '../../src/ui/impact';
import { actsOf, type ActView } from '../../src/ui/intenciones';
import { PixIcon } from '../../src/ui/PixIcon';
import { Portrait } from '../../src/ui/Portrait';
import { fighterLook } from '../../src/ui/view';
import { Boton, colorDe } from './Boton';
import type { Caja } from '../../src/world/visor/gente';
import type { Guion } from '../../src/world/visor/replay';
import type { Visor } from '../../src/world/visor/escena';

export type Modo = 'hoy' | 'tocar' | 'momentos';
export type Vidas = 'escena' | 'tira';

const mundo = window as unknown as {
  __combat?: CombatRun | null;
  __impact?: Impact;
  __escena?: { visor: Visor | null; guion: Guion | null };
};

interface Sitio {
  x: number;
  top: number;
  feet: number;
}
interface HeroeV {
  id: string;
  nombre: string;
  hp: number;
  en: Sitio | null;
  acts: ActView[];
  /** La reacción que para algo ahora mismo. */
  para?: ActView | undefined;
  /** Su especial listo. */
  especial?: ActView | undefined;
  /** El especial que está preparando (ya elegido) y lo que le falta (de 1 a 0). */
  lanza?: { act: ActView; queda: number } | undefined;
  carga: number;
  /** Los especiales listos (a nivel 15 lleva dos). */
  listos: ActView[];
  /** Su reacción pararía algo de lo que avisan, pero aún recarga: su icono, su color y cuánto lleva. */
  tarde?: ActView | undefined;
}
interface AvisoV {
  id: string;
  en: Sitio;
  intent: Intent;
  color: string;
  icono: IconId;
  nombre: string;
  /** Lo que queda (0–1) y quién lo puede parar. */
  queda: number;
  paran: string[];
}
interface Foto {
  w: number;
  h: number;
  heroes: HeroeV[];
  avisos: AvisoV[];
  /** La fila de botones: la x del primero, lo que hay entre dos y la altura. */
  fila: { x: number; paso: number; y: number };
}

/** Un momento clave (propuesta 3): lo que dura de verdad y lo que se espera entre dos (s). */
const MOMENTO = 3;
const ENTRE = 5;
/** La cámara en un momento: a qué ritmo va la pelea y cuánto se acerca. */
const FRENO = 0.05;
/** El freno de la 1 ante el aviso de un jefe (solo sin conexión): a qué ritmo, cuánto (s) y la cámara. */
const SUAVE = { ritmo: 0.12, dura: 2, cerca: 1.1 };
/** Lo que frena ya el juego al empezar un aviso (`SLOW` de `BossFight`): aquí, lo pone la maqueta. */
const LENTO = 0.3;
/** Dejar el dedo este rato (ms) sobre un héroe abre su ficha. */
const DEJAR = 350;
const CERCA = 1.22;
/** Lo que hay que mover el dedo para que sea arrastrar (marcar un blanco) y no tocar. */
const ARRASTRE = 9;

export function Capa({
  modo,
  vidas,
  directo,
  fila,
  fight,
  game,
}: {
  modo: Modo;
  vidas: Vidas;
  /** Como en línea: la pelea no se puede frenar ni parar. */
  directo: boolean;
  /** Los botones, en fila a la misma altura (o cada uno sobre su héroe y solo cuando toca). */
  fila: boolean;
  fight: BossFight;
  game: GameState;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const [foto, setFoto] = useState<Foto | null>(null);
  const [momento, setMomento] = useState<{ foe: string; queda: number } | null>(null);
  const [eco, setEco] = useState<{ id: number; x: number; y: number; color: string } | null>(null);
  const mom = useRef<{ foe: string; intent: Intent; left: number } | null>(null);
  /** Lo que queda del freno de la 1 (s de verdad), y el héroe con la ficha abierta. */
  const suave = useRef(0);
  const [ficha, setFicha] = useState<string | null>(null);
  const abierta = useRef<string | null>(null);
  abierta.current = ficha;
  /** El sitio de cada héroe en la fila (no cambia en toda la pelea) y dónde está la fila. */
  const orden = useRef<string[]>([]);
  const donde = useRef<{ x: number; y: number } | null>(null);
  const ahora = useRef<Foto | null>(null);
  ahora.current = foto;

  /** Suelta el momento: la pelea vuelve a su ritmo. */
  const suelta = () => {
    mom.current = null;
    setMomento(null);
  };

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let entre = 2;
    let frenado: Impact | null = null;
    let listoDado = false;
    const oidos = new WeakSet<Intent>();
    const vistos = new WeakSet<Intent>();
    const espera = new Map<string, number>();
    /** Cuánto dura lo que prepara cada héroe (s). */
    const prepara = new Map<string, number>();
    const preparando = (
      id: string,
      aviso: { left: number; r?: 1 | 2 } | undefined,
      at: ActView[],
    ): HeroeV['lanza'] => {
      const act = at.find((a) => (a.kind === 'ataque2') === (aviso?.r === 2));
      if (!aviso || !act) {
        prepara.delete(id);
        return undefined;
      }
      const todo = Math.max(prepara.get(id) ?? 0, aviso.left);
      prepara.set(id, todo);
      return { act, queda: aviso.left / todo };
    };
    const cuadro = (now: number) => {
      raf = requestAnimationFrame(cuadro);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const c = mundo.__combat;
      const { visor, guion } = mundo.__escena ?? {};
      const cv = document.querySelector<HTMLCanvasElement>('.fight-canvas');
      const yo = caja.current?.getBoundingClientRect();
      if (!c?.choices || !visor || !guion || !cv || !yo) return;
      // Sin la pausa de colocar: aquí se prueba lo de mandar.
      if (!listoDado) {
        const b = document.querySelector<HTMLButtonElement>('.fpausa-listo');
        if (b) {
          listoDado = true;
          b.click();
        }
      }
      // El reloj de la escena, con freno en los momentos clave.
      const imp = mundo.__impact;
      if (imp && imp !== frenado) {
        frenado = imp;
        const paso = imp.step.bind(imp);
        imp.step = (d: number) => {
          const a = mom.current
            ? FRENO
            : abierta.current && !directo
              ? 0
              : suave.current > 0
                ? SUAVE.ritmo
                : 1;
          return paso((d * a) / (imp.speed < 0.99 ? LENTO : 1));
        };
      }
      if (c.result) {
        cv.style.scale = '';
        suelta();
        setFoto(null);
        return;
      }
      const r = cv.getBoundingClientRect();
      const k = r.width / cv.width;
      const sitio = (b: Caja | null | undefined): Sitio | null => {
        if (!b) return null;
        const x = r.left - yo.left + b.x * k;
        if (x < -10 || x > yo.width + 10) return null;
        return {
          x: Math.max(26, Math.min(yo.width - 26, x)),
          top: r.top - yo.top + b.top * k,
          feet: r.top - yo.top + b.feet * k,
        };
      };
      const foes = c.foes();
      const heroes: HeroeV[] = c.heroes().map((u, i) => {
        const acts = alive(u) ? actsOf(u, c.choices!(u.id), foes) : [];
        const at = acts.filter((a) => a.kind !== 'respuesta');
        const sin = acts.length ? c.choices!(u.id).respuesta : undefined;
        return {
          id: u.id,
          nombre: u.name.split(' ')[0]!,
          hp: Math.max(0, u.hp) / u.max,
          en: alive(u) ? sitio(visor.cajas.heroes[i]) : null,
          acts,
          para: acts.find((a) => a.now),
          especial: at.find((a) => a.ready),
          lanza: alive(u) ? preparando(u.id, u.aviso, at) : undefined,
          carga: Math.max(0, ...at.map((a) => (a.ready ? 1 : a.charge))),
          listos: at.filter((a) => a.ready),
          tarde: acts.find((a) => a.kind === 'respuesta' && !a.ready && !!sin?.para.length),
        };
      });
      const avisos: AvisoV[] = [];
      for (const f of foes) {
        const it = f.intent;
        const j = guion.foeOf(f.id);
        const en = it && alive(f) && j !== undefined ? sitio(visor.cajas.foes[j]) : null;
        // Sobre los grandes, a un lado: encima de su cabeza suben las cifras del daño.
        if (en && en.feet - en.top > 90) en.x = Math.min(yo.width - 50, en.x + 58);
        if (!it || !en) continue;
        avisos.push({
          id: f.id,
          en,
          intent: it,
          color: FAMILY_HEX[intentLook(it).family],
          icono: intentIcon(it),
          nombre: intentName(it),
          queda: Math.max(0, Math.min(1, it.left / it.warn)),
          paran: heroes.filter((h) => h.para?.to === f.id).map((h) => h.id),
        });
      }
      // El oído avisa cuando hay algo que parar: no hace falta mirar abajo.
      for (const a of avisos)
        if (a.paran.length && !oidos.has(a.intent)) {
          oidos.add(a.intent);
          audio.play('select', 0.9);
          haptic('select');
          const jefe = foes.find((f) => f.id === a.id)?.kind === 'jefe';
          if (modo === 'tocar' && !directo && jefe) suave.current = SUAVE.dura;
        }
      if (modo === 'tocar') {
        suave.current = avisos.some((a) => a.paran.length) ? Math.max(0, suave.current - dt) : 0;
        cv.style.transition = 'scale 260ms ease-out';
        cv.style.scale = suave.current > 0 ? String(SUAVE.cerca) : '';
      }
      if (modo === 'momentos') {
        entre -= dt;
        const m = mom.current;
        if (m) {
          m.left -= dt;
          const vive = avisos.some((a) => a.intent === m.intent && a.paran.length);
          if (m.left <= 0 || !vive) {
            suelta();
            entre = ENTRE;
          } else setMomento({ foe: m.foe, queda: m.left / MOMENTO });
        } else {
          const a = avisos.find((x) => x.paran.length && !vistos.has(x.intent));
          if (a && entre <= 0) {
            vistos.add(a.intent);
            mom.current = { foe: a.id, intent: a.intent, left: MOMENTO };
          }
          // Lo demás, solos: el especial al rato de estar listo y, entre momentos, la reacción.
          for (const h of heroes) {
            if (h.especial) {
              const t = (espera.get(h.id) ?? 0) + dt;
              espera.set(h.id, t);
              if (t > 1.2) {
                espera.delete(h.id);
                manda(h, h.especial);
              }
            }
          }
          const b = avisos.find((x) => x.paran.length && !vistos.has(x.intent) && x.queda < 0.4);
          const h = b && heroes.find((x) => x.id === b.paran[0]);
          if (b && h?.para && entre > 0) {
            vistos.add(b.intent);
            manda(h, h.para);
          }
        }
        cv.style.transition = 'scale 260ms ease-out';
        cv.style.scale = mom.current ? String(CERCA) : '';
      }
      // La fila: centrada sobre el grupo, sin bailar con cada paso (solo si se aleja, y despacio).
      const vivos = heroes.flatMap((h) => (h.en ? [h.en] : []));
      const paso = yo.width < 700 ? 54 : 76;
      if (vivos.length) {
        const mitad = (paso * (heroes.length - 1)) / 2;
        const media = vivos.reduce((s, e) => s + e.x, 0) / vivos.length;
        const meta = {
          x: Math.max(30, Math.min(yo.width - 30 - 2 * mitad, media - mitad)),
          y: Math.max(130, Math.min(...vivos.map((e) => e.top)) - 40),
        };
        const d = (donde.current ??= meta);
        for (const e of ['x', 'y'] as const)
          if (Math.abs(meta[e] - d[e]) > 22) d[e] += (meta[e] - d[e]) * Math.min(1, dt * 2.5);
        if (orden.current.length < vivos.length)
          orden.current = heroes
            .filter((h) => h.en)
            .sort((p, q) => p.en!.x - q.en!.x)
            .map((h) => h.id);
      }
      setFoto({
        w: yo.width,
        h: yo.height,
        heroes,
        avisos,
        fila: { x: donde.current?.x ?? 0, paso, y: donde.current?.y ?? 0 },
      });
    };
    raf = requestAnimationFrame(cuadro);
    return () => cancelAnimationFrame(raf);
  }, []);

  const manda = (h: HeroeV, a: ActView): boolean => {
    const c = mundo.__combat;
    const to = a.to ? { to: a.to } : {};
    const ok =
      (a.kind === 'respuesta'
        ? c?.order({ who: h.id, kind: 'respond', ...to })
        : c?.order({ who: h.id, kind: 'skill', r: a.kind === 'ataque2' ? 2 : 1, ...to })) ?? false;
    return ok;
  };
  /** Lo que hace el jugador: la orden, y un destello donde ocurre. */
  const juega = (h: HeroeV, a: ActView) => {
    if (!manda(h, a)) return;
    haptic('thud');
    if (a.now) audio.play('coin', 0.6);
    if (h.en) setEco({ id: Math.random(), x: h.en.x, y: h.en.feet, color: a.color ?? '#feae34' });
    if (mom.current) suelta();
    suave.current = 0;
  };
  const toca = (h: HeroeV) => {
    if (h.para) juega(h, h.para);
    else if (h.especial && modo === 'tocar') juega(h, h.especial);
  };
  // El teclado (escritorio): Q W E R, un héroe cada una.
  const teclas = useRef(toca);
  teclas.current = toca;
  useEffect(() => {
    const baja = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const h = ahora.current?.heroes['qwer'.indexOf(e.key.toLowerCase())];
      if (h) teclas.current(h);
    };
    addEventListener('keydown', baja);
    return () => removeEventListener('keydown', baja);
  }, []);

  /** El dedo sobre un héroe: tocarlo es actuar; dejarlo, su ficha; arrastrarlo, su blanco. */
  const dedo = useRef<{ h: string; x: number; y: number; t: number } | null>(null);
  const levanta = () => {
    if (dedo.current) clearTimeout(dedo.current.t);
    dedo.current = null;
    setFicha(null);
  };
  useEffect(() => {
    addEventListener('pointerup', levanta);
    addEventListener('pointercancel', levanta);
    return () => {
      removeEventListener('pointerup', levanta);
      removeEventListener('pointercancel', levanta);
    };
  }, []);
  const enHeroe = (h: HeroeV, a?: ActView) => ({
    onPointerDown: (e: PointerEvent) => {
      const t = window.setTimeout(() => {
        haptic('select');
        setFicha(h.id);
      }, DEJAR);
      dedo.current = { h: h.id, x: e.clientX, y: e.clientY, t };
    },
    onPointerMove: (e: PointerEvent) => {
      const d = dedo.current;
      if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) < ARRASTRE) return;
      clearTimeout(d.t);
      dedo.current = null;
      if (abierta.current) return;
      const cv = document.querySelector('.fight-canvas');
      const hx = h.en;
      const yo = caja.current?.getBoundingClientRect();
      if (!cv || !hx || !yo) return;
      (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
      cv.dispatchEvent(
        new PointerEvent('pointerdown', {
          clientX: yo.left + hx.x,
          clientY: yo.top + (hx.top + hx.feet) / 2,
          pointerId: e.pointerId,
          bubbles: true,
        }),
      );
    },
    onPointerUp: () => {
      if (dedo.current?.h !== h.id || abierta.current) return;
      if (a) juega(h, a);
      else toca(h);
    },
  });

  if (!foto) return <div class="cp" ref={caja} />;
  const { heroes, avisos } = foto;
  const enMomento = momento && avisos.find((a) => a.id === momento.foe);
  const verBurbujas = modo === 'tocar' || !!enMomento;
  const enFila = modo === 'tocar' && fila;
  /** Dónde está el botón de un héroe. */
  const boton = (h: HeroeV) =>
    enFila
      ? { x: foto.fila.x + foto.fila.paso * orden.current.indexOf(h.id), y: foto.fila.y }
      : { x: h.en!.x, y: h.en!.top - 24 };
  const paraAlguien = avisos.filter((a) => a.paran.length);
  // Cada héroe, sus burbujas: la reacción que toca o, si no, sus especiales listos.
  const burbujas = heroes.flatMap((h) =>
    !h.en
      ? []
      : (h.para ? [h.para] : modo === 'tocar' ? h.listos.slice(0, 1) : []).map((a) => ({
          h,
          a,
          en: h.en!,
        })),
  );
  const alto = separa(burbujas);
  const f = ficha && heroes.find((h) => h.id === ficha);
  return (
    <div class={`cp ${enMomento ? 'is-momento' : ''}`} ref={caja}>
      {enMomento && <div class="cp-velo" />}
      <svg class="cp-hilos" width={foto.w} height={foto.h} aria-hidden="true">
        {verBurbujas &&
          (enMomento ? [enMomento] : paraAlguien).flatMap((a) =>
            heroes
              .filter((h) => h.en && a.paran.includes(h.id))
              .map((h) => (
                <line
                  key={a.id + h.id}
                  x1={boton(h).x}
                  y1={boton(h).y}
                  x2={a.en.x}
                  y2={yAviso(a)}
                  stroke={a.color}
                />
              )),
          )}
        {enFila &&
          heroes.map(
            (h) =>
              h.en && (
                <path
                  key={`t-${h.id}`}
                  class="cp-tallo"
                  d={`M${boton(h).x} ${boton(h).y + 20}L${h.en.x} ${h.en.top + 2}`}
                  stroke={
                    h.para?.color ??
                    ((h.lanza ?? h.especial)
                      ? colorDe((h.lanza?.act ?? h.especial)!.id)
                      : '#5a6988')
                  }
                />
              ),
          )}
        {heroes.map(
          (h) =>
            h.en &&
            h.para &&
            modo === 'tocar' && (
              <ellipse key={h.id} cx={h.en.x} cy={h.en.feet} rx="24" ry="8" stroke={h.para.color} />
            ),
        )}
      </svg>
      {avisos.map((a) => {
        const gordo = enMomento?.id === a.id;
        const q = gordo ? momento!.queda : a.queda;
        return (
          <button
            key={a.id}
            class={`cp-aviso ${a.paran.length ? 'is-para' : ''} ${gordo ? 'is-gordo' : ''}`}
            style={{ left: a.en.x, top: yAviso(a), '--c': a.color, '--q': q }}
            disabled={!a.paran.length || (modo === 'momentos' && !gordo)}
            aria-label={`${a.nombre}: parar`}
            onClick={() => {
              const h = heroes.find((x) => x.id === a.paran[0]);
              if (h) toca(h);
            }}
          >
            <i />
            <PixIcon id={a.icono} color={a.color} size={gordo ? 34 : 24} />
            <span>{a.nombre}</span>
          </button>
        );
      })}
      {heroes.map((h) => {
        if (!h.en) return null;
        return (
          <div key={h.id}>
            {verBurbujas && (
              <button
                class="cp-heroe"
                style={{ left: h.en.x, top: h.en.top - 8, height: h.en.feet - h.en.top + 16 }}
                aria-label={h.nombre}
                {...enHeroe(h)}
              />
            )}
            {vidas === 'escena' && (
              <span
                class={`cp-vida ${h.hp < 0.35 ? 'is-low' : ''}`}
                style={{ left: h.en.x, top: h.en.feet + 5 }}
                role="img"
                aria-label={`${h.nombre}, vida ${Math.round(h.hp * 100)} %`}
              >
                <i style={{ width: `${h.hp * 100}%` }} />
                {modo !== 'momentos' && !enFila && <s style={{ width: `${h.carga * 100}%` }} />}
              </span>
            )}
          </div>
        );
      })}
      {enFila &&
        heroes.map((h) => {
          if (!orden.current.includes(h.id)) return null;
          const a =
            h.para ?? h.lanza?.act ?? h.especial ?? h.acts.find((x) => x.kind !== 'respuesta');
          const b = boton(h);
          const estado = h.para
            ? 'is-para'
            : h.lanza
              ? 'is-lanza'
              : h.especial
                ? 'is-listo'
                : 'is-gris';
          return (
            <button
              key={`f-${h.id}`}
              class={`cp-boton ${estado} ${a ? '' : 'is-caido'}`}
              style={{ left: b.x, top: b.y }}
              disabled={!a}
              aria-label={`${h.nombre}: ${a?.name ?? ''}`}
              {...enHeroe(h)}
            >
              {a && (
                <Boton
                  estado={estado}
                  icon={a.icon}
                  color={h.para?.color ?? colorDe(a.id)}
                  carga={h.lanza?.queda ?? h.carga}
                  dos={h.listos.length > 1}
                  tarde={
                    h.tarde && { icon: h.tarde.icon, color: h.tarde.color!, carga: h.tarde.charge }
                  }
                />
              )}
            </button>
          );
        })}
      {verBurbujas &&
        !enFila &&
        burbujas.map(
          ({ h, a, en }, i) =>
            (!enMomento || h.para) && (
              <button
                key={h.id + a.kind}
                class={`cp-burbuja ${h.para ? 'is-para' : ''}`}
                style={{
                  left: en.x,
                  top: alto[i],
                  '--c': h.para ? (a.color ?? '#feae34') : '#feae34',
                }}
                aria-label={`${h.nombre}: ${a.name}`}
                {...enHeroe(h, a)}
              >
                <PixIcon id={a.icon} color={INK} size={h.para ? 26 : 20} />
                {!h.para && h.listos.length > 1 && <em>2</em>}
                {enMomento && (
                  <span>
                    <b>{h.nombre}</b> <q>{a.name}</q>
                  </span>
                )}
              </button>
            ),
        )}
      {f && (
        <section class="cp-ficha" aria-label={f.nombre}>
          <h2>{f.nombre}</h2>
          {f.acts.map((a) => (
            <p key={a.kind}>
              <PixIcon id={a.icon} color={a.color ?? '#feae34'} size={22} />
              <span>
                <b>{a.name}</b>
                {a.secs !== undefined && !a.ready ? ` · ${a.secs} s` : ' · lista'}
                <small>{a.text}</small>
              </span>
            </p>
          ))}
        </section>
      )}
      {eco && (
        <span key={eco.id} class="cp-eco" style={{ left: eco.x, top: eco.y, '--c': eco.color }} />
      )}
      {vidas === 'tira' && (
        <footer class="cp-pie">
          <ul>
            {heroes.map((h) => {
              const f = fight.heroes.find((x) => x.id === h.id);
              return (
                <li key={h.id} class={h.hp <= 0 ? 'is-down' : ''}>
                  {f && <Portrait look={fighterLook(game, f)} scale={1} alive={h.hp > 0} />}
                  <span>
                    <small>{h.nombre}</small>
                    <Life hp={h.hp} low={h.hp < 0.35} />
                  </span>
                </li>
              );
            })}
          </ul>
        </footer>
      )}
    </div>
  );
}

/** El aviso, sobre la cabeza del enemigo (los grandes, dentro del cuadro). */
const yAviso = (a: AvisoV) => Math.max(112, a.en.top - 26);

/** La altura de cada burbuja: las que caerían juntas, una encima de otra. */
function separa(bs: readonly { en: Sitio }[]): number[] {
  const puestas: { x: number; y: number }[] = [];
  for (const { en } of bs) {
    let y = en.top - 24;
    while (puestas.some((p) => Math.hypot(p.x - en.x, p.y - y) < 46) && y > 130) y -= 10;
    puestas.push({ x: en.x, y });
  }
  return puestas.map((p) => p.y);
}
