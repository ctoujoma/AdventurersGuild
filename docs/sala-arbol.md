# La sala del árbol (investigar habilidades): estado

Encargo: `docs/encargos/sala-arbol.md`. **En `main` desde el 24 dic (PR #403), todo con Beta.** Las
cifras de lo que cuesta, abajo («Cuánto cuesta»); lo que queda, al final.

## Paso 1: lo leído (21 dic)

- Salas: `src/data/rooms.ts` (tipo, `maxW`, `maxH`, `place`, `unique`) y costes en
  `ROOM_COST`; las salas nuevas se abren con un rango en `LEVEL_RANK` (sastrería y pintor con
  hierro, alquimia con plata). Las obras nuevas se abren al pagar la deuda (día 28).
- Talleres: avanzan en horas de jornada, también con el juego cerrado; los mueve un trabajador
  con oficio y su Maña (`core/crafting.ts`, `core/workers.ts`).
- Economía (`npm run auditoria`, 20 partidas): caja ≈1.650 el día 28, 6.000 el 42, 14.500 el 56
  y 25–39 mil del 70 en adelante; se pierden ~50 mil por partida con la cámara llena. Primer héroe
  a nivel 5 hacia el día 21, a 8 el 35, a 12–13 el 56 y a 15 el 70. Rango oro hacia el 35,
  leyenda el 56. Hierbas valen 25 y el cristal 40 (este, de expediciones de 3 días o más).

## Paso 2: página para decidir (en revisión)

https://claude.ai/artifact/4vGmoAkEtyDDN7suCS1RaC (fuente: `tools/r3-sala-arbol.html`). Maqueta
tocable de la ventana (puestos, cola, pestañas por clase, árbol con sus estados, ficha del nodo) y
12 puntos: nombre (El Roble / Escuela de Maestros / Archivo de Gestas / Sala de Técnicas),
dirección artística (el roble que atraviesa la casa / sala de los maestros / archivo de gestas),
tamaño (1→3 huecos, un puesto por hueco), desde cuándo (tras la deuda con hierro; niveles 2 y 3
con plata y oro), quién trabaja (un cronista con Maña), cola (hasta 5, se paga al ponerla),
costes por nivel del nodo (5: 150 oro y 1 día; 8: 350, 2 días y 3 hierbas; 10: 600, 2 días y 5
hierbas; 12: 1.000, 3 días y 2 cristales; 15: 2.000, 4 días y 4 cristales: ~52 mil todo el
árbol), qué da cada nivel de sala (hasta nodos 8 / 12 / 15), la ventana y el aviso, clase sin
héroes (lo visto sigue visto: pediría a 4d-1 guardar los nodos vistos), pergaminos en la ventana
y Beta/guardado.

**Ventana elegida (23 dic):** la propuesta A del panel «Habilidades», el árbol que crece hacia
arriba (maqueta https://claude.ai/artifact/9Sq2ZAPPSBPvfomh9dzZ1n; fuente en la rama
`claude/gifted-tesla-pg151d`, `docs/maquetas/habilidades/`: `sala.js`, `estilo.css`, se abre con
`elegida.html`). Sustituye a la maqueta de mi página, que ahora la enseña en vivo; el punto 9 queda
como decidido salvo el escritorio (¿ventana ancha con las dos ramas?). Puntos nuevos: 13 («Ver el
árbol» sin sala: propuesta, abrirlo solo para mirar con «Construye El Roble para investigar» donde
van los puestos) y 14 (maestrías: propuesta, se investigan a mitad de precio). Es una maqueta: el
código saldrá de lo que ya hay en el juego, y no se empieza hasta tener las respuestas.

**Cómo se abre desde la ficha (propuesta para el agente principal, por acordar):** la ventana de la
sala recibe `{ cls: ClassId; rama?: RamaId; nodo?: string; vuelve?: { heroId: string; ranura?: string } }`.
«Ver el árbol» pasa `cls` y la `rama` del héroe; «Ver en la sala», además, el `nodo` (id de
`arboles.ts`), que sale elegido con su detalle abierto. Con `vuelve`, la ventana pinta la flecha con
la cara del héroe y al tocarla vuelve a su ficha, a «Habilidades», con esa ranura marcada. Sin
`rama`, la primera de la clase; sin sala construida, la misma ventana solo para mirar (punto 13).
Los vistos por clase, en `ArbolState` (los guarda 4d-1); la cola y los puestos, en un campo mío
aparte.

## Respuestas del usuario (23 dic)

1. **Nombre: El Roble** (The Old Oak). Idea suya: una extensión a la derecha de la escena, detrás
   del segundo edificio (el anexo): un roble grande y antiguo que atraviesa un edificio grande y
   roto; se paga para arreglarlo. Mandará imágenes de referencia.
2. **Estilo:** ninguno del todo. Que el roble atraviese la sala o que la sala esté hecha alrededor
   del roble, y dentro algo de **ritual y aprendizaje** (como la de los maestros, pero sin ser un
   aula).
3. **Tamaño:** única, de 2 o 3 huecos (por decidir), fija. Al mejorarla **crece hacia arriba**, y
   cada planta abre más hondo el árbol: los umbrales de nivel del árbol se combinan con el nivel de
   la sala.
4. **Desde cuándo:** tras la deuda, con hierro (2 y 3 con plata y oro). Siempre en el mismo sitio,
   no se mueve. Duda: ¿pide el anexo o se llega sin él?
5. **Quién:** el **cronista** y un héroe que ayuda **muy poco** (no es especialista). Al arreglarla,
   aviso como los del tutorial («hace falta un cronista») y una carta con un encargo de historia,
   «Rescatar al cronista».
6. **Una sola investigación a la vez**, con cola.
7. **Costes:** como la tabla, pero vigilar el reparto por niveles: los árboles serán extensos (lo
   quiere así).
8. Ver 3.
9. Sin responder (escritorio).
10. **A**, pero no lo tenía claro: explicarlo mejor.
11. Vale. 12. Vale. 13. **A** (solo mirar). 14. **A** (maestrías a mitad de precio).

**Segunda tanda (23 dic):** **3 huecos** y **sin pedir el anexo** (se ve en ruinas desde el
principio, a la derecha del todo, y se llega por la planta baja). Referencia de cómo queda a nivel
3, con un patio entre el anexo y El Roble: `encargos/capturas/roble-referencia.webp`. Paso 3
hecho: encargo de arte en [`encargos/arte-roble.md`](encargos/arte-roble.md) (nivel 0 en ruina, 1 a
3 una planta más cada uno, dentro ritual y aprendizaje, una cinta por habilidad investigada).

**Tercera tanda (23 dic):** vale al cronista (aviso de tutorial, encargo «Rescatar al cronista»,
único; el héroe ayuda un 15 %) y al ritmo (precio por umbral, +25 % por planta); patio de **2
huecos** entre el anexo y El Roble (huecos 15 y 16; El Roble, del 17 al 19); en escritorio,
**ventana ancha** con las dos ramas. Idea del usuario: **orbes que brillan como frutos por el
árbol, uno por habilidad investigada, del color de su clase** (el progreso, a la vista): en el
encargo de arte, que el usuario pasa a otro agente. 4d-1 y 4d-1b ya están en `main`: en
`core/arboles.ts`, `ArbolState.alcanzado` (nivel alcanzado por clase, nunca baja), `vista`,
`investigable` (sin planta, cola ni oro: eso lo pongo yo) e `investiga`; la maestría es pieza
(`k: 'maestria'`), con sus nodos por rama desde el 25 dic (`core/maestrias.ts`).

## Paso 4: el código

**Tanda 1, el núcleo (hecho, 23 dic):** `src/core/roble.ts` (con `roble.test.ts`). Cola de una a
la vez más `ROBLE_COLA` en espera: `porQueNo` (Beta, ruina, `investigable` del árbol, planta
`plantaDe` por `ROBLE_TOPE`, oro, materiales), `encola` (paga), `quita` (lo que espera, entero;
lo empezado, `ROBLE_DEVUELVE`), `adelanta`. Precio por umbral (`ROBLE_PRECIO`, maestría a
`ROBLE_MAESTRIA`). Avanza en la jornada (`stepRoble` en el `tick`, `nightRoble` al cerrar el día,
también con el juego cerrado) a `ritmo`: sin cronista, 0; Maña ±10 % por punto sobre 4, +25 % por
planta, +5 % con el héroe que ayuda (en casa y sano; eran 15 %). Al acabar, `investiga` en `s.arbol` y aviso
(`roble.aviso.hecho`). Acciones: `ponRoble`, `robleInvestiga`, `robleQuita`, `robleAdelanta`,
`robleAyuda`. Sin Beta no se toca ni avanza. A la escena: `SceneModel.roble` (`robleScene`: nivel,
orbes por clase, el nuevo, cronista y ayuda), solo con Beta. Sin subir `SAVE_VERSION`.

**Dentro de las obras (23 dic, lo pidió el usuario):** El Roble es una **sala del edificio**
(`roble` en `data/rooms.ts`: única, fija, no se quita, 3 × 3, `base: 9` para que el tamaño no
encarezca), con **su propio solar**. Para eso los solares se generalizan en `core/rooms.ts`:

- `lotes(b)`: el edificio `[0, cols)`, el anexo `[WING_COL, +wing)` si se ha comprado y El Roble
  `[ROBLE_COL, +ROBLE_W)` si está (`ROBLE_COL = WING_COL + WING_MAX + ROBLE_PATIO` = 17). Entre dos
  solares, un `paso` (`pasos(b)`): el **jardín** (edificio–anexo, el que se adorna), el **patio**
  (anexo–El Roble, 2 huecos con el anexo entero) o el **terreno** (edificio–El Roble sin anexo).
  `inPaso` sustituye a `inGarden` donde se cruza o no se construye (`problem`, `spotIssue`,
  `cutOff`, las puertas y escaleras de la escena, `freeCells`); `inGarden` sigue siendo solo el
  jardín (para su aspecto). El paso por la planta baja se cruza de un borde a otro (`cutOff`), y la
  gente anda por todos los pasos (`L.pasos` en `layout.ts`, `segments` en `people.ts`).
- Sin El Roble (sin Beta), los solares y los pasos son los de antes: nada cambia.
- El solar de El Roble es **solo suyo** y él no sale de él (`obras.solar_roble`); no lleva
  escaleras (`stairFits`), no se mueve, no se encoge ni se amplía. Si no se llega a él (no hay
  camino por la planta baja), no tumba las obras (`cutOff` no lo cuenta).
- **Se pone solo con Beta** (`ponRoble`, en ruinas, nivel 0): `App` lo lanza al empezar, al cargar
  y al encender Beta. Sin Beta se queda donde está y no hace nada (punto 12).
- **Se arregla y se mejora en obras** como las demás (`upgradeRoom`), con `ROOM_COST.roble` =
  `ROBLE_COST` (250 / 550 / 1.000) y `LEVEL_RANK.roble` (hierro, plata, oro), pero además solo con
  Beta y **tras la deuda** (las salas rotas del tío se arreglan desde el primer día).
  `nivelRoble(s)` lee el nivel de la sala (mientras se arregla, el de antes, con `active`).
- Lo que dice en la hoja: `salas.efecto.roble` (hasta qué nivel de nodo y cuánto más rápido).
- Capturas: `node tools/shots/roble.mjs <carpeta>` (inicio sin anexo; con anexo a nivel 0–3).

- **El cronista** es un personaje aparte (`RobleState.cronista`: nombre, sexo, semilla y Maña), no
  un trabajador de la nómina: llega con la historia (tanda 2) y no cobra.


## Tanda 2: «Rescatar al cronista» (hecha, 24 dic; rama `claude/roble-cronista`)

**Decidido por el usuario:** el cronista es **fray Ovidio**, monje anciano, viejo conocido de la
taberna, con tono seco y con humor. **Dos encargos**, rastro y rescate, y el rescate acaba en una pelea con un jefe.
Con cronista, **+20 %** (Maña 6); el héroe que ayuda, **+5 %** (antes 15 %: `ROBLE_AYUDA`). El
premio es **solo el cronista**. Los tiempos base se quedan (24 dic); cifras en «Cuánto cuesta».

**Lo hecho** (`core/cronista.ts`, con su test; la historia, `CRONISTA` en `data/chains.ts`):

- **El aviso:** nota del cuaderno de Fausto (`cronista` en `ui/tips.ts`), en cuanto El Roble está
  arreglado y sin cronista (`faltaCronista`; con la obra a medias, no). Es una nota suelta y no un
  tutorial con pasos: no para el reloj. Con las notas apagadas no sale, pero la carta llega igual.
- **La carta:** se la escribió a Fausto, que la guardó sin contestar por no tener dinero para la obra
  (usuario, 24 dic). Sale al cerrar su nota (`tip` en `core/game.ts`) o, sin leerla, al amanecer, con el primer paso en el tablón («La mula de fray Ovidio»,
  bosque de Sotomuro, peligro 1; «El fraile archivado», torre caída, peligro 2). También en las
  partidas que ya tuvieran El Roble arreglado.
- **El jefe:** el **Archivero** (`archivero`), un gólem bibliotecario que ha tomado al fraile por un
  libro. Dibujo del gólem de las ruinas, sin arte nuevo; barre, piel de piedra y, a media vida,
  furia («¡Exige silencio!»). Pide lo mismo que los demás jefes (`npm run combate -- --modo fichas`:
  50 % en 22,5; de referencia, 21,9).
- **Si sale bien,** se pone `RobleState.cronista` y El Roble empieza a investigar. Ni oro, ni fama,
  ni planos aparte de la paga de cada encargo; cuenta como historia en las hazañas.
- **Si sale mal,** el mismo paso vuelve a los 2 días (`CRONISTA_VUELVE`, `ChainState.vuelve`), **sin
  ser más difícil** (a diferencia de las otras historias: sin él la sala está parada).
- **Va aparte de las historias de clientes:** ni espera a la que esté en marcha ni la frena, y no
  mueve la amenaza.
- **Sin Beta, nada:** ni nota, ni carta, ni gasta dados; el Archivero no sale en el bestiario. Sin
  subir `SAVE_VERSION`. Si se apaga Beta a media historia, el encargo ya puesto se puede acabar.

**Cartas y recordatorios (24 dic, rama `claude/cartas-popup`):** toda carta (historias, fray Ovidio,
el veterano) se abre sola con la taberna tranquila (`core/cartas.ts`). Si un paso de cualquier
historia lleva 4 días en el tablón sin mandar a nadie, el cliente vuelve a escribir, y luego cada 5
(`core/recordatorio.ts`): una carta al día como mucho, no sin nadie libre, y se calla desde la carta.

Confirmado por el usuario (24 dic): el Archivero, que vuelva a los 2 días (eran 3), que no se
endurezca y que vaya en paralelo.

## Tanda 3: la ventana de investigar (hecha, 24 dic; rama `claude/roble-ventana`)

**Lo hecho** (`src/ui/RobleVentana.tsx`; lo que enseña, sin pintar, en `ui/robleVista.ts`, con su
test; sin tocar el núcleo ni la escena):

- **La propuesta A**, con las piezas del panel «Habilidades» de la ficha: `Ficha` y sus colores
  (`.hab`; lo propio, `.rob-` en `styles.css`). El dibujo del árbol sale de `HeroHabilidades.tsx` a
  `ui/ArbolRama.tsx` y lo usan los dos.
- **Tamaños:** desde 900 px de ancho, una columna (detalle, lo que se investiga, espera y ayuda) y
  las dos ramas; en el móvil, una rama cada vez, el detalle al pie y la espera plegada en un botón;
  tumbado, la columna y una rama.
- **Estados** (`estadoRoble`): investigada, investigando (con barra), en espera (con su turno), se
  puede (con su precio), falta planta (candado, y «Mejorar El Roble» en el detalle), «?» (nadie ha
  llegado a su nivel o falta su pergamino) y próximamente.
- **Los días** del detalle y de la cola son los de verdad, al ritmo de ahora (cronista, planta y
  ayuda), de medio en medio día hacia arriba.
- **Quitar lo empezado** pide un segundo toque: se pierde la mitad. Lo que espera se quita al
  primero (se devuelve entero).
- **Parada**, en una franja arriba: en ruinas, «Arregla El Roble para investigar» y a la sala; sin
  cronista, «Falta un cronista que entienda de esto», por dónde va su historia (carta al amanecer,
  en el tablón, ya han salido o vuelve en N días) e «Ir al encargo».
- **Entradas:** tocar El Roble arreglado en la escena abre la ventana (su ficha, para mejorarla, con
  «Sala»); en ruinas abre su tarjeta, con «Ver el árbol»; y un botón en la ficha de la sala. Sin
  Beta, nada de esto sale.
- De paso, la tarjeta de una sala que llena la pantalla ya no se sale por arriba (`RoomCard.tsx`).
- Capturas: `node tools/shots/roble-ventana.mjs <carpeta> [pc,movil,tumbado]` (también comprueba los
  toques).

**Desde la ficha del héroe: acordado con el agente principal (24 dic)**, con dos retoques suyos: `vuelve.ranura` es `Ranura` (no `string`), y lo de cada nodo (`tonoDe`, `hex`, `iconoNodo`, `nombreNodo`, `textoNodo`, `recargaDe`, `estadoDe`, `Ficha`…) sale de `HeroHabilidades.tsx` a `ui/nodos.tsx`, que usan la ficha, `HeroKit`, la sala y la ventana. Está montado con la forma
propuesta, `RobleEntrada` = `{ cls, rama?, nodo?, vuelve?: { heroId, ranura? } }` (`robleVista.ts`):

- `HeroHabilidades` recibe `onArbol({ rama?, nodo?, ranura })` («Ver el árbol» y «Verlo en el árbol»)
  y `ranura` (la marcada al abrir); `HeroCard`, `onArbol` y `habs: { ranura? }` (abre ya en
  «Habilidades»). Sin `onArbol` (quien se quiere unir al volver), el árbol de solo mirar de antes.
- `App` guarda la entrada, cierra la ficha y, con la flecha o Escape, la vuelve a abrir en
  «Habilidades», en esa ranura.

**Decidido por el usuario (24 dic):** tocar El Roble arreglado abre la ventana directamente, sin pasar
por su tarjeta. Y el árbol se abre siempre abajo del todo, en el nivel más bajo («de momento»);
si se llega con una habilidad elegida, esa queda a la vista.

## Pasada de calidad (hecha, 24 dic; rama `claude/roble-ui-premium`)

Encargo del usuario: la ventana «se ve muy plana» y el árbol «cutre y muy recto»; además, el lema de
cada rama tiene que salir también en el árbol (la ventana y «Habilidades»).

**La página para decidir:** https://claude.ai/artifact/BGv4TbP9JVZiorxdPbtLQN (fuente en
`tools/roble-premium/`; se monta con `node tools/roble-premium/monta.mjs <salida.html>`).
**Respuesta del usuario (24 dic):** todo vale; el acabado A, el roble vivo, en el estilo cristal, y el
B, el códice de fray Ovidio, en el de madera.

