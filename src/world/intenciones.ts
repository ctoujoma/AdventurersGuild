/**
 * La intención en la escena (T3.3; maquetas aprobadas en `docs/maquetas/combate-intenciones/`):
 * qué se pinta en el suelo y dónde van los iconos, para cualquier escena de pelea (el visor, el
 * asalto y, mientras exista, la arena de los jefes). Aquí no se sabe de ninguna escena: cada una
 * da dónde está cada uno (`Body`, en sus píxeles) y pinta en su lienzo, a su tamaño de píxel.
 *
 * - **Solo las dos intenciones más próximas** (duda 6): el resto, solo en la barra.
 * - **Telegrafía en el suelo, siempre roja y tramada al píxel** (duda 1; sin transparencias): zona
 *   de área que se llena de fuera adentro, línea de carga con flechas que avanzan, arco de puntos
 *   del tiro y círculo de runas del conjuro; la diana a los pies del blanco.
 * - **Provisional**: lo repinta el agente de arte (`docs/encargos/arte-combate.md`, punto 3).
 */
import { INK, TELE_RED } from '../art/intenciones';
import { RESPUESTAS } from '../core/clases';
import type { FightEvent, HeroChoices } from '../core/fight';
import { MOVES, type Intent, type MoveId } from '../core/movimientos';
import { FAMILY_HEX } from '../art/intenciones';
import { P } from '../art/palette';

/** Dónde está uno en la escena (sus píxeles): el centro, los pies, la cabeza y medio ancho. */
export interface Body {
  id: string;
  x: number;
  feet: number;
  top: number;
  half: number;
}

/** Un enemigo con su intención, donde está. */
export interface FoeIntent {
  body: Body;
  intent: Intent;
}

/** Lo que se pinta en el suelo (en píxeles de la escena). `prog`: lo que va de cuenta (0–1). */
export type Tele =
  | { k: 'zona'; cx: number; cy: number; rx: number; ry: number; prog: number }
  | { k: 'linea'; ax: number; ay: number; bx: number; by: number; prog: number }
  /** `alto`: lo que sube por encima de los dos (el salto; sin él, lo de un tiro). */
  | { k: 'arco'; ax: number; ay: number; bx: number; by: number; prog: number; alto?: number }
  | { k: 'circulo'; cx: number; cy: number; r: number; prog: number }
  | { k: 'diana'; x: number; y: number; rx: number };

/** Cuántas intenciones se ven a la vez en la escena (duda 6 de las maquetas). */
export const SCENE_MAX = 2;

/** Lo que lleva de cuenta una intención (0 al empezar a avisar, 1 al soltarla). */
export const progOf = (i: Pick<Intent, 'left' | 'warn'>) =>
  i.warn > 0 ? Math.max(0, Math.min(1, 1 - i.left / i.warn)) : 1;

/**
 * Qué se ve en la escena: las `max` intenciones más próximas (`shown`), lo que pintan en el suelo
 * (`tele`) y los héroes a por quienes van (`aimed`, la diana sobre la cabeza).
 */
export function planIntents(
  foes: readonly FoeIntent[],
  heroes: readonly Body[],
  max = SCENE_MAX,
): { shown: FoeIntent[]; tele: Tele[]; aimed: Body[] } {
  const shown = [...foes].sort((a, b) => a.intent.left - b.intent.left).slice(0, max);
  const tele: Tele[] = [];
  const aimed: Body[] = [];
  const byId = new Map(heroes.map((h) => [h.id, h]));
  for (const { body: f, intent: i } of shown) {
    const m = MOVES[i.move];
    const salta = i.move === 'salto' || i.move === 'espalda';
    const prog = progOf(i);
    const to = i.to.map((id) => byId.get(id)).filter((h): h is Body => !!h);
    const first = to[0];
    switch (m.shape) {
      case 'zona': {
        const list = to.length ? to : heroes;
        if (!list.length) break;
        const x0 = Math.min(...list.map((h) => h.x - h.half));
        const x1 = Math.max(...list.map((h) => h.x + h.half));
        const cy = Math.round(list.reduce((a, h) => a + h.feet, 0) / list.length);
        tele.push({
          k: 'zona',
          cx: Math.round((x0 + x1) / 2),
          cy,
          rx: Math.max(10, Math.round((x1 - x0) / 2 + 6)),
          ry: 5,
          prog,
        });
        break;
      }
      case 'linea':
        if (first) {
          const dir = first.x < f.x ? -1 : 1;
          tele.push({
            k: 'linea',
            ax: Math.round(f.x + dir * f.half * 0.6),
            ay: f.feet,
            bx: first.x,
            by: first.feet,
            prog,
          });
        }
        break;
      case 'arco':
        if (first)
          tele.push({
            k: 'arco',
            ax: f.x,
            ay: salta ? f.feet - 10 : f.top + 4,
            bx: first.x,
            by: salta ? first.feet - 10 : first.top + 4,
            prog,
            ...(salta ? { alto: 48 } : {}),
          });
        break;
      case 'circulo':
        tele.push({ k: 'circulo', cx: f.x, cy: f.feet, r: Math.max(8, f.half + 4), prog });
        break;
    }
    // La diana a los pies del blanco (de las que van a uno de los nuestros).
    if (first && m.shape !== 'zona') {
      if (m.shape !== 'linea') tele.push({ k: 'diana', x: first.x, y: first.feet, rx: 7 });
      if (!aimed.includes(first)) aimed.push(first);
    }
  }
  return { shown, tele, aimed };
}

