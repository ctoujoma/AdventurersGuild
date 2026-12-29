/**
 * Los iconos de la pelea en la interfaz (T3.3): el de cada intención, ataque y respuesta, en SVG
 * con su contorno oscuro (pixel art; `art/intenciones.ts`, provisionales), y el anillo de la cuenta
 * atrás (8 trozos que se apagan; el último segundo late; al pararla, gris y partido).
 */
import { INK, iconCells, iconInk, type IconId } from '../art/intenciones';
import type { Quien } from '../core/clases';
import { t } from '../textos';

/** Las casillas de un dibujo en un solo trazo: cada tira de una fila, un rectángulo. */
const trazo = (celdas: readonly (readonly [number, number])[]): string => {
  let d = '';
  for (let i = 0; i < celdas.length;) {
    const [x, y] = celdas[i]!;
    let n = 1;
    while (celdas[i + n]?.[1] === y && celdas[i + n]![0] === x + n) n++;
    d += `M${x} ${y}h${n}v1h${-n}z`;
    i += n;
  }
  return d;
};

/** Cada icono, una vez: su tamaño y los trazos del contorno, del color y de lo blanco. */
const hechos = new Map<IconId, { w: number; h: number; ink: string; tinta: string; luz: string }>();
function trazosDe(id: IconId) {
  let r = hechos.get(id);
  if (!r) {
    const { w, h, at } = iconCells(id);
    const tinta: [number, number][] = [];
    const luz: [number, number][] = [];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const c = at(x, y);
        if (c) (c === 'w' ? luz : tinta).push([x, y]);
      }
    r = { w, h, ink: trazo(iconInk(id)), tinta: trazo(tinta), luz: trazo(luz) };
    hechos.set(id, r);
  }
  return r;
}

/**
 * Un icono de la pelea, del color de su familia (`color`), con su contorno oscuro. En tres trazos y
 * no en un rectángulo por píxel: en el arcón hay cientos de iconos a la vez.
 */
export function PixIcon({ id, color, size = 14 }: { id: IconId; color: string; size?: number }) {
  const { w, h, ink, tinta, luz } = trazosDe(id);
  const k = size / (Math.max(w, h) + 2);
  return (
    <svg
      class="pix-ic"
      viewBox={`-1 -1 ${w + 2} ${h + 2}`}
      width={Math.round((w + 2) * k)}
      height={Math.round((h + 2) * k)}
      shape-rendering="crispEdges"
      aria-hidden="true"
    >
      <path d={ink} fill={INK} />
      {tinta && <path d={tinta} fill={color} />}
      {luz && <path d={luz} fill="#fff" />}
    </svg>
  );
}

/** Los trozos del anillo de la cuenta atrás. */
export const RING_PARTS = 8;

/** Cuántos trozos siguen encendidos con `frac` (0–1) de cuenta por delante. */
export const ringLit = (frac: number) =>
  Math.max(0, Math.min(RING_PARTS, Math.ceil(frac * RING_PARTS - 1e-6)));

interface RingProps {
  icon: IconId;
  color: string;
  /** Lo que queda de la cuenta (0–1). */
  frac: number;
  /** Segundos que quedan (la chapa de la esquina). */
  secs?: number;
  size?: number;
  /** Rota (parada, cortada): gris y partida. */
  broken?: boolean;
  /** El golpe de siempre: sin anillo. */
  plain?: boolean;
}

/** El icono de una intención en su anillo de 8 trozos, con los segundos que quedan. */
export function IntentRing({ icon, color, frac, secs, size = 38, broken, plain }: RingProps) {
  const r = size / 2 - 3;
  const m = size / 2;
  const lit = broken ? 0 : ringLit(frac);
  const pt = (a: number) => [
    m + r * Math.cos((a * Math.PI) / 180),
    m + r * Math.sin((a * Math.PI) / 180),
  ];
  const parts = plain
    ? []
    : Array.from({ length: RING_PARTS }, (_, i) => {
        const [x0, y0] = pt(-90 + (i * 360) / RING_PARTS + 7);
        const [x1, y1] = pt(-90 + ((i + 1) * 360) / RING_PARTS - 7);
        return { d: `M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}`, on: i < lit };
      });
  const late = !broken && !plain && secs !== undefined && secs <= 1;
  return (
    <span
      class={`iring ${broken ? 'is-broken' : ''} ${late ? 'is-late' : ''} ${plain ? 'is-plain' : ''}`}
      style={{ '--c': color, width: `${size}px`, height: `${size}px` }}
      aria-hidden="true"
    >
      {!plain && (
        <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size}>
          {parts.map((p, i) => (
            <path key={`b${i}`} d={p.d} fill="none" stroke={INK} stroke-width={6} />
          ))}
          {parts.map((p, i) => (
            <path
              key={`f${i}`}
              d={p.d}
              fill="none"
              stroke={p.on ? color : 'rgb(233 228 242 / 0.2)'}
              stroke-width={4}
            />
          ))}
        </svg>
      )}
      <PixIcon id={icon} color={broken ? '#8b9bb4' : color} size={Math.round(size * 0.5)} />
      {secs !== undefined && !broken && !plain && <b class="iring-cnt">{secs}</b>}
    </span>
  );
}

/**
 * Por quién va una reacción (4d; maqueta aprobada en `tools/r3-4d.html`): una figura (solo por
 * él), tres (por el grupo) o una diana (contra el que prepara), en la esquina de su recuadro y en
 * el color de la tinta.
 */
export function QuienIcon({
  quien,
  color,
  size = 10,
}: {
  quien: Quien;
  color: string;
  size?: number;
}) {
  return (
    <span
      class="quien-ic"
      title={t(`peleas.quien.${quien}`)}
      aria-label={t(`peleas.quien.${quien}`)}
    >
      <PixIcon id={`quien_${quien}`} color={color} size={size} />
    </span>
  );
}