**Lo hecho** (sin tocar `src/core`; sin Beta no cambia nada):

- **El arte, en `src/ui/arbolArte.ts`** (sin DOM, con su test): `plano` dice dónde va cada nodo,
  `pintaArbol` pinta el roble con `woodArt` y `leafMass`, los de la escena, y `pintaFicha`, las fichas
  con relieve. Los dos acabados son su `Piel` (`vivo` y `codice`), que sale del estilo (`pielDe`).
  Un árbol tarda unos 30 ms en pintarse y solo se repinta si cambia algo.
- **El árbol** (`ArbolRama.tsx`): tronco torcido, ramas curvas, raíces y copa; los nodos cuelgan a
  distinta altura. Hojas donde hay algo investigado, un brote donde se puede; por encima de lo visto,
  a contraluz. En el códice, las ramas de lo investigado van en pan de oro.
- **Las vigas** de las plantas de El Roble («Planta 2 · hasta Nv 12»), solo en su ventana.
- **Estados:** investigada, con su halo del color de la clase (`ORB_SETS.frutos`, el de los orbes de
  la escena); investigando, se llena de savia; sin descubrir, un capullo con «?» (ya sin letrero, y
  sin que su color la delate).
- **El lema de cada rama**, junto a su nombre: en la ventana y en «Habilidades» de la ficha (en su
  panel y en su árbol).
