# Rework de la interfaz: lo hecho y lo pendiente

Seguimiento de la auditoría «Auditoría UI del Jarro»
(https://claude.ai/artifact/JFwNRRts5XKaRDJ69q9AQK; las respuestas del usuario están en su base,
colección `ui`, un documento por código, y `R-<código>` para la 2ª vuelta). Ponlo al día al acabar
cada pieza, por si se corta la sesión.

## Tanda 1 · Arreglos rápidos (4 dic, en `main`: #308; retoques del cristal en #309)

Rama `claude/compassionate-maxwell-wh6cq2`, un PR. Estado: ☐ por hacer · ◐ a medias · ☑ hecho.

- ☑ **F1** «Ver la pelea» pegado a su línea del diario: tres columnas fijas (icono · texto ·
  acción), botón siempre a la derecha, la línea de pelea con fondo propio; la línea en un
  componente común para el visor (`ExpeditionView.tsx`) y la carta (`Letter.tsx`).
- ☑ **F4** Avisos de la escena (mensajero, «+4» de recoger, rumor, taller) pegados al borde con
  flecha cuando su sala no se ve; tocar lleva la cámara. Lo urgente late.
  En `ui/edgeMark.ts` (`placeMark`, `atEdge`); respeta la barra del día y el consejo de abajo.
- ☑ **F6** Con nota del tutorial, ningún otro cartel (`hint-toast`); notas cortas, sin cursiva
  en el texto largo y lo que se pide en negrita (`*…*` en `tutorial.yaml`, `marked()` en
  `TutorialNote.tsx`). Notas acortadas a dos frases como mucho (5 dic), con la voz de Fausto.
- ☑ **U4** Botones de la escena ocultos en el móvil con un panel abierto; «Volver a la sala» →
  «Centrar la taberna»; en obras manda la cinta (sin martillo duplicado).
- ☑ **U8** Reloj: velocidad como botón de avance (▶ ×1, ▶▶ ×2…), cuenta atrás con sol o luna.
- ☑ **U10** Hoja del encargo: la caja «Lo que pide»; sin nadie libre, un aviso con quién vuelve
  y cuándo; el botón final dice lo que pasa («Mandar a 2 · 1 día»).
- ☑ **U11** Contratar: un aviso de cama (con botón a obras) en vez de tres; los botones con verbo
  («Contratar · 48»).
- ☑ **U13** Tablón: «Sin grupo» se queda en cada nota (nota del usuario); las que caducan hoy,
  primero y con chapa de aviso.
  Hecho también lo de V1 en el tablón: «Nuevo» en azul (info), «Último día» en chapa ámbar,
  «Urgente» sigue en rojo.
- ☑ **U16** Ajustes y Partidas: secciones en bloques, sin scroll lateral, «Silenciar todo» en la
  cabecera del sonido; «Cargar desde el código» apagado como los demás, con el motivo.
  El marco común (barra con título y X) queda para U1, en la tanda 2.
- ☑ **U17** Título limpio: sin barra, reloj ni pestañas detrás; novedades en una cinta pequeña.
  (Apuntado: valorar un paisaje sin taberna detrás.)
- ☑ **V6** Letra de 12 px como mínimo (`--t-s`); cursiva solo en antetítulos y cartas.
  Quedan a propósito por debajo: la flecha de la barra (`.hud-caret`), los avisos de la barra
  (`.hud-ev`) y las pestañas en cristal (Silkscreen a 11 px es su tamaño de letra pixel).
  Sin cursiva: la historia del encargo (`.qs-story`) y la descripción de objetos.
- ☑ **V1** Un color, un significado: tokens `bien / aviso / mal / info`, el oro para acción y
  dinero; «lleno» en ámbar; «Nuevo» en info; probabilidad en tres colores.
  Tokens en `:root` (`--bien`, `--aviso`, `--mal`, `--info`; letra: `--text-good`,
  `--text-aviso`, `--text-bad`). Repaso del 5 dic: chapas, píldoras, barras de medida, avisos
  de la campana, riesgo de mapa y tablón, contadores que suben o bajan, «perdida» de peleas y
  vida baja, a los tokens. Quedan a propósito con su color: las barras de vida (su escala
  propia, verde lima), lo decorativo (chinchetas, sellos de cera, hilo rojo del mapa, placa del
  título) y los avisos de cantidad (globos rojos: piden atención, no dicen «mal»).