/** Los que van a varios a la vez. */
const A_VARIOS: ReadonlySet<MoveId> = new Set<MoveId>(['barrido', 'calla', 'remolino', 'piara']);

/**
 * Al tocar a un héroe (CB6): bajo quién van los aros de sus blancos posibles (el primero, el que
 * toca, entero; los demás, a trazos) y de qué color (el de su respuesta). Interponerse, bajo el
 * blanco de la intención que para; Tiro certero, bajo el enemigo; Purificar, bajo los suyos.
 */
export function choiceRings(
  ch: HeroChoices,
  intentOf: (id: string) => Intent | undefined,
): { color: string; ids: string[] } {
  const r = ch.respuesta;
  if (!r) return { color: '#e9e4f2', ids: [] };
  const ids: string[] = [];
  for (const id of r.para) {
    const i = intentOf(id);
    // (Las de área, bajo todos los que van a recibirla.)
    const van = i && A_VARIOS.has(i.move) ? i.to : (i?.to.slice(0, 1) ?? []);
    for (const to of r.id === 'tiro_certero' ? [id] : van) if (!ids.includes(to)) ids.push(to);
  }
  for (const id of r.to) if (!ids.includes(id)) ids.push(id);
  return { color: FAMILY_HEX[RESPUESTAS[r.id].color], ids };
}

// ---------- El dibujo (píxeles de la escena, sin transparencias) ----------

/** Pinta píxeles sueltos de un color (se agrupan por color para no cambiarlo a cada uno). */
type Px = (x: number, y: number) => void;
function paint(ctx: CanvasRenderingContext2D, color: string, fn: (px: Px) => void): void {
  ctx.fillStyle = color;
  fn((x, y) => ctx.fillRect(Math.round(x), Math.round(y), 1, 1));
}

/** Tramado: denso (la mitad de los píxeles, en damero) o claro (uno de cada ocho). */
const dense = (x: number, y: number) => ((x + y) & 1) === 0;
const light = (x: number, y: number) =>
  (x & 3) === 0 && (y & 1) === 0 && ((x >> 2) + (y >> 1)) % 2 === 0;

/** Recorre los píxeles de una elipse: `e` es lo lejos del centro (0) al borde (1). */
function ellipse(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fn: (x: number, y: number, e: number, edge: boolean, a: number) => void,
): void {
  const x0 = Math.floor(cx - rx);
  const x1 = Math.ceil(cx + rx);
  const y0 = Math.floor(cy - ry);
  const y1 = Math.ceil(cy + ry);
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const e = dx * dx + dy * dy;
      if (e > 1) continue;
      const ix = (x - cx) / Math.max(1, rx - 1);
      const iy = (y - cy) / Math.max(1, ry - 1);
      fn(x, y, Math.sqrt(e), ix * ix + iy * iy > 1, Math.atan2(dy, dx));
    }
}

/** Área: la zona se llena de fuera adentro (al cerrarse, pega); el borde, a trazos que giran. */
function zona(ctx: CanvasRenderingContext2D, z: Extract<Tele, { k: 'zona' }>, t: number): void {
  const fill = 1 - z.prog;
  paint(ctx, TELE_RED, (px) =>
    ellipse(z.cx, z.cy, z.rx, z.ry, (x, y, e, edge, a) => {
      if (edge) {
        if (Math.floor(((a + Math.PI) * z.rx) / 3 + t * 6) % 2 === 0) px(x, y);
      } else if (e >= fill ? dense(x, y) : light(x, y)) px(x, y);
    }),
  );
}

