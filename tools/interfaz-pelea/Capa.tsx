/**
 * Lo que se pinta encima de la pelea en las tres propuestas: los avisos sobre los enemigos, las
 * burbujas sobre los héroes, los dos botones de los pulgares y los momentos clave. Lee la pelea en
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
import type { Caja } from '../../src/world/visor/gente';
import type { Guion } from '../../src/world/visor/replay';
import type { Visor } from '../../src/world/visor/escena';

export type Modo = 'hoy' | 'tocar' | 'pulgares' | 'momentos';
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
  carga: number;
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
}

/** Un momento clave (propuesta 3): lo que dura de verdad y lo que se espera entre dos (s). */
const MOMENTO = 3;
const ENTRE = 5;
/** La cámara en un momento: a qué ritmo va la pelea y cuánto se acerca. */
const FRENO = 0.05;
const CERCA = 1.22;
/** Lo que hay que mover el dedo para que sea arrastrar (marcar un blanco) y no tocar. */
const ARRASTRE = 9;

export function Capa({
  modo,
  vidas,
  fight,
  game,
}: {
  modo: Modo;
  vidas: Vidas;
  fight: BossFight;
  game: GameState;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const [foto, setFoto] = useState<Foto | null>(null);
  const [momento, setMomento] = useState<{ foe: string; queda: number } | null>(null);
  const [eco, setEco] = useState<{ id: number; x: number; y: number; color: string } | null>(null);
  const mom = useRef<{ foe: string; intent: Intent; left: number } | null>(null);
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
        imp.step = (d: number) => paso(d * (mom.current ? FRENO : 1));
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
        return {
          id: u.id,
          nombre: u.name.split(' ')[0]!,
          hp: Math.max(0, u.hp) / u.max,
          en: alive(u) ? sitio(visor.cajas.heroes[i]) : null,
          acts,
          para: acts.find((a) => a.now),
          especial: at.find((a) => a.ready),
          carga: at[0]?.charge ?? 0,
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
      setFoto({ w: yo.width, h: yo.height, heroes, avisos });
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
  };
  const toca = (h: HeroeV) => {
    if (h.para) juega(h, h.para);
    else if (h.especial && modo === 'tocar') juega(h, h.especial);
  };
  const reacciona = () => {
    const f = ahora.current;
    // Lo que va a caer antes, y el primero que lo pueda parar.
    const a = f?.avisos
      .filter((x) => x.paran.length)
      .sort((x, y) => x.intent.left - y.intent.left)[0];
    const h = a && f?.heroes.find((x) => x.id === a.paran[0]);
    if (h) toca(h);
  };
  const lanza = () => {
    const h = ahora.current?.heroes.find((x) => x.especial);
    if (h?.especial) juega(h, h.especial);
  };

  // El teclado (escritorio): Q W E R, un héroe cada una; F y J, los dos botones.
  const teclas = useRef({ toca, reacciona, lanza });
  teclas.current = { toca, reacciona, lanza };
  useEffect(() => {
    const baja = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = teclas.current;
      const i = 'qwer'.indexOf(e.key.toLowerCase());
      if (modo === 'pulgares') {
        if (e.key === 'f') t.lanza();
        if (e.key === 'j') t.reacciona();
      } else if (i >= 0) {
        const h = ahora.current?.heroes[i];
        if (h) t.toca(h);
      }
    };
    addEventListener('keydown', baja);
    return () => removeEventListener('keydown', baja);
  }, []);

  /** El dedo sobre un héroe: tocarlo es actuar; arrastrarlo, marcar su blanco (como hoy). */
  const dedo = useRef<{ h: string; x: number; y: number } | null>(null);
  const enHeroe = (h: HeroeV) => ({
    onPointerDown: (e: PointerEvent) => {
      dedo.current = { h: h.id, x: e.clientX, y: e.clientY };
    },
    onPointerMove: (e: PointerEvent) => {
      const d = dedo.current;
      if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) < ARRASTRE) return;
      dedo.current = null;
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
      if (dedo.current?.h === h.id) toca(h);
      dedo.current = null;
    },
  });

  if (!foto) return <div class="cp" ref={caja} />;
  const { heroes, avisos } = foto;
  const enMomento = momento && avisos.find((a) => a.id === momento.foe);
  const verBurbujas = modo === 'tocar' || !!enMomento;
  const paraAlguien = avisos.filter((a) => a.paran.length);
  const dobla = separa(heroes.filter((h) => h.para ?? (modo === 'tocar' && h.especial)));
  const sig = heroes.find((h) => h.especial);
  const listos = heroes.filter((h) => h.especial).length;
  const urge = [...paraAlguien].sort((x, y) => x.intent.left - y.intent.left)[0];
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
                  x1={h.en!.x}
                  y1={h.en!.top - 24 - dobla(h.id)}
                  x2={a.en.x}
                  y2={yAviso(a)}
                  stroke={a.color}
                />
              )),
          )}
        {heroes.map(
          (h) =>
            h.en &&
            h.para &&
            modo !== 'momentos' && (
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
        const act = h.para ?? (modo === 'tocar' ? h.especial : undefined);
        const ver = act && verBurbujas && (!enMomento || h.para);
        return (
          <div key={h.id}>
            {verBurbujas && (
              <button
                class="cp-heroe"
                style={{ left: h.en.x, top: h.en.top - 8, height: h.en.feet - h.en.top + 16 }}
                aria-label={act ? `${h.nombre}: ${act.name}` : h.nombre}
                {...enHeroe(h)}
              />
            )}
            {ver && (
              <button
                class={`cp-burbuja ${h.para ? 'is-para' : ''}`}
                style={{
                  left: h.en.x,
                  top: h.en.top - 24 - dobla(h.id),
                  '--c': act.color && h.para ? act.color : '#feae34',
                }}
                aria-label={`${h.nombre}: ${act.name}`}
                onClick={() => juega(h, act)}
              >
                <PixIcon id={act.icon} color={INK} size={h.para ? 26 : 20} />
                {enMomento && (
                  <span>
                    <b>{h.nombre}</b> <q>{act.name}</q>
                  </span>
                )}
              </button>
            )}
            {vidas === 'escena' && (
              <span
                class={`cp-vida ${h.hp < 0.35 ? 'is-low' : ''}`}
                style={{ left: h.en.x, top: h.en.feet + 5 }}
                role="img"
                aria-label={`${h.nombre}, vida ${Math.round(h.hp * 100)} %`}
              >
                <i style={{ width: `${h.hp * 100}%` }} />
                {modo !== 'momentos' && <s style={{ width: `${h.carga * 100}%` }} />}
              </span>
            )}
          </div>
        );
      })}
      {eco && (
        <span key={eco.id} class="cp-eco" style={{ left: eco.x, top: eco.y, '--c': eco.color }} />
      )}
      {(vidas === 'tira' || modo === 'pulgares') && (
        <footer class="cp-pie">
          {modo === 'pulgares' && (
            <button
              class={`cp-pulgar ${sig ? 'is-listo' : ''}`}
              style={{ '--c': '#feae34' }}
              disabled={!sig}
              onPointerDown={lanza}
            >
              {sig?.especial && <PixIcon id={sig.especial.icon} color={INK} size={30} />}
              <b>Especial</b>
              <small>{sig ? sig.especial!.name : 'Cargando'}</small>
              {listos > 1 && <em>{listos}</em>}
              <kbd>F</kbd>
            </button>
          )}
          {vidas === 'tira' && (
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
          )}
          {modo === 'pulgares' && (
            <button
              class={`cp-pulgar ${urge ? 'is-listo is-urge' : ''}`}
              style={{ '--c': urge?.color ?? '#8b9bb4' }}
              disabled={!urge}
              onPointerDown={reacciona}
            >
              {urge && <PixIcon id={urge.icono} color={INK} size={30} />}
              <b>Reaccionar</b>
              <small>{urge ? 'Ahora' : 'Nada que parar'}</small>
              <kbd>J</kbd>
            </button>
          )}
        </footer>
      )}
    </div>
  );
}

/** El aviso, sobre la cabeza del enemigo (los grandes, dentro del cuadro). */
const yAviso = (a: AvisoV) => Math.max(112, a.en.top - 26);

/** Las burbujas de dos héroes muy juntos, a distinta altura (cuánto sube cada una). */
function separa(heroes: HeroeV[]): (id: string) => number {
  const sube = new Map<string, number>();
  const puestas: { x: number; y: number }[] = [];
  for (const h of heroes) {
    if (!h.en) continue;
    let s = 0;
    const y = () => h.en!.top - 24 - s;
    while (puestas.some((p) => Math.hypot(p.x - h.en!.x, p.y - y()) < 48) && s < 200) s += 12;
    puestas.push({ x: h.en.x, y: y() });
    sube.set(h.id, s);
  }
  return (id) => sube.get(id) ?? 0;
}
