/** El botón de cada héroe en la pelea, en los estilos que se comparan (27 dic). */
import { COLOR_ESPECIAL, type AtaqueId } from '../../src/core/clases';
import { FAMILY_HEX, type IconId } from '../../src/art/intenciones';
import type { HeroLook } from '../../src/art/heroes/look';
import { PixIcon } from '../../src/ui/PixIcon';
import { Portrait } from '../../src/ui/Portrait';

export type Estilo = 'color' | 'oscuro' | 'cara' | 'suelto';
export type Estado = 'is-gris' | 'is-listo' | 'is-para';

export const ESTILOS: { id: Estilo; nombre: string; que: string }[] = [
  { id: 'color', nombre: 'Relleno', que: 'Listo, se llena de su color' },
  { id: 'oscuro', nombre: 'Oscuro', que: 'Listo, se encienden icono y borde de su color' },
  { id: 'cara', nombre: 'Cara', que: 'La cara del héroe, con el borde del color del especial' },
  { id: 'suelto', nombre: 'Suelto', que: 'Solo el icono, de su color' },
];
/** Un color, apagado: el del especial que aún recarga. */
const apagado = (c: string) => `color-mix(in srgb, ${c} 42%, #4b5570)`;

/** El color de un especial: el de siempre, con el que los jefes deciden si lo paran; sin él, gris. */
export const colorDe = (id: string): string => {
  const c = COLOR_ESPECIAL[id as AtaqueId];
  return c ? FAMILY_HEX[c] : '#c0cbdc';
};

export function Boton({
  estilo,
  estado,
  icon,
  color,
  carga,
  dos,
  look,
  tarde,
}: {
  estilo: Estilo;
  estado: Estado;
  icon: IconId;
  /** El de su especial; con `is-para`, el del ataque que para. */
  color: string;
  carga: number;
  dos?: boolean;
  look?: HeroLook | undefined;
  tarde?: { icon: IconId; color: string; carga: number } | undefined;
}) {
  const cara = estilo === 'cara' && estado !== 'is-para';
  return (
    <span
      class={`bt bt-${estilo} ${estado}`}
      style={{
        '--c': color,
        '--q': `${carga * 360}deg`,
        '--p': `${carga * 100}%`,
      }}
    >
      <i class="bt-aro" />
      <i class="bt-fondo">{cara && look && <Portrait look={look} scale={1} alive={false} />}</i>
      <span class="bt-icono">
        <PixIcon
          id={icon}
          color={
            estado === 'is-gris'
              ? apagado(color)
              : estado === 'is-para' || estilo === 'color'
                ? '#ffffff'
                : color
          }
          size={cara ? 16 : estilo === 'suelto' && estado !== 'is-para' ? 30 : 22}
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
