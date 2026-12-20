# Obras, segunda vuelta: auditoría y propuesta (19 dic)

Pedido del usuario: «el menú deja mucho que desear, hay descontrol de qué salas son únicas y cuáles
se repiten; ampliar el salón a doble altura con salas encima es un calvario; el sistema es tedioso;
y me dicen que el rendimiento es horrible durante las obras». Idea suya: un **cajón** donde dejar
salas mientras se recoloca el resto. La primera vuelta (borrador, mover arrastrando, tramos de
escalera) está en [`obras-rework.md`](obras-rework.md).

## 1. Qué falla (visto en el código y jugando, móvil 420 × 860)

### 1.1 Únicas y repetibles: no se distinguen

- 12 de las 22 salas son únicas (`unique` en `src/data/rooms.ts`): recibidor, salón, tesoro,
  capilla, mapas, armería, forja, veteranos, torre, sastrería, alquimia, pintor. Las otras 10 se
  pueden repetir sin tope (dormitorio, servicio, enfermería, cocina, bodega, despensa, armas,
  tiro, biblioteca, almacén). **En la hoja no se dice en ningún sitio** cuál es cuál.
- La hoja mezcla dos cosas en la misma lista: «Construir X» y, para las únicas que ya tienes,
  «Ampliar X». Lo que sale hoy en una partida recién pagada:
  `Ampliar capilla — Primero hay que arreglarla`, `Ampliar salón — Ahí ya hay otra sala`,
  `Ampliar recibidor — Recibidor: no crece tanto` (el recibidor no crece nunca: no debería salir),
  `Ampliar torre del vigía` (tampoco crece). Son 9 filas apagadas de 22 que no explican nada.
- Las repetibles no dicen cuántas tienes («Cocina» igual con 0 que con 4), ni si otra más aporta.
- Juntar salas es invisible: una cocina nueva al lado de otra **de nivel 1** se funde y cobra como
  ampliación; al lado de una de nivel 2 sale una cocina aparte de nivel 1 pegada. Mismo gesto,
  resultado distinto.
- Ampliar tiene dos caminos: la fila «Ampliar X» (solo únicas) y las casillas «+» al tocar una
  sala (todas). La tarjeta de la sala (`RoomMenu.tsx`) no tiene botón «Ampliar».
- El documento de salas dice «recibidor: 2 como mucho», pero el código lo hace única. Decidir.

### 1.2 Lo tedioso: casos de uso

| Caso | Hoy | Pasos |
| --- | --- | --- |
| Salón a doble altura con el dormitorio encima (la taberna del tío) | La casilla «+» de arriba sale tachada: «Ahí está el dormitorio». Hay que mover el dormitorio a un sitio libre **de su mismo ancho** (2), que a menudo no existe; si no, tirarlo (pierdes la mitad) y rehacerlo | 6–10, o imposible sin perder oro |
| Mover una sala a donde hay otra | No se puede: el destino tiene que estar libre. No hay «intercambiar» | Mover A a un hueco temporal, B a su sitio, A al de B |
| Quitar una sala que sostiene otras | «Voladizo» al pagar, sin decir cuáles ni cómo arreglarlo | Prueba y error |
| Mover o quitar una sala obligatoria (salón, tesoro) | Botón «Quitar» que la hace desaparecer del borrador; no queda claro que hay que volver a ponerla ni desde dónde | Buscarla en la hoja |
| Ampliar una sala rota | Fila apagada «Primero hay que arreglarla» | Salir de la hoja, tocar la sala, Mejorar, volver |
| Encoger una sala (para dejar un hueco) | No existe | Tirar y rehacer más pequeña |
| Ampliar hacia un lado ocupado | Tachado «Ahí está X» | Igual que el salón |
| Excavar varios huecos | De uno en uno | n toques |

### 1.3 La pantalla

- En el móvil la hoja tapa **la mitad de abajo de la escena** (ver captura del modo obras): justo
  donde están el sótano y los huecos para excavar, y donde hay que tocar para colocar.