/** Carga: una banda de su sitio al blanco, que se llena con la cuenta, y flechas que avanzan. */
function linea(ctx: CanvasRenderingContext2D, l: Extract<Tele, { k: 'linea' }>, t: number): void {
  const dx = l.bx - l.ax;
  const dy = l.by - l.ay;
  const L = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / L;
  const uy = dy / L;
  const nx = -uy;
  const ny = ux;
  const done = l.prog * L;
  paint(ctx, TELE_RED, (px) => {
    for (let s = 0; s <= L; s++)
      for (let w = -2; w <= 2; w++) {
        const x = Math.round(l.ax + ux * s + nx * w);
        const y = Math.round(l.ay + uy * s + ny * w);
        if (Math.abs(w) === 2 || (s <= done ? dense(x, y) : light(x, y))) px(x, y);
      }
  });
  // Flechas hacia el blanco, que avanzan (blancas por donde ya ha llegado la cuenta).
  const step = 7;
  const off = (t * 10) % step;
  for (let d = step + off; d < L - 4; d += step) {
    paint(ctx, d <= done ? '#ffffff' : INK, (px) => {
      for (let w = -1; w <= 1; w++) {
        const s = d - Math.abs(w);
        px(l.ax + ux * s + nx * w, l.ay + uy * s + ny * w);
      }
    });
  }
  diana(ctx, { k: 'diana', x: l.bx, y: l.by, rx: 7 });
}

/** El tiro: puntos por el aire hasta el blanco; uno blanco avanza con la cuenta. */
function arco(ctx: CanvasRenderingContext2D, a: Extract<Tele, { k: 'arco' }>): void {
  const mx = (a.ax + a.bx) / 2;
  // (La curva pasa a la mitad de alto que su punto de control.)
  const my = Math.min(a.ay, a.by) - (a.alto ? 2 * a.alto : 10);
  const at = (u: number) => ({
    x: (1 - u) * (1 - u) * a.ax + 2 * (1 - u) * u * mx + u * u * a.bx,
    y: (1 - u) * (1 - u) * a.ay + 2 * (1 - u) * u * my + u * u * a.by,
  });
  const n = Math.max(6, Math.round(Math.hypot(a.bx - a.ax, a.by - a.ay) / 5));
  for (let i = 1; i < n; i++) {
    const p = at(i / n);
    const x = Math.round(p.x);
    const y = Math.round(p.y);
    ctx.fillStyle = INK;
    ctx.fillRect(x - 1, y - 1, 3, 3);
    ctx.fillStyle = i / n <= a.prog ? '#ffffff' : TELE_RED;
    ctx.fillRect(x, y, 1, 1);
  }
}

/** Conjuro o cura: un círculo de runas bajo quien lo lanza; las runas se encienden con la cuenta. */
function circulo(
  ctx: CanvasRenderingContext2D,
  c: Extract<Tele, { k: 'circulo' }>,
  t: number,
): void {
  const ry = Math.max(3, Math.round(c.r * 0.36));
  paint(ctx, TELE_RED, (px) =>
    ellipse(c.cx, c.cy, c.r, ry, (x, y, e, edge) => {
      if (edge) px(x, y);
      else if (e <= c.prog ? dense(x, y) : light(x, y)) px(x, y);
    }),
  );
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.6;
    const x = Math.round(c.cx + Math.cos(a) * c.r * 0.8);
    const y = Math.round(c.cy + Math.sin(a) * ry * 0.8);
    ctx.fillStyle = INK;
    ctx.fillRect(x - 1, y - 1, 4, 3);
    ctx.fillStyle = i / 8 < c.prog ? '#ffffff' : TELE_RED;
    ctx.fillRect(x, y, 2, 1);
  }
}

/** La diana a los pies del blanco: un aro rojo con dos marcas a los lados. */
function diana(ctx: CanvasRenderingContext2D, d: Extract<Tele, { k: 'diana' }>): void {
  const ry = Math.max(2, Math.round(d.rx * 0.36));
  paint(ctx, INK, (px) =>
    ellipse(d.x, d.y, d.rx + 1, ry + 1, (x, y, _e, edge) => {
      if (edge) px(x, y);
    }),
  );
  paint(ctx, TELE_RED, (px) => {
    ellipse(d.x, d.y, d.rx, ry, (x, y, _e, edge) => {
      if (edge) px(x, y);
    });
    for (const s of [-1, 1]) {
      px(d.x + s * (d.rx + 2), d.y);
      px(d.x + s * (d.rx + 3), d.y);
    }
  });
}

