# El Palomar: estado

Encargo: [`encargos/palomar.md`](encargos/palomar.md). Plan del online: [`online.md`](online.md).

- **Paso 1 (bocetos y opciones):** hecho, 36 de 36 contestadas. Página «El Palomar: decisiones» (privada):
  https://claude.ai/artifact/EGzzfv6zFjxTcesSgBLuhC
- **Paso 2 (en el juego, con Beta):** hecho lo de «En el juego». Falta lo de «Lo que falta», en PR aparte.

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
- **Forma:** redonda, en 3D de verdad, y por dentro con las paredes curvas y con cosas pintadas. El dibujo de las
  estancias le gusta: no cambiarlo.
- **Nidos:** 8, 16 y 40; se amplían solos y gratis, con palomas grandes en los dos primeros. El escudo es el de la
  taberna de cada uno. Los de dentro van solo en la pared del fondo: en las de lado
  engañan, porque no se llenan. Pintar la paloma, por zonas; píxel a píxel, en un futuro.
- **Carbón:** sigue en su cartel y a ratos vuela alrededor de la torre. Si no se tiene, la gaceta ofrece contratarlo.
- **Las que vuelan** alrededor de la torre no son adorno: son las palomas de los amigos que están jugando, más Migas.
  Sin conexión no vuela ninguna y se cierran los postigos.
- **La polea** no debe complicar: sale con lo que llegue.
- **De lejos**, con la torre cerrada, las ventanas son huecos de verdad: se ve lo de dentro.
- **Gaceta:** cada 24 horas de reloj como mucho; sin noticias, no viene.
- **Nombres:** al preguntar, explicar que hay un nombre público (por piezas) y el de siempre, que solo ven los amigos.
- **Palabras:** «Mostrarme al mundo» y «Dejar de mostrarme» (nunca «salir en la Comarca»); «BOT», no «del juego».
- **Menú:** «Duelo rápido», con el primer amigo que acepte. En un futuro, con desconocidos que también busquen.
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
| (La torre entera)     | Sala     | Nivel, mejorar, qué hay en cada planta y los postigos             |
| Los nidos (arriba)    | Amigos   | Un nido por amigo (40), encendido si juega; añadir, retar, quitar |
| La posta              | Noticias | Tablón de amigos y de la Comarca, gaceta                          |
| La mesa de la comarca | Grupo    | El grupo de duelo; más adelante, expedición conjunta y torneo     |
| La polea (por fuera)  | Envíos   | Más adelante: regalos, visitas y caravanas. No sale hasta que haya |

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
- **La hoja del amigo** crecerá con lo que haya: hoy, el marcador, los diez últimos, la racha, su MVP, su mejor sanador, tu
  MVP y sus cifras del mes. El MVP de un duelo es quien más vida ha quitado y curado de su grupo. Se apunta en cada duelo
  acabado, desde cualquier nivel; de los duelos de antes solo hay ganados y perdidos.

Lo que hay que saber para tocar la torre:

- **La forma:** cada pieza es un dibujo plano y la forma en que se dobla: cilindro, cono o disco (`piezas`). Muros,
  pisos, alero, tejado y fuste salen de la misma planta (`planta`). El corte es redondo.
- **La perspectiva:** la de verdad, con el punto de fuga del edificio. El ojo está muy cerca y a algo tan alto lo
  deforma: por eso la torre entera va aplastada hacia el corte (`APLASTA`). Suavizarla de otra forma se nota.
- **Por detrás de la taberna:** se pinta en el corte y en cada fotograma se aleja desde el ojo (`draw`, `FONDO`). De lado
  se corre lo que le toca a algo pegado por detrás a la pared del fondo (`DETRAS`): así casa con su escalera.
- **Sitio:** el eje de una escalera; lo único guardado es cuál. El pie, media sala por encima del tejado que tiene
  delante (`LEVANTA`). El fuste baja hasta el suelo y se estira solo.
- **Cerrada:** las piezas con `tapa` aparecen de lejos (`coverFade`) y sus ventanas son huecos (`vano`).
- **La gente:** el último tramo no cuenta como rellano en `layout.ts` (levantaría el tejado). Mientras alguien está
  arriba, para la casa no está; si anochece, hay asalto, obras o una tarea, aparece en el último rellano.

## Lo que falta

- **La gaceta** (con Carbón, cada día de verdad, los nueve hechos) y los **BOT** de la Comarca.
- **Pintar la paloma** por zonas.
- **Retar a quien no está**, contra su grupo: tras el combate nuevo.
- **Del puente** (de quien lleva el online): el escudo y la paloma de cada amigo (hoy salen de su id), el brindis, y que
  la invitación a un duelo diga quién invita.
- Para más adelante: la polea con las visitas, la expedición conjunta, el reto que espera, la paloma píxel a píxel y el
  duelo rápido con desconocidos.