- Al tocar una sala con la hoja abierta es fácil darle a un filtro o a una fila.

### 1.4 Rendimiento (medido)

Lo que se hace en el modo obras en cada cambio del borrador (y al cambiar de filtro):

1. **La hoja calcula todos los sitios de las 22 salas** (`BuildSheet` → `targetsFor` por tipo)
   solo para saber si hay alguno y su precio. Cada sitio es un `planBuild` completo: copia entera
   del edificio (`structuredClone`), `problem()` y el recorrido de paso (`cutOff`). Medido en PC:
   **48 ms** por pasada; en un móvil corriente, 5–10 veces más (**0,25–0,5 s de tirón** en cada
   obra apuntada, cada deshacer y cada filtro).
2. Mover: lo mismo para cada posición posible de la sala (~90 planes).
3. **La lámina de marcas se repinta y se sube a la GPU en cada fotograma** mientras dura el modo
   obras (siempre hay casillas: las de excavar y solares), aunque no cambie nada:
   `texSubImage2D` de una lámina del tamaño de la pantalla se lleva ~15 % de cada fotograma.
4. El camino de los bandidos se recalcula con cada cambio y se pinta animado todo el rato.
5. `tryWorks` rehace todo el borrador desde el principio en cada paso (barato ahora; crece con
   la pila).

No se puede medir aquí la GPU de un móvil de verdad: falta saber en qué aparato lo notan (y si es
tirón al tocar o va lento todo el rato). Para eso está el medidor (Ajustes › Modo prueba ›
rendimiento), que desde el 20 dic dice también el tirón más largo de los últimos 5 s.

## 2. Propuesta

### A. Catálogo claro: únicas, repetibles y cuántas

- Cada fila dice lo que es con una etiqueta: **«Única»** o **«Tienes 2»**. Las únicas que ya
  tienes **salen de la hoja** (no son algo que construir); están en el edificio y se amplían desde
  su tarjeta. Si se han quitado al cajón, salen arriba como «En el cajón».
- Tope por rango para las repetibles (a decidir): por ejemplo, cocina y bodega 2 / 3 / 4 según
  rango. Evita el «poner de más» sin sentido y da una meta al subir de rango. Alternativa: sin
  tope, pero diciendo lo que aporta la siguiente («+8 raciones al día»).
- Fuera las filas que nunca se pueden hacer (ampliar el recibidor o la torre).
- Fundir salas: siempre igual. Propuesta: al construir junto a una igual, **se funde siempre** y
  la parte nueva sube al nivel de la otra pagando la diferencia (el precio lo dice antes de
  tocar: «Ampliar cocina · 180»). Nunca dos salas iguales pegadas sin juntar.

### B. El cajón (idea del usuario)

Una bandeja abajo, en el modo obras, con las salas que se han sacado del edificio:

- **Guardar:** en la tarjeta de la sala, botón «Al cajón» (o arrastrarla a la bandeja). Gratis y
  sin perder el nivel. Las obligatorias (salón, tesoro, recibidor) también.
- **Sacar:** se arrastra de la bandeja a la escena (o se toca y brillan sus sitios), como mover.
- **Pagar** sigue bloqueado mientras quede algo en el cajón, con «Coloca o tira lo que hay en el
  cajón». Al salir sin pagar, todo vuelve a su sitio (es el borrador).
- Sustituye al «Quitar» de las obligatorias y hace posibles los cambios grandes sin hueco libre.
- Encaja con el núcleo: el borrador ya deja salas sin paso (`laxly`); el cajón es una lista
  `stash` en el borrador con las salas sacadas. Mover pasa a ser «sacar + poner» por dentro.

### C. Ampliar empujando lo que estorba

La casilla «+» sobre una sala ocupada ya no sale tachada: dice **«Ampliar · 300 (el dormitorio va
al cajón)»**. Al tocarla, lo que estorba va al cajón y la sala crece. El caso del salón queda en
2 toques: «+» encima del salón, y arrastrar el dormitorio del cajón a su sitio nuevo.

