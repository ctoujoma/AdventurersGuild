# Estado del rework del combate

Lo lleva el orquestador (encargo: [`encargos/combate.md`](encargos/combate.md); decisiones:
[`propuesta-combate.md`](propuesta-combate.md)). Se pone al día al lanzar y al cerrar cada tarea.
Nada se fusiona sin el usuario: cada tarea deja su PR abierto contra `main`.

## Cómo retomar (si se pierde el contexto)

Foto al 7 de diciembre, por la noche. **Léelo primero; luego la tabla y el diario.**

- **Forma de trabajar.** El orquestador no anida agentes: lanza uno por tarea (herramienta Agent, en
  segundo plano) con un encargo que se basta solo, cada uno en su worktree (`/home/user/wt-<tarea>`,
  rama `claude/combate-<tarea>` desde `main`), y revisa su PR (diff, CI, `git merge-tree` con `main`
  y con los otros PR abiertos). Si un agente se corta por el límite de uso, su worktree queda: se le
  reanuda con un mensaje (o, si se perdió, un agente nuevo con el mismo encargo sobre esa rama).
- **Regla Beta.** Todo lo nuevo del combate va detrás del interruptor Beta (`core/motor/beta.ts`:
  `isBeta()`, `engineNuevo()`; botón en la esquina del título). Sin Beta (testers), el juego es
  idéntico a antes: cada PR lo comprueba con `npm run sim`, `npm run calib` y
  `npm run combate -- --motor 1` iguales a `main`. `src/core/motor/v1/` no se toca nunca.
