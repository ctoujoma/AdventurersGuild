/** El grupo de duelo: a quién se lleva y cómo, guardado de una vez para otra en este navegador. */
import type { ArbolState } from '../core/arboles';
import {
  NIVEL_DUELO,
  POR_BANDO,
  batibles,
  deHeroe,
  equipoDe,
  equipoValido,
  type Elegido,
} from '../core/duelo';
import { conFichas, nivelMedio, type Casa } from '../core/duelo-ficha';
import type { Hero } from '../core/model';

const GUARDA = 'duelo';

export interface Grupo {
  nombre: string;
  semilla: string;
  heroes: Elegido[];
  /** El equipo ya se ha montado con los de su partida a la vista. */
  mios?: boolean;
}

const alAzar = () => Math.random().toString(36).slice(2, 8);

/** Lo de la última vez (el nombre y el equipo), con los héroes de la partida como están ahora. */
export function leeGrupo(nombre: string, suyos: readonly Hero[], arbol?: ArbolState): Grupo {
  const mios = suyos.length > 0;
  const nuevo = { nombre, semilla: alAzar(), heroes: equipoDe(suyos, arbol), mios };
  try {
    const g = JSON.parse(localStorage.getItem(GUARDA) ?? 'null') as Partial<Grupo> | null;
    const eq = equipoValido(g);
    if (g && eq) {
      const de = { nombre: String(g.nombre ?? '').slice(0, 20), semilla: eq.semilla };
      if (mios && !g.mios) return { ...nuevo, ...de };
      const heroes = eq.heroes.map(({ quien, ...e }) => {
        const h = suyos.find((x) => x.id === quien?.id && x.seed === quien.seed);
        // El que ya no está (o es de otra partida) deja su sitio a uno de prueba.
        return h ? { ...e, quien: deHeroe(h, arbol).quien! } : e;
      });
      return { ...de, heroes, mios };
    }
  } catch {
    // Sin guardado o roto: lo de serie.
  }
  return nuevo;
}

export function guardaGrupo(g: Grupo): void {
  try {
    localStorage.setItem(GUARDA, JSON.stringify(g));
  } catch {
    // Sin sitio donde guardar: nada.
  }
}

/** Cada uno con su ficha; los de prueba, al nivel de los suyos. */
export function fichados(heroes: readonly Elegido[], casa: Casa | null): Elegido[] {
  const ids = heroes.map((e) => e.quien?.id);
  const van = casa?.heroes.filter((h) => ids.includes(h.id)) ?? [];
  const niveles = van.length ? van : batibles(casa?.heroes ?? []).slice(0, POR_BANDO);
  return conFichas(
    heroes,
    casa,
    nivelMedio(
      niveles.map((h) => h.lvl),
      NIVEL_DUELO,
    ),
  );
}
