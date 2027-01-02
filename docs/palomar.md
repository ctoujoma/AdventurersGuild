# El Palomar: estado

Encargo: [`encargos/palomar.md`](encargos/palomar.md). Plan del online: [`online.md`](online.md).

- **Paso 1 (bocetos y opciones):** hecho, 36 de 36 contestadas. Página «El Palomar: decisiones» (privada):
  https://claude.ai/artifact/EGzzfv6zFjxTcesSgBLuhC
- **Paso 2 (en el juego, con Beta):** hecho lo de «En el juego». Falta lo de «Lo que falta», en PR aparte.

- **Visitar tabernas:** decidido (17 de 17) y hecho. Página «Visitar tabernas: decisiones» (privada):
  https://claude.ai/artifact/Sc5v1qtPgco4T4154Ugxgd. Abajo, «Las visitas, hechas».

Los ids de las decisiones no se cambian nunca: con ellos se guardan las respuestas.

## Lo decidido

Las respuestas están en la base de datos del artefacto (`6b82b30c-1e53-4348-a741-9b6a0f518fa3`), colección
`respuestas`: un documento por decisión y las notas en `nota-p<n>`. Las opciones, en `tools/palomar/puntos.ts`.

| Punto       | Respuestas                                                                                         |
| ----------- | -------------------------------------------------------------------------------------------------- |
| 1. Qué hace | `estancias` cuatro · `donde` sí · `futuro` la polea sale con lo que llegue                         |
| 2. Dónde    | `crece` por encima de todo · `asoma` sale sola y se puede mover                                    |
| 3. Cuándo   | `ruina` la sala rota · `cuenta` una vez abierta, para siempre · `invitado` **no: dos torres**      |
| 4. Niveles  | `reparto` noticias en el 2 · `nivel3` comodidades                                                  |
| 5. Gente    | `subida` la escalera, un tramo más · `acceso` siempre tras una · `corte` **redondo** · `gente` de visita                                      |
| 6. Palomas  | `nidos` luz · `cuervo` reparto · `migas` sí · `pintar` por zonas                                                        |
| 7. Ventana  | `ficha` pestañas · `poramigo` sí                                                                   |
| 8. Gaceta   | `mensajero` **hay que tener a Carbón** · `cada` día de verdad · `hechos` todos                     |
| 9. Encender | `privacidad` antes de pagar · `cerrar` postigos                                                    |
| 10. Comarca | `irias` su fila a trazos                                                                           |
| 11. BOT     | `cuantos` hasta doce filas · `quienes` pueblos · `marca` sin número                                |
| 12. Menú    | `rapido` el primer amigo que acepte · `antiguos` esperan en la ruina                                                                     |
| 13. Mejoras | `guardarse` sí · `brindis` sí · `entretodos` **luego** · `dejareto` luego · `primero` **visitar**  |

De sus notas:

- **Altura:** una planta menos; justo encima del tejado de su escalera. Se mueve desde Obras, de escalera en escalera.
- **Escalera:** nada de escaleras por fuera. La torre se alinea con una escalera de la taberna, que entra en ella.
- **Entrada:** por una trampilla en el suelo de la planta más baja. La torre, media sala por encima del tejado de su
  escalera, para no chocar con él.
- **Forma:** redonda, en 3D de verdad, y por dentro con las paredes curvas y con cosas pintadas. El dibujo de las
  estancias le gusta: no cambiarlo.
- **Nidos:** 8, 16 y 40; se amplían solos y gratis, con palomas grandes en los dos primeros. El escudo es el de la
  taberna de cada uno. Los de dentro van solo en la pared del fondo: en las de lado
  engañan, porque no se llenan. Pintar la paloma, por zonas; píxel a píxel, en un futuro.
- **Carbón:** sigue en su cartel y a ratos vuela alrededor de la torre. Si no se tiene, la gaceta ofrece contratarlo.
- **Las que vuelan** alrededor de la torre: las de los amigos que están jugando, con sus colores, Migas y cinco grises sin
  dueño, que están siempre que haya conexión (usuario, 27 de diciembre). Sin conexión se van todas y se cierran los postigos.
- **La polea** no debe complicar: salió con las visitas.
- **De lejos**, con la torre cerrada, las ventanas son huecos de verdad: se ve lo de dentro.
- **Gaceta:** cada 24 horas de reloj como mucho; sin noticias, no viene.
- **Nombres:** al preguntar, explicar que hay un nombre público (por piezas) y el de siempre, que solo ven los amigos.
- **Palabras:** «Mostrarme al mundo» y «Dejar de mostrarme» (nunca «salir en la Comarca»); «BOT», no «del juego».
- **Menú:** «Duelo rápido», con el primer amigo que acepte. En un futuro, con desconocidos que también busquen.
- **Calidad:** si algo sale rico, puede ser el nuevo listón del proyecto. Y no se enseña nada que no se pueda usar.
- **Retar a quien no está**, de dos formas: contra su grupo, llevado por el juego (tras el combate nuevo), o un reto que
  ve al conectarse y se juega en directo.

## El rumbo

Tres vueltas con el usuario (26 de diciembre):

1. Una pared de nidos en el tejado: no; lo quiere como **centro de todo el multijugador**.
2. Un edificio propio a la izquierda: bien por dentro, pero pegado a la puerta y **tapando el paso**.
3. **Una torre de tres alturas que asoma por detrás de la taberna**, por encima del tejado. Es lo que hay en la
   página, dibujado dentro del motor del juego y probado con su partida.

De cerca se ve en corte, como las salas; al alejar del todo, cerrada, con sus ventanas encendidas de noche. Cada
sitio es también una pestaña de la ventana:

