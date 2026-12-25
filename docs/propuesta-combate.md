# Propuesta: el combate (auditoría y rediseño)

5 de diciembre. Junta dos auditorías: la del 28 de noviembre (otro agente, artefacto «Combate del
Jarro» v0, con cifras medidas) y la de hoy (escenas, interfaz, habilidad y asaltos). Las cifras de
abajo están **vueltas a medir hoy** con el motor de `main`. Para decidir con el usuario por partes
(**CB1–CB15**, al final), en la página «Combate del Jarro»
(https://claude.ai/artifact/LoeKt3gFnYZWtgXrBZhEXT, colección `respuestas`). No se toca código del
juego hasta que estén contestadas.

Objetivo del usuario: un combate **consistente**, **divertido** y, cuando toque, **interactivo con
algo de habilidad** (pensando en el multijugador); mejor **aspecto**; y repensar los **asaltos** para
que nuestros héroes puedan también asaltar otros sitios.

Antecedentes: [`revision-critica.md`](revision-critica.md) §6 (un solo motor, A6),
[`propuesta-asaltos.md`](propuesta-asaltos.md), [`auditoria-calidad.md`](auditoria-calidad.md)
(pausa en el golpe y temblor) y [`futuro.md`](futuro.md) §8 (torneos y amigos).

## 1. Veredicto

El motor común (`core/fight.ts`) es una buena base: determinista, repetible y compartido. Pero:

1. **Crítico · El guerrero lo es todo.** Contra el ahogado (dificultad 30, 3 desafíos, nivel 5),
   tres guerreros ganan el **72 %**; cualquier trío sin dos guerreros, del **0 al 1 %** (dos
   guerreros y un clérigo, 41 %). La Fuerza da vida y golpe a la vez, y el guerrero suma +16 de vida
   y la mejor defensa.
2. **Alto · Las peleas son un precipicio.** Bestia contra guerrero y mago de nivel 5: dificultad
   18, 96 %; 20, 53 %; 22, 8 %. En cuatro puntos se pasa de ganar siempre a perder siempre: fuera
   de esa franja ni la táctica ni la suerte cambian nada.
3. **Alto · Jugar un poco es peor que no jugar.** Si se toca un solo crítico, la IA deja de meter
   críticos toda la pelea (a dificultad 20: 53 % → **36 %**). Con «¡Cubríos!», igual. Es un fallo
   (`heroCrit` y `special` en `fight.ts`: `this.orders.some(...)`).
4. **Alto · La defensa y el equipo no protegen.** La defensa resta fija (`golpe − def × 0,5`):
   contra un golpe de 12 quita un 8 %. Una coraza da «Combate» (pegar más). Las ventajas del equipo
   (guardia, suerte, amuleto, emboscada) no entran en el motor.
5. **Alto · Cinco modos con cinco reglas.** Encargos con dados (y una pelea ajustada luego para
   que cuadre), expediciones solas, jefes que escalan con los desafíos y expediciones con los
   héroes, y la muerte tirada aparte de la pelea.
6. **Alto · Asaltos en escalón y con trampa.** Desde la PR #270 una banda de mitad de partida
   (fuerza ~28) ya se aguanta, pero sigue siendo un escalón: sin guardias, fuerza 36, 98 %; 44,
   **18 %**; con dos guardias, 44, 100 %; 52, **3 %**. Poner guardias en la cámara deja más héroes
   en el suelo (**2,1** frente a 0,2 en la puerta).
7. **Medio · Poco que decidir y nada que leer.** Dos de las cuatro órdenes son reflejos (rombo,
   «¡Cubríos!»), la IA lanza las habilidades igual de bien, y los seis jefes tienen el mismo golpe
   fuerte (bandidos y trasgos pelean como una bestia). Jugar bien suma 6–9 puntos.
8. **Medio · Se ve pequeño y sin cierre.** Arena en un recuadro en mitad de la pantalla, asalto de
   pocos píxeles con la tira de retratos tapando media taberna, ninguna pantalla de resultado,
   sin pausa en el golpe ni temblor. Tres escenas (arena `world/battle.ts`, taberna `rooms/raid.ts`,
   visor) con tres caras y tres maneras de mandar.
9. **Medio · Asaltos en un solo sentido**, aunque el asalto por salas (`raidGraph`, puertas,
   cerraduras, sacos, reloj) vale para cualquier edificio o campamento.

Medido con `tools/medir-combate.ts` (`node tools/textos/esbuild.mjs tools/medir-combate.ts medir`; se convertirá en `npm run combate`, fase F0): héroes
de `generateHero` subidos a nivel 5, sin equipo; 300 peleas por fila (jefes) y 40–60 (asaltos).

### Cómo pelea cada modo hoy

| Modo | Motor | Control | Escala el enemigo | De la pelea a la vida y la muerte |
| --- | --- | --- | --- | --- |
| Jefe de historia | `Combat` (todos contra todos) | En directo: blanco, habilidad, crítico, «¡Cubríos!» | Media de los desafíos × nº de desafíos (`FOE_TUNE`) | Quien cae, grave; aparte, `CASUALTY` |
| Encargo suelto | Dados por desafío; luego `questFight` busca una pelea que cuadre (hasta 60 semillas, ±15 %) | Solo a quién mandas | Tablón (rango y fuerza de casa) | Tablas de rasguño y herida, y `CASUALTY` |
| Expedición | `runCombat` solo, también los guardianes | Ninguno; «Ver la pelea». Ante un jefe, pelear o huir | Lejanía × héroes en pie × azar ±35 % | Daño × 0,5 (`EXP_FIGHT_WEAR`), golpe extra al perder, poción sola |
| Asalto a la taberna | `Assault` por salas | En directo: mover, blanco, habilidad, crítico, cubrirse | Fama, rango y riqueza; bandidos = fuerza / 6 | Quien cae, grave; 1 % de muerte. Se gana solo si no escapa nadie |
| Ladrón | `clockDuel`, 8 s | Ninguno (a quién arrastras) | Rango | Le pillas o se escapa |

### Lo que ya está bien (y se conserva)

Un motor y un registro (`FightEvent`); determinista con semilla y órdenes (sirve para repeticiones,
torneos y fantasmas); asalto sobre un grafo; calibrado con herramienta (`npm run calib`,
`peleas.test.ts`); aviso del golpe fuerte; la vida que se guarda entre peleas (`Hero.hp`).

## 2. Principios

1. **Un motor, una verdad:** lo que se ve es lo que decide, y «fuerte» significa lo mismo en todas
   partes.
2. **Una rampa, no un escalón:** «a tu medida» ≈ 50–60 % sin tocar, «fácil» ≈ 85 %, «difícil» ≈
   20 %, con la misma cifra de riesgo en el tablón, el mapa y el asalto.
3. **Tocar nunca empeora; jugar bien se nota:** la IA lleva cada héroe y cada mecánica mientras el
   jugador no la toque, y solo esa. Jugando bien, 15–20 puntos más.
4. **Decidir antes que reaccionar:** leer al enemigo y gastar bien. Es lo que da habilidad al
   multijugador sin volverlo un juego de dedos.
5. **Un lenguaje y un dedo:** misma cara y mismas manos en todas las peleas, jugable en el móvil.

## 3. La propuesta

### 3.1 Una ficha de combate y un daño que escala (C1–C4)

- **`combatStats(héroe, equipo, contexto)`**, una sola función para todos los modos (y para las
  tiradas que queden). **Fuerza** → vida y golpe cuerpo a cuerpo; **Destreza** → ritmo, esquiva y
  crítico; **Mente** → habilidades y curas. Vida base por clase menos atada a la Fuerza (el
  guerrero arriba, pero no al doble).
- **Equipo por ranura:** arma → golpe; cuerpo → defensa y vida; complemento → su ventaja. Las
  ventajas entran en el motor: guardia −15 % de daño, suerte +crítico, amuleto −daño del golpe
  fuerte, emboscada pega primero.
- **Defensa que multiplica:** `daño = golpe × 20 / (20 + def)` (defensa 5 quita un 20 %, 10 un
  33 %), un 5–10 % de fallos y esquivas e iniciativa al empezar. La curva pasa a ser una rampa.
- **IA justa:** arreglar el fallo de los críticos y «¡Cubríos!» (por héroe y por mecánica).

### 3.2 Intención y respuesta (el núcleo de la diversión)

- **Cada enemigo enseña lo que va a hacer** con un icono y su cuenta atrás. Repertorio común en
  datos (`FoeDef`: vida, golpe, defensa, ritmo y 1–2 rasgos): **carga** a uno (la para la Guardia o
  apartarlo), **barrido / aliento** (cubrirse o Escudo arcano), **conjuro** o **cura** que se corta
  (Puñalada, Tiro certero), **invocar**, **escudo** (lo rompe el daño arcano), **veneno**
  (Purificar), **a por el débil**, **huye con botín** y **furia** por debajo del 30 %.
- **Cada jefe con lo suyo** y una fase a media vida (la Reina invoca y lanza el Lamento; la dragona,
  aliento en área y vuelo; el jabalí embiste; el Rey Ahogado agarra; la sierpe envenena y muda).
  **Bandidos con tipos:** matón, arquero (desde el patio), ganzúa (abre antes la cerradura) y
  cabecilla.
- **Cada clase en tres capas** (dos botones):

  | Clase | Pasiva (sin tocar) | Ataque (hoy; la IA lo lanza si no) | Respuesta (nueva; la que hay que jugar) |
  | --- | --- | --- | --- |
  | Guerrero | Aguanta (menos daño delante) | Provocar | **Guardia:** se queda la carga que iba a otro |
  | Pícaro | Esquiva | Puñalada (remata y corta conjuros) | **Esquivar:** anula el próximo golpe y deja un crítico |
  | Mago | Área | Bola de fuego (rompe escudos) | **Escudo arcano / aturdir:** el próximo golpe de área hace poco |
  | Clérigo | Cura con más peso | Curar | **Purificar:** quita veneno; una vez, levanta a un caído |
  | Explorador | De lejos | Andanada | **Marcar / Tiro certero:** el marcado recibe más; corta conjuros |

- **Pausa táctica:** tocar a un héroe pone la pelea a cámara lenta (como ya hace el asalto al
  arrastrar). **Crítico:** responder bien deja un contraataque crítico (el rombo al azar sobra).

### 3.3 Antes de pelear

- **Dos filas:** delante, cuerpo a cuerpo y cargas; detrás, solo áreas y tiros. Se cambia
  arrastrando.
- **Tácticas guardadas:** tres o cuatro reglas en frases por héroe («cura al que baje de la
  mitad», «guarda la Guardia para las cargas»), con unas por clase de serie. Mandan cuando no se
  juega y pelean por ti en el multijugador sin conexión.
- **En un asalto:** grupo, entrada y un papel por héroe.

### 3.4 Unas reglas para todas las peleas (consistencia)

- **`applyFight(resultado, contexto)`:** quien cae queda grave y **solo puede morir quien cae**,
  con una probabilidad por contexto (encargo por peligro, casa 1 %, torneo 0 %). El desgaste de las
  expediciones va en el contexto, no en reglas aparte.
- **El enemigo escala siempre igual:** con la fuerza que pide la pelea y los héroes que van.
- **Encargos con el motor** (la tira enseña la de verdad); expediciones con las tácticas.
- **Asalto por grados:** repelido, se llevaron algo, saqueo; solo roban del arcón si llegan a la
  cámara. Arreglar el escalón de los bandidos (`BANDIT_SPLIT`) y los guardias de la cámara.

### 3.5 Aspecto e interfaz

- **A pantalla completa** y con cámara que se acerca; el visor (calcos nuevos) como arena también
  de los jefes, jubilando `world/battle.ts`; la taberna para los asaltos.
- **Una cara:** arriba, enemigos con vida e intención; abajo, tarjetas con vida y dos habilidades;
  barra fina sobre cada uno. **Las mismas manos:** tocar héroe (elegir y cámara lenta), tocar
  enemigo (blanco), arrastrar (fila o sala).
- **Telegrafía en el suelo** (zona roja, línea de carga, círculo de conjuro), **golpe** (pausa
  60–80 ms, temblor, destello, cámara lenta final) y **pantalla de resultado** (quién destacó,
  daño y curas, experiencia, heridas, botín, «Ver otra vez»). Siempre ×1/×2, «Saltar» y modo sin
  prisa.
- **Asalto:** cámara que sigue la pelea, tira apartada, rutas de los bandidos marcadas.

### 3.6 Un motor de asedio, en los dos sentidos

- **`Siege` a partir de `Assault`, sin bandos fijos:** atacantes (avanzan a un objetivo, cargan
  botín, huyen) y defensores (guardan, patrullan, duermen y despiertan). La taberna asaltada pasa a
  ser un caso; si tú haces de bandido en tu propia casa, el espejo comprueba que es justo.

| Pieza | Hoy | Falta |
| --- | --- | --- |
| Mapa | `raidGraph` de tu edificio | Edificios enemigos con las salas del catálogo; campamentos como grafo de zonas (tiendas, hoguera, cofre, empalizada) |
| Papeles | Bandos fijos | Avanzar, guardar, patrullar, dormir y despertar, huir con botín |
| Objetivos | La cámara | Cofre, cabecilla, rescatar a un prisionero, quemar algo, «coger y salir» |
| Órdenes | Mover, blanco, habilidad, crítico, cubrirse | Retirada, ir en silencio (no despertar), pausa táctica |
| Antes | Nada | Explorar (niebla en las salas), grupo, entrada (puerta, ventana del pícaro, tejado del explorador), papeles |
| Después | Cada modo a su manera | `applyFight` más botín, fama y represalia de la facción |

**Primera raid: el campamento de la banda que te asaltó** (recuperar lo robado: la venganza cierra
el círculo). Después, los parajes de las expediciones (cueva, mina, torre, ruinas), la guarida y
la taberna rival.

### 3.7 Multijugador

1. **Fantasma** por código, con tácticas guardadas: sin servidor; la habilidad es preparar.
2. **Asaltos asíncronos** a tabernas de otros jugadores con su plano y sus defensas: botín con
   tope, tregua y «Devolver la visita». Defender pasa a ser diseñar la taberna.
3. **Duelo en directo** (3 contra 3, al mejor de tres, armas romas): las habilidades del rival
   avisan un segundo antes. Solo viajan las órdenes (motor determinista) y el servidor puede
   repetir la pelea para comprobarla.

Qué servicio usar se mira en la conversación de los servicios online.

### 3.8 Por dentro

- **Repeticiones viejas:** cada pelea guarda la versión del motor (`engine`); el de hoy se congela
  como v1 para repetir las guardadas.
- **Calibrado:** `npm run combate` (F0) con curvas por modo, clase y nivel, y tests de bandas
  («a tu medida» entre el 45 y el 65 %).

## 4. Por fases

| Fase | Qué | Para el jugador |
| --- | --- | --- |
| F0 | Medir y versionar: `npm run combate`, `engine` en las peleas guardadas, motor v1 congelado | Nada |
| F1 | Arreglos: IA justa, escalón de los bandidos, guardias de la cámara, robo solo desde la cámara, muerte solo de quien cae. En paralelo, la cara y el golpe (pantalla completa, resultado, cámara del asalto) | Cambia resultados (avisar) |
| F2 | Ficha de combate, defensa que multiplica, equipo y ventajas en el motor; recalibrar | Grupos variados por fin valen |
| F3 | Intención y respuesta: `FoeDef` con rasgos, jefes y bandidos con lo suyo, clases en tres capas | La pelea se juega |
| F4 | `applyFight` para todo, encargos con el motor, formación y tácticas guardadas | Consistencia |
| F5 | `Siege` y primera raid (campamento de bandidos); luego parajes, guarida y taberna rival | Nuevo |
| F6 | Multijugador: fantasma, asaltos asíncronos, duelo | Nuevo |

## 5. Decisiones

Cada una: qué problema resuelve, qué supone cada opción y por qué se recomienda la (a).

### CB1 · Encargos sueltos: ¿quién decide la pelea?

Hoy un encargo suelto se decide tirando dados por cada desafío. Después, para enseñarlo en la tira, el juego se inventa una pelea que acabe igual: prueba hasta 60 combinaciones y sube o baja la fuerza de los enemigos hasta que cuadre. Lo que ves no es lo que decidió.

- **(a) El motor decide (recalibrado); la tira enseña la pelea de verdad** (recomendada). La pelea que ves es la que decide. Hay que reajustar la dificultad de todos los encargos con la herramienta de medir; al principio pueden quedar algo más fáciles o difíciles hasta afinarlo. A cambio, todo lo que mejoremos del combate (equipo, clases) se nota también en los encargos.
- **(b) Sigue la tirada, sin enseñar una pelea ajustada**. La tira enseña el viaje y el resultado, sin golpes inventados. Barato y honesto, pero los encargos, que es lo que más se juega, se quedan sin pelea que ver, y el equipo y las clases nuevas contarían allí de otra manera.
- **(c) Como está**. Sin trabajo. Se queda la incoherencia: la pelea de la tira es de adorno.

**Por qué la (a):** Los encargos son la pelea que más se ve. Si decide el motor, «fuerte» significa lo mismo en el tablón que contra un jefe, y cada mejora del combate llega a todo el juego.

### CB2 · Las cuentas de la pelea: vida, golpe, defensa y equipo

Es cómo se calcula lo fuerte que es cada héroe. Hoy la Fuerza da a la vez la vida y el golpe, y el guerrero suma +16 de vida y la mejor defensa. La defensa resta muy poco y siempre lo mismo (contra un golpe de 12 quita 1 punto, un 8 %). La armadura no protege: da «Combate», o sea, pegar más. Y las ventajas del equipo (guardia, suerte, amuleto, emboscada) no hacen nada en la pelea. Por eso tres guerreros ganan el 72 % y casi cualquier otro trío, del 0 al 1 %.

- **(a) Rehacer la base de las cuentas** (recomendada). Una sola cuenta para todos los modos, en la que cada atributo sirve a todas las clases: Fuerza, vida y golpe cuerpo a cuerpo; Destreza, velocidad, esquiva y crítico; Mente, habilidades y curas. La armadura da defensa y vida, y la defensa quita un porcentaje de cada golpe (con 5, un 20 %; con 10, un 33 %), sea grande o pequeño. Las ventajas del equipo hacen algo de verdad. Son dos PR y hay que reajustar jefes, bandidos y expediciones; las peleas se notarán distintas.
- **(b) Solo retocar números**. Bajar la vida y la defensa extra del guerrero y subir algo a los demás. Un PR rápido, pero la armadura y las ventajas seguirían sin proteger, y el desequilibrio volvería a salir con cada cambio.

**Por qué la (a):** El dominio del guerrero es el síntoma; la causa es que las cuentas no reparten. Todo lo que viene después (clases, enemigos, multijugador) se apoya en esta base, y además da sentido al equipo que ya se fabrica en los talleres.

### CB3 · Qué hace el jugador durante la pelea

Hoy puede elegir a quién pega cada héroe, lanzar su habilidad, tocar el rombo de crítico y pulsar «¡Cubríos!». Dos de las cuatro son reflejos y la IA hace igual de bien las otras, así que jugar solo suma 6–9 puntos de victorias.

- **(a) Intención y respuesta** (recomendada). Cada enemigo enseña lo que va a hacer (cargar contra uno, un golpe a todos, un conjuro, veneno…) con una cuenta atrás, y cada héroe tiene una respuesta que lo para. Es la pieza más grande: datos nuevos de enemigos, iconos de intención (encargo de arte) y reajustar. Pero es la que hace que mirar la pelea valga la pena.
- **(b) Solo pulir lo de hoy**. Arreglar el fallo de la IA y mejorar la pantalla. Barato, pero la pelea sería casi la misma con jugador o sin él: poco para un multijugador con habilidad.

**Por qué la (a):** Convierte la pelea en decisiones que se leen en el móvil y se toman con un dedo, sin depender de reflejos. Es justo lo que necesita el multijugador para tener habilidad.

### CB4 · Cuántas cosas lleva cada héroe

Hoy cada clase tiene una habilidad. La auditoría del 28 de noviembre proponía una pasiva y una activa; la de hoy, un ataque y una respuesta. Esta decisión depende de CB3.

- **(a) Tres capas, dos botones** (recomendada). Pasiva (siempre puesta, da carácter: el guerrero aguanta, el pícaro esquiva), ataque (el de hoy; si no lo tocas, lo lanza la IA) y respuesta (la que para las intenciones del enemigo). En pantalla, dos botones por héroe. Hay que diseñar cinco pasivas y cinco respuestas, y alguna pose nueva.
- **(b) Pasiva y una sola activa**. Más simple, un botón por héroe. Pero hay que elegir si esa activa ataca o responde, y se pierde una de las dos cosas.
- **(c) Una habilidad, como hoy**. Sin trabajo. Las clases siguen pareciéndose mucho.

**Por qué la (a):** Solo la respuesta pide jugar: el ataque sale solo y la pasiva no se toca. Así hay profundidad para quien quiera sin obligar a nadie, y cada clase se nota distinta.

### CB5 · Cuándo puede morir un héroe

Hoy la muerte se tira aparte, según cómo haya salido el encargo, aunque el héroe no cayera en la pelea. Y cada modo trata las heridas a su manera.

- **(a) Solo puede morir quien cae** (recomendada). Una regla para todas las peleas: quien cae queda grave y puede morir con una probabilidad según el sitio (encargo, según su peligro; en casa, 1 %; en un torneo, 0 %). Hay que reajustar para que no haya ni muchas más bajas ni muchas menos.
- **(b) Como hoy**. Sin trabajo. Un héroe puede morir en un encargo que se ganó sin que cayera.

**Por qué la (a):** Es justo y se entiende: si nadie cayó, nadie muere, y si alguien muere, fue en una pelea que pudiste ver o jugar.

### CB6 · Darle tiempo al jugador para decidir

La pelea va en tiempo real y en el móvil. Para leer lo que va a hacer el enemigo y elegir la respuesta, hace falta algo de margen.

- **(a) Cámara lenta al tocar a un héroe** (recomendada). La pelea va al 30 % mientras eliges, como ya hace el asalto al arrastrar a alguien. Se mantiene la tensión.
- **(b) Pausa del todo**. Lo más cómodo, pero en la práctica se vuelve por turnos y pierde ritmo.
- **(c) Como hoy**. Sin ayuda: leer y responder con un dedo costará.

**Por qué la (a):** Ya existe en el asalto y funciona: da tiempo sin parar la acción. En el duelo en directo entre jugadores no habría (pelean los dos a la vez).

### CB7 · Los golpes críticos

Hoy, tras un golpe a veces sale un rombo: si lo tocas a tiempo, el siguiente golpe es crítico. Es puro reflejo, y tiene un fallo: si tocas uno, la IA deja de meter los suyos.

- **(a) Contraataque al responder bien** (recomendada). El crítico se gana haciendo lo correcto: cortar un conjuro o parar una carga deja abierto un golpe crítico.
- **(b) El rombo de hoy, arreglado**. Se queda igual, pero tocarlo ya no apaga los de la IA.
- **(c) Quitarlos**. Más simple, con menos momentos de «¡zas!».

**Por qué la (a):** Junta el premio con la buena decisión. El rombo es una tarea aparte que distrae de mirar al enemigo.

### CB8 · Formación: delante y detrás

Hoy todos están en la misma línea y el enemigo pega a cualquiera.

- **(a) Dos filas, en la fase 4** (recomendada). Delante reciben el cuerpo a cuerpo y las cargas; detrás, solo golpes de área y tiros. Se elige antes de salir y se cambia arrastrando. Hay que añadirlo a la hoja del grupo y que la IA enemiga lo respete.
- **(b) Esperar al multijugador**. Se aplaza; las intenciones de carga y barrido tendrían menos juego mientras tanto.
- **(c) No**. Sin formación.

**Por qué la (a):** Es la decisión previa más sencilla y fácil de entender, da sentido al guerrero delante y al mago detrás, y las intenciones del enemigo (carga, barrido) la aprovechan.

### CB9 · Qué hacen tus héroes cuando no juegas

Expediciones, encargos, juego cerrado y, en el multijugador, el grupo que defiende o pelea por ti cuando no estás conectado.

- **(a) Reglas en frases por héroe** (recomendada). Tres o cuatro por héroe («cura al que baje de la mitad», «guarda la Guardia para las cargas»), con unas de serie por clase. Hace falta un editor sencillo en la ficha del héroe y una IA que las siga.
- **(b) Modos por grupo**. Un selector («prudente», «al ataque»). Más simple, menos control.
- **(c) No**. La IA hace siempre lo mismo.

**Por qué la (a):** Preparar pasa a ser habilidad aunque no juegues en directo, y es lo que pelea por ti contra otros jugadores. Con las reglas de serie, quien no quiera tocarlo no lo nota.

### CB10 · Qué pasa con las peleas guardadas al cambiar el motor

«Ver la pelea» (en el diario y en los informes) no guarda un vídeo: vuelve a jugar la pelea con el motor. Si cambiamos el motor, las peleas viejas se verían distintas a como fueron.

- **(a) Congelar el motor de hoy para las viejas** (recomendada). Cada pelea guarda con qué versión se jugó; las viejas se repiten con una copia del motor de hoy. Hay que mantener esa copia en el código.
- **(b) Guardar golpe a golpe lo que pasó**. No hace falta guardar motores viejos, pero las partidas guardadas ocupan más y hay que convertir cómo se guardan.
- **(c) Dejar de poder verlas**. Lo más barato: las peleas anteriores al cambio solo enseñan el resumen.

**Por qué la (a):** Las peleas ya se guardan como semilla y órdenes, así que congelar el motor es lo que menos cambia y no hace crecer las partidas.

### CB11 · Una sola escena para las peleas a campo abierto

Hoy hay dos: la arena de los jefes (antigua, 2.400 líneas, dibujos viejos) y el visor de las expediciones y la tira (con los calcos nuevos).

- **(a) Sí, los jefes pelean en el visor** (recomendada). Una escena que mantener y el arte nuevo en todas las peleas. Hay que pasar los efectos de cada jefe al visor, con el agente de arte.
- **(b) No, mantener las dos**. Sin ese trabajo, pero cada mejora visual se hace dos veces y se ven distintas.

**Por qué la (a):** Consistencia visual y menos código repetido: todo el arte nuevo ya va al visor.

### CB12 · Primer sitio que asaltamos nosotros

Para estrenar el motor de asedio (atacar en vez de defender) hace falta un primer objetivo.

- **(a) El campamento de la banda que te asaltó** (recomendada). Tras un asalto, puedes ir a por ellos y recuperar lo robado. Reutiliza bandas, chivatazos y bandidos ya dibujados; el campamento es sencillo (tiendas, hoguera, cofre).
- **(b) Los parajes de las expediciones**. Cueva, mina, torre y ruinas: más variedad, pero cada uno pide su plano, sus enemigos y su arte, y dependen de las expediciones.

**Por qué la (a):** Cierra un círculo (te roban, te vengas), aprovecha lo que ya existe y es el plano más sencillo para probar el motor nuevo.

### CB13 · Asaltos entre jugadores

Asaltar la taberna de otro jugador aunque no esté conectado: su plano real, sus héroes defendiendo con sus reglas y sus guardias.

- **(a) Sí, con tope de botín y tregua** (recomendada). Se roba una parte de lo que hay en la cámara, nunca hasta arruinar, y tras un asalto hay tregua. Hace falta un servidor que guarde copias de las tabernas, emparejar por renombre y vigilar abusos.
- **(b) Solo contra la máquina**. Sin servidor ni riesgo; se pierde el componente social.
- **(c) No**. Nada de asaltos entre jugadores.

**Por qué la (a):** Da un sentido nuevo a construir (diseñar la defensa) y es multijugador sin estar conectados a la vez, lo más barato de montar. Depende de lo que salga en la conversación de los servicios online.

### CB14 · Duelo en directo

Dos jugadores conectados a la vez, tres contra tres.

- **(a) Objetivo a medio plazo** (recomendada). Después de los asaltos entre jugadores. Hace falta emparejar, red en tiempo real (barata: solo viajan las órdenes) y un modo justo con niveles igualados.
- **(b) Solo fantasma**. Pelear contra el grupo guardado del otro, sin estar conectados a la vez. Sin servidor en tiempo real.

**Por qué la (a):** Es donde más brilla la habilidad, pero también lo más caro: como meta, no como siguiente paso. Si prefieres no comprometerte aún, la b es razonable.

### CB15 · Por dónde empezar

El orden de las fases.

- **(a) F0 y F1: medir, arreglar y mejorar la cara** (recomendada). Herramienta de medir, guardar la versión del motor y arreglar los fallos (críticos de la IA, salto brusco de los bandidos, guardias de la cámara, muerte), y en paralelo pantalla completa, pantalla de resultado y golpes con peso. Se nota pronto y con poco riesgo.
- **(b) Directamente F2 y F3**. Primero el cambio de fondo (cuentas, intenciones y clases). Más tiempo sin ver mejoras y sin herramienta para medir lo que cambia.

**Por qué la (a):** Medir antes de cambiar evita romper el equilibrio a ciegas; los arreglos son rápidos y la mejora visual se ve desde el principio.

## 6. Respuestas (6 de diciembre) y debate

**Todas aprobadas en la opción (a)** (CB10 también: se congela el motor de hoy para repetir las peleas
guardadas). Notas del usuario y lo acordado en la conversación (**cerrado**, el usuario da por buenas
las propuestas):

- **CB3 · ¿Qué peleas se juegan?** (usuario: ¿encargos en automático y expediciones a elegir?;
  muchos enemigos y más que vendrán: eficiencia y escalabilidad). Propuesta:
  - Encargos: siempre solos, con las tácticas; «Ver la pelea» en diferido.
  - Expediciones: solas, salvo las importantes (guardianes, emboscadas grandes, enemigos de élite),
    que avisan y esperan con «Jugar» o «Que se las apañen» (como ya los guardianes). Un ajuste para
    que avisen todas, para quien quiera.
  - Jefes de historia y asaltos: en directo si estás; si no, solos.
  - Escalable: un **repertorio de movimientos** en código (10–12: golpe, carga, barrido, conjuro,
    cura, invocar, escudo, veneno, agarre, huir con botín, furia…) con parámetros (fuerza, recarga,
    aviso, a quién apunta). Cada enemigo es **solo datos**: cifras, 1–3 movimientos con sus
    parámetros, a quién prefiere y su perfil de efectos; un jefe, además, sus fases. Un enemigo
    nuevo es una ficha más y su arte, sin código. La herramienta de medir le saca su dificultad
    jugando peleas, así que se calibra solo.
- **CB4 · ¿Solo bloquear?** No: cada héroe sigue teniendo su ataque especial, que se lanza a mano
  (bola de fuego en área, curar, puñalada…) y la IA solo lo lanza si no tocas a ese héroe. La
  respuesta es el segundo botón, y varias también hacen daño (la puñalada corta conjuros, el tiro
  certero alcanza a los que vuelan). Con la cámara lenta no rompe el ritmo.
- **CB5 · Muerte según el sobredaño** (idea del usuario): el motor apunta cuánto por debajo de 0
  deja el último golpe. Probabilidad de muerte = la del sitio × un factor que crece con el
  sobredaño en proporción a su vida (poco por debajo, casi nunca; muy por debajo, bastante).
  Calibrado para que haya las mismas bajas que hoy. Da manos al jugador: cubrirse, la Guardia o
  apartarlo a la fila de atrás evitan los golpes que matan; y la pantalla puede decir «cayó de un
  golpe brutal».
- **CB7 · La interfaz es la mitad del trabajo:** cada fase lleva su parte de interfaz, maquetas
  antes de programar y una arena de pruebas en el modo prueba para probar a mano.
- **CB8 · Un guerrero en la fila de atrás** (idea del usuario: avanza para atacar y pierde ritmo):
  sale, pega y vuelve. Sus golpes van más espaciados y, mientras está delante, le pueden alcanzar
  las cargas y el cuerpo a cuerpo. Es un intercambio de verdad (más seguro, menos daño) y se ve.
- **CB9 · ¿Habilidades elegidas, por clase, fijas o al azar?** Propuesta: por clase, un abanico
  pequeño (de salida, 1 ataque y 1 respuesta; luego 2–3 de cada) que se abre con el nivel, y el
  jugador elige cuál lleva cada héroe. Nada al azar en las habilidades (el carácter al azar ya lo
  ponen los rasgos). Las tácticas, aparte: reglas de una lista (condición y acción), con unas de
  serie por clase.
- **CB12:** primero el campamento; más adelante, los parajes de las expediciones (no olvidar).
- **CB13 · Marcarse PvP o PvE** (idea del usuario): quien es PvE no puede ser asaltado ni asaltar.
  Propuesta: cambiarlo tiene una espera (unos días) para que nadie asalte y se pase a PvE al
  momento; los duelos amistosos y el fantasma, para todos.
- **CB14:** lo coordina el agente del online; desde aquí, lo que el combate necesita de la red:
  guardar copias de las tabernas y grupos, y pasar solo órdenes (el motor es determinista).
- **CB10 · Peleas v2 mientras cambie** (7 de diciembre): opción (a). Hasta cerrar F4, las peleas
  guardadas con v2 pueden repetirse distintas (su resultado guardado no cambia); al cerrar F4 se
  congela v2 como v1.