- **La columna:** el detalle en papel, lo que se investiga y la espera en una repisa de cinco huecos.
  Tocar uno abre su detalle, con «Quitar de la espera» y «Adelantar». Las clases, con su orbe.
- **Animaciones:** al acabar una con el árbol delante, la savia sube por su rama y se enciende; los
  halos laten y, en cristal, hay luciérnagas. Con «reducir movimiento», nada.
- **Las dos ramas a la vez, desde 1.100 px** (antes 900: no cabían las ramas curvas).
- Capturas: `node tools/shots/roble-ventana.mjs`, con dos más (avanzada y la savia).

## Cuánto cuesta (24 dic, con Beta)

**Desde el 30 de diciembre el oro es casi el doble** (82.100 el árbol entero; ver `docs/economia.md`). Lo de abajo es de antes.

`node tools/textos/esbuild.mjs tools/roble-coste.ts roble-coste [auditoria.json]`: el árbol entero
por clase y planta, y el tiempo con fray Ovidio (Maña 6) en cada nivel de la sala; con el JSON de
`npm run auditoria -- <json>`, el oro y el nivel de los héroes por día (40 partidas). La auditoría
juega sin Beta: no gasta en El Roble, así que es lo que hay para gastar, no lo que queda.

- **Ritmo:** 1,2 días de jornada por jornada con El Roble Nv 1, 1,5 con Nv 2, 1,8 con Nv 3 (+5 %
  con el que ayuda).
