import type { Item, ItemIcon, Rarity } from '../core/model';
import { itemAnimates, itemFrames, type Dibujo } from '../art/items';
import { PIEZA_GRIDS, type PiezaDibujo } from '../art/piezaGrids';
import { BufferImage } from './BufferImage';
import { useShine } from './useShine';
import { idText } from '../textos';
import { armaDeObjeto, type ArmaId } from '../core/armas';
import { isBeta } from '../core/motor/beta';
import { armaBuf } from './armaVista';
import { LEGENDS } from '../art/legendaries';

interface Props {
  icon: ItemIcon;
  rarity?: Rarity;
  plus?: number;
  /** El nombre del objeto (los legendarios con dibujo propio). */
  name?: string;
  /** Con Beta, las que aún no tienen icono salen con el dibujo de la mano. */
  arma?: ArmaId | null;
  /** El dibujo de su modelo: manda sobre el del tipo (`modeloDe`). */
  modelo?: Dibujo;
  scale?: number;
  label?: string;
}

/** Las armas que aún no tienen icono propio (`docs/encargos/arte-armas.md`). */
const SIN_ICONO: readonly ArmaId[] = ['punal', 'maza', 'arco', 'baculo'];

/** El icono de un objeto; los épicos y legendarios brillan de vez en cuando. */
export function ItemImage({
  icon,
  rarity = 0,
  plus = 0,
  name,
  arma,
  modelo,
  scale = 2,
  label,
}: Props) {
  const frames = itemFrames(modelo ?? icon, rarity, plus, name);
  const f = useShine(itemAnimates(rarity), frames.length);
  const propio = modelo || (rarity === 4 && name && LEGENDS[name]);
  if (!propio && isBeta() && arma && SIN_ICONO.includes(arma))
    return <BufferImage buf={armaBuf(arma)} scale={scale} label={label} />;
  return <BufferImage buf={frames[f] ?? frames[0]!} scale={scale} label={label} />;
}

/** El dibujo del modelo de un objeto (los primeros modelos llevan el de su tipo de siempre). */
export const modeloDe = (it: Pick<Item, 'hilo' | 'pieza'>): Dibujo | undefined =>
  it.hilo ?? (it.pieza && it.pieza in PIEZA_GRIDS ? (it.pieza as PiezaDibujo) : undefined);

/** Las props de `ItemImage` sacadas de un objeto. */
export const itemProps = (
  it: Pick<Item, 'icon' | 'rarity' | 'plus' | 'name' | 'arma' | 'hilo' | 'pieza'>,
  fallback: ItemIcon = 'espada',
) => ({
  icon: it.icon ?? fallback,
  rarity: it.rarity,
  plus: it.plus,
  name: idText(it.name),
  arma: armaDeObjeto(it),
  modelo: modeloDe(it),
});
