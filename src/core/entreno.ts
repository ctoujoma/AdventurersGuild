/**
 * El entrenamiento (con Beta; decidido con el usuario, 29 dic; `docs/encargos/tutorial-combate.md`): el
 * tutorial del combate. Tres amigos de Fausto contra tres muñecos de paja, en el prado de detrás de la
 * taberna. Va aparte de la partida: ni la lee ni la cambia. Lo que se ve, en `ui/Entreno.tsx`.
 */
import { msg } from '../textos';
import { grupoMano, peleaPrueba } from './campo';
import type { BossFight, GameState } from './model';
import { newGame } from './game';
import { AVISO_ENTRENO } from './novedades';

/** La vida de cada muñeco: que dé tiempo a todos los pasos. */
const VIDA = 210;
/** A media mañana. */
const HORA = 10;

/** La pelea del entrenamiento y una partida de mentira con los que entrenan. `vez`: al repetirlo. */
export function peleaEntreno(vez = 0): { fight: BossFight; game: GameState } {
  const heroes = grupoMano([
    { cls: 'guerrero', lvl: 6, respuesta: 'interponerse', ataque: 'tajo' },
    { cls: 'mago', lvl: 6, respuesta: 'escudo_arcano', ataque: 'bola' },
    { cls: 'clerigo', lvl: 6, respuesta: 'escudo_fe', ataque: 'curar' },
  ]);
  const game = newGame('entreno');
  game.heroes = heroes;
  const pelea = { kind: 'expedicion', heading: 'bosque', foe: 0, dist: 0, many: 4 } as const;
  const fight = peleaPrueba(pelea, heroes, null, `entreno-${vez}`);
  const setup = fight.sim!.setup;
  setup.units = setup.units
    .filter((u) => u.side === 'h' || u.foe === 'lobos')
    .map((u) => (u.side === 'h' ? u : { ...u, foe: 'muneco_paja', max: VIDA, hp: VIDA }));
  return {
    fight: {
      ...fight,
      foe: msg('peleas.entreno.muneco'),
      where: msg('peleas.entreno.donde'),
      hora: HORA,
    },
    game,
  };
}

/** Entrenado (o saltado): ya no sale solo antes de pelear (`ui/leyenda.ts`, en este navegador). */
export const LECCION_ENTRENO = 'entreno';

/**
 * Si toca entrenar antes de la pelea que se va a jugar: la primera de una partida nueva. A quien ya
 * jugaba le invita su aviso de novedades (al cerrarlo queda visto): no le salta encima.
 */
export const tocaEntreno = (s: GameState, vistas: ReadonlySet<string>): boolean =>
  !vistas.has(LECCION_ENTRENO) && !!s.seenNews?.includes(AVISO_ENTRENO);
