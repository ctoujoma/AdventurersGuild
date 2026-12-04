/**
 * F4: las marcas que flotan sobre una sala (incidente, mensajero, rumor, recoger, taller) no se
 * salen de la escena. Si su sala no se ve, se quedan pegadas al borde con una flecha hacia ella
 * (`data-edge`: izq, der, arriba o abajo); al tocarlas así, la cámara va a la sala.
 */
/** Lo que se deja libre hasta el borde: cabe la flecha (14 px) y algo de aire. */
const M = 18;

/** Pone la marca en (x, y) de la escena y, si se sale, la mete dentro y dice hacia dónde queda. */
export function placeMark(el: HTMLElement, x: number, y: number): void {
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  const parent = el.offsetParent as HTMLElement | null;
  if (!parent) return;
  const b = parent.getBoundingClientRect();
  // Lo que tapa la escena por abajo (la barra del día, el consejo): la marca se queda encima.
  let bottom = b.bottom;
  for (const c of parent.querySelectorAll<HTMLElement>(':scope > :is(.daybar, .next-step)')) {
    const cr = c.getBoundingClientRect();
    if (cr.height && cr.top > b.top + b.height / 2) bottom = Math.min(bottom, cr.top);
  }
  const box = { left: b.left, right: b.right, top: b.top, bottom };
  const r = el.getBoundingClientRect();
  let dx = 0;
  let dy = 0;
  if (r.left < box.left + M) dx = box.left + M - r.left;
  else if (r.right > box.right - M) dx = box.right - M - r.right;
  if (r.top < box.top + M) dy = box.top + M - r.top;
  else if (r.bottom > box.bottom - M) dy = box.bottom - M - r.bottom;
  if (dx || dy) {
    el.style.left = `${x + dx}px`;
    el.style.top = `${y + dy}px`;
  }
  // Flecha (y tocar lleva allí) solo si lo suyo queda fuera de la vista, no por rozar el borde.
  const ax = b.left + x;
  const ay = b.top + y;
  const out = ax < box.left || ax > box.right || ay < box.top || ay > box.bottom;
  const edge = !out
    ? ''
    : Math.abs(dx) >= Math.abs(dy)
      ? dx > 0
        ? 'izq'
        : 'der'
      : dy > 0
        ? 'arriba'
        : 'abajo';
  if ((el.dataset.edge ?? '') !== edge) el.dataset.edge = edge;
}

/** ¿Está pegada al borde (su sala no se ve)? Entonces tocarla lleva la cámara allí. */
export const atEdge = (el: Element | null | undefined): boolean =>
  !!(el as HTMLElement | null)?.dataset?.edge;