| Sitio                 | Pestaña  | Qué                                                               |
| --------------------- | -------- | ----------------------------------------------------------------- |
| (La torre entera)     | Sala     | Nivel, mejorar, qué hay dentro y desconectarse                    |
| Los nidos (arriba)    | Amigos   | Un nido por amigo (40), encendido si juega; añadir, retar, quitar |
| La posta              | Noticias | Tablón de amigos y de la Comarca, gaceta                          |
| La mesa de la comarca | Grupo    | El grupo de duelo y la expedición con amigos                      |
| La polea (por fuera)  | Visitas  | Propinas, firmas y libro; más adelante, regalos y caravanas       |

**Decidido por el usuario en el chat** (26 y 27 de diciembre):

- En **ruinas desde el día 1**, más baja que la torre reparada: solo la sala de los nidos, rota.
- Se repara con **cuatro héroes de nivel 15**. En el simulador (12 partidas, sin Beta), hacia el día 68 (58–101).
- **2500 de oro** repararla y **1000** cada mejora.
- **Lo online empieza al repararla**, no antes; en el menú sale entonces.
- **Retar a duelo, con el nivel 1**; las **funciones avanzadas, con el 3**.

**Reparto propuesto** (`NIVELES` en `puntos.ts`; cada nivel sube la torre una altura): 1, los nidos (amigos y duelos);
2, la posta (tablón, Comarca y gaceta); 3, la mesa (cara a cara, revancha y grupo guardado; más adelante, expedición
conjunta, héroe prestado, asaltos y torneos). Esto cambia lo dicho en el encargo de que los niveles no cierren nada.

## En el juego

| Qué                                                                        | Dónde                                                                        |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Reparar, mejorar, mover, postigos y cuándo empieza lo online               | `core/palomar.ts`, `PALOMAR_COSTE` en `core/balance.ts`                      |
| La torre: `sitio` (dónde), `forma` (3D), `estancias` y `aves` (dibujos)    | `world/rooms/palomar/`; lo monta `index.ts` (`PalomarArt`)                   |
| Los nidos con los amigos, las que vuelan, Migas y Carbón                   | `palomar/vida.ts`; quién hay, `ui/nidos.ts` (`SceneModel.palomar`)           |
| Pintar la paloma propia, y cómo se ve cada una                             | `ui/PintaPaloma.tsx`; `palomar/aves.ts` (`pintada`) y `nidos.ts` (`plumaDe`)  |
| Los héroes libres que suben un rato                                        | `Crowd.subeTorre` hasta el último tramo; de ahí, `palomar/visitas.ts`        |
| La ventana: la sala y una pestaña por planta                               | `ui/PalomarPanel.tsx`; los duelos, a pantalla completa (`duelo/DueloApp.tsx`) |
| La tarjeta de nivel y la ventana de «Mejorar», las de todas las salas      | `ui/TarjetaNivel.tsx` (la usa también `RoomPanel.tsx`)                       |
| La hoja de cada amigo: retar, cara a cara, quién destaca y su mes          | `ui/HojaAmigo.tsx`                                                           |
| Apodo, código fijo y peticiones de amistad (con o sin la otra persona)     | `ui/AmistadPalomar.tsx`, `platform/amigos.ts`; [`online.md`](online.md)       |
| Cara a cara, MVP y sanador; grupo preparado (en el navegador)              | `duelo/caraACara.ts`, `duelo/grupo.ts`                                       |
| Quien abre un enlace sin tener la torre                                    | `duelo/Invitado.tsx`                                                         |

**El panel** (rehecho el 27 de diciembre; elegidas la propuesta B y la pestaña de sala de la C):

- **Sala**, la primera, con la misma tarjeta de nivel que las demás salas. Con tres pestañas o más, solo el icono. «Mover»
  está solo en Obras.
- **Amigos:** los nidos; al tocar uno, su hoja (con «←»). «Añadir» es el primer nido vacío y abre otra hoja: el código de
  alguien, el tuyo y los duelos sueltos. «Duelo rápido» y «Practicar», al pie, siempre a la vista.
- **La hoja del amigo** (`ui/HojaAmigo.tsx`), en bloques, uno por cosa que se puede hacer: ver «Practicar contra su grupo»,
  abajo. Debajo, su MVP, su mejor sanador, tu MVP y sus cifras del mes. El MVP de un duelo es quien más vida ha quitado y
  curado de su grupo. Se apunta en cada duelo acabado, desde cualquier nivel; de los de antes solo hay ganados y perdidos.
- **Todo en bloques** (30 de diciembre; usuario: «sigue estando todo muy apilado, puede ser agobiante para alguien
  nuevo»). La regla de la hoja del amigo, en todas las pestañas (`ui/Bloque.tsx`):
  - Un bloque por cosa, con su icono y su nombre; a la izquierda, lo suyo en una o dos líneas; a la derecha, su botón.
  - En dorado, solo lo que toca ahora; lo que espera algo de uno, primero y con el filo dorado.
  - Lo que se ajusta de vez en cuando o se lee una vez, plegado: cambiar el apodo o el código, qué se guarda de ti y, con
    el grupo completo, la lista de héroes («Cambiar héroes»).
  - En Noticias, lo que se comparte con los amigos va junto en «Qué ven de ti» (`ui/QueVen.tsx`); antes se pedía en dos
    sitios. Mostrarse al mundo sigue en la Comarca.
  - En Sala, cada pestaña es un botón entero que dice para qué sirve, también la Cesta.
