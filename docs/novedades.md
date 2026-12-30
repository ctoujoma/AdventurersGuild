# Avisos de novedades

Al llegar una actualización que cambia cómo se juega, cada partida ya empezada ve **una vez** unas
diapositivas que lo cuentan (imagen + título + texto, se pasan con los botones o deslizando, y al
final «Ver la guía» si la hay). Las partidas nuevas los dan por vistos: lo aprenden jugando.
Aparte está la lista de títulos de PR de la pantalla de título (`platform/news.ts`), que es
automática.

## Regla para los agentes

**Al ir a abrir un PR, pregunta al usuario si quiere aviso de novedades** para ese cambio (sí o
no; si sí, propón las diapositivas: 3–6, una idea por diapositiva). No lo añadas sin preguntar.
Solo tiene sentido para lo que el jugador nota (interfaz, reglas, cosas nuevas), no para arreglos
internos.

## Cómo se añade uno

1. `src/core/novedades.ts`: una entrada al final de `AVISOS` con un id nuevo (no se cambia nunca:
   se guarda en las partidas) y, si hace falta, `when` (p. ej. `worksOpen`: solo con las obras ya
   abiertas; hasta entonces espera).
2. `src/data/novedades.ts`: sus diapositivas en `NEWS_DECKS[id]`. La imagen puede ser una tarjeta
   de una guía (`of('obras', 'cajon')`, con su marco) o propia: un recorte de 420 × 360 a 2×
   (`src/assets/novedades/`, con `box: [0, 0, 0, 0]` si no señala nada). `guide`: la guía que se
   ofrece al final.
3. Textos en `src/textos/{es,en}/novedades.yaml`: `<id>.nombre` y `<id>.<clave>.titulo`/`texto`.
4. El test `src/core/novedades.test.ts` comprueba que cada aviso tiene diapositivas y textos.

**Varios pendientes:** salen de uno en uno, del más viejo al más nuevo; al cerrar uno, el siguiente
sale en cuanto la taberna vuelve a estar tranquila. Si un aviso nuevo repite lo que ya cuenta uno
viejo (porque las diapositivas del viejo salen de la guía, que se ha rehecho), pon el nuevo en
`covers` del viejo: quien aún no vio el viejo lo ve ya al día y el nuevo queda visto con él
(`seenWith`); quien ya vio el viejo ve solo el nuevo. Si el aviso viejo usa imágenes propias o
textos que ya no son verdad, ponlos al día también.

Sale en `App.tsx` cuando la taberna está tranquila (sin amanecer, carta, suceso, panel, obras ni
tutorial). Al cerrarlo (×, fuera o «¡Entendido!») queda en `GameState.seenNews` y en el dispositivo
(`localStorage` `jarro:novedades-vistas`): con otra partida en el mismo móvil ya no sale.

## Avisos hechos

- `obras-cajon` (19 dic): obras renovadas: ampliar empujando, el cajón, mantener pulsada,
  encoger, la tira con dibujos y guardar el borrador.
- `obras-lateral` (19 dic): el cajón en un lateral (con hueco para soltar), el menú de sala en una
  fila de botones pequeños y la tira con iconos, únicas en gris y arrastrar a la escena. Lo cubre
  `obras-cajon` (al día: con la guía rehecha y la diapositiva del menú de sala).
- `gremio-detalles` (20 dic): el que se une en una expedición (en el visor como «Nuevo» y su ficha
  al volver para decidir), el anuncio de la barra, la × para dejar de entrenar y el equipo de los
  que están fuera. Imágenes propias en `src/assets/novedades/detalles-*.jpg` (sin `when`).
- `heroes-filtro` (20 dic): el filtro por clase de la lista de héroes (una diapositiva, imagen
  propia `src/assets/novedades/heroes-filtro.jpg`).
- `recibidor-alto` (20 dic, con las obras abiertas): el recibidor crece a dos alturas (la casilla
  de encima) y, dentro, la pasarela de la escalera al balcón del patio. Imágenes propias
  `src/assets/novedades/recibidor-*.jpg`.
- `fluidez` (23 dic): los menús se abren antes con muchos héroes y la pantalla de carga. Imágenes
  propias `src/assets/novedades/fluidez-*.jpg` (sin `when`).
