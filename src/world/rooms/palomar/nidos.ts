/**
 * Los nidos de los amigos: a cada uno, su paloma (como la haya pintado; si no, un plumaje que sale de quién
 * es, siempre el mismo) y su nido, encendido con la paloma despierta si está jugando o a oscuras y dormida si no.
 */
import { PixelBuffer } from '../../../art/pixel';
import { memo } from '../memo';
import { NIDO, RAZA_IDS, cosas, claveDe, nidoGrande, pintada, type Pluma, type Raza } from './aves';
import { vela } from './vela';
import { P } from '../../../art/palette';

/** Un número fijo por amigo. */
export function huella(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}
export const razaDe = (id: string): Raza => RAZA_IDS[huella(id) % RAZA_IDS.length]!;
/** La paloma de alguien: la que ha pintado o, si no, la que le toca. */
export const plumaDe = (id: string, paloma?: string): Pluma =>
  paloma ? pintada(paloma) : razaDe(id);

/** El hueco de madera, con su farolillo si está despierta. */
function hueco(luz: boolean): PixelBuffer {
  const b = new PixelBuffer(21, 21);
  b.rect(0, 0, 21, 21, P.oak);
  b.hline(0, 0, 21, P.tan);
  b.vline(0, 0, 21, P.clay);
  b.vline(20, 1, 20, P.rust);
  b.rect(2, 2, 17, 16, P.ebony);
  if (luz) b.blit(vela(17, 16), 2, 2);
  // La cama de paja y la repisa.
  for (let x = 3; x < 18; x++) b.vline(x, 16 + (x % 3 ? 1 : 0), 2, x % 2 ? P.amber : P.clay);
  b.hline(0, 18, 21, P.sand);
  b.hline(0, 19, 21, P.rust);
  b.hline(0, 20, 21, P.plum);
  return b;
}

const con = (raza: Pluma, luz: boolean, pose: number, carta = false) =>
  memo(`palomar:nido:${claveDe(raza)}:${luz}:${pose}:${carta}`, () => {
    const b = hueco(luz);
    b.blit(nidoGrande(raza)[pose]!, 5, 5);
    if (carta) b.blit(cosas().cartita, 11, 13);
    return b;
  });

export const nidoDe = (
  { id, paloma }: { id: string; paloma?: string },
  esta: boolean,
  carta = false,
): PixelBuffer => con(plumaDe(id, paloma), esta, esta ? NIDO.frente : NIDO.duerme, carta);

/** Un nido sin nadie; con `migas`, el de la paloma del tío. */
export const nidoVacio = (migas = false): PixelBuffer =>
  migas ? con('migas', true, NIDO.der) : memo('palomar:nido:vacio', () => hueco(false));
