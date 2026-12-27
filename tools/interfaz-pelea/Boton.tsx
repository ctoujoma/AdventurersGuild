/**
 * El botón de cada héroe en la pelea (usuario, 27 dic): relleno del color de su especial, oscurecido
 * mientras recarga (con el arco dando la vuelta); listo, sin contorno, brilla y parpadea; al
 * elegirlo, el arco se deshace al revés y la fuerza se junta hasta que sale. Si puede
 * parar un ataque, un escudo del color de ese ataque, con borde blanco.
 */
import { FAMILY_HEX, type IconId } from '../../src/art/intenciones';
import { COLOR_ESPECIAL, type AtaqueId } from '../../src/core/clases';
import { PixIcon } from '../../src/ui/PixIcon';

export type Estado = 'is-gris' | 'is-listo' | 'is-lanza' | 'is-para';

/** El color de un especial: el de siempre, con el que los jefes deciden si lo paran; sin él, gris. */
export const colorDe = (id: string): string => {
  const c = COLOR_ESPECIAL[id as AtaqueId];
  return c ? FAMILY_HEX[c] : '#c0cbdc';
};

export function Boton({
  estado,
  icon,
  color,
  carga,
  dos,
  tarde,
}: {
  estado: Estado;
  icon: IconId;
  /** El de su especial; con `is-para`, el del ataque que para. */
  color: string;
  /** Recargando, lo que lleva; preparándolo ya (`is-lanza`), lo que le falta. */
  carga: number;
  dos?: boolean;
  tarde?: { icon: IconId; color: string; carga: number } | undefined;
}) {
  return (
    <span class={`bt ${estado}`} style={{ '--c': color, '--q': `${carga * 360}deg` }}>
      <i class="bt-aro" />
      <i class="bt-fondo" />
      <span class="bt-icono">
        <PixIcon
          id={icon}
          color={estado === 'is-gris' ? `color-mix(in srgb, ${color} 42%, #4b5570)` : '#ffffff'}
          size={22}
        />
      </span>
      {dos && estado === 'is-listo' && <em>2</em>}
      {tarde && (
        <small style={{ '--c': tarde.color, '--q': `${tarde.carga * 360}deg` }}>
          <i class="bt-aro" />
          <i class="bt-fondo" />
          <PixIcon id={tarde.icon} color={tarde.color} size={12} />
        </small>
      )}
    </span>
  );
}