- `fluidez-heroes` (23 dic): Héroes va suelto con muchos héroes, los consejos en la carga y el ajuste
  de fotogramas. Imágenes propias `src/assets/novedades/fluidez-{heroes,consejos,fotogramas}.jpg`
  (sin `when`).
- `habilidades` (23 dic, solo con Beta: `when: () => isBeta()`): la línea «En la pelea» de la
  ficha, el panel «Habilidades» (primero la ranura), la rama al nivel 5 con su telón y «Ver el
  árbol» para mirar hasta que esté la sala. Imágenes propias `src/assets/novedades/habilidades-*.jpg`.
  Al día con El Roble: la última diapositiva ya no dice que la sala está por llegar.
- `roble` (24 dic, solo con Beta: `when: () => isBeta()`): El Roble en ruinas a la derecha, se
  arregla en obras tras la deuda (una planta por nivel), falta un cronista (fray Ovidio), investigar
  con la cola y un orbe por habilidad. Imágenes propias `src/assets/novedades/roble-*.jpg` (de
  `tools/shots/roble-hojas.mjs`, `roble.mjs` y `roble-ventana.mjs`).
- `roble-ui` (24 dic, solo con Beta: `when: () => isBeta()`): el árbol nuevo de El Roble, el códice del
  estilo de madera (y la repisa de la espera) y el lema de cada rama. Imágenes propias
  `src/assets/novedades/roble-ui-*.jpg`, de `tools/shots/roble-novedades.mjs`, que también saca las de
  `habilidades` y `roble-investigar` (puestas al día con el aspecto nuevo).
- `toques` (24 dic): el letrero de pie con el nombre y los faroles en fila, lo que cuelga se balancea y
  lo que se golpea tiembla al tocarlo. Imágenes propias `src/assets/novedades/toques-*.jpg` (sin
  `when`).
- `guardianes` (24 dic, solo a quien ya ha ido de expedición: `when: expeditionsKnown`): tres
  guardianes por rumbo y sus días, viejos conocidos (jefas y crecidos), el tercero para nivel 15,
  las vueltas más grandes y el paisaje salvaje hasta el día 16. Imágenes propias
  `src/assets/novedades/guardianes-*.jpg`, de `tools/shots/guardianes-novedades.ts`.
- `trastos` (24 dic): lo que hace algo al tocarlo: la diana, las velas de las mesas, los calderos y
  barriles y las bolas del mundo. Imágenes propias `src/assets/novedades/trastos-*.jpg` (sin `when`).
- `armas` (24 dic, solo con Beta: `when: () => isBeta()`): el arma de cada héroe, los tres tipos y su
  ventaja, a quién le va mejor cada pieza, «va con» y las piezas en iconos. Imágenes propias
  `src/assets/novedades/armas-*.jpg` (sin `mejor ↑`, que en la captura no tenía flecha).
- `armas-modelos` (24 dic, solo con Beta: `when: () => isBeta()`): los tres modelos de cada arma, el taller por
  filas, las legendarias con su efecto y las armas de antes. Imágenes propias `src/assets/novedades/hilos-*.jpg`
  (las de las legendarias, de `tools/leyendas.ts`).
- `especiales` (24 dic, solo con Beta: `when: () => isBeta()`): los especiales de las cinco clases con dibujo
  nuevo, el arma en la mano y el remate con una legendaria. Imágenes propias `src/assets/novedades/especiales-*.jpg`
  (de `tools/r3c-gestos.ts` y `tools/leyendas.ts`).
- `acechadores` (25 dic, solo con Beta: `when: () => isBeta()`): los tres que saltan a la segunda línea, cómo se
  paran, la Trampa que espera y las manadas que se reparten. Imágenes propias
  `src/assets/novedades/acechadores-*.jpg`, de `tools/shots/acechadores-novedades.ts`.
- `templado` (25 dic, solo con Beta: `when: () => isBeta()`): las mejoras según la calidad, subir de calidad, las
  legendarias a +5 y desmontar siempre. Imágenes propias `src/assets/novedades/templado-*.jpg`, de la pestaña «Templar».
- `areas` (25 dic, solo con Beta: `when: () => isBeta()`): los ataques de área de los enemigos, lo que deja cada uno y
  cómo se paran o se quitan. Imágenes propias `src/assets/novedades/areas-*.jpg`, de `tools/shots/areas-novedades.ts`.
