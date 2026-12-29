import { useEffect, useMemo, useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { defenseRun } from '../core/raids';

/** Lo ya calculado, por su clave (`OddsRun.key`); solo lo último. */
const known = new Map<string, number>();
const KEEP = 12;

/**
 * De cada diez asaltos como el de esta noche, cuántos se pararían (0–1; null: aún no se sabe).
 * Son diez asaltos enteros: con mucha gente en casa, cerca de un segundo en un móvil, y antes se
 * jugaban en cada repintado del panel (cuatro por segundo con el reloj en marcha). Ahora, solo si
 * cambia algo que cuente y de uno en uno, soltando el hilo entre asalto y asalto; mientras, se ve
 * lo último que se supo.
 */
export function useDefense(game: GameState): number | null {
  const run = useMemo(() => defenseRun(game), [game]);
  const [last, setLast] = useState<number | null>(() => known.get(run.key) ?? null);
  useEffect(() => {
    const hit = known.get(run.key);
    if (hit !== undefined) {
      setLast(hit);
      return;
    }
    let id: ReturnType<typeof setTimeout>;
    const step = () => {
      const out = run.next();
      if (out === null) {
        id = setTimeout(step, 16);
        return;
      }
      known.set(run.key, out);
      if (known.size > KEEP) known.delete(known.keys().next().value!);
      setLast(out);
    };
    id = setTimeout(step, 60);
    return () => clearTimeout(id);
  }, [run.key]);
  return known.get(run.key) ?? last;
}
