# Propuesta: un solo sistema de decoración

26 de diciembre; ampliada el 30. Pedidos del usuario: «añadir ítems decorativos en las salas y moverlos de sitio», y
después rehacer lo que ya hay (fachada, jardín, adornos y colores) para «buscar coherencia con todo y evitar tener
mecánicas o sistemas por separado», **limpiando el sistema antiguo**. **No hay código en el juego**: se decide por
partes (**DE1–DE16**, al final). Se valida en el documento https://claude.ai/artifact/3oVy91JzErZqzosJchA2A3 y se
prueba en https://claude.ai/artifact/6tJkrYVhRypWdHYAh2CejT.

## 1. En corto

- **Un solo modo «Decorar»**, con su botón (la brocha) junto al martillo de Obras. Dentro se toca lo que se quiere
  cambiar: **una sala, la fachada o el jardín**. Desde la ficha de una sala se entra con ella ya elegida.
- **La regla: Obras cambia lo que el edificio es; Decorar, cómo se ve.**
- El jardín pasa **entero** a Decorar. En Obras solo queda comprar el patio.
- **Gremio › Adornos desaparece.** El nombre, el escudo y los animales se quedan en el Gremio, que es lo suyo.
- **Un catálogo, un baúl y un guardado** para todo, y lo antiguo se convierte solo: nadie pierde nada.
- Primero se junta lo que ya hay; después se añade lo nuevo. Al revés, los objetos serían otro sistema más.

**Cambios del usuario (31 dic), mandan sobre lo de abajo:**

- **Se decora sala a sala:** el botón «Decorar» va en Personalizar de cada sala y dentro solo se toca esa. Nada de un modo
  general como Obras: en el móvil abruma. Fachada y jardín, propuesto: igual, cada uno con su botón (sin decidir desde dónde).
- **Paredes de los lados:** también se cuelga en ellas, con su inclinación. Con puerta queda sitio encima; con ventana
  no cabe ninguno de los objetos de ahora (pasa en un lado de ocho salas): harían falta piezas estrechas. De frente se ven estrechas; «Izquierda / De frente / Derecha» mueve el ojo y las abre.
- **Catálogo, decidido (2 ene): los dos.** Uno común para cualquier sala y, aparte, «De esta sala»: lo que ya trae, que se mueve, se
  guarda y se vuelve a sacar, sin salir de ella. Lo que la gente usa (camas, hogares, mesas de trabajo, máquinas) no se mueve.
- **Quitar, a la vista:** al tocar un objeto sale «Quitar» pegado a él.

Todo eso ya se prueba en el prototipo. Lo suelto ya son piezas (`furnish`). **Lo pintado en la pared también se mueve ya en el
prototipo** (estantes, hierbas, percheros, cornamentas, candelabros con su luz, pentáculos) y las lámparas del techo (se mueven,
no se guardan): `recorta()` en `tools/decorar/motor.ts` lo saca del dibujo del juego sin tocarlo (lo que se pega con `blit` y lo
que cambia entre la pared vacía y la pintada). En el juego bastaría con eso mismo; no hay que redibujar sala por sala.
Se quedan fijos, y «De esta sala» los enseña con su nombre y un «Debería moverse» para que el usuario diga cuáles: lo que se usa,
más lo que va dentro de otro dibujo (laúd y escudo de la chimenea), las cortinas y lo que solo sale con color (el delantal).

## 2. Qué hay hoy

| Qué | Dónde se toca | Cómo se consigue | Cómo se quita | En la partida |
| --- | --- | --- | --- | --- |
| Colores de sala | Ficha › Personalizar | Se ganan y los pinta el pintor | Otro color | `custom.colors` |
| 6 adornos del salón (con efecto) | Ficha del salón › Personalizar | 35–90 de oro | Se pierde el oro | `custom.decor` |
| 4 adornos de fachada (dan Atractivo) | Gremio › Adornos › Fachada | 30–80 de oro | No se puede | `custom.facade` |
| 7 tejados, 8 paredes, 3 rótulos, jardineras | Gremio › Adornos › Fachada | Se ganan (5 paredes, gratis) | Otra | `custom.look` |
| Jardín: 15 piezas, suelo, borde, faroles, claustro | Obras › Jardín (en la rama) | Gratis | Gratis | `custom.garden` |
| Nombre y escudo | Gremio › Adornos › Letrero | Gratis | Se cambia | `custom.name`, `color`, `symbol` |
| Perro y cuervo (con efecto) | Gremio › Adornos › Animales | 60 y 80 de oro | — | `custom.dog`, `raven` |

