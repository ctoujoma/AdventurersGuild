/**
 * Los mandos del asalto, en la escena: el botón de cada héroe (el de las demás peleas), en fila bajo
 * los suyos en cada sala o todos en una fila abajo; los que no se ven, en un grupo al borde con el
 * nombre de su sala. Lee la escena del juego (`__scene`) y le da las órdenes de siempre.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { audio } from '../../src/audio/audio';
import type { AssaultRun } from '../../src/core/assault';
import type { GameState } from '../../src/core/model';
import { haptic } from '../../src/platform/haptics';
import { BotonHeroe, colorEspecial, type EstadoBoton } from '../../src/ui/BotonHeroe';
import { aCola, whyText, type ActView } from '../../src/ui/intenciones';
import {
  avisosDe,
  mandoDe,
  mandosHeroe,
  type MandoAviso,
  type MandoHeroe,
} from '../../src/ui/MandosEscena';
import { PixIcon } from '../../src/ui/PixIcon';
import { roomName } from '../../src/ui/works';

export type Modo = 'hoy' | 'grupo' | 'abajo';
export interface Opciones {
  freno: boolean;
}

/** Lo que se usa de la escena del juego. */
interface Escena {
  camera: {
    zoom: number;
    toScreen(x: number, y: number): { x: number; y: number };
    toWorld(x: number, y: number): { x: number; y: number };
  };
  crowd: { where(id: string): { x: number; y: number; down: boolean } | null };
  liveRaid: {
    live: AssaultRun;
    foeNear(x: number, y: number): string | null;
    marca(who: string, to: string): boolean;
    send(id: string, room: string): boolean;
    focus(prefer?: string | null): { x: number; y: number } | null;
    brawls(): { node: string; x: number; y: number }[];
  } | null;
  raidHold: boolean;
  raidFollow: boolean;
  raidPrefer: string | null;
  roomAt(x: number, y: number): string | null;
  heroAt(x: number, y: number): string | null;
  click(x: number, y: number): void;
  raidStep(dt: number): void;
}
interface Juego {
  get(): GameState;
}
export const escena = () => (window as unknown as { __scene?: Escena }).__scene;
export const juego = () => (window as unknown as { __game?: Juego }).__game;

const MANTENER = 350;
const ARRASTRA = 9;
/** El freno, solo ante el golpe del cabecilla que alguien puede parar. */
const FRENO = { ritmo: 0.12, dura: 2 };

interface Vista {
  heroes: (MandoHeroe & { nodo: string })[];
  avisos: MandoAviso[];
  banda: string;
  quedan: number;
  eran: number;
  /** Las salas de los que no se ven, con sus héroes. */
  fuera: { nodo: string; ids: string[] }[];
}

const nombreSala = (n: string) =>
  n === 'patio' ? 'Patio' : n === 'fuera' ? 'Fuera' : roomName(juego()!.get(), n) || n;

/** Con los mandos en la escena, la cámara mira a los dos bandos (hoy, solo a los bandidos). */
function encuadra(s: Escena) {
  const show = s.liveRaid!;
  const hoy = show.focus.bind(show);
  show.focus = (prefer) => {
    const f = hoy(prefer);
    if (!f || document.body.dataset.modo === 'hoy') return f;
    const nodo = (show.brawls().find((b) => b.node === prefer) ?? show.brawls()[0])?.node;
    if (!nodo) return { x: f.x, y: f.y - 16 };
    const xs = show.live.units
      .filter((u) => u.node === nodo && !u.to && !u.down && !u.gone)
      .map((u) => s.crowd.where(u.id)?.x)
      .filter((x): x is number => x !== undefined);
    return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: f.y - 16 };
  };
}

