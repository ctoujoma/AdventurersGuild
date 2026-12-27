# El Palomar: estado

Encargo: [`encargos/palomar.md`](encargos/palomar.md). Plan del online: [`online.md`](online.md).

- **Paso 1 (bocetos y opciones):** contestado entero (27 de diciembre), 36 de 36. Página «El Palomar: decisiones»:
  https://claude.ai/artifact/EGzzfv6zFjxTcesSgBLuhC
- **Paso 2 (código del juego):** sin empezar. No se toca `src/` hasta que dé el visto bueno a la torre redonda.

**Cómo se trabaja en cada vuelta:** leer las respuestas y las notas → apuntarlas aquí → bocetos → contestar cada nota
en su punto (`respuesta`, en `puntos.ts`) → comprobar, subir y actualizar la página. Los ids de las decisiones no se
cambian nunca: con ellos se guardan las respuestas.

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
| Los nidos (arriba)    | Amigos   | Un nido por amigo (40), encendido si juega; añadir, retar, quitar |
| La posta              | Noticias | Tablón de amigos y de la Comarca, gaceta                          |
| La mesa de la comarca | Retos    | Duelos y práctica; más adelante, expedición conjunta y torneo     |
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

## Lo que pide si sale así

- **La forma:** cada pieza es un dibujo plano y la forma en que se dobla: cilindro, cono o disco (`piezas` en
  `asoma.ts`; `dobla` en `juego.ts` hace la malla). La curva la pone la cámara. La sombra de la vuelta va en el dibujo.
- **La perspectiva:** la de verdad, con el punto de fuga del edificio, de lado y de arriba abajo. Suavizarla (se probó en
  los dos sentidos) se nota: los suelos y paredes de la torre no casan con los de la taberna. El ojo está muy cerca
  (`EYE`, 240) y a algo tan alto lo deforma mucho: por eso la torre entera va aplastada hacia el corte (`APLASTA`).
- **Un solo sólido:** muros, pisos, alero, tejado y fuste salen de la misma planta (`planta` en `asoma.ts`): poco
  redonda por delante (`HONDA`) y, por detrás, lo bastante honda para que quepan las esquinas de las estancias (`ATRAS`).
  Con una hondura por pieza, la pared se salía por detrás del alero. El corte es redondo: asoma el borde de los pisos.
- **Sus píxeles:** al ir aplastada, el fondo y los muebles se agrandarían; `redondea` rehace la pared del fondo a su
  hondura y `figure` encoge cada figura lo justo (sin `pins`, que cuentan con la hondura de las salas).
- **Las estancias:** la sala de siempre (`roomBox`) con las dos paredes de lado cambiadas por dos curvas pintadas
  (`redondea` en `juego.ts`, `paredCurva` en `torre.ts`). El suelo y el techo, de una pieza hasta el borde.
- **Por detrás de la taberna:** se pinta en el corte y se aleja desde el ojo, siguiendo a la cámara (`FONDO_Z`): la
  taberna la tapa por delante. De lado se corre lo que le toca a algo pegado por detrás a la pared
  del fondo (`DETRAS`, el sitio de su corte): así el fondo de su escalera da siempre a su centro. Ni al frente de la escalera ni
  a media hondura: las dos se veían descentradas. Los halos de sus faroles, en el mismo grupo.
- **Sitio:** el eje, el de una escalera (`x + 20`); por defecto, la más alta que no tenga al vigía al lado. El pie,
  media sala por encima del tejado que tiene delante (`LEVANTA`), y como mucho 19 por debajo de la cumbre más alta. El fuste baja hasta el
  suelo. Es una cuenta del trazado; lo único guardado es en qué escalera está. Probado con tabernas inventadas
  (`casos.mjs`) y con partidas de verdad, hasta las siete plantas llenas.
- **Entrada:** la escalera sube un tramo más, se sigue por dentro del fuste y se sale por la trampilla del piso de más
  abajo (`trampilla` en `torre.ts`, `entrada` en `juego.ts`); al crecer la torre, baja con él.
- **Cámara:** contarla en el alto del mundo (`y0`) y en `minZoom`; con siete plantas y nivel 3 son unos 1050 píxeles
  sobre el suelo.
- **Por dónde se sube:** un tramo más (`flightArt`) desde el último rellano de una escalera; quien sube
  se pierde por el techo y sale en la torre. Entre sus plantas, escaleras de mano. En `people.ts`, sus plantas son
  tramos aparte unidos a ese rellano, y quedan justo encima. Ojo: ese tramo no puede contar como
  rellano nuevo en `layout.ts` (levantaría el tejado), y sin escaleras hace falta otra entrada.
- **La torre cerrada** (`piezas({ cerrada })`) va con la tapa de la vista de lejos (`coverFade`).
- El arte está hecho con la paleta y las piezas del juego (`torre.ts`, `asoma.ts`, `aves.ts`): se puede pasar a
  `src/` casi tal cual. Toma el tejado y los colores de cada taberna.
- Del puente: los hechos de la gaceta (clave y hueco, nunca texto; lista en `HECHOS`) y, si se aprueban, el
  brindis y la invitación sin duelo.

## Rehacer la página

1. `npx vite --port 4174` y, en otra terminal, `ALTO=1 node tools/palomar/captura.mjs <capturas> t0,t1,t2,t3,l0,l1,l2,l3`
   (`t`, en corte; `l`, de lejos): saca la escena de verdad con la torre puesta en memoria (`juego.ts`). Con
   `PARTIDA=<json> ESC=<n>`, la de una partida guardada y detrás de su escalera `n`. Las partidas no se suben.
   Los casos difíciles y la gente: `node tools/palomar/casos.mjs <carpeta> [casos]` (inventados, o con
   `PARTIDA=<json> NOMBRE=<n> ESC=<n>`; con `CORTE=1`, en corte y centrada en la torre).
2. Recortar cada toma alrededor del pie de la torre (`torre` y `cam`, en su `.json`): 548 hacia arriba y, a los lados
   y abajo, lo que diga `CASAS` (`diorama.ts`). Guardarlas como `webp` en `<carpeta>/img/`; las de la partida, con
   `tu-` delante.
3. `node tools/palomar/monta.mjs <carpeta>` y subir la carpeta al mismo artefacto.