Lo que choca:

- **El letrero está en tres sitios:** el nombre y el escudo en su pestaña; el «Letrero pintado» que se compra (80, y sin
  él no sale el nombre); y el rótulo «Pintado» que se gana.
- **Flores y faroles, por duplicado:** macetas (se compran) y jardineras (se ganan); faroles en la fachada y en el jardín.
- **Tres maneras de conseguir** (pagar, ganar, gratis) y **tres de quitar** (perdiendo el oro, imposible, gratis).
- La **fiesta de la comarca** está en Personalizar y no es decoración.

## 3. Un solo «Decorar»

Es el gemelo de Obras: la misma cinta abajo, las mismas tarjetas y la misma manera de arrastrar. Arriba, tres atajos
que mueven la cámara (**Salas · Fachada · Jardín**); tocar en la escena hace lo mismo.

| Se toca | Pestañas |
| --- | --- |
| Una sala | Objetos · Colores |
| La fachada (o el tejado) | Objetos · Tejado · Paredes · Rótulo · Puerta y ventanas |
| El jardín | Objetos · Suelo · Borde · Claustro |

Siempre igual: **objetos** (se ponen, se mueven y se guardan en el baúl) y **acabados** (se elige uno por parte). Quien
aprende a decorar una sala ya sabe decorar la fachada.

### Qué va en cada sitio

| Cosa | Hoy | Pasa a |
| --- | --- | --- |
| Colores, adornos del salón | Personalizar | Decorar › sala |
| Tejado, paredes, rótulo, macetas, banderines | Gremio › Adornos | Decorar › fachada |
| Jardín entero, con el claustro | Obras › Jardín | Decorar › jardín |
| Comprar el patio trasero, salas, plantas, escaleras | Obras | Obras |
| Nombre, escudo y animales | Gremio › Adornos | Gremio › Nombre, escudo y animales |
| Fiesta de la comarca | Personalizar | Ficha del salón |

**¿Y lo de «el patio, todo en Obras»?** Se hizo así porque Obras era el único sitio donde se colocaban cosas en la escena.
Con Decorar deja de tener sentido: no construye nada. Lo que importaba (que esté **en un solo sitio**) se mantiene. Es
de la rama, así que se puede cambiar antes de que lo vea nadie.

## 4. El pintor: ¿junto o aparte?

| Opción | A favor | En contra |
| --- | --- | --- |
| **A. Junto, con sala** (recomendada) | La sala gana un motivo para subirla. Se conserva lo de verle ir a pintar. | Hay que explicar que sin taller no se pinta. |
| B. Sin sala | Lo más directo. | Sobra una sala ya pagada (habría que devolver el oro) y su oficio. |
| C. Aparte, como ahora | Nada que hacer. | Sigue siendo un sistema suelto. |

Con A, **poner y mover objetos no pide taller**. El taller manda en los colores, de dentro y de fuera, y con cada nivel
abre objetos del catálogo.

## 5. Cómo se pone y se mueve

1. En Decorar, se toca la sala. La cámara la encuadra y sale abajo la tira de objetos (la misma
   de Obras: tarjetas con miniatura, precio y filtros por sitio).
2. Se arrastra la tarjeta a la sala, o se toca y luego se toca el sitio. Los huecos buenos, en verde.
3. Un objeto puesto se toca y salen **Mover · Girar · Guardar**. También se arrastra sin más.
4. Lo guardado va al **baúl**, y de ahí a cualquier sala. No se pierde ni se cobra otra vez.
5. Deshacer, y «Guardar todo» para vaciar la sala.

### Los cuatro sitios

| Sitio | Qué va | Regla |
| --- | --- | --- |
| Pared | Cuadros, escudos, tapices, estantes, relojes | No pisa ventanas, puertas ni lo que ya cuelga. Dos alturas. |
| Techo | Lámparas, banderines, hierbas, jaulas | No pisa el farol de la sala. |
| Fondo | Armarios, plantas altas, armaduras, bustos | Contra la pared, entre los muebles. Bajo una ventana, solo lo bajo. |
| Delante | Alfombras, cojines, macetas, baúles | Bajo, y fuera del pasillo por donde anda la gente. |

De lado se mueve a pasos de 4 píxeles. Las reglas no son nuevas: son las que ya comprueba
`furniture.test.ts` para los muebles (dentro de la sala, nada alto ante una ventana). Habría que
sacarlas del test a una función, `freeSpans(sala, sitio)`, que use también la interfaz.

