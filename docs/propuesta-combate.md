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

- **CB1 · Encargos:** (a) el motor decide; (b) sigue la tirada, sin enseñar una pelea ajustada;
  (c) como está.
- **CB2 · Ficha y daño:** (a) `combatStats` común, defensa que multiplica y equipo con ventajas en
  el motor; (b) solo retocar cifras para quitar el dominio del guerrero.
- **CB3 · Núcleo:** (a) intención y respuesta; (b) solo pulir lo de hoy.
- **CB4 · Clases:** (a) tres capas: pasiva, ataque y respuesta; (b) pasiva y una activa; (c) una
  activa como hoy.
- **CB5 · Muerte:** (a) solo puede morir quien cae, por contexto; (b) como hoy.
- **CB6 · Pausa táctica:** (a) cámara lenta al tocar a un héroe; (b) pausa del todo; (c) como hoy.
- **CB7 · Críticos:** (a) contraataque al responder bien; (b) el rombo de hoy, arreglado; (c) se
  quitan.
- **CB8 · Formación de dos filas:** (a) sí (F4); (b) con el multijugador; (c) no.
- **CB9 · Tácticas guardadas:** (a) reglas por héroe; (b) modos por grupo; (c) no.
- **CB10 · Repeticiones viejas:** (a) congelar el motor de hoy como v1; (b) guardar el registro ya
  jugado; (c) dejar de poder verlas (solo el resumen).
- **CB11 · El visor como arena de los jefes** (jubilar `battle.ts`): (a) sí; (b) no.
- **CB12 · Primera raid:** (a) el campamento de la banda que te asaltó; (b) los parajes de las
  expediciones.
- **CB13 · Asaltos entre jugadores:** (a) sí, con tope de botín y tregua; (b) solo contra la
  máquina; (c) no.
- **CB14 · Duelo en directo:** (a) objetivo a medio plazo; (b) solo fantasma.
- **CB15 · Por dónde empezar:** (a) F0 y F1 (medir, arreglos y cara); (b) directamente F2 y F3.
