/**
 * Los mandos del asalto, en la escena (usuario, 28 dic): cada héroe con su botón, el de las demás
 * peleas, en una fila bajo los pies de los de su sala; quien va de camino lleva el suyo. A los que
 * no se ven no se les manda. Tocar lanza (o para un golpe), mantener abre la ficha (y la pelea
 * espera) y arrastrar lo manda a por un bandido o a otra sala. Dónde va cada pieza se pone en cada
 * cuadro, sin repintar; lo que enseña, unas diez veces por segundo.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { audio } from '../audio/audio';
import type { GameState } from '../core/model';
import { haptic } from '../platform/haptics';
import { t } from '../textos';
import { colorEspecial } from './BotonHeroe';
import { aCola, yaEnCola } from './intenciones';
import {
  AvisoMando,
  BotonMando,
  FichaMando,
  avisosDe,
  mandoDe,
  mandosHeroe,
  type MandoAviso,
  type MandoHeroe,
} from './MandosEscena';
import type { GameScene } from './SceneView';

/** Mantener pulsado este rato (ms) abre la ficha; moverse más de esto (px) es arrastrar. */
const MANTENER = 350;
const ARRASTRA_PX = 8;
/** Lo alto de un héroe en la escena (px del mundo). */
const ALTO = 27;
/** Desde este ancho, los botones más separados. */
const ANCHO = 700;

interface Punto {
  x: number;
  y: number;
}
/** Uno de los nuestros, para repartir las filas: su sala y dónde pisa en la pantalla. */
export interface EnFila {
  id: string;
  nodo: string;
  camino: boolean;
  p: Punto | null;
}

/**
 * Dónde va el botón de cada uno: una fila por sala, centrada bajo los suyos, sin salirse ni pisar
 * otra fila. `mira`: la sala que sigue la cámara, que va entera aunque alguien asome por el borde.
 * `orden` recuerda el de cada fila: solo cambia si cambia quién está en ella.
 */
export function filasDe(
  gente: readonly EnFila[],
  { w, h, alto, mira }: { w: number; h: number; alto: number; mira?: string | undefined },
  orden: Map<string, string[]>,
): Map<string, Punto> {
  const paso = w >= ANCHO ? 70 : 52;
  const filas = new Map<string, (EnFila & { p: Punto })[]>();
  for (const d of gente) {
    const { p } = d;
    if (!p || (!seVe(p, w, h, alto) && (d.camino || d.nodo !== mira))) continue;
    const k = d.camino ? `va-${d.id}` : d.nodo;
    filas.set(k, [...(filas.get(k) ?? []), { ...d, p }]);
  }
  const out = new Map<string, Punto>();
  const puestas: { x0: number; x1: number; y: number }[] = [];
  for (const [k, fila] of filas) {
    const antes = orden.get(k);
    const ids =
      antes && antes.length === fila.length && fila.every((d) => antes.includes(d.id))
        ? antes
        : [...fila].sort((a, b) => a.p.x - b.p.x).map((d) => d.id);
    orden.set(k, ids);
    const q = Math.min(paso, (w - 60) / Math.max(1, ids.length - 1));
    const largo = q * (ids.length - 1);
    const media = fila.reduce((a, d) => a + d.p.x, 0) / fila.length;
    const y = Math.min(h - 34, Math.max(...fila.map((d) => d.p.y)) + alto * 0.5 + 12);
    const cabe = (x: number) => Math.max(30, Math.min(w - 30 - largo, x));
    let x0 = cabe(media - largo / 2);
    for (const f of puestas)
      if (Math.abs(f.y - y) < 48 && x0 < f.x1 + 50 && x0 + largo > f.x0 - 50)
        x0 = cabe(media > (f.x0 + f.x1) / 2 ? f.x1 + 56 : f.x0 - 56 - largo);
    puestas.push({ x0, x1: x0 + largo, y });
    ids.forEach((id, i) => out.set(id, { x: x0 + q * i, y }));
  }
  return out;
}

/** Si a uno se le ve entero (o casi) en la escena. */
const seVe = (p: Punto, w: number, h: number, alto: number) =>
  p.x > 8 && p.x < w - 8 && p.y > 40 && p.y - alto < h - 40;

interface Vista {
  heroes: MandoHeroe[];
  avisos: MandoAviso[];
}