### Prototipo que se toca (30 de diciembre)

https://claude.ai/artifact/6tJkrYVhRypWdHYAh2CejT, con el código en `tools/decorar` (**fuera del juego**, a petición
del usuario: `node tools/decorar/build.mjs <carpeta>`). La taberna entera en corte con el arte del juego; en cada sala,
su nivel (se marca cuáles están ya en el juego y cuáles son nuevos), sus colores y 23 objetos que se arrastran, y
«Me gusta / Fuera» en colores y objetos. Al hacerlo se ha visto:

- **El color sobrecarga cuando va en toda la pared** (dragón, brasa, oro y fiesta se comen la sala; noche la deja a
  oscuras). Se prueban tres maneras: toda la pared (lo de ahora), la pared con el tono oscuro del color, o solo telas.
- **Las salas en su nivel nuevo ya van muy llenas**: los objetos lucen más en los niveles 2 y 3.
- Los colores nuevos se repasaron el 30 dic: 5 colores y 7 temas (apartado 11 de [`decisiones.md`](decisiones.md)) y
  ya están en el juego (PR 511).

### Cuánto sitio hay (medido el 30 de diciembre, con los muebles puestos)

- **Techo:** unos 8 objetos de 12 píxeles por hueco en todas las salas.
- **Pared:** hasta 5 de 16 píxeles por hueco (en la armería, 1 desde el nivel 2). No descuenta lo que ya va pintado
  en la textura de la pared (cuadros, estantes): de ahí sale DE9.
- **Fondo:** casi nada en 7 de 20 (enfermería, capilla, mapas, despensa, armas, tiro y biblioteca).
- **Delante:** sitio en todas, menos en salón, recibidor y capilla; falta contar por dónde anda la gente.

### Si la sala cambia

- **Se mueve:** sus objetos van con ella.
- **Se amplía o sube de nivel** y un mueble pisa un objeto: se corre al hueco más cercano; si no hay,
  al baúl, con un aviso.
- **Se destruye o va al cajón:** los objetos, al baúl.

## 6. La fachada: muchas más, sin repetir sistema

Hoy se cambian tres partes enteras. Para dar mucho juego sin dibujar cien paredes, tres vías:

1. **Más partes.** Puerta, contraventanas, zócalo y chimenea, cada una a elegir. Es lo que más cunde: con cuatro de cada
   salen 256 combinaciones por cada pared y tejado.
2. **Color en la carpintería.** Puerta, contraventanas, banderines y toldos se pintan con **los mismos colores que las
   salas**: lo ganado sirve dentro y fuera. No la pared entera, por lo visto en el prototipo: sobrecarga.
3. **Más materiales**, cada uno con su origen (hoy cinco paredes son gratis porque no se decidió de dónde salen):

| Parte | Hay | Primera tanda |
| --- | --- | --- |
| Tejado | 7 | Teja vieja con musgo, teja a dos tonos, brezo oscuro, lajas, escamas de dragón (los jefes que vuelven), mitril (rango) |
| Paredes | 8 | Tablas claras, entramado con ladrillo, sillares, canto rodado, madera quemada, conchas (expedición a la costa) |
| Rótulo | 3 | Con farol, en piedra, estandarte, escudo tallado |
| Puerta | — | Tablones, arco de piedra, doble con herrajes, con vidriera |
| Contraventanas | Fijas | Lisas, con corazón, de lamas, sin ellas |
| Zócalo y chimenea | 1 | Tres de cada |

El anexo, el claustro y la torre del Palomar deben seguir a la fachada, como ya hace el tejado. Cada material se
comprueba en una lámina: de día y de noche, con nieve y con la capa de envejecido.

## 7. Por dentro

- **Un catálogo**, `src/data/deco.ts`: `{ id, clase: objeto | acabado, zona: sala | fachada | jardín, sitio, precio,
  desbloqueo, efecto? }`. Sustituye a `DECOR`, `FACADE`, `ROOFS`, `WALLS`, `SIGNS` y `GARDEN_*`; los colores siguen en
  `TINTS`, con su desbloqueo de siempre (`unlocks.ts`).
- **Un guardado**, `custom.deco: { puestos: { id, item, zona, x, y, flip? }[], baul, acabados, colores }`.
- **Tres acciones:** `decoPut` (poner y mover), `decoStore` (al baúl) y `decoFinish` (acabados). El núcleo comprueba que
  la zona existe, que es tuyo y el tope; que quepa lo dice `freeSpans`.
