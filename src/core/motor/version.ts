/**
 * La versión del motor de pelea en uso: la que llevan las peleas nuevas (`engine` en su montaje,
 * `CombatSetup`, y en el plan de los asaltos, `RaidPlan`) y la que juega `core/fight.ts`.
 *
 * Para cambiar reglas: súbela aquí y cambia solo el motor de `core/fight.ts` y `core/combat.ts`;
 * las peleas guardadas con las versiones de antes se repiten con su copia congelada
 * (`motor/index.ts`, `motor/v1/`). Ver `docs/propuesta-combate.md` (CB10).
 *
 * La 2 (T1.1, arreglos de reglas: IA justa, muerte por sobredaño, asalto por grados…) sigue
 * cambiando hasta cerrar F4 (CB10, opción a): no tiene copia congelada, así que sus peleas
 * guardadas se repiten con el motor en uso. Se congelará (`motor/v2/`) al cerrar F4.
 */
export const ENGINE = 2;
