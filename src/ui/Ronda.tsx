/**
 * En la hoja de un amigo, mandar una ronda a su taberna (`docs/palomar.md`): un barril de la bodega para que
 * su gente beba a la salud de quien lo manda. Lo que llega se sirve en la cesta (`Envios.tsx`).
 */
import { RONDA_JARRAS, RONDA_MORAL } from '../core/balance';
import type { GameState } from '../core/model';
import { hayRonda } from '../core/visita';
import { amigos, type Amigo } from '../platform/amigos';
import { visitas } from '../platform/visitas';
import { t } from '../textos';
import { cosas } from '../world/rooms/palomar/aves';
import { memo } from '../world/rooms/memo';
import { BufferImage } from './BufferImage';
import { useVisitas } from './Visita';

export function Ronda({ game, amigo: a }: { game: GameState; amigo: Amigo }) {
  useVisitas();
  const why = !amigos.conVisitas
    ? t('visitas.hoja.sin_red')
    : !visitas.tocaRonda(a.id)
      ? t('visitas.ronda.hoy')
      : !hayRonda(game)
        ? t('visitas.ronda.sin_jarras', { n: RONDA_JARRAS, hay: Math.floor(game.beer) })
        : '';
  return (
    <section class="palomar-bloque">
      <h3>{t('visitas.ronda.titulo')}</h3>
      <div class="palomar-lado">
        <BufferImage buf={memo('palomar:barril', () => cosas().barril)} scale={3} />
        <small>{why || t('visitas.ronda.que', { n: RONDA_JARRAS, moral: RONDA_MORAL })}</small>
        <button
          class="btn btn-wood"
          disabled={!!why || !!visitas.mandando}
          onClick={() => visitas.ronda(a.id)}
        >
          {t('visitas.ronda.boton')}
        </button>
      </div>
    </section>
  );
}
