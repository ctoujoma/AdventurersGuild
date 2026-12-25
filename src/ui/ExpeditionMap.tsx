import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { mapStyleFor } from '../art/map';
import {
  OX,
  OY,
  WORLD_H,
  WORLD_W,
  expPoint,
  markBuffer,
  peekWorld,
  trailBuffer,
  trailClears,
  worldBuffer,
  type Clear,
  type Trail,
} from '../art/expMap';
import type { PixelBuffer } from '../art/pixel';
import { ExpeditionFog } from './ExpeditionFog';
import { MAP_H, MAP_W, TAVERN } from '../data/places';
import { HEADINGS, bundleMsg, distAt, expSlots, headingOpen, unlockOf } from '../core/expedition';
import type { GameState, Heading } from '../core/model';
import { BufferImage } from './BufferImage';
import { Icon } from './icons';
import { listNames } from './text';
import { msg, t, tx } from '../textos';
import { PartyFace } from './PartyFace';
import { useWide } from './useWide';

interface Props {
  game: GameState;
  /** Abre el visor de una expedición. */
  onExpedition: (id: string) => void;
  /** Abre la hoja de una expedición nueva, con el rumbo ya elegido si se manda desde él (M5). */
  onNew: (heading?: Heading) => void;
  /** El selector «Comarca / Rumbos», encima. */
  children?: preact.ComponentChildren;
  /**
   * Se llega alejando la comarca (M7): el punto de la comarca (en sus píxeles) que estaba bajo el
   * dedo o el ratón (`mx`, `my`) y dónde estaba en el visor (`px`, `py`).
   */
  fromComarca?: { mx: number; my: number; px: number; py: number } | null;
  /** Acercar sobre la comarca vuelve a ella (M7), con el mismo punto bajo el dedo. */
  onComarca?: (at: { mx: number; my: number; px: number; py: number }) => void;
}

const MAX_LEVEL = 4;
/** Margen (px del mapa) alrededor de lo visto: el borde de la niebla es blando. */
const SEEN_PAD = 24;
/** El zoom al que la comarca llenaría el visor: acercar hasta ahí sobre ella vuelve a ella (M7). */
const comarcaZ = (w: number, h: number) => Math.max(w / MAP_W, h / MAP_H);
const pct = (p: { x: number; y: number }) => ({
  left: `${(p.x / WORLD_W) * 100}%`,
  top: `${(p.y / WORLD_H) * 100}%`,
});

type Info =
  { kind: 'site'; id: string } | { kind: 'bundle'; id: string } | { kind: 'rumbo'; h: Heading };

/** Ancho de la ficha flotante (en píxeles; en pantallas estrechas, lo que quepa). */
const CARD_W = 300;
/** Separación entre la ficha y lo que se tocó, para no taparlo. */
const CARD_GAP = 22;

/** Lo que tiene que moverse el dedo para que sea arrastre y no un toque (en píxeles). */
const DRAG_PX = 8;

/**
 * El mapa de rumbos (bloque 3; EX16): la comarca en el centro y los cuatro rumbos bajo la niebla,
 * que se despeja hasta donde ha llegado el gremio (el récord de cada rumbo) y por donde van los
 * grupos de ahora. Encima, la estela de cada expedición, los parajes vistos y los fardos perdidos.
 * Se arrastra y se acerca (a escala entera). El dibujo, la estela y las marcas, en
 * `art/expMap.ts`; la niebla, que se mueve, en `ExpeditionFog.tsx`.
 */
