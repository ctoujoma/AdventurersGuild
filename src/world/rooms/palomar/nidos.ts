/**
 * Los nidos de los amigos: a cada uno, su paloma (como la haya pintado; si no, un plumaje que sale de quién
 * es, siempre el mismo) y su nido, encendido con la paloma despierta si está jugando o a oscuras y dormida si no.
 */
import { PixelBuffer } from '../../../art/pixel';
import { memo } from '../memo';
import { NIDO, RAZA_IDS, claveDe, nidoGrande, pintada, type Pluma, type Raza } from './aves';
import { CANDIL } from './estancias';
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

/** El hueco de madera, con su candil si está despierta. */
function hueco(luz: boolean): PixelBuffer {
  const b = new PixelBuffer(21, 21);
  b.rect(0, 0, 21, 21, P.oak);
  b.hline(0, 0, 21, P.tan);
  b.vline(0, 0, 21, P.clay);
  b.vline(20, 1, 20, P.rust);
  b.rect(2, 2, 17, 16, P.ebony);
  if (luz)
    for (let y = 0; y < 16; y++) {
      const borde = y === 0 ? 1 : 0;
      b.hline(2 + borde, 2 + y, 17 - 2 * borde, CANDIL[Math.floor(y / 2)]!);
    }
  // La cama de paja y la repisa.
  for (let x = 3; x < 18; x++) b.vline(x, 16 + (x % 3 ? 1 : 0), 2, x % 2 ? P.amber : P.clay);
  b.hline(0, 18, 21, P.sand);
  b.hline(0, 19, 21, P.rust);
  b.hline(0, 20, 21, P.plum);
  return b;
}

const con = (raza: Pluma, luz: boolean, pose: number) =>
  memo(`palomar:nido:${claveDe(raza)}:${luz}:${pose}`, () => {
    const b = hueco(luz);
    b.blit(nidoGrande(raza)[pose]!, 5, 5);
    return b;
  });

export const nidoDe = (
  { id, paloma }: { id: string; paloma?: string },
  esta: boolean,
): PixelBuffer => con(plumaDe(id, paloma), esta, esta ? NIDO.frente : NIDO.duerme);

/** Un nido sin nadie; con `migas`, el de la paloma del tío. */
export const nidoVacio = (migas = false): PixelBuffer =>
  migas ? con('migas', true, NIDO.der) : memo('palomar:nido:vacio', () => hueco(false));