- **Planta 1** (nodos hasta nivel 8): 31 nodos, **6.850 de oro**, 33 hierbas, 35 días seguidos
  con Nv 1. Una clase: 1.300 de oro y ~7 días.
- **Planta 2** (hasta 12): 21 nodos, **17.000**, 50 hierbas y 22 cristales, 35 días con Nv 2.
- **Planta 3** (hasta 15): hoy solo 1 nodo (los demás del nivel 15 son «próximamente»): 2.000 y 4
  cristales.
- **Todo:** 25.850 del árbol + 1.800 de las obras = **27.650 de oro** y **~73 días** de cola sin
  huecos. Una sola clase, ~5.500 y ~15 días.
- **La partida** (medias; p10 entre paréntesis): deuda pagada hacia el día 29, con 2.220 de caja
  (425); día 40: 5.770 (370), neto ~350/día, el mejor héroe a nivel 9,6; día 60: 19.000 (4.450),
  neto ~800/día, nivel 14; del 80 en adelante, 32–38 mil y la caja llena (la cámara se come lo que
  sobra), el mejor a 15 y la media de 11 a 13.

**Lectura:** el oro aprieta al principio (día 30–45, con p10 de unos 400: arreglarla son 250 y el
primer nodo, 150) y sobra del 80 en adelante, donde El Roble es un buen sumidero. El tiempo no
aprieta: con la cola llena, la planta 1 se acaba hacia el día 65–70 y todo hacia el 105, cuando el
mejor héroe ya está a 15 desde el 80, pero la media va por detrás (12–13). **Decidido (24 dic): no se
suben los tiempos base.** Si se quiere que dure más, mejor más nodos (las maestrías y lo «próximamente»
del 15) que días.

