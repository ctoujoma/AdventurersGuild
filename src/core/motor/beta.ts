/**
 * Interruptor «Beta» del combate nuevo (decisión del usuario, 7 de diciembre). Mientras dura el
 * rework (F1–F4), el juego publicado es el mismo para todos: con Beta apagada (lo normal) se juega
 * el combate de siempre (motor v1 y la pantalla de pelea de antes); encendida, el nuevo (motor en
 * uso, `ENGINE`, y la cara nueva). Se enciende con el botón de la esquina del título y se guarda en
 * los ajustes de este navegador (`Settings.beta`); `ui/App.tsx` lo pasa aquí al arrancar y al
 * cambiar.
 *
 * Toda pelea nueva se monta con `engineNuevo()` (la versión queda apuntada en la pelea, así que
 * repetirla da lo mismo aunque luego se cambie el interruptor). Las piezas de interfaz nuevas del
 * combate preguntan `isBeta()`. Al cerrar el rework se quita el interruptor y lo viejo.
 */
import { ENGINE } from './version';

let beta = false;

/** Enciende o apaga el combate nuevo (desde los ajustes). */
export function setBeta(on: boolean): void {
  beta = on;
}

/** ¿Está encendido el combate nuevo? */
export function isBeta(): boolean {
  return beta;
}

/** La versión del motor con que se montan las peleas nuevas: la en uso con Beta; si no, la 1. */
export function engineNuevo(): number {
  return beta ? ENGINE : 1;
}
