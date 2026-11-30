# Pruebas del rework de héroes (borrador)

Guiones de las pruebas con las hojas del guerrero (ver `docs/plan-arte-heroes.md`). Las hojas son
del usuario y no están en git; los guiones las leen de la carpeta que se les pase.

- `hoja_guia.py`: la plantilla de casillas con nombres para pedir hojas.
- `guerrero1_gifs.py <hoja> <salida.gif>`: primera hoja; armas borradas y pintadas a 24 px
  (espada, hacha, maza), con `MODE=negro|fino|sin` para el contorno. Lee/define funciones que usa
  el siguiente.
- `guerrero2_quieto.py <carpeta>`: segunda hoja (la buena), quieto con contorno fino, espada pintada
  y colores estables; espera `guerrero1_gifs.py` como `gifs2.py`, `otros.json` y la hoja en
  `<carpeta>/../images/2.webp`.
- `dump_otros.ts`: saca contrabandista, saqueador y héroe de hoy a JSON para comparar.
- `compara.py <carpeta>`: lámina y GIF lado a lado.
- `capas.py <carpeta>`: prueba de capas sobre el quieto calcado (clase por recolor, piel, pelo, barba, tocados, coraza, capa, escudo, amuleto, botas, armas por nivel; respirar sintético). Lee `bases.json` (de `guerrero2_quieto.py`) y `P.json` (la paleta del juego).
- `probador-heroes.html`: el probador interactivo (artefacto «Probador de héroes»); datos de `capas.py` incrustados.
- `taller-pixeles.html`: el editor de píxeles (artefacto «Taller de píxeles»,
  https://claude.ai/artifact/PZ8PmPGfD866nrPeT5PUcS). Los fotogramas viven en su base de datos,
  colección `marcos`, un documento por fotograma: `{nombre, pose, orden, w, h, paleta: [hex],
  filas: [texto], mano: {x, y, ang} | null}`; en `filas`, `.` es vacío y cada carácter de
  `0-9a-zA-Z` es el índice en `paleta`. El agente los lee y escribe con la herramienta de datos
  del artefacto (`list` de `marcos`).
- `marcos/`: copia de todo lo guardado en el taller (guerrero `g3-…`, pícaro `p1-…` y los quietos de la hoja 2). `probador4_datos.py <carpeta marcos>` rehace el probador del guerrero desde ahí.
- `guerrero3_calco.py` / `guerrero3_gif.py`: tercera hoja (sin arma, puño cerrado; la buena para animar). Cada fila trae su escala: la primera postura de la fila se lleva a 24 px. Los 32 fotogramas se cargaron en el taller (`g3-<pose>-<n>`).
- `probador2_datos.py` + `anclas3.py` + `probador2.js`: el probador con las seis poses de la tercera hoja. Por fotograma: cabeza (mayor mancha de piel), puño del arma y del escudo (manchas de piel menores, con reglas por pose), ángulo del arma por pose y cabeza girada en la caída tendida.
- `rotar_capas.py`: prueba de girar capas (RotSprite: Scale2x ×3, giro sin suavizar, reducción) frente a vectorial pixelado y giro simple.
- `guerrero4_calco.py` + `probador3_datos.py`: cuarta hoja (andar corregido). Anclas por fotograma: `cab` [x, y, ángulo] (de la caja de la piel con la cabeza recta, +1 por la oreja; girada, desde el centro de la piel), mano del arma y de atrás. Los fotogramas del taller `g3-…` se rehicieron con esta hoja y llevan `mano` y `cabeza` (herramienta «Cabeza», tecla K: centro y ángulo de 15 en 15°).
- Taller: el orden de cada animación es el campo `orden` (botones «Antes» y «Después»); `fuera: true` deja el fotograma fuera de la animación. La vista previa elige animación y velocidad.
- El taller lleva dentro el probador («Probar con capas»): usa `probador2.js` (motor de capas, en un IIFE que expone `window.PROBADOR`) con los fotogramas tal cual están en el taller. Anclas del equipo por fotograma en `anclas: {escudo, hombro, cuello, capa}` (herramienta «Anclas», tecla A); sin ellas, las automáticas de `PROBADOR.defaults`.
- `andar5_calco.py`: el andar nuevo de 5 fotogramas (imagen suelta del usuario, fondo claro): fondo fuera por relleno desde los bordes, brillo igualado y calco con la paleta ya usada (mismas familias para el recolor). En el taller: `g3-andar-n1…n5`; los 8 de antes, `fuera`.
- Taller, herramienta «Seleccionar» (M): recuadro que se arrastra o se mueve con las flechas; los píxeles flotan hasta fijarlos (Esc, Intro, guardar o cambiar de fotograma); Supr borra; Ctrl+C / Ctrl+V copian y pegan, también entre fotogramas.
- `referencias_clase.py`: láminas para pedir otra clase (guerrero terminado ×8 con y sin nombres, hoja guía con los fotogramas que se usan). Resultado en `encargo-picaro/` (las hojas HQ del usuario no van en git).
- `picaro1_calco.py`: el pícaro. Quieto, andar, herido y caída de su hoja pixelada (ya a ~24 px, ×5,5); ataque y celebrar de la hoja guía rellena por la IA (solo el interior de cada casilla, fuera el crema y la línea del suelo; celebrar a la escala del ataque porque empieza con el puño en alto). Paleta común con k-medias sin la piel y **la piel del guerrero**, para que cabeza, puños y recolor de piel funcionen igual. En el taller: `p1-<pose>-<n>` con `clase: 'picaro'`.
- Taller por clases: `clase` en cada fotograma (sin ella, los `g3-` son del guerrero). «Probar» usa los fotogramas de la clase elegida y no recolorea la ropa de la clase que trae su propia hoja (`D.baseClase`). «Equipo de «Probar» encima» pinta en el lienzo lo que añaden las capas elegidas en «Probar».
- `escena_visor.ts`: fondo del visor (marismas: andar, pelea con contrabandistas y ganada) sin el grupo, para pegar encima a los héroes nuevos (`node tools/textos/esbuild.mjs tools/bocetos/heroes/escena_visor.ts escena <carpeta> 0`). Capturas en `escena/`. Láminas para encargar la siguiente clase en `encargo-mago/`.
- `mago1_calco.py`: el mago (hoja ya pixelada, fondo transparente; cada fila a su escala; celebrar a la del ataque). En el taller: `m1-<pose>-<n>` con `clase: mago`.
