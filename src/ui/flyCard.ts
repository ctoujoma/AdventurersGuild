/**
 * La tarjetita que vuela al cajón: la sala se encoge en su miniatura, de su sitio en la escena a
 * la pestaña del cajón (en un lateral; si no está, al pie del modo obras). Solo DOM: un recuadro
 * que se anima y se quita solo.
 */
export function flyToStash(
  from: { x: number; y: number; w: number; h: number },
  name: string,
  thumb?: string,
) {
  // Por orden: la pestaña del cajón, su hueco (al soltar ahí) y, si no, el pie.
  const to = ['.works-drawer-tab', '.works-drawer-drop', '.works-foot', '.works-place']
    .map((q) => document.querySelector(q))
    .find(Boolean)
    ?.getBoundingClientRect();
  const card = document.createElement('div');
  card.className = 'fly-card';
  card.setAttribute('aria-hidden', 'true');
  if (thumb) {
    const img = document.createElement('img');
    img.src = thumb;
    img.alt = '';
    card.appendChild(img);
  } else card.textContent = name;
  document.body.appendChild(card);
  const W = thumb ? 88 : 96;
  const H = thumb ? 72 : 28;
  const end = to
    ? { x: to.left + to.width / 2 - W / 4, y: to.top + to.height / 2 - H / 4, w: W / 2, h: H / 2 }
    : { x: innerWidth / 2 - W / 2, y: innerHeight - 60, w: W, h: H };
  // Todo con `transform` y `opacity`: así la mueve la gráfica y no se para aunque el juego esté
  // rehaciendo la escena (con `left` o `width` no se veía volar en el móvil).
  Object.assign(card.style, { left: '0', top: '0', width: `${W}px`, height: `${H}px` });
  const box = (r: { x: number; y: number; w: number; h: number }) => ({
    transform: `translate(${r.x}px, ${r.y}px) scale(${r.w / W}, ${r.h / H})`,
  });
  // Primero se encoge en su sitio y luego vuela, con un poco de arco, y se mete en la pestaña.
  const mid = { x: from.x + from.w / 2 - W / 2, y: from.y + from.h / 2 - H / 2, w: W, h: H };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const anim = card.animate(
    reduce
      ? [box(end), box(end)]
      : [
          { ...box(from), opacity: 0.85, offset: 0 },
          { ...box(mid), opacity: 1, offset: 0.3 },
          { ...box({ ...mid, y: mid.y - 28 }), offset: 0.45 },
          { ...box(end), opacity: 0.6, offset: 1 },
        ],
    { duration: reduce ? 200 : 750, easing: 'ease-in-out', fill: 'forwards' },
  );
  anim.onfinish = () => card.remove();
  anim.oncancel = () => card.remove();
}
