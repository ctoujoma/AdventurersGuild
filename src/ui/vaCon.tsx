/**
 * «Va con» en las habilidades (Armas; elegido por el usuario): el icono del arma en todas las que
 * mejoran con una (encendido si la lleva) y una línea de texto solo en las que ya mejora la suya.
 */
import { ARMAS_DE, VA_CON, armaDe, vaCon, type ArmaId } from '../core/armas';
import { aDosManos, esEscudo } from '../core/equipar';
import type { Nodo } from '../core/arboles';
import type { Hero } from '../core/model';
import { WEAPONS } from '../world/weapons';
import { t } from '../textos';
import { armaBuf, armaNombre } from './armaVista';
import { BufferImage } from './BufferImage';

export interface VaConVista {
  con: ArmaId | 'escudo';
  da: 'cifra' | 'recarga';
  /** Si es la que lleva. */
  lleva: boolean;
}

/** Con qué va una habilidad de este héroe (la que lleva, si va con ella) o nada. */
export function vaConDe(n: Nodo, h: Hero): VaConVista | null {
  const id = n.k === 'especial' ? n.ataque : n.k === 'reaccion' ? n.respuesta : null;
  const v = id && VA_CON[id];
  if (!v) return null;
  const { arma } = armaDe(h, h.worn?.arma);
  const escudo = esEscudo(h.worn?.cuerpo) && !aDosManos(h);
  const suyas = v.con.filter((c) => c === 'escudo' || ARMAS_DE[h.cls].includes(c));
  if (!suyas.length) return null;
  const lleva = vaCon(id, arma, escudo);
  const con = suyas.find((c) => (c === 'escudo' ? escudo : c === arma)) ?? suyas[0]!;
  return { con, da: v.da, lleva };
}

export const VaConIcono = ({ con, lleva }: VaConVista) => (
  <span
    class={`va-con ${lleva ? 'is-on' : ''}`}
    role="img"
    aria-label={t('ficha.arma.va_con', { arma: armaNombre(con) })}
    title={t('ficha.arma.va_con', { arma: armaNombre(con) })}
  >
    <BufferImage buf={con === 'escudo' ? WEAPONS.escudo.img : armaBuf(con)} scale={1} />
  </span>
);

export const VaConTexto = ({ con, da, lleva }: VaConVista) => (
  <span class={`va-con-t ${lleva ? 'is-on' : ''}`}>
    {t('ficha.arma.con_tu', { lleva, arma: armaNombre(con), da })}
  </span>
);