Igual con **soltar una sala encima de otra del mismo tamaño: se intercambian**; si no es del
mismo tamaño, la de debajo va al cajón.

### D. Apoyos: decir qué cae y ofrecer arreglo

Si sacar o mover una sala deja otras en el aire, esas salas se marcan en rojo con «Sin apoyo» y
el aviso de Pagar las nombra. Opción a decidir: que **caigan solas al cajón** al sacar la de
abajo (más cómodo, pero el jugador puede no entender por qué desaparecen) o solo marcarlas.

### E. La tarjeta de sala, completa

Botones: **Mejorar · precio** (o «Arreglar»), **Ampliar** (enciende sus «+»), **Mover**, **Al
cajón**, **Tirar · recuperas N**. Encoger (quitar un hueco de un borde, recuperando su parte) en
las de más de un hueco. Una sola forma de ampliar para todas.

### F. La hoja, más baja

En el móvil, una **tira** de tarjetas (icono, nombre, precio, «Única» / «Tienes 2»), de una fila
con desplazamiento lateral y los filtros como iconos, en lugar de la lista que tapa media
pantalla. La lista larga con la descripción, al mantener pulsado o con «Ver todas».

### G. Rendimiento

1. La hoja solo pregunta **«¿hay algún sitio y cuánto cuesta lo más barato?»** y para al primero;
   y solo para lo que se ve (el filtro elegido). Caché por borrador.
2. Antes de copiar el edificio, comprobaciones baratas (hueco ocupado, fuera del solar, planta
   baja, nivel de rango); `problem()` solo con lo que pasa ese filtro.
3. Lámina de marcas: repintar y subir solo cuando cambian la cámara, las casillas o el ratón
   (marca de «sucio»), no cada fotograma.
4. Camino de los bandidos: solo al tocar el tesoro o la puerta, o con un botón «Ver por dónde
   entrarían»; no siempre en obras.
5. Contador de fps/ms en `#debug` y pedir a los probadores el aparato.

## 3. Lo que tiene que decidir el usuario

Se contesta en la página «Obras: decisiones» (https://claude.ai/artifact/GXvdn2mnmJ98wrebF4yw4d;
respuestas en su base, colección `respuestas`, un documento por pregunta; copia en
`tools/obras-decisiones.html`), con maquetas y la opción recomendada.

1. **Cajón:** ¿bandeja con arrastre (B) como se propone? ¿Las obligatorias también pueden ir?
2. **Ampliar empujando (C)** e **intercambiar al soltar encima:** ¿sí?
3. **Topes de repetibles (A):** ¿con tope por rango, sin tope, o sin tope diciendo lo que aporta?
4. **Fundir (A):** ¿siempre, subiendo la parte nueva al nivel de la otra pagando la diferencia?
5. **Apoyos (D):** ¿lo que queda en el aire cae solo al cajón, o solo se marca en rojo?
6. **Recibidor:** ¿uno (como el código) o hasta dos (como decía el plan)?
7. **Encoger salas (E):** ¿sí?
8. **Hoja en tira (F)** en el móvil: ¿sí?

### Respuestas de la ronda 1 (19 dic)

1. Cajón: sí, también las obligatorias, **menos el recibidor** (es la puerta, fijo).
2. Ampliar empujando: sí, eligió «preguntando»; idea suya: la sala se encoge en una tarjetita que
   vuela al cajón. → Ronda 2, pregunta 10 (preguntar o no, igual para empujar y para cambiar).
3. Cambiar de sitio: sí; si no cabe, ¿al cajón automático o con aviso? → pregunta 10.
4. Topes: sin tope, diciendo lo que aporta; revisar cuáles son únicas (la cocina, quizá única).
   → Pregunta 11, tabla sala a sala.
5. Fundir: sin elegir; prefiere lo de Fallout Shelter (aparte y se juntan al subirla al nivel
   de la otra), que es lo que ya hace el núcleo. → Pregunta 9.
