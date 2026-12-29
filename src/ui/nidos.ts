/** Los amigos, para los nidos de El Palomar en la escena (que no sabe nada de lo online). */
import { useEffect, useMemo, useReducer, useState } from 'preact/hooks';
import type { AmigoPalomar, Recados } from '../core/palomar';
import { amigos, type Amigo } from '../platform/amigos';
import { practicas } from '../platform/practicas';
import type { SceneModel } from '../world/scene';

export interface Nidos {
  amigos: readonly AmigoPalomar[];
  conectado: boolean;
  recados: Recados;
}

/** Los amigos guardados en este aparato, sin conectarse a nada. */
export function guardados(): Amigo[] {
  try {
    const g = JSON.parse(localStorage.getItem('jarro:amigos') ?? 'null') as {
      lista?: Amigo[];
    } | null;
    return Array.isArray(g?.lista) ? g.lista.filter((a) => typeof a?.id === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Quién hay, quién está jugando y los recados. `online`: con la torre reparada y los postigos abiertos.
 * `van`: a quién se ha retado y no ha contestado (`carga`: lo que llevan, si es un regalo).
 */
export function useNidos(online: boolean, van: readonly string[], carga?: Recados['carga']): Nidos {
  const [, pinta] = useReducer((n: number) => n + 1, 0);
  const [red, setRed] = useState(() => navigator.onLine);
  useEffect(() => amigos.oye(() => pinta(0)), []);
  useEffect(() => practicas.oye(() => pinta(0)), []);
  useEffect(() => {
    const mira = () => setRed(navigator.onLine);
    addEventListener('online', mira);
    addEventListener('offline', mira);
    return () => {
      removeEventListener('online', mira);
      removeEventListener('offline', mira);
    };
  }, []);
  const lista = online && amigos.lista.length ? amigos.lista : guardados();
  // (Sin amigos no se conecta a nada: basta con tener red.)
  const conectado = online && red && (!lista.length || amigos.dentro);
  const clave = JSON.stringify([
    conectado,
    lista.map(({ id, nombre, paloma, escudo }) => ({
      id,
      nombre,
      aqui: conectado && amigos.aqui.has(id),
      paloma,
      escudo,
      carta: online && (!!amigos.pendiente(id) || practicas.porVer.some((x) => x.id === id)),
    })),
    { van, llega: online ? quienReta() : null, carga },
  ]);
  return useMemo(() => {
    const [con, quienes, recados] = JSON.parse(clave) as [boolean, AmigoPalomar[], Recados];
    return { conectado: con, amigos: quienes, recados };
  }, [clave]);
}

/** De quién es la mensajera de la barandilla: del que reta ahora o de quien le dejó un reto sin contestar. */
const quienReta = (): string | null =>
  amigos.reto?.de ?? amigos.pendientes.find((p) => !p.mio && !p.si)?.id ?? null;

export const conAmigos = (
  m: SceneModel,
  n: Nidos & { gaceta: boolean; cesta: boolean; barril: boolean },
): SceneModel => (m.palomar ? { ...m, palomar: { ...m.palomar, ...n } } : m);