- **Los nombres** (28 de diciembre): dos palabras para todo. **Duelo en directo**, jugáis los dos; **Practicar**, juegas
  contra el juego (el muñeco de paja, con un grupo de muñecos con el arma de su clase, o el grupo de un amigo). Las plantas se llaman como sus pestañas (Amigos, Noticias,
  Grupo y Cesta) y «echar los postigos» es «Desconectar». En el código y en los apuntes de aquí siguen `nidos`,
  `posta`, `mesa`, `envios` y `postigos`.

**En PC, la torre en medio** (elegida por el usuario el 31 de diciembre entre tres; página «El Palomar en PC: propuestas»,
privada: https://claude.ai/artifact/MhdNzWC8mmrH8Xg4UUeSbS). Solo con `useWide()` y la torre abierta; en ruinas, desconectada
y en móvil o tableta sigue el panel de siempre, sin cambios.

- **Sin panel ni pestañas:** cada planta lleva su cartel (`Carteles`, `ui/Ventanas.tsx`), que sigue a la cámara y no se sale de lo
  que se ve. A los lados, ventanas flotantes con los mismos bloques: a la izquierda, lo que se mira; a la derecha, lo que se
  hace (`EnVentanas`, `ui/PalomarPanel.tsx`). Lo que espera algo, en «Te esperan», solo si lo hay.
- Con un amigo abierto, tocar otro nido de la torre cambia de amigo.
- **Un bloque nuevo en la hoja del amigo** va en `QueHacer` (o en `LoSuyo`, si es algo suyo): sale en los dos sitios.
- **La vista:** `focus('palomar:entera')` (`RoomScene.focusTorre`) encuadra todas las plantas entre las ventanas, con el píxel nítido;
  si el tejado no cabe, se corta. Al cerrar se vuelve al zoom de antes. Las ventanas no cuentan como tapado (`ui/cover.ts`).
- `Ventanas` y `Ventana` valen para otras salas.

Lo que hay que saber para tocar la torre:

- **La forma:** cada pieza es un dibujo plano y la forma en que se dobla: cilindro, cono o disco (`piezas`). Muros,
  pisos, alero, tejado y fuste salen de la misma planta (`planta`). El corte es redondo.
- **La perspectiva:** la de verdad, con el punto de fuga del edificio. El ojo está muy cerca y a algo tan alto lo
  deforma: por eso la torre entera va aplastada hacia el corte (`APLASTA`). Suavizarla de otra forma se nota.
- **Por detrás de la taberna:** está en un punto fijo del mundo, a `DETRAS` de hondo (entre su escalera y el canto de
  atrás del tejado), y ampliada lo que ahí encoge la perspectiva, para salir con sus píxeles justos. `corre` dice lo que
  se mueve con la cámara, **igual de lado que de arriba abajo**: cualquier cuenta de dónde se ve algo suyo pasa por ahí.
  Además, `draw` la aleja desde el ojo (`FONDO`): no cambia lo que se ve, solo hace que la taberna la tape.
- **Sitio:** el eje de una escalera; lo único guardado es cuál. El pie, media sala por encima del tejado que tiene
  delante (`LEVANTA`). El fuste baja hasta el suelo y se estira solo.
- **Cerrada:** las piezas con `tapa` aparecen de lejos (`coverFade`) y sus ventanas son huecos (`vano`).
- **La gente:** el último tramo no cuenta como rellano en `layout.ts` (levantaría el tejado). Mientras alguien está
  arriba, para la casa no está; si anochece, hay asalto, obras o una tarea, aparece en el último rellano.

## Lo que falta

Repasado el 27 de diciembre: el chat entero, las 36 respuestas, sus notas y lo que prometía la página (lo contado en
cada opción está en `tools/palomar/puntos.ts`; los bocetos que se movían, en `tools/palomar/` del commit `823fe7f`).

**Primero**

- **Probarlo con el puente de verdad y dos móviles.** En local, con el puente de `puente/` (`wrangler dev`, ver su
  `README.md`) y dos navegadores, van la petición de amistad, los nidos que se encienden, el reto, el sí y el no (27 de
  diciembre).

**De arte y escena**

- **Puntos de arte del usuario** (27 de diciembre), hechos: la franja de rejilla vieja a los lados de la pared de los
  nidos (era el dibujo repetido en espejo; ahora, tablas), y la torre que iba a otra velocidad que el edificio (de arriba
  abajo se movía como la fachada, no como algo de detrás). Pueden venir más.

**De juego**

- **La hoja del amigo** crece con cada cosa nueva: regalar, prestar, asaltar y más estadísticas.

**La lista** (usuario, 29 de diciembre: recordarla en cada entrega e ir tachando):

- [x] **Regalos:** una ronda, materiales o una pieza de equipo (abajo).
- [x] **Expedición con amigos**, hasta cuatro tabernas (abajo).
- [x] **La interfaz en PC**, más ancha y con más aire ([encargo](encargos/palomar-pc.md); abajo, «En PC»).
- [x] **Quién se queda a quien se une por el camino** en la expedición con amigos: sorteo entre los que lo quieran (abajo).
- [ ] **Héroe prestado:** para un encargo; no puede morir. **En pausa** (usuario, 30 de diciembre: no es prioridad ahora).
  Propuesto y sin contestar: que el dueño no lo pierda mientras tanto (sale de la copia de su grupo de duelo, que ya guarda
  el puente); uno al día por amigo, dos niveles por encima del mejor de uno como mucho; al dueño, un aviso y una propina
  que pone el juego, sin experiencia.
- [x] **Caravanas** (mandarle materiales): dentro de los regalos.
- [ ] **Asaltar su taberna:** hoy el motor solo da órdenes a quien defiende (F5 del combate).
- [ ] **Duelo rápido con desconocidos:** cuando haya más gente.
- [ ] **La paloma, píxel a píxel.**
- [ ] **Probar con dos móviles** (el usuario): visita con gestos, duelo, practicar, los regalos y la expedición.
- [ ] **Cifras de los BOT,** con un mes entero de gente de verdad.
- [ ] **Meta del mes entre todos los amigos**, con el jefe de la comarca. **Aparcada** (usuario, 29 de diciembre): con 5 o
  6 testers no luce; se retoma cuando haya más gente. Página:
  [«El jefe del mes: decisiones»](https://claude.ai/artifact/NVvuXnCmVZty7Mvepg3tLj) (privada; código en
  `tools/palomar/mes/`, con el `pagina.js` de `tools/palomar/visitas/`). Al retomarla:
  - Contestado: una cuadrilla de 2 a 12, y un jefe distinto cada mes, el mismo para todos, quizá con otro color para que
    no parezca el de siempre.
  - **Si se ve gigante desde casa, tiene que ser gigante en la pelea**, o no se entiende. Pide otro encuadre y otro
    dibujo.
  - De fondo todo el mes **puede cansar**: mejor solo a ratos.
  - Se probó en la escena con una lámina entre la del cielo (`skyCanvas`) y la 3D, y se puede hacer.
- Torneos y apuestas, en la Arena (otra sala).

**La expedición con amigos, hecha** (29 de diciembre). La primera propuesta, por turnos, no gustó
([página](https://claude.ai/artifact/29yA7T6B2JEx2yzg7ezhds), descartada; código en `tools/palomar/juntos/`). Lo que
decidió el usuario:

- **Una expedición de verdad**, con los combates resueltos solos. A quien está en el juego se le avisa de cada pelea y
  puede verla, sin jugarla.
- **Sin final fijado:** siguen hasta que algo o una decisión los hace volver.
- **El paso:** con todos en el juego, como a x1 (un día, seis minutos). Si falta alguno, a tiempo real (un día, un día de
  verdad), y se dice. Sale de `DAY_SECONDS`; el puente lleva su copia (`DIA_VIVO`) y una prueba avisa si no coinciden.
  Si algún día se cambia, mirar los viajes en marcha: su reloj va en segundos.
- **Encuentros y decisiones:** se avisa a quien esté; si están varios, votan, y si empatan, al azar.
  - **Si no vota nadie, eligen ellos** (`eligen`; usuario: «siempre eligen no hacer nada, ni abrir cofre ni nada»). Antes
    pasaban siempre de largo y, a tiempo real, casi nunca hay nadie para votar.
  - **Con qué actitud** (usuario: «arriesgarse siempre, a medias, y cauto»): cada uno marca la suya, al prepararla o en
    marcha, y manda la más marcada; si solo marca uno, la suya; si empatan o no marca nadie, a medias (`actitudDe`,
    `EXP_SE_ATREVEN`). Va en el texto del viaje (`actitudes`, por puesto): el puente no la conoce. Los prudentes, además,
    esquivan a los jefes que no pueden ganar. Lo que llevan no lo venden nunca sin preguntar.
  - **Sin nadie jugando no se paran a esperar votos** (usuario: «no debería detenerse el tiempo para una decisión»): el
    reloj lo lleva el puente y corre siempre; lo que pasó sin nadie se calcula cuando entra alguno (`nadie` en `avanza`).
    Con alguien delante sí esperan, hasta la noche o hasta un día.
  - Medido con viajes de cuatro días sin votos: de un 28 % del tiempo parados a un 5–7 %, y más del doble de botín.
  - **Avisa como las normales:** aviso, campana, «Fuera», mapa y el globo de la puerta. El reloj de la taberna no baja
    a x½: el del viaje es otro.
- **Seis héroes entre todos**, los que cada uno quiera o pueda. Mientras tanto están fuera, como en cualquier otra.
- **Con varios amigos** (usuario: «añade tres amigos»): se invita hasta a tres (`MAX_INVITADOS`), cuatro tabernas en
  total. Van con quien invita; entre ellos no hace falta que sean amigos.
  - A quien no ha contestado se le guarda un sitio (`libres`).
  - Un «no» solo quita a esa persona, y se avisa a quien invitó. Si no queda nadie más, no hay viaje.
- **Se prepara entre todos, en una mesa** (30 de diciembre; usuario: «deberían ver el menú de selección en tiempo real
  entre todos»). Quien invita solo dice con quién y a dónde; luego todos ven la misma hoja:
  - Arriba, en el paisaje, los héroes de cada uno según los pone, con sus raciones y pociones (ver «Los paneles y la
    campana»). Debajo, los suyos. Cada uno lleva **las
    raciones y pociones que quiera** de lo suyo; lo que sobre vuelve en la misma proporción (`Viaje.pone`).
  - Al decir **«Listo»**, los suyos y sus provisiones se apartan de casa; antes, no se toca nada. Con «Cambiar lo mío»
    vuelven. Con todos listos, **la pone en marcha cualquiera**. Quien invitó puede salir sin los que falten.
  - **No hace falta coincidir:** la mesa espera dos días. Quien entra más tarde ve lo que han puesto los demás. A los dos
    días salen los que estén listos, si entre ellos está quien invitó.
  - Quien invitó puede cambiar a dónde van, y entonces hay que volver a decir «Listo».
  - A quien no ha contestado y no es amigo suyo se le llama «alguien más»: su apodo no se dice hasta que conteste.
- **Quien se une por el camino** (31 de diciembre; usuario: «sorteo entre apuntados», «si sale otro, menos chance, que se una
  también», «una marquita de color con inicial»):
  - Se pueden unir hasta dos (`EXP_UNIDOS`), también en las expediciones de siempre; con uno ya, cruzarse con otro es más raro
    (`EXP_OTRO_UNIDO`). Antes, el segundo sustituía al primero sin decirlo. El primero va en `guest` y el otro en `guests`:
    así un juego de antes sigue entendiendo el viaje.
  - En el visor, **tocar su retrato** enseña cómo es, menos el rasgo oculto (`ui/UnidoCamino.tsx`). En la de amigos, además dice
    si se le quiere en el gremio: marco dorado, y en gris si no. En su foto, la marca de cada jugador que lo quiere: el color de su escudo y su inicial (dos letras, si coincide con la de otro). Es la misma que llevan los héroes de cada uno, pisando la esquina de su foto. Si ya había contestado, el primer toque solo enseña la ficha.
  - Lo guarda el puente aparte de las votaciones (`quieren`), para que un juego de antes no lo cierre. En casa ya no cambia.
  - **Al volver se sortea entre los apuntados** (`sortea`, igual en todos los juegos). Sin apuntados, entre los que no han
    dicho nada; si nadie lo quiere, se despide. «La mochila» y el informe dicen con quién se va. Quien gana decide como
    siempre: contratarlo, a la barra o que se vaya.
  - Si uno de los que van tiene el juego sin actualizar, el suyo hace el sorteo de antes (entre todos): puede no coincidir.
- **Los avisos:** la invitación se queda encima de la taberna hasta que se diga algo, y vuelve a salir al abrir el juego.
  Lo demás (estáis todos, solo faltas tú, una pelea, algo que decidir) espera si se está en un combate, un duelo o de
  visita, y sale al acabar, de cada expedición solo lo último de cada cosa. Si tiene el viaje abierto, no se avisa: ya lo está viendo.
  - Probado con tres navegadores y el puente en local: invitar, votar, uno se va (a tiempo real) y la vuelta.

**Los paneles y la campana, hechos** (30 de diciembre; usuario: «el panel podría mejorar mucho visualmente, y el de duelo
también», «aprovechar el sistema de avisos actual»):

- **La escena de los grupos** (`ui/EscenaGrupos.tsx`): el paisaje del visor y, delante, cada jugador con los suyos junto
  al letrero de su taberna, que **sube cuando está listo**. Quien entra da un salto; lo que no se sabe, en silueta. Debajo,
  una columna por jugador. Quieta con «menos movimiento». La usan la expedición, el duelo y «Llegas tarde»; vale para lo
  siguiente que se haga entre varios.
- **La expedición:** el destino se ve en el paisaje y se cambia ahí; raciones y pociones, al pie, siempre a mano (apretado,
  sigue); «Cómo funciona», plegado.
- **La sala del duelo:** los dos equipos frente a frente con el marcador. **Lo que elige el otro no se enseña**, solo si está
  listo; tras una pelea, el equipo con el que ha salido. Cuatro puestos y el detalle de uno en uno; igualados, las
  habilidades se tocan en vez de elegirse en listas. Fuera «Prototipo» y los ms: solo se dice si la conexión va lenta.
- **La campana** (`ui/avisosPalomar.ts`, con los de siempre en `ui/alerts.ts`): expediciones a las que le invitan, a
  medias, listas o con algo que votar; retos dejados y los que ya se pueden jugar; peticiones de amistad. Se quedan hasta
  que se resuelven o se descartan. Los que ya tienen su cartel o su aviso no suenan otra vez (`callado`).
- **Llegar tarde** (`platform/tardes.ts`): si la expedición sale sin él, la cancelan o caduca, el puente le dice por qué,
  también si no estaba (se lo guarda hasta que vuelva, los cinco últimos). Sale en la campana y lleva a una hoja que lo
  cuenta y deja preparar otra. Con la mesa abierta, la misma hoja al momento. Un reto en directo que se pasa sin contestar
  (dos minutos, o lo retiran, o estaba en otro duelo) también queda, y lleva a la hoja del amigo. Se olvida al mirarlo o en
  una semana.

Lo que propuse y no se ha discutido: vuelven heridos pero **no muere nadie**; a partes iguales, y una pieza para cada uno
si cae el guardián; se invita con la torre a nivel 3 y al otro le basta el 1.

- **El viaje** es una partida pequeña con los héroes de todos (`core/compartida.ts`): corre con el motor de las
  expediciones y su propia semilla, así que da lo mismo en todos los juegos. En `core/expedition.ts` solo cambia lo que
  lleva `juntos`.
- **Lo guarda el buzón de quien invita** (`puente/compartidas.ts`), comprimido y sin abrirlo, con el reloj y los votos. Lo
  hace avanzar el juego del primero de los que estén; si tarda, el siguiente. Si no hay nadie, se pone al día cuando entra
  alguno, y **lo que nadie contesta se resuelve solo**.
- **En la partida** solo va `compartidas` (quiénes y con quién). `platform/compartidas.ts` la cuadra con el puente: salen,
  se quedan o vuelven con su parte.
- **A un juego de antes** no se le invita (`compartidas` en `soy`). La mesa no la ve quien no la entiende (`mesa` en
  `soy`) hasta ponerse al día; las que él abre (`juntosInvita`, `juntosSi`) siguen valiendo y salen solas al contestar todos.
- Pantallas: `ui/Juntos.tsx` y las de siempre (`ExpeditionView`, `ExpeditionCard`, la mochila).
- Con seis, el botín crece con el grupo: cada taberna saca casi lo mismo que con tres héroes suyos (16 viajes: 1132 y 1071
  monedas).

**Los regalos, hechos** (29 de diciembre): **uno al día por amigo**, esté o no, desde el nivel 2.

- En la hoja del amigo, un bloque: se elige qué y se manda. Sale de casa cuando el puente dice que lo tiene. Se ve a la
  paloma de uno (o a Migas) irse con él colgando: un barril o un paquete.
  - **Una ronda:** 10 jarras de la bodega. Al servirla, +3 de moral a los que estén en casa y todos a la barra. Una por
    día de juego (`PalomarState.ronda`): con cuarenta amigos, las demás esperan.
  - **Materiales** (usuario: «con algún límite»): un lote de uno solo, de lo que se tenga. 10 de hierro, cuero o tela, 5
    de hierbas o madera, 3 de cristal (`REGALO_LOTE`: unas 100–125 monedas).
  - **Una pieza del arcón** (usuario: «incluso algún equipamiento/arma»): la que no lleve nadie, con su calidad y sus
    mejoras, **hasta épica** (`REGALO_CALIDAD`). Las legendarias y las que llevan candado, no. Como se
    pierde, se pregunta antes.
- Al otro le sube en la cesta y lo abre cuando quiera. Si no le cabe (almacén o arcón), **espera ahí: ni se vende ni se
  pierde**. A quien lo mandó le llega que ya lo tiene.
- La pestaña «Visitas» es ahora **«Cesta»**: también llegan cosas de quien no ha venido.
- Por el puente, solo claves y cifras (`Regalo` en `puente/visitas.ts`): la pieza se vuelve a montar allí, y lo que no
  exista o pase del límite no entra. A un juego de antes no se le manda y se le guarda (`regalos` en `soy`). Reglas en
  `core/regalo.ts`; pantallas, `ui/Regalo.tsx` y `ui/Envios.tsx`.
- La moral que dan la ronda y las visitas no baja a quien ya pasa de 100 (un veterano bien alojado). Otros sitios del
  juego (sucesos, vestidos…) sí le recortan a 100: por mirar, fuera del Palomar.

**Practicar contra su grupo, hecho** (28 de diciembre; página de propuestas:
https://claude.ai/artifact/Xn8EKmKYRibdTVEmVsjkFD, código en `tools/palomar/ausente/`). Lo que eligió el usuario:

| Decisión              | Respuesta                                                                                              |
| --------------------- | ------------------------------------------------------------------------------------------------------ |
| `boton` · `cuando`    | Si no está, dos botones: pedir un duelo en directo o pelear ya con su grupo. Si está, solo el directo   |
| `nivel`               | Con el 3, el de la mesa                                                                                |
| `grupo` · `mando`     | Su grupo de duelo, llevado por las tácticas de cada héroe                                              |
| `fuerza` · `rondas`   | Con todo o igualados, lo elige quien juega; una pelea                                                  |
| `marcador` · `premio` | Nada en el cara a cara ni premio: solo «Vencido {n} veces», que vuelve a cero si cambia de grupo       |
| `veces`               | Las que quiera; suma una al día como mucho                                                             |
| `aviso` · `devuelve`  | **No en la polea** (nota suya): en la hoja del amigo, donde ya salen los retos                          |
| `repite`              | Se puede ver la pelea entera                                                                           |

- **Su nota general:** hay demasiados nombres que no entiende quien no ha estado en el desarrollo. Hay que distinguir de un
  vistazo lo que se juega en directo de lo que se juega contra el grupo de alguien que no está.
- **La hoja, en bloques** (nota suya: todo apilado a lo ancho no deja ver qué va con qué): título; a la izquierda lo suyo y a
  la derecha su botón, todos en la misma columna (`.palomar-bloque`, `.palomar-lado`). Visitar, Duelo en directo («Retar» si
  está; si no, «Pedir») y Practicar contra su grupo. El orden no cambia nunca, y en dorado solo lo que se juega ya.

Cómo está hecho:

- **El puente** (`puente/practicas.ts`) guarda su grupo, un texto comprimido que no abre, y lo da a los que se tienen los dos en
  la lista. También cómo les ha ido a los demás contra él, con la pelea, hasta que lo recoge: la primera del día de cada
  amigo. Noventa días como mucho; el grupo se borra al desconectarse. Basta con tener la torre reparada para que practiquen
  contra el suyo.
- **Quien lo lleva** (`duelo/tacticas.ts`, `Conductor`): da órdenes como un jugador, siguiendo las tácticas de cada héroe y con
  sus reflejos; no toca `core/duelo*`. Con equipos iguales gana al muñeco el 80 %, y unas manos casi perfectas (`tino` 0,95)
  le ganan el 56 % (80 peleas por caso).
- **La repetición** (`duelo/pelea-guardada.ts`): semilla, equipos y órdenes. El juego del amigo la recalcula entera antes de
  ofrecerla; si no acaba igual (otra versión), solo sale el resultado. `Repeticion` en `duelo/partida.ts` la enseña.
- **En este navegador** (`platform/practicas.ts`, `jarro:practicas`): las veces vencido y la última de cada amigo. El aviso sale al
  entrar; vista, se queda una semana en su hoja. Mientras no se ve, su nido lleva carta. Pantallas, en `ui/Practicar.tsx`.

**Retar a quien no está: lo comprobado** con el motor real, 80 peleas por caso, sin tocar `core/duelo*`:

- La máquina del muñeco de paja contra otra igual (`tino` 0,6) gana el 49 %; una pelea dura 62 s de mediana. Con mejores
  manos (0,95), el 83 %. Con todo, dos niveles de ventaja (12 contra 10) dan el 85 % y cinco, el 100 %.
- Un grupo ocupa 1,8 KB (0,6 comprimido) y las órdenes de una pelea, 1,4 KB (0,25): cabe guardar la repetición, y el juego
  del otro puede volver a calcularla para comprobar el resultado (con la misma versión).
- En los duelos no valen las tácticas de cada héroe, y su ficha no las lleva: van aparte, con el grupo. (El muñeco no es el «Auto» de los encargos: tiene reglas fijas, iguales para todos.)

**Las visitas, hechas** (28 de diciembre). Lo que eligió el usuario:

| Decisión              | Respuesta                                                                                          |
| --------------------- | -------------------------------------------------------------------------------------------------- |
| `que` · `ve`          | Se entra y se recorre como la propia, sin cambiar nada; se ve todo menos las cuentas               |
| `cuando` · `permiso`  | Siempre (si no está, como la dejó) y todos los amigos, sin preguntar                               |
| `quien` · `premio`    | Va un héroe a elegir; vuelve con +5 de moral, una vez al día                                       |
| `reloj` · `viaje`     | La partida se para. Paloma por el arco, fundido, fachada que se abre: ~3 s, se salta tocando       |
| `puerta` · `tocar`    | Desde la hoja del amigo. Al tocar una sala, su nivel y el de la tuya; un héroe, nombre y nivel     |
| `propina` · `libro`   | 10, 25 o 50 de tu bolsillo, llega entera; firma con una frase hecha. Una de cada al día por amigo  |
| `aviso` · `invitar`   | Si está, lo ve en el momento y puede invitar a una jarra de su bodega; si no, al volver, en la cesta |
| `polea` · `nivel`     | La cesta sube llena y abre «Cesta». Visitar, con el nivel 1; propina, libro y polea, con el 2      |

- **La copia** (`ui/retrato.ts`): lo que pide la escena, sin oro, materiales ni nada más; 4–7 KB comprimida. El juego la
  sube al puente al tener la torre abierta, y otra vez cuando cambia; con quien está, se pide la de ese momento. El puente
  guarda **una por persona**, 90 días como mucho, y la borra al echar los postigos.
- **El puente** (`puente/visitas.ts`, desde `buzon.ts`) solo atiende entre amigos y pone los límites (una propina y una
  firma cada 20 h). Pasan claves: la frase es un número (`data/frases.ts`), nunca texto. Con un juego de antes no se ve y
  todo lo demás va igual.
- **Dónde está:** `platform/visitas.ts` (lo que va y viene, el libro y lo de la cesta, en el navegador), `core/visita.ts`
  (reglas y acciones `visita*`), `ui/Visita.tsx` (viaje, barra, fichas, propina y firma), `ui/Envios.tsx` (aviso, cesta y
  libro), `palomar/polea.ts` (la cesta) y `RoomScene.muda` y `llega` (cambiar de taberna y la llegada).
- Con mucha gente, la escena dibuja a 30 de golpe y a los demás de uno en uno (`Crowd.trae`); a quien viene de visita
  (`SceneHero.deVisita`), al momento.
- **En compañía** (con los dos en el juego; lo pidió el usuario): al tocar una sala, el héroe que está de visita va
  hasta ella en las dos pantallas (`SceneHero.mira`), se queda unos 25 s y sigue a su aire; con la torre, sube. Abajo,
  **Saludar, Brindar y Reír**: lo hace en las dos, y hasta dos de la casa que tenga al lado le contestan (también si el
  dueño no está). Si quien vive ahí no le tiene en pantalla, sale un aviso. Cada visita lleva un **contorno de color**, el
  de su escudo o el primero libre si se repite (`ui/halo.ts`), y encima su escudo, su apodo y su héroe.
  Por el puente pasan dos recados, `va` (el id de la sala) y `gesto` (uno de tres), sin guardarse, y solo hacia los
  juegos que dicen entenderlos (`gestos` en `soy`). Las posiciones no viajan: cada pantalla anda a su gente. Un
  visitante no ve a los otros que haya a la vez (pueden no ser amigos entre ellos).
- **El libro lo ve solo su dueño:** quién más ha pasado por casa de un amigo no se enseña.
- **Comprobado** después: el viaje dura 3,8 s en este contenedor (0,7 con «menos movimiento») y la cesta se ve bien de noche.
- **Falta** probarlo con el puente publicado y dos móviles.

**La paloma pintada y los escudos, hechos** (28 de diciembre):

- Se pinta en «Amigos» → «Tu paloma» (`ui/PintaPaloma.tsx`), desde el nivel 2: cuatro zonas y doce colores. Son cuatro
  letras en la partida (`PalomarState.paloma`; `ZONAS` y `TINTES` en `core/palomar.ts`, los tonos en `aves.ts`). Añadir
  un color es una letra más; quien tenga una versión anterior lo ve blanco.
- Va con el escudo de la taberna en la ficha del buzón (`Cara`, `puente/buzon.ts`): el puente la reparte a los amigos que
  estén y no la guarda; cada juego recuerda la última que vio. Al ir probando colores se manda una vez, segundo y medio
  después del último. Con quien nunca se coincide, el escudo llega por el tablón (si se muestra); la paloma, al coincidir.
- Sin pintar, el plumaje sale de su id, como antes. Sin saber su escudo, la tabla del nido queda vacía.
- **La luz de los nidos** (`palomar/vela.ts`): un farolillo en la esquina que ilumina la madera; en los de 40, donde no
  cabe, solo la llama. Tiembla un poco: ocho dibujos en fila y cada nido por el suyo, en una sola malla para todos. Con
  «menos movimiento», quieta. En el panel, sin temblar.
- Se ve en su nido (el escudo entero con ocho nidos; en pequeño con más), en su hoja, dando vueltas a la torre y en la
  mensajera que trae sus retos. La propia, ya pintada, también sale por el arco a dar vueltas.

**Los retos pendientes, hechos** (28 de diciembre): solo para quien no está; si está, el reto le llega al momento, como
siempre.

- En la hoja de quien no está, «Retar» pasa a ser «Pedir». Al entrar, un aviso: «Me apunto» o «No, gracias» (si
  ya coinciden, «Jugar»). Desde que se apunta, en cuanto coincidan les sale a los dos.
- **Sin bucle:** es uno por pareja, no uno en cada sentido. Si lo dejan los dos, ya lo quieren los dos. Caduca a los siete
  días, contados otra vez al aceptarlo, y se borra al empezar el duelo.
- A quien dice que no, no se le insiste mientras dure; el otro solo ve que sigue esperando.
- Lo guardan los buzones de los dos (`retos` en `puente/buzon.ts`): quién, desde cuándo y si lo quieren los dos; ni
  nombres ni nada escrito. De quien no está en la lista de amigos, ni se enseña ni se queda.
- Con un juego de antes no se ve, y todo lo demás va igual. `ui/RetoPendiente.tsx`; en la torre, una carta en su nido y,
  si se lo han dejado a él, la mensajera en la barandilla hasta que contesta.

**La invitación a un duelo, hecha** (28 de diciembre): el enlace lleva delante de la sala el nombre de quien invita y su
código de amistad (`#Ana=BCDFGHJK=MNPQR`, `platform/invitacion.ts`; no pasa por el puente, y un juego de antes lee solo la
sala). Quien lo abre ve quién le invita. Sin la torre, o si la sala ya no está, se guarda en su navegador
(`Amigos.invita`): sale en el panel de la ruina y, al tener la torre, un aviso lleva a pedir la amistad con el código ya
puesto. Se avisa una vez sin torre y otra con ella; después sigue en «Añadir». Sin apodo no hay código: solo el nombre.

**Los recados, hechos** (27 de diciembre): al retar se aparta el panel y se ve la torre, con la espera en una tarjeta
abajo. La paloma del amigo coge la carta, pasa por delante y se pierde a lo lejos; vuelve con la respuesta y, si es que
sí, el duelo se abre dos segundos después (con «menos movimiento», al momento). Si le retan a él, una mensajera con el
plumaje de quien reta espera en la barandilla con el sobre lacrado hasta que contesta. En `palomar/vida.ts`; llegan por
`PalomarScene.recados` (`ui/nidos.ts`) y `DueloApp.onRecado`.

**Migas y el primer reto, hechos** (27 de diciembre): con la torre abierta, una nota de Fausto presenta a Migas y propone
retar al muñeco de paja; se lleva la carta como las palomas de los amigos, vuelve y se juega un duelo de práctica. Al
acabar, los nidos y cómo se reta a un amigo. Sale una vez por partida, también a quien ya tenía la torre (nota `migas`
de `ui/tips.ts`; se apunta en `tips`, sin tocar el guardado); a quien apagó las notas del tío, en una tarjeta en los
nidos. Vale con retarlo o con «Ahora no»; practicar sigue al pie del panel.

**Los BOT, hechos** (27 de diciembre): `src/core/bots.ts` (cifras del mes en `BOTS`, iguales para todos y sin servidor)
y sus nombres e historias en `tablon.bots`. Llenan hasta doce filas y se van según entra gente; sin puesto ni copa. Las
cifras son a ojo: cuando haya un mes entero de gente de verdad, compararlas y ajustarlas.

**El panel de Noticias, pulido** (27 de diciembre): la temporada en una línea, «Amigos | Comarca» subrayadas (que no
parezcan las pestañas del panel), filas más bajas, tu fila siempre a la vista al pie, las notas juntas debajo y lo que
se guarda de ti, plegado una vez aceptado.

**La gaceta y el brindis, hechos** (27 de diciembre), en la posta, encima del tablón:

- **Qué sale:** los tres hechos más sonados de cada amigo en siete días, de clases distintas (`core/gaceta.ts`: copa,
  historia, jefe, rango, legendario, caído, duelos, asalto y expedición de cuatro días o más, por ese orden). Salen de
  comparar la partida antes y después de cada cambio (`GameState.hechos`); los duelos seguidos, desde tres sin perder,
  viven en el aparato. Del caído, solo la clase.
- **Cuándo:** una cada 24 h de reloj como mucho (`platform/gaceta.ts`). Se pide con tiempo y se entrega al amanecer, con
  una línea en la carta del amanecer. Se guardan 30 números, solo en el aparato.
- **Carbón** la trae y espera posado en la balanza del mostrador, con el periódico, hasta que se lee; mientras, no está
  en su cartel. Sin él, la gaceta ofrece contratarlo.
- **Permiso aparte:** salir en el tablón no era aceptar contar lo que pasa en casa, así que se pregunta en la propia
  gaceta. Leer no lo exige; brindar, sí. Al dejarlo se borra del puente en el acto.
- **El contador:** la jarra de cada noticia lleva cuántos han brindado, y se ve al día al abrir la posta. En «Lo que
  leen de ti», las tuyas, con los que llevan y de quién. Los demás ven solo el número; los nombres, su dueño.
- **El brindis** lo lee además su dueño en su siguiente número; un brindis ya es noticia y basta para que haya gaceta.
- **Las frases**, en `textos/<idioma>/gaceta.yaml`: varias por hecho, siempre la misma para cada noticia. Si llega un
  hecho de una versión más nueva que no se sabe contar, no se enseña.

**Hecho que estaba prometido:** hacerse amigos sin jugar antes un duelo, con apodo, código fijo y peticiones (PR 468).