6. Apoyos: marcar en rojo con «Al cajón»; y poder arrastrarla (sí, como cualquier sala).
7. Recibidor: uno; idea suya: recibidor a dos alturas con balcón para tiradores en los asaltos.
   → Pregunta 12.
8. Tarjeta, encoger y tira: todo; revisar tamaños en móvil y PC.

Ronda 2 (preguntas 9–13, en la misma página): fundir a lo Fallout Shelter, avisar o preguntar lo
que va al cajón, únicas y repetibles sala a sala (`respuestas/salas`, campo `mapa`), recibidor con
balcón, y el arte de la hoja (miniaturas sacadas de la escena, icono o ilustración nueva).

### Respuestas de la ronda 2 (19 dic): todo decidido

9. **Fundir:** como Fallout Shelter (como hoy): aparte, y se juntan al subirla al nivel de la
   otra. **Sin aviso** en la casilla.
10. **Lo que va al cajón sin pedirlo** (ampliar empujando y soltar encima): **sin pregunta**; la
    casilla o la sombra lo dicen antes y la sala se encoge en una tarjetita que vuela al cajón.
    Sustituye al «preguntando» de la pregunta 2.
11. **Únicas:** recibidor, salón, tesoro, **cocina**, **bodega**, capilla, mapas, armería, forja,
    torre, sastrería, alquimia y pintor. **Repetibles:** despensa, almacén, dormitorio, servicio,
    enfermería, armas, tiro, biblioteca y **veteranos** («no tiene sentido que sea única»).
    Cocina y bodega únicas: comprobar antes con `npm run sim` que una de 3 huecos da para el final.
    Partidas con dos cocinas o dos bodegas: se respetan (no se tira nada); solo no se construyen más.
12. **Recibidor con balcón:** en la tanda de combate; apuntado en
    [`../encargos/combate.md`](../encargos/combate.md) (F5). **Hecho en obras (20 dic):** crece a
    dos alturas con una pasarela de la escalera a la puerta del balcón, y el balcón por fuera, sobre
    el patio (elegido entre bocetos: el balcón de la C y, dentro, solo la pasarela).
13. **Arte de la hoja:** miniaturas sacadas de la escena (una por sala, a nivel 1, generadas con
    la herramienta de capturas), con nombre, precio y «Única» / «Tienes N» / lo que aporta.

## 4. Orden propuesto

1. **Rendimiento (G 1–4)**: no cambia nada del juego y alivia ya. Un PR.
2. Catálogo y tarjeta (A, E, F) y el cajón con ampliar empujando e intercambiar (B, C, D):
   núcleo con tests (`stash` en el borrador, `planStash`, `planUnstash`, `planSwap`, extender
   empujando), luego interfaz. Sin cambiar el formato de partida (el cajón solo vive en el
   borrador; `worksDraft` guarda los pasos).
3. Ronda de pruebas con el usuario en «Jarro: pruebas».

## 5. Progreso

- [x] **Rendimiento, primera tanda** (G1–G4). La hoja ya no calcula todos los sitios de cada
  sala: `buildChoice` para en el primero, y `spotIssue` descarta sin copiar la casa los huecos
  imposibles (también al mover y en `whyNoSpot`). En PC, de 18–38 ms a 2–4 ms por cambio. La
  lámina de marcas no se repinta si solo hay casillas y no han cambiado (`topKey`). El camino de
  los bandidos, en obras, solo con la puerta o el tesoro elegidos. Tests en
  `obras-rapido.test.ts`. G5 ya existía: el medidor (Ajustes › Modo prueba › rendimiento).
- Visto al medir, sin tocar: el cielo (8 veces por segundo) y la lámina de partículas (cada
  fotograma, por el humo) se suben enteros a la GPU **dentro y fuera** de obras; en reposo el
  modo obras no va más lento que fuera (aquí, sin GPU de verdad). Si en el móvil sigue lento,
  pedir las cifras del medidor y el aparato.
