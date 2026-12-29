import { isBeta } from '../../core/motor/beta';
import { bandKey } from '../../core/bestiary';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { fogBuffer, mapBuffer, mapStyleFor } from '../../art/map';
import { chainDef } from '../../core/chains';
import { guaridas } from '../../core/guaridas';
import { Emblema, GuaridaFicha, guaridaEstado, guaridaNombre } from '../Guarida';
import { customOf } from '../../core/game';
import type { GameState, Heading, Hero, Quest } from '../../core/model';
import { dangerClass } from '../../data/labels';
import {
  MAP_H,
  MAP_W,
  PLACE_INFO,
  REGIONS,
  TAVERN,
  placeAt,
  placeName,
  type Terrain,
} from '../../data/places';
import { audio } from '../../audio/audio';
import { BufferImage } from '../BufferImage';
import { knownAround, seenIn } from '../mapAhead';
import { dawnIn, nightIn, shortSpan, span } from '../when';
import { Icon, type IconName } from '../icons';
import { listNames, shortGold } from '../text';
import { bandParams, capBand } from '../../data/raids';
import { THREAT_STEPS, threatTrend } from '../../core/events';
import { Portrait } from '../Portrait';
import { heroFrame, lookOf, marksOf } from '../view';
import { msg, t, tx } from '../../textos';
import { distAt, expSlots, expeditionsOpen } from '../../core/expedition';
import { clientLabel } from '../../data/quests';
import { ExpeditionMap } from '../ExpeditionMap';
import { useWide } from '../useWide';
import { FueraJuntos } from '../Juntos';
import { PartyFace } from '../PartyFace';
import { OX, OY, expPoint } from '../../art/expGeo';

interface Props {
  game: GameState;
  onQuest: (id: string) => void;
  /** Preparar la visita a un jefe en su guarida (su historia): su hoja, abierta. */
  onVisita: (id: string) => void;
  onHero: (id: string) => void;
  /** Abre la ficha «Encargo en curso» de un grupo fuera. */
  onTrip: (missionId: string) => void;
  /** Abre el visor de una expedición (o, con null, la hoja de preparar una nueva). */
  onExpedition: (id: string | null, heading?: Heading) => void;
  /** Ver una expedición con un amigo. */
  onJuntos: (id: string) => void;
  /** Avisa al cambiar entre la comarca y «Más allá» (el título del panel cambia con él). */
  onWorld?: (world: boolean) => void;
  /** Abre la ficha de una banda en el bestiario (al tocar su marca). */
  onBanda?: (key: string) => void;
}

const pct = (x: number, y: number) => ({
  left: `${(x / MAP_W) * 100}%`,
  top: `${(y / MAP_H) * 100}%`,
});

const TERRAIN: Record<Terrain, string> = {
  rio: t('paneles.map.junto_al_rio'),
  pueblo: t('paneles.map.pueblo'),
  monte: t('paneles.map.montana'),
  bosque: t('paneles.map.bosque'),
  costa: t('paneles.map.costa'),
  pantano: t('paneles.map.pantano'),
  campo: t('paneles.map.campo'),
  ruina: t('paneles.map.ruinas'),
};
const TERRAIN_ICON: Record<Terrain, IconName> = {
  rio: 'agua',
  pueblo: 'pueblo',
  monte: 'monte',
  bosque: 'bosque',
  costa: 'agua',
  pantano: 'pantano',
  campo: 'campo',
  ruina: 'ruina',
};
const DANGER_NAMES = [
  t('paneles.map.peligro_bajo'),
  t('paneles.map.peligro_medio'),
  t('paneles.map.peligro_alto'),
  t('paneles.map.peligro_letal'),
];

/** Una cifra de la ficha con su icono; el texto completo queda para el lector y el ratón. */
function Stat({
  icon,
  label,
  children,
}: {
  icon: IconName;
  label: string;
  children: preact.ComponentChildren;
}) {
  return (
    <span class="mc-stat" title={label} aria-label={label} data-help={label}>
      <Icon name={icon} size={11} />
      {children}
    </span>
  );
}
/**
 * El zoom va a escala entera: cada píxel del dibujo son 1, 2, 3… píxeles de pantalla (redondeado
 * a píxeles del aparato), así se ve nítido. El dibujo (`mapBuffer`) puede crecer sin tocar esto.
 */
const MAX_LEVEL = 8;
/** Desde este nivel (acercar mucho) salen también los nombres de los sitios donde no pasa nada. */
const TODOS_LOS_NOMBRES = 4;
const dpr = () => (typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1);
/** Píxeles de pantalla (CSS) por píxel del dibujo en cada nivel. */
const scaleOf = (level: number) => Math.max(1, Math.round(level * dpr())) / dpr();
/** Redondeo a píxeles del aparato, para que no se emborrone al mover. */
const snap = (v: number) => Math.round(v * dpr()) / dpr();

type Info =
  | { kind: 'place'; name: string }
  | { kind: 'chain'; id: string }
  | { kind: 'tavern' }
  /** Un grupo fuera, tocado en la lista: su ficha sobre el mapa (M6). */
  | { kind: 'trip'; id: string };

/** Punta de flecha en mitad de un tramo, apuntando hacia su final. */
function arrow(a: { x: number; y: number }, b: { x: number; y: number }, inv = 1): string {
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const ux = (b.x - a.x) / len;
  const uy = (b.y - a.y) / len;
  const mx = (a.x + b.x) / 2 + ux * 2 * inv;
  const my = (a.y + b.y) / 2 + uy * 2 * inv;
  // Del mismo tamaño en pantalla con cualquier zoom.
  const s = 3.2 * inv;
  const p = (dx: number, dy: number) => `${(mx + dx).toFixed(1)},${(my + dy).toFixed(1)}`;
  return `M${p(0, 0)} L${p(-ux * s - uy * s * 0.6, -uy * s + ux * s * 0.6)} L${p(-ux * s + uy * s * 0.6, -uy * s - ux * s * 0.6)} Z`;
}

/** Ancho aproximado (px de pantalla) de un rótulo con la letra pequeña del mapa. */
const labelW = (text: string) => text.length * 6.4 + 8;
type Box = { x: number; y: number; w: number; h: number };
const hits = (a: Box, b: Box) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Dónde va un grupo: media misión de ida y media de vuelta. */
function partyPos(place: string, days: number, left: number) {
  const p = placeAt(place);
  const f = Math.min(1, Math.max(0, (days - left + 0.5) / days));
  const k = f <= 0.5 ? f * 2 : 2 - f * 2;
  return { x: TAVERN.x + (p.x - TAVERN.x) * k, y: TAVERN.y + (p.y - TAVERN.y) * k, back: f > 0.5 };
}

/** Lo que tiene que moverse el dedo para que sea arrastre y no un toque (en píxeles). */
const DRAG_PX = 8;

/**
 * Mapa de la comarca: encargos, grupos de viaje, desaparecidos y asaltos que se acercan.
 * Se puede acercar (rueda, pellizco o botones) y arrastrar; tocar un lugar, un encargo o
 * un grupo abre una ficha flotante dentro del propio mapa. Ocupa el panel entero; debajo, la lista
 * de grupos fuera, plegable. Tocar un grupo (en el mapa o en la lista) abre su «Encargo en curso».
 */