/** Pinta lo del suelo de las intenciones (`t`: segundos, para lo que se mueve). */
export function drawTele(ctx: CanvasRenderingContext2D, list: readonly Tele[], t: number): void {
  for (const x of list) {
    if (x.k === 'zona') zona(ctx, x, t);
    else if (x.k === 'linea') linea(ctx, x, t);
    else if (x.k === 'arco') arco(ctx, x);
    else if (x.k === 'circulo') circulo(ctx, x, t);
    else diana(ctx, x);
  }
}

/**
 * Un aro en el suelo (al tocar a un héroe): bajo él, dorado; bajo sus blancos posibles, a trazos
 * (el sugerido, entero).
 */
export function drawAro(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  color: string,
  dashed: boolean,
): void {
  const ry = Math.max(2, Math.round(rx * 0.34));
  paint(ctx, INK, (px) =>
    ellipse(x, y, rx + 1, ry + 1, (ax, ay, _e, edge) => {
      if (edge) px(ax, ay);
    }),
  );
  paint(ctx, color, (px) =>
    ellipse(x, y, rx, ry, (ax, ay, _e, edge, a) => {
      if (edge && (!dashed || Math.floor(((a + Math.PI) * rx) / 2.5) % 2 === 0)) px(ax, ay);
    }),
  );
}

/** Lo que dura el efecto de invocar (s). */
export const SUMMON_FX = 0.9;

/**
 * Invocar (provisional, para el arte): un círculo violeta en el suelo y chispas que suben donde se
 * levanta el caído o aparece el nuevo. `age`: segundos desde que pasó.
 */
export function drawSummon(
  ctx: CanvasRenderingContext2D,
  x: number,
  feet: number,
  age: number,
): void {
  if (age < 0 || age > SUMMON_FX) return;
  const k = age / SUMMON_FX;
  const rx = Math.round(5 + 6 * k);
  paint(ctx, '#c27ce8', (px) =>
    ellipse(x, feet, rx, Math.max(2, Math.round(rx * 0.36)), (ax, ay, _e, edge) => {
      if (edge) px(ax, ay);
    }),
  );
  for (let i = 0; i < 7; i++) {
    const sx = Math.round(x + Math.sin(i * 2.4) * (rx - 1));
    const sy = Math.round(feet - 2 - k * (10 + ((i * 7) % 9)));
    ctx.fillStyle = i % 2 ? '#ffffff' : '#c27ce8';
    ctx.fillRect(sx, sy, 1, i % 3 ? 1 : 2);
  }
}

/**
 * El color de cada héroe por su puesto en el grupo (4d, aprobado: oro, cian, rosa y blanco; el
 * quinto, cuero, provisional): en el borde de su carta, su aro, su flecha y el aro de su blanco.
 * No usa los colores de las reacciones.
 */
export const COLOR_HEROE: readonly string[] = [P.gold, P.cyan, P.coral, P.white, P.tan];
export const colorHeroe = (i: number): string => COLOR_HEROE[Math.max(0, i) % COLOR_HEROE.length]!;

/**
 * El aro de elegir, liso (en la capa de las flechas, como ellas; `k` igual): una elipse en el suelo
 * con su borde oscuro. Como va encima de la gente, la mitad de atrás (la que pasaría tras los
 * tobillos) se pinta más tenue, para que parezca que rodea los pies. `dashed`: a trazos (el tapado,
 * los aros de quién para).
 */
export function drawAroLiso(
  ctx: CanvasRenderingContext2D,
  k: number,
  x: number,
  y: number,
  rx: number,
  color: string,
  dashed: boolean,
): void {
  const ry = Math.max(2, rx * 0.34);
  ctx.save();
  ctx.scale(k, k);
  ctx.lineCap = 'round';
  ctx.setLineDash(dashed ? [2.4, 1.8] : []);
  // La mitad de atrás (de π a 2π, arriba) y la de delante (de 0 a π, abajo).
  for (const [ini, fin, alfa] of [
    [Math.PI, Math.PI * 2, 0.45],
    [0, Math.PI, 1],
  ] as const) {
    ctx.globalAlpha = alfa;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, ini, fin);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, ini, fin);
    ctx.stroke();
  }
  ctx.restore();
}