- [x] **Núcleo** (19 dic). El cajón: `Building.stash` (solo en el borrador; no se paga con algo
  dentro), acción `stash`; se saca con `move` y se tira con `demolish`. Ampliar empuja al cajón lo
  que estorba (`planExtend`); soltar sobre una sala del mismo tamaño las cambia y, si no, la de
  debajo va al cajón (`planMove`); volver a su sitio de antes no paga mudanza. Encoger: acción
  `shrink` (`planShrink`). Apoyos: `unsupported()`; en el borrador lo de alrededor puede quedar
  en el aire (lo que se pone, no) y se avisa al pagar (`obras.sin_apoyo`). Las que no pueden
  faltar no se tiran: van al cajón. Únicas: cocina y bodega; los veteranos se repiten; la regla
  se mira al construir (`planBuild`), así las partidas con dos cocinas siguen valiendo. La gente
  de una sala del cajón sigue siendo suya (`tidyJobs`). Tests en `src/core/cajon.test.ts`.
- [x] **Interfaz mínima** para que no quede a medias: el cajón en el pie del modo obras (tocar
  para colocar, papelera para tirar), «Al cajón» en la tarjeta de sala y las casillas que dicen
  lo que pasa («Cambiar con…», «Ampliar salón (dormitorio, al cajón)»).
- Cocina única, a ojo: la simulación solo cubre la deuda (28 días). Con 3 huecos a nivel 3 y 6
  cocineros de Maña 4 (oficio ×1,5) salen unas 108 raciones al día; el consumo con 30 héroes, 10
  trabajadores y unos 30 visitantes ronda 70. Mirarlo en partidas largas.
- [x] **Interfaz, primera tanda** (19 dic):
  - La tarjeta de la sala va **debajo** de ella (dentro, abajo, si no cabe; encima solo si
    tampoco), así no tapa el «+» de encima. Botones: Mejorar, Mover, **Encoger**, Al cajón, Tirar.
    Ampliar son los «+» de la escena.
  - **Encoger**: franjas coral en los bordes que se pueden quitar, con lo que devuelven (pick
    `shrink`). Al encoger, se vuelve a la sala.
  - Las casillas se calculan **dentro del borrador** (`inDraft`, `trying`): encoger lo recién
    ampliado devuelve lo que costó y la mudanza ya pagada no se cobra otra vez. Encoger cuenta
    hueco a hueco contra la forma de antes (`draft.shape`): ampliar arriba y encoger de lado
    devuelve la parte nueva entera y la vieja a mitad.
  - **Salas en el aire**, en rojo (con el resto de casillas del modo obras); al tocarlas se elige
    la sala y su tarjeta dice «Sin apoyo» con «Al cajón» resaltado.
  - **Cajón**: las salas se arrastran de él a la escena (silueta verde donde cabe) o se tocan;
    al mover una sala, la barra ofrece «Al cajón» (se suelta encima o se toca). Lo que va al cajón
    (guardarla, o empujada) vuela hasta él en una tarjetita.
  - **Hoja**: las únicas que ya tienes no salen (se amplían tocándolas); cada fila dice «Única» o
    «Tienes N». Si una pestaña se queda vacía, lo dice.
  - **Dos cocinas** (partidas de antes): la tarjeta lo dice («Única: tienes 2 de antes; si tiras
    una, no podrás hacer otra»). No se toca nada.
  - Tests: `src/world/rooms/obras-casillas.test.ts`.
- [x] **Hoja en tira con miniaturas** (19 dic): una tarjeta por obra con la sala a nivel 1, de
  día y sin gente (112×92, a 1:1), nombre, precio y «Única» / «Tienes N»; lo que hace, al
  mantenerla pulsada (o con el ratón encima); lo que no se puede, apagado y con candado (al
  tocarla, el porqué). Corre de lado (con la rueda, en PC). Escalera y jardín, con su icono.
  Las miniaturas están en `src/assets/miniaturas/` (`src/ui/miniaturas.ts`); para rehacerlas:
  `NIVELES=1 node tools/shots/galeria.mjs <carpeta> 4173` y `python3 tools/shots/miniaturas.py
  <carpeta>`. Si cambia el arte de una sala, hay que rehacer su miniatura.