export function MapPanel({
  game,
  onQuest,
  onVisita,
  onHero,
  onTrip,
  onExpedition,
  onJuntos,
  onWorld,
  onBanda,
}: Props) {
  // Con Beta, la banda del chivatazo se toca y abre su ficha del bestiario.
  const banda = isBeta() && game.raid ? bandKey(game.raid.band) : null;
  const Banda = banda ? 'button' : 'span';
  const wide = useWide();
  const level = game.fac.mapas;
  const explored = game.explored ?? [];
  const knownRadius = knownAround(level);
  const known = (name: string) =>
    level >= 2 ||
    explored.includes(name) ||
    Math.hypot(placeAt(name).x - TAVERN.x, placeAt(name).y - TAVERN.y) < knownRadius;
  const fogKey = `${level}|${explored.join(',')}`;
  const seen = useMemo(() => seenIn(level, explored), [fogKey]);
  // El dibujo: pergamino con la sala de mapas rota o a nivel 1; a color desde el nivel 2.
  const style = mapStyleFor(level);
  const fog = useMemo(() => fogBuffer(seen, style), [seen, style]);
  const regionSeen = (x: number, y: number) =>
    seen.some((k) => Math.hypot(x - k.x, y - k.y) < k.r + 24);
  const byId = (id: string) => game.heroes.find((h) => h.id === id);
  // La amenaza nace donde termina la historia en marcha (o la última).
  const threat = game.threat ?? 0;
  const trend = threatTrend(game);
  // (La del cronista no trae amenaza.)
  const lastChain = (game.chains ?? []).filter((c) => c.id !== 'cronista').at(-1);
  const threatAt = lastChain ? placeAt(chainDef(lastChain.id).steps.at(-1)!.place) : null;
  // El recorrido de las historias se enseña solo mientras están a medias (usuario, 25 dic).
  const enMarcha = (game.chains ?? []).filter((c) => c.status === 'activa');
  const cuevas = guaridas(game);
  // La visita a una guarida no es un encargo aparte: la cuenta su emblema.
  const encargos = game.quests.filter((q) => !q.guarida);
  const missing = game.heroes.filter((h) => h.status === 'desaparecido');
  const exps = game.expeditions ?? [];

  // ---------- Zoom y arrastre ----------
  const vp = useRef<HTMLDivElement>(null);
  const buf = mapBuffer(style);
  const [size, setSize] = useState({ w: 1, h: 1 });
  /** `l`: nivel de zoom (entero); `z`: su escala; `x`, `y`: dónde cae la esquina del dibujo. */
  const [view, setView] = useState({ l: 1, z: 1, x: 0, y: 0 });
  /**
   * La hoja «Fuera» sobre el mapa (M6): asomada (la franja), a media altura o entera. En vertical
   * empieza asomada (el mapa, grande); tumbado, la lista va al lado y empieza abierta.
   */
  const [sheet, setSheet] = useState<'peek' | 'half' | 'full'>(() =>
    typeof window !== 'undefined' && window.innerWidth > window.innerHeight ? 'half' : 'peek',
  );
  const trips = sheet !== 'peek';
  const setTrips = (open: boolean) => setSheet(open ? 'half' : 'peek');
  /** El asa de la hoja: tocar sube un escalón (y de entera, vuelve a asomada); arrastrar, sube o baja. */
  const sheetDrag = useRef<{ y: number } | null>(null);
  const ORDER = ['peek', 'half', 'full'] as const;
  const stepSheet = (d: number) =>
    setSheet((cur) => ORDER[Math.max(0, Math.min(2, ORDER.indexOf(cur) + d))]!);
  const [info, setInfo] = useState<Info | null>(null);
  /** El mapa de rumbos de las expediciones en lugar de la comarca. */
  const [world, setWorldState] = useState(false);
  /** Cómo se ha cambiado de mapa: alejando o acercando (M7), y no con el interruptor. */
  const byZoom = useRef(false);
  const worldFocus = useRef<{ mx: number; my: number; px: number; py: number } | null>(null);
  const setWorld = (w: boolean, zoom = false) => {
    byZoom.current = zoom;
    setWorldState(w);
    onWorld?.(w);
  };
  /** Qué es la amenaza y qué pasa si sube, al tocarla. */
  const [threatOpen, setThreatOpen] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardH, setCardH] = useState(0);
  useLayoutEffect(() => {
    const h = cardRef.current?.offsetHeight ?? 0;
    if (h !== cardH) setCardH(h);
  });
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  /**
   * El gesto en marcha: `moved`, lo más lejos que ha ido el dedo desde donde tocó (un temblor al
   * tocar no es arrastre); `pinch` y `z`, el pellizco.
   */
  const gesture = useRef<{
    moved: number;
    pinch: number;
    z: number;
    from: { x: number; y: number };
  } | null>(null);
  /** Centra el dibujo si es más pequeño que el visor; si no, que no se salga. */
  const clampAt = (v: { l: number; z: number; x: number; y: number }, w: number, h: number) => {
    const mw = buf.w * v.z;
    const mh = buf.h * v.z;
    return {
      ...v,
      x: snap(mw <= w ? (w - mw) / 2 : Math.min(0, Math.max(w - mw, v.x))),
      y: snap(mh <= h ? (h - mh) / 2 : Math.min(0, Math.max(h - mh, v.y))),
    };
  };
  const clampView = (v: { l: number; z: number; x: number; y: number }) =>
    clampAt(v, size.w, size.h);
  /**
   * El nivel más bajo: el que deja el mapa justo encajado en el visor, sin márgenes (puede no ser
   * entero). Más allá, con las expediciones abiertas, se pasa al mapa de rumbos (M7).
   */
  const fitOf = (w: number, h: number) => Math.max(w / buf.w, h / buf.h);
  const zOf = (l: number, lo: number) => (l <= lo + 1e-6 ? lo : scaleOf(l));
  /** El nivel que deja un punto del dibujo en el centro del visor. */
  const centerOn = (l: number, mx: number, my: number, w: number, h: number) => {
    const lo = fitOf(w, h);
    l = Math.max(lo, l);
    const z = zOf(l, lo);
    return clampAt(
      { l, z, x: w / 2 - (mx / MAP_W) * buf.w * z, y: h / 2 - (my / MAP_H) * buf.h * z },
      w,
      h,
    );
  };
  useEffect(() => {
    const el = vp.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      setSize({ w, h });
      // Si el visor crece, el mapa no se queda más pequeño que él.
      const lo = fitOf(w, h);
      setView((v) => {
        if (v.z >= lo) return clampAt(v, w, h);
        const k = lo / v.z;
        return clampAt(
          { l: lo, z: lo, x: w / 2 - (w / 2 - v.x) * k, y: h / 2 - (h / 2 - v.y) * k },
          w,
          h,
        );
      });
    };
    // Al abrir: un nivel más que el que cabe entero, centrado en la taberna.
    const w = el.clientWidth || 1;
    const h = el.clientHeight || 1;
    // Si se vuelve acercando el mapa de rumbos (M7), encajado en el visor: se sigue acercando.
    const whole = Math.max(1, Math.floor(Math.min(w / buf.w, h / buf.h)));
    const back = byZoom.current && !world;
    const f = worldFocus.current;
    const lo = fitOf(w, h);
    setView(
      back && f
        ? clampAt(
            {
              l: lo,
              z: lo,
              x: f.px - (f.mx / MAP_W) * buf.w * lo,
              y: f.py - (f.my / MAP_H) * buf.h * lo,
            },
            w,
            h,
          )
        : back
          ? centerOn(lo, MAP_W / 2, MAP_H / 2, w, h)
          : centerOn(Math.min(MAX_LEVEL, Math.max(2, whole + 1)), TAVERN.x, TAVERN.y, w, h),
    );
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [world]);
  /** Con las expediciones abiertas, alejar la comarca ya encajada pasa a los rumbos (M7). */
  const canWorld = expeditionsOpen(game);
  const lo = fitOf(size.w, size.h);
  const atFit = view.z <= lo + 1e-6;
  const zoomTo = (level: number, px: number, py: number) => {
    if (canWorld && level < lo && atFit) {
      // El punto de la comarca bajo el dedo o el ratón: el mapa grande se abre con él ahí mismo.
      worldFocus.current = {
        mx: ((px - view.x) / (buf.w * view.z)) * MAP_W,
        my: ((py - view.y) / (buf.h * view.z)) * MAP_H,
        px,
        py,
      };
      return setWorld(true, true);
    }
    setView((v) => {
      const r = Math.round(level);
      const l = Math.min(MAX_LEVEL, r <= lo ? lo : r);
      if (l === v.l) return v;
      const z = zOf(l, lo);
      return clampView({ l, z, x: px - ((px - v.x) * z) / v.z, y: py - ((py - v.y) * z) / v.z });
    });
  };
  /** Un paso de zoom (botones y rueda): de encajado al entero siguiente, y de entero en entero. */
  const zoomStep = (dir: 1 | -1, px: number, py: number) => {
    if (dir > 0) zoomTo(atFit ? Math.floor(lo) + 1 : Math.round(view.l) + 1, px, py);
    else zoomTo(atFit ? lo - 1 : Math.ceil(view.l) - 1, px, py);
  };
  const local = (e: PointerEvent | WheelEvent) => {
    const r = vp.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onDown = (e: PointerEvent) => {
    ptrs.current.set(e.pointerId, local(e));
    gesture.current ??= { moved: 0, pinch: 0, z: view.l, from: local(e) };
    if (ptrs.current.size === 2) {
      const [a, b] = [...ptrs.current.values()];
      gesture.current.pinch = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      gesture.current.z = view.l;
    }
  };
  const onMove = (e: PointerEvent) => {
    const prev = ptrs.current.get(e.pointerId);
    if (!prev || !gesture.current) return;
    const p = local(e);
    ptrs.current.set(e.pointerId, p);
    if (ptrs.current.size === 2) {
      const [a, b] = [...ptrs.current.values()];
      const d = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      if (gesture.current.pinch > 0) {
        // El pellizco salta de nivel entero en nivel entero.
        const target = (gesture.current.z * d) / gesture.current.pinch;
        // Hace falta pellizcar con ganas (no un temblor del dedo) para pasar a los rumbos.
        zoomTo(
          target < lo && target > lo * 0.8 ? lo : target,
          (a!.x + b!.x) / 2,
          (a!.y + b!.y) / 2,
        );
      }
      gesture.current.moved += 10;
      return;
    }
    const dx = p.x - prev.x;
    const dy = p.y - prev.y;
    const g = gesture.current;
    g.moved = Math.max(g.moved, Math.hypot(p.x - g.from.x, p.y - g.from.y));
    if (g.moved > DRAG_PX) {
      vp.current?.setPointerCapture(e.pointerId);
      setView((v) => clampView({ ...v, x: v.x + dx, y: v.y + dy }));
    }
  };
  const onUp = (e: PointerEvent) => {
    ptrs.current.delete(e.pointerId);
    if (!ptrs.current.size) setTimeout(() => (gesture.current = null), 0);
  };
  /** Un toque que no ha sido arrastre. */
  const tap = (fn: () => void) => () => {
    if ((gesture.current?.moved ?? 0) > DRAG_PX) return;
    fn();
  };
  /** La rueda suma hasta un «clic» de rueda antes de cambiar de nivel (los paneles táctiles, poco a poco). */
  const wheel = useRef(0);
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    wheel.current += e.deltaY;
    if (Math.abs(wheel.current) < 60) return;
    const p = local(e);
    zoomStep(wheel.current < 0 ? 1 : -1, p.x, p.y);
    wheel.current = 0;
  };
  // Posición en el visor (px) de un punto del mapa.
  const screen = (mx: number, my: number) => ({
    x: view.x + (mx / MAP_W) * buf.w * view.z,
    y: view.y + (my / MAP_H) * buf.h * view.z,
  });
  /** Unidades del dibujo (las de los lugares) por píxel de pantalla: grosor de las líneas. */
  const unit = MAP_W / (buf.w * view.z);

  // ---------- Una marca por sitio (usuario, 26 dic) ----------
  // Solo habla el sitio donde pasa algo: la guarida, el paso de una historia a medias (con los ya
  // hechos) y una placa con sus encargos. Si comparten sitio, van en fila; con guarida, a su lado.
  type Marca = { place: string; dx: number; w: number } & (
    | { kind: 'paso'; id: string; paso: number; ahora: boolean; espera: boolean }
    | { kind: 'encargos'; qs: Quest[] }
  );
  const marcas: Marca[] = [];
  const marcaAncho: Record<string, number> = {};
  {
    const porSitio = new Map<string, Marca[]>();
    const pon = (m: Marca) => porSitio.set(m.place, [...(porSitio.get(m.place) ?? []), m]);
    /** Los encargos que ya cuenta el paso de su historia. */
    const deHistoria = new Set<string>();
    for (const cs of enMarcha)
      chainDef(cs.id)
        .steps.slice(0, cs.step + 1)
        .forEach((st, i) => {
          const ahora = i === cs.step;
          const q = ahora && encargos.find((x) => x.chain?.id === cs.id && x.place === st.place);
          if (q) deHistoria.add(q.id);
          pon({
            kind: 'paso',
            place: st.place,
            id: cs.id,
            paso: i + 1,
            ahora,
            espera: !!q,
            dx: 0,
            w: ahora ? 28 : 15,
          });
        });
    for (const q of encargos) {
      if (deHistoria.has(q.id)) continue;
      const ya = porSitio.get(q.place)?.find((m) => m.kind === 'encargos');
      if (ya?.kind === 'encargos') ya.qs.push(q);
      else pon({ kind: 'encargos', place: q.place, qs: [q], dx: 0, w: 28 });
    }
    for (const [place, ms] of porSitio) {
      const total = ms.reduce((n, m) => n + m.w + 2, -2);
      const conCueva = cuevas.some((g) => g.lugar === place);
      let x = conCueva ? 24 : -total / 2;
      for (const m of ms) {
        m.dx = Math.round(x + m.w / 2);
        x += m.w + 2;
        marcas.push(m);
      }
      marcaAncho[place] = conCueva ? 2 * x : total;
    }
  }

  // ---------- Rótulos sin montarse ----------
  // Llevan nombre los sitios con algo que hacer o alguien; el resto lo dice al tocarlo o al acercar
  // mucho. Van por orden de importancia y el que pisaría a otro ya puesto no sale.
  const shown = new Set<string>();
  const activo = (n: string) =>
    cuevas.some((g) => g.lugar === n) ||
    marcas.some((m) => m.place === n) ||
    missing.some((h) => h.lostAt === n);
  /** Lo que baja el nombre para no pisar la marca de su sitio (px). */
  const bajo = (n: string) =>
    cuevas.some((g) => g.lugar === n)
      ? 21
      : marcas.some((m) => m.place === n && (m.kind === 'encargos' || m.ahora))
        ? 17
        : missing.some((h) => h.lostAt === n)
          ? 20
          : 9;
  {
    const placed: Box[] = [];
    const t = screen(TAVERN.x, TAVERN.y);
    const tn = customOf(game).name;
    placed.push({ x: t.x - labelW(tn) / 2, y: t.y - 12, w: labelW(tn), h: 30 });
    // Las marcas, encima de su sitio: también se reservan.
    for (const m of marcas) {
      const at = screen(placeAt(m.place).x, placeAt(m.place).y);
      placed.push({ x: at.x + m.dx - m.w / 2, y: at.y - m.w / 2, w: m.w, h: m.w });
    }
    for (const g of cuevas) {
      const at = screen(placeAt(g.lugar).x, placeAt(g.lugar).y);
      placed.push({ x: at.x - 18, y: at.y - 18, w: 36, h: 36 });
    }
    // Los grupos de viaje tapan lo que tienen debajo: su sitio, reservado.
    for (const m of game.missions) {
      const g = partyPos(m.quest.place, m.quest.days, m.daysLeft);
      const at = screen(g.x, g.y);
      const r = wide ? 17 : 14;
      placed.push({ x: at.x - r, y: at.y - r, w: 2 * r, h: 2 * r });
    }
    const hecho = (n: string) =>
      marcas.every((m) => m.place !== n || (m.kind === 'paso' && !m.ahora)) &&
      !cuevas.some((g) => g.lugar === n);
    const order = Object.keys(PLACE_INFO)
      .filter((n) => known(n) && (activo(n) || view.l >= TODOS_LOS_NOMBRES))
      .map((n) => ({ n, k: !activo(n) ? 2 : hecho(n) ? 1 : 0 }))
      .sort((a, b) => a.k - b.k);
    for (const { n } of order) {
      const p = screen(placeAt(n).x, placeAt(n).y);
      const w = labelW(placeName(n));
      const box = { x: p.x - w / 2, y: p.y + bajo(n), w, h: 13 };
      // Solo los que caben enteros en el visor (uno cortado en el borde no se lee).
      if (box.x < 0 || box.x + box.w > size.w || box.y < 0 || box.y + box.h > size.h) continue;
      if (placed.some((b) => hits(b, box))) continue;
      placed.push(box);
      shown.add(n);
    }
    for (const r of view.l >= TODOS_LOS_NOMBRES ? REGIONS : []) {
      const p = screen(r.x, r.y);
      const box = { x: p.x - labelW(r.name) / 2, y: p.y - 8, w: labelW(r.name), h: 16 };
      if (placed.some((b) => hits(b, box))) continue;
      placed.push(box);
      shown.add(`region:${r.name}`);
    }
  }

  // ---------- Ficha flotante ----------
  const questsAt = (name: string) => encargos.filter((q) => q.place === name);
  const missionsTo = (name: string) => game.missions.filter((m) => m.quest.place === name);
  const days = (n: number) => (
    <Stat icon="reloj" label={span(n)}>
      {shortSpan(n)}
    </Stat>
  );
  const questLine = (q: Quest) => {
    const hidden = q.dangerHidden && level < 2;
    return (
      <li key={q.id}>
        <button class="map-card-quest" onClick={() => onQuest(q.id)}>
          <b>{tx(q.title)}</b>
          <span class="mc-stats">
            <Stat icon="coin" label={`${q.reward} monedas`}>
              {shortGold(q.reward)}
            </Stat>
            {days(q.days)}
            <span
              class={`mc-stat danger-${dangerClass(q.danger, hidden)}`}
              title={hidden ? t('paneles.map.peligro_sin_saber') : DANGER_NAMES[q.danger]}
              data-help={t('paneles.map.una_calavera_por_nivel', {
                peligro: hidden ? t('paneles.map.peligro_sin_saber') : DANGER_NAMES[q.danger],
              })}
              aria-label={hidden ? t('paneles.map.peligro_sin_saber') : DANGER_NAMES[q.danger]}
            >
              {hidden ? (
                <>
                  <Icon name="calavera" size={11} />?
                </>
              ) : (
                Array.from({ length: q.danger + 1 }, (_, i) => (
                  <Icon key={i} name="calavera" size={11} />
                ))
              )}
            </span>
            {q.chain && (
              <Stat icon="historia" label={t('paneles.map.parte_de_una_historia')}>
                {''}
              </Stat>
            )}
          </span>
        </button>
      </li>
    );
  };
  const party = (m: GameState['missions'][number]) =>
    m.heroIds.map(byId).filter((h): h is Hero => !!h);
  let card: { x: number; y: number; body: preact.ComponentChildren } | null = null;
  if (info?.kind === 'place') {
    const p = placeAt(info.name);
    const qs = questsAt(info.name);
    const ms = missionsTo(info.name);
    const lost = missing.filter((h) => h.lostAt === info.name);
    const terrain = PLACE_INFO[info.name]?.terrain;
    const seen = known(info.name);
    const cueva = cuevas.find((g) => g.lugar === info.name);
    card = {
      ...screen(p.x, p.y),
      body: (
        <>
          <b class="map-card-title">
            <span
              class="mc-terrain"
              title={
                seen
                  ? terrain
                    ? TERRAIN[terrain]
                    : t('paneles.map.lugar')
                  : t('paneles.map.sin_explorar')
              }
              data-help={
                seen
                  ? terrain
                    ? TERRAIN[terrain]
                    : t('paneles.map.lugar')
                  : t('paneles.map.sin_explorar')
              }
            >
              {seen && terrain ? <Icon name={TERRAIN_ICON[terrain]} size={14} /> : '?'}
            </span>
            {placeName(info.name)}
            {explored.includes(info.name) && (
              <span
                class="mc-ok"
                title={t('paneles.map.explorado')}
                aria-label={t('paneles.map.explorado_min')}
              >
                <Icon name="check" size={10} />
              </span>
            )}
          </b>
          {cueva && <GuaridaFicha game={game} g={cueva} onVisita={onVisita} />}
          {qs.length > 0 && <ul class="map-card-list">{qs.map(questLine)}</ul>}
          {ms.map((m) => (
            <span key={m.id} class="mc-stats">
              <Stat icon="pasos" label={t('paneles.map.de_camino')}>
                {listNames(party(m).map((h) => h.name))}
              </Stat>
              {days(m.daysLeft)}
            </span>
          ))}
          {lost.map((h) => (
            <button key={h.id} class="linklike mc-lost" onClick={() => onHero(h.id)}>
              <i>?</i> {t('paneles.map.aqui_se_perdio', { nombre: h.name })}
            </button>
          ))}
          {!qs.length && !ms.length && !lost.length && !cueva && (
            <span class="tiny">{t('paneles.map.nada_que_hacer')}</span>
          )}
        </>
      ),
    };
  } else if (info?.kind === 'chain') {
    const cs = enMarcha.find((c) => c.id === info.id);
    if (cs) {
      const def = chainDef(cs.id);
      const at = cs.step;
      const p = placeAt(def.steps[at]!.place);
      const q = encargos.find((x) => x.chain?.id === cs.id);
      const left = def.steps.length - cs.step - 1;
      card = {
        ...screen(p.x, p.y),
        body: (
          <>
            <b class="map-card-title">
              <span class="mc-terrain">
                <Icon name="historia" size={14} />
              </span>
              {tx(def.name)}
            </b>
            <span class="tiny">
              {t('paneles.map.cliente_y_paso', {
                cliente: clientLabel(def.client),
                paso: cs.step + 1,
                pasos: def.steps.length,
              })}
            </span>
            <ol class="mc-steps">
              {def.steps.slice(0, at + 1).map((st, i) => {
                const now = i === cs.step;
                return (
                  <li key={i} class={now ? 'now' : 'past'}>
                    <i>{now ? i + 1 : <Icon name="check" size={7} />}</i>
                    <span>
                      {now && q ? (
                        <button class="linklike" onClick={() => onQuest(q.id)}>
                          {tx(st.title)}
                        </button>
                      ) : (
                        tx(st.title)
                      )}
                      <small>{placeName(st.place)}</small>
                    </span>
                  </li>
                );
              })}
              {left > 0 && (
                <li class="later">
                  <i>?</i>
                  <span>{t('paneles.map.pasos_por_descubrir', { n: left })}</span>
                </li>
              )}
            </ol>
          </>
        ),
      };
    }
  } else if (info?.kind === 'trip') {
    const m = game.missions.find((x) => x.id === info.id);
    if (m) {
      const pos = partyPos(m.quest.place, m.quest.days, m.daysLeft);
      card = {
        ...screen(pos.x, pos.y),
        body: (
          <>
            <b class="map-card-title">{tx(m.quest.title)}</b>
            <span class="row-sub">
              {t('paneles.map.en_casa', {
                vuelta: pos.back,
                lugar: placeName(m.quest.place),
                dawn_in: dawnIn(m.daysLeft),
              })}
            </span>
            <span class="map-trip-faces mc-faces" aria-hidden="true">
              {party(m).map((h) => (
                <span key={h.id} class="map-trip-face">
                  <Portrait
                    look={lookOf(h)}
                    marks={marksOf(h)}
                    frame={heroFrame(h)}
                    scale={1}
                    alive={false}
                  />
                </span>
              ))}
            </span>
            <button class="btn btn-gold mc-go" onClick={() => onTrip(m.id)}>
              {m.waiting ? t('paneles.map.responder') : t('paneles.map.ver_viaje')}
            </button>
          </>
        ),
      };
    }
  } else if (info?.kind === 'tavern') {
    const out = game.missions.reduce((n, m) => n + m.heroIds.length, 0);
    card = {
      ...screen(TAVERN.x, TAVERN.y),
      body: (
        <>
          <b class="map-card-title">
            <span class="mc-terrain">
              <Icon name="home" size={14} />
            </span>
            {customOf(game).name}
          </b>
          <span class="mc-stats">
            <Stat icon="pasos" label={t('paneles.map.grupos_fuera', { n: game.missions.length })}>
              {game.missions.length}
            </Stat>
            <Stat icon="heroe" label={t('paneles.map.heroes_fuera', { n: out })}>
              {out}
            </Stat>
            <Stat icon="coin" label={`${game.gold} monedas`}>
              {game.gold}
            </Stat>
          </span>
        </>
      ),
    };
  }
  /** Un grupo de la lista: el mapa vuela hasta él (por encima de la hoja) y sale su ficha. */
  const showTrip = (id: string) => {
    const m = game.missions.find((x) => x.id === id);
    if (!m) return;
    audio.play('select', 0.5);
    if (world) setWorld(false);
    const pos = partyPos(m.quest.place, m.quest.days, m.daysLeft);
    // En vertical, con la hoja a media altura, el grupo queda en la parte de arriba que se ve.
    const portrait = size.h > size.w;
    if (portrait && sheet === 'full') setSheet('half');
    const h = portrait ? size.h * 0.5 : size.h;
    setView(centerOn(Math.max(view.l, 2), pos.x, pos.y, size.w, h));
    setInfo({ kind: 'trip', id });
  };
  // La barra de arriba (en vez de la leyenda): cada chapa lleva a lo suyo, de uno en uno.
  const turno = useRef<Record<string, number>>({});
  const irA = (k: string, lista: { at: { x: number; y: number }; info: Info }[]) => {
    const n = turno.current[k] ?? 0;
    turno.current[k] = n + 1;
    const x = lista[n % lista.length];
    if (!x) return;
    audio.play('select', 0.5);
    setThreatOpen(false);
    setView(centerOn(Math.max(view.l, 2), x.at.x, x.at.y, size.w, size.h));
    setInfo(x.info);
  };
  const unicos = (l: string[]) => [...new Set(l)];
  const aSitio = (n: string) => ({ at: placeAt(n), info: { kind: 'place', name: n } as Info });
  const chapas = [
    {
      k: 'encargos' as const,
      n: marcas.reduce((n, m) => n + (m.kind === 'encargos' ? m.qs.length : 0), 0),
      ir: unicos(marcas.flatMap((m) => (m.kind === 'encargos' ? [m.place] : []))).map(aSitio),
    },
    {
      k: 'fuera' as const,
      n: game.missions.length,
      ir: game.missions.map((m) => ({
        at: partyPos(m.quest.place, m.quest.days, m.daysLeft),
        info: { kind: 'trip', id: m.id } as Info,
      })),
    },
    {
      k: 'historias' as const,
      n: enMarcha.length,
      ir: enMarcha.map((c) => ({
        at: placeAt(chainDef(c.id).steps[c.step]!.place),
        info: { kind: 'chain', id: c.id } as Info,
      })),
    },
    {
      k: 'guaridas' as const,
      n: cuevas.length,
      // Primero, las que ya se pueden visitar.
      ir: [...cuevas].sort((a, b) => a.faltan - b.faltan).map((g) => aSitio(g.lugar)),
    },
    {
      k: 'perdidos' as const,
      n: missing.length,
      ir: unicos(missing.map((h) => h.lostAt ?? '')).map(aSitio),
    },
  ].filter((c) => c.n > 0);
  const soonest = [...game.missions].sort((a, b) => a.daysLeft - b.daysLeft)[0];
  // M7: la expedición que espera respuesta, en una chapa al borde de la comarca, hacia donde está
  // (si cae dentro de lo que se ve, en su sitio). Tocarla abre su visor con la carta.
  const EDGE = { x: 70, y: 22 };
  const edgeExps = exps.flatMap((e) => {
    const lead = e.pending ? byId(e.heroIds[0]!) : undefined;
    if (!lead) return [];
    const w = expPoint(e.heading, distAt(e));
    const sx = view.x + (w.x - OX) * view.z;
    const sy = view.y + (w.y - OY) * view.z;
    const x = Math.max(EDGE.x, Math.min(size.w - EDGE.x, sx));
    const y = Math.max(EDGE.y + 40, Math.min(size.h - EDGE.y - 40, sy));
    const out = x !== sx || y !== sy;
    return [{ e, lead, x, y, angle: out ? Math.atan2(sy - y, sx - x) : null }];
  });
  // Lo que espera respuesta, arriba (M2); y en la franja plegada, lo más urgente (M3).
  const sortedExps = [...exps].sort((a, b) => Number(!!b.pending) - Number(!!a.pending));
  const sortedMissions = [...game.missions].sort(
    (a, b) => Number(!!b.waiting) - Number(!!a.waiting) || a.daysLeft - b.daysLeft,
  );
  const outCount = game.missions.length + exps.length + (game.compartidas?.length ?? 0);
  const waitExp = exps.find((e) => !!e.pending);
  const waitMission = game.missions.find((m) => m.waiting);
  const urgentWait = !!waitExp || !!waitMission;
  const urgentText = waitExp
    ? t('expediciones.mappanel.franja_espera', { rumbo: waitExp.heading })
    : waitMission
      ? t('paneles.map.franja_jefe', { titulo: tx(waitMission.quest.title) })
      : soonest
        ? t('paneles.map.en_casa_2', {
            titulo: tx(soonest.quest.title),
            dawn_in: dawnIn(soonest.daysLeft),
          })
        : null;
  // Una cara por viaje (quien encabeza), en el mismo orden que la lista; como mucho cinco.
  const outFaces = [
    ...sortedExps.map((e) => ({
      key: e.id,
      hero: byId(e.heroIds[0]!),
      exp: true,
      wait: !!e.pending,
      label: t('expediciones.mappanel.ver', {
        rumbo: e.heading,
        quien: listNames(e.heroIds.map(byId).flatMap((h) => (h ? [h.name] : []))),
      }),
      open: () => onExpedition(e.id),
    })),
    ...sortedMissions.map((m) => ({
      key: m.id,
      hero: party(m)[0],
      exp: false,
      wait: !!m.waiting,
      label: t('paneles.map.con_ver_el_viaje', {
        titulo: tx(m.quest.title),
        list_names: listNames(party(m).map((h) => h.name)),
      }),
      open: () => onTrip(m.id),
    })),
  ]
    .filter((f): f is typeof f & { hero: Hero } => !!f.hero)
    .slice(0, 5);
  // La ficha tiene un ancho fijo; se mide su alto para ver si cabe encima o debajo del punto.
  // Si no cabe en ningún lado (mapa bajito), se acopla abajo, a lo ancho del mapa.
  const cardW = Math.round(Math.min(240, size.w * 0.86));
  const half = cardW / 2 + 4;
  const cardX = card ? Math.max(half, Math.min(size.w - half, card.x)) : 0;
  const cardY = card ? Math.max(4, Math.min(size.h - 4, card.y)) : 0;
  const room = { up: cardY - 18, down: size.h - cardY - 18 };
  const fitsUp = cardH <= room.up;
  const fitsDown = cardH <= room.down;
  const place: 'up' | 'down' | 'dock' = !cardH
    ? 'up'
    : fitsUp && (cardY >= size.h * 0.45 || !fitsDown)
      ? 'up'
      : fitsDown
        ? 'down'
        : 'dock';
  const cardEl = card && (
    <div
      ref={cardRef}
      class={`map-card ${place === 'down' ? 'below' : place === 'dock' ? 'docked' : ''}`}
      style={
        place === 'dock'
          ? { width: `${cardW}px` }
          : {
              width: `${cardW}px`,
              left: `${cardX}px`,
              top: `${cardY}px`,
              visibility: cardH ? undefined : 'hidden',
            }
      }
      onPointerDown={(e) => e.stopPropagation()}
    >
      <button
        class="btn-icon map-card-x"
        data-tut="cerrar"
        aria-label={t('paneles.map.cerrar')}
        onClick={() => setInfo(null)}
      >
        <Icon name="close" size={10} />
      </button>
      {card.body}
    </div>
  );

  const modes = expeditionsOpen(game) && (
    <div
      class="map-mode"
      role="group"
      aria-label={t('expediciones.mapa.interruptor')}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <button
        class={`btn btn-wood ${world ? '' : 'is-on'}`}
        aria-pressed={!world}
        onClick={() => setWorld(false)}
      >
        {t('expediciones.mapa.comarca')}
      </button>
      <button
        class={`btn btn-wood ${world ? 'is-on' : ''}`}
        aria-pressed={world}
        onClick={() => setWorld(true)}
      >
        {t('expediciones.mapa.rumbos')}
      </button>
    </div>
  );

  return (
    <div class={`map-wrap ${trips ? 'trips-open' : ''} sheet-${sheet}`}>
      {/* El mapa y su leyenda, juntos: en horizontal, la leyenda va bajo el mapa, no al lado. */}
      <div class="map-main">
        {/* Fuera del dibujo: encima, tapaba las marcas de arriba y no se podían tocar. */}
        {!(world && modes) && (chapas.length > 0 || threat > 0) && (
          <div class="map-barra" role="group" aria-label={t('paneles.map.barra')}>
            {chapas.map((c) => (
              <button
                key={c.k}
                class={`map-chapa es-${c.k}`}
                data-help={t('paneles.map.chapa_ayuda', { que: c.k })}
                onClick={() => irA(c.k, c.ir)}
              >
                <i aria-hidden="true" />
                {t(`paneles.map.chapa.${c.k}`, { n: c.n })}
              </button>
            ))}
            {threat > 0 && (
              <button
                class={`map-chapa es-amenaza ${threatOpen ? 'is-on' : ''}`}
                aria-expanded={threatOpen}
                aria-label={t('paneles.map.amenaza_en_la_comarca', { threat })}
                onClick={() => {
                  setInfo(null);
                  setThreatOpen(!threatOpen);
                }}
              >
                <i aria-hidden="true" />
                {t('paneles.map.amenaza', { threat })}
                <span class={`map-threat-trend ${trend.d > 0 ? 'up' : 'down'}`} aria-hidden="true">
                  {trend.d > 0 ? `+${trend.d}` : '-1'}
                </span>
              </button>
            )}
          </div>
        )}
        {world && modes ? (
          <ExpeditionMap
            game={game}
            fromComarca={byZoom.current ? worldFocus.current : null}
            onComarca={(at) => {
              worldFocus.current = at;
              setWorld(false, true);
            }}
            onExpedition={(id) => onExpedition(id)}
            onNew={(h) => onExpedition(null, h)}
          >
            {modes}
          </ExpeditionMap>
        ) : (
          <div
            ref={vp}
            class="map-viewport"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onWheel={onWheel}
          >
            <div
              class={`map is-${style}`}
              style={{
                width: `${buf.w}px`,
                height: `${buf.h}px`,
                transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})`,
                ['--inv' as string]: String(1 / view.z),
              }}
              onClick={tap(() => setInfo(null))}
            >
              <BufferImage
                buf={buf}
                scale={1}
                class="map-layer"
                label={t('paneles.map.mapa_de_la_comarca')}
              />
              <BufferImage buf={fog} scale={1} class="map-layer" />
              {threat > 0 && threatAt && (
                <span
                  class="map-threat"
                  style={{
                    ...pct(threatAt.x, threatAt.y),
                    width: `${((12 + threat * 0.9) / MAP_W) * 200}%`,
                    aspectRatio: '1',
                    opacity: 0.6 + threat / 250,
                  }}
                  aria-hidden="true"
                />
              )}
              <svg
                class="map-routes"
                viewBox={`0 0 ${MAP_W} ${MAP_H}`}
                style={{ ['--u' as string]: String(unit) }}
                aria-hidden="true"
              >
                {enMarcha.map((cs) => {
                  const pts = chainDef(cs.id)
                    .steps.slice(0, cs.step + 1)
                    .map((st) => placeAt(st.place));
                  return (
                    <g key={cs.id} class="thread">
                      {pts.slice(1).map((q, i) => {
                        const a = pts[i]!;
                        // El último tramo de una historia en marcha lleva al paso que falta.
                        const next = i === pts.length - 2;
                        return (
                          <g key={i} class={next ? 'next' : ''}>
                            <line x1={a.x} y1={a.y} x2={q.x} y2={q.y} />
                            <path d={arrow(a, q, unit)} />
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
                {game.missions.map((m) => {
                  const p = placeAt(m.quest.place);
                  return (
                    <line key={m.id} x1={TAVERN.x} y1={TAVERN.y} x2={p.x} y2={p.y} class="route" />
                  );
                })}
              </svg>
              {REGIONS.filter((r) => regionSeen(r.x, r.y) && shown.has(`region:${r.name}`)).map(
                (r) => (
                  <span key={r.name} class="map-region" style={pct(r.x, r.y)} aria-hidden="true">
                    {r.name}
                  </span>
                ),
              )}
              {Object.entries(PLACE_INFO)
                .filter(([n]) => known(n))
                .map(([n, p]) => {
                  const g = cuevas.find((x) => x.lugar === n);
                  return (
                    <button
                      key={n}
                      class={`map-place ${g ? 'is-guarida' : activo(n) ? '' : 'is-quieto'} ${info?.kind === 'place' && info.name === n ? 'on' : ''}`}
                      style={{ ...pct(p.x, p.y), '--bajo': `${bajo(n)}px` }}
                      aria-label={
                        g
                          ? `${placeName(n)}. ${guaridaNombre(g)}. ${guaridaEstado(game, g)}`
                          : placeName(n)
                      }
                      onClick={(e) => {
                        e.stopPropagation();
                        tap(() => setInfo({ kind: 'place', name: n }))();
                      }}
                    >
                      {g ? <Emblema game={game} g={g} /> : null}
                      {shown.has(n) && <small aria-hidden="true">{placeName(n)}</small>}
                    </button>
                  );
                })}
              <button
                class="map-tavern"
                style={pct(TAVERN.x, TAVERN.y)}
                title={customOf(game).name}
                onClick={(e) => {
                  e.stopPropagation();
                  tap(() => setInfo({ kind: 'tavern' }))();
                }}
              >
                <b>
                  <Icon name="home" size={14} />
                </b>
                <small>{customOf(game).name}</small>
              </button>
              {marcas.map((m) => {
                const p = placeAt(m.place);
                const style = { ...pct(p.x, p.y), '--dx': `${m.dx}px` };
                if (m.kind === 'paso') {
                  const def = chainDef(m.id);
                  return (
                    <button
                      key={`${m.id}-${m.paso}`}
                      class={`map-step ${m.ahora ? 'now' : 'past'} ${m.espera ? 'is-espera' : ''}`}
                      data-help={t('paneles.map.paso_ayuda', {
                        nombre: tx(def.name),
                        paso: m.paso,
                        ahora: m.ahora,
                      })}
                      style={style}
                      aria-label={t('paneles.map.paso_de', {
                        nombre: tx(def.name),
                        paso: m.paso,
                        pasos: def.steps.length,
                        ahora: m.ahora,
                      })}
                      onClick={(e) => {
                        e.stopPropagation();
                        tap(() => setInfo({ kind: 'chain', id: m.id }))();
                      }}
                    >
                      {m.ahora ? m.paso : <Icon name="check" size={7} />}
                    </button>
                  );
                }
                // El borde, del peligro más alto de los que se saben.
                const vistos = m.qs.filter((q) => !(q.dangerHidden && level < 2));
                const peor = Math.max(0, ...vistos.map((q) => q.danger)) as Quest['danger'];
                const sinSaber = !vistos.length;
                const texto = t('paneles.map.encargos_aqui', {
                  n: m.qs.length,
                  lugar: placeName(m.place),
                  peligro: sinSaber
                    ? t('paneles.map.sin_saber')
                    : DANGER_NAMES[peor]!.toLowerCase(),
                });
                return (
                  <button
                    key={`q-${m.place}`}
                    class={`map-pin danger-${dangerClass(peor, sinSaber)}`}
                    data-help={texto}
                    style={style}
                    aria-label={texto}
                    onClick={(e) => {
                      e.stopPropagation();
                      tap(() => setInfo({ kind: 'place', name: m.place }))();
                    }}
                  >
                    {m.qs.length > 1 ? m.qs.length : '!'}
                  </button>
                );
              })}
              {game.missions.map((m, i) => {
                const pos = partyPos(m.quest.place, m.quest.days, m.daysLeft);
                const party = m.heroIds.map(byId).filter((h): h is Hero => !!h);
                // Dos grupos en el mismo sitio se ponen uno al lado del otro (si no, se pisan).
                const near = game.missions.slice(0, i).filter((o) => {
                  const p = partyPos(o.quest.place, o.quest.days, o.daysLeft);
                  return Math.abs(p.x - pos.x) < 14 && Math.abs(p.y - pos.y) < 14;
                }).length;
                const lead = party[0];
                const done = Math.min(1, Math.max(0, (m.quest.days - m.daysLeft) / m.quest.days));
                // M8: la cara de quien va delante, con cuántos van y lo que llevan de viaje; en PC,
                // además, una etiqueta corta.
                return (
                  <button
                    key={m.id}
                    class={`map-party ${lead ? 'has-face' : ''} ${pos.back ? 'is-back' : ''} ${m.waiting ? 'is-wait' : ''}`}
                    data-help={t('paneles.map.grupo_de_viaje_gris', {
                      n: party.length,
                      vuelta: pos.back,
                      lugar: placeName(m.quest.place),
                    })}
                    style={{ ...pct(pos.x, pos.y), '--dx': `${near * (wide ? 38 : 30)}px` }}
                    aria-label={t('paneles.map.grupo_en_camino', {
                      quienes: listNames(party.map((h) => h.name)),
                      vuelta: pos.back,
                      lugar: placeName(m.quest.place),
                    })}
                    onClick={(e) => {
                      e.stopPropagation();
                      tap(() => onTrip(m.id))();
                    }}
                  >
                    {lead ? (
                      <PartyFace
                        hero={lead}
                        n={party.length}
                        wait={!!m.waiting}
                        done={done}
                        tag={
                          // En PC, solo si espera respuesta: lo demás lo dice la lista de al lado.
                          wide && m.waiting ? t('paneles.map.responde') : undefined
                        }
                      />
                    ) : (
                      party.length
                    )}
                  </button>
                );
              })}
              {missing.map((h) => (
                <button
                  key={h.id}
                  class="map-missing"
                  data-help={t('paneles.map.aqui_se_perdio_la', { nombre: h.name })}
                  style={pct(placeAt(h.lostAt ?? '').x + 6, placeAt(h.lostAt ?? '').y + 4)}
                  aria-label={t('paneles.map.se_le_perdio_la', { nombre: h.name })}
                  onClick={(e) => {
                    e.stopPropagation();
                    tap(() => setInfo({ kind: 'place', name: h.lostAt ?? '' }))();
                  }}
                >
                  ?
                </button>
              ))}
              {game.raid?.warned && (
                <Banda
                  class={`map-raid ${banda ? 'is-link' : ''}`}
                  onClick={banda ? () => onBanda?.(banda) : undefined}
                  data-help={t(
                    'asaltos.aviso_mapa',
                    bandParams(game.raid.band, { cuando: nightIn(game.raid.day - game.day) }),
                  )}
                  style={pct(
                    Math.max(8, TAVERN.x - 14 * Math.max(1, game.raid.day - game.day)),
                    TAVERN.y + 10,
                  )}
                  title={`${capBand(game.raid.band)}: ${nightIn(game.raid.day - game.day)}`}
                >
                  <Icon name="espadas" size={15} />
                </Banda>
              )}
            </div>
            {cardEl}
            {edgeExps.map(({ e, lead, x, y, angle }) => (
              <button
                key={e.id}
                class="map-edge"
                style={{ left: `${x}px`, top: `${y}px` }}
                aria-label={t('expediciones.mappanel.franja_espera', { rumbo: e.heading })}
                onPointerDown={(ev) => ev.stopPropagation()}
                onClick={() => {
                  audio.play('select', 0.5);
                  onExpedition(e.id);
                }}
              >
                <span class="map-party-face" aria-hidden="true">
                  <Portrait look={lookOf(lead)} marks={marksOf(lead)} scale={1} alive={false} />
                </span>
                <span>{t('expediciones.mappanel.borde', { rumbo: e.heading })}</span>
                <b class="map-edge-bang" aria-hidden="true">
                  !
                </b>
                {angle !== null && (
                  <i
                    class="map-edge-arrow"
                    aria-hidden="true"
                    style={{ transform: `rotate(${angle}rad)` }}
                  />
                )}
              </button>
            ))}
            {modes}
            <div class="map-tools" onPointerDown={(e) => e.stopPropagation()}>
              <span
                class="map-level"
                aria-label={t('paneles.map.zoom', { l: Math.max(1, Math.round(view.l)) })}
              >
                ×{Math.max(1, Math.round(view.l))}
              </span>
              <button
                class="btn-icon"
                aria-label={t('paneles.map.acercar_el_mapa')}
                disabled={view.l >= MAX_LEVEL}
                onClick={() => zoomStep(1, size.w / 2, size.h / 2)}
              >
                <Icon name="plus" size={14} />
              </button>
              <button
                class="btn-icon"
                aria-label={t('paneles.map.alejar_el_mapa')}
                disabled={atFit && !canWorld}
                onClick={() => zoomStep(-1, size.w / 2, size.h / 2)}
              >
                <Icon name="minus" size={14} />
              </button>
              <button
                class="btn-icon"
                aria-label={t('paneles.map.ver_la_taberna')}
                onClick={() =>
                  setView(centerOn(Math.max(view.l, 2), TAVERN.x, TAVERN.y, size.w, size.h))
                }
              >
                <Icon name="home" size={14} />
              </button>
            </div>
            <div
              class={`map-over ${modes ? 'con-modos' : ''}`}
              onPointerDown={(e) => e.stopPropagation()}
            >
              {threat > 0 && threatOpen && (
                <div class="map-threat-info">
                  <span class="map-threat-meter" aria-hidden="true">
                    <i style={{ width: `${threat}%` }} />
                    {THREAT_STEPS.map((st) => (
                      <b key={st.at} style={{ left: `${st.at}%` }} />
                    ))}
                  </span>
                  <ul>
                    {THREAT_STEPS.map((st) => (
                      <li key={st.at} class={threat >= st.at ? 'now' : ''}>
                        <b>{st.at}</b> {st.text}
                        {threat >= st.at && <> {t('paneles.map.ya_pasa')}</>}
                      </li>
                    ))}
                  </ul>
                  <p>
                    {t('paneles.map.esta_noche', { sube: trend.d > 0, n: trend.d, por: trend.why })}{' '}
                    {trend.d > 0
                      ? t('paneles.map.baja_sola_cuando_no')
                      : t('paneles.map.sube_si_un_paso')}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
        {world && modes ? (
          <ul class="map-key" aria-label={t('paneles.map.leyenda_del_mapa')}>
            <li>
              <span class="lg-party">2</span> {t('expediciones.mapa.ley_expedicion')}
            </li>
            <li>
              <span class="lg-party is-waiting">!</span> {t('expediciones.mapa.ley_espera')}
            </li>
            <li>
              <Icon name="torre" size={12} /> {t('expediciones.mapa.ley_paraje')}
            </li>
            <li>
              <Icon name="cofre" size={12} /> {t('expediciones.mapa.ley_fardo')}
            </li>
          </ul>
        ) : null}
      </div>
      <section class="map-trips" aria-label={t('paneles.map.grupos_fuera_2')}>
        {/* El asa de la hoja (en vertical): tocar o arrastrar para subirla o bajarla. */}
        <button
          class="map-sheet-handle"
          aria-label={t(sheet === 'full' ? 'paneles.map.hoja_bajar' : 'paneles.map.hoja_subir')}
          onPointerDown={(e) => {
            sheetDrag.current = { y: e.clientY };
          }}
          onPointerUp={(e) => {
            const d = sheetDrag.current;
            sheetDrag.current = null;
            if (!d) return;
            const dy = e.clientY - d.y;
            if (Math.abs(dy) > 24) stepSheet(dy < 0 ? 1 : -1);
            else setSheet(sheet === 'full' ? 'peek' : ORDER[ORDER.indexOf(sheet) + 1]!);
          }}
        >
          <i aria-hidden="true" />
        </button>
        {/* Plegada (M3): las caras de quien está fuera, cada una abre su viaje, y lo más urgente. */}
        <div class="map-trips-bar">
          {!trips && outFaces.length > 0 && (
            <span class="map-trips-faces">
              {outFaces.map((f) => (
                <button
                  key={f.key}
                  class={`map-trips-face ${f.exp ? 'is-exp' : ''} ${f.wait ? 'is-wait' : ''}`}
                  aria-label={f.label}
                  onClick={f.open}
                >
                  <Portrait
                    look={lookOf(f.hero)}
                    marks={marksOf(f.hero)}
                    frame={heroFrame(f.hero)}
                    scale={1}
                    alive={false}
                  />
                  {f.wait && (
                    <b class="map-trips-face-wait" aria-hidden="true">
                      !
                    </b>
                  )}
                </button>
              ))}
            </span>
          )}
          <button
            class={`map-trips-toggle ${urgentWait ? 'is-wait' : ''}`}
            aria-expanded={trips}
            onClick={() => {
              audio.play(trips ? 'close' : 'open', 0.6);
              setTrips(!trips);
            }}
          >
            {(trips || !outFaces.length) && <Icon name="pasos" size={14} />}
            <span class="map-trips-title">
              <b>
                {t('paneles.map.grupos_fuera_2')}
                {outCount > 0 && <span class="row-sub map-trips-n">{outCount}</span>}
              </b>
              {!trips && urgentText && <span class="map-trips-next">{urgentText}</span>}
            </span>
            <span class="map-trips-chev" aria-hidden="true">
              {trips ? '▾' : '▴'}
            </span>
          </button>
        </div>
        {trips && (exps.length > 0 || expeditionsOpen(game)) && (
          <>
            {/* M2: dos grupos con cabecera; «+ Nueva» a la derecha, o una línea corta si no cabe. */}
            <div class="map-trips-h">
              <b>{t('expediciones.mappanel.cabecera')}</b>
              <span class="row-sub">
                {t('expediciones.mappanel.cuantas', { n: exps.length, cap: expSlots(game) })}
              </span>
              {expeditionsOpen(game) &&
                (exps.length >= expSlots(game) ? (
                  <span class="map-trips-full">{t('expediciones.mappanel.sala_llena')}</span>
                ) : (
                  <button class="btn btn-wood exp-new" onClick={() => onExpedition(null)}>
                    <Icon name="plus" size={12} />
                    {t('expediciones.mappanel.nueva_corta')}
                  </button>
                ))}
            </div>
            {exps.length > 0 && (
              <ul class="map-trip-list exp-list">
                {sortedExps.map((e) => {
                  const crew = e.heroIds.map(byId).filter((h) => !!h);
                  return (
                    <li key={e.id} class="map-trip">
                      <button
                        class="map-trip-main"
                        aria-label={t('expediciones.mappanel.ver', {
                          rumbo: e.heading,
                          quien: listNames(crew.map((h) => h.name)),
                        })}
                        onClick={() => onExpedition(e.id)}
                      >
                        <span class="map-trip-faces" aria-hidden="true">
                          {crew.map((h) => (
                            <span key={h.id} class="map-trip-face">
                              <Portrait
                                look={lookOf(h)}
                                marks={marksOf(h)}
                                frame={heroFrame(h)}
                                scale={1}
                                alive={false}
                              />
                            </span>
                          ))}
                        </span>
                        <span class="map-trip-text">
                          <b>{t('expediciones.expeditionview.titulo', { rumbo: e.heading })}</b>
                          <span class="row-sub">
                            {e.pending
                              ? t('expediciones.mappanel.espera_quedan', {
                                  que: msg(`expediciones.sucesos.${e.pending.kind}.titulo`),
                                  horas: Math.max(1, Math.ceil(e.pending.until - e.hours)),
                                })
                              : t('expediciones.mappanel.estado', {
                                  dias: Math.floor(distAt(e)),
                                  vuelta: !!e.turn,
                                  raciones: e.rations,
                                })}
                          </span>
                        </span>
                        <span class={`trip-chip ${e.pending ? 'is-wait' : ''}`}>
                          {e.pending
                            ? t('expediciones.mappanel.responde')
                            : e.turn
                              ? t('expediciones.mappanel.chip_vuelta')
                              : t('expediciones.mappanel.chip_dias', {
                                  dias: Math.floor(distAt(e)),
                                })}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
        {trips && <FueraJuntos game={game} onVe={onJuntos} />}
        {trips && game.missions.length > 0 && (
          <div class="map-trips-h">
            <b>{t('paneles.map.encargos_en_camino')}</b>
            <span class="row-sub">{game.missions.length}</span>
          </div>
        )}
        {!trips ? null : game.missions.length ? (
          <ul class="map-trip-list">
            {sortedMissions.map((m) => {
              const pos = partyPos(m.quest.place, m.quest.days, m.daysLeft);
              const done = Math.min(1, Math.max(0, (m.quest.days - m.daysLeft) / m.quest.days));
              return (
                <li key={m.id} class="map-trip">
                  <button
                    class="map-trip-main"
                    aria-label={t('paneles.map.con_ver_el_viaje', {
                      titulo: tx(m.quest.title),
                      list_names: listNames(party(m).map((h) => h.name)),
                    })}
                    onClick={() => showTrip(m.id)}
                  >
                    <span class="map-trip-faces" aria-hidden="true">
                      {party(m).map((h) => (
                        <span key={h.id} class="map-trip-face">
                          <Portrait
                            look={lookOf(h)}
                            marks={marksOf(h)}
                            frame={heroFrame(h)}
                            scale={1}
                            alive={false}
                          />
                        </span>
                      ))}
                    </span>
                    <span class="map-trip-text">
                      <b>{tx(m.quest.title)}</b>
                      <span class="row-sub">
                        {t('paneles.map.en_casa', {
                          vuelta: pos.back,
                          lugar: placeName(m.quest.place),
                          dawn_in: dawnIn(m.daysLeft),
                        })}
                      </span>
                      <span class="train-bar" aria-hidden="true">
                        <i style={{ width: `${Math.round(done * 100)}%` }} />
                      </span>
                    </span>
                    <span class={`trip-chip ${m.waiting ? 'is-wait' : ''}`}>
                      {m.waiting ? t('paneles.map.responde') : dawnIn(m.daysLeft)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : exps.length || game.compartidas?.length ? null : (
          <p class="tiny">{t('paneles.map.no_hay_ningun_grupo')}</p>
        )}
      </section>
    </div>
  );
}
