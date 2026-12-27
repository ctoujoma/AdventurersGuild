/** El botón de cada héroe en la pelea, en los estilos que se comparan (27 dic). */
import { INK, type IconId } from '../../src/art/intenciones';
import type { HeroLook } from '../../src/art/heroes/look';
import { PixIcon } from '../../src/ui/PixIcon';
import { Portrait } from '../../src/ui/Portrait';

export type Estilo = 'plata' | 'oscuro' | 'cara' | 'suelto' | 'oro';
export type Estado = 'is-gris' | 'is-listo' | 'is-para';

export const ESTILOS: { id: Estilo; nombre: string; que: string }[] = [
  { id: 'plata', nombre: 'Plata', que: 'Como el dorado, pero en blanco plata' },
  {
    id: 'oscuro',
    nombre: 'Oscuro',
    que: 'Siempre oscuro: al estar listo se encienden icono y borde',
  },
  { id: 'cara', nombre: 'Cara', que: 'La cara del héroe; el icono, en la esquina' },
  { id: 'suelto', nombre: 'Suelto', que: 'Solo el icono, sin botón detrás' },
  { id: 'oro', nombre: 'Dorado', que: 'El de antes' },
];
/** El color de «listo» en cada estilo. */
export const LISTO: Record<Estilo, string> = {
  plata: '#c0cbdc',
  oscuro: '#ffffff',
  cara: '#ffffff',
  suelto: '#ffffff',
  oro: '#feae34',
};
const icono = (e: Estilo, st: Estado, color: string): string =>
  st === 'is-gris'
    ? '#8b9bb4'
    : e === 'suelto'
      ? st === 'is-para'
        ? color
        : '#ffffff'
      : e === 'oscuro'
        ? '#ffffff'
        : INK;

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
  /** El del ataque que para (con `is-para`). */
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
        '--c': estado === 'is-para' ? color : LISTO[estilo],
        '--q': `${carga * 360}deg`,
        '--p': `${carga * 100}%`,
      }}
    >
      <i class="bt-aro" />
      <i class="bt-fondo">{cara && look && <Portrait look={look} scale={1} alive={false} />}</i>
      <span class="bt-icono">
        <PixIcon
          id={icon}
          color={cara && estado === 'is-listo' ? '#ffffff' : icono(estilo, estado, color)}
          size={cara ? 16 : estilo === 'suelto' ? 30 : 22}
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