- **Siguiente:** revisar tamaños con `tools/shots/tallas.mjs`; arrastrar con pulsación larga una
  sala sin elegirla antes; ronda de pruebas con el usuario.

## 6. Tanda de cierre (plan, 19 dic)

Revisado lo que enseña a hacer obras. Está desfasado:

- **Tutorial de obras** (`src/core/tutorialObras.ts`, `tutorial_obras.yaml`): funciona, pero
  enseña el camino largo (solar → mudar la cocina → ampliar el salón → excavar → ampliar la
  cámara → pagar). No enseña el cajón, que ahora es lo que ahorra pasos.
- **Guía** (Ajustes › «Repetir tutoriales», `src/data/guides.ts`, `guias.yaml`, capturas de
  `tools/shots/guia.mjs`): las 10 capturas son de una interfaz de hace varias tandas (menú con
  iconos encima de la sala, hoja de botones). «Ampliar» dice «el hueco tiene que estar libre»
  (ya no es verdad). No hay tarjetas del cajón, encoger, salas en rojo ni únicas/repetibles.
- **Ficha de la sala** fuera del modo obras (`RoomWorks` en `RoomPanel.tsx`): «Tirar» en el
  salón o la cámara pregunta «¿Quitarla del plano?» y el núcleo ya no lo deja (error); «Ampliar»
  dice «no hay hueco libre» cuando en obras se podría empujando.
- Textos sueltos que ya no se usan: `barra.roommenu.quitar`, `quitar_hay_que_ponerla`,
  `paneles.room.quitarla_del_plano_antes`.

Plan, un PR, en este orden (las capturas de la guía al final, sobre la interfaz ya cerrada):

1. **Ficha de la sala:** las que no pueden faltar no ofrecen «Tirar»; «Ampliar» se calcula como
   en obras (con «(cocina, al cajón)») y al tocarlo abre el modo obras con la obra apuntada.
2. **Pulsación larga:** en obras, mantener el dedo quieto ~0,35 s sobre cualquier sala que se
   pueda mover la coge sin elegirla antes. Tocar sigue eligiendo; arrastrar rápido, mueve la vista.
3. **Tutorial de obras con el cajón** (recomendado; alternativa: dejar el camino y solo retocar
   textos): solar → **ampliar el salón (la cocina vuela al cajón)** → **sacar la cocina del cajón
   y llevarla al solar** → excavar → ampliar la cámara → pagar. Mismo número de pasos; enseña
   ampliar empujando y el cajón. Veto, `obrasPath`/`obrasCost` y sus tests al día; es y en.
4. **Guía nueva** (13 tarjetas, capturas rehechas con `guia.mjs` jugando el tutorial nuevo):
   abrir · solar · ampliar (lo que estorba va al cajón) · cajón (arrastrar o tocar para colocar;
   no se paga con algo dentro) · mover (soltar encima de otra = cambiarlas) · encoger · en rojo
   (sin apoyo) · excavar · construir (la tira: «Única», «Tienes N», mantener pulsada para ver qué
   hace) · pagar · falta · guardar · seguir.
5. **Tamaños** con `tools/shots/tallas.mjs` (móvil bajo 360 × 640, móvil, tableta, PC): la tira
   mide 248 px de alto; en pantallas bajas, quizá tarjetas sin la fila de etiqueta.
6. Limpiar los textos sin uso; `docs/salas/README.md` y este documento al día.

Pruebas: tests del tutorial (`tutorialObras`), uno de la ficha (sin «Tirar» en las fijas) y el
recorrido en el navegador (tutorial entero en móvil, guía, tallas).

### Progreso de la tanda de cierre

- [x] **Ficha de la sala:** `RoomWorks` (Ampliar/Mover/Tirar en `RoomPanel.tsx`) era código muerto:
  `App` nunca le pasaba `onWork`/`onMove`, así que no salía. Se ha quitado entero, con sus textos y
  su CSS. Las obras se hacen solo desde el modo obras.
