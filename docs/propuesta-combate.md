# Propuesta: el combate (auditoría y rediseño)

5 de diciembre. Para decidir con el usuario por partes (decisiones **CB1–CB12**, al final; se contestan en la página
«Combate del Jarro», https://claude.ai/artifact/LoeKt3gFnYZWtgXrBZhEXT, colección `respuestas`). No se toca código hasta que estén contestadas. Parte de lo ya escrito en
[`revision-critica.md`](revision-critica.md) §6 (un solo motor, A6),
[`propuesta-asaltos.md`](propuesta-asaltos.md), [`auditoria-calidad.md`](auditoria-calidad.md)
(pausa en el golpe y temblor) y [`futuro.md`](futuro.md) §8 (torneos y amigos).

Objetivo del usuario: un combate **consistente**, **divertido** y, cuando toque, **interactivo con
algo de habilidad** (pensando en el multijugador); mejor **aspecto**; y repensar los **asaltos** para
que nuestros héroes puedan también asaltar otros sitios.

## 1. Auditoría: cómo está hoy

El motor ya es uno (`core/fight.ts`: unidades, golpe con enfriamiento, habilidad por clase con
recarga, críticos con rombo, golpe fuerte con aviso y «¡Cubríos!», determinista con órdenes). Lo
que no es uno es todo lo de alrededor.

| Pelea | Quién decide | Se juega | Escena |
| --- | --- | --- | --- |
| Encargo suelto | La **tirada** (`resolve.ts`); luego se fabrica una pelea que acabe igual (`questFight.ts`: hasta 60 semillas y enemigos ±15 %) | No | Tira de encargos (visor) |
| Expedición | Motor, sola | No (EX8); «Ver la pelea» | Visor |
| Guardián / jefe de historia | Motor | Sí: blanco, habilidad, cubrirse, crítico | Arena (`world/battle.ts`, 2.400 líneas) |
| Asalto a la taberna | Motor por salas (`assault.ts`) | Sí: arrastrar a una sala, tocar bandido, habilidad, crítico | Taberna (`rooms/raid.ts`) |
| Ladrón de la cámara | Duelo con reloj (`clockDuel`) | No | Taberna |

### Consistencia

- **C-1 · Lo que se ve no siempre es lo que decide.** En los encargos la pelea se ajusta a la
  tirada. Las cifras y los golpes son de verdad del motor, pero los enemigos se retocan para cuadrar:
  quien aprenda mirando, aprende algo que no es.
- **C-2 · Tres escenas y tres caras.** Arena, taberna y visor dibujan los golpes, la vida y los
  números cada una a su manera. En la arena, al repetir, no se ve la vida de los héroes; en el
  asalto, la tira de retratos tapa la mitad de abajo de la taberna.
- **C-3 · Manos distintas.** Contra el jefe se arrastra al enemigo; en el asalto, a una sala y se
  toca al bandido; en la expedición y con el ladrón, nada.
- **C-4 · Enemigos iguales por dentro.** Los seis jefes tienen el mismo golpe fuerte (cada 9 s, a
  todos) y solo cambian cifras y dibujo; bandidos, trasgos y bestias pelean igual (`FOE_ENGINE`
  los manda a `bestia`). No hay nada que leer de un enemigo a otro.

### Diversión y habilidad

- **D-1 · Poco que decidir.** Dos de las cuatro órdenes son reflejos (tocar el rombo, «¡Cubríos!»)
  y la habilidad, si no se toca, la lanza la IA en cuanto está lista. Jugar bien da **6–8 puntos** más de victorias
  que dejarlo solo (`npm run calib`): no compensa mirar.
- **D-2 · Nada antes de la pelea.** Ni formación ni plan (se aplazó «hasta arena, torneos o
  amigos»; si viene el multijugador, toca ahora).
- **D-3 · Nada que anticipar.** El único aviso es el golpe fuerte; no hay intenciones que leer ni
  respuestas que guardar.
- **D-4 · Ritmo plano.** De 20 a 90 s en los que pasa algo de vez en cuando.

### Aspecto e interfaz

- **U-1 ·** La arena es un recuadro en mitad de una pantalla vacía; nombres en letra mínima.
- **U-2 ·** En el asalto la pelea son pocos píxeles dentro de toda la taberna, la cámara no se
  acerca y acaba de golpe en «¡Los habéis echado!».
- **U-3 ·** Sin cierre: ninguna pantalla de resultado (quién hizo qué, experiencia, heridas).
- **U-4 ·** Falta el «golpe» que ya pedía la auditoría de calidad: pausa en el impacto, temblor,
  destello y cámara lenta en el último golpe.

### Asaltos

- **A-1 ·** Solo en un sentido: nos asaltan, al azar por notoriedad.
- **A-2 ·** El asalto ya sabe de salas, caminos, puertas, cerraduras, sacos y reloj: es justo lo que
  hace falta para que asaltemos nosotros. Solo hay que poder darle la vuelta (quién es «de casa»).

## 2. Principios

1. **Un motor, una verdad:** lo que se ve es lo que decide.
2. **Un lenguaje:** la misma cara (vida, números, intenciones) y las mismas manos en todas las
   peleas.
3. **Jugar nunca es obligatorio contra la máquina, pero se nota:** sola, como hoy; jugando bien,
   **15–20 puntos** más en las peleas difíciles y poder ganar alguna que sola no se gana.
4. **Decidir antes que reaccionar:** leer al enemigo y gastar bien lo que se tiene. Los reflejos,
   de adorno. Es lo que hace que el multijugador tenga habilidad sin ser un juego de dedos.
5. **Con un dedo, en el móvil:** pausa táctica y nada que exija precisión.

## 3. La propuesta

### 3.1 El núcleo: intención y respuesta

- **Cada enemigo enseña lo que va a hacer** con un icono sobre la cabeza y su cuenta atrás (como el
  aviso del jefe, pero de todos y distinto según el bicho). Repertorio corto y común:
  - **Golpe** (lo normal).
  - **Carga** a uno (fuerte): la para la Guardia del guerrero, o se aparta al marcado a la fila de
    atrás.
  - **Barrido / aliento** (a una fila o a todos): «¡Cubríos!» o el Escudo arcano.
  - **Conjuro** (se puede cortar): la Puñalada o el Tiro certero lo interrumpen.
  - **Invocar** (llegan esbirros), **Escudo** (solo lo rompe el daño arcano), **Veneno / maldición**
    (lo quita Purificar) y **Furia** (por debajo del 30 %, más rápido).
- **Cada jefe con lo suyo** (dos o tres intenciones y una fase a media vida). Ejemplos: la Reina de
  la Cripta invoca esqueletos y lanza el Lamento (conjuro que baja el ataque); la dragona, aliento
  en área y vuelo (fuera del alcance de los de cuerpo a cuerpo unos segundos); el jabalí, embestida
  a uno; el Rey Ahogado, agarre (se suelta a golpes) y marea; la sierpe, veneno y muda (escudo).
- **Familias de enemigos** que se distinguen: bandidos (cargan al más flojo, huyen al 25 %),
  trasgos (muchos y flojos, roban), muertos (lentos, aguantan las puñaladas), alimañas (veneno) y
  grandes (embestida).
- **Dos habilidades por héroe:** la de hoy (ataque) y una **respuesta** (recarga larga):

  | Clase | Ataque (hoy) | Respuesta (nueva) |
  | --- | --- | --- |
  | Guerrero | Provocar | **Guardia:** se queda con la carga que iba a otro |
  | Pícaro | Puñalada (además, corta conjuros) | **Esquivar:** anula el próximo golpe y deja un crítico |
  | Mago | Bola de fuego (rompe escudos) | **Escudo arcano:** el próximo golpe de área a todos hace poco |
  | Clérigo | Curar | **Purificar:** quita veneno y maldición; una vez, levanta a un caído |
  | Explorador | Andanada | **Tiro certero:** corta conjuros desde lejos y alcanza a los que vuelan |

- **«¡Cubríos!»** se queda para todos, pero la buena respuesta es la de la clase.
- **Pausa táctica:** tocar a un héroe pone la pelea a cámara lenta (como ya hace el asalto al
  arrastrar, al 30 %) hasta elegir qué hace.
- **Crítico como premio a leer bien** (propuesto): responder bien a una intención (cortar, parar
  la carga) deja abierto un contraataque crítico. El rombo al azar desaparece o se queda de adorno.
- **Sin jugador**, la IA responde a las intenciones con cierta probabilidad (como hoy `AI_COVER`):
  calibrado para que sola gane como ahora.

### 3.2 Antes de la pelea: formación ligera y tácticas

- **Dos filas:** delante reciben el cuerpo a cuerpo y las cargas; detrás, solo áreas y tiros. Se
  elige en la hoja del grupo al salir y se cambia en la pelea arrastrando (tarda un momento). Por
  defecto, guerreros y clérigos delante.
- **Tácticas guardadas:** tres o cuatro reglas por héroe, en frases («cura al que baje de la
  mitad», «guarda la Guardia para las cargas», «corta conjuros», «ve a por los de detrás»), con
  unas por clase de serie. Mandan cuando no se juega (expediciones, juego cerrado) y son lo que
  pelea por ti en el multijugador sin conexión: preparar también es habilidad.

### 3.3 Qué pelea se juega (consistencia)

| Pelea | Propuesta |
| --- | --- |
| Encargo suelto | **El motor decide** (recalibrado con `npm run calib`); la tira enseña la de verdad. Se resuelve sola con las tácticas. |
| Expedición | Sola, con las tácticas guardadas; guardianes y emboscadas grandes, en directo si se está (como ya). |
| Jefe de historia / guardián | En directo con intenciones: el escaparate. |
| Asalto a la taberna | En directo por salas, con intenciones y mejor lectura (3.5). |
| Ladrón | Pelea corta en la sala, con la misma cara (o se queda como está: es pequeña). |
| Golpe de mano (nuevo) | En directo por salas (3.5). |
| Arena y amigos (nuevo) | 3.6. |

- **Una escena para las peleas a campo abierto:** el visor (con los calcos nuevos, el que ya usan
  expediciones y tira) pasa a ser también la arena de los jefes; `world/battle.ts` se jubila poco a
  poco. La taberna sigue para los asaltos. Las dos con la misma cara.
- **Las mismas manos en todas:** tocar a un héroe, lo eliges (y cámara lenta); tocar a un enemigo
  con él elegido, su blanco; sus dos habilidades, en su tarjeta; arrastrarlo, de fila (campo) o de
  sala (asalto).

### 3.4 Aspecto e interfaz

- **A pantalla completa** (apaisado y vertical) y con cámara que se acerca a la pelea.
- **Una cara para todas:** arriba, los enemigos con su vida y su intención (icono y cuenta atrás);
  abajo, las tarjetas de los héroes (vida, dos botones de habilidad, estado); una barra fina de
  vida sobre cada uno.
- **Telegrafía en el suelo:** zona roja para las áreas, línea para las cargas y un círculo que se
  cierra para los conjuros.
- **Golpe:** pausa en el impacto (60–80 ms), temblor y destello en los fuertes, números con algo de
  física, cámara lenta en el golpe final, sonido por tipo.
- **Pantalla de resultado:** quién destacó, daño y curas por héroe, experiencia y subidas de
  nivel, heridas, botín y «Ver otra vez».
- **Siempre** ×1/×2, «Saltar» y un modo «sin prisa» (las intenciones duran más).
- **Asalto:** la cámara sigue la sala donde se pelea, la tira de retratos más baja y apartada, y
  la ruta de los bandidos marcada.
- Arte (encargo aparte): iconos de intención, telegrafías y poses de guardia y esquiva.

### 3.5 Asaltos en los dos sentidos

Un asalto es una pelea en un plano de salas con puertas, cerraduras, botín y reloj. Da igual quién
ataque: `Assault` se generaliza para que «los de casa» puedan ser los otros.

**Defensa (lo de hoy, mejorado):**

- Con chivatazo, preparar: puestos de guardia (ya hay), una trampa por sala y elegir dónde
  plantar cara.
- Intenciones de los bandidos: a qué sala va cada uno (ruta marcada); el cabecilla, con las suyas.
- Perseguir a los que huyen con sacos (lo que ya pedía la propuesta de asaltos, punto 4).

**Ataque, nuevo: «Golpe de mano».**

- **Dónde:** la guarida de la banda que nos asaltó (recuperar lo robado: cierra el círculo),
  campamentos de contrabandistas y los parajes de las expediciones (cueva, mina, torre, ruinas),
  que ya salen en el mapa. Salen por chivatazo, por espías o al descubrirlos en una expedición.
- **Cómo se juega:**
  1. **Explorar** (pícaro, explorador o un espía pagado): sin explorar, las salas están en niebla.
  2. **Elegir grupo y entrada:** la puerta, la ventana (pícaro) o el tejado (explorador).
  3. **En directo:** mover a los héroes sala a sala, abrir cerraduras (el pícaro, más rápido),
     romper puertas (el guerrero), pelear en cada sala con el núcleo de 3.1, coger el botín y salir
     antes de que la alarma traiga refuerzos. La habilidad está en la ruta y en el tiempo.
- **Riesgo:** botín de verdad; si sale mal, heridas y sin botín (bajas, solo con la regla de A8).
- **Sin jugar:** se resuelve con las tácticas guardadas, con más prudencia.

**Entre jugadores (con servidor):** asaltar la taberna de otro gremio, sin que esté conectado: su
plano real, sus héroes defendiendo con sus tácticas y sus guardias. Botín con tope (una parte de lo
que hay en la cámara, sin arruinar a nadie), tregua después de un asalto, y el aviso «te han
asaltado» con «Ver la pelea» y «Devolver la visita». Defender pasa a ser **diseñar la taberna**
(salas, cerraduras, guardias): construir gana un sentido nuevo.

### 3.6 Multijugador y habilidad

1. **Fantasma (sin servidor o casi):** tu grupo contra el de un amigo por código, cada uno con sus
   tácticas guardadas. Determinista: los dos ven la misma pelea. La habilidad es preparar.
2. **Asaltos asíncronos** entre tabernas (servidor pequeño que guarda instantáneas).
3. **Duelo en directo** (3 contra 3, al mejor de tres, armas romas): sin pausa; las habilidades
   del rival enseñan su intención un segundo antes, así que se juega a leer y responder. La red es
   barata porque el motor es determinista y las órdenes llevan su paso: se mandan solo órdenes, y
   el servidor puede repetir la pelea para comprobarla. Opción «justa»: niveles y equipo igualados.

Lo de qué servicios usar (Epic, Cloudflare…) se está mirando en otra conversación; esto solo pide
guardar instantáneas y pasar órdenes.

### 3.7 Por dentro (lo delicado)

- **Repeticiones viejas:** cambiar el motor cambia cómo se ven las peleas guardadas (`fight.sim`).
  Guardar la versión del motor en cada pelea y conservar el motor viejo para repetirlas (o guardar
  el registro ya jugado). Las peleas de referencia (`peleas.test.ts`) pasan a ser por versión.
- **Calibrado:** `npm run calib` y `npm run sim` con la IA nueva: sola, como hoy; jugando bien, la
  mejora del principio 3.
- **Generalizar `Assault`:** quién es «de casa» y el plano de cualquier sitio, no solo nuestra
  taberna.

## 4. Por fases

| Fase | Qué | Cambia reglas |
| --- | --- | --- |
| F1 | Cara única, golpe, pantalla de resultado, arena a pantalla completa; asalto con cámara y tira apartada | No |
| F2 | Intención y respuesta: intenciones, segunda habilidad, jefes y familias con lo suyo; versión del motor; calibrado | Sí |
| F3 | Formación de dos filas y tácticas guardadas | Sí |
| F4 | Encargos con el motor; expediciones con tácticas; el visor como arena de los jefes | Sí |
| F5 | Golpe de mano contra guaridas y parajes | Nuevo |
| F6 | Multijugador: fantasma, asaltos asíncronos, duelo en directo | Nuevo |

## 5. Decisiones

- **CB1 · Encargos:** (a) el motor decide; (b) sigue la tirada, sin enseñar una pelea ajustada
  (solo el resumen); (c) como está.
- **CB2 · Núcleo:** (a) intención y respuesta; (b) solo pulir lo de hoy.
- **CB3 · Segunda habilidad (respuesta) por clase:** (a) sí; (b) no, una sola con dos usos.
- **CB4 · Pausa táctica contra la máquina:** (a) cámara lenta al tocar a un héroe; (b) pausa del
  todo; (c) como hoy (solo al arrastrar en el asalto).
- **CB5 · Críticos:** (a) contraataque al responder bien; (b) el rombo de hoy; (c) se quitan.
- **CB6 · Formación de dos filas:** (a) ahora (F3); (b) con el multijugador; (c) no.
- **CB7 · Tácticas guardadas:** (a) reglas por héroe; (b) solo modos por grupo («prudente», «al
  ataque»); (c) no.
- **CB8 · El visor como arena de los jefes** (jubilar `battle.ts`): (a) sí; (b) no.
- **CB9 · Golpe de mano contra guaridas y parajes:** (a) sí, tras F2; (b) más adelante.
- **CB10 · Asaltos entre jugadores:** (a) sí, con tope de botín y tregua; (b) solo contra la
  máquina; (c) no.
- **CB11 · Duelo en directo:** (a) objetivo a medio plazo; (b) solo fantasma.
- **CB12 · Por dónde empezar:** (a) F1 (cara y golpe, sin tocar reglas); (b) F2 directamente.