export function Capa({ modo, op }: { modo: Modo; op: Opciones }) {
  const caja = useRef<HTMLDivElement>(null);
  const piezas = useRef(new Map<string, HTMLElement | SVGLineElement>());
  const [v, setV] = useState<Vista | null>(null);
  const [ficha, setFicha] = useState<string | null>(null);
  const [eco, setEco] = useState<{ n: number; id: string; color: string } | null>(null);
  const m = useRef({ v, ficha, modo, op });
  m.current = { v, ficha, modo, op };
  const freno = useRef({ hasta: 0, de: null as object | null });
  const drag = useRef<{
    id: string;
    x: number;
    y: number;
    px: number;
    py: number;
    reloj: number;
    va: boolean;
  } | null>(null);
  const ref = (k: string) => (el: HTMLElement | SVGLineElement | null) => {
    if (el) piezas.current.set(k, el);
    else piezas.current.delete(k);
  };

  const lanza = (id: string, a: ActView) => {
    const live = escena()?.liveRaid?.live;
    if (!live) return;
    const to = a.to ? { to: a.to } : {};
    if (aCola(a)) {
      live.order({ kind: 'cola', act: a.kind, who: id, ...to });
      audio.play('select', 0.5);
      return;
    }
    const ok =
      a.kind === 'respuesta'
        ? live.order({ kind: 'respond', who: id, ...to })
        : live.order({ kind: 'skill', who: id, r: a.kind === 'ataque2' ? 2 : 1, ...to });
    if (!ok) return;
    freno.current.hasta = 0;
    audio.play(a.now ? 'coin' : 'select', 0.6);
    haptic(a.now ? 'thud' : 'select');
    setEco({ n: Date.now(), id, color: (a.now && a.color) || colorEspecial(a.id) });
  };
  const toca = useRef<(id: string) => void>(() => {});
  toca.current = (id) => {
    const h = m.current.v?.heroes.find((x) => x.id === id);
    const a = h && !h.down ? mandoDe(h) : undefined;
    if (a && !(h!.lanza && !a.now)) lanza(id, a);
  };

  // Tocar a un héroe en la escena, como tocar su botón; y el freno, sobre el reloj del asalto.
  useEffect(() => {
    const s = escena();
    if (!s) return;
    const click = s.click;
    const paso = s.raidStep;
    s.click = function (x, y) {
      const id = m.current.modo !== 'hoy' && this.liveRaid ? this.heroAt(x, y) : null;
      if (id && m.current.v?.heroes.some((h) => h.id === id)) toca.current(id);
      else click.call(this, x, y);
    };
    s.raidStep = function (dt) {
      const f = m.current.modo !== 'hoy' && performance.now() < freno.current.hasta;
      paso.call(this, f ? dt * FRENO.ritmo : dt);
    };
    return () => {
      s.click = click;
      s.raidStep = paso;
    };
  }, []);

  useEffect(() => {
    let raf = 0;
    let antes = performance.now();
    let ui = 0;
    const prepara = new Map<string, number>();
    const vistos = new WeakSet<object>();
    const mirados = new WeakSet<object>();
    const sitio = new Map<string, { x: number; y: number }>();
    /** El orden de cada fila: solo cambia si cambia quién está en ella. */
    const orden = new Map<string, string[]>();
    const cuadro = (ahora: number) => {
      raf = requestAnimationFrame(cuadro);
      const dt = Math.min(0.1, (ahora - antes) / 1000);
      antes = ahora;
      const s = escena();
      const live = s?.liveRaid?.live;
      const el = document.querySelector<HTMLElement>('.game .stage');
      const c = caja.current;
      if (!s || !live || !el || !c || m.current.modo === 'hoy') {
        if (m.current.v) setV(null);
        return;
      }
      if (!mirados.has(s.liveRaid!)) {
        mirados.add(s.liveRaid!);
        encuadra(s);
      }
      const base = c.parentElement!.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      c.style.transform = `translate(${r.left - base.left}px, ${r.top - base.top}px)`;
      c.style.width = `${r.width}px`;
      c.style.height = `${r.height}px`;
      const W = r.width;
      const H = r.height;
      const z = s.camera.zoom;
      const alto = 27 * z;
      const ancho = W >= 700;
      const de = (id: string) => {
        const w = s.crowd.where(id);
        return w && !w.down ? s.camera.toScreen(w.x, w.y) : null;
      };
      const gente = live.defs().filter((d) => !d.worker);
      const vivos = gente.filter((d) => !d.down && d.hp > 0);
      const seVe = (p: { x: number; y: number } | null) =>
        !!p && p.x > 8 && p.x < W - 8 && p.y > 40 && p.y - alto < H - 40;
      const P = new Map(vivos.map((d) => [d.id, de(d.id)]));
      const abajo = m.current.modo === 'abajo';
      const mueve = (k: string, x: number, y: number, ve = true) => {
        const e = piezas.current.get(k);
        if (!e) return;
        e.style.visibility = ve ? 'visible' : 'hidden';
        if (ve) e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      };
      const linea = (k: string, ve: boolean, x1 = 0, y1 = 0, x2 = 0, y2 = 0) => {
        const e = piezas.current.get(k);
        if (!e) return;
        e.style.visibility = ve ? 'visible' : 'hidden';
        e.setAttribute('x1', x1.toFixed(1));
        e.setAttribute('y1', y1.toFixed(1));
        e.setAttribute('x2', x2.toFixed(1));
        e.setAttribute('y2', y2.toFixed(1));
      };
      const paso = ancho ? 70 : 52;
      const meta = new Map<string, { x: number; y: number }>();
      const fuera = new Map<string, string[]>();
      if (abajo) {
        const n = gente.length;
        const q = Math.min(paso, (W - 60) / Math.max(1, n - 1));
        gente.forEach((d, i) =>
          meta.set(d.id, { x: W / 2 + (i - (n - 1) / 2) * q, y: H - (ancho ? 54 : 44) }),
        );
        for (const d of vivos)
          if (!seVe(P.get(d.id)!)) fuera.set(d.node, [...(fuera.get(d.node) ?? []), d.id]);
      } else {
        const filas = new Map<string, string[]>();
        // La sala de la pelea que se mira va entera en su fila, aunque alguien asome por el borde.
        const mira = s.raidFollow
          ? (s.liveRaid!.brawls().find((b) => b.node === s.raidPrefer) ?? s.liveRaid!.brawls()[0])
          : undefined;
        for (const d of vivos) {
          const p = P.get(d.id);
          if (!p || (!seVe(p) && (d.to || d.node !== mira?.node)))
            fuera.set(d.node, [...(fuera.get(d.node) ?? []), d.id]);
          else {
            // Quien va de camino lleva el suyo consigo.
            const k = d.to ? `va-${d.id}` : d.node;
            filas.set(k, [...(filas.get(k) ?? []), d.id]);
          }
        }
        const puestas: { x0: number; x1: number; y: number }[] = [];
        for (const [k, ids] of filas) {
          const o = orden.get(k);
          const junta =
            o && o.length === ids.length && ids.every((id) => o.includes(id))
              ? o
              : [...ids].sort((a, b) => P.get(a)!.x - P.get(b)!.x);
          orden.set(k, junta);
          const largo = paso * (ids.length - 1);
          const media = ids.reduce((a, id) => a + P.get(id)!.x, 0) / ids.length;
          const pies = Math.max(...ids.map((id) => P.get(id)!.y));
          let x0 = Math.max(30, Math.min(W - 30 - largo, media - largo / 2));
          const y = Math.min(H - 34, pies + alto * 0.5 + 12);
          for (const f of puestas)
            if (Math.abs(f.y - y) < 48 && x0 < f.x1 + 50 && x0 + largo > f.x0 - 50)
              x0 = media > (f.x0 + f.x1) / 2 ? f.x1 + 56 : f.x0 - 56 - largo;
          puestas.push({ x0, x1: x0 + largo, y });
          junta.forEach((id, i) => meta.set(id, { x: x0 + paso * i, y }));
        }
      }
      for (const d of gente) {
        const g = meta.get(d.id);
        const p = P.get(d.id) ?? null;
        const ve = !!p && seVe(p);
        if (!g) sitio.delete(d.id);
        else {
          const q = sitio.get(d.id);
          // La fila sigue a la cámara al momento y se recoloca despacio.
          const k = abajo || !q ? 1 : Math.min(1, dt * 9);
          sitio.set(d.id, q ? { x: q.x + (g.x - q.x) * k, y: q.y + (g.y - q.y) * k } : g);
        }
        const b = sitio.get(d.id);
        mueve(`b-${d.id}`, b?.x ?? 0, b?.y ?? 0, !!b);
        mueve(`p-${d.id}`, p?.x ?? 0, p?.y ?? 0, ve);
        // En la fila de abajo el hilo es largo: solo cuando ese botón pide algo.
        const h = abajo ? m.current.v?.heroes.find((x) => x.id === d.id) : undefined;
        const pide = !abajo || !!(h && (h.lanza || mandoDe(h)?.ready));
        linea(`t-${d.id}`, !!b && ve && pide, b?.x, (b?.y ?? 0) - 20, p?.x, (p?.y ?? 0) + 3);
      }
      const arr = drag.current;
      if (arr?.va) {
        const p = de(arr.id) ?? sitio.get(arr.id);
        linea('flecha', !!p, p?.x, p?.y, arr.px - r.left, arr.py - r.top);
      } else linea('flecha', false);
      const puestos: { x: number; y: number }[] = [];
      for (const a of m.current.v?.avisos ?? []) {
        const p = de(a.id);
        const x = Math.max(44, Math.min(W - 44, p?.x ?? 0));
        let y = Math.max(46, (p?.y ?? 0) - alto - (a.paran.length ? 52 : 40));
        while (puestos.some((q) => Math.abs(q.x - x) < 62 && Math.abs(q.y - y) < 58)) y -= 58;
        puestos.push({ x, y });
        const ve = seVe(p);
        mueve(`a-${a.id}`, x, y, ve);
        for (const id of a.paran) {
          const b = sitio.get(id);
          linea(`h-${a.id}-${id}`, ve && !!b, b?.x, b?.y, x, y);
        }
      }
      if ((ui += dt) < 0.1) return;
      ui = 0;
      const bandidos = live.bands();
      const nombre = new Map(
        juego()!
          .get()
          .heroes.map((h) => [h.id, h.name]),
      );
      const heroes = gente.map((d) => ({
        ...mandosHeroe(
          { ...d, name: nombre.get(d.id) ?? d.id },
          live.choices?.(d.id),
          bandidos,
          prepara,
        ),
        nodo: d.node,
      }));
      const avisos = avisosDe(bandidos, heroes);
      for (const a of avisos) {
        const it = bandidos.find((x) => x.id === a.id)!.intent!;
        if (!a.paran.length || vistos.has(it)) continue;
        vistos.add(it);
        audio.play('select', 0.9);
        haptic('select');
        if (m.current.op.freno && bandidos.find((x) => x.id === a.id)!.foe === 'cabecilla')
          freno.current = { hasta: ahora + FRENO.dura * 1000, de: it };
      }
      if (freno.current.de && !bandidos.some((x) => x.intent === freno.current.de))
        freno.current = { hasta: 0, de: null };
      setV({
        heroes: live.result ? [] : heroes,
        avisos: live.result ? [] : avisos,
        banda: juego()!.get().raid?.band as unknown as string,
        quedan: bandidos.filter((x) => !x.down && !x.gone && x.hp > 0).length,
        eran: bandidos.length,
        fuera: live.result ? [] : [...fuera].map(([nodo, ids]) => ({ nodo, ids })),
      });
    };
    raf = requestAnimationFrame(cuadro);
    return () => cancelAnimationFrame(raf);
  }, []);

  const pulsa = (id: string, e: PointerEvent) => {
    e.preventDefault();
    drag.current = {
      id,
      x: e.clientX,
      y: e.clientY,
      px: e.clientX,
      py: e.clientY,
      va: false,
      reloj: window.setTimeout(() => {
        if (!drag.current || drag.current.va) return;
        haptic('select');
        const s = escena();
        if (s) s.raidHold = true;
        setFicha(id);
      }, MANTENER),
    };
  };
  useEffect(() => {
    const f = (e: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      d.px = e.clientX;
      d.py = e.clientY;
      if (e.type === 'pointermove') {
        if (!m.current.ficha && Math.hypot(d.px - d.x, d.py - d.y) > ARRASTRA) {
          d.va = true;
          clearTimeout(d.reloj);
        }
        return;
      }
      clearTimeout(d.reloj);
      drag.current = null;
      const s = escena();
      if (m.current.ficha) {
        if (s) s.raidHold = false;
        setFicha(null);
        return;
      }
      if (e.type !== 'pointerup' || !s?.liveRaid) return;
      if (!d.va) return toca.current(d.id);
      const r = document.querySelector('.game .stage')!.getBoundingClientRect();
      const [x, y] = [d.px - r.left, d.py - r.top];
      const w = s.camera.toWorld(x, y);
      const foe = s.liveRaid.foeNear(w.x, w.y);
      if (foe) s.liveRaid.marca(d.id, foe);
      else {
        const sala = s.roomAt(x, y);
        if (sala && s.liveRaid.send(d.id, sala)) audio.play('build', 0.5);
      }
    };
    const cuales = ['pointermove', 'pointerup', 'pointercancel'] as const;
    for (const k of cuales) addEventListener(k, f);
    return () => {
      for (const k of cuales) removeEventListener(k, f);
    };
  }, []);

  const boton = (h: Vista['heroes'][number], suelto = true) => {
    const a = mandoDe(h);
    const estado: EstadoBoton = a?.now
      ? 'is-para'
      : h.lanza
        ? 'is-lanza'
        : a?.ready
          ? 'is-listo'
          : 'is-gris';
    const no = a && !a.ready && !h.lanza && a.why && a.why !== 'recarga' ? a.why : undefined;
    return (
      <button
        class={`me-boton ${estado} ${a ? '' : 'is-caido'} ${suelto ? '' : 'ca-dentro'}`}
        data-heroe={h.id}
        disabled={!a}
        aria-label={a ? `${h.nombre}: ${a.name}` : h.nombre}
        onPointerDown={(e) => pulsa(h.id, e)}
        onClick={(e) => {
          if (e.detail === 0) toca.current(h.id);
        }}
      >
        {a && (
          <BotonHeroe
            estado={estado}
            icon={a.icon}
            color={a.now ? (a.color ?? colorEspecial(a.id)) : colorEspecial(a.id)}
            carga={h.lanza?.queda ?? a.charge}
            dos={h.acts.filter((x) => x.kind !== 'respuesta' && x.ready).length > 1}
            cola={h.acts.some((x) => x.queued)}
            critico={!!a.counter}
            tarde={h.tarde && { icon: h.tarde.icon, color: h.tarde.color!, carga: h.tarde.charge }}
          />
        )}
        {no && <span class="me-no">{whyText(no)}</span>}
      </button>
    );
  };

  const f = ficha ? v?.heroes.find((h) => h.id === ficha) : undefined;
  const ver = (nodo: string) => {
    const s = escena();
    if (!s) return;
    s.raidPrefer = nodo;
    s.raidFollow = true;
    // (Sin pelea allí, la cámara va a la sala y se queda.)
    const quien = v?.heroes.find((h) => h.nodo === nodo);
    const w = quien && s.crowd.where(quien.id);
    if (w && !s.liveRaid?.live.bands().some((b) => b.node === nodo)) {
      s.raidFollow = false;
      (s.camera as unknown as { centerOn(x: number, y: number): void }).centerOn(w.x, w.y - 20);
    }
  };
  return (
    <div class="me ca" ref={caja} hidden={!v}>
      {v && (
        <>
          <svg class="me-hilos" aria-hidden="true">
            {v.avisos.flatMap((a) =>
              a.paran.map((id) => (
                <line
                  key={`${a.id}-${id}`}
                  ref={ref(`h-${a.id}-${id}`)}
                  class="me-hilo"
                  stroke={a.color}
                />
              )),
            )}
            {v.heroes.map((h) => {
              const a = mandoDe(h);
              const vivo = a && (a.now || a.ready || h.lanza);
              return (
                <line
                  key={h.id}
                  ref={ref(`t-${h.id}`)}
                  class="me-tallo"
                  stroke={a && vivo ? (a.now ? a.color : colorEspecial(a.id)) : '#5a6988'}
                />
              );
            })}
            <line ref={ref('flecha')} class="ca-flecha" />
          </svg>
          {v.heroes.map((h) => {
            const para = h.acts.find((a) => a.now);
            return (
              <span key={`p-${h.id}`} ref={ref(`p-${h.id}`)} class="me-sitio">
                {para && <i class="me-aro" style={{ '--c': para.color }} />}
                {eco?.id === h.id && <i key={eco.n} class="me-eco" style={{ '--c': eco.color }} />}
              </span>
            );
          })}
          {v.avisos.map((a) => (
            <span
              key={a.id}
              ref={ref(`a-${a.id}`)}
              class={`me-sitio ${a.paran.length ? 'is-para' : ''}`}
            >
              <button
                class={`me-aviso ${a.paran.length ? 'is-para' : ''}`}
                style={{ '--c': a.color, '--q': a.queda }}
                disabled={!a.paran.length}
                aria-label={`${a.nombre}: pararlo`}
                onClick={() => toca.current(a.paran[0]!)}
              >
                <i />
                <PixIcon id={a.icono} color={a.color} size={24} />
                <span>{a.nombre}</span>
              </button>
            </span>
          ))}
          {v.heroes
            .filter((h) => modo === 'abajo' || !v.fuera.some((x) => x.ids.includes(h.id)))
            .map((h) => (
              <span
                key={h.id}
                ref={ref(`b-${h.id}`)}
                class={`me-sitio ${h.acts.some((a) => a.now) ? 'is-para' : ''}`}
              >
                {boton(h)}
                {modo === 'abajo' && v.fuera.some((x) => x.ids.includes(h.id)) && (
                  <button class="ca-sala" onClick={() => ver(h.nodo)}>
                    {nombreSala(h.nodo)}
                  </button>
                )}
              </span>
            ))}
          <div class="ca-arriba">
            <strong>¡Asalto!</strong> Bandidos en pie: {v.quedan} de {v.eran}
          </div>
          {modo === 'grupo' && v.fuera.length > 0 && (
            <div class="ca-fuera">
              {v.fuera.map((x) => (
                <div key={x.nodo}>
                  <button class="ca-ver" onClick={() => ver(x.nodo)}>
                    {nombreSala(x.nodo)}
                    <b aria-hidden="true"> ›</b>
                  </button>
                  <span>
                    {x.ids.map((id) => {
                      const h = v.heroes.find((y) => y.id === id);
                      return h && <span key={id}>{boton(h, false)}</span>;
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
          {f && (
            <section class="me-ficha" aria-label={f.nombre}>
              <h2>
                {f.nombre} <small>{f.vida}</small>
              </h2>
              {f.acts.map((a) => (
                <p key={a.kind}>
                  <PixIcon
                    id={a.icon}
                    color={a.kind === 'respuesta' ? a.color! : colorEspecial(a.id)}
                    size={22}
                  />
                  <span>
                    <b>{a.name}</b>
                    {' · '}
                    {a.ready
                      ? 'lista'
                      : a.secs !== undefined
                        ? `${a.secs} s`
                        : a.why
                          ? whyText(a.why)
                          : ''}
                    <small>{a.text}</small>
                  </span>
                </p>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}
