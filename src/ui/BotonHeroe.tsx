/**
 * El botón de un héroe en la pelea (usuario, 27 dic): relleno del color de su especial, oscurecido
 * mientras recarga (con el arco dando la vuelta); listo, sin contorno, brilla y parpadea; al
 * elegirlo, el arco se deshace al revés y la fuerza se junta hasta que sale. Si puede parar un
 * ataque, un escudo del color de ese ataque, con borde blanco. Estilos: `.bt` en `styles.css`.
 */
import { FAMILY_HEX, type IconId } from '../art/intenciones';
import { COLOR_ESPECIAL, type AtaqueId } from '../core/clases';
import { t } from '../textos';
import { PixIcon } from './PixIcon';

export type EstadoBoton = 'is-gris' | 'is-listo' | 'is-lanza' | 'is-para';

/** El color de un especial: aquel con el que los jefes deciden si lo paran; sin él, gris. */
export const colorEspecial = (id: string): string => {
  const c = COLOR_ESPECIAL[id as AtaqueId];
  return c ? FAMILY_HEX[c] : '#c0cbdc';
};

const vuelta = (q: number) => `${Math.round(Math.max(0, Math.min(1, q)) * 360)}deg`;

export function BotonHeroe({
  estado,
  icon,
  color,
  carga,
  dos,
  cola,
  critico,
  tarde,
}: {
  estado: EstadoBoton;
  icon: IconId;
  /** El de su especial; con `is-para`, el del ataque que para. */
  color: string;
  /** Recargando, lo que lleva; preparándolo ya (`is-lanza`), lo que le falta. */
  carga: number;
  /** Lleva otro especial listo. */
  dos?: boolean;
  /** En cola: sale solo en cuanto se pueda. */
  cola?: boolean;
  /** Tiene el contraataque: su próximo especial entra crítico. */
  critico?: boolean;
  /** La reacción que pararía el ataque, si aún recarga. */
  tarde?: { icon: IconId; color: string; carga: number } | undefined;
}) {
  const chapa = cola
    ? t('peleas.cola.marca')
    : critico
      ? t('peleas.intencion.critico')
      : dos && estado === 'is-listo'
        ? '2'
        : '';
  return (
    <span class={`bt ${estado}`} style={{ '--c': color, '--q': vuelta(carga) }}>
      <i class="bt-aro" />
      <i class="bt-fondo" />
      <span class="bt-icono">
        <PixIcon id={icon} color={estado === 'is-gris' ? 'var(--apagado)' : '#ffffff'} size={22} />
      </span>
      {chapa && <em>{chapa}</em>}
      {tarde && (
        <small style={{ '--c': tarde.color, '--q': vuelta(tarde.carga) }}>
          <i class="bt-aro" />
          <i class="bt-fondo" />
          <PixIcon id={tarde.icon} color={tarde.color} size={12} />
        </small>
      )}
    </span>
  );
}