- [x] **Pulsación larga** (`RoomScene.holdRoom`, `LONG_PRESS = 350`): en obras, dejar el dedo
  quieto sobre una sala que se puede mover la coge (vibra y suena); soltar sin moverla no hace
  nada. Arrastrar rápido sigue moviendo la vista.
- [x] **Tutorial con el cajón:** martillo → solar → «+» del salón (la cocina vuela al cajón) →
  tocar la cocina del cajón y soltarla en el solar → excavar → cámara → pagar (351, igual).
  `o-mudar` fuera; `o-cajon` nuevo (veto: «primero, la cocina del cajón»). Probado entero en el
  móvil, tocando y arrastrando. Arreglo de paso: `showTarget` ya no vuelve a la última sala
  enfocada cuando la barra cambia de alto.
- [x] **Guía nueva:** 13 tarjetas y capturas rehechas (`SOLO=obras node tools/shots/guia.mjs`,
  que ahora junta los marcos con los de expediciones en vez de pisarlos).
- [x] **Tamaños:** bien de 360 × 640 a PC. Al preguntar si se sale, «Salas» se esconde (en el
  móvil no cabían Salas, Guardar y Descartar con el texto).
- [x] **Móvil** (tras #370): al abrir obras la vista baja lo que sube la barra; tumbado, tarjetas
  con la miniatura al lado y el pie más estrecho; en pantallas bajas, miniaturas más pequeñas; el
  menú de la sala nunca fuera de la pantalla. Tutorial de obras jugable de 360 × 640 a tumbado
  (740 × 360): sin catálogo ni botones del menú, y la nota encima de la barra (o a la derecha,
  tumbado) contando como lo que tapa. La bandeja del tablón, tumbada, en una fila baja.

### Retoques tras #371 (feedback del usuario, 19 dic)

- [x] **Tirón al abrir obras con borrador:** la fachada del borrador se precalienta en un rato
  libre (`RoomScene.prewarm`, desde `App`). Medido con la CPU 6× más lenta: de ~1,4 s a ~0,9–1 s el
  primer fotograma. Lo que quedaba (repintar `roomBox`/patio al
  cambiar el edificio), hecho con caché por sala: ver «Rendimiento, segunda parte» abajo.
- [x] **Catálogo:** las únicas ya puestas salen en gris con «Ya la tienes» (al final de su
  pestaña; Comida: despensa, cocina y bodega; Talleres: los cuatro). Cada miniatura lleva el icono
  de su sala en un cuadradito arriba a la izquierda.
- [x] **Descripción:** con ratón, una etiqueta al pasar por la tarjeta; en el móvil, al tocarla, un
  aviso con la descripción y (las 3 primeras veces) que se puede arrastrar. La tarjeta se arrastra
  hacia arriba a la escena con su miniatura siguiendo el dedo.
- [x] **Cajón lateral** (`WorksDrawer`): pestaña a la izquierda de la escena con cuántas hay; abre
  un panel con tarjetas (miniatura, icono, nombre y papelera dentro). Al mover una sala (o
  cogerla con pulsación larga) sale un hueco «Suéltala aquí» (`data-drop`: la escena cede la
  suelta a la interfaz aunque debajo haya casilla). Lo que va al cajón vuela con su miniatura
  hasta la pestaña, que da un saltito. En el tutorial de obras se ve abierto si hay algo dentro.
- [x] **Menú de sala compacto:** una fila de botones pequeños con icono y palabra corta (Mejorar
  con precio, Mover, Cajón, Encoger, Tirar al final, un poco aparte); lo largo, en su ayuda
  (`title` / pulsación larga). «Ver toda la sala», icono ⓘ junto a cerrar.
- [x] **Miniaturas:** faltaba la del almacén (salía con su icono); sacada con la galería (`SLOTS`
  de `galeria.mjs` la incluye) y un test que pide una para cada sala (`ui/miniaturas.test.ts`).

### Pendiente para al acabar todo (pedido del usuario, 19 dic)

Orden (usuario, 20 dic): rendimiento → jardín → detalles menores → animaciones de la guía.

- [x] **Jardín** (20 dic). Las piezas y el claustro, con miniatura en la tira (`ui/miniJardin.ts`:
  su dibujo de la escena sobre césped liso, lo bajo al doble; se hace al vuelo y se guarda). Quitar
  ya se podía, pero escondido (elegir la misma pieza y tocar su hueco): ahora hay una tarjeta
  «Quitar» (si hay algo puesto) que marca solo lo puesto, piezas y la planta de arriba del claustro.
  Las piezas siguen gratis.
- **¿Animaciones en la guía?** Aplazado (usuario, 20 dic): apuntado como mejora de futuro en
  [`futuro.md`](../futuro.md) § 2.
- [x] **Rendimiento, segunda parte** (20 dic). Medido al abrir obras con borrador (CPU 6×, 3
  pasadas): `setModel` de ~430–460 ms a ~250–285; la tarea más larga de ~440–650 a ~340–440; lo
  que pasa del fotograma normal, de ~660–1340 ms a ~140–470. Cómo:
  - La pared del fondo (con sus ventanas y lo tocable), el suelo y los muebles de cada sala, en
    caché por sala (`memo` con la sala entera y el aspecto del salón en la clave): al abrir obras
    y en cada obra solo se repintan las salas que cambian. La que se está pintando, fuera (el
    pintado escribe en su textura).
  - El precalentado del borrador hace también el corte de la fachada, los árboles y las matas
    (se corren con un solar nuevo).
  - Iconos: un `<path>` por color en vez de un `<rect>` por píxel (miles de nodos menos en toda
    la interfaz; pintar la hoja de obras, de ~60 a ~40 ms sin frenar).
  - Lo que queda en `rebuild` es crear los objetos de three.js (~50 ms sin frenar); hacerlo por
    partes pide que cada sala tenga su grupo y sus materiales propios: no compensa por ahora.
- [x] **Vista desde fuera** (usuario, 20 dic): alejar del todo congelaba ~1 s la primera vez, al
  pintar la pared de fuera (`outsideFace`, ~140 ms aquí sin frenar). Ahora se hace en un rato
  libre tras montar la escena (`coverIdle`), con su textura ya subida: el primer fotograma de
  fuera pasa de ~164 ms a ~21.
- [x] **Detalles vistos al probar:** la tarjeta que vuela al cajón sale ya de donde se soltó la
  sala; el menú de sala que no cabe ni encima ni debajo va a un lado de la sala o, si tampoco,
  dentro de ella (nunca sobre la barra); con el cajón abierto, los avisos de arriba se centran en
  el hueco entre el cajón y los botones de la derecha.
- [x] **Pagar obras** (usuario, 20 dic: «la pantalla se queda a oscuras, se congela y luego
  aparece la sala construyéndose»). Medido aquí (sin GPU): el fotograma de pagar, de ~650 ms a
  ~380. Cómo:
  - La escena va con la partida en el mismo render (`shownGame` en `App.tsx`): antes, al pagar,
    se rehacía el edificio dos veces, la primera con el de antes de las obras. Ahora el
    borrador que se veía es ya el edificio pagado y no se rehace nada.
  - Texturas pequeñas compartidas por contenido (`Look.byContent`): umbrales, jambas, hojas de
    puerta y figuras ya no se suben de nuevo en cada reconstrucción (de ~420 subidas a ~37).
  - La clave de la caché por sala solo lleva del aspecto del salón lo que esa sala pinta
    (`lookKey`): el oro del tesoro cambia al pagar y repintaba todas las salas.
  - Los sombreadores de lo que aún no se ve (halos de farol...) se compilan en un rato libre
    (`warmPrograms`): uno se compilaba al pagar, con la cámara yendo a la sala.
  - El velo del andamio entra poco a poco y es más claro (0.5 en vez de 0.7 de golpe).
- [x] **Barandillas de detrás** en el balcón del recibidor y en la pasarela de dentro (esta, en el
  borde de las tablas: la pasarela va suelta, lejos de la pared del fondo).