export function MandosAsalto({
  game,
  scene,
  auto,
  onAuto,
}: {
  game: GameState;
  scene: { current: GameScene | null };
  auto?: boolean | undefined;
  onAuto?: ((on: boolean) => void) | undefined;
}) {
  const caja = useRef<HTMLDivElement>(null);
  /** Las piezas que se mueven, por su clave. */
  const piezas = useRef(new Map<string, HTMLElement | SVGLineElement>());
  const [v, setV] = useState<Vista>({ heroes: [], avisos: [] });
  const [ficha, setFicha] = useState<string | null>(null);
  const [eco, setEco] = useState<{ n: number; id: string; color: string } | null>(null);
  const m = useRef({ v, ficha, game });
  m.current = { v, ficha, game };
  const press = useRef<(Punto & { id: string; reloj: number; va: boolean }) | null>(null);
  const ref = (k: string) => (el: HTMLElement | SVGLineElement | null) => {
    if (el) piezas.current.set(k, el);
    else piezas.current.delete(k);
  };

  /** Lo que hace tocarle: parar, lanzar o dejarlo en cola. */
  const toca = (id: string) => {
    const live = scene.current?.liveRaid?.live;
    const h = m.current.v.heroes.find((x) => x.id === id);
    const a = h && !h.down ? mandoDe(h) : undefined;
    if (!live || !a || (h!.lanza && !a.now)) return;
    const to = a.to ? { to: a.to } : {};
    if (aCola(a)) {
      if (yaEnCola(live.unit(id), a)) return;
      if (!live.order({ kind: 'cola', act: a.kind, who: id, ...to })) return;
      audio.play('select', 0.5);
      if (auto) onAuto?.(false);
      return;
    }
    const ok =
      a.kind === 'respuesta'
        ? live.order({ kind: 'respond', who: id, ...to })
        : live.order({ kind: 'skill', who: id, r: a.kind === 'ataque2' ? 2 : 1, ...to });
    if (!ok) return;
    audio.play(a.now ? 'coin' : 'select', 0.6);
    haptic(a.now ? 'thud' : 'select');
    setEco({ n: Date.now(), id, color: (a.now && a.color) || colorEspecial(a.id) });
    // Tocar cualquier botón apaga «Auto» entero (4d).
    if (auto && live.autoOn === false) onAuto?.(false);
  };
  const tocaYa = useRef(toca);
  tocaYa.current = toca;

  // Tocar a uno de los nuestros en la escena, como tocar su botón.
  useEffect(() => {
    const s = scene.current;
    if (!s) return;
    s.raidToca = (id) => tocaYa.current(id);
    return () => {
      s.raidToca = null;
    };
  }, [scene]);

  useEffect(() => {
    let raf = 0;
    let antes = performance.now();
    let ui = 1;
    const prepara = new Map<string, number>();
    const avisados = new WeakSet<object>();
    const sitio = new Map<string, Punto>();
    const orden = new Map<string, string[]>();
    const mueve = (k: string, p: Punto | null | undefined) => {
      const e = piezas.current.get(k);
      if (!e) return;
      e.style.visibility = p ? 'visible' : 'hidden';
      if (p) e.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
    };
    const linea = (k: string, a: Punto | null | undefined, b: Punto | null | undefined) => {
      const e = piezas.current.get(k);
      if (!e) return;
      e.style.visibility = a && b ? 'visible' : 'hidden';
      if (!a || !b) return;
      e.setAttribute('x1', a.x.toFixed(1));
      e.setAttribute('y1', a.y.toFixed(1));
      e.setAttribute('x2', b.x.toFixed(1));
      e.setAttribute('y2', b.y.toFixed(1));
    };
    const cuadro = (ahora: number) => {
      raf = requestAnimationFrame(cuadro);
      const dt = Math.min(0.1, (ahora - antes) / 1000);
      antes = ahora;
      const s = scene.current;
      const show = s?.liveRaid;
      const live = show?.live;
      const c = caja.current;
      if (!s || !show || !live || !c) return;
      const w = c.clientWidth;
      const h = c.clientHeight;
      const alto = ALTO * s.camera.zoom;
      const gente = live.defs().filter((d) => !d.worker);
      const enFila = gente
        .filter((d) => !d.down && d.hp > 0)
        .map((d) => ({ id: d.id, nodo: d.node, camino: !!d.to, p: s.raidPies(d.id) }));
      const mira = s.raidFollow ? show.brawls()[0]?.node : undefined;
      const metas = live.result
        ? new Map<string, Punto>()
        : filasDe(enFila, { w, h, alto, mira }, orden);
      const pies = new Map(enFila.map((d) => [d.id, d.p]));
      for (const d of gente) {
        const g = metas.get(d.id);
        const q = sitio.get(d.id);
        // Aparece en su sitio; luego se recoloca despacio.
        const k = Math.min(1, dt * 9);
        if (!g) sitio.delete(d.id);
        else sitio.set(d.id, q ? { x: q.x + (g.x - q.x) * k, y: q.y + (g.y - q.y) * k } : g);
        const b = sitio.get(d.id);
        const p = pies.get(d.id);
        const ve = p && seVe(p, w, h, alto) ? p : null;
        mueve(`b-${d.id}`, b);
        mueve(`p-${d.id}`, b && ve);
        linea(`t-${d.id}`, b && { x: b.x, y: b.y - 20 }, ve && { x: ve.x, y: ve.y + 3 });
      }
      // Los avisos, sobre la cabeza de cada bandido, sin taparse entre ellos.
      const puestos: Punto[] = [];
      for (const a of m.current.v.avisos) {
        const p = s.raidPies(a.id);
        const ve = !!p && seVe(p, w, h, alto);
        const x = Math.max(44, Math.min(w - 44, p?.x ?? 0));
        let y = Math.max(46, (p?.y ?? 0) - alto - (a.paran.length ? 52 : 40));
        while (ve && puestos.some((q) => Math.abs(q.x - x) < 62 && Math.abs(q.y - y) < 58)) y -= 58;
        const at = ve ? { x, y } : null;
        if (at) puestos.push(at);
        mueve(`a-${a.id}`, at);
        for (const id of a.paran) linea(`h-${a.id}-${id}`, sitio.get(id), at);
      }
      if ((ui += dt) < 0.1) return;
      ui = 0;
      if (live.result) {
        if (m.current.v.heroes.length) setV({ heroes: [], avisos: [] });
        return;
      }
      const bandidos = live.bands();
      const nombre = new Map(m.current.game.heroes.map((x) => [x.id, x.name]));
      const heroes = gente.map((d) =>
        mandosHeroe(
          { ...d, name: nombre.get(d.id) ?? d.id },
          live.choices?.(d.id),
          bandidos,
          prepara,
        ),
      );
      // Solo se manda a los que se ven.
      const vistos = heroes.filter((x) => metas.has(x.id));
      const avisos = avisosDe(bandidos, vistos);
      for (const a of avisos) {
        const it = bandidos.find((x) => x.id === a.id)!.intent!;
        if (!a.paran.length || avisados.has(it)) continue;
        avisados.add(it);
        audio.play('select', 0.9);
        haptic('select');
      }
      setV({ heroes: vistos, avisos });
    };
    raf = requestAnimationFrame(cuadro);
    return () => cancelAnimationFrame(raf);
  }, [scene]);

  const pulsa = (id: string, e: PointerEvent) => {
    e.preventDefault();
    if (press.current) return;
    press.current = {
      id,
      x: e.clientX,
      y: e.clientY,
      va: false,
      reloj: window.setTimeout(() => {
        const s = scene.current;
        if (!press.current || press.current.va || !s) return;
        haptic('select');
        s.raidHold = true;
        s.raidChosen = id;
        setFicha(id);
      }, MANTENER),
    };
  };
  useEffect(() => {
    /** Se cierra la ficha y la pelea sigue. */
    const cierra = () => {
      const s = scene.current;
      if (s && m.current.ficha) {
        s.raidHold = false;
        s.raidChosen = null;
      }
      setFicha(null);
    };
    const mueve = (e: PointerEvent) => {
      const d = press.current;
      const s = scene.current;
      if (!d || !s || m.current.ficha) return;
      if (!d.va) {
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < ARRASTRA_PX) return;
        clearTimeout(d.reloj);
        d.va = true;
      }
      s.raidLleva(d.id, e.clientX, e.clientY);
    };
    const suelta = (e: PointerEvent) => {
      const d = press.current;
      if (!d) return;
      press.current = null;
      clearTimeout(d.reloj);
      if (m.current.ficha) cierra();
      else if (d.va) scene.current?.raidSuelta(e.type === 'pointerup');
      else if (e.type === 'pointerup') tocaYa.current(d.id);
    };
    addEventListener('pointermove', mueve);
    addEventListener('pointerup', suelta);
    addEventListener('pointercancel', suelta);
    return () => {
      removeEventListener('pointermove', mueve);
      removeEventListener('pointerup', suelta);
      removeEventListener('pointercancel', suelta);
      clearTimeout(press.current?.reloj);
      if (press.current?.va) scene.current?.raidSuelta(false);
      cierra();
    };
  }, [scene]);

  const f = ficha ? v.heroes.find((h) => h.id === ficha) : undefined;
  return (
    <div class="me" ref={caja} role="group" aria-label={t('paneles.raidcrew.los_que_defienden_la')}>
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
              class={`me-tallo ${vivo ? '' : 'is-off'}`}
              stroke={vivo ? (a.now ? a.color : colorEspecial(a.id)) : undefined}
            />
          );
        })}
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
          <AvisoMando a={a} playing onToca={toca} />
        </span>
      ))}
      {v.heroes.map((h) => (
        <span
          key={h.id}
          ref={ref(`b-${h.id}`)}
          class={`me-sitio ${h.acts.some((a) => a.now) ? 'is-para' : ''}`}
        >
          <BotonMando h={h} playing onPress={pulsa} onToca={toca} />
        </span>
      ))}
      {f && <FichaMando f={f} />}
    </div>
  );
}
