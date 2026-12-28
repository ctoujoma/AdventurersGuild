# Lo importante, ya; el detalle, después

Idea del usuario (27 dic 2026): enseñar cuanto antes lo que se pueda, aunque sea una tarjeta vacía, e ir
llenando el detalle. **Estado: fases 1, 2, 3 y 5 hechas; la 4, a prueba.** Lo de antes, en [`rendimiento.md`](rendimiento.md).

## Las reglas

- **El toque responde en el fotograma siguiente.** Algo se mueve o se abre, aunque aún no tenga dentro
  nada.
- **Primero trocear, luego tapar.** Aquí no se espera a internet, sino al procesador: si el trabajo va de
  golpe, la tarjeta de carga también se queda congelada. Se reparte en trozos cortos y la tarjeta cubre el
  hueco.
- **Tarjetas vacías del tamaño de verdad**, no ruedecitas: la lista no da saltos ni cambia de largo. El
  brillo, solo con `transform` u `opacity`, y quieto con «menos movimiento».
- **Si va a tardar menos de dos décimas, nada**: solo parpadearía.
- **Nunca una cifra de mentira.** Oro, precios y probabilidades salen un poco después, no mal.
- **No estorba**: ni al foco, ni al lector de pantalla (`aria-busy`), ni a lo que señala el tutorial, que
  tiene que estar montado cuando lo señala.

## Dónde se nota (medido)

Del toque al primer pintado, con la partida del tester (61 héroes, día 284), con Beta y el procesador ×6.
Una sola pasada: sirve para ordenar, no como cifra exacta.

| Pantalla | Tarda | Qué pesa |
|---|---|---|
| Héroes | 0,9 s | la mitad, las filas: el consejo de equipo y los retratos |
| Tareas | 0,9 s | por mirar |
| Tablón | 0,7 s | por mirar |
| Modo obras | 0,7 s | por mirar |
| Un encargo; elegir héroe | 0,6 y 0,5 s | por mirar |
| Equipo | 0,4 s | ya va por tandas |
| Mapa, ficha de héroe | 0,3 s | aceptable |
| Gremio, Barra | 0,2 s | bien |

Aparte, al cerrar Héroes hubo un parón de 1 s que no debería estar ahí.

## Por fases (un PR cada una)

### 1. Los paneles se abren al momento (hecha)
- **`Luego`** (`ui/Luego.tsx`): lo pesado se monta cuando ya se ha pintado el marco. Lo usan las pestañas de
  Héroes (debajo de ellas, con la pestaña como `key`) y, con `luego` en `Panel`, el tablón, el libro, el
  bestiario y el historial. No va en los paneles que toman el alto de lo de dentro (salas, Palomar):
  darían un salto.
- **La taberna descansa cuando algo la tapa entera**: seguía pintándose a todo ritmo detrás, y eso era
  buena parte de cada toque. Ahora, dos veces por segundo; la vida de dentro sigue igual. Lo miden
  `coverOf` (un panel de lado a lado y subido del todo, el mapa, la expedición en grande) y `oculta` en
  `App` (peleas, duelo, campo de pruebas). En tableta y ordenador, donde se ve al lado, no cambia.
- El foco del tutorial espera a que lo de dentro haya entrado (`porEntrar`), para no señalar la X.

Del toque al primer pintado, la misma partida y el procesador ×6 (dos tandas de cuatro; hay ruido):

| | Antes | Ahora |
|---|---|---|
| Héroes | 0,3–0,6 s | 0,15 s |
| Tareas | 0,7–0,8 s | 0,04 s |
| Volver a la pestaña de Héroes | 0,6–1 s | 0,15–0,2 s |
| Equipo | 0,4–0,5 s | 0,15–0,2 s |
| Tablón | 0,65–1,1 s | 0,13–0,17 s |
| Elegir otro héroe en un encargo | 0,3 s | 0,1 s |
| Abrir un encargo | 0,5–0,7 s | 0,45–0,65 s |

**Quedó para la fase 3:** la hoja del encargo y la ficha de héroe, que toman el alto de lo de dentro. El mapa
(0,5 s) y el modo obras (0,6 s) no se han tocado. El parón de 1 s al cerrar Héroes no ha vuelto a salir.

### 2. Las listas largas, por tandas y con tarjetas vacías (hecha)
- **`PorTandas`** (`ui/PorTandas.tsx`), y `useTandas` para lo que no es una lista simple: todo sale desde el
  principio como tarjeta vacía (`Hueco`, clases `hueco-*`) del alto de verdad y se va llenando. Si se baja
  deprisa, **primero lo que se ve**.
- La usan Héroes, Tareas, Equipo (y las demás rejillas de piezas, `ItemGrid`) y el historial. El bestiario,
  no: entero sale en 0,1 s.
- Lo que no se ve entra en tandas más gordas si el aparato puede (`RATO`): cada fotograma tiene un coste
  fijo y, de poco en poco, llenar una lista tardaba el doble.
- La tarjeta asoma a la décima, así que en un móvil rápido no llega a verse; late solo con `opacity`.

Con el procesador ×6: Héroes llena lo que se ve en 0,25 s; las 219 piezas de Equipo, de unos 4,9 a 3,9 s.
Tareas, casi igual que antes (0,45 s), pero con los títulos y los huecos desde 0,15 s. Al bajar de golpe al
final, Héroes y Equipo no cambian de largo; Tareas y el historial, menos de un 2 % (alguna tarjeta tiene
una línea más).

