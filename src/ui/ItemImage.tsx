import type { Item, ItemIcon, Rarity } from '../core/model';
import { itemAnimates, itemFrames } from '../art/items';
import { BufferImage } from './BufferImage';
import { useShine } from './useShine';
import { idText } from '../textos';
import { armaDeObjeto, type ArmaId } from '../core/armas';
import { isBeta } from '../core/motor/beta';
import { armaBuf } from './armaVista';

interface Props {
  icon: ItemIcon;
  rarity?: Rarity;
  plus?: number;
  /** El nombre del objeto (los legendarios con dibujo propio). */
  name?: string;
  /** Con Beta, un báculo (sin icono propio aún) sale con el de la mano. */
  arma?: ArmaId | null;
  scale?: number;
  label?: string;
}

/** El icono de un objeto; los épicos y legendarios brillan de vez en cuando. */
export function ItemImage({ icon, rarity = 0, plus = 0, name, arma, scale = 2, label }: Props) {
  const frames = itemFrames(icon, rarity, plus, name);
  const f = useShine(itemAnimates(rarity), frames.length);
  if (isBeta() && arma === 'baculo')
    return <BufferImage buf={armaBuf('baculo')} scale={scale} label={label} />;
  return <BufferImage buf={frames[f] ?? frames[0]!} scale={scale} label={label} />;
}

/** Las props de `ItemImage` sacadas de un objeto. */
export const itemProps = (
  it: Pick<Item, 'icon' | 'rarity' | 'plus' | 'name' | 'arma'>,
  fallback: ItemIcon = 'espada',
) => ({
  icon: it.icon ?? fallback,
  rarity: it.rarity,
  plus: it.plus,
  name: idText(it.name),
  arma: armaDeObjeto(it),
});
