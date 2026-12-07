/**
 * La versión del motor de pelea en uso: la que llevan las peleas nuevas (`engine` en su montaje,
 * `CombatSetup`, y en el plan de los asaltos, `RaidPlan`) y la que juega `core/fight.ts`.
 *
 * Para cambiar reglas (desde T1.1): súbela aquí (a 2) y cambia solo el motor de `core/fight.ts` y
 * `core/combat.ts`; las peleas guardadas con las versiones de antes se repiten con su copia
 * congelada (`motor/index.ts`, `motor/v1/`). Ver `docs/propuesta-combate.md` (CB10).
 */
export const ENGINE = 1;
