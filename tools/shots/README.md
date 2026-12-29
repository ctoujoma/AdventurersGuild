# Capturas de la escena

Sirven para revisar a ojo los cambios de la escena de salas (no son tests).

1. Instala Playwright sin guardarlo en `package.json` (el contenedor ya trae Chromium en
   `/opt/pw-browsers`; si está en otro sitio, pásalo en la variable `CHROME`):
   `npm i --no-save playwright@1.47.2`
2. `npm run build && npx vite preview --port 4173` (en otra terminal o en segundo plano).
3. `node tools/shots/scene.mjs shots 1280 760` (o `420 860` para móvil).
4. Para el arte de una sala: `node tools/shots/sala.mjs shots <tipo> [anchos]` (por ejemplo
   `recibidor` o `cocina 1,3`) la saca a nivel 0, 1, 2 y 3, de día y de noche, y en obras.
5. Galería de todas las salas (antes y después): con dos `vite preview` (uno con el build de
   `main` en otro puerto, por ejemplo desde un `git worktree`), `node tools/shots/galeria.mjs
<carpeta> <puerto> [tipos]` para cada uno y luego `python3 tools/shots/galeria.py <antes>
<después> <salida>`, que deja una lámina por sala y `salas.json` para el visor. La cámara del
   tesoro sale tres veces (`tesoro_o10`, `_o50`, `_o100`: al 10 %, a la mitad y llena), porque su
   oro crece con lo que guarda; sin «antes» propio, usan el de `tesoro`. Las salas con nivel 4
   pintado (solo vista) salen también a nivel 4; `NIVELES=4` saca solo ese nivel y `SIN_N4=1` se
   queda en el 3 (para la versión de antes).

5b. Miniaturas de la hoja de obras: `NIVELES=1 node tools/shots/galeria.mjs <carpeta> 4173` y
`python3 tools/shots/miniaturas.py <carpeta>` (las deja en `src/assets/miniaturas/`).

6. Colores por sala: `node tools/shots/tintes.mjs <carpeta> <tipos> [temas] [zoom]` saca cada
   sala (al nivel más alto y ancha) con los temas que se le digan (`casa` = sin tema), de día y
   de noche; con `ESPERA=<ms>`, espera más de noche.

7. Gente y escaleras: `node tools/shots/gente.mjs <carpeta> [puerto]` saca el tramo de la planta
   baja de cerca, a un héroe subiéndolo (un fotograma cada 120 ms) y a todos celebrando en la
   barra.

7b. Animales: `node tools/shots/animales.mjs <carpeta> [puerto]` saca la chimenea del salón de
cerca con el gato y el perro dormidos, el gato de paseo y los dos tocados.

7c. Salas rotas: `node tools/shots/rotas.mjs <carpeta> [puerto]` saca cada sala rota de la
partida del tío de cerca (con su rata a la vista), sus bichos tocados y la taberna entera.

7d. Jefes: `node tools/shots/jefes.mjs <carpeta> [jefes] [puerto]` lanza desde el modo prueba la
pelea de cada jefe (por defecto, los tres nuevos) y la saca a media pelea.

8. Fachada: `node tools/shots/fachada.mjs <carpeta> [tejado/paredes/rótulo,…]` saca la taberna
   entera con cada combinación, de día y de noche, baja y con una planta de más (`ANCHO` y
   `ALTO` para móvil).

9. Interfaz (paneles, fichas y barras): `node tools/shots/ui.mjs <carpeta> [ancho] [alto] [puerto]`
   recorre todas las pantallas (por ejemplo a `420 860` y `1280 760`) y deja un PNG de cada una
   y `medidas.json` (cuánto tapa la taberna, letras, tamaños de letra, scroll, tarjetas).

9b. Rendimiento con una taberna grande: `node tools/textos/esbuild.mjs tools/taberna-grande.ts grande
grande.json [héroes] [días]` hace la partida; `PARTIDA=grande.json node tools/shots/rendimiento.mjs
[freno] [puerto]` dice cuánto tarda en abrirse cada pantalla con el procesador frenado (×6, un móvil
modesto), y `node tools/shots/gpu.mjs <puerto> grande.json nueva` lo que cuesta pintar la escena.

El juego deja a mano `window.__game` (`get()`/`set(estado)`) y `window.__scene` (la escena)
para preparar cualquier situación antes de la captura: subir salas de nivel, provocar un asalto
(`s.raid = {…}` y terminar el día), abrir el modo obras, etc.

