# Propuesta: decorar las salas (objetos que se ponen y se mueven)

26 de diciembre. Pedido del usuario: «una propuesta de plan para diseñar un sistema de decoración que
nos deje añadir ítems decorativos en las salas y moverlos de sitio», y si el pintor se junta con
esto o va aparte. **No hay código**: se decide por partes (**DE1–DE9**, al final).
Se valida en el documento https://claude.ai/artifact/3oVy91JzErZqzosJchA2A3 (con los 12 primeros objetos y de dónde
sale cada uno). Resumen en página: https://claude.ai/artifact/X6ixTDFUWMKwVmL4VkGLWP.

## 1. En corto

- Un solo sitio para poner guapa una sala: **«Decorar»**, en su ficha, con dos pestañas:
  **Objetos** y **Colores**.
- **El taller del pintor se queda como sala** y pasa a ser el taller de decoración: pinta y monta.
- Los objetos van en **cuatro sitios** (pared, techo, fondo y delante) y se arrastran **de lado, a
  pasos**. No a píxel libre: así nada tapa una ventana ni corta el paso.
- **Solo se ven**: no dan ventaja. Los seis adornos del salón, que sí la dan, se quedan con su efecto.
- Primero pared y techo (no estorban a nadie), luego el suelo, luego lo que se usa.

## 2. Qué hay hoy

| Qué | Dónde se toca | Cómo funciona |
| --- | --- | --- |
| Colores de las telas | Ficha de la sala › Personalizar | 23 colores; los pinta el pintor, que va andando. |
| Adornos del salón | Ficha del salón › Personalizar | 6 fijos, con efecto; cada uno en su sitio, no se mueven. |
| Fachada, letrero, animales | Gremio › Adornos | Se eligen de una lista. |
| Jardín | Obras › Jardín (**ya unificado**) | 15 piezas en tres huecos; suelo, borde, faroles y claustro. |

Lo que falta es lo de en medio: poner cosas propias dentro de cada sala.

## 3. El pintor: ¿junto o aparte?

| Opción | A favor | En contra |
| --- | --- | --- |
| **A. Juntos, con sala** (recomendada) | Un solo sitio para decorar. La sala del pintor gana un motivo para subirla. Se conserva lo de verle ir a pintar. | Hay que explicar que sin taller no se pinta. |
| B. Solo menú, sin sala | Lo más directo. | Sobra una sala que ya se construye y se paga (habría que devolver el oro) y su oficio. |
| C. Aparte, como ahora | No hay que hacer nada. | Dos sitios para lo mismo: la confusión que tenía el jardín. |

Con A: **poner y mover objetos no pide taller** (es inmediato, como el jardín). El taller manda en
los colores y, con cada nivel, abre objetos del catálogo. Así nadie se queda sin decorar por no tenerlo.

## 4. Cómo se pone y se mueve

1. En la ficha de la sala, «Decorar». La cámara la encuadra y sale abajo la tira de objetos (la misma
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

## 5. Por dentro

- `custom.deco: { id, item, room, spot, x, flip? }[]` y `custom.trunk` (el baúl). Son campos opcionales:
  **no hace falta tocar `SAVE_VERSION`**.
- Catálogo en `src/data/deco.ts` (nombre, sitio, tamaño, precio, de dónde sale); dibujos en
  `src/world/rooms/deco/`, con la paleta y las mismas ayudas (`piece`, `thick`, `hung`).
- Acciones `decoPut`, `decoMove`, `decoStore`; el núcleo comprueba que la sala existe, que es tuyo y el
  tope. Que quepa lo dice `freeSpans`.
- La escena los suma en `furnish()`: heredan luz, sombra y profundidad.
- **Rendimiento:** la escena ya hace unos 1000 dibujos por fotograma ([`rendimiento.md`](rendimiento.md)) y
  cada objeto suma. Lo de pared se pinta en la textura de la pared (no cuesta dibujos); lo demás, con
  tope por sala. **Hay que medirlo en la fase 2, antes de fijar el tope.**

## 6. De dónde salen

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

## 7. Por fases

Cada fase es una PR que ya sirve sola.

1. **Pared y techo.** Hoja «Decorar» con sus dos pestañas, tira, arrastrar, baúl y 12 objetos. No
   chocan con la gente ni con los muebles: es lo más seguro para ver si gusta.
2. **Suelo.** Fondo y delante, `freeSpans` con la gente, lo que pasa al ampliar y otros 12 objetos.
   Medir y fijar el tope.
3. **Lo del salón y el jardín.** Los seis adornos del salón pasan a ser objetos que se mueven, con su
   efecto. Las piezas del jardín, a pasos en lugar de tres huecos.
4. **Con vida.** Trofeos de jefe y objetos que se usan (el banco, el ajedrez, el canario). Y se ven al
   visitar la taberna de un amigo.

Riesgos: que tape cosas que se tocan (nada delante de lo que se pulsa); la precisión en el móvil (por eso
los pasos y el arrastre por encima del dedo); y que el arte de cada objeto pega con 20 salas distintas
(se comprueba en una lámina con todas).

## 8. Para decidir

| Id | Pregunta | Recomendado |
| --- | --- | --- |
| DE1 | ¿Pintor y decoración juntos? | Sí, en «Decorar», y la sala se queda (A). |
| DE2 | ¿Hace falta el taller para poner objetos? | No; solo para los colores y para abrir catálogo. |
| DE3 | ¿Se mueven a pasos o libres? | A pasos, de lado, en cuatro sitios. |
| DE4 | ¿Dan alguna ventaja? | No, solo se ven (menos los seis del salón). |
| DE5 | ¿Cuántos por sala? | Seis por hueco para empezar; se fija tras medir. |
| DE6 | ¿Comprar, ganar o las dos? | Las dos. |
| DE7 | ¿Qué va primero? | Pared y techo. |
| DE8 | ¿Los colores se ven también en las obras maestras que no llevaban telas? | Sí (ya está preparado para cocina, tesoro, armería y sastrería). |
| DE9 | ¿Se puede quitar lo que ya cuelga pintado en la pared? | Sí, para dejar sitio; obliga a separarlo del dibujo, sala por sala. |
