/**
 * Listas largas por tandas (docs/carga-progresiva.md): lo que falta sale como una tarjeta vacía del
 * tamaño de verdad y se llena en los fotogramas siguientes. Si se baja deprisa, primero lo que se ve.
 */
import type { JSX, RefObject, VNode } from 'preact';
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { trasPintar } from './Luego';

/**
 * La tanda que toca: la del primer hueco a la vista (`visto`, su sitio en la lista) o, si no se ve
 * ninguno, la primera que falte. -1: están todas.
 */
export function tandaQueToca(
  n: number,
  tanda: number,
  hechas: ReadonlySet<number>,
  visto?: number,
): number {
  const suya = visto === undefined ? -1 : Math.floor(visto / tanda);
  if (suya >= 0 && suya * tanda < n && !hechas.has(suya)) return suya;
  for (let k = 0; k * tanda < n; k++) if (!hechas.has(k)) return k;
  return -1;
}

/** Lo que puede tardar de una vez lo que no se ve (ms), y cuántas tandas como mucho. */
const RATO = 80;
const MUCHAS = 4;

/** El primer hueco (`data-hueco`, su sitio en la lista) que cae en la pantalla. */
export function huecoALaVista(caja: HTMLElement | null): number | undefined {
  for (const e of caja?.querySelectorAll<HTMLElement>('[data-hueco]') ?? []) {
    const b = e.getBoundingClientRect();
    if (b.top >= innerHeight) return undefined;
    if (b.bottom > 0 && b.right > 0 && b.left < innerWidth) return Number(e.dataset.hueco);
  }
  return undefined;
}

/**
 * Reparte `n` elementos en tandas, una por fotograma mientras haya huecos a la vista; para lo que no se
 * ve, las que quepan en `RATO` según lo que ha costado la anterior en este aparato (cada fotograma tiene
 * su coste fijo: de una en una, llenar una lista larga era mucho más lento). `falta(i)` dice si el `i` va aún vacío (se pinta con `Hueco`). `caja`
 * es lo que los contiene. Con `ya`, la primera tanda está desde el principio.
 */
export function useTandas<E extends HTMLElement>(
  n: number,
  tanda: number,
  ya = false,
): { caja: RefObject<E>; falta: (i: number) => boolean; faltan: boolean } {
  const caja = useRef<E>(null);
  const [hechas, setHechas] = useState<ReadonlySet<number>>(() => new Set(ya ? [0] : []));
  const faltan = tandaQueToca(n, tanda, hechas) >= 0;
  const paso = useRef({ desde: 0, van: 0, caben: 1 });
  useLayoutEffect(() => {
    const p = paso.current;
    if (p.van) {
      const cada = (performance.now() - p.desde) / p.van;
      p.caben = Math.max(1, Math.min(MUCHAS, Math.floor(RATO / Math.max(1, cada))));
      p.van = 0;
    }
    if (!faltan) return;
    return trasPintar(() => {
      const visto = huecoALaVista(caja.current);
      const mas = new Set(hechas);
      p.desde = performance.now();
      const cuantas = visto === undefined ? p.caben : 1;
      for (; p.van < cuantas; p.van++) {
        const k = tandaQueToca(n, tanda, mas, visto);
        if (k < 0) break;
        mas.add(k);
      }
      setHechas(mas);
    });
  }, [hechas, faltan, n, tanda]);
  return { caja, falta: (i) => !hechas.has(Math.floor(i / tanda)), faltan };
}

/** Una tarjeta vacía: `forma`, sus clases (`hueco-fila`, `hueco-casilla`…); `i`, su sitio en la lista. */
export const Hueco = ({ i, forma }: { i: number; forma: string }) => (
  <i class={`hueco ${forma}`} data-hueco={i} aria-hidden="true" />
);

interface Props extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children' | 'ref'> {
  n: number;
  /** Cuántos de cada vez: que no pese en un móvil lento. */
  tanda: number;
  forma: string;
  ya?: boolean;
  /** Pinta el `i`, con su `key`. */
  children: (i: number) => VNode;
}

/** Una lista (o rejilla) cuyos hijos entran por tandas. */
export function PorTandas({ n, tanda, forma, ya, children, ...caja }: Props) {
  const tandas = useTandas<HTMLDivElement>(n, tanda, ya);
  // Los ya pintados no se rehacen al entrar otra tanda, solo cuando cambia lo que se pinta.
  const hechos = useMemo(() => new Map<number, VNode>(), [children]);
  const uno = (i: number) => {
    let v = hechos.get(i);
    if (!v) hechos.set(i, (v = children(i)));
    return v;
  };
  return (
    <div {...caja} ref={tandas.caja} aria-busy={tandas.faltan || undefined}>
      {Array.from({ length: n }, (_, i) =>
        tandas.falta(i) ? <Hueco key={`hueco-${i}`} i={i} forma={forma} /> : uno(i),
      )}
    </div>
  );
}