### 3. Lo importante primero, dentro de cada nota y de cada hoja (hecha)
- **Cómo saldría cada encargo** se cuenta en un solo sitio (`ui/outlooks.ts`), a ratos cortos, y se
  recuerda mientras no cambie nada de lo que cuenta. Lo usan el tablón, «Sugerir» y el consejo «¿Qué hago
  ahora?», que antes lo contaba entero de golpe cada vez que alguien salía o volvía.
- **El tablón**: salen las notas y la chapa de cómo saldría llega luego (vacía mientras, `hueco-cuenta`),
  antes las que se ven. Si cambia algo, se deja la cifra de antes solo si ese grupo sigue libre e igual.
- **La bandeja del tablón** y **quién va** en la hoja de encargo, por tandas. «Sugerir» se cuenta al tocarlo.
- **La ficha de héroe** ya era ligera: lo que pesaba era rehacer la lista de detrás. Ahora las filas de
  Héroes no se rehacen mientras no cambie la partida.
- Si la cuenta empieza a mirar algo nuevo de un héroe, va también en `loSuyo` (lo vigila una prueba).

Con el procesador ×6 y la partida de un tester (50 héroes libres), hasta verse lleno lo que cabe en pantalla:

| | Antes | Después |
| --- | --- | --- |
| Tablón | 0,75 s | 0,22 s |
| Tablón, recién cargada la partida | 1,6 s | 0,33 s |
| Hoja de encargo | 0,85 s | 0,3 s |
| Mandar un grupo | 1,0 s | 0,75 s |
| Ficha de héroe | 0,35 s | 0,3 s |

El tablón, medido cinco veces; lo demás, tres (orientativo). El tirón más largo al abrirlo baja de 0,42 a
unos 0,15 s. El gasto con un panel abierto y sin tocar nada no ha cambiado de forma que se note.

### 4. La cámara: suelta al mover, nítida al parar (hecha, a prueba)
- Solo en el **modo rendimiento**. Mientras se arrastra (o se pellizca, o sigue la inercia), lo 3D va a dos
  tercios de su resolución; al parar, a las tres décimas vuelve la de verdad. El cielo y los avisos no cambian.
- **Solo si hace falta y sirve** (`world/soltura.ts`): se mide cómo va; si va justo se baja, se mide otra vez
  y, si no se gana un 12 %, se deja de hacer. De cerca y de lejos se decide por separado.
- Con la gráfica por programa (sin la de un móvil): de cerca, de 32 a 18 ms por fotograma; de lejos, de unos
  80 a 60. Cambiar de tamaño cuesta unos 3 ms.
- **Falta que el usuario lo juzgue en su móvil**: si molesta a la vista, se quita. Con el medidor del modo
  prueba se ve el tamaño del lienzo: si cambia al mover, está actuando.

### 5. Obras y vista desde fuera (hecha)
- **Al hacer una obra, su silueta (con el precio) sale en el momento** y la taberna nueva se monta por
  detrás, a trozos, mientras la de antes sigue viva y se puede mover; cuando está, se cambia de una vez
  (`RoomScene`: `empiezaMontaje`, `avanzaMontaje`, `estrena`; lo puro, en `world/rooms/montaje.ts`). Vale para
  todo lo que rehace el edificio, no solo las obras. De golpe se sigue haciendo al cargar, en un asalto y
  al cambiar un color (que va con su fundido).
- **Un campo nuevo de `RoomScene` que se rellene al montar va en `MONTADO`** (hay una prueba que avisa) y,
  si el montaje crece, con algún `yield` más en `rebuild`.
- Otra obra mientras se monta la de antes: se deja esa y se empieza con todo; deshacer a tiempo no monta nada.
- **Al alejar del todo**, se sigue viendo el corte hasta que la vista desde fuera está hecha, también a trozos.
- El toque en obras: el borrador solo rehace lo que cambia (`repasa`, en `core/game.ts`; antes, todo tres
  veces) y la hoja ya no calcula cientos de tramos de escalera para saber si hay alguno (`algunTramo`).
- Con la partida del tester y el procesador ×6, lo que más se para la pantalla en cada obra: excavar, de 2 s
  a 0,3–0,4; construir, de 1,2 a 0,3; pagar, de 0,5 a 0,3; alejar del todo tras unas obras, de 1,8 a 0,3.
  A cambio, la sala terminada tarda más en salir (de 2 a 4 s, con su silueta puesta).
- **La meta de 0,2 s no se cumple del todo a ×6.** Lo que queda: el propio toque (menú y un fotograma, unos
  0,3 s) y las paredes de fuera del corte, que se pintan de una pieza (unos 0,2 s, `wallFill` en
  `cutFace`) solo cuando el edificio cambia de tamaño. Partirlas pide tocar los pintores de cada pared
  (`muros.ts`, `materiales.ts`).

## Fuera de esto

- **Las peleas**: ahí todo tiene que estar desde el principio.
- **Juntar las 1700 piezas que se dibujan de lejos**: es lo que más fluidez daría a la cámara, pero es otra
  obra. Va después, aparte.
- **La barra de carga de verdad y su logo**: siguen en `rendimiento.md`, «Lo que queda».

## Por decidir con el usuario

- **CP1. El aspecto de la tarjeta vacía:** hecha en gris y latiendo (lo recomendado); si no convence, con un
  símbolo pequeño del juego (la jarra) en el centro.
- **CP2. La fase 4:** hecha solo en el modo rendimiento (lo recomendado para empezar). Tras probarla en el
  móvil: ¿se queda, se quita o pasa a todos los que vayan justos?