- La escena suma los objetos en `furnish()`: heredan luz, sombra y profundidad.
- **Rendimiento:** la escena ya hace unos 1000 dibujos por fotograma ([`rendimiento.md`](rendimiento.md)). Lo de pared se
  pinta en su textura (no cuesta dibujos); lo demás, con tope. **Medirlo antes de fijar el tope.**

## 8. Limpiar lo antiguo

Nada se da por hecho hasta que lo viejo está **borrado**, en la misma PR que lo sustituye:

- **Partidas de antes:** al cargar, `decor`, `facade`, `look` y `garden` se convierten a `deco` (sin tocar
  `SAVE_VERSION`). Lo comprado sigue puesto, en su sitio y con su efecto. Un test por cada campo, y otro con una partida
  que lo lleve todo.
- **Se fusiona:** «Letrero pintado» y rótulo, en un solo rótulo (el nombre se ve siempre; quien lo pagó conserva su
  Atractivo); macetas y jardineras, en objetos de fachada; los faroles, uno para fachada y jardín.
- **Se borra:** las pestañas Letrero, Fachada y Jardín de `TabernaPanel`, el jardín de `WorksBar`, `RoomCustom`, las
  acciones `decor`, `facade`, `facadeLook`, `gardenLook` y `tint`, y sus textos en los dos idiomas.
- **Se repasa:** el candado de Adornos en el tutorial, la Guía del gremio, los avisos que dicen «en Adornos» y lo que se
  ve al visitar a un amigo (`retrato.ts`: puede llegar de una versión anterior).

## 9. De dónde salen

- **La misma regla en todas partes:** los objetos se compran o se ganan; los acabados y los colores se ganan. Lo que ya se
  tenía gratis (el jardín, las cinco paredes) sigue siendo de quien ya juega.
- **Comprados con oro**, de 40 a 1500: algo en qué gastar cuando la taberna ya está hecha.
- **Ganados:** hazañas y objetivos, como los colores.
- **Trofeos:** lo de los jefes, en pie y a tamaño grande. Encaja con «Trofeos grandes por la taberna»,
  que quedó pendiente ([`combate-rumbo.md`](combate-rumbo.md)).
- **De temporada**, más adelante.

Primer catálogo, 24 objetos:

- **Pared (8):** retrato del fundador, paisaje de la sierra, escudo del gremio, tapiz, espejo dorado,
  reloj de péndulo, estante con jarras, cabeza de ciervo.
- **Techo (4):** farolillos de papel, banderines, manojo de hierbas, jaula con canario.
- **Fondo (6):** armadura, busto, planta alta, globo terráqueo, librería baja, barril con flores.
- **Delante (6):** tres alfombras, cojines, maceta, baúl.

## 10. Por fases

Cada fase es una PR que ya sirve sola.

0. **Elegir en el prototipo:** colores, cuánto color y objetos.
1. **Juntar.** El modo Decorar con **lo que ya hay** (colores, salón, fachada y jardín), el catálogo, la conversión de
   partidas y el borrado de lo antiguo. Sin arte nuevo: se nota en que todo está en un sitio.
2. **Objetos de pared y techo.** Baúl, arrastrar y 12 objetos. No chocan con la gente ni con los muebles.
3. **Objetos de suelo.** `freeSpans` con la gente, lo que pasa al ampliar y otros 12. Medir y fijar el tope.
4. **Fachada.** Puerta, contraventanas, zócalo y chimenea; color en la carpintería; y la primera tanda de materiales.
5. **Con vida.** El jardín a pasos en lugar de tres huecos, trofeos de jefe y objetos que se usan (el banco, el ajedrez,
   el canario).

Riesgos: que la fase 1 toque muchas pantallas a la vez (por eso va sin nada nuevo y con tests de conversión); que un
objeto tape cosas que se tocan; la precisión en el móvil (de ahí los pasos y el arrastre por encima del dedo); y que cada
objeto pegue con 20 salas (se comprueba en una lámina).

## 11. Para decidir

