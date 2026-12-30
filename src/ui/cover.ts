import type { Cover } from '../world/rooms/RoomScene';

/**
 * Lo que tapa la escena: los paneles (menos el mapa, que la tapa entera), las fichas en hoja y la
 * barra de las obras. Las ventanas flotantes (`Ventanas.tsx`) no cuentan: dejan la escena en medio.
 */
export const SHEETS = '.panel:not(.panel-full, .ventana), .card-backdrop.as-sheet > *, .worksbar';

/**
 * El recuadro de `el` dentro de `root` según la maqueta, sin las transformaciones (así vale
 * también mientras el panel sube con su animación).
 */
function boxIn(el: HTMLElement, root: HTMLElement) {
  let x = 0;
  let y = 0;
  let n: HTMLElement | null = el;
  while (n && n !== root) {
    x += n.offsetLeft;
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return n === root ? { x, y, w: el.offsetWidth, h: el.offsetHeight } : null;
}

/**
 * Lo que tapan los paneles y fichas abiertos de la escena (`stage`): por abajo (en vertical, una
 * hoja que sube) o por la derecha (en horizontal, una columna a un lado).
 */
export function coverOf(stage: HTMLElement): Cover {
  const W = stage.clientWidth;
  const H = stage.clientHeight;
  let right = 0;
  let bottom = 0;
  // El mapa y la expedición en grande tapan todo.
  let todo = !!stage.querySelector('.panel-full, .exp-big');
  const works = !!stage.querySelector('.worksbar');
  for (const el of stage.querySelectorAll<HTMLElement>(SHEETS)) {
    const b = boxIn(el, stage);
    if (!b || !b.w || !b.h) continue;
    // La barra de obras va siempre abajo: centrada con `transform` (que aquí no cuenta), una de más
    // de media pantalla parecía una columna a la derecha y la vista se iba a un lado.
    const side = !el.classList.contains('worksbar') && b.w < W * 0.7 && b.x + b.w >= W - 2;
    if (side) right = Math.max(right, W - b.x);
    else {
      bottom = Math.max(bottom, H - b.y);
      // De lado a lado y casi hasta arriba (en una tableta queda escena a los lados).
      todo ||= b.w >= W - 2 && H - b.y >= H * 0.97;
    }
  }
  return {
    right: Math.max(0, Math.round(right)),
    bottom: Math.max(0, Math.round(bottom)),
    works,
    ...(todo && { todo }),
  };
}
