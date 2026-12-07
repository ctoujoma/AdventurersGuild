# Estado del rework del combate

Lo lleva el orquestador (encargo: [`encargos/combate.md`](encargos/combate.md); decisiones:
[`propuesta-combate.md`](propuesta-combate.md)). Se pone al día al lanzar y al cerrar cada tarea.
Nada se fusiona sin el usuario: cada tarea deja su PR abierto contra `main`.

Estados: pendiente · en marcha · PR abierto · fusionado · parado (con nota).

| Tarea | Agente | Rama | PR | Estado | Notas |
| --- | --- | --- | --- | --- | --- |
| T0.1 · `npm run combate` | agente T0.1 | `claude/combate-t01-medir` | #324 | PR abierto | `tools/combate.ts` (sustituye a `medir-combate.ts`); cifras en `docs/combate-cifras.md`; las 14 de la auditoría cuadran |
| T0.2 · Versión del motor (v1 congelado) | agente T0.2 | `claude/combate-t02-version` | #325 | PR abierto | CB10. `core/motor/` (v1 congelado, `ENGINE = 1`, selector); `SAVE_VERSION` 8; calib y sim idénticos |
| T1.1 · Arreglos de reglas (v2) | — | — | — | pendiente | Tras F0. CB5 |
| T1.2 · Cara y golpe (interfaz) | agente T1.2 | `claude/combate-t12-cara` | — | en marcha (maquetas) | Maquetas al usuario antes de programar |
| T2.1 · Ficha de combate | — | — | — | pendiente | CB2 |
| T2.2 · Recalibrar | — | — | — | pendiente | Tras T2.1 |
| T3.1 · Enemigos en datos | — | — | — | pendiente | CB3 |
| T3.2 · Clases (pasiva, ataque, respuesta) | — | — | — | pendiente | CB4, CB6, CB7, CB9. Tras T3.1 |
| T3.3 · Interfaz de intenciones | — | — | — | pendiente | Maquetas al usuario antes. Encargo de arte |
| T3.4 · El visor como arena de los jefes | — | — | — | pendiente | CB11 |
| T4.1 · `applyFight` | — | — | — | pendiente | CB5 |
| T4.2 · Encargos con el motor | — | — | — | pendiente | CB1 |
| T4.3 · Qué se juega | — | — | — | pendiente | CB3 (§6) |
| T4.4 · Dos filas | — | — | — | pendiente | CB8 |
| T4.5 · Tácticas y habilidades por héroe | — | — | — | pendiente | CB9 |
| T5.1 · `Siege` | — | — | — | pendiente | CB12 |
| T5.2 · Campamento de la banda | — | — | — | pendiente | CB12 |
| F6 · Multijugador | — | — | — | pendiente | CB13, CB14; con el agente del online |

## Diario

- 7 dic: docs del encargo traídos de `ccr-fd8a3e10-hj8nd5` (no estaban en `main`). El entorno no deja
  anidar agentes: el orquestador hace de jefe de fase. Lanzadas T0.1 y
  T0.2 en paralelo, cada una desde `main`.
- 7 dic: T0.1 entregada (PR #324), revisada: la auditoría cuadra exacta (`--modo auditoria`, 4 s). `tools/medir-combate.ts` sale del PR de docs (#323). Dudas anotadas en `docs/combate-cifras.md`.
- 7 dic: T0.2 entregada (PR #325), revisada. Los tres PR (#323–#325) se fusionan sin conflictos entre sí. F0 hecha a falta de fusionar. Abierta con el usuario: peleas v2 mientras cambie (a: se ven distintas hasta congelar al final; b: una copia por fusión).
