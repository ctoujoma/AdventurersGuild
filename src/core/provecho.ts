/**
 * A quién le va mejor cada pieza (Beta; usuario, 24 dic): lo que gana un héroe en la pelea si se la
 * pone, por su papel (la misma cuenta que el consejo del arcón, `valorPapel`), y si es un arma que
 * mejora una habilidad que ya lleva («va con»). Se usa al equipar y al dar una pieza del arcón.
 */
import { armaDeObjeto, type VA_CON } from './armas';
import { sueltaEscudo } from './equipar';
import type { FichaCtx } from './ficha';
import { PAPEL, fichaVisible, valorPapel } from './fichaVista';
import { slotOf, type Gear } from './gear';
import type { Hero, Item } from './model';
import type { ClassId } from './party';

/**
 * Lo que pesa la Mente (habilidades y curas) frente al golpe, por clase. Medido el 24 dic: tríos al
 * azar en peleas justas (2500 por clase), un 30 % más de una cosa o de la otra, y cuánto suben las
 * victorias. Al clérigo, curar más le vale el doble que pegar más.
 */
export const MENTE: Record<ClassId, number> = {
  guerrero: 0.5,
  picaro: 0.75,
  mago: 0.6,
  clerigo: 2,
  explorador: 0.35,
};

export interface Provecho {
  /** Lo que gana (0,24 = un 24 % más; negativo, pierde). */
  gana: number;
  /** Las habilidades que lleva y mejoran con ella, si es un arma. */
  va: (keyof typeof VA_CON)[];
}

export function provecho(h: Hero, it: Item, ctx: FichaCtx = {}): Provecho {
  const slot = slotOf(it);
  if (!slot) return { gana: 0, va: [] };
  const con: Gear = { ...h.worn, [slot]: it };
  if (sueltaEscudo(h, it)) delete con.cuerpo;
  const antes = fichaVisible(h, h.worn, ctx);
  const luego = fichaVisible(h, con, ctx);
  const mente = (luego.mind / antes.mind) ** (MENTE[h.cls] * (1 - PAPEL[h.cls]));
  return {
    gana: (valorPapel(h, con, ctx) / valorPapel(h, h.worn, ctx)) * mente - 1,
    va: armaDeObjeto(it) ? luego.conArma : [],
  };
}

/** El que más gana (su sitio en la lista), si alguno mejora al menos un 1 %; si no, -1. */
export function elMejor(xs: readonly (Provecho | undefined)[]): number {
  let best = -1;
  xs.forEach((x, i) => {
    if (x && x.gana >= 0.01 && x.gana > (xs[best]?.gana ?? 0)) best = i;
  });
  return best;
}
