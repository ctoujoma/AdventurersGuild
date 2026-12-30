/**
 * El aviso de equipo olvidado: cuando en el arcón hay algo mejor que lo que lleva alguien en una
 * ranura (o no lleva nada). Lo que es «mejor» lo decide el núcleo (`gearAdvice`: cada objeto, a quien más gana con él por su clase).
 */
import { gearInStock } from '../core/game';
import { armaDeObjeto } from '../core/armas';
import { enTaller, vuelveA } from '../core/crafting';
import { gearAdvice, slotOf, type Upgrade } from '../core/gear';
import { comparar, consejoFicha, repetidos } from '../core/fichaVista';
import { repetidoTexto } from './fichaCombate';
import { isBeta } from '../core/motor/beta';
import type { GameState, Hero, Item } from '../core/model';
import { listNames } from './text';
import { t } from '../textos';

/** Lo mejor del arcón para cada ranura de un héroe que puede cambiarse de equipo. */
export function upgradesFor(game: GameState, h: Hero): Upgrade[] {
  if (h.status !== 'ok' && h.status !== 'herido') return [];
  return houseAdvice(game).get(h.id) ?? [];
}

/** El último consejo y con qué se hizo: vale mientras no cambien los héroes, el arcón ni la casa. */
let last: { of: readonly unknown[]; advice: Map<string, Upgrade[]> } | null = null;

/**
 * El consejo de toda la casa: cada objeto, a quien más gana con él (y le sirve a su clase). Es el
 * mismo para todos, así que se hace una vez: con sesenta héroes, una por fila tardaba segundos.
 */
function houseAdvice(game: GameState): Map<string, Upgrade[]> {
  const of = [game.heroes, game.inventory, game.fac, isBeta(), game.crafts];
  if (last && of.every((x, i) => x === last!.of[i])) return last.advice;
  // Lo que tienen en un taller cuenta como puesto: les vuelve al recogerlo.
  const home = game.heroes
    .filter((x) => x.status === 'ok' || x.status === 'herido')
    .map((h) => {
      const suyo = enTaller(game, h.id).flatMap((c) => {
        const it = c.queda ?? c.item!;
        return vuelveA(game, c) ? [[slotOf(it)!, it] as const] : [];
      });
      return suyo.length ? { ...h, worn: { ...h.worn, ...Object.fromEntries(suyo) } } : h;
    });
  // Con Beta (T2.3), por la ficha de combate y según su papel (desde un 5 %).
  const advice: Map<string, Upgrade[]> = isBeta()
    ? consejoFicha(home, gearInStock(game), { fac: game.fac, arbol: game.arbol })
    : gearAdvice(home, gearInStock(game));
  last = { of, advice };
  return advice;
}

/** Cómo se nombra una pieza en la frase del aviso, y si va en plural («unas botas»). */
const NOUN: Record<NonNullable<Item['icon']>, [string, boolean]> = {
  espada: [t('ficha.gearhint.una_espada'), false],
  hacha: [t('ficha.gearhint.un_hacha'), false],
  varita: [t('ficha.gearhint.una_varita'), false],
  coraza: [t('ficha.gearhint.una_coraza'), false],
  escudo: [t('ficha.gearhint.un_escudo'), false],
  capa: [t('ficha.gearhint.una_capa'), false],
  botas: [t('ficha.gearhint.unas_botas'), true],
  amuleto: [t('ficha.gearhint.un_amuleto'), false],
  ganzua: [t('ficha.gearhint.unas_ganzuas'), true],
};
const BY_SLOT: Record<Upgrade['slot'], string> = {
  arma: t('ficha.gearhint.un_arma'),
  cuerpo: t('ficha.gearhint.una_armadura'),
  complemento: t('ficha.gearhint.un_complemento'),
};

/**
 * «Hay una espada mejor en el arcón para Brena», «Hay unas botas y una capa mejores…». Con Beta y
 * el héroe (`h`), con lo que ganaría en la pelea con todo puesto: «…: aguantaría un 22 % más»; y si
 * una pieza trae un efecto que ya lleva, que no se suma.
 */
export function gearHintText(
  name: string,
  ups: readonly Upgrade[],
  h?: Hero,
  game?: GameState,
): string {
  const nouns = ups.map((u) =>
    isBeta() && armaDeObjeto(u.item) === 'baculo'
      ? [t('ficha.gearhint.un_baculo'), false]
      : u.item.icon
        ? NOUN[u.item.icon]
        : [BY_SLOT[u.slot], false],
  );
  const many = nouns.length > 1 || !!nouns[0]?.[1];
  const p = { cosas: listNames(nouns.map((n) => n[0] as string)), varias: many, nombre: name };
  if (!isBeta() || !h || !game) return t('ficha.gearhint.hay_en_el_arcon', p);
  const worn = { ...h.worn, ...Object.fromEntries(ups.map((u) => [u.slot, u.item])) };
  const c = comparar(h, h.worn, worn, { fac: game.fac, arbol: game.arbol });
  const a = Math.round(c.aguante * 100);
  const g = Math.round(c.pegada * 100);
  const que =
    a > 0 && g > 0
      ? 'ap'
      : a > 0 && g < 0
        ? 'am'
        : g > 0 && a < 0
          ? 'pm'
          : a > 0
            ? 'a'
            : g > 0
              ? 'p'
              : 'nada';
  // Si alguna trae un efecto que ya lleva, que lo diga (T2.4: dos no se suman).
  const avisos = repetidos(h.worn, worn).map(repetidoTexto);
  return [
    t('ficha.combate.consejo', { ...p, que, a: Math.abs(a), p: Math.abs(g) }),
    ...avisos,
  ].join(' ');
}