9. Tamaños de pantalla: `node tools/shots/tallas.mjs <carpeta> [tamaños] [puerto]` abre las
   pantallas principales en 13 tamaños (de 320 × 568 a 1366 × 768, en vertical y tumbado) y dice
   qué botones quedan fuera o recortados; sale con error si queda alguno. También el modo obras
   (con borrador y con una sala elegida) y el tutorial de obras jugado entero: avisa si el foco
   de algún paso queda tapado (la nota, la barra o el menú) o si no se acaba. Pasarlo tras tocar
   la barra de arriba, la del día, las pestañas, los paneles, el modo obras o su tutorial.

10. Clima: `node tools/shots/clima.mjs <carpeta> [tiempos] [vistas]` fuerza cada tiempo
    (`despejado,nubes,nublado,niebla`, …) y saca la vista desde fuera, el patio y una sala con
    ventana, de día y de noche (`HORAS=manana,dia,tarde,noche`); con `TRANSICION=nublado`, una
    tira de la vista desde fuera pasando de despejado a ese tiempo, para un GIF. Con `FOTOGRAMAS=<n>`, de cada
    captura salen n fotogramas seguidos (lluvia, para GIF). Con `RAYO=1`, un relámpago paso a paso.

11. Pintor: `node tools/shots/pintor.mjs <carpeta> [ancho] [alto]` pone el taller del pintor con
    su pintor y le manda pintar una sala (`SALA`, por defecto `dormitorio`; `COLOR`, por defecto
    `bosque`): saca la sala con el pintor de camino, pintando por franjas, de cerca en la escalera,
    al acabar (las gotas, para un GIF) y el pintor de vuelta en su taller.

12. Almacén: `node tools/shots/almacen.mjs <carpeta> [ancho] [alto]` saca el almacén a nivel 1–3 y
    ancho 1 y 3, vacío, a medias y lleno, y el rincón de la bodega (sin almacén) con 0, 5 y 10 de
    cada material básico.

13. Equipo: `node tools/shots/equipo.mjs <carpeta> [ancho] [alto]` viste a los héroes con una pieza
    por ranura (común, buena, legendaria con dibujo propio y la corona) y saca su ficha, el Arcón y
    la sala con ellos.

14. Textos: `PARTIDA=src/core/fixtures/partida-v5.json node tools/shots/textos.mjs <carpeta> <guion.json>`
    vuelca el texto de cada pantalla (con reloj falso y azar fijo, dos pasadas salen iguales) para
    comparar antes y después; con `XLANG=xx` y `npm run textos:falso`, lo que salga sin ‹ › no sale
    de los ficheros de textos. Ver `docs/textos.md`, «Herramientas».

15. Guía del gremio (Gremio › «Guía»): `node tools/shots/guia-nuevos.mjs` saca las de «Los primeros días» y «El día a día»
    (`nuevo-*.jpg`); `node tools/shots/guia.mjs` juega el tutorial
    de obras y un borrador sin pagar, y deja las capturas y sus marcos (`marcos.json`) en
    `src/assets/guia/`. Míralas en el juego después: si la cámara se movió, se vuelve a lanzar.

16. La cara del combate (T1.2, detrás de Beta): con `vite preview` en marcha,
    `node tools/shots/combate-cara.mjs <carpeta> <ancho> <alto> [puerto] [piezas]`. Piezas: `jefe`
    (en directo, el golpe del final, la victoria y la repetición), `derrota`, `visor`, `asalto` y
    `viejo` (Beta apagada).

17. La ficha de combate (T2.3, con Beta): con `vite preview` en marcha,
    `node tools/shots/combate-ficha.mjs <carpeta> <ancho> <alto> [puerto] [piezas]` saca cómo se ven
    hoy la ficha, el equipar, el arcón, el consejo del arcón y la pelea, con los héroes de
    `docs/maquetas/combate-ficha/cifras.json`.

18. El Roble (con Beta), con la partida de verdad: `ANCHO=3000 node tools/shots/roble.mjs <carpeta>`,
    al principio (el terreno sin anexo) y con el anexo, a cada nivel (`NIVELES=i,0,1,2,3`, `NOCHE=1`).
    De cerca: `NIVELES=3 ORBES=20 node tools/shots/roble-hojas.mjs <carpeta>` lo saca con el dato
    fingido, a cada nivel, de día y de noche, con los orbes que se pidan (más opciones en su
    cabecera: de lejos, clásico, el orbe que nace, el paseo del cronista, las paletas). Un proceso por
    nivel a la vez va mucho más rápido. `python3 tools/shots/roble.py <carpeta> capturas/roble` junta
    las hojas.

19. La ventana de El Roble: `node tools/shots/roble-ventana.mjs <carpeta> [pc,movil,tumbado]` la
    saca (con cola, sin cronista, en ruinas y desde la ficha de un héroe) y avisa con «NO» si algún
    toque no lleva adonde debe. `ESTILO=madera` y `IDIOMA=en`.
