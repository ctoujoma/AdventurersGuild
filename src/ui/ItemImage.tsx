import type { Item, ItemIcon, Rarity } from '../core/model';
import { itemAnimates, itemFrames } from '../art/items';
import { BufferImage } from './BufferImage';
import { useShine } from './useShine';
import { idText } from '../textos';
import { armaDeObjeto, type ArmaId } from '../core/armas';
import { isBeta } from '../core/motor/beta';
import { armaBuf } from './armaVista';
import type { HiloId } from '../data/hilos';
import { LEGENDS } from '../art/legendaries';

interface Props {
  icon: ItemIcon;
  rarity?: Rarity;
  plus?: number;
  /** El nombre del objeto (los legendarios con dibujo propio). */
  name?: string;
  /** Con Beta, las que aún no tienen icono salen con el dibujo de la mano. */
  arma?: ArmaId | null;
  /** El modelo del arma: su dibujo manda sobre el del tipo. */
  hilo?: HiloId;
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
  hilo,
  scale = 2,
  label,
}: Props) {
  const frames = itemFrames(hilo ?? icon, rarity, plus, name);
  const f = useShine(itemAnimates(rarity), frames.length);
  const propio = hilo || (rarity === 4 && name && LEGENDS[name]);
  if (!propio && isBeta() && arma && SIN_ICONO.includes(arma))
    return <BufferImage buf={armaBuf(arma)} scale={scale} label={label} />;
  return <BufferImage buf={frames[f] ?? frames[0]!} scale={scale} label={label} />;
}

/** Las props de `ItemImage` sacadas de un objeto. */
export const itemProps = (
  it: Pick<Item, 'icon' | 'rarity' | 'plus' | 'name' | 'arma' | 'hilo'>,
  fallback: ItemIcon = 'espada',
) => ({
  icon: it.icon ?? fallback,
  rarity: it.rarity,
  plus: it.plus,
  name: idText(it.name),
  arma: armaDeObjeto(it),
  hilo: it.hilo,
});
