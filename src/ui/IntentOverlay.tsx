/**
 * Los iconos de la intención sobre la escena (T3.3, maquetas aprobadas): encima de cada enemigo de
 * los que se ven (las dos intenciones más próximas, `world/intenciones.ts`), su icono en el anillo
 * de la cuenta atrás y, en escritorio, el nombre (en el móvil, solo el icono: duda 7); si van dos
 * juntos, en fila y con un palito hasta su dueño. Sobre la cabeza del blanco, la diana; al romperse
 * una intención, «¡Parada!» o «¡Cortada!» en su color.
 *
 * Va en HTML encima del lienzo (como en las maquetas: el anillo, a la resolución de la pantalla) y
 * se mueve a cada fotograma sin pasar por el estado de Preact: cada escena da dónde cae cada cosa en
 * la pantalla (`place`, en px CSS del escenario).
 */
import { render } from 'preact';
import type { IconId } from '../art/intenciones';
import type { IntentView } from './intenciones';
import { IntentRing, PixIcon } from './PixIcon';

/** Un icono sobre un enemigo: dónde (la cabeza) y qué. */
export interface BadgeAt {
  key: string;
  x: number;
  y: number;
  view: IntentView;
}

/** Una marca suelta: la diana sobre el blanco o el rótulo de la intención rota. */
export type FlagAt =
  | { key: string; x: number; y: number; kind: 'diana'; color: string; icon: IconId }
  | { key: string; x: number; y: number; kind: 'roto'; color: string; text: string };

/** Lo que se separan dos iconos en fila (px CSS). */
const ROW = 44;

export class IntentOverlay {
  private nodes = new Map<string, { el: HTMLElement; sig: string }>();

  constructor(
    private root: HTMLElement,
    /** El móvil: sin el nombre sobre el enemigo, y algo más pequeño. */
    private small: () => boolean,
  ) {}

  /** Pone los iconos y las marcas de este fotograma (los que ya no están, fuera). */
  update(badges: readonly BadgeAt[], flags: readonly FlagAt[]): void {
    const small = this.small();
    const size = small ? 28 : 36;
    const seen = new Set<string>();
    // Dos juntos (se taparían): en fila sobre los dos, cada uno con su palito.
    const placed = badges.map((b) => ({ ...b, bx: b.x, by: b.y - 6 }));
    if (placed.length === 2 && Math.abs(placed[0]!.x - placed[1]!.x) < ROW) {
      const [a, b] = placed.sort((p, q) => p.x - q.x) as [
        (typeof placed)[number],
        (typeof placed)[number],
      ];
      const mid = (a.x + b.x) / 2;
      const top = Math.min(a.y, b.y) - (small ? 26 : 34);
      a.bx = mid - ROW / 2;
      b.bx = mid + ROW / 2;
      a.by = b.by = top;
    }
    for (const b of placed) {
      const v = b.view;
      const label = small ? '' : v.name;
      const sig = `${v.icon}|${v.color}|${v.secs}|${Math.round(v.frac * 16)}|${v.broken ?? ''}|${label}|${size}`;
      const el = this.node(`b:${b.key}`, 'fscene-badge', sig, () => (
        <>
          {label && <i style={{ color: v.color }}>{label}</i>}
          <IntentRing
            icon={v.icon}
            color={v.color}
            frac={v.frac}
            secs={v.secs}
            broken={!!v.broken}
            size={size}
          />
        </>
      ));
      seen.add(`b:${b.key}`);
      el.style.left = `${Math.round(b.bx)}px`;
      el.style.top = `${Math.round(b.by)}px`;
      // El palito hasta su dueño, si se ha movido.
      const off = Math.hypot(b.bx - b.x, b.by - b.y);
      const stem = this.node(`s:${b.key}`, 'fscene-stem', v.color, () => null);
      seen.add(`s:${b.key}`);
      stem.style.display = off > 12 ? '' : 'none';
      if (off > 12) {
        stem.style.left = `${Math.round(b.bx)}px`;
        stem.style.top = `${Math.round(b.by)}px`;
        stem.style.height = `${Math.round(off)}px`;
        stem.style.background = v.color;
        stem.style.transform = `rotate(${Math.atan2(b.bx - b.x, b.y - b.by)}rad)`;
      }
    }
    for (const f of flags) {
      const sig = f.kind === 'diana' ? `${f.icon}|${f.color}` : `${f.text}|${f.color}`;
      const el = this.node(`f:${f.key}`, `fscene-${f.kind}`, sig, () =>
        f.kind === 'diana' ? (
          <PixIcon id={f.icon} color={f.color} size={small ? 16 : 20} />
        ) : (
          f.text
        ),
      );
      seen.add(`f:${f.key}`);
      el.style.left = `${Math.round(f.x)}px`;
      el.style.top = `${Math.round(f.y)}px`;
      el.style.setProperty('--c', f.color);
    }
    for (const [k, n] of this.nodes)
      if (!seen.has(k)) {
        render(null, n.el);
        n.el.remove();
        this.nodes.delete(k);
      }
  }

  /** Quita todo. */
  clear(): void {
    this.update([], []);
  }

  private node(
    key: string,
    cls: string,
    sig: string,
    body: () => preact.ComponentChild,
  ): HTMLElement {
    let n = this.nodes.get(key);
    if (!n) {
      const el = document.createElement('div');
      el.className = cls;
      el.setAttribute('aria-hidden', 'true');
      this.root.append(el);
      n = { el, sig: '' };
      this.nodes.set(key, n);
    }
    if (n.sig !== sig) {
      n.sig = sig;
      render(body(), n.el);
    }
    return n.el;
  }
}