| Id | Pregunta | Recomendado |
| --- | --- | --- |
| DE1 | ¿Pintor y decoración juntos? | Sí, y la sala se queda (A). |
| DE2 | ¿Hace falta el taller para poner objetos? | No; solo para los colores y para abrir catálogo. |
| DE3 | ¿Se mueven a pasos o libres? | A pasos, de lado, en cuatro sitios. |
| DE4 | ¿Dan alguna ventaja? | No, solo se ven. Los diez que hoy dan algo (seis del salón, cuatro de fachada) lo conservan. |
| DE5 | ¿Cuántos por sala? | Seis por hueco para empezar; se fija tras medir. |
| DE6 | ¿Comprar, ganar o las dos? | Objetos, las dos; acabados y colores, ganados. |
| DE7 | ¿Qué va primero? | Juntar lo que ya hay (fase 1); luego, pared y techo. |
| DE8 | ¿Los colores se ven también en las obras maestras que no llevaban telas? | Sí (ya está preparado para cocina, tesoro, armería y sastrería). |
| DE9 | ¿Se puede quitar lo que ya cuelga pintado en la pared? | Sí. Hecho en el prototipo, sin redibujar nada. |
| DE10 | ¿Un menú de decoración o por sala? | **Decidido (31 dic): por sala**, con el botón en su Personalizar; sin modo general. |
| DE11 | ¿Dónde va el jardín? | Entero en Decorar (cambia lo de Obras); en Obras, solo comprar el patio. |
| DE12 | ¿Qué pasa con Gremio › Adornos? | Desaparece; el nombre, el escudo y los animales se quedan en el Gremio. |
| DE13 | ¿Se juntan letrero y rótulo, macetas y jardineras? | Sí, y el nombre se ve siempre. |
| DE14 | ¿Al quitar algo se pierde el oro? | No: va al baúl, también lo de la fachada y el salón. |
| DE15 | ¿Cómo crece la fachada? | Más partes y color en la carpintería primero; luego, materiales. |
| DE16 | ¿Jardín y cinco paredes, gratis como ahora? | Quien ya juega los conserva; en las nuevas partidas, se ganan poco a poco. |
| DE17 | ¿Cada sala con sus objetos o catálogo común? | **Decidido (2 ene): los dos.** Común para todas y «De esta sala» con lo que ya trae. |
| DE18 | ¿Se mueve lo que la sala trae? | Sí, lo suelto; lo que la gente usa, no. También lo pintado en la pared y las lámparas. |
| DE19 | ¿Se cuelga en las paredes de los lados? | Sí (pedido del usuario), sin tapar puertas ni ventanas. |
| DE20 | ¿Una carpintería que fabrique los muebles? (idea del usuario, 2 ene) | Sí, pero sin sala nueva: que la haga el taller del pintor. Ver abajo. |

### DE20 · La carpintería (sin decidir)

Encaja: da un sitio de donde salen los objetos, un oficio y en qué gastar el oro que sobra al final ([`economia.md`](economia.md)).
Propuesta para que no complique:

- **El taller del pintor pasa a ser carpintería y pintura:** colores y muebles en la misma sala. Hoy solo da colores. Ya tiene
  niveles, arte y oficio; faltarían un banco de carpintero y el nombre.
- **Se encarga como en los demás talleres** (`core/crafting.ts`): oro y unas horas; el mueble acabado va al baúl.
- **Casi todo, solo oro.** La madera buena sale únicamente de las expediciones al bosque y ya la piden arcos, hachas y varitas:
  solo para las piezas grandes o de lujo.
- **Cada nivel del taller abre parte del catálogo.** Los trofeos y lo que se gana con hazañas o con amigos no se fabrican.
- **Mover, quitar y volver a poner no pide taller**, y lo que la sala ya trae tampoco.

**El sitio (propuesto el 2 ene, a la pregunta del usuario):** en un hueco no cabe nada más. El taller ya se puede ampliar a dos
(`maxW: 2`), y hoy ese segundo hueco solo trae una mesa de mezclar. Así que **ampliarlo es lo que trae la carpintería**:

- **Un hueco:** taller del pintor, como hoy. **Dos:** «Taller de pintura y carpintería». El nombre cambia al ampliar, no al
  subir de nivel: así dice lo que se ve.
- Ampliar usa lo que ya hay en Obras (`extendCostOf`: 84, 264 o 576 de oro con el taller a nivel 1, 2 o 3). Si no hay sitio al
  lado, la sala se mueve, como ahora. Quien ya lo tenga de dos huecos se lo encuentra hecho.
- El nivel sube las dos cosas: ritmo, colores y qué parte del catálogo se fabrica. Trabaja el mismo oficio, sin otra cama.
- Prueba de arte, niveles 1 a 4, en `tools/decorar/carpinteria.ts` (fuera del juego): banco, tablero de herramientas, tablones,
  serrín y el mueble a medio hacer (taburete, silla, armario y armario tallado).

Una sala aparte suma obra, hueco, cama para el oficial, arte de cuatro niveles y guía, para hacer lo mismo.
