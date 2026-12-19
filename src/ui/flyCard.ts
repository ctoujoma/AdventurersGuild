/**
 * La tarjetita que vuela al cajón: la sala se encoge, de su sitio en la escena al cajón del pie
 * del modo obras (o al pie, si el cajón aún no está). Solo DOM: un recuadro con el nombre que se
 * anima y se quita solo.
 */
export function flyToStash(from: { x: number; y: number; w: number; h: number }, name: string) {
  const to = document
    .querySelector('.works-stash, .works-foot, .works-place')
    ?.getBoundingClientRect();
  const card = document.createElement('div');
  card.className = 'fly-card';
  card.textContent = name;
  card.setAttribute('aria-hidden', 'true');
  document.body.appendChild(card);
  const end = to
    ? { x: to.left + 12, y: to.top + 4, w: 96, h: 28 }
    : { x: innerWidth / 2 - 48, y: innerHeight - 60, w: 96, h: 28 };
  const box = (r: { x: number; y: number; w: number; h: number }) => ({
    left: `${r.x}px`,
    top: `${r.y}px`,
    width: `${r.w}px`,
    height: `${r.h}px`,
  });
  // Primero se encoge en su sitio y luego vuela, con un poco de arco.
  const mid = { x: from.x + from.w / 2 - 48, y: from.y + from.h / 2 - 14, w: 96, h: 28 };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const anim = card.animate(
    reduce
      ? [box(end), box(end)]
      : [
          { ...box(from), opacity: 0.85, offset: 0 },
          { ...box(mid), opacity: 1, offset: 0.35 },
          { ...box({ ...mid, y: mid.y - 24 }), offset: 0.5 },
          { ...box(end), opacity: 1, offset: 1 },
        ],
    { duration: reduce ? 200 : 650, easing: 'ease-in-out', fill: 'forwards' },
  );
  anim.onfinish = () => card.remove();
  anim.oncancel = () => card.remove();
}