/** El arco de la flecha: lo más que sube (px de escena) y qué parte de lo largo. */
export const FLECHA = { alto: 18, curva: 0.3 };

/**
 * La flecha de marcar blanco (4d, como la maqueta aprobada): un arco liso que sube sobre la recta
 * del héroe (`a`) a donde va (`b`), a trazos, con su borde oscuro y la punta en la dirección en
 * que acaba el arco. Va en su capa, a la resolución de la pantalla (no al píxel de la escena): `k`,
 * px de esa capa por px de escena; las coordenadas, de escena. `fina`: la del tapado (sin borde,
 * más delgada y con trazos cortos, al que pega mientras tanto).
 */
export function drawFlecha(
  ctx: CanvasRenderingContext2D,
  k: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  color: string,
  fina = false,
): void {
  const len = Math.hypot(bx - ax, by - ay);
  if (len < 4) return;
  const cx = (ax + bx) / 2;
  const cy = Math.min(ay, by) - Math.min(FLECHA.alto, len * FLECHA.curva);
  // Hacia dónde acaba el arco (la tangente en `b`), para la punta.
  const tl = Math.hypot(bx - cx, by - cy) || 1;
  const ux = (bx - cx) / tl;
  const uy = (by - cy) / tl;
  const largo = fina ? 3 : 4.5;
  const ancho = fina ? 2 : 3;
  ctx.save();
  ctx.scale(k, k);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const arco = () => {
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo(cx, cy, bx - ux * largo * 0.6, by - uy * largo * 0.6);
  };
  ctx.setLineDash(fina ? [1.6, 1.8] : [4, 2.4]);
  if (!fina) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    arco();
    ctx.stroke();
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = fina ? 0.8 : 1.3;
  arco();
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(bx - ux * largo - uy * ancho, by - uy * largo + ux * ancho);
  ctx.lineTo(bx - ux * largo + uy * ancho, by - uy * largo - ux * ancho);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  if (!fina) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }
  ctx.restore();
}

/** Una flecha de la capa lisa: de (x, y) a (x, y), su color y si es la fina. */
export type FlechaCapa = [number, number, number, number, string, boolean];
/** Un aro de la capa lisa: x, pies, radio, color y si va a trazos. */
export type AroCapa = [number, number, number, string, boolean];

/** Lo que se queda la flecha tras mandar a un héroe a por alguien (ms). */
export const RECIEN = 1500;

/**
 * La capa lisa (4d; la pelea y el asalto): flechas y aros a la resolución de la pantalla, encima
 * del lienzo al píxel. La capa calca la caja del lienzo (su sitio, su tamaño y su desplazamiento o
 * zoom), así que un px de escena son `ancho de la capa / ancho` px suyos (`ancho`: el de la escena
 * en sus px). Sin nada, se vacía una vez y no se toca más.
 */
export function pintaCapa(
  base: HTMLCanvasElement,
  capa: HTMLCanvasElement,
  ancho: number,
  flechas: readonly FlechaCapa[],
  aros: readonly AroCapa[],
): void {
  const hay = flechas.length + aros.length > 0;
  if (!hay && !capa.dataset.sucia) return;
  const st = capa.style;
  st.left = `${base.offsetLeft}px`;
  st.top = `${base.offsetTop}px`;
  st.width = `${base.offsetWidth}px`;
  st.height = `${base.offsetHeight}px`;
  st.transform = base.style.transform;
  const dpr = window.devicePixelRatio || 1;
  const w = Math.max(1, Math.round(base.offsetWidth * dpr));
  const h = Math.max(1, Math.round(base.offsetHeight * dpr));
  if (capa.width !== w || capa.height !== h) {
    capa.width = w;
    capa.height = h;
  }
  const g = capa.getContext('2d');
  if (!g) return;
  g.clearRect(0, 0, w, h);
  const k = w / (ancho || 1);
  for (const a of aros) drawAroLiso(g, k, ...a);
  for (const f of flechas) drawFlecha(g, k, ...f);
  if (hay) capa.dataset.sucia = '1';
  else delete capa.dataset.sucia;
}

/** A quién pegó por última vez un héroe (el de delante, si su blanco está tapado). */
export function ultimoGolpe(events: readonly FightEvent[], id: string): string | undefined {
  for (let i = events.length - 1, n = 0; i >= 0 && n < 400; i--, n++) {
    const e = events[i]!;
    if ((e.kind === 'hit' || e.kind === 'miss') && e.from === id) return e.to;
  }
  return undefined;
}
