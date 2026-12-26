# El Palomar: estado

Encargo: [`encargos/palomar.md`](encargos/palomar.md). Plan del online: [`online.md`](online.md).

- **Paso 1 (bocetos y opciones):** hecho, **esperando respuestas** (26 de diciembre). Página «El Palomar:
  decisiones»: https://claude.ai/artifact/EGzzfv6zFjxTcesSgBLuhC (13 puntos, 30 decisiones).
- **Paso 2 (código del juego):** sin empezar. No se toca `src/` hasta que el usuario haya contestado.

## Las respuestas

En la base de datos del artefacto (`6b82b30c-1e53-4348-a741-9b6a0f518fa3`), colección `respuestas`: un
documento por decisión (`{ opcion, estado: aprobada | cambiar, cuando }`) y las notas en `nota-p<n>` y
`nota-final`. Los ids y las opciones están en `tools/palomar/puntos.ts`. Al leerlas, copiarlas aquí.

## El rumbo

La primera idea (una pared de nidos en el tejado) no convenció: el usuario lo quiere como **centro de todo
el multijugador**. Ahora es un edificio propio en corte, de dos huecos por tres plantas, a la izquierda de la
taberna, con una estancia por familia de opciones, que también es una pestaña de la ventana:

| Estancia              | Pestaña  | Qué                                                                |
| --------------------- | -------- | ------------------------------------------------------------------ |
| Los nidos (arriba)    | Amigos   | Un nido por amigo (40), encendido si juega; añadir, retar, quitar  |
| La posta (en medio)   | Noticias | Tablón de amigos y de la Comarca, gaceta                           |
| La mesa de la comarca | Retos    | Duelos y práctica; más adelante, expedición conjunta y torneo      |
| El muelle (fuera)     | Envíos   | Más adelante: regalos, visitas y caravanas. No sale hasta que haya |

Lo propuesto en cada punto está en la página y en `puntos.ts`. El punto 13 son mejoras nuestras sobre el
plan, para debatir: guardarse sin duelo, brindar por una noticia, una meta del mes entre amigos, dejar un
reto a quien no está y qué va primero de lo de más adelante.

## Lo que pide si sale así

- Ensanchar el mundo unos tres huecos por la izquierda y correr el pozo.
- El arte ya está dibujado con la paleta y las piezas del juego (`tools/palomar/torre.ts`, `aves.ts`): se
  puede pasar a `src/` casi tal cual.
- Del puente: los hechos de la gaceta (clave y hueco, nunca texto; lista en `HECHOS`) y, si se aprueban, el
  brindis y la invitación sin duelo.

## Rehacer la página

1. `npx vite --port 4174` y, en otra terminal, `ALTO=1 node tools/palomar/captura.mjs <capturas>`: saca la
   escena de verdad con el edificio puesto en memoria (`juego.ts`).
2. Recortar cada `t<nivel>-<dia|noche>.png` a 660 × 480 desde (100, 20) y guardarlo como `webp` en
   `<carpeta>/img/`. Para las opciones de sitio hacen falta además `camino`, `sala` y `tejado` (300 × 170).
3. `node tools/palomar/monta.mjs <carpeta>` y subir la carpeta al mismo artefacto.