export function ExpeditionMap({
  game,
  onExpedition,
  onNew,
  children,
  fromComarca,
  onComarca,
}: Props) {
  const wide = useWide();
  const style = mapStyleFor(game.fac.mapas);
  // El dibujo tarda un poco la primera vez: se hace tras pintar la vista (y mientras, el fondo).
  const [buf, setBuf] = useState<PixelBuffer | null>(() => peekWorld(style));
  useEffect(() => {
    const hit = peekWorld(style);
    if (hit) {
      setBuf(hit);
      return;
    }
    const id = setTimeout(() => setBuf(worldBuffer(style)), 30);
    return () => clearTimeout(id);
  }, [style]);
  const exps = game.expeditions ?? [];
  const best = game.expBest ?? {};
  const sites = game.expSites ?? [];
  const bundles = game.expBundles ?? [];
  // Hasta dónde se ve: el récord de cada rumbo y lo que llevan andado los de ahora.
  const reach = (h: Heading) =>
    Math.max(
      best[h] ?? 0,
      ...exps.filter((e) => e.heading === h).map((e) => e.turn?.dist ?? distAt(e)),
    );
  const fogKey = HEADINGS.map((h) => reach(h).toFixed(1)).join('|') + `|${sites.length}|${style}`;
  const clears = useMemo(() => {
    const out: Clear[] = [];
    for (const h of HEADINGS) out.push(...trailClears(h, reach(h)));
    for (const s of sites) out.push({ ...expPoint(s.heading, s.dist, s.side), r: 14 });
    return out;
  }, [fogKey]);
  /**
   * Lo que se ve del mapa (la comarca, lo recorrido, los parajes y el letrero de cada rumbo), con
   * su margen. El zoom más bajo lo deja entero en el visor, sin bajar de lo que llena el visor con
   * el mapa entero (no queda nada fuera del dibujo).
   */
  const box = useMemo(() => {
    let x0 = OX;
    let y0 = OY;
    let x1 = OX + MAP_W;
    let y1 = OY + MAP_H;
    const pts = [
      ...clears,
      ...HEADINGS.map((h) => ({ ...expPoint(h, Math.max(1.6, reach(h) + 0.8)), r: 16 })),
    ];
    for (const c of pts) {
      x0 = Math.min(x0, c.x - c.r);
      y0 = Math.min(y0, c.y - c.r);
      x1 = Math.max(x1, c.x + c.r);
      y1 = Math.max(y1, c.y + c.r);
    }
    return {
      x0: Math.max(0, x0 - SEEN_PAD),
      y0: Math.max(0, y0 - SEEN_PAD),
      x1: Math.min(WORLD_W, x1 + SEEN_PAD),
      y1: Math.min(WORLD_H, y1 + SEEN_PAD),
    };
  }, [fogKey]);
  const fitOf = (w: number, h: number) =>
    Math.max(w / WORLD_W, h / WORLD_H, Math.min(w / (box.x1 - box.x0), h / (box.y1 - box.y0)));
  // La estela de pasos: la del récord de cada rumbo y la de los grupos de ahora.
  const trails: Trail[] = [
    ...HEADINGS.filter((h) => best[h] !== undefined).map((h) => ({
      h,
      dist: best[h]!,
      now: false,
    })),
    ...exps.map((e) => ({ h: e.heading, dist: e.turn?.dist ?? distAt(e), now: true })),
  ];
  const trailKey = trails.map((x) => `${x.h}${x.dist.toFixed(2)}${x.now}`).join('|') + style;
  const steps = useMemo(() => trailBuffer(trails, style), [trailKey]);

  // ---------- Arrastre y zoom ----------
  const vp = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ z: 1, x: 0, y: 0 });
  const [size, setSize] = useState({ w: 1, h: 1 });
  const clamp = (v: { z: number; x: number; y: number }, w = size.w, h = size.h) => {
    const mw = WORLD_W * v.z;
    const mh = WORLD_H * v.z;
    return {
      z: v.z,
      x: mw <= w ? (w - mw) / 2 : Math.min(0, Math.max(w - mw, v.x)),
      y: mh <= h ? (h - mh) / 2 : Math.min(0, Math.max(h - mh, v.y)),
    };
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
        if (v.z >= lo) return clamp(v, w, h);
        const k = lo / v.z;
        return clamp({ z: lo, x: w / 2 - (w / 2 - v.x) * k, y: h / 2 - (h / 2 - v.y) * k }, w, h);
      });
    };
    const w = el.clientWidth || 1;
    const h = el.clientHeight || 1;
    const lo = fitOf(w, h);
    const fitZ = Math.max(lo, Math.floor(lo) + 1);
    // Con una expedición fuera, centrado en ella (la que espera respuesta, antes) y a ×2 como poco.
    const lead = [...exps].sort((a, b) => Number(!!b.pending) - Number(!!a.pending))[0];
    let z = fitZ;
    let cx: number;
    let cy: number;
    if (fromComarca) {
      // Alejando la comarca (M7): al nivel más cercano, el de justo antes del que vuelve a ella
      // (así un paso atrás y otro adelante van y vuelven), con el mismo punto bajo el dedo.
      z = Math.min(MAX_LEVEL, Math.max(lo, Math.ceil(comarcaZ(w, h)) - 1));
      const f = fromComarca;
      setView(clamp({ z, x: f.px - (OX + f.mx) * z, y: f.py - (OY + f.my) * z }, w, h));
      fit();
      const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
      ro?.observe(el);
      return () => ro?.disconnect();
    }
    if (lead) {
      const at = expPoint(lead.heading, distAt(lead));
      z = Math.min(MAX_LEVEL, Math.max(2, fitZ));
      cx = at.x;
      cy = at.y;
    } else {
      // Si no, entre la taberna y lo más lejos que se ha llegado.
      const far = [...HEADINGS].sort((a, b) => reach(b) - reach(a))[0]!;
      const tip = expPoint(far, reach(far) + 0.8);
      cx = (OX + TAVERN.x + tip.x) / 2;
      cy = (OY + TAVERN.y + tip.y) / 2;
    }
    setView(clamp({ z, x: w / 2 - cx * z, y: h / 2 - cy * z }, w, h));
    fit();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  const lo = fitOf(size.w, size.h);
  const atFit = view.z <= lo + 1e-6;
  const zoomTo = (z: number, px = size.w / 2, py = size.h / 2) => {
    // Acercar sobre la comarca hasta que llenaría el visor vuelve a ella (M7).
    const wx = (px - view.x) / view.z;
    const wy = (py - view.y) / view.z;
    const inComarca = wx >= OX && wx <= OX + MAP_W && wy >= OY && wy <= OY + MAP_H;
    if (onComarca && z > view.z && z >= comarcaZ(size.w, size.h) && inComarca)
      return onComarca({ mx: wx - OX, my: wy - OY, px, py });
    setView((v) => {
      const nz = Math.min(MAX_LEVEL, z <= lo ? lo : z);
      if (nz === v.z) return v;
      return clamp({ z: nz, x: px - ((px - v.x) * nz) / v.z, y: py - ((py - v.y) * nz) / v.z });
    });
  };
  /** Un paso de zoom (botones y rueda): de encajado al entero siguiente, y de entero en entero. */
  const zoomStep = (dir: 1 | -1, px = size.w / 2, py = size.h / 2) =>
    zoomTo(
      dir > 0
        ? atFit
          ? Math.floor(lo) + 1
          : Math.round(view.z) + 1
        : Math.max(lo, Math.ceil(view.z) - 1),
      px,
      py,
    );
  /** Lo que se ve del mapa (en sus píxeles, con margen): la niebla solo repinta eso. */
  const seen = useMemo(() => {
    const pad = 24;
    const x0 = Math.max(0, Math.floor(-view.x / view.z) - pad);
    const y0 = Math.max(0, Math.floor(-view.y / view.z) - pad);
    const x1 = Math.min(WORLD_W, Math.ceil((size.w - view.x) / view.z) + pad);
    const y1 = Math.min(WORLD_H, Math.ceil((size.h - view.y) / view.z) + pad);
    return x1 > x0 && y1 > y0 ? { x0, y0, x1, y1 } : { x0: 0, y0: 0, x1: WORLD_W, y1: WORLD_H };
  }, [view.x, view.y, view.z, size.w, size.h]);
  /** El arrastre: `moved`, lo más lejos que ha ido el dedo desde donde tocó (`x0`, `y0`). */
  const drag = useRef<{ x: number; y: number; x0: number; y0: number; moved: number } | null>(null);
  const onDown = (e: PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: 0 };
  };
  const onMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.x = e.clientX;
    d.y = e.clientY;
    d.moved = Math.max(d.moved, Math.hypot(e.clientX - d.x0, e.clientY - d.y0));
    if (d.moved > DRAG_PX) {
      vp.current?.setPointerCapture(e.pointerId);
      setView((v) => clamp({ ...v, x: v.x + dx, y: v.y + dy }));
    }
  };
  const onUp = () => setTimeout(() => (drag.current = null), 0);
  const tap = (fn: () => void) => (e: Event) => {
    e.stopPropagation();
    if ((drag.current?.moved ?? 0) > DRAG_PX) return;
    fn();
  };
  const wheel = useRef(0);
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    wheel.current += e.deltaY;
    if (Math.abs(wheel.current) < 60) return;
    const r = vp.current!.getBoundingClientRect();
    zoomStep(wheel.current < 0 ? 1 : -1, e.clientX - r.left, e.clientY - r.top);
    wheel.current = 0;
  };

  const [info, setInfo] = useState<Info | null>(null);
  /** La sala de mapas no deja más expediciones a la vez. */
  const full = exps.length >= expSlots(game);
  // Las marcas siguen el tamaño de los píxeles del mapa (y al menos al doble, para tocarlas).
  const mark = Math.max(2, Math.round(view.z));
  /** El punto del mapa (en sus píxeles) de lo que se tocó: la ficha sale junto a él. */
  const rumboAt = (h: Heading) => expPoint(h, Math.max(1.6, reach(h) + 0.8));
  const infoAt = (i: Info) => {
    if (i.kind === 'rumbo') return rumboAt(i.h);
    const x =
      i.kind === 'site' ? sites.find((y) => y.id === i.id) : bundles.find((y) => y.id === i.id);
    return x ? expPoint(x.heading, x.dist, x.side) : null;
  };
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardH, setCardH] = useState(0);
  // Su alto, para ponerla debajo del punto o, si no cabe, encima.
  useLayoutEffect(() => {
    const h = cardRef.current?.offsetHeight ?? 0;
    if (h && h !== cardH) setCardH(h);
  });
  const cardPos = (() => {
    const p = info && infoAt(info);
    if (!p) return undefined;
    const fit = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
    const sx = view.x + p.x * view.z;
    const sy = view.y + p.y * view.z;
    const w = Math.min(CARD_W, size.w - 12);
    const below = sy + CARD_GAP;
    const above = sy - CARD_GAP - cardH;
    const top =
      below + cardH <= size.h - 6 ? below : above >= 6 ? above : fit(below, 6, size.h - cardH - 6);
    return {
      left: `${fit(sx - w / 2, 6, size.w - w - 6)}px`,
      top: `${top}px`,
      width: `${w}px`,
      ...(cardH ? {} : { visibility: 'hidden' as const }),
    };
  })();
  const card = (() => {
    if (!info) return null;
    if (info.kind === 'site') {
      const s = sites.find((x) => x.id === info.id);
      if (!s) return null;
      return (
        <>
          <b>
            {t('expediciones.mapa.paraje', { que: msg(`expediciones.sucesos.${s.kind}.titulo`) })}
          </b>
          <span>
            {t('expediciones.mapa.donde', {
              rumbo: s.heading,
              dias: Math.max(1, Math.round(s.dist)),
            })}
          </span>
          <span>
            {s.done
              ? t('expediciones.mapa.explorado', { dia: s.done })
              : t('expediciones.mapa.sin_explorar', { dia: s.day })}
          </span>
        </>
      );
    }
    if (info.kind === 'bundle') {
      const b = bundles.find((x) => x.id === info.id);
      if (!b) return null;
      return (
        <>
          <b>{t('expediciones.mapa.fardo', { quien: b.who, m: b.who.length })}</b>
          <span>
            {t('expediciones.mapa.donde', {
              rumbo: b.heading,
              dias: Math.max(1, Math.round(b.dist)),
            })}
          </span>
          <span>{t('expediciones.mapa.fardo_lleva', { que: tx(bundleMsg(b)), dia: b.day })}</span>
        </>
      );
    }
    const h = info.h;
    const r = best[h];
    return (
      <>
        <b>{t(`expediciones.rumbos.${h}.titulo`)}</b>
        <span>
          {!headingOpen(game, h)
            ? t('expediciones.mapa.cerrado', {
                antes: unlockOf(h)!.after,
                dias: unlockOf(h)!.dias,
                record: Math.round((best[unlockOf(h)!.after] ?? 0) * 10) / 10,
              })
            : r === undefined
              ? t('expediciones.mapa.sin_ir')
              : t('expediciones.mapa.record', { dias: Math.round(r) })}
        </span>
        <span>
          {t('expediciones.mapa.parajes', {
            n: sites.filter((x) => x.heading === h).length,
          })}
        </span>
        {headingOpen(game, h) &&
          (full ? (
            <span class="exp-map-full">{t('expediciones.mapa.sala_llena')}</span>
          ) : (
            <button class="btn btn-gold exp-map-send" onClick={() => onNew(h)}>
              {t('expediciones.mapa.mandar_aqui')}
            </button>
          ))}
      </>
    );
  })();

  return (
    <div
      ref={vp}
      class="map-viewport exp-map"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onWheel={onWheel}
    >
      <div
        class="map"
        style={{
          width: `${WORLD_W}px`,
          height: `${WORLD_H}px`,
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})`,
          ['--inv' as string]: String(1 / view.z),
        }}
        onClick={tap(() => setInfo(null))}
      >
        {buf && (
          <BufferImage
            buf={buf}
            scale={1}
            class="map-layer"
            label={t('expediciones.mapa.titulo')}
          />
        )}
        <BufferImage buf={steps} scale={1} class="map-layer" />
        <ExpeditionFog clears={clears} style={style} rect={seen} />
        {HEADINGS.map((h) => {
          const at = rumboAt(h);
          return (
            <button
              key={h}
              class={`exp-map-rumbo ${headingOpen(game, h) ? '' : 'is-works is-locked'}`}
              style={pct(at)}
              onClick={tap(() => setInfo({ kind: 'rumbo', h }))}
            >
              {!headingOpen(game, h) && <Icon name="candado" size={10} />}
              {t(`expediciones.rumbos.${h}.titulo`)}
              {best[h] !== undefined && (
                <small>{t('expediciones.mapa.record_corto', { dias: Math.round(best[h]!) })}</small>
              )}
            </button>
          );
        })}
        {sites.map((s) => (
          <button
            key={s.id}
            class={`exp-map-mark ${s.done ? 'is-done' : ''}`}
            style={pct(expPoint(s.heading, s.dist, s.side))}
            aria-label={t('expediciones.mapa.paraje', {
              que: msg(`expediciones.sucesos.${s.kind}.titulo`),
            })}
            onClick={tap(() => setInfo({ kind: 'site', id: s.id }))}
          >
            <BufferImage buf={markBuffer(s.kind, style)} scale={mark} />
          </button>
        ))}
        {bundles.map((b) => (
          <button
            key={b.id}
            class="exp-map-mark is-bundle"
            style={pct(expPoint(b.heading, b.dist, b.side))}
            aria-label={t('expediciones.mapa.fardo', { quien: b.who, m: b.who.length })}
            onClick={tap(() => setInfo({ kind: 'bundle', id: b.id }))}
          >
            <BufferImage buf={markBuffer('fardo', style)} scale={mark} />
          </button>
        ))}
        <span class="map-tavern exp-map-home" style={pct({ x: OX + TAVERN.x, y: OY + TAVERN.y })}>
          <Icon name="home" size={12} />
        </span>
        {exps.map((e) => {
          const lead = e.heroIds.map((id) => game.heroes.find((h) => h.id === id)).find((h) => !!h);
          // M8: la cara de quien va delante, con borde verde (expedición) o dorado si espera.
          return (
            <button
              key={e.id}
              class={`map-party exp-map-party ${lead ? 'has-face is-exp' : ''} ${e.pending ? (lead ? 'is-wait' : 'is-waiting') : ''}`}
              style={pct(expPoint(e.heading, distAt(e)))}
              aria-label={t('expediciones.mappanel.ver', {
                rumbo: e.heading,
                quien: listNames(
                  e.heroIds.map((id) => game.heroes.find((h) => h.id === id)?.name ?? ''),
                ),
              })}
              onClick={tap(() => onExpedition(e.id))}
            >
              {lead ? (
                <PartyFace
                  hero={lead}
                  n={e.heroIds.length}
                  wait={!!e.pending}
                  tag={
                    !wide
                      ? undefined
                      : e.pending
                        ? t('expediciones.mappanel.responde')
                        : e.turn
                          ? t('expediciones.mappanel.chip_vuelta')
                          : t('expediciones.mappanel.chip_dias', { dias: Math.floor(distAt(e)) })
                  }
                />
              ) : e.pending ? (
                '!'
              ) : (
                e.heroIds.length
              )}
            </button>
          );
        })}
      </div>
      {card && (
        <div
          ref={cardRef}
          class="exp-map-card"
          style={cardPos}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            class="btn-icon exp-map-x"
            aria-label={t('expediciones.mapa.cerrar')}
            onClick={() => setInfo(null)}
          >
            <Icon name="close" size={10} />
          </button>
          {card}
        </div>
      )}
      {children}
      <div class="map-tools" onPointerDown={(e) => e.stopPropagation()}>
        {!full && (
          <button class="btn btn-gold exp-map-new" onClick={() => onNew()}>
            <Icon name="plus" size={12} />
            {t('expediciones.mapa.nueva')}
          </button>
        )}
        <span class="map-level">×{Math.max(1, Math.round(view.z))}</span>
        <button
          class="btn-icon"
          aria-label={t('expediciones.mapa.acercar')}
          disabled={view.z >= MAX_LEVEL}
          onClick={() => zoomStep(1)}
        >
          <Icon name="plus" size={14} />
        </button>
        <button
          class="btn-icon"
          aria-label={t('expediciones.mapa.alejar')}
          disabled={atFit}
          onClick={() => zoomStep(-1)}
        >
          <Icon name="minus" size={14} />
        </button>
      </div>
    </div>
  );
}
