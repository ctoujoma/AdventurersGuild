// Dónde está cada cosa: el juego, la carpeta de trabajo (OBRA) y las partidas guardadas (PARTIDAS).
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** El código del juego que se filma: este mismo repo. */
export const JUEGO = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

function falta(que) {
  console.error(`${que} Ver tools/trailer/README.md`);
  process.exit(1);
}
/** Una ruta de la carpeta de trabajo: tomas, rótulos, sonido y vídeos (decenas de gigas, fuera del repo). */
export function obra(...partes) {
  if (!process.env.OBRA) falta('Falta OBRA: la carpeta de trabajo, fuera del repo.');
  return join(resolve(process.env.OBRA), ...partes);
}
/** Lo mismo, creando la carpeta. */
export function carpeta(...partes) {
  const d = obra(...partes);
  mkdirSync(d, { recursive: true });
  return d;
}
/** Una partida guardada: «nueva» (la hace partida-nueva.ts) o el nombre de una de PARTIDAS («dia-303», «dia-585»). */
export function partida(nombre) {
  const f =
    nombre === 'nueva'
      ? obra('partidas', 'nueva.json')
      : join(resolve(process.env.PARTIDAS ?? '.'), `${nombre}.json`);
  if (!existsSync(f)) falta(`No está la partida ${f}.`);
  return f;
}
