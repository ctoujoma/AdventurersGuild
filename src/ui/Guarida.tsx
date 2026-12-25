import { BOSSES } from '../data/bosses';
import type { GameState } from '../core/model';
import { visitable, type Guarida } from '../core/guaridas';
import { t } from '../textos';

/** La boca de la cueva: k contorno, g piedra, d piedra en sombra, o los ojos. */
const DIBUJO = [
  '....kkkkk....',
  '..kkgggggkk..',
  '.kgggggggggk.',
  '.kggkkkkkggk.',
  'kggkkkkkkkggk',
  'kggkkokokkggk',
  'kggkkkkkkkggk',
  'kgdkkkkkkkdgk',
  'kddkkkkkkkddk',
  'kkkkkkkkkkkkk',
];

/** La marca de una guarida: roja con ojos si el jefe está; gris si descansa. */
export function Cueva({ despierta, size = 26 }: { despierta: boolean; size?: number }) {
  return (
    <svg
      class={`cueva ${despierta ? '' : 'duerme'}`}
      viewBox="0 0 13 10"
      width={size}
      height={(size * 10) / 13}
      shape-rendering="crispEdges"
      aria-hidden="true"
    >
      {DIBUJO.flatMap((fila, y) =>
        [...fila].map((c, x) =>
          c === '.' ? null : (
            <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" class={`c-${c}`} />
          ),
        ),
      )}
    </svg>
  );
}

export const guaridaNombre = (g: Guarida) =>
  t('paneles.map.guarida', { jefe: BOSSES[g.boss].short });

/** Si está, si descansa o si ya va alguien. */
export function guaridaEstado(game: GameState, g: Guarida): string {
  if (g.faltan > 0)
    return t('paneles.map.guarida_descansa', { hace: g.hace ?? 0, faltan: g.faltan });
  return t(visitable(game, g.id) ? 'paneles.map.guarida_vuelto' : 'paneles.map.guarida_en_camino');
}

/** Lo de la guarida en la ficha de su lugar. */
export function GuaridaFicha({
  game,
  g,
  onVisita,
}: {
  game: GameState;
  g: Guarida;
  onVisita: (id: string) => void;
}) {
  const lista = visitable(game, g.id);
  return (
    <div class="mc-guarida">
      <Cueva despierta={lista} size={39} />
      <span>
        <b>{guaridaNombre(g)}</b>
        <span class="row-sub">{guaridaEstado(game, g)}</span>
      </span>
      {lista && (
        <button class="btn btn-gold" onClick={() => onVisita(g.id)}>
          {t('paneles.map.guarida_visita')}
        </button>
      )}
    </div>
  );
}
