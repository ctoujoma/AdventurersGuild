/**
 * Límite de fotogramas de las escenas (la taberna y las peleas): en una pantalla de 120 Hz se
 * pintaban 120 por segundo, el doble de trabajo y de batería. Se elige en Ajustes › Rendimiento.
 */
let cap = 60;

export function setFpsCap(fps: number): void {
  cap = fps;
}
export const fpsCap = (): number => cap;

/**
 * Para un bucle de `requestAnimationFrame`: dice si en este (`now`, en ms) toca pintar. De media
 * salen los del límite, y nunca más que los de la pantalla.
 */
export function frameGate(): (now: number) => boolean {
  let next = 0;
  return (now) => {
    // Algo menos de lo justo: los fotogramas no llegan clavados y se perdería uno de cada tantos.
    const step = 1000 / cap - 0.6;
    if (now < next && next - now < 1000) return false;
    // Lo que se pasa de la cuenta se descuenta del siguiente, sin dejar que vayan dos seguidos.
    next = Math.max(next + step, now + step * 0.62);
    return true;
  };
}
