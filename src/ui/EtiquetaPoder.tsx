import { t } from '../textos';
import { help } from './HoldHelp';
import { colorPoder } from './poderTono';

/** El Poder de un héroe (o de un equipo de `cuantos`: el color, por su media), en su etiqueta. */
export function EtiquetaPoder({
  n,
  cuantos = 1,
  solo,
}: {
  n: number;
  cuantos?: number;
  /** Solo el número, sin la palabra (donde va delante de un nombre). */
  solo?: boolean;
}) {
  const { alto, parte, oscura } = colorPoder(n / Math.max(1, cuantos));
  return (
    <span
      class={`poder-tag ${alto ? 'is-alto' : ''} ${oscura ? 'is-clara' : ''}`}
      style={{ '--parte': parte }}
      {...help(t('ficha.poder.ayuda'))}
    >
      {solo ? n : t('ficha.poder.valor', { n })}
    </span>
  );
}