- `maestrias` (25 dic, solo con Beta: `when: () => isBeta()`): las maestrías de arma: el manejo, los efectos, la
  ranura de la ficha y cuándo sale vacía. Imágenes propias `src/assets/novedades/maestrias-*.jpg` (la de los efectos,
  de `tools/maestrias.ts`).
- `reacciones` (25 dic, solo con Beta: `when: () => isBeta()`): las 26 reacciones con su gesto y su dibujo. Imágenes
  propias `src/assets/novedades/reacciones-*.jpg`, de `tools/reacciones.ts`. (El sonido por color no se cuenta.)
- `rangos` (25 dic, sin `when`): los siete rangos con sus escalones, el escudo, los premios y la fama. Imágenes
  propias `src/assets/novedades/rangos-*.jpg` (capturas del juego; los escudos, de `rankShield`).
- `guaridas` (25 dic, solo con Beta: `when: () => isBeta()`): la guarida de cada jefe en el mapa, sus versiones más
  fuertes desde Platino, la carta que avisa y el trofeo grande con la legendaria. Imágenes propias
  `src/assets/novedades/guaridas-*.jpg` (capturas del juego).
- `bandas` (26 dic, solo con Beta: `when: () => isBeta()`): las seis bandas de los asaltos, la amenaza que decide cuál viene, el
  degollador y la Trampa, y la ficha del chivatazo. Imágenes propias `src/assets/novedades/bandas-*.jpg` (de `tools/fotos-bandas.ts`
  y capturas del juego).
- `escena` (27 dic, solo con Beta: `when: () => isBeta()`): la pelea se juega en la escena: el botón de cada héroe bajo los pies, el
  escudo que para el golpe y la ficha al mantener pulsado. Imágenes propias `src/assets/novedades/escena-*.jpg` (capturas del juego).
- `sotano` (26 dic, con las obras abiertas): se excava un hueco más a cada lado y también bajo el anexo y, desde la segunda planta, bajo el jardín.
  Imágenes propias `src/assets/novedades/sotano-*.jpg` (capturas del juego).
- `palomar` (27 dic, solo con Beta: `when: () => isBeta()`): la torre en ruinas, repararla, los nidos, las plantas y
  los postigos. Imágenes propias `src/assets/novedades/palomar-*.jpg`, de `tools/shots/palomar-novedades.mjs`.
- `gaceta` (28 dic, solo con Beta y la posta hecha: `when: nivelPalomar > 1`): Carbón y la gaceta, las noticias con su contador de
  brindis, los de las tuyas y el permiso. Imágenes propias `src/assets/novedades/gaceta-*.jpg`, de `tools/shots/gaceta-novedades.mjs`.
- `paloma` (28 dic, solo con Beta y la posta hecha): pintar la paloma, el escudo de cada nido y la mensajera con los colores
  de quien reta. Imágenes propias `src/assets/novedades/paloma-*.jpg`, de `tools/shots/paloma-novedades.mjs`.
- `visitas` (28 dic, solo con Beta y la torre reparada: `when: nivelPalomar > 0`): visitar a un amigo, lo que se ve dentro, la
  propina y la firma, y que ahora vienen a la tuya (con los postigos para cerrarla). Imágenes propias
  `src/assets/novedades/visitas-*.jpg`, de `tools/shots/visitas-novedades.mjs`.
- `guia` (29 dic, sin `when`): la guía del gremio: dónde está, repasar los tutoriales y lo leído y sin leer (novedades y
  notas de Fausto). Imágenes propias `src/assets/novedades/guia-*.jpg`, de `tools/shots/guia-novedades.mjs`.
- `juntos` (29 dic, solo con Beta y la torre reparada: `when: nivelPalomar > 0`): la expedición con amigos: invitar, ver las
  peleas, votar, y el paso y el reparto (dice lo que ven los demás de uno). Imágenes propias
  `src/assets/novedades/juntos-*.jpg`, de `tools/shots/juntos-novedades.mjs`.
- `entreno` (30 dic; **hecho, pero aún no sale**: es para cuando la Beta llegue a todos): invita a entrenar el combate con Fausto. Lleva `entreno: true`: acaba en «Entrenar» o
  «Ahora no». Fotos: `tools/shots/entreno-novedades.mjs`.

Los avisos se pueden releer en la guía del gremio. Si uno deja de enseñar algo útil, ponle `viejo: true` en `AVISOS`: sale de esa lista.
