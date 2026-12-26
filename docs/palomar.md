# El Palomar: estado

Encargo: [`encargos/palomar.md`](encargos/palomar.md). Plan del online: [`online.md`](online.md).

- **Paso 1 (bocetos y opciones):** hecho, **esperando respuestas** (26 de diciembre). Página «El Palomar:
  decisiones»: https://claude.ai/artifact/EGzzfv6zFjxTcesSgBLuhC (13 puntos, 32 decisiones).
- **Paso 2 (código del juego):** sin empezar. No se toca `src/` hasta que el usuario haya contestado.

## Las respuestas

En la base de datos del artefacto (`6b82b30c-1e53-4348-a741-9b6a0f518fa3`), colección `respuestas`: un
documento por decisión (`{ opcion, estado: aprobada | cambiar, cuando }`) y las notas en `nota-p<n>` y
`nota-final`. Los ids y las opciones están en `tools/palomar/puntos.ts`. Al leerlas, copiarlas aquí.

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

**Niveles (propuesta):** cada uno sube la torre una altura; los nidos quedan siempre arriba. Con el 1 (60 de oro)
funciona todo lo online. El 2 (400, la posta) guarda la gaceta, deja elegir qué hazaña sale y qué paloma llevas; el
3 (900, la mesa) trae el cara a cara con cada amigo, la revancha y el grupo de duelo guardado. Nunca ventaja ni más
amigos. La lista está en `NIVELES` (`puntos.ts`).

El punto 13 son mejoras nuestras sobre el plan, para debatir: guardarse sin duelo, brindar por una noticia, una
meta del mes entre amigos, dejar un reto a quien no está y qué va primero de lo de más adelante.

## Lo que pide si sale así

- **La torre, por detrás:** se pinta como si estuviera en el corte y se aleja desde el ojo, siguiendo a la cámara
  (`juego.ts`, `FONDO_Z`): sale con sus píxeles justos, la taberna la tapa por delante y no se corre respecto a
  ella al mover la vista. Los halos de sus faroles, en el mismo grupo.
- **Altura (recomendada):** el pie, 34 por encima del caballete más alto de la casa principal (`roofRuns`); el fuste
  baja hasta el tejado que tenga delante. Así ninguna sala tapa una planta y no hay que recolocarla: es una cuenta
  del trazado, no un dato que se guarde. Lo único guardado sería lo que el jugador la corra a lo ancho.
  Probado con tabernas inventadas (`casos.mjs`) y con partidas de verdad, hasta las siete plantas llenas.
- **Cámara:** contarla en el alto del mundo (`y0`) y en `minZoom`; con siete plantas y nivel 3 son unos 1050 píxeles
  sobre el suelo.
- **Por dónde se sube (recomendado):** un tramo más (`flightArt`) desde el último rellano de una escalera; quien sube
  se pierde por el techo y sale en la torre. Entre sus plantas, escaleras de mano. En `people.ts`, sus plantas son
  tramos aparte unidos a ese rellano, así que da igual dónde esté la torre. Ojo: ese tramo no puede contar como
  rellano nuevo en `layout.ts` (levantaría el tejado), y sin escaleras hace falta otra entrada.
- **La cara cerrada** (`asoma.ts`, `cara({ cerrada })`) va con la tapa de la vista de lejos (`coverFade`).
- El arte está hecho con la paleta y las piezas del juego (`torre.ts`, `asoma.ts`, `aves.ts`): se puede pasar a
  `src/` casi tal cual. Toma el tejado y los colores de cada taberna.
- Del puente: los hechos de la gaceta (clave y hueco, nunca texto; lista en `HECHOS`) y, si se aprueban, el
  brindis y la invitación sin duelo.

## Rehacer la página

1. `npx vite --port 4174` y, en otra terminal, `ALTO=1 node tools/palomar/captura.mjs <capturas> t0,t1,t2,t3,l0,l1,l2,l3`
   (`t`, en corte; `l`, de lejos): saca la escena de verdad con la torre puesta en memoria (`juego.ts`). Con
   `PARTIDA=<json> TEJADO=<n>`, la de una partida guardada y detrás de su tejado `n`. Las partidas no se suben.
   Los casos difíciles y la gente: `node tools/palomar/casos.mjs <carpeta> [casos]` (inventados, o con
   `PARTIDA=<json> NOMBRE=<n> EN=<hueco>`).
2. Recortar cada toma alrededor del pie de la torre (`torre` y `cam`, en su `.json`): 548 hacia arriba y, a los lados
   y abajo, lo que diga `CASAS` (`diorama.ts`). Guardarlas como `webp` en `<carpeta>/img/`; las de la partida, con
   `tu-` delante.
3. `node tools/palomar/monta.mjs <carpeta>` y subir la carpeta al mismo artefacto.
