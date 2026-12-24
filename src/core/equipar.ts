/**
 * Ponerse y quitarse el equipo con las armas nuevas («Armas» en `docs/combate-rumbo.md`; solo con
 * Beta). Cada clase lleva las suyas; con un arma de dos manos no hay escudo, y al ponérsela el
 * escudo vuelve al arcón. El arma de serie no es un objeto: quitarla deja al héroe a puñetazos
 * (`sinArma`) y se la puede volver a poner cuando quiera.
 */
import { ARMAS, armaDe, leVale, type ConArma } from './armas';
import { isBeta } from './motor/beta';
import { slotOf, type Gear } from './gear';
import type { GameState, Hero, Item } from './model';

type Quien = ConArma & { worn?: Gear };

export const esEscudo = (it: Pick<Item, 'icon'> | undefined): boolean => it?.icon === 'escudo';

/** Si pelea a dos manos con eso puesto (también con la suya, si es un báculo o un arco). */
export const aDosManos = (h: Quien, worn: Gear | undefined = h.worn): boolean =>
  !!ARMAS[armaDe(h, worn?.arma).arma].dos;

/** A puñetazos: le han quitado la suya y no lleva otra (solo con Beta). */
export const sinArma = (h: Quien): boolean => isBeta() && armaDe(h, h.worn?.arma).arma === 'punos';

/** Por qué no se puede poner esa pieza: no es de su clase o no le queda mano para el escudo. */
export function noPuede(h: Quien, it: Item): 'clase' | 'manos' | null {
  if (!isBeta()) return null;
  if (!leVale(h.cls, it)) return 'clase';
  return esEscudo(it) && aDosManos(h) ? 'manos' : null;
}

/** El escudo que tendría que soltar si se pusiera esa pieza (el aviso de antes de cambiar). */
export function sueltaEscudo(h: Quien, it: Item): Item | null {
  if (!isBeta() || slotOf(it) !== 'arma') return null;
  const c = h.worn?.cuerpo;
  return c && esEscudo(c) && aDosManos(h, { ...h.worn, arma: it }) ? c : null;
}

/** Si lleva escudo sin mano libre, lo devuelve al arcón (cambia `s`). */
export function manosLibres(s: GameState, h: Hero): void {
  const c = h.worn?.cuerpo;
  if (!isBeta() || !c || !esEscudo(c) || !aDosManos(h)) return;
  s.inventory.push(c);
  delete h.worn!.cuerpo;
  if (!Object.keys(h.worn!).length) delete h.worn;
}

/** Lo que llevan y ya no les toca (partidas de antes): armas de otra clase y escudos sin mano. */
export function malArmados(s: Pick<GameState, 'heroes'>): { heroe: Hero; items: Item[] }[] {
  if (!isBeta()) return [];
  return s.heroes
    .filter((h) => h.status !== 'muerto')
    .map((heroe) => {
      const { arma, cuerpo } = heroe.worn ?? {};
      return {
        heroe,
        items: [
          ...(arma && !leVale(heroe.cls, arma) ? [arma] : []),
          ...(cuerpo && esEscudo(cuerpo) && aDosManos(heroe) ? [cuerpo] : []),
        ],
      };
    })
    .filter((x) => x.items.length);
}

/** Todo eso, al arcón (al cargar con Beta o al encenderla). Cambia `s`. */
export function ordenaArmas(s: GameState): void {
  for (const { heroe, items } of malArmados(s))
    for (const it of items) {
      s.inventory.push(it);
      delete heroe.worn![slotOf(it)!];
      if (!Object.keys(heroe.worn!).length) delete heroe.worn;
    }
}