## El cronista, tocable (24 dic)

Lo pidió el usuario: fray Ovidio se marca como los demás al pasar el ratón (esquinas doradas y
«Fray Ovidio · Cronista») y al tocarle se abre el panel de siempre, como con un trabajador: Héroes ›
Trabajadores, con él elegido, en un grupo «El Roble» (lo que investiga, su Maña y su ritmo, y «Abrir
El Roble»; sin tareas ni despedir: no es de la nómina). En la escena: `RobleLife.box` y
`RobleArt.cronista()` dan su caja; `RoomScene.cronAt` la toca (hotspot `cronista`). En la lista:
`CRONISTA_ID` y `Member.fijo` en `ui/crew.ts`. Su cara, `cronistaLook()` en `art/heroes/look.ts`.

## Lo que queda

- **Tiempos base: se quedan como están** (decidido por el usuario, 24 dic). Si se quiere que dure
  más, más nodos.
- **Maestrías:** hechas (25 dic; a mitad de precio), ver «Maestrías de arma» en `combate-rumbo.md`.
- **Dónde se abre el árbol** (abajo del todo, «de momento»): revisarlo con muchos investigados.
- **Probarlo jugando** con Beta: arreglarla tras la deuda, rescatar a fray Ovidio y el ritmo de los
  orbes.