- **Interfaz:** maquetas al usuario antes de programar (CB7); capturas en el PR (1280×760 y 420×860).
- **PR abiertos:** el de docs de mi rama (estado, J5 y la nota de los guardianes). #350 (T3.2) y #351 (maquetas de T3.4) fusionados; el agente de arte ya trabaja en `docs/encargos/arte-jefes-visor.md`.
- **En marcha:**
  - Maquetas de T3.4: entregadas (rama `claude/combate-t34-maquetas`, `docs/maquetas/combate-jefes-visor/` y `docs/encargos/arte-jefes-visor.md`, sin PR). Se le dieron al usuario en la página «Maquetas de T3.4» (https://claude.ai/artifact/YaeHsqrpAzoSXZQHh5Tacj, slug ffbdd302-0c5a-4cd7-96bb-754af493fc8c, colección `respuestas`, J0–J7). Esperando su respuesta.
  - T3.3 primera parte entregada en el PR #354 (barra, tarjetas, escena, «Auto»); retocada (commit a82ab9c: nombres enteros en escritorio, la respuesta apagada con su nombre); CI en verde, lista para fusionar. Segunda parte (tutorial y leyenda «i») pendiente, en otra rama. (Agente a03892735b38f39e1, `/home/user/wt-t33`, rama `claude/combate-t33-intenciones`). Marcas de escena en el visor y el asalto, no en `battle.ts`. Después, T3.4 (programar los jefes en el visor).
- **Siguiente:** T2.4 → F3: maquetas de T3.3 al usuario; T3.1 (enemigos en datos) tras T2.4; luego T3.4 y T3.2. Detalle de F3 (T3.1 con las maquetas de T3.3 y T3.4; T3.2
  tras T3.1).
- **Lo que preguntar al usuario** se apunta en «Decisiones pendientes»; lo que decide, en el diario.

### Decisiones pendientes del usuario

- Ninguna abierta. **Para T4.2** (aprobado): la Alerta evita también las emboscadas del viaje; el tablón
  («a su medida») y la pista de riesgo de la expedición con la ficha y contando el equipo
  (`partyPower`, `homePower`); el Bloqueo de los encargos pasa a ser el de la pelea (las «heridas de
  encargo» de la tirada desaparecen; quizá también en las pruebas del camino que hieran).
- Ideas del usuario para más adelante: rasgos nuevos para dar variedad (propuesta tras
  F2); efectos de equipo nuevos o replantear los que sean restos de sistemas viejos (siempre
  preguntándole antes de quitar nada).

Estados: pendiente · en marcha · PR abierto · fusionado · parado (con nota).

| Tarea | Agente | Rama | PR | Estado | Notas |
| --- | --- | --- | --- | --- | --- |
| T0.1 · `npm run combate` | agente T0.1 | `claude/combate-t01-medir` | #324 | fusionado | `tools/combate.ts` (sustituye a `medir-combate.ts`); cifras en `docs/combate-cifras.md`; las 14 de la auditoría cuadran |
| T0.2 · Versión del motor (v1 congelado) | agente T0.2 | `claude/combate-t02-version` | #325 | fusionado | CB10. `core/motor/` (v1 congelado, `ENGINE = 1`, selector); `SAVE_VERSION` 8; calib y sim idénticos |
| Beta · interruptor del combate nuevo | orquestador | `claude/combate-beta` | #326 | fusionado | Botón en la esquina del título; `core/motor/beta.ts` |
| T1.1 · Arreglos de reglas (v2) | agente T1.1 | `claude/combate-t11-arreglos` | #329 | fusionado | Solo con Beta. `motor/v1/assault.ts` congelado; `SAVE_VERSION` 9. Duda abierta: muertes en expedición |
| T1.2 · Cara y golpe (interfaz) | agente T1.2 | `claude/combate-t12-cara` | #328 | fusionado | Solo con Beta; lo viejo en `*Viejo.tsx`. 7 dudas en el PR |
| T1.1b · Muertes en expedición (sobredaño) | agente T1.1b | `claude/combate-t11b-muertes` | #333 | fusionado | Solo con Beta. `EXP_FALL_DEATH` 0,347 → 0,8: ~61 % de las muertes de hoy (1.000 partidas, antes de la ficha) |
| T2.1 · Ficha de combate | agente T2.1 | `claude/combate-t21-ficha` | #332 | fusionado | CB2. Solo con Beta; `core/ficha.ts`. 8 dudas al usuario; 5 pantallas para una tarea de interfaz |
| T2.3 · La ficha en la interfaz | agente T2.3 | `claude/combate-t23-ficha-ui` | #337 | fusionado | Con Beta la ficha; para todos los nombres (U8). Frases Beta de algunos rasgos y de Suerte, a cuadrar con T2.2 |
| U · Auditoría: unificar atributos, habilidades, rasgos y equipo | agente U | `claude/combate-unificar` | #335 | fusionado | U1–U8 aprobadas en la (a) |
| T2.2 · Recalibrar | agente T2.2 | `claude/combate-t22-calibrar` | #339 | fusionado | Objetivos de F2 cumplidos. 9 preguntas al usuario en el PR |
| T2.4 · Retoques tras T2.2 | agente T2.4 | `claude/combate-t24-retoques` | #345 | hecha (fusionada) | Frases de Suerte y rasgos, aviso de efectos repetidos, gafe que se descubre, armas de Supervivencia → vida, sin «odia las criptas» |
| T3.3a · Maquetas de intenciones | agente T3.3 | `claude/combate-t33-maquetas` | #346 | aprobadas y fusionadas | En `docs/maquetas/combate-intenciones/` (rama); borrador `docs/encargos/arte-combate.md`; 7 dudas |
| T3.1 · Enemigos en datos | agente T3.1 | `claude/combate-t31-enemigos` | #349 | hecha (fusionada) | CB3. 12 movimientos (`core/movimientos.ts`), fichas en `data/enemigos.ts`; `npm run combate -- --modo fichas` |
| T3.2 · Clases (pasiva, ataque, respuesta) | agente T3.2 | `claude/combate-t32-clases` | #350 | fusionada | CB4, CB6, CB7, CB9. Más: «Auto», quitar «¡Cubríos!» y el rombo, invocar que revive o trae esbirros, dragona sin vuelo |
| T3.3 · Interfaz de intenciones | agente T3.3 | `claude/combate-t33-intenciones` | #354, #355 | hecha y fusionada | Maquetas al usuario antes. Encargo de arte |
| T3.4 · El visor como arena de los jefes | agente T3.4 | `claude/combate-t34-maquetas` | — | maquetas al usuario | CB11. Primero las maquetas y el encargo de arte; con Beta, los jefes en el visor; incluye arreglar el lienzo estirado |
| T4.1 · `applyFight` | — | claude/combate-t41-t42 (wt-f4a) | #361 | PR abierto (con T4.2, un PR) | CB5 |
| T4.2 · Encargos con el motor | — | claude/combate-t41-t42 (wt-f4a) | #361 | PR abierto (con T4.1) | CB1 |
| T4.3 · Qué se juega | — | — | — | pendiente | CB3 (§6) |
| T4.4 · Dos filas | — | claude/combate-t44-filas (wt-f4b) | #360 | PR abierto (motor y escena; la interfaz, tras las maquetas de F4). Con Beta, algo más difícil (Reina 19,8→15,5); sin recalibrar; 10 dudas en el PR | CB8. El cobarde, siempre detrás (nota del usuario, U7) |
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
- 7 dic: maquetas de T1.2 enseñadas. #323–#325 fusionados: **F0 hecha**.
- 7 dic, decisiones del usuario:
  - **Peleas v2 mientras cambie (CB10): (a).** Hasta cerrar F4 se aceptan repeticiones v2 distintas
    (el resultado guardado no cambia); al cerrar F4 se congela v2 en `motor/v2/`.
  - **Maquetas de T1.2 aprobadas** con estas respuestas: «Que se las apañen» deja ver el resto a ×2
    con «Saltar» al lado; ×4 solo en repeticiones; controles abajo en el móvil y arriba en escritorio;
    barra fina solo sobre el enemigo y quien acaba de recibir; destello solo en quien recibe; destaca
    quien más daño hace salvo que otro cure más; al perder, una línea de «lo que pasó»; tira del
    asalto en la columna izquierda en escritorio; con dos peleas, la cámara sigue la más cercana a la
    cámara del tesoro y una ventanita con la otra; arrastrar la vista deja de seguir hasta «Seguir la
    pelea»; atajos Espacio, 1/2 y S.
- 7 dic: lanzadas T1.1 y T1.2 (programación) en paralelo.
- 7 dic: T1.1 y T1.2 cortadas por el límite de uso y retomadas (worktrees intactos).
- 7 dic, decisión del usuario: **interruptor Beta (opción a), botón visible en una esquina del título.**
  Con Beta apagada (testers) se juega el combate de siempre (motor v1, pantalla de antes); encendida,
  el nuevo. Hecho en #326. T1.1 y T1.2 avisadas: todo lo nuevo, detrás de `isBeta()` /
  `engineNuevo()`; dependen de #326. Al cerrar el rework se quitan el interruptor y lo viejo.
- 7 dic: T1.2 entregada (PR #328), revisada: las versiones viejas son copia de `main`; lo nuevo en `world/`, tras `isBeta()`.
- 7 dic: T1.1 entregada (PR #329), revisada. `main` + #328 + #329 juntos: tipos, lint y 1187 tests en verde. Con Beta apagada, sim/calib/combate idénticos a `main`. Pregunta al usuario: muertes en expedición con sobredaño (en partida, ~3 veces menos).
- 7 dic: #328 y #329 fusionados: **F1 hecha** (todo tras Beta).
- 7 dic, decisión del usuario sobre las muertes en expedición con sobredaño: referencia `npm run sim`;
  con Beta, entre la mitad y dos tercios de las muertes de hoy; los que caen por sucesos siguen con la
  regla de antes hasta F4. Lanzadas T1.1b (ese ajuste) y T2.1 (ficha de combate) en paralelo.
- 7 dic: T2.1 entregada (PR #332), revisada: sin conflictos con `main`, CI verde; sin Beta, sim/calib idénticos. Objetivo de F2 aún lejos (pelea de referencia 10–93 %, objetivo 25–85 %): es T2.2.
- 7 dic: el usuario da por buenas las cifras de T2.1 (recomendaciones del orquestador: atributos por clase, vidas, Mente con recarga, ventajas en cualquier ranura, 5 % de fallos, armería solo golpe). Lanzadas las maquetas de T2.3 (5 pantallas).
- 7 dic: maquetas de T2.3 entregadas y enseñadas al usuario. Notas para T2.2 en su README (el arma pesa poco, complementos con ventaja pierden lo demás, la armadura rinde más en la maga).
- 7 dic: el usuario aprueba las maquetas de T2.3 (con las recomendaciones a sus dudas) pero ve que
  atributos, rasgos y equipo cuentan distinto en encargos y en peleas, y que «guardia −15 % de daño»
  confunde. Decide: **auditoría para unificar antes de seguir**; T2.2 y T2.3 en espera. Lanzada la U.
  T1.1b, cortada otra vez por el límite y reanudada.
- 7 dic: #332 (T2.1) fusionado. T1.1b entregada (PR #333): 64/56/62 % de las muertes de hoy por estrategia; con la ficha ya en `main` (300 partidas) la cauta sale al 78 %, sobre todo azar: lo repasa T2.2.
- 7 dic: auditoría U entregada (PR #335): tres capas (atributos, habilidades para lo que no es pelea, ficha para la pelea), nombres Bloqueo/Suerte/Amparo/Alerta, decisiones U1–U8 al usuario.
- 8 dic: #333, #334 y #335 fusionados. **El usuario aprueba U1–U8, todas en la (a)** (página «Unificar
  el Jarro», https://claude.ai/artifact/7T2CZjemkSedQiPtfmbMHk, colección `respuestas`). Sus notas:
  - U2: ¿también en expediciones? → sí: sus sucesos pasan a ser pruebas por habilidad (U7).
  - U3: hay 14 rasgos; ¿crear más para dar variedad? → propuesta aparte tras F2.
  - U4: se pueden crear efectos nuevos o replantear los que sean restos de sistemas viejos;
    preguntarle siempre antes de quitar o rehacer algo.
  - U6: no prohibir la armadura a un mago: solo le resta algo de ritmo (es un intercambio, no un veto).
  - U7: el cobarde no huye en las expediciones; con las dos filas (T4.4) se pone siempre detrás.
- 8 dic: T2.3 entregada (PR #337), revisada: sin conflictos con `main` ni con la rama de T2.2; sin Beta, sim/calib idénticos; los testers solo ven los nombres nuevos (Bloqueo, Suerte, Amparo, Alerta) con la frase de la regla de hoy.
- 8 dic: #337 (T2.3) fusionado. T2.2 entregada (PR #339): pelea de referencia 28–69 % (objetivo 25–85 %), rampa 9–19 puntos, «a su medida» 56–60 %, «sabe» +13–14; bajas como hoy en jefes y asaltos, expedición al 61 % de hoy. **F2 hecha a falta de fusionar.** 9 preguntas al usuario.
- 8 dic: #339 (T2.2) fusionado: **F2 hecha.** El usuario aprueba las propuestas de T2.2 (temple de los jefes, aviso de efectos repetidos, gafe que se descubre, armas de Supervivencia → vida, sin «odia las criptas»); el Bloqueo en encargos no se toca (desaparece en T4.2). Lanzadas T2.4 (retoques) y las maquetas de T3.3.
- 8 dic: maquetas de T3.3 entregadas y enseñadas (colores de intención = botón que la para; telegrafía tramada; primera vez con pausa y nota de Fausto). Visto de paso: en «Ver la pelea» con Beta el lienzo del visor sale estirado (`ExpFightReplay`, `frameFor`): arreglar en una tarea de interfaz.
- 12 dic: el límite semanal cortó T2.4; se reanuda con el mismo agente y worktree (el trabajo estaba guardado en tres commits).

- 12 dic: T2.4 entrega el PR #345 con la CI en verde. Sin Beta, el sim, el calib y el combate v1 salen idénticos a `main`. Las armas con Supervivencia dan vida: el tablón «a su medida» con equipo baja de 86 a 84 % (nivel 5) y de 90 a 89 % (nivel 10). El gafe se descubre en la expedición y en el asalto con un mensaje; en el duelo del ladrón, solo en la ficha.
- 12 dic: #345 (T2.4) fusionado. Lanzada T3.1. Las maquetas y las 7 dudas de T3.3, en una página de decisiones para el usuario (M0 = aprobar el conjunto; M1–M7 = las dudas).
- 12 dic: **maquetas de T3.3 aprobadas** (M0–M7, todas en la (a)): telegrafía siempre roja; la primera vez de cada intención, con pausa; la IA responde a veces y tarde; el agarre lo para Interponerse; en el móvil, la tarjeta tocada se ensancha; en la escena, las dos intenciones más próximas; en el móvil, solo el icono sobre el enemigo. Notas: la marca «IA» pasa a llamarse **«Auto»**; el usuario pide un **interruptor «Auto»** en la pelea en directo y pregunta si habrá **tutorial de combate** (le propongo que lo sean las notas de la primera vez y la leyenda; esperando respuesta). Pregunta también dónde aplica el sistema: se le explica CB3 (encargos solos con tácticas, en T4.2; expediciones solas salvo las importantes; jefes y asaltos en directo si estás). Pendiente: pasar `docs/encargos/arte-combate.md` al agente de arte.
- 12 dic: el usuario aprueba el interruptor «Auto» (la pelea se juega sola con las tácticas, sin pausas de tutorial ni cámara lenta; tocar a un héroe sigue valiendo; se recuerda) y que el tutorial sean las notas de la primera vez y la leyenda. Pide una «i» con la leyenda dentro y fuera de la pelea. Le propongo: la «i» en la pelea, que la pausa (en el duelo de F6, cámara lenta); en el Bestiario, «Qué para qué» y las intenciones de cada enemigo; una guía «Combate» en Ajustes; y en la ficha del héroe, su ataque y su respuesta con el color de su familia. Esperando respuesta.
- 12 dic: T3.1 entrega el PR #349 con la CI en verde. Con Beta, los tríos de la pelea de referencia quedan entre el 36 % y el 67 % y la rampa no cambia; «sabe» contra los jefes pierde de 1 a 6 puntos porque hay menos barridos (lo recuperan las respuestas de T3.2). Sin Beta sale idéntico. Hay 9 dudas en el PR (vuelo de la dragona, arquero en el patio, ganzúa que huye, invocar, 12 movimientos, esbirros, «¡Cubríos!» por intención…), que se pasan al usuario.
- 12 dic: #346 y #349 fusionados. El usuario aprueba la leyenda «i» donde se propuso. No vio las dudas de T3.1: se le repiten (7, quitando las informativas). Lanzadas las maquetas de T3.4.
- 12 dic, respuestas del usuario a las dudas de T3.1:
  1. **Vuelo de la dragona:** el usuario no lo pidió (salió de la lámina (e) de T3.3) y no hay sprites. Le propongo quitarlo hasta que haya arte; si se queda, solo la alcanzan los ataques a distancia. Esperando su respuesta.
  2. **Arquero:** entra con la banda, pero un poco detrás de la primera línea, como toda unidad a distancia, con desplazamientos para que no se amontonen. CB8 (dos filas) sigue en pie; para los enemigos se pinta en T3.4 y para los héroes llega en F4.
  3. **Ganzúa que huye:** se valora cuando se pueda ver en acción; de momento, nada.
  4. **Invocar:** si hay un caído, revive ese mismo sprite; si no, trae esbirros nuevos (con tope). Las dos cosas con su efecto visual. La regla va en T3.2; el efecto, en el arte de T3.3/T3.4.
  5. **Movimientos:** 12 por ahora. Se pueden añadir más: un movimiento nuevo es una entrada en `MOVES` y su código; luego los enemigos lo usan solo con datos.
  6. **Esbirros:** solo el golpe normal.
  7. **«¡Cubríos!»** se quita en T3.2 y lo sustituyen las respuestas. **Regla del usuario:** lo antiguo que no aporte a la idea nueva se quita (con Beta; sin Beta se queda hasta cerrar F4).
- 12 dic: el usuario quita el vuelo de la dragona (no hay sprites). Lanzada T3.2.
- 12 dic: maquetas de T3.4 entregadas. Hay 7 dudas: cámara de jefe ×5; fases sin pose nueva; rebautizar la dragona de hielo; tres fondos que pedir al arte; de noche con más luna; tope de invocar de la ficha; sonido desde los sucesos. Su plan empieza por arreglar `frameFor` y sigue con un guion del visor en directo. Se las paso al usuario en una página.
- 12 dic: T3.2 entrega el PR #350 con la CI en verde. Con Beta, la pelea de referencia «sin tocar» queda entre el 39 % y el 69 %, y la rampa en 9,1/13,5/19,7. «Sabe» sube: 35 tríos, del 51 al 63 %; G+C+M contra los jefes, 87,5 %; G+G+G baja al 65 % porque no tiene respuesta al golpe a todos. Sin Beta sale idéntico. El PR trae 11 dudas para el usuario.
- 12 dic: el usuario aprueba las maquetas de T3.4: J0–J7, todas en la (a). Notas: J1, cámara ×5 que se prueba en el juego; J2, pedir hojas de fase y entrada en una fase futura; J3, nombres de la dragona de hielo provisionales («Aliento helado», «¡Ventisca!», «Granizo»), con un efecto que se lea como la fase, y se valoran en el juego; J4, el encargo de arte lo lanza el usuario con un prompt mío; J5, pregunta abierta (¿de noche o a su hora?); J6, apuntado: que el tope de invocar suba en las expediciones cuanto más lejos de la taberna. Respuestas en el README de las maquetas; PR #351.
- 12 dic: el usuario da por buenas las 11 dudas de T3.2 como recomienda el PR #350. J5 cambia: la pelea del jefe, a la hora en que ocurre (de noche, con más luna, si se resolvió sola). **Nombres:** los 6 jefes son de los encargos con historia; las expediciones (salidas sin fin por un rumbo) tienen sus guardianes, que ya pelean en el visor con su fondo. Los fondos nuevos del encargo de arte son solo para la escena de su jefe.
- 12 dic: fusionados #350 (T3.2) y #351 (maquetas de T3.4). El último commit de las maquetas (J5 y «fondos solo para su jefe») no entró: va en el PR de docs de mi rama. Nota del usuario apuntada en `futuro.md`: varios guardianes posibles por rumbo en las expediciones.
- 12 dic: lanzada T3.3 (la interfaz de intenciones, «Auto», tutorial y leyenda «i»). Abierto el PR #352 de docs.
- 12 dic: T3.3 entrega la primera parte en el PR #354. Sin Beta, idéntico. Al revisar las capturas: en escritorio los botones salen cortados y la respuesta apagada dice «Nada que parar» en vez de su nombre; se le pide arreglarlo. 5 dudas para el usuario («Auto» sustituye a «Que se las apañen», «¡Rota!», «no llega», iconos en HTML sobre el lienzo, línea de ayuda solo en el jefe).
- 12 dic: el usuario acepta las 5 dudas de T3.3 como recomienda el PR; la línea de ayuda al tocar a un héroe se queda en el jefe hasta la leyenda «i» (se quita en la segunda parte).
- 12 dic: **notas del agente de arte para T3.4** (PR #353, sin fusionar; guía en `docs/jefes-visor.md`):
  1. Fondos de los jefes: con Beta, en la pelea de cada jefe, `MarchNow.lugar`: `'vado'` la bestia, `'cueva'` la sierpe, `'quemado'` el jabalí. Sin `lugar` el visor no cambia (las expediciones, intactas).
  2. Pelea dentro de una cueva (idea del usuario): cuando en una expedición `cueva.entrar` (`core/expedition.ts`) falla y llama a `battle`, el núcleo lo apunta y el `MarchNow` de esa pelea lleva `lugar: 'gruta'` (interior con su luz, `gruta.ts`, en cualquier bioma y hora). `'cueva'` (delante de la boca) también vale en cualquier bioma. Va con T3.4 (paso 4, las peleas de las expediciones) o en una tarea pequeña aparte.
  3. Móvil: la sierpe y la dragona se salen por la derecha (el grupo va a la mitad menos 8, `gente.ts`). En T3.4, para los jefes grandes en el móvil, correr el grupo a la izquierda o acercar el jefe.
  4. Cada movimiento, fase, invocar, entrada y final tiene su efecto (ejemplos en `tools/visor-jefes.ts`). La Reina conjura con su pose de carga.
- 12 dic: #353 (arte de los jefes en el visor) fusionado. T3.3 arregla las tarjetas (a82ab9c); #354 listo para fusionar. Después: T3.4 y la segunda parte de T3.3, a la vez.
- 12 dic: #354 fusionado (T3.3, 1.ª parte). Con poco límite de uso, se prioriza cerrar T3.3: lanzada la **2.ª parte** (tutorial, leyenda «i» que quita la línea de ayuda del jefe, guía en Ajustes, ficha y Bestiario) con el agente aa39088bcf6017d7e, worktree `/home/user/wt-t33b`, rama `claude/combate-t33-tutorial` (sube a menudo). **Si se corta:** reanudarlo con SendMessage, o lanzar otro agente desde esa rama. **Siguiente:** T3.4 (jefes al visor; notas del arte de arriba; plan en `docs/maquetas/combate-jefes-visor/README.md`).
- 13 dic: T3.3 2.ª parte entrega el PR #355 (nota de la primera vez por familia, leyenda «i» «Qué para qué», guía en Ajustes, ficha del héroe y Bestiario; sin Beta idéntico; CI en verde). Revisando: la leyenda pone Escudo arcano en «se corta» (lee `MOVES.para` y el motor exige además la familia en `RESPUESTAS.paran`); se le pide que use la misma regla que el motor (`stops()`). 4 dudas: nota por familia, lo visto en el navegador, la «i» también en repeticiones, lo no visto como «?».
- 13 dic: el usuario acepta las 4 dudas del PR #355 como recomienda (nota por familia, lo visto en el navegador, la «i» también en repeticiones, lo no visto como «?»).
- 13 dic: #355 arreglado (la leyenda, las notas y el Bestiario usan `stops()` y `strikes()`, la misma regla que la pelea; test que lo comprueba). CI en verde, listo para fusionar. Duda nueva: el `para: ['escudo_arcano']` del conjuro no hace nada (el Escudo solo para «área»); recomendado quitarlo en T3.4.
- 13 dic: #355 fusionado: **T3.3 hecha**. El usuario decide borrar el `para: ['escudo_arcano']` del conjuro (va en T3.4). Lanzada **T3.4** (agente ac3331dde52dbd5ad, worktree `/home/user/wt-t34v`, rama `claude/combate-t34-visor`; sube a menudo; puede partir en dos PR). Lleva: lienzo de «Ver la pelea», visor en directo, `BossFight` en el visor (lugar, hora J5, dos líneas, invocar, fases, marcas de T3.3, cámara ×5 y móvil, sonido), nombres de la dragona de hielo, el gancho del conjuro, la gruta en las expediciones y, si da tiempo, las peleas jugables de expedición. **Si se corta:** reanudarlo con SendMessage, o lanzar otro desde esa rama. El arte sigue retocando efectos en paralelo.
- 13 dic: T3.4 entrega el **PR #357** (un solo PR; trae el #356 de arte): «Ver la pelea» a aumento entero, visor en directo (`Guion`), `BossFight` en el visor (sitio y hora J5, dos líneas, invocar, fases, entrada y final, marcas de T3.3, cámara ×5/×3 con el grupo corrido, sonido, caras en las fichas), gancho del conjuro fuera, la gruta en las expediciones e intenciones en «Ver la pelea». T4.3 (peleas jugables de expedición) sin hacer. Sin Beta idéntico; `battle.ts`, `BossFightViejo`, `arenas.ts` y v1 intactos. 6 dudas: nombre de los esbirros en la barra, destello acortado, corrillo apretado en el móvil, T4.3 con la escena de la expedición, marcas solo en fichas con manadas, sonido en «Ver la pelea» de expedición.
- 13 dic: respuestas a las dudas de #357: 1 sí (nombres de esbirros); 2 ok; 3 **crítico**: que no quepa un jefe con sus esbirros en el móvil; prefiere alejar la cámara a apretar (regla: mayor aumento entero con el que caben todos con hueco entre bandos); 4 ok; 5 alejar la cámara antes que dejar enemigos fuera (si aun así no caben, solo en la barra); 6 sonido de la repetición en otra tanda. Pide poder probarlo: se añade un **«Campo de pruebas»** con Beta (elegir jefe, asalto o pelea de expedición, grupo y nivel; sin tocar el guardado). Retoques pedidos al agente de T3.4 en la misma rama. El usuario teme que la pelea se lea mal (muchas cosas a la vez); se le propone una maqueta de distribución (dos líneas por bando, hueco entre bandos, tope en pantalla) antes de F4.
- 13 dic: lanzadas las **maquetas de distribución** de la pelea (agente a318befe49c8802b9, worktree `/home/user/wt-dist`, rama `claude/combate-distribucion-maquetas`, sin PR hasta enseñarlas): hoy frente a la propuesta (dos líneas por bando, hueco en medio, aumento según quepan), en escritorio y móvil. **Idea del usuario:** quien pega cuerpo a cuerpo sale, pega y vuelve a su sitio; un guerrero en la segunda línea tarda más en ir y volver y ataca menos a menudo (encaja con CB8). Las maquetas lo enseñan en tiras de fotogramas, con cifras y dudas.
- 13 dic: maquetas de distribución entregadas (rama `claude/combate-distribucion-maquetas`, commit 23144d3, sin PR; `docs/maquetas/combate-distribucion/`). Al usuario en la página «Maquetas: la pelea repartida» (https://claude.ai/artifact/BHjAG9Fdj73itMCK7TpEHE; slug 535144cc-45bd-4ae6-ae20-afd6eb288b39, colección `respuestas`, R0–R7; fuente en el scratchpad `maquetas-dist-pag/`). Propuesta: hueco de 2 pasos, 1,5 entre líneas de héroes, cámara al mayor aumento que quepa (escritorio ×5 en todo; móvil ×2 con dos líneas enemigas), tope de 6 por bando, ida y vuelta a 5 pasos/s (guerrero detrás −26 %), muertos donde caen y la línea de detrás avanza si se vacía. Tras la aprobación: PR de docs con las respuestas y se programa en F4 (CB8).
- 13 dic: retoques de #357 hechos (nombres de esbirros, cámara que se aleja con `aumentoQueCabe` y sin apretar, manadas, **Campo de pruebas** en Ajustes con Beta: 6 jefes, una pelea por rumbo y el asalto; nivel; no toca la partida, `core/campo.ts`). CI en verde, sin conflictos, sin Beta idéntico. Listo para fusionar. 3 dudas nuevas: el asalto del campo con la gente de casa; dificultad del jefe = encargo de 3 pruebas a la medida del grupo (posible selector); más de 3 enemigos delante, en dos filas escalonadas.
- 13 dic: #357 fusionado (**T3.4 hecha: F3 cerrada**). El usuario acepta las 3 dudas nuevas (asalto con la gente de casa, dificultad a la medida del grupo, más de 3 delante en dos filas); nota: **una fila puede llevar 4** (héroes o enemigos) si hace falta; se aplica con la distribución en F4 (encaja con la (c) de la duda 5 de las maquetas). #358 del arte choca con main en `world/visor/gente.ts` (sus `this.sprs.push` frente a lo del #357): el usuario se lo pasa al agente de arte para que lo resuelva.

### 13 dic (noche): distribución

- #358 (luz en los efectos, del arte) fusionado.
- Respuestas a R1–R7 de la distribución anotadas en su README; PR #359 (solo docs).
- Ideas nuevas del usuario para F4: avanzan solo los héroes que prefieren ir delante (el cobarde nunca),
  4 por línea con zoom a mano (rueda y dos dedos), y la pelea arranca en pausa para colocar la
  formación, con «Listo» o 30 s.
- Aclarado: R0 sí; los enemigos cuerpo a cuerpo también avanzan; no hay tope y la cámara encuadra a todos (zoom a mano con un botón para volver a la automática); la pausa solo en las peleas en directo.

### 13 dic: F4 lanzada

- Tres agentes en paralelo: T4.1+T4.2 (un PR, rama `claude/combate-t41-t42`); T4.4, motor y escena
  (rama `claude/combate-t44-filas`); maquetas de la interfaz de F4 (rama `claude/combate-f4-maquetas`,
  `docs/maquetas/combate-f4/`, sin PR): formación, pausa con «Listo», zoom a mano, aviso de T4.3 y
  tácticas de T4.5. Tras aprobarlas: la interfaz de T4.4, T4.3 y T4.5. Al cerrar F4: un solo motor,
  retirar la arena vieja y congelar v2.
- Si se corta: comprobar las ramas en GitHub y relanzar la tarea que falte desde su rama.
- Maquetas de F4 entregadas: rama `claude/combate-f4-maquetas` (b0bae8f, `docs/maquetas/combate-f4/`, sin PR). Página «Maquetas: F4, formación, pausa y tácticas» (https://claude.ai/artifact/QHHRsoJSXpaa3C7antE4ci; slug bc8836d3-87eb-4a16-9c1e-21bc519c531b, colección `respuestas`, L0–L17; fuente en el scratchpad `maquetas-f4-pag/`). Esperando respuesta.
- #360 (T4.4) y #361 (T4.1+T4.2): sin conflictos entre sí ni con main. Con Beta el juego queda bastante más duro (#361: misiones 134→80, oro 1681→341, fallos en difícil 3,8→21 %; heridos que vuelven a casa). Propuesta: recalibrar una vez con los dos fusionados (T4.6), sin Beta no cambia nada.

### 14 dic

- #360 y #361 fusionados. Maquetas de F4 respondidas (todas (a) salvo L1 (b): la formación es de cada salida); respuestas e ideas para más adelante en el PR #362 (docs).
- Lanzados: interfaz de T4.4 (rama `claude/combate-t44-interfaz`, wt-f4c: formación en la hoja, pausa con «Listo» y objetivo por héroe, zoom a mano, carteles de la primera vez) y recalibrado con Beta + T4.3 (rama `claude/combate-recalibrado-t43`, wt-f4d; «Jugar» / «Auto-resolver»).
- Abiertas con el usuario: dejar una habilidad «en cola» mientras recarga (L4); «importante» solo en expediciones (L12); condiciones nuevas para T4.5 (L17). Luego: T4.5 (pestaña «Tácticas», como «macros»), tutorial de combate (diapositivas) y, al cerrar F4, un solo motor.
- #363: interfaz de T4.4 (formación en la hoja, pausa con «Listo» y objetivo, zoom a mano, notas de Fausto). Sin conflictos; 9 dudas en el PR (asaltos sin pausa porque su motor no tiene filas; la pausa sale también con «Auto»; habilidades apagadas en la pausa).
- #364: recalibrado con Beta + T4.3. Misiones +10 %, jefes ±1 %, oro −19 %, fallos en difícil 8,3 % (antes 3,4 %): falta decidir «perder la pelea = fracaso». Choca con #363: fusionar #363 primero y que el agente de #364 haga merge.
- #362 y #363 fusionados. El usuario da por buenas las cifras de #364: con «Pan comido», un 5 % de fallos en lo difícil es tolerable. La regla de perder la pelea se queda: si la prueba principal (la primera del encargo) sale bien, éxito parcial. El agente de #364 hace merge de main y adapta «Jugar» a la formación.
- #364 al día con main (merge 2a0832e), sin conflictos y CI en verde: listo para fusionar. Pendiente después: T4.5 (Tácticas) y respuestas a habilidad en cola (L4) e «importante» solo en expediciones (L12).

### 17 dic

- #364 fusionado. El usuario aprueba la habilidad en cola y que «importante» cuente solo en las expediciones.
- Nueva petición: el cuerpo a cuerpo salta hacia delante para pegar y hacia atrás al acabar, en vez de caminar; y el hueco entre bandos baja de 2 a 1,5 pasos.
- Lanzados: el salto y el hueco (rama `claude/combate-salto`, wt-f4e) y T4.5 «Tácticas» con la habilidad en cola (rama `claude/combate-t45-tacticas`, wt-f4f).
- Al cerrar F4: un solo motor, retirar la arena vieja y congelar v2.
- #365: salto del cuerpo a cuerpo y hueco de 1,5 pasos; jefes ±2 %; el guerrero detrás pierde ahora un 16 % (antes 26 %). Dudas: la carga vuelve andando; asaltos con Beta 82→76 %.
- #366: T4.5 «Tácticas» (abanico 3+3 a niveles 1/4/8, 5 condiciones nuevas, reglas, habilidad en cola). Con las de serie, cifras idénticas. Abanico sin calibrar; iconos provisionales; los ataques empiezan al 40 % (corregido lo que dije: solo las respuestas empiezan listas). No choca con #365.

### 19 dic: PARADO

- El usuario fusiona #365 y #366 y **para el combate**: al probarlo, le parece que tiene cosas de juego por turnos en un combate en tiempo real. Va a repensar la dirección antes de seguir. No lanzar nada más hasta que lo decida.
- Todo lo nuevo va tras Beta: sin Beta, el juego es el de antes, así que cualquier cambio de rumbo se puede hacer.
- Arte: lo lleva el usuario en otro chat; el orquestador solo le da los prompts.

### 19 dic: rumbo nuevo

- Decidido con el usuario el rumbo nuevo (autobattler con momentos clave): [`combate-rumbo.md`](combate-rumbo.md), con lo acordado, la medida de los jefes y el plan R1–R4.
- R1 (limpieza) en la rama `claude/gifted-mayer-eempkm`: el cuerpo a cuerpo se acerca y se queda (el cobarde sigue yendo y volviendo), formación automática, fuera intenciones con antelación, notas que paran, «Qué para qué» y la formación a mano; la pausa, solo con más de un enemigo.
- Queda de R1 para después: estilos sin uso de lo quitado (`styles.css`) y la telegrafía del asalto (`world/rooms/raid.ts`), que se rehace en R3.
- R1 fusionado (PR #372). R2, primer paso: reloj de la pelea ×1,6 y vida ×1,8 (curas al mismo peso); `npm run ritmo` mide cuánto dura cada pelea. Detalle en [`combate-rumbo.md`](combate-rumbo.md).