## Tanda 0 · Probar lo grande

- ☑ **I2** Diario por días (5 dic, #309): `ui/ExpDiary.tsx` en el visor y en la carta. Una
  cabecera por día (día, «de vuelta», el tiempo que hizo y las raciones al acampar, sacados del
  propio diario; el de hoy, con los de ahora) y «Nuevo» si entró con el visor abierto. Las peleas
  en tarjeta con «Ganan/Pierden» delante y «Ver» a la derecha; monedas, materiales sueltos,
  raciones y pociones en chapas (icono y «+N», sumadas por día); el camino, la noche tranquila y
  lo que deciden solos, plegado en «N cosas más». Los encargos (`TripSheet`), agrupados por día.
  Sin hacer de la propuesta: «el momento dibujado» en la tarjeta de pelea (haría falta el visor
  en pequeño) y el sitio (el diario no guarda la lejanía de cada línea).
- ☑ **I1** Quién habla, con su retrato (5 dic): `ui/Speaker.tsx` (`Speaker`: retrato y placa con
  el nombre; `Typed`: el texto se escribe solo con un golpecito de voz por personaje,
  `audio.speak`, y un toque lo enseña entero; sin animación si el sistema pide menos movimiento).
  Fausto en las notas del tutorial y del cuaderno, a carboncillo y pegado con cinta; sus cuatro
  caras (serio, guiño, preocupado, orgulloso) salen de cejas y boca del mismo generador de retratos,
  elegidas por las palabras de la nota (`moodOf`). Merlo en el día de pago (con su frase escrita
  así). En los sucesos de la taberna, el héroe que sale o, si no, el camarero; en las decisiones de
  la expedición, uno del grupo y «En el bosque · día 3». Sin arte nuevo: si el agente de arte hace
  a Fausto y Merlo a mano, se cambian en `Speaker.tsx`.
  De paso: el cuaderno en cristal ya no es transparente (vidrio oscuro opaco) y, con una nota
  abierta, no sale el consejo de abajo (se montaban).
- ☑ **I3** Hojas que se arrastran (5 dic): `ui/SheetGrip.tsx`, un asa en el marco de arriba de los
  paneles y de las fichas que suben desde abajo. Abajo cierra; arriba, el panel se abre entero, y
  desde entero, abajo vuelve a media. La hoja sigue al dedo. En la columna de la derecha (PC,
  apaisado) no hay asa. El atrás del sistema ya cerraba lo último (`platform/back.ts`).
  La X se queda también en el móvil: el tutorial la señala (`data-tut="cerrar"`).

## Arreglo urgente del tutorial (5 dic)

Un tester se quedaba atascado en «Arregla la enfermería»: desde I6 el botón abre una
confirmación cuyo «Arreglar» no estaba señalado y quedaba detrás del velo (ni «Cancelar»). Igual
en «Equipo» desde U12: la ventana de equipar (casilla equivocada sin salida y «Ponérselo» sin
señalar). Arreglado: esos botones señalados, la casilla justa del objeto, la X de los cuadros
cuenta como cerrar y, con un cuadro abierto que no tiene lo señalado, se señala su cierre. Red de
seguridad en `TutorialFocus.tsx`: lo de la escena tapado no cuenta y, si no hay nada que
señalar, no se bloquea nada. Comprobado recorriendo el tutorial entero en el móvil, tocando solo
lo señalado (el paso de arrastrar a la cocina, a mano). Sin recorrer: el tutorial de obras.
Regla para lo que venga: todo botón nuevo que haga falta en un paso del tutorial lleva su
`data-tut` y va en `tutorialFocus.ts`.

## Apuntado (5 dic, del usuario)

- ☑ **Decisiones de las expediciones** (5 dic, `ExpeditionCard.tsx`): sin el marcador de
  cabecera (el sitio ya lo dibuja el visor, encima); «Esperan tu respuesta» como antetítulo; las
  opciones que se pueden, primero; las que no, apagadas con candado y el motivo en letra normal
  (sin tachar ni mayúsculas); el riesgo en palabras y color (bien, aviso, mal), sin chapa; la
  barra del plazo en ámbar cuando queda poco. Al contestar, la carta deja «Lo que ha pasado» (en
  la ficha y en la franja del visor grande) con «Ver el diario»; en el diario, lo que salió de
  una decisión ya no va plegado y lleva delante la opción elegida (`ui/expChoice.ts`).
  En el marco de quien habla, lo que pide la decisión (idea del usuario): el mercader, el
  santuario, el oso, la atalaya o el jefe, recortado del propio visor con su luz y su tiempo
  (`ui/EventScene.tsx`, `sucesoFocus` en `world/visor/sucesos.ts`; lo pequeño a ×2, lo grande a
  ×1) y su nombre en la placa. Lo cuenta uno del grupo: su voz al escribirse.
- ☑ **Dos caras en una conversación** (idea del usuario): una a cada lado del texto, frente a
  frente (la de la izquierda, volteada: los retratos miran de serie a la izquierda) (`.says.is-duo`, `Speaker facing`). En la taberna, los dos que
  se pelean; o el visitante (buhonero, noble, bardo, forastero, aldeanos: caras nuevas cada día con
  los trajes de la gente de fuera) y quien le atiende (el camarero o, con los lobos, el héroe que
  saldría). En la decisión de la expedición, lo que sale al paso enfrente de quien lo cuenta. Si no
  cabe el texto entre las dos (la tarjeta de la taberna y el móvil), las dos arriba, frente a frente,
  y el texto debajo (consulta de contenedor en `.says-box`).
  En la expedición (nota del usuario): el grupo a la izquierda y lo que se encuentran a la
  derecha. Sale todo el grupo, no uno solo (deciden juntos): uno, con su retrato entero; dos o
  más, sus caras pequeñas juntas con «El grupo» en la placa. Los heridos, con su venda (la vida
  de la expedición, `healthOf`); los caídos, apagados.
- ☑ **El aviso flotante lleva a la decisión:** el cartel que sale en la escena cuando una
  expedición pide respuesta ahora se toca y abre su visor con la carta (`DawnEvent.exp`; dura
  9 s en vez de 5 y lleva una flecha).

## Tanda 2 · Marco común (6 dic, rama `claude/compassionate-maxwell-wh6cq2`, PR #315)

- ☑ **U1** Un marco: la barra de madera con el título y la X en paneles y hojas. «←» a la izquierda
  si es una hoja dentro de otra (`Panel back`, `SheetBar.tsx`): Gremio › Las salas, Libro,
  Bestiario y Adornos vuelven al gremio, el historial al tablón o al libro; la ficha de héroe y la
  hoja del encargo vuelven al panel de debajo (la X cierra todo). El nombre del héroe va en la
  barra y se cambia tocándolo (`data-tut="nombre"`); el antetítulo, como subtítulo en el papel.
  Ajustes, Partidas y la campana, con la misma barra. El tablón conserva el corcho (nota del
  usuario).
- ☑ **U2** Dos alturas en el móvil: las pestañas suben hasta debajo de la barra (`is-tall` de
  salida); la ficha de sala (`Panel half`), a media altura con la sala encuadrada arriba, y se
  puede subir con el asa. En horizontal no cambia (columna a la derecha).
- ☑ **U3** Equipo: el filtro de ranura, iconos pequeños en la fila del recuento (una fila de
  pestañas menos); al elegir un objeto, su barra dice lo que sube y su ventaja (`ItemFacts`),
  y la pulsación larga queda como atajo. «← El gremio» de las salas, en la barra (U1).
- ☑ **U5** Campana: la cifra solo cuenta avisos; los informes nuevos, un punto azul (y su cifra
  en la pestaña, sin rojo). Sello con color e icono por resultado (bien, a medias, mal, con
  bajas, carta, asalto); informes agrupados por día («Hoy», «Ayer», «Día 43»); «Leído todo»,
  un enlace.
- ☑ **U15** Obras, en tres momentos (`WorksBar.tsx`, `RoomMenu.tsx`). Construir: una hoja con la
  lista de salas (qué hace en una línea y su precio), filtros arriba con «Todas» por defecto,
  «Hace falta» primero (faltan camas, heridos sin enfermería, veteranos sin ala: `needed`) y lo
  que no se puede, apagado con el candado y el motivo. Colocar: la hoja se baja y queda «Elige
  dónde construir: …» con «Cancelar». Cambiar una sala: al tocarla se va el catálogo y su tarjeta
  lleva botones con palabra («Mejorar · 220», «Mover», «Tirar») y «Ver toda la sala ›». Lo
  apuntado solo sale si hay algo («Apuntado: 1 obra · 220», «Deshacer», «Pagar 220»); «Salas»
  (la lista por plantas) y la salida, siempre. El estilo final de la hoja queda para la tanda 4.

## Tanda 3 · Fichas y mapa (6 dic, rama `claude/compassionate-maxwell-wh6cq2`)

Buena parte de M9, U7, F2 e I8 ya estaba de antes; aquí, solo lo que faltaba.

- ☑ **F2** Repetición de la pelea (`ExpFightReplay.tsx`): ya tenía velocidad y «Al final» (28
  nov). Nuevo: pausa (y «En pausa» sobre la escena); al acabar, una tarjeta con ganan o pierden,
  cada uno con su cara y cómo queda (en pie, cae herido…) y el mejor golpe (`ui/fightFacts.ts`,
  la pelea jugada igual que la repetición); botones «Otra vez» y «Seguir». Sin la X: se sale con
  «Seguir» o tocando fuera; lugar arriba y título debajo. Sin botín: la pelea no lo guarda.
- ☑ **M9** Ya estaban la barra lateral de PC (quién está fuera), la chapa «!» de Mapa y el aviso
  de la campana. Nuevo: el globo «¿Qué hacemos?» sobre la puerta (recibidor) cuando una
  expedición espera (`ExpAskMark.tsx`); abre su visor y, sin la puerta a la vista, va al borde con
  flecha. La bandeja junto al reloj no hace falta.
- ☑ **U7** Ya estaban las rayas de tope del oro y la fama y la despensa y los almacenes con
  «x/tope». Nuevo: la fama se despliega (como la despensa) con «61/100 para ser de plata», su raya
  y la lista de lo que abre, en vez de la frase de 50 palabras; raya de tope bajo las raciones;
  explicación del oro corta. Nota del usuario: en el móvil no se añade la chapa de rango.
- ☑ **I8** Ya estaban las cifras que cuentan, lo que vuela a la barra, los botones que se hunden
  y lo grande con sello y sonido (rango, historia, legendario). Nuevo: pantallas vacías con una
  línea de Fausto y su cara (`EmptyNote.tsx`: tablón, correo, fuera, héroes, arcón) y vibración
  corta en todos los botones. Deslizar entre pestañas, descartado (choca con arrastrar y mover la
  cámara; el usuario no lo pide). Lo tocable de la escena (después de la #317): las mismas
  esquinas doradas para todo, también los animales (antes, solo nombre); en el móvil salen al
  apoyar el dedo y se van al soltar (`RoomScene.hoverAt`).
- ☑ **I7** Como el prototipo aprobado: la bandeja del tablón (`TablonTray.tsx`) con los que están
  en casa y sin guardia; cada ficha con los números que pide la nota que se tiene delante (verde,
  si llega a su parte) y la «i» a su ficha. Arrastrar a una nota, o tocar y luego tocar la nota;
  la nota con grupo ocupa la fila: caras (tocar una la devuelve), «Sugerir grupo» y «Mandar a 2 ·
  1 día» (el tablón sigue abierto). La probabilidad y los requisitos en verde, con la cuenta de
  la hoja (`ui/tablonDraft.ts`). Tocar la nota sin nadie cogido abre la hoja, como siempre. Sin
  bandeja en el tutorial del principio.

## Tanda 4 · Sistema visual (6 dic, rama `claude/compassionate-maxwell-wh6cq2`)

Del usuario: V2 antes, V3 es lo que le interesa; V4 y V7, de momento no. Es la última tanda de la
auditoría: después solo quedan las preguntas abiertas.

- ☑ **V2** Los colores, de la paleta. En `:root`, colores con nombre de uso que no cambian con
  el estilo (en cristal, `--sand`, `--tan`, `--rust`… son velos o dorados, y por eso había tonos
  escritos a mano): `--papel`, `--papel-2`, `--madera`, `--madera-osc`, `--fondo-oscuro`,
  `--tinta-suave`, `--oro-claro`, `--raro`, `--guardia`, la letra sobre lo oscuro (`--letra-clara`,
  `--letra-bien`, `--letra-aviso`, `--letra-mal`…) y las sombras y velos de tinta (`--sombra`,
  `--sombra-fuerte`, `--velo`, `--velo-fuerte`). El bloque del cristal y el del mapa tiran de
  ellos. Ningún color hexadecimal suelto fuera de una definición (`--algo: #…`), salvo las reglas
  marcadas «pintura» (el cielo del amanecer, la pantalla de arranque, la moneda, los dorsos de las
  cartas…); lo vigila `src/ui/paleta.test.ts`, que además no deja crecer las transparencias
  sueltas (quedan 142, de brillos y filos de oro). Comprobado con los estilos calculados de 24
  pantallas en los dos estilos: solo cambian 11 sombras y velos, como mucho 0,07 de opacidad. Los
  seis papeles casi iguales quedan en dos (alguna carta de la expedición, un pelo más clara).
- ☑ **V3** Jerarquía de botones y un apagado con motivo. Un solo apagado: sea de oro, de madera o
  rojo, el botón que no se puede usar es madera sin color; si es por algo, lleva un candado
  delante y el motivo debajo en letra normal (`ui/Why.tsx`: `{...apagado(why)}` y `<Why>`).
  Así en contratar (héroes, personal y la ficha), mejorar salas e instalaciones del gremio,
  pociones, recetas, templar, desmontar, vestir, el forastero, pagar las obras y mandar
  (encargo y expedición; ahí el motivo pasa de arriba en rojo a debajo del botón, y los avisos de
  verdad, como heridos o guardia, siguen arriba). Los motivos que solo iban en `title` (no se
  ven en el móvil) ya se leen. Lo elegido en un grupo (velocidad, idioma, estilo, prendas,
  símbolo del escudo, faroles, silenciar, pasar la noche, dar del arcón) deja de ir en oro:
  hundido, con letra de oro subrayada. El oro de relleno queda para la acción de cada pantalla
  (fuera el segundo oro de la tarjeta de sala y de «Partidas»). Rojo solo para lo que no se
  deshace (despedir, derribar, partida nueva, descartar las obras); los atajos, como enlace.

## Lo abierto, decidido (6 dic, página https://claude.ai/artifact/Xj91tNzckFbSX34mZyGjSc)

Respuestas del usuario en la base de esa página, colección `respuestas` (un documento por asunto).

- ☑ **Panel de sala (C, tarjeta de nivel)**: la descripción arriba (letra suave); debajo, una
  tarjeta con los puntos, «Nivel 3 de 4 · 2 huecos» y «Mejorar · 1050» pequeño (madera; de oro
  solo «Arreglar» una sala rota); en verde, lo que se gana («Al nivel 4: …», lo dos primero) y
  «y N más», que abre la ventana. Al máximo, «Ahora: …» en la tarjeta. Fuera la tabla «Qué da
  mejorar» de abajo. Los huecos se quedan en la tarjeta (ya caben: el botón es pequeño).
  Arreglado de paso: las frases ya no se cortan dentro de paréntesis; el punto y coma separa
  más que la coma, un trozo con lista («sale: común 45 %, bueno 38 %») va entero y lo que no
  lleva cifra antes de una coma va con lo siguiente (`parts` en `RoomPanel.tsx`, con pruebas).
- ☑ **U9**: se queda la ventana al pulsar Mejorar (confirma el gasto y enseña la tabla).
- ☑ **Botón del taller (A)**: «Crear» en la tarjeta de las salas con taller (de oro si no hay
  nada que recoger), que abre la ficha en la pestaña «Crear» (`startTab`).
- ☑ **M7, flechas solo con aviso**: la expedición que espera respuesta sale en una chapa al
  borde de la comarca (cara, rumbo, «!» y una flecha hacia donde está; en su sitio si se ve);
  tocarla abre su visor con la carta (`map-edge` en `MapPanel.tsx`).
- **S1**: aplazado (cuando la interfaz deje de cambiar).

## Lo que se había quedado atrás (6 dic)

- ☑ **U17, fondo del título**: un paisaje de noche con una hoguera sola en el camino, sin la
  taberna (antes se veía la partida detrás, como si ya estuviera cargada). Lo pinta el visor de
  las expediciones a la medida de la pantalla (`TitleBackdrop.tsx`).
- ☑ **U15, estilo de la hoja de obras**: el filtro elegido, como lo elegido en un grupo (V3;
  en cristal no se distinguía de los demás).
- ☑ **Tutorial de obras recorrido** entero en el móvil tocando solo lo señalado: llega al final.

## Botones de vidrio y la semana (7 dic, del usuario)

- **Botones de cristal transparentes:** el botón de madera del estilo cristal es un velo claro al
  10 % y, sobre el arte (el título con la hoguera, la escena), apenas se veía. Se probó vidrio
  oscuro opaco y el usuario prefirió conservar el efecto: ahora, fuera de los paneles, el botón
  desenfoca y apaga lo que tiene detrás (`backdrop-filter: blur(6px) saturate(1.4)
  brightness(0.65)`), como vidrio esmerilado. Dentro de un panel no (ya es oscuro; y así no hay
  decenas de desenfoques en una lista). Ojo: una animación que se queda puesta al acabar
  (`animation-fill-mode: both` con `transform`) corta el desenfoque de lo de dentro; el menú del
  título pasa a `backwards`.
- **La semana de la barra (I4):** en cristal las columnas seguían en pergamino claro con la letra
  clara encima. Ahora son de vidrio, y el desplegable de la barra va opaco (asomaba el oro de los
  títulos del panel de detrás). Un día con más de tres cosas no estira la semana: su columna se
  desplaza por dentro (lo de abajo, difuminado) y debajo pone «N más».

## Pasada de calidad de El Roble (24 dic, del usuario)

La ventana de investigar y el árbol de «Habilidades», con relieve y un árbol de verdad: el roble de la
escena en cristal y un códice en madera. Es la primera ventana con un acabado propio por estilo
(`.rob-piel`). Detalle en [`sala-arbol.md`](sala-arbol.md), «Pasada de calidad».

## Lo que queda después

- **Sin hacer de la tanda 4** (el usuario no lo ve claro): V4 (una barra de progreso), V7 (ángulo
  recto y dos sombras).
- **Aplazado:** estilo S1 (cuero y latón).
- **Sin hacer de I2:** el momento dibujado en la tarjeta de pelea y el sitio de cada línea.

## La barra, retoques del usuario (28 dic)

- El oro despliega su detalle: tesoro, salarios y cuota (cuándo y si falta), lo ganado y gastado hoy
  (`core/cuenta.ts`) y lo que espera en la caja. Sin categorías, a propósito: sería sobrecargar.
- Lo desplegado va por encima de hojas y paneles (`.hud.is-abierta`), de uno en uno, y se cierra al tocar
  fuera sin cerrar la hoja de debajo (`.hud-scrim`).
- Tocar la taberna (una sala o el cielo) con un panel abierto lo cierra, salvo en obras y en el tutorial.

## El arcón y la armería (29 dic, elegido con maquetas)

- **A1:** materiales en una línea (se despliega), las pestañas dicen cuánto cabe (`tope` en `Tabs`) y la
  rejilla empieza arriba. `PiezasArcon` es la misma en Héroes › Equipo y en la ficha de la armería.
- **B1:** «Vender» marca varias en la rejilla o de golpe por calidad (`sellMany`). Si el oro no cabe en
  la cámara, la pregunta lo dice.
- **C1:** la ficha de la armería tiene la pestaña «Equipo» y una tarjeta con lo que mide, lo que gana
  con un hueco más y «Ampliar» (abre las obras con ella elegida).
- **D1:** tesoros con dibujo propio (`art/tesoros.ts`), juntos los iguales; vender uno, los suyos o todos.
- **E:** aviso de lo que se vende esta noche (la luna) con «Hacer sitio», y candado (`Item.candado`): no
  se vende a mano ni se gasta en talleres, y de noche se vende lo último (no da más sitio). Con Merlo
  esperando el pago sí se puede vender.

## Hecho antes

M1–M8, F3, I4, I5, I6, U6, U9, U12, U14, V5; estilo S4 (cristal) por defecto con selector.
Rechazado: F5, S2, S3.
